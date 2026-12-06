#!/usr/bin/env node
/** Vault crypto roundtrip tests. Run: node scripts/test_vault.mjs */
import assert from "node:assert/strict";
import {
  decryptField,
  encryptField,
  fieldAad,
  generateDek,
  setupVault,
  unlockVault,
  unwrapRepoKey,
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

console.log("vault crypto: all tests passed");
