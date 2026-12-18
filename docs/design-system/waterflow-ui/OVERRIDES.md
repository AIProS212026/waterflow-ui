# Waterflow UI docs — design-system overrides

Generated on 2026-12-17 with the installed `ui-ux-pro-max` skill
(`python <ui-ux-pro-max skill folder>/scripts/search.py "developer component library documentation dark teal glass" --design-system -p "Waterflow UI" -f markdown --variance 4 --motion 3 --density 5 --persist --tokens css --output-dir docs`).

`MASTER.md`, `tokens.css` and `tokens.json` in this folder are the generator's
unmodified output: the **FAQ/Documentation Landing** pattern, **Minimalism &
Swiss Style**, an indigo palette (`#4F46E5`, background `#EEF2FF`) and a
JetBrains Mono + IBM Plex Sans pairing.

Waterflow already has a settled identity — a dark lagoon/teal art-directed
demo, the library's own eight themes and its kit cards — so the generator's
look is **not** applied literally. Per the project rule *Waterflow wins where
the skill's advice conflicts with a settled decision*, this file is the
override layer that sits beside the Master file. Read `MASTER.md` for the
rationale and checklist, and this file for what the docs site actually does.

## Adopted (from the generator + domain searches)

| Area | What was applied |
| --- | --- |
| Pattern | Documentation structure: live preview first (*"No live preview"* anti-pattern), a component-page index, real code samples, per-page options/API/accessibility sections, breadcrumbs for the 3-level hierarchy (`/` → `/docs/` → `/docs/<slug>/`). No search box in v1. |
| Layout | Mobile-first single column; sticky top bar; at ≥1280 px a three-zone docs grid — left sidebar, content column, right "On this page" rail; content measure capped (~68ch) and a 8 px spacing rhythm. |
| Hierarchy | One `h1` per page, sequential `h2`/`h3`, `aria-current="page"` in the sidebar, previous/next pager, skip link, landmarks (`header`, `nav`, `main`, `footer`). |
| Typography | Type scale steps 12 / 14 / 16 / 20 / 26 / 34 px built on Waterflow's existing stacks (`--font-sans`, `--font-serif`, `--font-display`, `--font-mono`); 16 px body minimum on mobile, line-height 1.55–1.65; headings ≥ 1.2 line-height. |
| Colour roles | Semantic custom properties on the docs shell (`--doc-bg`, `--doc-surface`, `--doc-text`, `--doc-text-muted`, `--doc-border`, `--doc-accent`, `--doc-link`, `--doc-code-bg`, `--doc-code-text`, `--doc-focus`) mapped to the Waterflow palette instead of raw hex in components. Accent/link follow the active theme token `--wf-w-accent`. |
| Focus | 3:1+ focus-visible rings (3 px outline, 2 px offset) on every link/button; `scroll-padding-top` for the sticky bar so focus is not obscured; drawer focus moves to Close, Escape/scrim close returns focus to the toggle. |
| Touch | Sidebar links and pager links ≥ 44 px tall; theme dock chips stay 44×44 on phones; 8 px+ gaps between adjacent targets. |
| Code blocks | Monospace, `overflow-x: auto` on phones, optional copy button with 44 px target and an `aria-live` confirmation ("Copied"), visible label above each block. |
| Tables | Every wide table is wrapped in `.table-scroll` (`role="region"`, `aria-label`, `tabindex="0"`) so it scrolls sideways on phones without widening the page. |
| States & motion | Hover/active/focus states on links, nav items, copy buttons and pager cards; 150–220 ms transitions; all motion collapses under `prefers-reduced-motion: reduce`. |
| Icons | Inline SVG only (menu, close, copy, check, arrow); decorative icons `aria-hidden="true"`, icon-only buttons carry `aria-label`s. No emojis as icons. |
| Navigation | Breadcrumbs on component pages, sidebar grouped (Demo / Get started / Components 01–14), right-rail TOC from `h2`/`h3`, previous/next pager (01…13 then Launch). |
| Content | Component pages state "Use it for" and "Not for", options, 1–3 code examples, API table (`setState`/`getState`/events), accessibility notes. |

## Declined or changed (Waterflow wins)

| Generator / skill suggestion | Decision and why |
| --- | --- |
| Indigo palette (`#4F46E5` primary, `#EEF2FF` background, orange accent) | **Declined.** Waterflow's dark lagoon palette (`#04181f` page, `#072a31` surface, cream `#f4ead7` text, theme accent) is the settled look and is what the library's water refracts. |
| Light mode (generator's default) | **Declined.** The site is dark-only; the eight *water* themes are the theming axis. Contrast is verified in dark mode only. |
| JetBrains Mono + IBM Plex Sans via Google Fonts `@import` | **Declined.** No external font or network dependency; the existing system stacks are used and the skill's type-scale/measure rules are applied to them. |
| GSAP scroll-reveal snippet (`--motion 3`) | **Declined.** No framework or third-party JS; content is visible without JS, and scroll-reveal would conflict with the page-snapshot capture. |
| "FAQ/Documentation Landing" hero with search bar + "Contact/support CTA" | **Declined.** The demo landing keeps its art-directed poster and component index; there is no FAQ/contact funnel. The doc-structure half of the pattern is adopted. |
| "Minimalism & Swiss Style: no shadows, no gradients" | **Adapted, not literal.** Docs surfaces use flat, quiet panels with hairline borders; the existing demo art keeps its gradients. |
| LiquidGlass-style "Copy page" / markdown mirrors / `llms.txt` / sponsor blocks / changelog callout | **Declined** (out of scope for v1 per the approved plan). |
| Phosphor `@phosphor-icons/react` imports | **Not usable** (no React/build step); the same icon semantics are hand-written as inline SVG. |

## Tokens actually used by the docs shell (see `styles.css`, `body[data-page="docs"]`)

| Role | Value | Contrast on `--doc-bg` (`#04181f`) |
| --- | --- | --- |
| `--doc-bg` | `#04181f` | — |
| `--doc-surface` | `#072a31` | — |
| `--doc-text` | `#f4ead7` | ≈ 12.9 : 1 |
| `--doc-text-muted` | `#c3d6d2` | ≈ 10.4 : 1 |
| `--doc-link` / `--doc-accent` | `var(--wf-w-accent, #5ee6d8)` (water `#5ee6d8`, midnight `#c4d0ff`) | ≈ 9.6 : 1 / ≈ 11 : 1 |
| `--doc-code-bg` / `--doc-code-text` | `#02141a` / `#e9f4ef` | ≈ 14 : 1 |
| `--doc-focus` | `#fffdf4` | ring ≥ 3 : 1 against both surfaces |

Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px. Radii: 10 px controls
inside docs, 16 px cards, 22 px pills. Type scale: 12 / 14 / 16 / 20 / 26 / 34 px
(fluid `clamp()` for page titles).

## Search queries that informed this file

- `--design-system "developer component library documentation dark teal glass"` (dials: variance 4, motion 3, density 5)
- `--domain typography "technical documentation readable code"` → "Developer Mono" pairing (declined fonts, kept mono-for-code idea)
- `--domain style "dark glass water depth"` → spatial-ui / glassmorphism checklists (adopted: translucent surfaces measured for real contrast, reduced-motion, border light-source)
- `--domain ux`: `documentation sidebar navigation`, `mobile drawer focus`, `focus not obscured sticky`, `toast accessibility`, `breadcrumb hierarchy`, `dark mode contrast`, `skip link keyboard`, `documentation table overflow`, `icons navigation menu chevron copy`
