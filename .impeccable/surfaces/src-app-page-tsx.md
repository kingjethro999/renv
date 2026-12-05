---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief — / (landing)

Scope: marketing landing page, Persuade mode. Audience: engineering teams and
organizations shipping daily (DevOps reviews configuration PRs; developers
propose variables), plus individual developers syncing encrypted dotfiles.
Job: within seconds — what Renv is, why chat-shared secrets fail, what to do
next (explore the product, install the CLI from GitHub, or read the security
model). Proof: a working in-page demonstration of the GitHub-like repository,
not claims. Constraints: no emojis, no gradient spam, real icons (Lucide) and
sourced transparent brand SVGs only, no invented customers/metrics/pricing,
fully responsive, reduced-motion/transparency/contrast honored.

## Direction contract

THESIS: The first viewport is the product itself — a living `acme/backend`
repository with masked variables, branch and environment switchers that work —
refusing the category-default headline-left/stock-image-right hero.
OWN-WORLD: Restrained pine-green palette on cool paper neutrals; Bricolage
Grotesque display, Figtree body, JetBrains Mono only for values and commands;
hairline borders, 16px cards, one dark terminal zone. No gradients.
STORY: Visitor sees secrets stuck in chat, replaces them with an encrypted,
reviewable repository, installs `renv` from GitHub, and understands the
zero-knowledge guarantee well enough to trust it.
FIRST VIEWPORT: Translucent nav; left column carries the headline, one-line
mechanism, and dual actions (Get started / Install CLI with copyable GitHub
command); right column is the repository window at true product scale with
working branch + environment controls and a copyable variable.
FORM: Pinned whole by the user's brief ("GitHub interface", Apple fluid
motion, no gradients, real icons). seed: none (pinned) — "basically we want
this to look like a GitHub interface… everything is private… zero data
readable… learn web design and development properly before upgrading user
feel and experience".
FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance.

Unresolved (does not block this surface): branch inheritance semantics, CLI
language, custom domain, open-core boundary — recorded in PRODUCT.md.
