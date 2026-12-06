import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { addAudit, setVault } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const SALT_RE = /^[A-Za-z0-9_-]{16,64}$/;
const WRAPPED_RE =
  /^v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/;

/**
 * Stores the user's vault salt + wrapped vault key. The server never
 * sees the passphrase, the derived KEK, or the unwrapped DEK —
 * zero-retention by construction.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`vault-setup:${user.id}`, 5, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const salt = body.salt;
    const wrappedVaultKey = body.wrappedVaultKey;
    if (typeof salt !== "string" || !SALT_RE.test(salt)) {
      throw new HttpError("Invalid vault salt.", 400);
    }
    if (
      typeof wrappedVaultKey !== "string" ||
      wrappedVaultKey.length > 512 ||
      !WRAPPED_RE.test(wrappedVaultKey)
    ) {
      throw new HttpError("Invalid wrapped vault key.", 400);
    }
    setVault(user.id, salt, wrappedVaultKey);
    addAudit({
      userId: user.id,
      repoId: null,
      action: user.wrapped_vault_key ? "vault.rotate" : "vault.setup",
    });
    return json({ ok: true });
  } catch (err) {
    return handle("vault.setup", err);
  }
}
