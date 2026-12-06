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
  deleteVariable,
  getAccessibleRepo,
  listVariables,
  upsertVariable,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const ENVIRONMENTS = new Set(["development", "staging", "production"]);
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.]*$/;
const BRANCH_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/;

function requireDecryptable(repoId: string, userId: string) {
  const acc = getAccessibleRepo(repoId, userId);
  if (!acc) throw new HttpError("Repository not found.", 404);
  if (acc.access === "org") {
    throw new HttpError(
      "No repository key has been shared to your identity yet. Ask the owner to share it.",
      403
    );
  }
  return acc;
}

function target(req: Request, url: URL) {
  const branch = url.searchParams.get("branch") ?? "main";
  const environment = url.searchParams.get("environment") ?? "development";
  if (!BRANCH_RE.test(branch) || branch.includes("..")) {
    throw new HttpError("Invalid branch.", 400);
  }
  if (!ENVIRONMENTS.has(environment)) {
    throw new HttpError("Invalid environment.", 400);
  }
  return { branch, environment };
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    requireDecryptable(id, user.id);
    const { branch, environment } = target(req, new URL(req.url));
    return json({ variables: listVariables(id, branch, environment) });
  } catch (err) {
    return handle("variables.list", err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`variables-write:${user.id}`, 120, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const { id } = await params;
    requireDecryptable(id, user.id);
    const body = await readJson(req);
    const branch = typeof body.branch === "string" ? body.branch : "main";
    const environment =
      typeof body.environment === "string"
        ? body.environment
        : "development";
    const name = body.name;
    const ciphertext = body.ciphertext;
    if (!BRANCH_RE.test(branch) || branch.includes("..")) {
      throw new HttpError("Invalid branch.", 400);
    }
    if (!ENVIRONMENTS.has(environment)) {
      throw new HttpError("Invalid environment.", 400);
    }
    if (typeof name !== "string" || !NAME_RE.test(name) || name.length > 128) {
      throw new HttpError("Invalid variable name.", 400);
    }
    if (
      typeof ciphertext !== "string" ||
      !ciphertext.startsWith("enc:v1$") ||
      ciphertext.length > 70_000
    ) {
      throw new HttpError("Invalid encrypted value.", 400);
    }
    const row = upsertVariable({
      repoId: id,
      branch,
      environment,
      name,
      ciphertext,
      userId: user.id,
    });
    addAudit({
      userId: user.id,
      repoId: id,
      action: "variable.upsert",
      targetName: name,
      branch,
      environment,
    });
    return json({ variable: row }, 201);
  } catch (err) {
    return handle("variables.upsert", err);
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
    requireDecryptable(id, user.id);
    const body = await readJson(req);
    const branch = typeof body.branch === "string" ? body.branch : "main";
    const environment =
      typeof body.environment === "string"
        ? body.environment
        : "development";
    const name = body.name;
    if (typeof name !== "string" || !NAME_RE.test(name)) {
      throw new HttpError("Invalid variable name.", 400);
    }
    const removed = deleteVariable({ repoId: id, branch, environment, name });
    if (!removed) throw new HttpError("Variable not found.", 404);
    addAudit({
      userId: user.id,
      repoId: id,
      action: "variable.delete",
      targetName: name,
      branch,
      environment,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("variables.delete", err);
  }
}
