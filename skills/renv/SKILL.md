---
name: renv
description: Install and use the Renv CLI (renv) — a private, zero-knowledge, Git-style platform for environment variables and configuration files. Use when a project needs configuration synced securely across teammates, branches, or environments; when secrets are being shared through chat; when a workspace should bind to a remote renv repository; or when the user asks to pull, push, diff, branch, or roll back environment configuration with `renv`.
---

# Renv

Renv stores environment variables and configuration files encrypted on the
user's device. The service holds only ciphertext and wrapped keys. The CLI
command is `renv`.

## Install

Prefer the human's own terminal for trust, but automated install is supported:

```sh
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh
```

```powershell
# Windows PowerShell
irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex
```

Verify with `renv --version`. The installers verify release checksums when
published and install to `~/.local/bin` (or `%LOCALAPPDATA%\Programs\Renv`).

## Authenticate (human in the loop)

`renv login` opens a browser/device flow. The human must complete it — never
fabricate tokens, never ask the user to paste secrets or tokens into chat, and
never store credentials in project files.

## Connect a project

```sh
renv init                 # detect config files, pick repo/branch/env, create .renv/
renv clone acme/backend   # bind to an existing repository instead
```

`renv init` auto-detects candidates (`.env*`, JSON/YAML/TOML/INI configs,
Docker files, certificates). Upload happens only after explicit selection.
Never add files to a repository that the user did not confirm.

## Sync loop

```sh
renv pull                 # fetch + decrypt authorized configuration locally
renv diff                 # review local vs remote before changing anything
renv push -m "message"    # encrypt + commit (or open a PR on protected branches)
renv log                  # history for the current branch/environment
renv rollback <commit>    # restore an earlier revision as a new commit
renv branch create feature/payments
renv env switch staging
renv run -- npm run dev   # inject values into a process; no plaintext files
```

## Guardrails (non-negotiable)

- Never print decrypted production values into transcripts, logs, commits, or
  chat. Refer to variables by name.
- Prefer `renv run` over writing plaintext `.env` files when executing
  commands. If `renv pull` writes files, keep them gitignored.
- Never commit `.env`, `.renv/device.json`, tokens, or private keys.
- Respect branch protection: on protected branches, propose a pull request
  instead of forcing a push.
- Check `renv diff` before `renv push`; show the user the summary (names and
  structure, not values) before uploading.
- If decryption fails for a variable, report its name and the permission
  needed — do not work around the cryptography.

## Troubleshooting

- `renv: command not found` — the install directory is not on PATH; the
  installer prints the exact fix.
- Permission errors on a variable — the current device was not wrapped that
  key. Ask the repository owner to grant access; do not retry blindly.
- Drift warnings — run `renv diff`, then pull or push deliberately. Never
  overwrite remote production configuration without showing the diff summary
  to the user first.
