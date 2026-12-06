import {
  assertSameOrigin,
  clientIp,
  handle,
  HttpError,
  json,
  readJson,
} from "@/lib/server/http";
import { upsertUser } from "@/lib/server/db";
import { verifyIdToken } from "@/lib/server/firebase-verify";
import { rateLimit } from "@/lib/server/rate-limit";
import { createSession, destroySession } from "@/lib/server/session";

/**
 * Exchange a verified Firebase ID token for an app session cookie.
 * The database stores only sha256(token) — see lib/server/session.ts.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const limit = rateLimit(`auth-session:${clientIp(req)}`, 10, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const idToken = body.idToken;
    if (typeof idToken !== "string" || idToken.length === 0 || idToken.length > 8192) {
      throw new HttpError("Missing sign-in token.", 400);
    }
    const identity = await verifyIdToken(idToken);
    const user = upsertUser({
      firebaseUid: identity.uid,
      email: identity.email,
      displayName: identity.displayName,
    });
    await createSession(user.id);
    return json({
      ok: true,
      user: { id: user.id, email: user.email, displayName: user.display_name },
    });
  } catch (err) {
    return handle("auth.session", err);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    await destroySession();
    return json({ ok: true });
  } catch (err) {
    return handle("auth.session.delete", err);
  }
}
