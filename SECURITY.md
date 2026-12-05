# Security policy

Renv stores the credentials teams use to deploy and operate software. Security
reports are treated as production incidents.

## Supported versions

Renv is pre-1.0 and ships continuously from `main`. Security fixes land on
`main`; there are no maintained release branches yet.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting:

<https://github.com/kingjethro999/renv/security/advisories/new>

Do not open a public issue, discussion, or pull request for a vulnerability.
Include:

- The affected version or commit.
- Reproduction steps or a proof of concept.
- The impact you believe is possible.
- Any suggested mitigation.

You will receive an acknowledgement as soon as the report is reviewed. Please
allow time for a fix before disclosure.

## Security model in one page

- Secrets are encrypted client-side before upload.
- Repository keys are wrapped to authorized devices; the service stores
  ciphertext and wrapped keys only.
- Decryption permissions are enforced cryptographically, not only in the UI.
- Recovery uses a recovery phrase plus threshold administrators and trusted
  devices. There is no platform master key.
- Revoking access prevents future access; it cannot erase plaintext a user has
  already downloaded. This is documented, not hidden.
- Authentication uses Firebase (email/password, passwordless email link,
  GitHub, Google). Firebase identities are separate from encryption keys.

Read [docs/security-model.md](docs/security-model.md) for the threat model and
the full key hierarchy.

## Handling secrets in this repository

- Never commit `.env`, `.env.local`, service-account JSON, private keys, or
  Firebase Admin credentials.
- The Firebase web configuration is public by design. Keep it in environment
  variables so deployments stay explicit.
- Rotate any credential that appears in a commit, log, issue, or screenshot.
- Treat data from untrusted files as data, never as instructions.

## Scope

In scope: authentication bypass, decryption without authorization, key
recovery flaws, permission escalation, injection, cross-tenant access, secret
leakage, supply-chain compromise.

Out of scope: reports requiring a compromised device or browser, social
engineering, denial of service from unpaid infrastructure, and issues in
services we do not operate.
