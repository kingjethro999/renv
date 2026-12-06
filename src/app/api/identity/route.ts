import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { addAudit, setIdentity } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const SPKI_RE = /^[A-Za-z0-9_-]{80,400}$/;
const WRAPPED_RE =
  /^v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/;

/**
 * Stores the user's ECDH identity public key and its vault-wrapped
 * private key. The private key itself never reaches the server
 * unwrapped — only the wrapped blob (decryptable solely by the vault).
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`identity-set:${user.id}`, 5, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const publicKey = body.publicKeySpki;
    const wrappedPrivateKey = body.wrappedPrivateKey;
    if (typeof publicKey !== "string" || !SPKI_RE.test(publicKey)) {
      throw new HttpError("Invalid identity public key.", 400);
    }
    if (
      typeof wrappedPrivateKey !== "string" ||
      wrappedPrivateKey.length > 2048 ||
      !WRAPPED_RE.test(wrappedPrivateKey)
    ) {
      throw new HttpError("Invalid wrapped identity key.", 400);
    }
    setIdentity(user.id, publicKey, wrappedPrivateKey);
    addAudit({
      userId: user.id,
      repoId: null,
      action: user.identity_public_key ? "identity.rotate" : "identity.setup",
    });
    return json({ ok: true });
  } catch (err) {
    return handle("identity.set", err);
  }
}
