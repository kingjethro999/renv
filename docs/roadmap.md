# Roadmap

Renv is built in public, commit by commit. Every commit bumps `VERSION` by one step (see CLAUDE.md). This page records intent and open decisions; the git log is the detailed history.

## Phases

| # | Phase | State |
| --- | --- | --- |
| 1 | Landing page | Built (WebGL waves hero, particle lattice, interactive product windows, CLI and policy demos) |
| 2 | Auth pages (Firebase: email/password, passwordless link, GitHub, Google) | Built (end-to-end pending a real Firebase test sign-in) |
| 3 | Dashboard: organizations, repositories, multi-file variable views | Built (bulk .env import/export, search, per-file paths) |
| 4 | Client-side encryption + hybrid key hierarchy | Built v1 (vault DEK, per-repo DEKs, per-user ECDH identity sharing, AES-256-GCM); device threshold recovery next |
| 5 | CLI: `init`, `pull`, `push`, `diff`, `log`, `rollback`, `run` | Built (`cli/` Go CLI + device auth) |
| 6 | Branches x environments, commits UI, append-only rollback | Built in web app |
| 7 | Collaborators + IAM-style policies | Built v1 (org membership, ECDH key shares, scoped allow/deny IAM rules) |
| 8 | Pull requests and reviews for configuration | Built in web app (propose encrypted diffs, approve, merge, close) |
| 9 | Agent skill publication (`skills/renv/`) | Built in repository |
| 10 | Audit log | Built (per-repository and workspace-wide audit log views) |
| 11 | Deployment integrations (Vercel, Netlify, AWS, Docker) | Planned |
| 12 | Billing | Planned |

## Open decisions

These remain undecided. The maintainer's answers become product truth and update `PRODUCT.md`.

1. **Open-core boundary.** The codebase is MIT. What stays open forever versus hosted-only (sync service, integrations, SSO) needs a public line.
2. **OAuth-only key unlock.** Users who sign in with GitHub or Google never typed a password. First-unlock flow (passphrase vs passkey vs device key) must be decided before onboarding ships.
3. **Self-hosting scope.** Docker Compose covers the data layer locally. A supported self-host install (single binary + Postgres) is a later phase.
4. **Custom domain.** Install commands use GitHub raw URLs until a domain is chosen; no placeholder domain is baked into copy.
5. **Retention defaults.** How long historical secret versions remain decryptable, and who may grant historical access.

## Settled

- Everything private; zero-knowledge encryption; hybrid keys; hybrid recovery.
- Branches x environments matrix with configurable protection. Branch inheritance is configurable per branch (snapshot default).
- CLI implemented in Go, distributed as static binaries per platform.
- IAM-style configurable permissions (allow/deny, scoped, audited).
- `renv` CLI name; `.renv/` workspace binding; `install.sh` / `install.ps1`.
- Versioning: every commit +1 step, patch carries at 9, minor at 99.
