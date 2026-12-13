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
  approveDeviceCode,
  denyDeviceCode,
} from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = await readJson(req);
    const userCode =
      typeof body.userCode === "string" ? body.userCode.trim() : "";
    const decision = body.decision;

    if (!userCode) throw new HttpError("Missing device code.", 400);
    if (decision !== "approve" && decision !== "deny") {
      throw new HttpError("Decision must be approve or deny.", 400);
    }

    const ok =
      decision === "approve"
        ? approveDeviceCode(userCode, user.id)
        : denyDeviceCode(userCode);

    if (!ok) {
      throw new HttpError(
        "Device code is invalid, expired, or already used.",
        409
      );
    }

    addAudit({
      userId: user.id,
      repoId: null,
      action: decision === "approve" ? "cli.device.approve" : "cli.device.deny",
      targetName: userCode.toUpperCase(),
    });

    return json({ ok: true, decision });
  } catch (err) {
    return handle("cli.device.approve", err);
  }
}
