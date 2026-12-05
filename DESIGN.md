---
name: Renv
description: Private, Git-style environment variables — a monochrome zinc system with one sparing pine accent.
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
    fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  title:
    fontFamily: "var(--font-geist), ui-sans-system, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.4vw, 2.75rem)"
    fontWeight: 700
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
  card: "8px"
  chip: "6px"
  sm: "4px"
  full: "9999px"
spacing:
  container: "72rem"
  gutter: "16px"
  gutter-sm: "24px"
  nav-height: "56px"
  section-y: "80px"
  section-y-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.chip}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.chip}"
    padding: "10px 20px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "10px 20px"
  button-on-dark:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "10px 20px"
  button-on-dark-ghost:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.chip}"
    padding: "10px 20px"
  product-window:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "0px"
  terminal-window:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.card}"
    padding: "0px"
  segmented-control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.chip}"
    padding: "2px"
  chip-private:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  code-block:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "8px 8px 8px 14px"
  code-block-dark:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.chip}"
    padding: "8px 8px 8px 14px"
---

# Design System: Renv

## Overview

**Creative North Star: "The Hairline Ledger"**

Renv reads as a ledger ruled in hairlines: near-white paper, near-black ink, and
1px zinc rules that separate every section, row, and window. Verse is set large
and tight in Geist; evidence is set small and dense in Geist Mono inside flat
product windows. The page makes its argument by showing a working repository —
branch tabs, an environment switch, masked variables, a commit line — rather
than by decorating a claim.

The register is the OpenRouter/GitHub developer surface: monochrome, factual,
and unsentimental. There is no gradient, no illustration, no tinted-card
template, and no shadow doing decorative work. Colour means something or it
does not appear: pine marks encryption and completed actions, mint appears
only on dark terminal surfaces, and black ink carries selection and primary
actions. Restraint is the brand — private by default, encrypted always, and
visually quiet enough that the product window is the loudest thing on the page.

**Key Characteristics:**

- Monochrome zinc neutrals on a near-white canvas; hairline borders are the
  only structural ornament.
- One semantic accent family used sparingly: pine (`#0e5b3a`) for encryption
  and success markers, mint (`#34d399`) only inside dark terminals.
- Geist for display and body, Geist Mono for every variable, command, and
  file name; tabular numerals wherever numbers align.
- Flat, dense product windows with flush headers and divided rows; no
  decorative shadows at rest.
- Black (`#0a0a0a`) reserved for real terminal surfaces, the agent prompt
  panel, and the footer.
- Motion is evidence-paced: a one-shot hero entrance and a 120ms press
  response; `prefers-reduced-motion` disables both.
- Zero emojis. Lucide icons only, plus sourced transparent brand SVGs.

## Colors

A near-monochrome zinc palette with a single committed green accent; colour is
spent on meaning, never on atmosphere.

### Primary

