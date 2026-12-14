/**
 * Renv vault cryptography, client-side only (WebCrypto).
 *
 * Zero-retention model (adapted from zelthia's split-key envelope):
 * - A vault passphrase derives a KEK via PBKDF2-HMAC-SHA256 (600k iters,
 *   the strongest KDF native to WebCrypto; Argon2id needs WASM).
 * - The KEK wraps a random 256-bit vault DEK. Only the salt + wrapped DEK
 *   ever leave the device (server stores those blobs, never keys).
 * - Each repository has its own DEK, wrapped by the vault DEK.
 * - Variable values are AES-256-GCM fields `enc:v1$iv$tag$ct` with AAD
 *   binding ciphertext to repo/branch/environment/name.
 * Keys live only in this module's memory, never in localStorage or session.
 */

const PBKDF2_ITERATIONS = 600_000;
const IV_BYTES = 12;
const TAG_BYTES = 16;

function bytesToB64url(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function b64urlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, "=");
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

export function generateSalt(): string {
  return bytesToB64url(crypto.getRandomValues(new Uint8Array(16)));
}

async function deriveKek(
  passphrase: string,
  saltB64url: string
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: b64urlToBytes(saltB64url),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    base,
    256
  );
  return crypto.subtle.importKey(
    "raw",
    bits,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt", "wrapKey", "unwrapKey"]
  );
}

export async function generateDek(): Promise<CryptoKey> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM" },
    true,
    ["encrypt", "decrypt", "wrapKey", "unwrapKey"]
  );
}

function splitTag(combined: ArrayBuffer): { ct: Uint8Array; tag: Uint8Array } {
  const bytes = new Uint8Array(combined);
  return {
    ct: bytes.subarray(0, bytes.length - TAG_BYTES),
    tag: bytes.subarray(bytes.length - TAG_BYTES),
  };
}

/** Wrap the vault DEK under a passphrase-derived KEK. Format: v1$salt$iv$tag$ct */
export async function setupVault(passphrase: string): Promise<{
  salt: string;
  wrappedVaultKey: string;
  dek: CryptoKey;
}> {
  const salt = generateSalt();
  const kek = await deriveKek(passphrase, salt);
  const dek = await generateDek();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    dek,
    kek,
    { name: "AES-GCM", iv }
  );
  const { ct, tag } = splitTag(wrapped);
  const wrappedVaultKey = [
    "v1",
    salt,
    bytesToB64url(iv),
    bytesToB64url(tag),
    bytesToB64url(ct),
  ].join("$");
  return { salt, wrappedVaultKey, dek };
}

/** Unwrap the vault DEK with a passphrase. Throws on wrong passphrase. */
export async function unlockVault(
  passphrase: string,
  wrappedVaultKey: string
): Promise<CryptoKey> {
  const parts = wrappedVaultKey.split("$");
  if (parts.length !== 5 || parts[0] !== "v1") {
    throw new Error("Invalid wrapped vault key format");
  }
  const [, salt, ivB64, tagB64, ctB64] = parts;
  const kek = await deriveKek(passphrase, salt!);
  const combined = new Uint8Array(b64urlToBytes(ctB64!).length + TAG_BYTES);
  combined.set(b64urlToBytes(ctB64!));
  combined.set(b64urlToBytes(tagB64!), combined.length - TAG_BYTES);
  return crypto.subtle.unwrapKey(
    "raw",
    combined,
    kek,
    { name: "AES-GCM", iv: b64urlToBytes(ivB64!) },
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt", "wrapKey", "unwrapKey"]
  );
}

/**
 * Re-wrap the existing vault DEK under a new passphrase without re-encrypting
 * any repositories, identity keys, or variable values.
 */
