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
  createPolicy,
  deletePolicy,
  getAccessibleRepo,
  getOwnedRepo,
  listPolicies,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc) throw new HttpError("Repository not found.", 404);
    return json({ policies: listPolicies(id) });
  } catch (err) {
    return handle("policies.list", err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`policies-write:${user.id}`, 40, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const { id } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Only the repository owner can manage policies.", 403);
    }
    const body = await readJson(req);
    const subjectEmail =
      typeof body.subjectEmail === "string" ? body.subjectEmail.trim() : "";
    const action = typeof body.action === "string" ? body.action.trim() : "";
    const resource =
      typeof body.resource === "string" ? body.resource.trim() : "";
    const effect = body.effect;

    if (!subjectEmail || subjectEmail.length > 160) {
      throw new HttpError("Enter a collaborator email or *.", 400);
    }
    if (!action || action.length > 80) {
      throw new HttpError("Specify a valid policy action.", 400);
    }
    if (!resource || resource.length > 160) {
      throw new HttpError("Specify a valid policy resource.", 400);
    }
    if (effect !== "allow" && effect !== "deny") {
      throw new HttpError("Effect must be allow or deny.", 400);
    }

    const policy = createPolicy({
      repoId: id,
      subjectEmail,
      action,
      resource,
      effect,
      createdBy: user.id,
    });
    addAudit({
      userId: user.id,
      repoId: id,
      action: "policy.create",
      targetName: `${effect}:${action}:${resource}`,
    });
    return json({ policy }, 201);
  } catch (err) {
    return handle("policies.create", err);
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
      throw new HttpError("Only the repository owner can manage policies.", 403);
    }
    const body = await readJson(req);
    const policyId = typeof body.policyId === "string" ? body.policyId : "";
    if (!policyId) throw new HttpError("Policy ID required.", 400);
    const removed = deletePolicy(id, policyId);
    if (!removed) throw new HttpError("Policy not found.", 404);
    addAudit({
      userId: user.id,
      repoId: id,
      action: "policy.delete",
      targetName: policyId,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("policies.delete", err);
  }
}
