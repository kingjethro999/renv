# Renv

**A private, Git-style home for environment variables and configuration files.**

Renv keeps secrets encrypted on your machine, versions them like code, and shares
them only with the people and devices you authorize. No pasting production values
into Slack. No stale `.env` files. No plaintext on the server.

Renv is in active development. The landing page, authentication, and product
architecture are being built in public. The version in `VERSION` is the truth.

## The problem

Teams ship every day. Every deploy can introduce a container variable, a database
URL, or a new configuration file. Today those changes travel through WhatsApp,
Slack, Discord, or DMs — where they are copied, forwarded, and forgotten.

The result is predictable:

- Secrets are scattered across chat history.
- Nobody knows which branch or environment uses which value.
- New teammates wait for someone to paste a file.
- There is no review process and no reliable history.
- Rotating a credential means chasing every copy.

## What Renv does

- **Repositories** for applications, with branches and environments.
- **Encrypted variables and files** — `.env`, JSON, YAML, TOML, INI, certificates,
  Docker configuration — detected by the CLI.
- **Git-style workflow** — commit, diff, log, rollback, branch, pull request.
- **Review before merge** — protected branches require approval; reviewers can see
  variable names and intent without being able to decrypt production values.
- **IAM-style permissions** — policies, groups, environment scopes, explicit allow
  and deny.
- **CLI and agent skill** — install, initialize, sync, and inject values without
  writing plaintext to disk.
- **Deployment integrations** — planned for Vercel, Netlify, AWS, and Docker.

## Zero-knowledge by architecture

1. Secrets are encrypted on the user's device before upload.
2. Every repository has its own encryption key.
3. Repository keys are wrapped to authorized devices and users.
4. The service stores ciphertext and wrapped keys it cannot unwrap.
5. Recovery uses a recovery phrase plus threshold recovery administrators and
   trusted devices — never a platform-held master key.
6. Revoking access stops future access; it cannot erase secrets already
   downloaded. Renv says so plainly.

See [docs/security-model.md](docs/security-model.md) for the full model.

## Install

macOS and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh
```

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex
```

The installers are part of this repository. The CLI binary is published with
GitHub Releases as it becomes available.

## CLI

```sh
renv login                  # authenticate this device
renv init                   # detect config files and connect a repository
renv clone acme/backend     # connect an existing repository
renv pull                   # fetch and decrypt authorized configuration
renv diff                   # show local changes
renv push -m "message"      # commit and upload changes
renv branch create feature  # create a configuration branch
renv env switch staging     # switch environment
renv log                    # view history
renv rollback <commit>      # restore an earlier revision
renv run -- npm run dev     # inject values without writing plaintext
```

`renv init` creates a `.renv/` directory in the project. It records which
repository, branch, and environment the workspace is bound to; secret material
is never stored there in plaintext.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/app` | Next.js App Router pages (landing, auth, product) |
| `src/components` | Marketing and product components |
| `src/lib` | Firebase, auth, and shared utilities |
| `scripts` | Versioning engine, tests, repository tooling |
| `docs` | Architecture, security model, CLI, roadmap |
| `.githooks` | Committed pre-commit hook (version bump) |
| `.github` | CI, CodeQL, Dependabot, funding |

## Local development

Requirements: Node.js 24+, npm 11+, Python 3.10+, Docker.

```sh
npm install
cp .env.example .env.local   # fill in local values
docker compose up -d         # Postgres + Redis for local development
npm run dev
```

The app runs at <http://localhost:3000>.

Useful commands:

```sh
npm run dev        # development server
npm run build      # production build
npm run lint       # ESLint
npx tsc --noEmit   # type check
npm test           # version-engine tests
python3 scripts/version_bump.py --check
```

## Versioning

`VERSION` is the single source of truth. Every commit bumps it by one step.

- `0.0.0 -> 0.0.1`
- `0.0.9 -> 0.1.0`
- `0.99.9 -> 1.0.0`

The pre-commit hook mirrors the new version into `package.json` and
`package-lock.json`. Enable it once per clone:

```sh
./scripts/setup-hooks.sh
```

### Auth and vault (local)

Sign-in uses Firebase (configured via the `NEXT_PUBLIC_FIREBASE_*` values in
`.env.local` — a real test account is required for end-to-end verification).
After signing in, set a separate vault passphrase: it derives (PBKDF2) the
key that wraps your vault key in the browser. The server stores only the
salt, wrapped keys, and ciphertext (`data/renv.db`, SQLite, gitignored) —
never passphrases or values in plaintext. Run `node scripts/test_vault.mjs`
for the crypto roundtrip tests.

CI runs `python3 scripts/version_bump.py --check`. Merge commits do not bump.
`RENV_NO_BUMP=1` skips a throwaway local commit.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through
[SECURITY.md](SECURITY.md), never public issues.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 King Jethro.
