import {
  generateIdentityKeyPair,
  getIdentityPrivate,
  getVaultDek,
  setIdentityPrivate,
  unwrapIdentityPrivate,
  wrapIdentityPrivate,
} from "./vault";

interface MeIdentityResponse {
  vault?: {
    identity?: {
      publicKey: string | null;
      wrappedIdentityKey: string | null;
    };
  };
}

/**
 * Ensure this device has the user's identity private key in memory:
 * unwraps the server-stored wrapped blob with the vault DEK, or
 * generates a fresh keypair (first unlock) and stores its wrapped form.
 * Returns null when the vault is locked or setup could not complete —
 * sharing features check for null and disable themselves honestly.
 */
export async function ensureIdentityPrivate(
  vaultDek?: CryptoKey
): Promise<CryptoKey | null> {
  const dek = vaultDek ?? getVaultDek();
  if (!dek) return null;
  const existing = getIdentityPrivate();
  if (existing) return existing;

  try {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    const me = (await res.json()) as MeIdentityResponse;
    const identity = me.vault?.identity;
    if (identity?.wrappedIdentityKey) {
      const priv = await unwrapIdentityPrivate(identity.wrappedIdentityKey, dek);
      setIdentityPrivate(priv);
      return priv;
    }
    const pair = await generateIdentityKeyPair();
    const wrapped = await wrapIdentityPrivate(pair.privateKey, dek);
    const save = await fetch("/api/identity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicKeySpki: pair.publicKeySpki,
        wrappedPrivateKey: wrapped,
      }),
    });
    if (!save.ok) return null;
    setIdentityPrivate(pair.privateKey);
    return pair.privateKey;
  } catch {
    return null;
  }
}
