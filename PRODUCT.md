# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineering teams that ship daily and organizations with many applications, where
confusing which secrets belong to which branch and environment causes real
incidents. DevOps engineers review configuration changes; frontend developers
propose them. Individual developers who keep encrypted dotfiles across machines
are a secondary audience with the same core job: one secure, versioned place for
configuration that other people can be authorized to use.

## Product Purpose

Configuration changes today travel through WhatsApp, Slack, Discord, and DMs,
where they are copied, forwarded, and lost. Renv replaces that with a private,
Git-style home for environment variables and configuration files: repositories
with branches and environments, encrypted client-side, reviewed like code, and
synced by a CLI. Success means a team never pastes a production secret into chat
again, any configuration change has an author, a diff, and a history, and access
can be granted or revoked without chasing copies.

## Positioning

GitHub for environment variables, with zero-knowledge encryption: the platform
stores ciphertext it cannot decrypt, so even the operator cannot read a team's
variables. Variable-level and environment-level IAM-style policies, pull requests
for configuration, and a CLI/agent skill that injects secrets without writing
plaintext to disk are the mechanism competitors cannot copy with a vault UI alone.

## Operating Context

Developers work in local projects with a `.renv/` binding created by `renv init`.
They pull, diff, push, branch, and open pull requests from the terminal or the
web UI. DevOps reviews proposed changes in protected branches. Organizations
invite collaborators per repository. Deployment-platform integrations (Vercel,
Netlify, AWS, Docker) come after the core sync loop.

## Capabilities and Constraints

- Private repositories per user or organization; collaborators invited per repo.
- Repository holds many file types: `.env`, JSON, YAML, TOML, INI, certificates,
  Docker configuration. CLI auto-detects candidates; nothing uploads without
  explicit selection.
- Branches × environments matrix; configurable branch protection (direct push vs
  PR approval); every accepted change is a commit with history and rollback.
  Branch inheritance is configurable per branch (snapshot default).
- Zero-knowledge encryption: user identity keys, organization hierarchy,
  per-repository keys wrapped to authorized devices. Recovery by phrase +
  threshold administrators + trusted devices. No platform master key.
- IAM-style policies: users, groups, custom policies, environment scopes,
  explicit allow/deny, audit log.
- CLI named `renv`, implemented in Go; canonical installers `install.sh` /
  `install.ps1` from this repo's GitHub Releases. Agent skill teaches agents to
  install and use the CLI.
- Auth: Firebase email/password, passwordless email link, GitHub, Google.
  Identity is separate from encryption keys (Argon2id password-derived keys).
- Explicitly undecided: open-core boundary between the MIT codebase and the
  hosted service; custom domain; retention defaults for historical versions;
  self-hosting scope.

## Brand Commitments

- Name: Renv. Product command: `renv`. Everything is private by default.
- Security-strengthening is a standing requirement: no plaintext secrets on the
  server, no secrets in chat, docs, screenshots, or commits.
- No emojis in the product or repository. Real icons and sourced assets only.

## Evidence on Hand

- Public repository: https://github.com/kingjethro999/renv (MIT).
- Owner's prior work consulted for patterns (not assets): portfolio (editorial
  type, green/lime palette, GSAP motion), moxie (fail-closed auth config, smoke
  tests), promptdock (CI gate, hook setup), zelthia (split-key envelope
  encryption, Apple-style spring physics, token system).
- No customers, testimonials, pricing, or metrics exist yet; future work must
  not invent them.

## Product Principles

1. Private by default, encrypted always — the server never sees plaintext.
2. Configuration changes are code changes: diffed, reviewed, committed, reversible.
3. Least privilege by policy — see names without decrypting values when granted.
4. Frictionless sync — one command from chat chaos to a trusted file on disk.
5. Honest security — state plainly what revocation and recovery can and cannot do.

## Accessibility & Inclusion

Standard: WCAG 2.2 AA. Reduced-motion, reduced-transparency, and increased-
contrast preferences must be honored in every surface.
