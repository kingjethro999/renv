# Security model

Renv is zero-knowledge: the service stores ciphertext and wrapped keys. It
cannot decrypt a user's variables, and neither can anyone who compromises the
database alone. This page is the normative model; the README summarizes it.

## Principles

1. **Encrypt on the device.** Plaintext exists only in the user's browser or
   CLI process. Uploads are ciphertext over TLS.
2. **Keys are wrapped, never stored raw.** Every wrapped key is encrypted to a
   specific device public key or derived from a user secret.
3. **Cryptographic authorization.** Decryption permission is enforced by key
   possession, not by hiding values in the UI. A user who was never wrapped a
   repository key cannot decrypt its history, even with API access.
4. **Honest limits.** Revocation stops future access. It cannot erase
   plaintext already downloaded or photographed. Renv says this in product
   copy and docs.
5. **No platform master key.** There is no recovery backdoor held by Renv.

## Key hierarchy (hybrid)

```text
User identity key (per user, held by their devices)
  └─ wraps ─> Organization key hierarchy (per organization)
                └─ wraps ─> Repository key (per repository, rotated on
                              membership change)
                              └─ encrypts ─> file versions / variable values
Device identity (per enrolled device) receives wrapped copies of the keys its
owner is authorized for.
```

- **Users** have individual cryptographic identities.
- **Organizations** own a key hierarchy; creating an org generates keys on the
  owner's device.
- **Repositories** have a dedicated key. Authorized users/devices receive
  wrapped copies of it.
- **Devices** enroll individually. A new device receives access only after
  authorization (owner approval, recovery administrator approval, or an
  existing trusted device).
- Variable values and file contents are encrypted with the repository (or
  per-file) key using AEAD (AES-256-GCM or XChaCha20-Poly1305) with versioned
  associated data binding ciphertext to repository, branch, environment, file,
  and version.

## Recovery (no single point of failure)

Hybrid recovery, designed so Renv never gains decryption ability:

- **Recovery phrase** generated at organization setup; the owner stores it
  offline. It unwraps the organization recovery key.
- **Recovery administrators**: designated trusted people who hold shares. A
  threshold (for example 3 of 5) must approve before a replacement device is
  wrapped.
- **Trusted devices**: an existing enrolled device can approve a new one.

Loss of all paths means permanent loss of access. That is the documented
tradeoff of zero-knowledge storage; product copy must not promise otherwise.

## Authentication vs encryption

Firebase Auth (email/password, passwordless email link, GitHub, Google)
proves identity to the API. It does **not** derive encryption keys by itself:

- Password accounts derive a key-encryption key locally with Argon2id.
- OAuth-only accounts set a local passphrase or device key on first unlock.
- Passkeys, when offered, unlock device-held keys; they do not replace the
  repository key hierarchy.

API access tokens authorize access to ciphertext. Decryption requires keys.

## Permissions

IAM-style policies decide who may list, decrypt, modify, approve, or
administer — scoped by organization, repository, branch, environment, file,
or variable. Policies are enforced twice: the API checks them before serving
ciphertext, and the cryptography ensures only wrapped-key holders can read
values. Explicit deny wins over allow. Every decision is audit-logged.

Variable-level granularity means a reviewer can see that `STRIPE_SECRET_KEY`
changed, who proposed it, and why — without holding a key that decrypts the
production value.

## Sharing (v1: identity keys + per-recipient wrapping)

- Each user generates an ECDH P-256 identity keypair at vault setup. The
  public key (SPKI) is stored server-side; the private key is wrapped by
  the vault DEK (PKCS#8, AES-256-GCM) and never leaves the device unwrapped.
- To share a repository, the owner ECDH-derives a one-off AES key with the
  recipient's public key and wraps the repository DEK under it
  (`s1$iv$tag$ct`, AAD `renv:share:v1`). The server stores only that blob.
- Organization membership alone grants **no** decryption. A member can see
  repository metadata (as an org member) but variables stay server-denied
  (403) until a share exists for their identity — access is cryptographic,
  not a visibility toggle.
- Revoking a share deletes the grantee's wrapped key. As with all
  revocation here, plaintext already downloaded cannot be recalled.

## Revocation and rotation

Removing a collaborator:

1. Deletes their wrapped repository keys (future server responses deny them).
2. Rotates the repository key and re-wraps it to remaining authorized devices
   when policy requires (for example, on owner removal).
3. Leaves already-downloaded plaintext unrecoverable-by-design; the audit log
   records the grant history so the team knows what was exposed.

History stays encrypted under the key version that wrote it. Historical
decryption requires the corresponding key material and an explicit
historical-access permission.

## Transport and storage

- TLS everywhere; HSTS at the edge.
- Ciphertext at rest in Postgres/object storage; backups are ciphertext too.
- Server logs record metadata (who, when, which repo), never values.
- Rate limiting and generic errors on auth endpoints; no account enumeration.

## Threats considered

| Threat | Mitigation |
| --- | --- |
| Database breach | Ciphertext + wrapped keys only; useless without device keys |
| Malicious insider at Renv | No plaintext, no master key, independent key custody |
| Stolen device | Device enrollment + revocation; keys stay on the device |
| Chat mishaps | Secrets never need to move through chat again |
| Stale copies | Single source of truth; push/pull diffs show drift |
| Curious reviewer | Name/intent visible, value undecryptable without grant |

## Explicit non-goals

- Reading a user's secrets for support. Support can see metadata, never values.
- Recovering data after total key loss.
- Preventing an authorized user from copying a value they can decrypt.
