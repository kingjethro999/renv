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
  getAccessibleRepo,
  getBranch,
  getCommit,
  listCommits,
  upsertVariable,
  type CommitChange,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc) throw new HttpError("Repository not found.", 404);
    const branch = new URL(req.url).searchParams.get("branch");
    return json({ commits: listCommits(id, branch) });
  } catch (err) {
    return handle("commits.list", err);
  }
}

/**
 * Append-only rollback: restores the previous ciphertext state from the target
 * commit and records a new rollback commit rather than rewriting history.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`commits-rollback:${user.id}`, 30, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc || acc.access === "org") {
      throw new HttpError("Repository access required.", 403);
    }

    const body = await readJson(req);
    const commitId = typeof body.commitId === "string" ? body.commitId : "";
    const target = getCommit(id, commitId);
    if (!target) throw new HttpError("Commit not found.", 404);

    const branchRow = getBranch(id, target.branch);
    if (branchRow?.protected === 1 && acc.access !== "owner") {
      throw new HttpError(
        `Branch "${target.branch}" is protected.`,
        409
      );
    }

    const changes = JSON.parse(target.changes_json) as CommitChange[];
    const rollbackChanges: CommitChange[] = [];

    for (const ch of changes) {
      if (ch.action === "add") {
        deleteVariable({
          repoId: id,
          branch: target.branch,
          environment: target.environment,
          filePath: ch.filePath,
          name: ch.name,
        });
        rollbackChanges.push({
          action: "rollback",
          name: ch.name,
          filePath: ch.filePath,
          ciphertext: null,
          previousCiphertext: ch.ciphertext ?? null,
        });
      } else if (ch.previousCiphertext) {
        upsertVariable({
          repoId: id,
          branch: target.branch,
          environment: target.environment,
          filePath: ch.filePath,
          name: ch.name,
          ciphertext: ch.previousCiphertext,
          userId: user.id,
        });
        rollbackChanges.push({
          action: "rollback",
          name: ch.name,
          filePath: ch.filePath,
          ciphertext: ch.previousCiphertext,
          previousCiphertext: ch.ciphertext ?? null,
        });
      }
    }

    const commit = createCommit({
      repoId: id,
      branch: target.branch,
      environment: target.environment,
      authorId: user.id,
      authorEmail: user.email,
      message: `Rollback ${target.short_sha}: ${target.message}`,
      changes: rollbackChanges,
    });

    addAudit({
      userId: user.id,
      repoId: id,
      action: "commit.rollback",
      targetName: target.short_sha,
      branch: target.branch,
      environment: target.environment,
    });

    return json({ commit }, 201);
  } catch (err) {
    return handle("commits.rollback", err);
  }
}
