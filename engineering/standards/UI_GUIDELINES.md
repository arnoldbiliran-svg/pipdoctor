# UI_GUIDELINES.md

**Status:** Reconstructed from `src/index.css`, and the component files that consume its
tokens and semantic classes.
**Reconstruction note:** This file was found empty during Engineering Session #12. Every
rule below is derived from tokens, class names, and comments already present in the
codebase — no new visual direction has been introduced.

---

## Purpose

PipDoctor's UI is not a generic dashboard skin — the codebase already encodes a specific,
consistent visual language built around the clinical-diagnostic metaphor described in
`docs/PRODUCT_VISION.md`. This document names that language explicitly so it stays
consistent as new components are added.

## Design Tokens (as defined in `src/index.css`)

All color and type tokens are defined once, in `:root`, and consumed everywhere via CSS
variables — no component hardcodes a color value directly.

```css
--bg: #081716;              /* page background — near-black teal */
--bg-panel: #0F2624;        /* panel background */
--bg-panel-raised: #14312E; /* raised/inset surface within a panel */
--line: #1E4A44;            /* borders/dividers */

--pulse-green: #34D399;       /* bullish / healthy / positive */
--pulse-green-dim: #1F5C4F;   /* bullish, de-emphasized (badge backgrounds) */
--caution-amber: #F5A623;     /* neutral / caution */
--risk-coral: #FF6B6A;        /* bearish / risk / negative */

--text-primary: #E8F3F1;
--text-muted: #7FA39C;
--text-faint: #4F726C;

--font-display: "IBM Plex Sans", sans-serif;  /* headings, labels, prose */
--font-mono: "IBM Plex Mono", monospace;       /* numbers: prices, %, pips */
```

The source comment above this block already names it explicitly: *"Color tokens — clinical
diagnostic palette."* This is the intended visual identity, not an incidental default —
**new UI work should draw colors and fonts from these tokens, not introduce new ones.**

## Semantic State Colors — One Mapping, Used Everywhere

Bullish/Bearish/Neutral map to the same three colors across every component that expresses
a directional state — this mapping is currently duplicated (not centralized) across
`.vital-value.bullish/bearish/neutral` and `.diagnosis-badge.bullish/bearish/neutral`, and
also computed inline in `PulseMonitor.jsx`'s color logic. All three independently arrive at
the same mapping:

| State | Color token |
|---|---|
| Bullish | `--pulse-green` |
| Bearish | `--risk-coral` |
| Neutral | `--caution-amber` |

**Rule:** any new component expressing bias/direction must use this exact mapping. Because
it's currently duplicated three separate times rather than defined once, a future refactor
should consider centralizing it (e.g. a shared `biasColor(bias)` helper) — this is a
UI-layer echo of the same "shared shape, duplicated logic" pattern already flagged in
ADR-005 for JPY pip handling, not a new problem.

## Typography Rule

`--font-mono` (IBM Plex Mono) is reserved for numeric/data values a trader would read
precisely: confidence percentages, prices, pip counts (`vital-value mono` in
`VitalsPanel.jsx`). `--font-display` (IBM Plex Sans) is used for labels, headings, and
prose. **Rule:** if a new value is a number the trader needs to read exactly, use the mono
class; if it's a label or sentence, don't.

## Component/Panel Structure

Panels follow a two-class pattern: a shared `panel` base class plus a panel-specific
modifier class (`panel panel-vitals`, and similarly for other panels), each with a
`panel-title` heading. This is not strict BEM (no `panel--vitals` double-dash syntax) — it's
two separate space-joined class names. New panels should follow this same two-class
pattern for consistency with what's already there.

## The Clinical Metaphor Is Carried Into Naming, Not Just Copy

The metaphor from `PRODUCT_VISION.md` (traders diagnose opportunities the way physicians
diagnose patients) shows up directly in component and class naming, not only in visible
text: `PulseMonitor.jsx` (an ECG-style animated line whose sweep speed reflects confidence),
`VitalsPanel.jsx` ("Vitals" as a section title), `StatusBanner.jsx`, `DiagnosisReport.jsx`.
**Rule:** new component and class names should continue this vocabulary where a clinical
parallel genuinely fits — but should not force the metaphor where it doesn't (there's no
`.panel-vitals`-equivalent for, say, a settings panel, and there doesn't need to be one).

## Accessibility & Motion

- `@media (prefers-reduced-motion: reduce)` is already handled in `index.css` — any new
  animated element (in the spirit of `PulseMonitor`'s sweep) must respect this, not just the
  one animation that currently does.
- `PulseMonitor` marks itself `aria-hidden="true"` since it's a decorative/redundant visual
  echo of data shown elsewhere (confidence, bias) — the same pattern should apply to any
  future purely-decorative visual element.

## Responsive Layout

Exactly one breakpoint exists: `@media (max-width: 920px)`. There is no tablet-specific
breakpoint and no mobile-first grid system — layout is single-column above 920px width, and
adjusts once below it. New components should fit within this single-breakpoint model unless
a genuine need for finer-grained responsiveness is identified.

## What Cannot Be Honestly Derived (Unresolved)

- **No component library or design system beyond hand-written CSS classes** — there is no
  Tailwind, no CSS Modules, no styled-components; everything lives in one 810-line
  `src/index.css`. Whether this remains sustainable as more components are added is an open
  question, not a settled standard.
- **No documented spacing scale** (e.g. a 4px/8px grid) could be found consistently applied
  — spacing values in `index.css` were not verified to follow a single consistent scale, and
  this document should not claim one exists without checking every value individually.
- **No dark/light theme toggle exists** — the "clinical diagnostic palette" is currently the
  only theme; there is no token structure yet for a second theme, and none should be assumed.