export async function rotateVaultPassphrase(
  currentPassphrase: string,
  newPassphrase: string,
  wrappedVaultKey: string
): Promise<{ salt: string; wrappedVaultKey: string; dek: CryptoKey }> {
  const parts = wrappedVaultKey.split("$");
  if (parts.length !== 5 || parts[0] !== "v1") {
    throw new Error("Invalid wrapped vault key format");
  }
  const [, oldSalt, ivB64, tagB64, ctB64] = parts;
  const oldKek = await deriveKek(currentPassphrase, oldSalt!);
  const combined = new Uint8Array(b64urlToBytes(ctB64!).length + TAG_BYTES);
  combined.set(b64urlToBytes(ctB64!));
  combined.set(b64urlToBytes(tagB64!), combined.length - TAG_BYTES);

  const extractableDek = await crypto.subtle.unwrapKey(
    "raw",
    combined,
    oldKek,
    { name: "AES-GCM", iv: b64urlToBytes(ivB64!) },
    { name: "AES-GCM" },
    true,
    ["encrypt", "decrypt", "wrapKey", "unwrapKey"]
  );

  const salt = generateSalt();
  const newKek = await deriveKek(newPassphrase, salt);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const wrapped = await crypto.subtle.wrapKey("raw", extractableDek, newKek, {
    name: "AES-GCM",
    iv,
  });
  const { ct, tag } = splitTag(wrapped);
  const nextWrappedVaultKey = [
    "v1",
    salt,
    bytesToB64url(iv),
    bytesToB64url(tag),
    bytesToB64url(ct),
  ].join("$");
  const dek = await unlockVault(newPassphrase, nextWrappedVaultKey);
  return { salt, wrappedVaultKey: nextWrappedVaultKey, dek };
}

const SHARE_AAD = "renv:share:v1";

async function wrapRaw(
  key: CryptoKey,
  kek: CryptoKey,
  prefix: "v1" | "s1",
  aad?: string,
  format: KeyFormat = "raw"
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const wrapped = await crypto.subtle.wrapKey(format, key, kek, {
    name: "AES-GCM",
    iv,
    ...(aad ? { additionalData: enc.encode(aad) } : {}),
  });
  const { ct, tag } = splitTag(wrapped);
  return [prefix, bytesToB64url(iv), bytesToB64url(tag), bytesToB64url(ct)].join("$");
}

async function unwrapRaw(
  wrapped: string,
  kek: CryptoKey,
  usages: KeyUsage[],
  aad?: string,
  format: KeyFormat = "raw",
  unwrappedAlg: AlgorithmIdentifier = { name: "AES-GCM" }
): Promise<CryptoKey> {
  const parts = wrapped.split("$");
  if (parts.length !== 4 || (parts[0] !== "v1" && parts[0] !== "s1")) {
    throw new Error("Invalid wrapped key format");
  }
  const [, ivB64, tagB64, ctB64] = parts;
  const ct = b64urlToBytes(ctB64!);
  const combined = new Uint8Array(ct.length + TAG_BYTES);
  combined.set(ct);
  combined.set(b64urlToBytes(tagB64!), ct.length);
  return crypto.subtle.unwrapKey(
    format,
    combined,
    kek,
    {
      name: "AES-GCM",
      iv: b64urlToBytes(ivB64!),
      ...(aad ? { additionalData: enc.encode(aad) } : {}),
    },
    unwrappedAlg,
    false,
    usages
  );
}

/** Wrap a repository DEK under the vault DEK. Format: v1$iv$tag$ct */
export async function wrapRepoKey(
  repoDek: CryptoKey,
  vaultDek: CryptoKey
): Promise<string> {
  return wrapRaw(repoDek, vaultDek, "v1");
}

export async function unwrapRepoKey(
  wrapped: string,
  vaultDek: CryptoKey
): Promise<CryptoKey> {
  return unwrapRaw(wrapped, vaultDek, ["encrypt", "decrypt"]);
}

/* ---------- identity keys (ECDH P-256) ----------
 * A per-user identity keypair is generated at vault setup. The public
 * key (SPKI, base64url) is stored server-side; the private key is
 * wrapped by the vault DEK and never leaves the device unwrapped.
 * Sharing a repo key = ECDH-derive a one-off AES key with the
 * recipient's public key and wrap the repo DEK under it
 * (format s1$iv$tag$ct, AAD-bound to renv:share:v1).
 */