- **Encryption Pine** (#0e5b3a): The sole light-surface accent. Reserved for
  encryption and success markers — the shield beside a secret value, the
  "encrypted on your device" note, the copied checkmark, the commit icon,
  and the merged confirmation.
- **Deep Pine** (#0a4529): Text on a pale pine wash, used for the
  added-variable badge in the pull-request demo.
- **Pine Wash** (#ecfdf5): Background for that same added-change badge. The
  only tinted fill in the light system.

### Neutral

- **Canvas** (#fafafa): Page background and the resting `body` colour;
  also the selected text colour. Sections alternate between canvas and
  surface to create bands without decoration.
- **Pure Surface** (#ffffff): Product windows, cards, the sticky nav bar,
  and button text on ink fills.
- **Mist Surface** (#f4f4f5): Hover fills, inactive file rows, avatar
  squares, inline code chips, and the deny-selected segmented segment.
- **Hairline** (#e4e4e7): The default 1px border and divider colour —
  section rules, window edges, table rows. The structural voice of the page.
- **Strong Hairline** (#d4d4d8): Secondary button borders, scrollbar thumb,
  and the hero's `|` separators. Darkens to ink territory only under
  `prefers-contrast: more`.
- **Engine Ink** (#09090b): Headlines, primary button fills, selected
  tabs and matrix cells, the logo field, and focus outlines.
- **Secondary Ink** (#3f3f46): Body copy, ledes, and nav links at rest.
- **Muted Ink** (#71717a): Captions, timestamps, meta labels, file counts,
  and icons at rest.

### Dark (terminals and footer)

- **Terminal Night** (#0a0a0a): The CLI session window, the agent-prompt
  panel, and the full footer. Black means "a real terminal is here."
- **Terminal Panel** (#111111): The dark copy-command block inside a
  terminal frame.
- **Terminal Raised** (#1a1a1a): Hover fill for dark icon buttons.
- **Night Hairline** (#262626): Borders and dividers on every dark surface.
- **Night Ink** (#fafafa) and **Night Muted Ink** (#a1a1aa): Primary and
  secondary text on night surfaces.
- **Terminal Mint** (#34d399): The dark-surface success voice — prompt
  glyphs, the third terminal dot, the copied check, and link underlines on
  hover. Mint never appears on a light surface.

### Reserved (defined, currently unused)

- **Amber Caution** (#92400e) on **Caution Wash** (#fef3c7), and **Signal
  Red** (#dc2626) on **Danger Wash** (#fef2f2) are defined in
  `globals.css` for warning and danger states. No shipped component uses
  them yet; they are reserved vocabulary, not active colour.

### Named Rules

**The One-Accent Rule.** Pine appears only where encryption or a completed
action is being asserted — never as decoration, hover flavour, or a second
brand colour, and never on more than a marker at a time.

**The Black-Is-Product Rule.** Night surfaces are reserved for literal
terminals, the agent prompt, and the footer. Marketing sections stay on
canvas and surface.

## Typography

**Display Font:** Geist (with `ui-sans-system, system-ui, sans-serif`)
**Body Font:** Geist (with `ui-sans-system, system-ui, sans-serif`)
**Label/Mono Font:** Geist Mono (with `ui-monospace, "SF Mono", Menlo,
monospace`)

**Character:** One grotesque does all the talking, set tight and large for
claims and plain and readable for explanations; the mono face is the
evidentiary voice — variables, commands, paths, and counts are always mono,
so the reader can tell fact from prose at a glance.

### Hierarchy

- **Display** (600, `clamp(2.75rem, 6vw, 4.5rem)`, 1.02, −0.04em): The hero
  headline and the footer closer only. Tight tracking, balanced wrapping
  (`.display`).
- **Headline** (600, `clamp(1.75rem, 3.2vw, 2.5rem)`, 1.12, −0.03em): Section
  titles via `.title`. Factual subjects, no exclamation energy.
- **Title** (700, `clamp(1.9rem, 3.4vw, 2.75rem)`, 1.12, −0.03em): The FAQ
  heading only; the one place the system goes bold.
- **Body** (400, 1rem, 1.6): Base text. Ledes run at `text-lg` with relaxed
  leading, capped near 52–62ch via `max-w-[…ch]` and `text-wrap: pretty`
  (`.lede`); supporting points run 0.9375rem at relaxed leading near 52–56ch.
- **Label** (500, 0.6875rem, uppercase, 0.08em tracking): Table headers,
  footer column titles, "Planned" tags, and "Public" markers.
- **Mono** (400–500, 0.75–0.8125rem, 1.6): Every variable name, command,
  file path, matrix count context, and timestamp. Numbers that align in
  columns carry tabular numerals (`.tnum`).

### Named Rules

**The Tight-Display Rule.** Display and title type are always tracked tight
(−0.04em / −0.03em) and balanced; looseness would read as marketing voice,
which this system refuses.

**The Mono-Is-Evidence Rule.** If a string could be typed into a terminal,
it is set in Geist Mono. Prose never borrows the mono voice.

## Layout

A single centred column, `max-w-6xl` (72rem), with 16px gutters on mobile and
24px from `sm` up (`px-4 sm:px-6`; the FAQ section alone uses `px-5 sm:px-8`).
Sections stack full-width with a hairline bottom border, alternating canvas
and surface backgrounds, and generous vertical air: 80px of padding, 112px at
`lg` — the hero tightens this to 64px top / 80px at `lg` because the product
window follows immediately.

The recurring section grammar is two-column at `lg` (text `1fr`, product
window `1.1fr`, 56px gap), collapsing to a single stacked column below `lg`.
Workflow breaks the pattern with a four-column numbered step grid
(`sm:grid-cols-2 lg:grid-cols-4`); Security uses a four-across flow band and a
three-across points row; Integrations is a five-across `gap-px` hairline grid
that degrades to 3-wide at `sm` and 2-wide on mobile. The sticky nav is 56px
(`h-14`) tall and stays inside the same container.

Density is deliberate: product windows are dense (44px rows, 40–44px headers,
11–13px meta text) while the prose around them stays airy. Grid children are
allowed to shrink below content size (`min-width: 0`) so dense windows never
blow out their column. Breakpoints in use are the framework's `sm` (640px),
`md` (768px), `lg` (1024px), and `xl` (1280px) utility tiers — the project
defines no custom breakpoint tokens.

## Elevation & Depth

Flat by default. There are no decorative shadows in the shipped system: the
card and lift shadow tokens are defined as `none`, and depth is conveyed
entirely by hairline borders, background alternation (canvas vs. surface vs.
mist), and ink-filled selected states. The one defined shadow,
`--shadow-pop` (`0 8px 30px rgb(0 0 0 / 0.18)`), is not applied by any
component and should be treated as reserved for a future overlay, not as a
licence to lift cards.

### Named Rules

**The Flat-By-Default Rule.** Surfaces are flat at rest and stay flat on
hover. State is shown by fill and hairline changes — surface-2 hover, a
stronger border, an ink fill — never by elevation. The single exception is an
inset 1px ring on the selected "deny" segment in the Access policy table,
which simulates a border inside a segmented control.

## Shapes

Square-ish and ruled. Product windows take gently curved corners (8px
radius, `rounded-lg`); controls, buttons, copy blocks, and icon buttons take
6px (`rounded-md`); small badges, inner tabs, and segmented segments take
4px (`rounded`). Fully round appears exactly once in the vocabulary: the
three terminal dots (2.5px circles), of which only the third carries colour
(mint). The logo is a 32px field with 6px corners holding white branch-node
geometry.

Borders do the forming: 1px solid hairlines everywhere, 1px dashed hairlines
for cells that cannot be opened (locked matrix cells), and section rules that
are simply hairlines on full-width bands. Windows clip their contents with
`overflow-hidden` so headers and rows terminate cleanly at the radius.

## Components

### Buttons

- **Shape:** Gently curved (6px radius), full-width text never; labels are
  sentence case, 0.875rem medium.
- **Primary:** Ink fill (#09090b) with white text, 10px 20px padding on
  hero/CTA scale and 8px 14px on the nav scale (`button-primary`). Hover is
  opacity to 0.85, not a colour change.
- **Secondary:** White surface with a strong-hairline border and ink text;
  hover darkens the border to ink. On the dark footer it inverts to a
  night-lines ghost button (`button-on-dark-ghost`).
- **On-dark primary:** Pure white fill with ink text in the footer.
- **Press feedback:** Every actionable control carries `.press` — a 120ms
  scale to 0.98 on `:active`, eased `cubic-bezier(0.32, 0.72, 0, 1)`.
- **Disabled:** Surface-2 fill with muted text and a not-allowed cursor
  (the PR demo's Merge button before approval); unavailable environment
  tabs sit at 40% opacity with a lock glyph.

### Navigation

A solid white bar (no glass, no blur), 56px tall, hairline bottom border,
sticky at the top. Left: the renv logo mark plus wordmark. Centre (`lg` and
up): text links at 0.875rem medium in secondary ink, hovered to ink on a
mist fill with 6px corners. Right: a 36px GitHub icon button (sourced SVG),
a plain "Sign in" link, and the ink "Get started" button; below `sm` the
actions collapse and a menu button (Lucide Menu/X, 20px) opens a spring
panel (0.4s, no bounce) with stacked links and a full-width ink button. Link
targets are the page anchors `#product`, `#workflow`, `#environments`,
`#security`, `#cli`, plus an external Docs link to GitHub.

### Cards / Containers (product windows)

- **Corner Style:** 8px radius, clipped (`overflow-hidden`).
- **Background:** Pure surface on the light system; terminal night on dark.
- **Border:** 1px hairline (night-line on dark) on all four sides.
- **Shadow Strategy:** None — see Elevation & Depth.
- **Internal structure:** Flush headers (40–44px, hairline ruled) with mono
  titles, `divide-y` hairline rows at 44px, and hairline-ruled footers.
  Prose points beside windows are ruled lists (`border-t` hairlines, 20px
  vertical padding per point), not cards.

The signature window is **RepoPreview**: a repository header
(`acme/backend`, Private chip, pine shield note), mono branch tabs with a
2px ink underline for the active branch, a segmented environment switch
(active segment ink-filled white text; unavailable segments locked at 40%
opacity), a file rail (230px column of mono file names with Lucide file
icons; horizontal scroll strip on mobile), divide-y variable rows (mono
name, pine shield or "Public" label, mono value — secrets always dotted
via `.masked`, never the value), and a commit footer with a pine commit
glyph. Footer copy marks the data "illustrative demo data."

### Chips & Badges

- **Style:** 4px radius, 1px hairline border, 11px medium text, 2px 6px
  padding — "Private" (with a 10px lock), "custom policy", "Illustrative,"
  "Protected" (strong-border variant), "Planned" (borderless mono label),
  and the `.renv bound` terminal tag.
- **Diff badges (PR demo):** 20px squares, 4px radius, mono bold. Addition
  is the system's one pine application beyond markers (pine wash fill, deep
  pine text); modification is ink fill with white text; unchanged is mist
  fill with muted text.
- **Avatars:** 24–32px squares at 6px radius with mono initials — ink fill
  for "you," mist fill for everyone else.

### Inputs / Fields

The landing page ships no text inputs. Its field-like components are:

- **CopyCommand:** A 6px-radius hairline-bordered block (surface on light,
  terminal panel on dark) holding a mono command at 0.8125rem and a 32px
  icon button. The command breaks across lines on mobile and scrolls on
  `sm` and up. Copy success swaps to a checkmark — pine on light, mint on
  dark — announced via an `aria-live` polite region; the fallback path uses
  a temporary textarea.
- **Segmented controls:** A 6px-radius hairline shell with 2px padding;
  the active segment is ink-filled with white text (allow) or mist-filled
  with an inset ink ring (deny). Used for environments, installer tabs
  (`install.sh` / `install.ps1`), and policy effect toggles.
- **Focus:** Every interactive element takes a 2px ink outline at 3px
  offset with 4px radius (`:focus-visible`); caret colour is ink; text
  selection is ink on canvas.

### Navigation-adjacent: FAQ

Native `<details>` disclosure, hairline-ruled (`border-t`, last item
`border-b`), question at 1.0625rem medium, Lucide chevron (17px) rotating
180° over 300ms when open, answer capped at 62ch. No card chrome.

### Terminal windows

Dark frames (night fill, night-line border, 8px radius) with a 40px header:
three 10px dots (two night-line, one mint), a mono path, and a mono status
tag. Session lines are mono 0.8125rem — mint `$` prompt, night ink command,
muted output with a mint arrow. The agent-skill panel reuses the frame with
a Lucide Terminal glyph in mint and a bordered Copy button.

### Logo

A branch node drawn as geometry: black 32px field (6px corners), white
2–2.5px strokes — one vertical line with two node circles and a diverging
branch curve to a third node. The wordmark sets "renv" at 1.0625rem
semibold, −0.02em tracking, immediately right of the mark (28px in nav and
footer).

### Motion (with the components it affects)

Entrance motion is hero-only. `Reveal` wraps the hero headline, lede,
actions, copy block, and repository window with staggered delays (0–0.24s);
it renders fully visible by default and, only for elements starting below
the fold, plays a one-shot 0.6s rise-and-fade (`cubic-bezier(0.16, 1, 0.3, 1)`,
16–24px travel) on first intersection. No other section animates on entrance.
Interactive motion: `.press` scale (above), hover colour/opacity transitions,
the mobile nav spring (0.4s), the RepoPreview list crossfade (0.35s spring,
4px rise), and the FAQ chevron rotation. Under `prefers-reduced-motion`,
smooth scrolling, the reveal, and effectively all transitions and animations
are disabled. Skip-to-content link, `aria-live` copy announcements, and
tablist semantics are part of the component contract.

## Do's and Don'ts

### Do:

- **Do** set the page on canvas (#fafafa) with surface (#ffffff) windows
  ruled by 1px hairlines (#e4e4e7); alternate section bands to separate.
- **Do** spend pine (#0e5b3a) only on encryption/success markers — shields,
  copied checks, the merged state, the commit glyph — and pine wash
  (#ecfdf5) only for the added-change badge.
- **Do** reserve night (#0a0a0a) for literal terminals, the agent prompt
  panel, and the footer; keep mint (#34d399) on dark surfaces only.
- **Do** set every variable, command, path, and count in Geist Mono, with
  tabular numerals where values align; keep display type tight (−0.04em).
- **Do** use 8px corners for windows, 6px for controls, 4px for badges,
  and hairlines — not shadows — for all depth.
- **Do** mask secret values with real dots (`.masked`); never render a
  value, and label demo data "illustrative" in the window chrome.
- **Do** keep entrance motion hero-only via `Reveal`, add `.press` to
  pointer targets, and honour `prefers-reduced-motion` and
  `prefers-contrast: more`.
- **Do** source brand marks as transparent SVGs (provenance in
  `public/integrations/SOURCES.md`) and use Lucide for all UI icons.

### Don't:

- **Don't** add decorative shadows, gradients, glass/blur bars, or tinted
  card fills — the card/lift shadows are defined as `none` on purpose.
- **Don't** use pine or mint decoratively, as hover flavour, or on more
  than a marker at a time; don't introduce a second light-surface accent.
- **Don't** put dark night surfaces behind marketing prose, or light
  surfaces inside terminal frames.
- **Don't** use emojis anywhere, invent customers/metrics/pricing, or
  round corners fully except terminal dots.
- **Don't** animate below-the-fold sections on scroll, animate layout
  properties, or leave content hidden before animation — resting state is
  always visible.
- **Don't** reach for amber (#92400e) or danger (#dc2626) decoration; those
  tokens are defined but reserved for genuine warning/danger states.
