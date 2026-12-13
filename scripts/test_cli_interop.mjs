import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  wrapForRecipient,
  wrapIdentityPrivate,
  wrapRepoKey,
} from "../src/lib/vault.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const cliDir = path.join(repoRoot, "cli");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "renv-interop-"));
const inPath = path.join(tmpDir, "in.json");
const outPath = path.join(tmpDir, "out.json");

try {
  const passphrase = "correct horse battery staple";
  const vaultBPass = "recipient vault passphrase 42";
  const repoId = "repo_12345";
  const branch = "main";
  const environment = "production";
  const varName = "DATABASE_URL";
  const expectedPlain = "postgres://renv:secret@db.internal:5432/app";

  const vaultA = await setupVault(passphrase);
  const vaultB = await setupVault(vaultBPass);
  const repoDek = await generateDek();
  const wrappedRepoKey = await wrapRepoKey(repoDek, vaultA.dek);

  const idA = await generateIdentityKeyPair();
  const idB = await generateIdentityKeyPair();
  const wrappedPrivA = await wrapIdentityPrivate(idA.privateKey, vaultA.dek);
  const wrappedPrivB = await wrapIdentityPrivate(idB.privateKey, vaultB.dek);
  const shareWrapped = await wrapForRecipient(
    repoDek,
    idA.privateKey,
    idB.publicKeySpki,
  );

  const aad = fieldAad(repoId, branch, environment, varName);
  const ciphertext = await encryptField(expectedPlain, repoDek, aad);

  fs.writeFileSync(
    inPath,
    JSON.stringify({
      passphrase,
      wrappedVaultKey: vaultA.wrappedVaultKey,
      wrappedRepoKey,
      wrappedPrivA,
      pubA: idA.publicKeySpki,
      pubB: idB.publicKeySpki,
      wrappedPrivB,
      shareWrapped,
      ciphertext,
      repoId,
      branch,
      environment,
      varName,
      expectedPlain,
      vaultBPass,
      wrappedVaultB: vaultB.wrappedVaultKey,
    }),
  );

  execFileSync(
    "go",
    ["test", "-v", "./internal/crypto", "-run", "^TestWebCryptoInterop$"],
    {
      cwd: cliDir,
      env: {
        ...process.env,
        RENV_INTEROP_IN: inPath,
        RENV_INTEROP_OUT: outPath,
      },
      stdio: "inherit",
    },
  );

  const goOut = JSON.parse(fs.readFileSync(outPath, "utf8"));
  assert.ok(goOut.goCipher, "expected goCipher from Go test");
  assert.ok(goOut.goPub, "expected goPub from Go test");
  assert.ok(goOut.goWrappedPriv, "expected goWrappedPriv from Go test");
  assert.ok(goOut.goShareForB, "expected goShareForB from Go test");

  // Decrypt Go-encrypted field in Node WebCrypto
  const unlockedA = await unlockVault(passphrase, vaultA.wrappedVaultKey);
  assert.ok(unlockedA);
  const decryptedGoField = await decryptField(goOut.goCipher, repoDek, aad);
  assert.equal(decryptedGoField, "from-go-cli-secret-99");

  // Unwrap Go-wrapped identity private key in Node WebCrypto
  const recoveredGoPriv = await unwrapIdentityPrivate(
    goOut.goWrappedPriv,
    vaultA.dek,
  );
  assert.ok(recoveredGoPriv);

  // Unwrap Go-created ECDH share in Node WebCrypto as recipient B
  const recoveredBPriv = await unwrapIdentityPrivate(wrappedPrivB, vaultB.dek);
  const sharedRepoKeyInNode = await unwrapForRecipient(
    goOut.goShareForB,
    recoveredBPriv,
    goOut.goPub,
  );
  const decryptedByB = await decryptField(
    goOut.goCipher,
    sharedRepoKeyInNode,
    aad,
  );
  assert.equal(decryptedByB, "from-go-cli-secret-99");

  // Also test Go's wrapped private key can decrypt a new Node share for Go
  const shareNodeToGo = await wrapForRecipient(
    repoDek,
    idB.privateKey,
    goOut.goPub,
  );
  const unwrappedWithGoPriv = await unwrapForRecipient(
    shareNodeToGo,
    recoveredGoPriv,
    idB.publicKeySpki,
  );
  assert.equal(
    await decryptField(ciphertext, unwrappedWithGoPriv, aad),
    expectedPlain,
  );

  console.log("WebCrypto <-> Go CLI crypto interop verified (AES-GCM, PBKDF2, PKCS8, SPKI, ECDH P-256).");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
