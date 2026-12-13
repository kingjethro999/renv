# CLI specification

The product command is `renv`, implemented as a zero-dependency Go 1.24 module in `cli/`. Canonical installers live at the repository
root (`install.sh`, `install.ps1`) and download static release binaries from
GitHub Releases. An agent skill (`skills/renv/`) teaches coding agents to
install and operate the CLI within least-privilege bounds.

## Setup

```sh
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh

# Windows (PowerShell)
irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex
```

## Commands

```text
renv login                    Authenticate this device (browser or token)
renv init                     Detect config files, choose a repository,
                              create .renv/ binding (repo, branch, env)
renv clone acme/backend       Bind workspace to an existing repository
renv pull                     Fetch + decrypt authorized configuration
renv push -m "message"        Encrypt + commit local changes (or open PR)
renv diff                     Show differences vs remote head
renv log                      Commit history for current branch/env
renv rollback <commit>        Publish a restoring commit
renv branch list|create|switch|protect|unprotect|delete
renv env list|switch <name>   Switch environment (development|staging|production)
renv run -- <command>         Inject decrypted values into a child process
                              without writing plaintext files
renv whoami                   Show identity, devices, and grants
renv logout                   Remove device enrollment locally
```

## `renv init` detection

`renv init` scans the workspace for configuration candidates:

- `.env`, `.env.*` (excluding `.env.example` templates by default)
- `*.json`, `*.yaml` / `*.yml`, `*.toml`, `*.ini` config files
- `docker-compose.yml`, `Dockerfile` env blocks
- certificates and private keys (`*.pem`, `*.key`), flagged and never silent

Detection presents a selection list. Nothing uploads automatically: the user
confirms files, repository, branch, and environment. Ordinary source files are
never treated as configuration.

## `.renv/` layout

```text
.renv/
  config.json     repository, branch, environment, file manifest (no secrets)
  device.json     device identity reference (public key id only)
```

Secret material is never stored in `.renv/` in plaintext. The folder is safe
to commit for team onboarding (it contains no values), though most teams will
gitignore device-local state as documented by `renv init`.

## Agent usage

Coding agents install via the public skill, run `renv login` interactively
with the human, then use `init`/`pull`/`diff`. Agents must never:

- print decrypted production values into transcripts or logs,
- upload files the user did not select,
- bypass pull-request protection on guarded branches.

`renv run` is the preferred way for agents to execute project commands with
configuration injected, keeping plaintext out of files entirely.
