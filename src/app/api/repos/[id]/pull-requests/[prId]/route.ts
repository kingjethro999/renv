import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import {
  addAudit,
  createCommit,
  deleteVariable,
  evaluatePolicyDeny,
  getAccessibleRepo,
  getPullRequest,
  getVariable,
  updatePullRequestStatus,
  upsertVariable,
  type CommitChange,
} from "@/lib/server/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; prId: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id, prId } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc || acc.access === "org") {
      throw new HttpError("Repository access required.", 403);
    }

    const pr = getPullRequest(id, prId);
    if (!pr) throw new HttpError("Pull request not found.", 404);

    const body = await readJson(req);
    const action = body.action;

    if (action === "approve") {
      if (
        acc.access !== "owner" &&
        evaluatePolicyDeny(
          id,
          user.email,
          "pullrequests:approve",
          `branch/${pr.target_branch}`
        )
      ) {
        addAudit({
          userId: user.id,
          repoId: id,
          action: "policy.deny",
          targetName: `#${pr.number}`,
          branch: pr.target_branch,
          environment: pr.environment,
        });
        throw new HttpError("Denied by repository IAM policy.", 403);
      }
      if (pr.status === "merged" || pr.status === "closed") {
        throw new HttpError("Pull request is already finalized.", 400);
      }
      const updated = updatePullRequestStatus(id, prId, "approved", user.email);
      addAudit({
        userId: user.id,
        repoId: id,
        action: "pr.approve",
        targetName: `#${pr.number}`,
        branch: pr.target_branch,
        environment: pr.environment,
      });
      return json({ pullRequest: updated });
    }

    if (action === "merge") {
      if (pr.status !== "approved" && acc.access !== "owner") {
        throw new HttpError("Pull request must be approved before merging.", 400);
      }
      if (pr.status === "merged" || pr.status === "closed") {
        throw new HttpError("Pull request is already finalized.", 400);
      }
      const changes = JSON.parse(pr.changes_json) as CommitChange[];
      const recorded: CommitChange[] = [];
      for (const ch of changes) {
        const prev = getVariable(
          id,
          pr.target_branch,
          pr.environment,
          ch.name,
          ch.filePath
        );
        if (ch.action === "delete") {
          deleteVariable({
            repoId: id,
            branch: pr.target_branch,
            environment: pr.environment,
            filePath: ch.filePath,
            name: ch.name,
          });
          recorded.push({
            action: "delete",
            name: ch.name,
            filePath: ch.filePath,
            ciphertext: null,
            previousCiphertext: prev?.ciphertext ?? null,
          });
        } else if (ch.ciphertext) {
          upsertVariable({
            repoId: id,
            branch: pr.target_branch,
            environment: pr.environment,
            filePath: ch.filePath,
            name: ch.name,
            ciphertext: ch.ciphertext,
            userId: user.id,
          });
          recorded.push({
            action: prev ? "update" : "add",
            name: ch.name,
            filePath: ch.filePath,
            ciphertext: ch.ciphertext,
            previousCiphertext: prev?.ciphertext ?? null,
          });
        }
      }

      createCommit({
        repoId: id,
        branch: pr.target_branch,
        environment: pr.environment,
        authorId: user.id,
        authorEmail: user.email,
        message: `Merge PR #${pr.number}: ${pr.title}`,
        changes: recorded,
      });

      const updated = updatePullRequestStatus(
        id,
        prId,
        "merged",
        pr.reviewer_email ?? user.email
      );
      addAudit({
        userId: user.id,
        repoId: id,
        action: "pr.merge",
        targetName: `#${pr.number}`,
        branch: pr.target_branch,
        environment: pr.environment,
      });
      return json({ pullRequest: updated });
    }

    if (action === "close") {
      if (pr.status === "merged") {
        throw new HttpError("Merged pull requests cannot be closed.", 400);
      }
      const updated = updatePullRequestStatus(id, prId, "closed");
      addAudit({
        userId: user.id,
        repoId: id,
        action: "pr.close",
        targetName: `#${pr.number}`,
        branch: pr.target_branch,
        environment: pr.environment,
      });
      return json({ pullRequest: updated });
    }

    throw new HttpError("Unsupported pull request action.", 400);
  } catch (err) {
    return handle("pullRequests.patch", err);
  }
}
