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
  createBranch,
  deleteBranch,
  getAccessibleRepo,
  getBranch,
  getOwnedRepo,
  listBranches,
  setBranchProtection,
  upsertVariable,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const BRANCH_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/;
const ENVIRONMENTS = new Set(["development", "staging", "production"]);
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
    return json({ branches: listBranches(id) });
  } catch (err) {
    return handle("branches.list", err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`branches-write:${user.id}`, 40, 60_000);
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
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const baseBranch =
      typeof body.baseBranch === "string" && body.baseBranch.trim()
        ? body.baseBranch.trim()
        : "main";
    const protectedFlag = Boolean(body.protected);

    if (!BRANCH_RE.test(name) || name.includes("..")) {
      throw new HttpError("Invalid branch name.", 400);
    }
    if (getBranch(id, name)) {
      throw new HttpError(`Branch "${name}" already exists.`, 409);
    }

    const branch = createBranch({
      repoId: id,
      name,
      baseBranch,
      protectedFlag,
      createdBy: user.id,
    });

    // Optional encrypted snapshot copy re-encrypted client-side for the new branch AAD.
    if (Array.isArray(body.initialVariables)) {
      for (const item of body.initialVariables.slice(0, 200)) {
        if (!item || typeof item !== "object") continue;
        const rec = item as Record<string, unknown>;
        const varName = rec.name;
        const env = rec.environment;
        const ciphertext = rec.ciphertext;
        const filePath =
          typeof rec.filePath === "string" && rec.filePath.trim()
            ? rec.filePath.trim()
            : ".env";
        if (
          typeof varName === "string" &&
          NAME_RE.test(varName) &&
          typeof env === "string" &&
          ENVIRONMENTS.has(env) &&
          typeof ciphertext === "string" &&
          ciphertext.startsWith("enc:v1$")
        ) {
          upsertVariable({
            repoId: id,
            branch: name,
            environment: env,
            filePath,
            name: varName,
            ciphertext,
            userId: user.id,
          });
        }
      }
    }

    addAudit({
      userId: user.id,
      repoId: id,
      action: "branch.create",
      branch: name,
      targetName: baseBranch,
    });
    return json({ branch }, 201);
  } catch (err) {
    return handle("branches.create", err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Only the repository owner can change protection.", 403);
    }
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const protectedFlag = Boolean(body.protected);
    if (!BRANCH_RE.test(name)) {
      throw new HttpError("Invalid branch name.", 400);
    }
    const updated = setBranchProtection(id, name, protectedFlag);
    if (!updated) throw new HttpError("Branch not found.", 404);
    addAudit({
      userId: user.id,
      repoId: id,
      action: protectedFlag ? "branch.protect" : "branch.unprotect",
      branch: name,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("branches.patch", err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Only the repository owner can delete branches.", 403);
    }
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name === "main") {
      throw new HttpError("The main branch cannot be deleted.", 400);
    }
    const removed = deleteBranch(id, name);
    if (!removed) throw new HttpError("Branch not found.", 404);
    addAudit({
      userId: user.id,
      repoId: id,
      action: "branch.delete",
      branch: name,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("branches.delete", err);
  }
}
