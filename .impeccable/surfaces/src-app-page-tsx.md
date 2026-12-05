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
fully responsive, reduced-motion honored.

## Direction contract

THESIS: A monochrome, hairline-bound developer surface in the OpenRouter /
GitHub register — huge black type on near-white, dense flat product windows,
code as the visual — refusing the pale tinted-card template (v0.1–v0.6 build,
rejected by the user as AI slop and rebuilt in place, not reverted).
OWN-WORLD: Neutral zinc palette (#fafafa canvas, #09090b ink, #e4e4e7 hairlines),
one sparing accent (pine for encryption/success markers only), Geist +
Geist Mono, 8px corners, no decorative shadows, black reserved for real
terminals and the footer.
STORY: Visitor sees secrets stuck in chat, replaces them with an encrypted,
reviewable repository, installs `renv` from GitHub, and understands the
zero-knowledge guarantee well enough to trust it.
FIRST VIEWPORT: Left-aligned massive headline and two square actions; full
install command in a flat copy block; beneath, the repository window spans the
content width — branch tabs, environment switch, dense masked variables —
demonstrating the mechanism in the first scroll.
FORM: Pinned whole by the user's redesign directive. seed: none (pinned) —
"do you see pro sites like openrouter and github landing page look like this
ai flop you just created? … i didnt say revert it, i said apply fix on it,
fix up the entire landing page, break and rebuild it".
FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance.

Unresolved (does not block this surface): branch inheritance semantics, CLI
language, custom domain, open-core boundary — recorded in PRODUCT.md.
