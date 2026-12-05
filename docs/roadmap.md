# Roadmap

Renv is built in public, commit by commit. Every commit bumps `VERSION` by one
step (see CLAUDE.md). This page records intent and open decisions; the git log
is the detailed history.

## Phases

| # | Phase | State |
| --- | --- | --- |
| 1 | Landing page | In progress |
| 2 | Auth pages (Firebase: email/password, passwordless link, GitHub, Google) | Next |
| 3 | Dashboard: organizations, repositories, file/variable views | Planned |
| 4 | Client-side encryption + hybrid key hierarchy | Planned |
| 5 | CLI: `init`, `pull`, `push`, `diff`, `log`, `rollback`, `run` | Planned |
| 6 | Branches × environments, commits UI | Planned |
| 7 | Collaborators + IAM-style policies | Planned |
| 8 | Pull requests and reviews for configuration | Planned |
| 9 | Agent skill publication (`skills/renv/`) | Planned |
| 10 | Audit log hardening | Planned |
| 11 | Deployment integrations (Vercel, Netlify, AWS, Docker) | Planned |
| 12 | Billing | Planned |

## Open decisions

These are genuinely undecided. The maintainer's answers become product truth
and update `PRODUCT.md`.

1. **Branch inheritance.** When a branch is created, does it snapshot the
   parent's configuration (copy-on-write) or inherit live values with
   per-variable overrides? The matrix model allows either; UX differs.
2. **CLI implementation language.** Go, Rust, or Node/TypeScript — binary size,
   signing, and cross-platform installers trade off differently. Installers
   already exist at the repo root and download release binaries.
3. **Open-core boundary.** The codebase is MIT. What stays open forever versus
   hosted-only (sync service, integrations, SSO) needs a public line.
4. **OAuth-only key unlock.** Users who sign in with GitHub/Google never typed
   a password. First-unlock flow (passphrase vs passkey vs device key) must be
   decided before onboarding ships.
5. **Self-hosting scope.** Docker Compose covers the data layer locally. A
   supported self-host install (single binary + Postgres) is a later phase.
6. **Custom domain.** Install commands use GitHub raw URLs until a domain is
   chosen; no placeholder domain is baked into copy.
7. **Retention defaults.** How long historical secret versions remain
   decryptable, and who may grant historical access.

## Settled

- Everything private; zero-knowledge encryption; hybrid keys; hybrid recovery.
- Branches × environments matrix with configurable protection.
- IAM-style configurable permissions (allow/deny, scoped, audited).
- `renv` CLI name; `.renv/` workspace binding; `install.sh` / `install.ps1`.
- Versioning: every commit +1 step, patch carries at 9, minor at 99.
