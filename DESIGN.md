---
name: Renv
description: Private, Git-style environment variables: a chalk-and-obsidian developer system with Encryption Pine and Terminal Mint accents.
colors:
  canvas: "#fafafa"
  surface: "#ffffff"
  surface-2: "#f4f4f5"
  line: "#e4e4e7"
  line-strong: "#d4d4d8"
  ink: "#09090b"
  ink-2: "#3f3f46"
  ink-3: "#71717a"
  pine: "#0e5b3a"
  pine-strong: "#0a4529"
  pine-soft: "#ecfdf5"
  warn: "#92400e"
  warn-bg: "#fef3c7"
  danger: "#dc2626"
  danger-bg: "#fef2f2"
  night: "#0a0a0a"
  night-surface: "#111111"
  night-surface-2: "#1a1a1a"
  night-line: "#262626"
  night-ink: "#fafafa"
  night-ink-2: "#a1a1aa"
  mint: "#34d399"
typography:
  display:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 6vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.4vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  title:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.4vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  body:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
  mono:
    fontFamily: "var(--font-geist-mono), ui-monospace, \"SF Mono\", Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
rounded:
  card: "12px"
  chip: "8px"
  sm: "4px"
  full: "9999px"
spacing:
  container: "72rem"
  gutter: "16px"
  gutter-sm: "24px"
  nav-height: "52px"
  section-y: "80px"
  section-y-lg: "112px"
---

# Design System: Renv

## Overview

Renv pairs a near-white chalk canvas (`#fafafa`) and crisp surfaces (`#ffffff`) with deep obsidian dark bands (`#0a0a0a`) where live workflows, policy evaluators, terminals, and security lattices operate. Large tight Geist display type carries the editorial argument; Geist Mono renders variables, commands, commit SHAs, and ciphertext inside bezel-framed product windows.

Each section down the landing page deliberately changes visual grammar instead of repeating the same two-column card template:

1. **WebGL Waves Hero**: choreographed character typing, live product-screenshot pill, integration marquee pill, and a recessed pill CTA over interactive ink-and-sage WebGL waves.
2. **Live Repository Stage**: bezel-framed `RepoPreview` with branch tabs, environment switcher, multi-file rail, and a live demo decrypt toggle that resolves development/staging secrets with a cipher scramble while keeping production cryptographically locked.
3. **Scroll Manifesto**: GSAP ScrollTrigger word-by-word illumination across a generous standalone editorial band.
4. **Chat Leak Replay & Asymmetric Bento**: step-replay `#general` transcript next to an asymmetric 12-column grid of `SpotlightCard` tiles.
5. **Obsidian Workflow Pipeline**: dark section with `CipherParticleField`, interactive 4-step selector, and live terminal output playback.
6. **Matrix Command Deck**: centered heading above a full-width 3x3 Branches x Environments matrix and live inspector drawer.
7. **Pull Request Console**: visual-left layout with interactive Approve, Merge, and Append-Only Rollback simulation.
8. **Obsidian IAM Policy Lab**: dark interactive `frontend-developer` policy table wired to a live 3-step cryptographic evaluation trace.
9. **Zero-Knowledge Flow**: `CryptoFlowCanvas` packet stream connecting 4 interactive nodes that inspect what each layer can read.
10. **Interactive CLI & Agent Skill**: clickable 12-command terminal simulator, planned integration tiles, animated FAQ disclosure, and obsidian particle footer.

## Colors

### Light surfaces

- **Canvas** (`#fafafa`): resting page background and selection foreground.
- **Pure Surface** (`#ffffff`): product windows, cards, auth panels, and primary action text on dark fills.
- **Mist Surface** (`#f4f4f5`): hover fills, secondary containers, and inactive segments.
- **Hairline** (`#e4e4e7`) and **Strong Hairline** (`#d4d4d8`): 1px structural borders and dividers.
- **Engine Ink** (`#09090b`), **Secondary Ink** (`#3f3f46`), and **Muted Ink** (`#71717a`): text hierarchy.
- **Encryption Pine** (`#0e5b3a`), **Deep Pine** (`#0a4529`), and **Pine Wash** (`#ecfdf5`): encryption assertions, decrypted demo text, approved states, and verified checkmarks.

### Dark surfaces (obsidian bands, terminals, login showcase, footer)

- **Terminal Night** (`#0a0a0a`): dark pipeline bands, terminal windows, login security pane, 404 canvas, and footer.
- **Terminal Panel** (`#111111`) and **Terminal Raised** (`#1a1a1a`): elevated dark surfaces and interactive states.
- **Night Hairline** (`#262626`): borders on dark surfaces.
- **Night Ink** (`#fafafa`) and **Night Muted Ink** (`#a1a1aa`): primary and secondary text on dark surfaces.
- **Terminal Mint** (`#34d399`): active terminal prompts, particle lattice packet pulses, and dark-surface allow/verified markers.

### Reserved semantic tokens

- **Amber Caution** (`#92400e` on `#fef3c7`) and **Signal Red** (`#dc2626` on `#fef2f2`): reserved for real confirmation, warning, and destructive error states.

## Typography

- **Display / Body Font**: Geist (`--font-geist`).
- **Mono Font**: Geist Mono (`--font-geist-mono`) with tabular numerals (`.tnum`) for counts, timestamps, and commit hashes.
- **Display tracking**: `-0.04em` on hero/footer display lines, `-0.03em` on section titles, `text-wrap: balance` on headings and `text-wrap: pretty` on ledes.

## Motion & FX Primitives (`src/components/fx/`)

- **Scroll sync**: Lenis smooth scrolling driven inside `gsap.ticker` with `ScrollTrigger.update` and `lagSmoothing(0)`.
- **Canvas particle lattice (`CipherParticleField`)**: caps `devicePixelRatio` at 2, pauses offscreen via `IntersectionObserver` and `visibilitychange`, and draws a single static frame under `prefers-reduced-motion`.
- **Cryptographic text reveal (`DecryptedText`)**: rAF-driven character scramble reveal preserving `aria-label` and disabled under reduced motion.
- **Spotlight surfaces (`SpotlightCard`)**: pointer-tracked radial glow gated behind `@media (hover: hover) and (pointer: fine)`.
- **Scroll manifesto (`ScrollTaglineReveal`)**: GSAP ScrollTrigger scrubbed word illumination.
- **Tactile controls (`.press`, `MagneticButton`)**: 140ms scale-on-press feedback (`scale(0.975)`) and subtle pointer attraction on fine-pointer desktops.

## Application Workspace (`/login`, `/app`, `/app/repos/[id]`, `/app/orgs/[id]`, `/app/audit`)

- **Zero-knowledge client crypto**: WebCrypto PBKDF2-SHA256 (600,000 iterations), AES-256-GCM vault/repo DEKs, field encryption with AAD binding, and ECDH P-256 identity key wrapping (`src/lib/vault.ts`).
- **Tabbed repository workspace**: Variables (multi-file sidebar, bulk `.env` import, local `.env` export), Branches & Matrix (snapshot copy + branch protection), Commits & Append-Only Rollback, Pull Requests (propose, approve, merge, close), Access & IAM (ECDH sharing + allow/deny rules), Audit Log, and CLI Settings.
- **Strict rules**: zero emojis anywhere, zero invented metrics or customers, full keyboard focus rings, and mandatory `prefers-reduced-motion` + `prefers-contrast: more` support.
