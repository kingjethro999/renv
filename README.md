# Renv

**A private, Git-style home for environment variables and configuration files.**

Renv keeps secrets encrypted on your machine, versions them like code, and shares them only with the people and devices you authorize. Production values stay out of Slack, stale `.env` files stay off laptops, and the server holds ciphertext only.

Renv is built in public, commit by commit. The version in `VERSION` is the single source of truth.

## The problem

Teams ship every day, and each deploy can introduce a container variable, a database URL, or a new configuration file. When those changes travel through WhatsApp, Slack, Discord, or DMs, they are copied, forwarded, and forgotten:

- Secrets end up scattered across chat history.
- Nobody knows which branch or environment uses which value.
- New teammates wait for someone to paste a file.
- Changes land with no review process and no history.
- Rotating a credential means chasing every copy.

## What Renv does

- **Repositories** for applications, with branches and environments.
- **Encrypted variables and files** (`.env`, JSON, YAML, TOML, INI, certificates, and Docker configuration), detected by the CLI.
- **Git-style workflow** with commit, diff, log, rollback, branch, and pull request commands.
- **Review before merge** on protected branches, where reviewers see variable names and intent without decrypting production values.
- **IAM-style permissions** using policies, groups, environment scopes, and explicit allow/deny rules.
- **CLI and agent skill** to install, initialize, sync, and inject values without writing plaintext to disk.
- **Deployment integrations** planned for Vercel, Netlify, AWS, and Docker.

## Zero-knowledge by architecture

1. Secrets are encrypted on the user's device before upload.
2. Every repository has its own encryption key.
3. Repository keys are wrapped to authorized devices and users via ECDH P-256 and AES-256-GCM.
4. The service stores ciphertext and wrapped keys it cannot unwrap.
5. Recovery uses a recovery phrase plus threshold recovery administrators and trusted devices, with no platform-held master key.
6. Revoking access stops future access, though it cannot erase secrets already downloaded. Renv states that plainly.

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

The installers live in this repository, and the CLI binary is published with GitHub Releases.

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

`renv init` creates a `.renv/` directory in the project that records the repository, branch, and environment binding. Secret material is never stored there in plaintext.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/app` | Next.js App Router pages (landing, auth, workspace) |
| `src/components` | Marketing and workspace UI components |
| `src/lib` | Firebase client, WebCrypto vault, server SQLite store |
| `cli` | Zero-dependency Go CLI (`renv`) and tests |
| `scripts` | Versioning engine, vault and CLI interop tests, tooling |
| `docs` | Architecture, security model, CLI spec, roadmap |
| `.githooks` | Committed pre-commit hook (version bump) |
| `.github` | CI, CodeQL, Dependabot, funding |

## Local development

Requirements: Node.js 24+, npm 11+, Go 1.24+, Python 3.10+, Docker.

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
node scripts/test_vault.mjs
node scripts/test_cli_interop.mjs
(cd cli && go vet ./... && go test ./... && make build)
python3 -m unittest scripts/test_version_bump.py
python3 scripts/version_bump.py --check
```

## Versioning

`VERSION` is the single source of truth, and every commit bumps it by one step:

- `0.0.0 -> 0.0.1`
- `0.0.9 -> 0.1.0`
- `0.99.9 -> 1.0.0`

The pre-commit hook mirrors the new version into `package.json` and `package-lock.json`. Enable it once per clone:

```sh
./scripts/setup-hooks.sh
```

### Auth and vault (local)

Sign-in uses Firebase (configured via `NEXT_PUBLIC_FIREBASE_*` values in `.env.local`; a real test account is required for end-to-end verification). After signing in, set a separate vault passphrase: it derives (PBKDF2) the key that wraps your vault key in the browser. The server stores only the salt, wrapped keys, and ciphertext (`data/renv.db`, SQLite, gitignored), never passphrases or plaintext values. Run `node scripts/test_vault.mjs` for the crypto roundtrip tests.

CI runs `python3 scripts/version_bump.py --check`. Merge commits do not bump, and `RENV_NO_BUMP=1` skips a throwaway local commit.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through [SECURITY.md](SECURITY.md), never public issues.

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 King Jethro.