export async function generateIdentityKeyPair(): Promise<{
  publicKeySpki: string;
  privateKey: CryptoKey;
}> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"]
  );
  const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
  return {
    publicKeySpki: bytesToB64url(new Uint8Array(spki)),
    privateKey: pair.privateKey,
  };
}

export async function wrapIdentityPrivate(
  privateKey: CryptoKey,
  vaultDek: CryptoKey
): Promise<string> {
  return wrapRaw(privateKey, vaultDek, "v1", undefined, "pkcs8");
}

export async function unwrapIdentityPrivate(
  wrapped: string,
  vaultDek: CryptoKey
): Promise<CryptoKey> {
  return unwrapRaw(wrapped, vaultDek, ["deriveKey", "deriveBits"], undefined, "pkcs8", {
    name: "ECDH",
    namedCurve: "P-256",
  } as EcKeyAlgorithm);
}

async function deriveSharedKey(
  ownPrivate: CryptoKey,
  peerPublicSpkiB64: string
): Promise<CryptoKey> {
  const peer = await crypto.subtle.importKey(
    "spki",
    b64urlToBytes(peerPublicSpkiB64),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  return crypto.subtle.deriveKey(
    { name: "ECDH", public: peer },
    ownPrivate,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"]
  );
}

/** Wrap a key for a recipient identity. Format: s1$iv$tag$ct */
export async function wrapForRecipient(
  key: CryptoKey,
  ownPrivate: CryptoKey,
  peerPublicSpkiB64: string
): Promise<string> {
  const shared = await deriveSharedKey(ownPrivate, peerPublicSpkiB64);
  return wrapRaw(key, shared, "s1", SHARE_AAD);
}

export async function unwrapForRecipient(
  wrapped: string,
  ownPrivate: CryptoKey,
  peerPublicSpkiB64: string
): Promise<CryptoKey> {
  const shared = await deriveSharedKey(ownPrivate, peerPublicSpkiB64);
  return unwrapRaw(wrapped, shared, ["encrypt", "decrypt"], SHARE_AAD);
}

export const fieldAad = (
  repoId: string,
  branch: string,
  environment: string,
  name: string
): string => `renv:v1:repo:${repoId}:${branch}:${environment}:${name}`;

/** Encrypt a variable value. Format: enc:v1$iv$tag$ct (base64url parts). */
export async function encryptField(
  plaintext: string,
  dek: CryptoKey,
  aad: string
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const combined = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(aad) },
    dek,
    enc.encode(plaintext)
  );
  const { ct, tag } = splitTag(combined);
  return `enc:v1$${bytesToB64url(iv)}$${bytesToB64url(tag)}$${bytesToB64url(ct)}`;
}

export async function decryptField(
  encoded: string,
  dek: CryptoKey,
  aad: string
): Promise<string> {
  const parts = encoded.split("$");
  if (parts.length !== 4 || parts[0] !== "enc:v1") {
    throw new Error("Invalid encrypted field format");
  }
  const [, ivB64, tagB64, ctB64] = parts;
  const ct = b64urlToBytes(ctB64!);
  const combined = new Uint8Array(ct.length + TAG_BYTES);
  combined.set(ct);
  combined.set(b64urlToBytes(tagB64!), ct.length);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64urlToBytes(ivB64!), additionalData: enc.encode(aad) },
    dek,
    combined
  );
  return dec.decode(plain);
}

/* ---------- in-memory vault session (never persisted) ---------- */

let memoryDek: CryptoKey | null = null;

export function setVaultDek(dek: CryptoKey): void {
  memoryDek = dek;
}

export function getVaultDek(): CryptoKey | null {
  return memoryDek;
}

export function clearVaultDek(): void {
  memoryDek = null;
  memoryIdentityPrivate = null;
}

let memoryIdentityPrivate: CryptoKey | null = null;

export function setIdentityPrivate(key: CryptoKey | null): void {
  memoryIdentityPrivate = key;
}

export function getIdentityPrivate(): CryptoKey | null {
  return memoryIdentityPrivate;
}
