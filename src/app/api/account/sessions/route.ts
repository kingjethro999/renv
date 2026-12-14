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
  listUserSessions,
  revokeOtherUserSessions,
  revokeUserSessionByPrefix,
} from "@/lib/server/db";
import { getCurrentSessionHash } from "@/lib/server/session";

export async function GET() {
  try {
    const user = await requireUser();
    const currentHash = await getCurrentSessionHash();
    return json({ sessions: listUserSessions(user.id, currentHash) });
  } catch (err) {
    return handle("account.sessions.list", err);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = await readJson(req);
    const currentHash = await getCurrentSessionHash();

    if (body.allOthers === true) {
      if (!currentHash) {
        throw new HttpError("Active session required.", 401);
      }
      const revoked = revokeOtherUserSessions(user.id, currentHash);
      addAudit({
        userId: user.id,
        repoId: null,
        action: "account.sessions.revoke_others",
        targetName: String(revoked),
      });
      return json({
        revoked,
        sessions: listUserSessions(user.id, currentHash),
      });
    }

    const sessionId =
      typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    if (!/^[a-f0-9]{12}$/.test(sessionId)) {
      throw new HttpError("Invalid session identifier.", 400);
    }
    if (currentHash && currentHash.startsWith(sessionId)) {
      throw new HttpError(
        "Use Sign out to revoke your current browser session.",
        400
      );
    }

    const removed = revokeUserSessionByPrefix(user.id, sessionId);
    if (!removed) throw new HttpError("Session not found.", 404);

    addAudit({
      userId: user.id,
      repoId: null,
      action: "account.session.revoke",
      targetName: sessionId,
    });
    return json({ ok: true, sessions: listUserSessions(user.id, currentHash) });
  } catch (err) {
    return handle("account.sessions.revoke", err);
  }
}
