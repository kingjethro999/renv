#!/usr/bin/env node
/** Vault crypto roundtrip tests. Run: node scripts/test_vault.mjs */
import assert from "node:assert/strict";
import {
  decryptField,
  encryptField,
  fieldAad,
  generateDek,
  generateIdentityKeyPair,
  setupVault,
  unlockVault,
  unwrapForRecipient,
  unwrapIdentityPrivate,
  unwrapRepoKey,
  wrapForRecipient,
  wrapIdentityPrivate,
  wrapRepoKey,
} from "../src/lib/vault.ts";

const PASS = "correct horse battery staple";

// Vault setup → wrong passphrase fails → right passphrase unwraps.
const { salt, wrappedVaultKey, dek } = await setupVault(PASS);
assert.match(salt, /^[A-Za-z0-9_-]{16,64}$/);
assert.match(wrappedVaultKey, /^v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);

await assert.rejects(() => unlockVault("wrong passphrase", wrappedVaultKey));
const unlocked = await unlockVault(PASS, wrappedVaultKey);
assert.ok(unlocked, "vault unlocks with correct passphrase");

// Repository key wrapping under the vault DEK.
const repoDek = await generateDek();
const wrappedRepo = await wrapRepoKey(repoDek, unlocked);
assert.match(wrappedRepo, /^v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
const repoDek2 = await unwrapRepoKey(wrappedRepo, unlocked);
assert.ok(repoDek2);

// Field encryption: roundtrip, AAD binding, tamper detection.
const aad = fieldAad("repo-1", "main", "production", "DATABASE_URL");
const ct = await encryptField("postgres://secret-value", repoDek2, aad);
assert.match(ct, /^enc:v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
assert.equal(await decryptField(ct, repoDek2, aad), "postgres://secret-value");

await assert.rejects(() =>
  decryptField(ct, repoDek2, fieldAad("repo-1", "main", "production", "OTHER"))
);
await assert.rejects(() => decryptField(ct, repoDek2, fieldAad("repo-2", "main", "production", "DATABASE_URL")));
const tampered = ct.slice(0, -2) + "AA";
await assert.rejects(() => decryptField(tampered, repoDek2, aad));
await assert.rejects(() => decryptField(ct, dek, aad));


// Identity keypair + ECDH sharing roundtrip (A shares repo key with B).
const idA = await generateIdentityKeyPair();
const idB = await generateIdentityKeyPair();
const wrappedPriv = await wrapIdentityPrivate(idA.privateKey, unlocked);
const privA = await unwrapIdentityPrivate(wrappedPriv, unlocked);
assert.ok(privA);
const shareWrapped = await wrapForRecipient(repoDek, privA, idB.publicKeySpki);
assert.match(shareWrapped, /^s1\$/);
const repoKeyForB = await unwrapForRecipient(shareWrapped, idB.privateKey, idA.publicKeySpki);
assert.equal(await decryptField(ct, repoKeyForB, aad), "postgres://secret-value");
const idC = await generateIdentityKeyPair();
await assert.rejects(() => unwrapForRecipient(shareWrapped, idC.privateKey, idA.publicKeySpki));

console.log("vault crypto: all tests passed");
