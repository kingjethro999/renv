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
  createPullRequest,
  getAccessibleRepo,
  listPullRequests,
  type CommitChange,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const ENVIRONMENTS = new Set(["development", "staging", "production"]);
const BRANCH_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/;
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.]*$/;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc) throw new HttpError("Repository not found.", 404);
    return json({ pullRequests: listPullRequests(id) });
  } catch (err) {
    return handle("pullRequests.list", err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`pr-create:${user.id}`, 30, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc || acc.access === "org") {
      throw new HttpError("Repository key access required.", 403);
    }

    const body = await readJson(req);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const sourceBranch =
      typeof body.sourceBranch === "string"
        ? body.sourceBranch.trim()
        : "development";
    const targetBranch =
      typeof body.targetBranch === "string" ? body.targetBranch.trim() : "main";
    const environment =
      typeof body.environment === "string"
        ? body.environment
        : "production";

    if (title.length < 2 || title.length > 140) {
      throw new HttpError("Pull request title must be 2 to 140 characters.", 400);
    }
    if (!BRANCH_RE.test(sourceBranch) || !BRANCH_RE.test(targetBranch)) {
      throw new HttpError("Invalid branch name.", 400);
    }
    if (!ENVIRONMENTS.has(environment)) {
      throw new HttpError("Invalid environment.", 400);
    }
    if (!Array.isArray(body.changes) || body.changes.length === 0) {
      throw new HttpError("Include at least one encrypted variable change.", 400);
    }

    const changes: CommitChange[] = [];
    for (const raw of body.changes.slice(0, 100)) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const action = item.action;
      const name = item.name;
      const filePath =
        typeof item.filePath === "string" && item.filePath.trim()
          ? item.filePath.trim()
          : ".env";
      const ciphertext = item.ciphertext;
      if (
        (action !== "add" && action !== "update" && action !== "delete") ||
        typeof name !== "string" ||
        !NAME_RE.test(name)
      ) {
        throw new HttpError("Invalid change entry.", 400);
      }
      if (
        action !== "delete" &&
        (typeof ciphertext !== "string" || !ciphertext.startsWith("enc:v1$"))
      ) {
        throw new HttpError("All variable values must be encrypted client-side.", 400);
      }
      changes.push({
        action,
        name,
        filePath,
        ciphertext: action === "delete" ? null : (ciphertext as string),
      });
    }

    const pr = createPullRequest({
      repoId: id,
      title,
      description,
      sourceBranch,
      targetBranch,
      environment,
      authorId: user.id,
      authorEmail: user.email,
      changes,
    });

    addAudit({
      userId: user.id,
      repoId: id,
      action: "pr.create",
      targetName: `#${pr.number} ${pr.title}`,
      branch: targetBranch,
      environment,
    });

    return json({ pullRequest: pr }, 201);
  } catch (err) {
    return handle("pullRequests.create", err);
  }
}
