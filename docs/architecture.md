# Architecture

Renv is a GitHub-shaped platform for configuration: users and organizations own
repositories; repositories hold files across branches and environments; changes
arrive as commits or pull requests; a CLI syncs the local workspace.

## Domain model

```text
User ──< Membership >── Organization ──< Repository
  │                          │               │
  │                          │               ├── Branch ──< EnvironmentConfig
  │                          │               │      └── FileVersion ── Commit
  │                          │               ├── PullRequest ── Review
  │                          │               └── Policy (IAM)
  └──< Device (enrolled, holds wrapped keys)
```

- **Repository** is the configuration unit (`acme/backend`). Everything is
  private; collaborators are invited per repository.
- **Files** are versioned resources: `.env` variants, JSON, YAML, TOML, INI,
  certificates, Docker configuration. A file expands to its variables or
  properties in the UI; `renv init` auto-detects candidates locally.
- **Branches × environments matrix**: each branch can carry development,
  staging, and production configurations independently. Whether a new branch
  starts as a snapshot or inherits live from its parent is an open decision
  (see roadmap); the schema supports both via copy-on-write versions.
- **Commits** record author, timestamp, message, and the set of file versions
  changed. History is append-only; rollback publishes a new commit restoring
  an earlier state (no history rewriting).
- **Pull requests** propose file changes for protected branches. Reviewers see
  names, diffs of structure/metadata, author intent, and target environment;
  value decryption still requires key grants.
- **Policies** (IAM-style) bind users/groups to actions on resources with
  explicit allow/deny, environment scopes, and audit logging.

## Repositories in the UI

GitHub-like navigation:

| Tab | Contents |
| --- | --- |
| Overview | README, latest commit, file tree |
| Variables / Files | Expandable files with masked values, copy actions |
| Branches | Branch list with protection state |
| Environments | development / staging / production per branch |
| Commits | History with authors, messages, rollback |
| Pull_requests | Proposals, reviews, merges |
| Collaborators | Invites, groups, policies |
| Settings | Protection rules, integrations, danger zone |

Quick setup for a brand-new repository mirrors GitHub's:

```text
echo "# backend" >> README.md
renv init
renv push -m "first configuration"
```

## Sync model

1. Local workspace binds via `.renv/` (repository, branch, environment, CLI
   config). Secret material is never stored there in plaintext.
2. `renv pull` downloads ciphertext + wrapped keys, decrypts locally, writes
   authorized files (or injects via `renv run` without writing).
3. `renv push` encrypts locally and uploads new versions as a commit, or opens
   a pull request when the branch requires review.
4. `renv diff` compares local decrypted state with the remote head without
   exposing values for variables the user cannot decrypt (names/structure only).

## Stack

- **Web**: Next.js (App Router) on Node 24, TypeScript, Tailwind v4, motion
  springs. Landing and auth first; product UI after core sync.
- **Identity**: Firebase Auth (email/password, passwordless link, GitHub,
  Google). Identity ≠ encryption keys.
- **Data**: Postgres (ciphertext, metadata, policies, audit) + Redis
  (rate limits, sessions support). Local development via Docker Compose.
- **CLI**: `renv` binary distributed by `install.sh` / `install.ps1` from
  GitHub Releases. Implementation language is an open decision (see roadmap).
- **Agent skill**: `skills/renv/` holds versioned instructions so coding agents
  can install the CLI and operate it safely inside least-privilege bounds.

## Phase order

1. Landing page (this milestone)
2. Auth pages (Firebase)
3. Dashboard: organizations, repositories, file/variable views
4. Client-side encryption + key hierarchy
5. CLI (`init`, `pull`, `push`, `diff`, `log`, `rollback`)
6. Branches, environments, commits UI
7. Collaborators + IAM policies
8. Pull requests and reviews
9. Agent skill publication
10. Audit log hardening, deployment integrations (Vercel, Netlify, AWS, Docker)
11. Billing

Encryption decisions land before collaboration features that depend on them.
