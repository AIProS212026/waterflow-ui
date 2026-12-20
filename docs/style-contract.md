# Waterflow UI style contract

**Status:** working contract for the shipped tree (`waterflow-ui@0.1.1`): the thirteen baseline controls, Batch 1's eight (Textarea, Menu, Dialog, Tooltip, Badge, Card, Table, Combobox, kinds 14–21), Batch 2's eight (Number stepper, One-time code, Search, Date picker, Time picker, Colour picker, File drop, Dual-thumb range, kinds 22–29), Batch 3's nine (Rating, Tag input, Password field, Calendar, Breadcrumb, Pagination, Stepper, Tree view, Bottom tab bar, kinds 30–38) Batch 4's eight (Command palette, Table of contents, Notification centre, Drawer, Popover, Alert banner, Skeleton loader, Spinner, kinds 39–46) Batch 5's eight (Empty state, Avatar, Progress ring, Data grid, Accordion, List, Timeline, Stat tile, kinds 47–54) and Batch 6's eight (Sparkline, Code block, Carousel, Image with zoom, Divider, Scroll area, Resizable split panels, Back to top, kinds 55–62), and the gate every future batch must pass.
**Scope:** the sixty-two shipped controls (Button, Slider, Switch, Tabs, Progress, Toast, Field, Radios, Disclosure, Meter, Checkbox, Select, Toggle group, Textarea, Menu, Dialog, Tooltip, Badge, Card, Table, Combobox, Number stepper, One-time code, Search, Date picker, Time picker, Colour picker, File drop, Dual-thumb range, Rating, Tag input, Password field, Calendar, Breadcrumb, Pagination, Stepper, Tree view, Bottom tab bar, Command palette, Table of contents, Notification centre, Drawer, Popover, Alert banner, Skeleton loader, Spinner, Empty state, Avatar, Progress ring, Data grid, Accordion, List, Timeline, Stat tile, Sparkline, Code block, Carousel, Image with zoom, Divider, Scroll area, Resizable split panels, Back to top) and the Launch screen, plus the rules new components must inherit. Kinds 0–13 are the shipped baseline; the §12 batch-1 plan was implemented in kind indices 14–21 with lazy demo mounting (§9.4) and the drift script (§11); Batch 2 added kinds 22–29 and moved Launch to page 30; Batch 3 added kinds 30–38 on the same pattern (including the hard password rule in §7.1) and moved Launch to page 39; Batch 4 adds kinds 39–46 on the same pattern and moves Launch to page 47; Batch 5 adds kinds 47–54 on the same pattern and moves Launch to page 55; Batch 6 adds kinds 55–62 on the same pattern (two display-only kinds, Sparkline and Divider, join the no-hover list) and moves Launch to page 63.
**Relationship to `docs/roadmap.md`:** the roadmap is the build plan. It is not evidence that a component is shipped. A component counts as shipped only when every required layer exists in the same tree and the browser suite has recorded evidence for it.

Normative words (**MUST**, **SHOULD**, **MAY**) are deliberate requirements for new work unless an owner-frozen decision says otherwise.

**Audit basis.** This contract was derived from the shipped 29-kind source and docs tree (the 13 baseline controls plus Batch 1's eight, kinds 14–21, and Batch 2's eight, kinds 22–29); Batch 3 added kinds 30–38 on the same pattern, Batch 4 added kinds 39–46 on the same pattern with its own docs pages, lazily mounted demo bands, plain-example specimens and browser checks, Batch 5 added kinds 47–54 on the same pattern (eight docs pages, lazily mounted demo bands, plain-example specimens, browser checks, hover water on five of the eight) and the desktop polish restyled the docs/demo shell without adding controls; Batch 6 added kinds 55–62 on the same pattern (eight docs pages, lazily mounted demo bands, plain-example specimens, browser checks, hover water on six of the eight, Sparkline and Divider display-only), so the shipped tree now carries 62 controls plus the Launch screen. The last saved full browser report, `verification/final/report.json`, holds one uninterrupted `python tests/verify_final.py all` run on the final Batch 6 tree (5976.3 s): **5516 passed, 0 failed, 4 skipped, 69 sections** (generated `2026-12-20T16:32:17Z`; chromium 1839 passed, firefox 1839 passed + 2 skipped, webkit 1838 passed + 2 skipped; §10.2). The drift suite `tests/verify_style_contract.py` ran on the final built tree at `2026-12-20T14:03:45Z`: **9118 checks · 9118 passed · 0 failed · 0 skipped** — static 202, chromium 2970, firefox 2970, webkit 2976. Batch 6 was checked with 24 screenshots at 390, 1280 and 1440 px in Water (the eight new component pages, `batch6-<slug>-<vw>.png`; Batch 5 with 24 at 390, 1280 and 1440 in Water, Batch 4 with 32 at 390 and 1280 in Water and Apple, Batch 3 with 36, the desktop polish with 11, the restructure and hover round with 15: the launch overlay, launch page, Introduction and Select component page at 1280/1440/390 plus hovered Select trigger, Select option list and Table of contents at 1280); no deployment, npm publish or package version change was made.

---

## 1. Source-of-truth order

When two files disagree, the contract follows this order:

1. **Runtime behaviour and markup:** `src/index.js`, `src/instance.js`, `src/water-renderer.js`, `src/shaders.js`, `src/theme.js`, `src/capture.js`, `src/launch.js`.
2. **Visual tokens:** the eight preset objects in `src/theme.js` (CSS hex tokens + shader vectors), the `:root` and `[data-water-theme="…"]` rules in `src/waterflow.css`, and the page-shell tokens in `styles.css` / `demo/demo.css`.
3. **Docs and demo structure:** `docs/manifest.mjs`, `docs/templates/*.mjs`, `docs/pages/*.mjs`, `docs/templates/demo.mjs` (kept as the source of the test fixture `tests/fixtures/demo.html`, no longer built into `site/`), `scripts/build-docs.mjs`.
4. **Verification:** `tests/verify_final.py` and its artifacts in `verification/final/`.

**Declined source.** `docs/design-system/waterflow-ui/tokens.css`, `tokens.json` and `MASTER.md` are unmodified output from the UI/UX generator: indigo `#4F46E5`/`#EEF2FF`, JetBrains Mono and IBM Plex Sans. `docs/design-system/waterflow-ui/OVERRIDES.md` explicitly declines that palette. Do **not** use those files for colour, fonts, radii or spacing. The dark lagoon/teal identity plus the eight water themes win.

**Reuse rule.** A new component MUST extend the existing token set, `.wf-pool` wrapper + native-control architecture, shared WebGL2 renderer, CSS still-water fallback, docs component template, single-column demo pattern and Playwright test pattern. It MUST NOT introduce a second renderer, a per-control canvas, a second token system, a CSS framework, a JS framework, web fonts or a second docs generator.

---

## 2. Shipped baseline

### 2.1 Controls (pages 01–62)

| Page | Slug | Kind id | Real element and detection (after `[data-water]`) | Pool wrapper |
|---|---|---|---|---|
| 01 | `button` | `button` | `<button>` without `aria-expanded` | `.wf-pool--button` |
| 02 | `slider` | `slider` | `<input type="range">` | `.wf-pool--slider` |
| 03 | `switch` | `switch` | `<input type="checkbox">` unless `data-water="checkbox"` | `.wf-pool--switch` |
| 04 | `tabs` | `tabs` | `[role="tablist"]` containing `[role="tab"]` buttons | `.wf-pool--tabs` |
| 05 | `progress` | `progress` | `<progress>` or `[role="progressbar"]` | `.wf-pool--progress` |
| 06 | `toast` | `toast` | `data-water="toast"`, or a live region (`role=status|alert` / `aria-live=polite|assertive`); a bare `<output data-water>` without live semantics is **not** mounted | `.wf-pool--toast` |
| 07 | `field` | `field` | text-like `<input>` (`text, search, email, password, tel, url, number`) or `<textarea>` | `.wf-pool--field` |
| 08 | `radios` | `radios` | `[role="radiogroup"]` with native `input[type=radio]` inside labels | `.wf-pool--radios` |
| 09 | `disclosure` | `disclosure` | `<button aria-expanded>` | `.wf-pool--disclosure` |
| 10 | `meter` | `meter` | `<meter>` | `.wf-pool--meter` |
| 11 | `checkbox` | `checkbox` | `<input type="checkbox" data-water="checkbox">` | `.wf-pool--checkbox` |
| 12 | `select` | `select` | single `<select>` (not `multiple`, `size` ≤ 1) | `.wf-pool--select` + lazy portal `.wf-pool--selectmenu` |
| 13 | `toggle-group` | `toggle` | `[role="group"]` containing `button[aria-pressed]` | `.wf-pool--toggle` |
| 14 | `textarea` | `textarea` | `<textarea data-water="textarea">`; plain `<textarea data-water>` stays Field | `.wf-pool--textarea` |
| 15 | `menu` | `menu` | `<button data-water="menu">` + real `role="menu"` source list | `.wf-pool--menu` + portal `.wf-pool--selectmenu` |
| 16 | `dialog` | `dialog` | `<button data-water="dialog">` + real `<dialog>` | `.wf-pool--dialog` + CSS-water `dialog[data-water-dialog]` |
| 17 | `tooltip` | `tooltip` | `<button>`/`<a>` `data-water="tooltip"` with `aria-describedby` or `title` | `.wf-pool--tooltip` + portal `.wf-pool--selectmenu.wf-tooltip` |
| 18 | `badge` | `badge` | Any element `data-water="badge"` with `data-water-level="low|mid|high"` | `.wf-pool--badge` |
| 19 | `card` | `card` | `<article data-water="card">` (or any block container) | `.wf-pool--card` |
| 20 | `table` | `table` | `<table data-water="table">` + header sort buttons `[data-water-sort]` | `.wf-pool--table` + library `.wf-table__scroller` |
| 21 | `combobox` | `combobox` | `<input data-water="combobox" list="…">` + real `<datalist>` | `.wf-pool--combobox` + portal `.wf-pool--selectmenu` |
| 22 | `number` | `number` | `<input type="number" data-water="number">` with `min`/`max`/`step`; library inserts two step buttons | `.wf-pool--number` + `.wf-number__btn` |
| 23 | `one-time-code` | `code` | `[data-water="code"]` group of single-character `<input>` cells; `data-water-pattern="numeric"` optional | `.wf-pool--code` |
| 24 | `search` | `search` | `<input type="search" data-water="search">`, optional `data-water-results="#list"` / `aria-controls` for filtering | `.wf-pool--search` + `.wf-search__clear` / `.wf-search__meta` |
| 25 | `date-picker` | `date` | `<input type="date" data-water="date">` with optional `min`/`max` | `.wf-pool--date` + portal `.wf-pool--selectmenu.wf-datepicker` |
| 26 | `time-picker` | `time` | `<input type="time" data-water="time">` with optional `step` | `.wf-pool--time` + portal `.wf-pool--selectmenu.wf-timepicker` |
| 27 | `colour-picker` | `color` | `<input type="color" data-water="color">`; library appends `.wf-color__hex` text field | `.wf-pool--color` + portal `.wf-pool--selectmenu.wf-colourpicker` |
| 28 | `file-drop` | `filedrop` | `<input type="file" data-water="filedrop">` with `data-water-max-files`, `data-water-max-size`, `data-water-prompt` | `.wf-pool--filedrop` + `.wf-drop__content` / `.wf-drop__list` |
| 29 | `dual-range` | `range` | `[data-water="range"]` group containing two `<input type="range">` (min, max); `data-water-min-gap` optional | `.wf-pool--range` + `.wf-range__thumb--min/--max` |
| 30 | `rating` | `rating` | `[data-water="rating"][role="radiogroup"]` with native `input[type=radio]` inside `.wf-rating__item` labels | `.wf-pool--rating` + `.wf-rating__drop` |
| 31 | `tag-input` | `tag` | `[data-water="tag"][role="group"]` with `.wf-tags__list` + `.wf-tags__entry`, `data-water-initial`, `data-water-max-tags`, `data-water-name` | `.wf-pool--tag` + `.wf-tags__chip` / `.wf-tags__remove` / hidden `input.wf-tags__value` |
| 32 | `password-field` | `password` | `<input type="password" data-water="password">`; library appends `.wf-password__drops` mask, meter and status | `.wf-pool--password` + `.wf-password__drops` / `.wf-password__meter` / `.wf-password__status` |
| 33 | `calendar` | `calendar` | `[data-water="calendar"][role="group"]` with `data-water-selected\|today\|min\|max`; library replaces children with `.wf-calendar__panel` | `.wf-pool--calendar` |
| 34 | `breadcrumb` | `breadcrumb` | `<nav data-water="breadcrumb">` wrapping an `<ol>`; library appends `.wf-breadcrumb__lens` | `.wf-pool--breadcrumb` |
| 35 | `pagination` | `pagination` | `<nav data-water="pagination" data-water-total data-water-current data-water-href>` with `li[data-water-page]` links and prev/next | `.wf-pool--pagination` + `.wf-pagination__lens` / `.wf-pagination__gap` |
| 36 | `stepper` | `stepper` | `[data-water="stepper"][role="group"]` with `[data-water-step][aria-controls]` steps, optional `data-water-current`; panels found by id | `.wf-pool--stepper` + `.wf-stepper__lens` |
| 37 | `tree-view` | `tree` | `<ul data-water="tree" role="tree">` with `[role="treeitem"]`, `.wf-tree__row`, toggles and `[role="group"]` | `.wf-pool--tree` + `.wf-tree__lens` / generated `.wf-tree__toggle` |
| 38 | `bottom-tab-bar` | `bottomtabs` | `<nav data-water="bottomtabs" role="tablist">` with `[data-water-tab]` links/buttons | `.wf-pool--bottomtabs` (fixed pill bar) + `.wf-bottomtabs__lens` |
| 39 | `command-palette` | `commandpalette` | `<button data-water="commandpalette" aria-controls="…">` + native modal `<dialog class="wf-palette">` with `input.wf-palette__input`, `ul.wf-palette__list[role="listbox"]` of `a.wf-palette__option[role="option"]`, `.wf-palette__empty` and `[data-dialog-close]` | `.wf-pool--commandpalette` + CSS-water `dialog.wf-palette[data-water-dialog]` |
| 40 | `table-of-contents` | `toc` | `<nav class="wf-toc" data-water="toc">` with real `a[href="#id"]` links to existing section ids; library appends `.wf-toc__lens` and observes the targets | `.wf-pool--toc` + `.wf-toc__lens` |
| 41 | `notification-centre` | `notifications` | `<div data-water="notifications">` containing a real `button.wf-notif__bell` and source list `.wf-notif__source` of `[data-water-notification]` items (`data-water-id/title/time/level/unread`); library appends `.wf-notif__badge` and a lazy body portal `.wf-notif-panel` | `.wf-pool--notifications` + `.wf-pool--selectmenu.wf-notif-panel` portal |
| 42 | `drawer` | `drawer` | `<button data-water="drawer" aria-controls="…">` + native modal `<dialog class="wf-drawer" data-water-side="right|left|bottom">` with `[data-drawer-close]`/`[data-dialog-close]` | `.wf-pool--drawer` + CSS-water `dialog.wf-drawer[data-water-dialog]` |
| 43 | `popover` | `popover` | `<button class="wf-popover__trigger" data-water="popover" aria-controls="…" data-water-align="start|end">` + authored `.wf-popover__panel[role="dialog"]` moved into a body portal while open | `.wf-pool--popover` + `.wf-pool--selectmenu.wf-popover` portal |
| 44 | `alert-banner` | `alert` | `<div class="wf-alert" data-water="alert" data-water-level="info|success|warning|error" role="status">` with `[data-water-dismiss]` | `.wf-pool--alert` (hidden when dismissed) |
| 45 | `skeleton` | `skeleton` | `<div class="wf-skeleton" data-water="skeleton" data-water-lines="1–8" aria-busy="true" aria-label="…">`; library appends `.wf-skeleton__blocks` with `.wf-skeleton__line` bars | `.wf-pool--skeleton` + `.wf-skeleton__blocks` |
| 46 | `spinner` | `spinner` | `<div class="wf-spinner" data-water="spinner" role="progressbar" aria-label="…"><span class="wf-spinner__ring" aria-hidden="true"></span></div>` | `.wf-pool--spinner` (56×56 circular) + `.wf-spinner__ring` |
| 47 | `empty-state` | `empty` | `<div class="wf-empty" data-water="empty">` with `.wf-empty__title`, `.wf-empty__body` and one real `a`/`button.wf-empty__action` | `.wf-pool--empty` |
| 48 | `avatar` | `avatar` | `<div class="wf-avatar" data-water="avatar" data-water-level="online|away|offline">` with `.wf-avatar__initials` or an `<img>` and `.wf-avatar__presence` | `.wf-pool--avatar` (56×56 circular) |
| 49 | `progress-ring` | `progressring` | `<progress data-water="progressring" value max>` or `[role="progressbar"][data-water="progressring"]`; library appends `.wf-progressring__value` | `.wf-pool--progressring` (112×112 circular) + `.wf-progressring__value` |
| 50 | `data-grid` | `datagrid` | `<table data-water="datagrid">` with a caption or `aria-label`, sortable `thead` buttons `[data-water-sort]`, row checkboxes `[data-water-grid-select]` (+ `[data-water-grid-select-all]`) and editable cells `[contenteditable="true"]`/`[data-water-editable]` | `.wf-pool--datagrid` + `.wf-datagrid__scroller` |
| 51 | `accordion` | `accordion` | `<button type="button" data-water="accordion" aria-expanded aria-controls="panel-id">` headers inside a `.wf-accordion`/`[data-water-accordion-group]` wrapper, each followed by its panel | `.wf-pool--accordion` (one pool per header) |
| 52 | `list` | `list` | `<ul class="wf-list" data-water="list" role="list">` with `li.wf-list__item` rows holding an `a.wf-list__row[href]` or `button.wf-list__row` (+ optional `.wf-list__trail`); library appends `.wf-list__lens` | `.wf-pool--list` + `.wf-list__lens` |
| 53 | `timeline` | `timeline` | `<ol class="wf-timeline" data-water="timeline">` with `li.wf-timeline__event` rows (`.wf-timeline__date > time`, `.wf-timeline__title`, `.wf-timeline__body`); library appends `.wf-timeline__lens` | `.wf-pool--timeline` + `.wf-timeline__lens` |
| 54 | `stat-tile` | `stat` | `<article class="wf-stat" data-water="stat" data-water-level="positive|negative|neutral">` with `.wf-stat__label`, `.wf-stat__value`, `.wf-stat__delta` and optional `svg.wf-stat__sparkline` | `.wf-pool--stat` |
| 55 | `sparkline` | `sparkline` | `<figure class="wf-sparkline" data-water="sparkline">` holding a caption, `svg.wf-sparkline__chart` with a `polyline`/`path` line and an optional `.wf-sparkline__meta` row | `.wf-pool--sparkline` (display-only, 64% scrim) |
| 56 | `code-block` | `codeblock` | `<figure class="wf-codeblock" data-water="codeblock" data-water-numbers?>` wrapping a caption and real `<pre><code>`; library wraps the `<pre>` in `.wf-codeblock__scroller` and appends a real `.wf-codeblock__copy` button | `.wf-pool--codeblock` + `.wf-codeblock__scroller` / `.wf-codeblock__copy` / optional `.wf-codeblock__line` |
| 57 | `carousel` | `carousel` | `<section class="wf-carousel" data-water="carousel">` with authored `.wf-carousel__slide` children; library builds `.wf-carousel__track`, prev/next buttons, dot buttons and a polite `.wf-carousel__status` | `.wf-pool--carousel` |
| 58 | `image-zoom` | `imagezoom` | `<figure class="wf-imagezoom" data-water="imagezoom">` with an authored `.wf-imagezoom__trigger` button around a real `<img>` (or a bare image, wrapped by the library) and a caption; library builds a native `<dialog class="wf-imagezoom__dialog">` viewer on open | `.wf-pool--imagezoom` + CSS-water `dialog.wf-imagezoom__dialog` |
| 59 | `divider` | `divider` | `<div class="wf-divider" data-water="divider" role="separator" aria-label="…">` with an optional `.wf-divider__label` | `.wf-pool--divider` (display-only, 62% scrim, 999px pill) |
| 60 | `scroll-area` | `scrollarea` | `<div class="wf-scrollarea" data-water="scrollarea" tabindex="0" role="region" aria-label="…">` with authored scrollable content; library appends `.wf-scrollarea__sheen--top/--bottom` and mirrors `data-water-at-top/bottom` | `.wf-pool--scrollarea` + sheen spans |
| 61 | `split-panels` | `split` | `<div class="wf-split" data-water="split" data-water-min="…" data-water-handle-label="…" role="group">` holding two `.wf-split__panel` (or `[data-water-panel]`) children; library inserts `.wf-split__handle` (`role="separator"`) between them | `.wf-pool--split` + `.wf-split__handle` |
| 62 | `back-to-top` | `backtotop` | `<button type="button" class="wf-backtotop" data-water="backtotop" data-water-threshold="240" aria-label="Back to top">` with an `aria-hidden` icon; the pool is fixed to the viewport corner | `.wf-pool--backtotop` (fixed 56×56 circle) |

The slug and kind differ for twenty-four controls — Toggle group (`toggle-group` vs `toggle`), One-time code (`one-time-code` vs `code`), Date picker (`date-picker` vs `date`), Time picker (`time-picker` vs `time`), Colour picker (`colour-picker` vs `color`), File drop (`file-drop` vs `filedrop`), Dual-thumb range (`dual-range` vs `range`), Tag input (`tag-input` vs `tag`), Password field (`password-field` vs `password`), Tree view (`tree-view` vs `tree`), Bottom tab bar (`bottom-tab-bar` vs `bottomtabs`), Command palette (`command-palette` vs `commandpalette`), Table of contents (`table-of-contents` vs `toc`), Notification centre (`notification-centre` vs `notifications`), Alert banner (`alert-banner` vs `alert`), Empty state (`empty-state` vs `empty`), Progress ring (`progress-ring` vs `progressring`), Data grid (`data-grid` vs `datagrid`), Stat tile (`stat-tile` vs `stat`), Code block (`code-block` vs `codeblock`), Image with zoom (`image-zoom` vs `imagezoom`), Scroll area (`scroll-area` vs `scrollarea`), Resizable split panels (`split-panels` vs `split`) and Back to top (`back-to-top` vs `backtotop`); `slugOfKind`/`cssKind` and `KIND_SLUGS`/`CSS_KINDS` handle that mapping.

### 2.2 Launch

- Launch is **page 63 in the current docs**, not a control in `debug().controls` and not a user mount; `Waterflow.launch(options)` builds a self-contained modal overlay with a private Button instance as its start control.
- Current call (`demo/demo.js`) uses `duration: 3300`, `once: false`, `theme: 'water'`, automatic on the launch page and the demo fixture only; on the launch page the finished drain (`reason: 'done'`) opens `/docs/` — skipping the launch keeps the visitor on the launch page; every docs page launches only from its own replay button.
- Launch overlay is `role="dialog"`, `aria-modal="true"`, makes the rest of `<body>` inert/`aria-hidden`, focuses the real start button, traps Tab on it, supports Escape skip, and restores focus and inert state. Under reduced motion it is skipped (`reduced-motion`); without JS no overlay is created.
- Launch owns its own fixed canvas/overlay; it is not part of the root pool renderer. Its CSS fallback and drain geometry are documented in `docs/pages/launch.mjs` and `src/waterflow.css`.

### 2.3 Definition of “shipped” for a new component

A new component/kind MUST have all of the following in the same change before it is called shipped or appears in a build/docs count:

1. Kind registry entry, wrapper, setup, state/events, `destroy()` restoration, `debug()` entry.
2. Pool CSS (geometry, focus, scrim where text-bearing), CSS still-water fallback, reduced-motion handling.
3. Shader/renderer branch and `KIND_INDEX`/`WF_POOL_SIMS` entry if it owns a pool; theme-token copy for any portal.
4. TypeScript declaration update in `src/waterflow.d.ts`, README coverage and plain-example specimen.
5. `docs/pages/<slug>.mjs` + `docs/manifest.mjs` entry + regenerated `site/` with `build-docs --check` green.
6. Lazily mounted full-width demo band.
7. Browser evidence covering the eight roadmap categories: mount/state, interaction, CSS fallback, reduced motion, theme/contrast, destroy/restore, no-JS, docs/demo.
8. Contract row update in this file (and the drift-check expectation, once implemented).

---

## 3. Tokens and visual foundations

### 3.1 Brand shell tokens (`styles.css`)

| Token | Value | Role |
|---|---|---|
| `--ink` | `#072a31` | Primary ink / dark lagoon |
| `--ink-deep` | `#041c22` | Deepest ink |
| `--ink-soft` | `#0e3d46` | Soft ink |
| `--cream` | `#f4ead7` | Page background / cream text on dark |
| `--cream-hi` | `#fff8ea` | Highlight cream |
| `--coral` | `#ff6238` | Accent / error heat |
| `--cobalt` | `#1d55d6` | Display accent |
| `--sun` | `#ffd166` | Warm accent |
| `--aqua` | `#5ee6d8` | Default accent alias |
| `--teal` | `#0c8b96` | Default water base |
| `--teal-deep` | `#04505f` | Default water deep |

Fonts (no web-font imports; system stacks only):

- `--font-display`: `"Arial Black", "Arial Bold", "Helvetica Neue", Roboto, Helvetica, Arial, sans-serif`
- `--font-serif`: `Georgia, "Times New Roman", Times, serif`
- `--font-sans`: `"Segoe UI", "Helvetica Neue", Roboto, Helvetica, Arial, sans-serif`
- `--font-mono`: `"SFMono-Regular", Consolas, Menlo, "Liberation Mono", "Courier New", monospace`

Component text reads `var(--wf-font-sans, "Segoe UI", …)`; there is no global required `--wf-font-sans` definition — consumers may set it. New components MUST use the same stacks and MUST NOT add a network font.

### 3.2 Theme tokens — eight presets

Each preset is one palette consumed by both layers: CSS custom properties recolour the CSS fallback/focus rings/icons, while `tint`, `deepMix` and `hiMix` (linear RGB 0–1) feed the pool and spill shaders; the pool shader also receives `base` and `mid` (derived from the same hex tokens as `--wf-w-base`/`--wf-w-mid`) for the Progress fill gradient. `src/theme.js` and the `[data-water-theme]` blocks in `src/waterflow.css` MUST stay byte-for-value aligned.

| Theme | `--wf-w-base` | `--wf-w-mid` | `--wf-w-deep` | `--wf-w-light` | `--wf-w-hi` | `--wf-w-accent` | `--wf-w-ink` | `--wf-w-focus` |
|---|---|---|---|---|---|---|---|---|
| `water` (default) | `#0c8b96` | `#27b0b3` | `#04505f` | `#9ef2e8` | `#b8fff4` | `#5ee6d8` | `#072a31` | `#fffdf4` |
| `orange` | `#f08a24` | `#ffa844` | `#7c3305` | `#ffd9a3` | `#ffe7bd` | `#ffc56e` | `#2b1406` | `#fff8ec` |
| `grape` | `#8d46d8` | `#a566ef` | `#37105e` | `#ddc0ff` | `#ead4ff` | `#d2acff` | `#1b0930` | `#fbf5ff` |
| `apple` | `#4fae2f` | `#77cc48` | `#1d4d12` | `#cbefb0` | `#dcf7c8` | `#a8e86e` | `#102a09` | `#f7fef0` |
| `berry` | `#2f6fd0` | `#4f92f0` | `#0e2a63` | `#b7d6ff` | `#d0e4ff` | `#bcdbff` | `#081b3d` | `#f4f9ff` |
| `matcha` | `#7d9a2e` | `#9ab947` | `#2d3d0c` | `#dbe7a8` | `#e9f2c2` | `#cfe36e` | `#1a2205` | `#fafcef` |
| `rose` | `#e0568a` | `#f4749f` | `#7a1c3f` | `#ffd0df` | `#ffe1ea` | `#ffc0d4` | `#3a0a1e` | `#fff5f8` |
| `midnight` | `#233f9e` | `#3a5bc4` | `#0a1238` | `#9fb6ff` | `#bccbff` | `#c4d0ff` | `#050a20` | `#f2f5ff` |

Rules:

- **Order and names are fixed:** `water, orange, grape, apple, berry, matcha, rose, midnight` in `WF_THEME_PRESETS`, CSS selectors, the docs theme dock and tests.
- Each preset MUST define all 8 CSS tokens and all three shader vectors. Custom themes are a hex string or an object; missing tokens/vectors are derived from `base` by `src/theme.js`.
- `setTheme(theme)` / `init({theme})` update root CSS vars, every pool's shader palette and portal surfaces. A root or control `data-water-theme` attribute takes precedence; per-control themes copy tokens onto the wrapper and portal panels.
- `water` remains the default in `:root`, `init`, and the Launch demo. Do not add a ninth theme without updating every theme table, dock, test and this contract.
- Changing any preset value is a deliberate contract change: edit `src/theme.js`, `src/waterflow.css`, `docs/pages/themes.mjs`, the theme dock if labels changed, tests and this table together.

### 3.3 Structural and component CSS tokens

| Token / hook | Default or use |
|---|---|
| `--wf-z-canvas` | `9000` (`.wf-canvas`); demo `.page` overrides to `30` |
| `--wf-z-pool` | `9001` (`.wf-pool`); demo `.page` overrides to `40`; select menu portal is `calc(var(--wf-z-pool) + 2)` |
| `--wf-w-*` | Eight theme colours above |
| `--wf-focus` | Focus outline colour; falls back to `--wf-w-focus` (`#fffdf4`) |
| `--wf-ink` | Focus-ring ink / scrim base; falls back to `--wf-w-ink` |
| `--wf-teal-deep` | Slider grip lines; falls back to `--wf-w-deep` |
| `--wf-placeholder` | Field placeholder, default `#ffffff` |
| `--wf-scrim` | Per-kind quiet ink scrim over text-bearing pools; 56–68% (`button 66, tabs 57, toast 58, disclosure 66, field 66, select 62, toggle 58, radios 56, selectmenu 66, textarea 66, combobox 66, menu 68, dialog 66, tooltip 68, badge 64, card 62, table 62, number 66, code 66, search 66, date 66, time 66, color 66, filedrop 66, rating 58, tag 66, password 66, calendar 66, breadcrumb 64, pagination 64, stepper 64, tree 62, bottomtabs 68, commandpalette 66, toc 64, notifications 66, drawer 66, popover 66, alert 66, skeleton 62, spinner 62, empty 64, avatar 60, progressring 62, datagrid 64, accordion 66, list 62, timeline 64, stat 66, sparkline 64, codeblock 66, carousel 62, imagezoom 62, divider 62, scrollarea 64, split 62, backtotop 62`) |
| `--wf-fill` | `0..1` fill written by the library on every fill-capable pool; CSS fallback reads it |
| `--wf-on` | Switch/checkbox on amount |
| `--p` | Slider thumb position `0..1` |
| `--wf-tab-x`, `--wf-tab-w` | Selected tab lens geometry |
| `--wf-radio-x`, `--wf-radio-w`, `--wf-radio-o` | Selected radio lens geometry/opacity |
| `--wf-check`, `--wf-mixed` | Checkbox tick / mixed-bar amounts |
| `--wf-toast-arrive-ms`, `--wf-drop-*` | Toast arrival and drop CSS variables (pointer-transparent, `aria-hidden`, on `<body>`) |
| `--wf-color`, `--wf-range-a`, `--wf-range-b` | Colour picker hex and dual-thumb band edges |
| `--wf-crumb-x`, `--wf-crumb-w` | Breadcrumb current-item lens geometry |
| `--wf-page-x`, `--wf-page-w` | Pagination current-page lens geometry |
| `--wf-step-x`, `-y`, `-w`, `-h` | Stepper lens geometry |
| `--wf-tree-x`, `-y`, `-w`, `-h`, `-op` | Tree selection lens geometry/opacity |
| `--wf-bt-x`, `--wf-bt-w` | Bottom tab bar lens geometry |
| `--wf-toc-x`, `-y`, `-w`, `-h` | Table-of-contents lens geometry (px) |
| `--wf-sk-w`, `--wf-sk-i` | Skeleton bar width (percent) and stagger index |
| `--wf-lens-x`, `-y`, `-w`, `-h` | List / timeline row lens geometry |
| `--wf-event-fill` | Timeline event reveal amount (`0`→`1`) |
| Launch `--wf-launch-*` | Launch local tokens derived from `--wf-w-*`, plus fixed `--wf-launch-coral`/`-sun` |

### 3.4 Geometry, targets and type

| Kind | Minimum geometry / type |
|---|---|
| Button | `min-height: 56px`; radius `999px`; padding `0 1.6em`; `16px / 700` |
| Slider | pool `height: 64px`, block, full width; thumb `42px` |
| Switch | pool `76 × 44px`; thumb `34px` inset `5px`, travel `32px` |
| Tabs | pool `min-height: 54px`; padding `4px`; gap `4px`; tabs `min-height: 46px`; `14px / 700`; indicator inset `4px` |
| Progress | pool `height: 30px`; full width; `999px` |
| Toast | `min-height: 46px`; padding `13px 22px 12px`; `15px / 700`; `max-width: min(100%, 380px)` |
| Field | input `min-height: 54px`; padding `15px 20px`; radius `999px`; `16px / 600`; textarea `min-height: 92px`, radius `26px`, line-height `1.45`, `resize: vertical` |
| Radios | pool `min-height: 54px`; padding `4px`; gap `4px`; labels `min-height: 46px`; `14px / 700` |
| Disclosure | `min-height: 54px`; padding `0 1.45em`; radius `999px`; `15px / 700` |
| Meter | pool `height: 30px`; full width; `999px` |
| Checkbox | pool `56 × 56px`; radius `18px`; mark inset `11px`; native input overlay |
| Select | trigger `min-height: 54px`; padding `14px 48px 14px 20px`; radius `999px`; `16px / 600`; chevron at right `22px` |
| Select option list | panel radius `24px`, padding `6px`; rows `min-height: 48px`, radius `18px`, padding `10px 42px 10px 16px`, `15px / 600`; group labels `11px / 700`, uppercase, letter-spacing `.12em` |
| Toggle group | pool `min-height: 54px`; padding `4px`; gap `4px`; buttons `min-height: 46px`; `14px / 700` |
| Rating | pool full width pill; padding `6px 8px`; items `min 44 × 52px`, radius `14px`, flex-shared; drop `18 × 18px`; glyph `12px / 700`; pool radius `999px` |
| Tag input | host `min-height: 56px`, padding `8px 12px`, radius `24px`; chips `min-height: 32px` pill, `13px / 700`; remove `24 × 24px`; entry `height 40px`, `15px / 600` |
| Password field | input `min-height: 54px`, padding `15px 76px 15px 20px`, radius `999px`, `16px / 600`; drops `10 × 12px` with `5px` gap; caret `2 × 20px`; meter `13 × 6px` segments (`4px` gap) at right `18px` |
| Calendar | host padding `10px`, radius `24px`; panel gap `8px`; nav `40 × 40px`; title `15px / 800` uppercase; weekday header `10px / 700`; day `height 40px`, radius `10px`, `13px / 700` |
| Breadcrumb | host padding `8px 16px`, radius `24px`; list `min-height 32px`, `13px`, line-height `1.25`; links `min-height 32px`, padding `0 4px`, radius `8px`, underlined; current item marked `aria-current="page"` |
| Pagination | pool padding `7px 8px`, radius `999px`; links/arrows `min-width 32px`, height `40px`, padding `0 6px`, radius `999px`, `13px / 700`; lens `40px` pill under the current page; gap ellipsis `aria-hidden` |
| Stepper | pool padding `6px`, radius `999px`; steps `min-height 46px`, padding `6px 10px`, radius `999px`, `13px / 700`; index badge `22 × 22px`; lens pill under the current step |
| Tree view | host padding `10px 12px`, radius `24px`; rows `min-height 36px`, padding `3px 6px`, radius `10px`, `14px / 600`; toggle `28 × 28px` radius `8px`; nested groups indent `20px` per level; lens row band behind the selection |
| Bottom tab bar | fixed pill bar: `position: fixed`, centred, `width: min(calc(100% − 24px), 460px)`, bottom `calc(max(12px, env(safe-area-inset-bottom)) + var(--demo-toast-lift, 112px) + 8px)`, radius `999px`; tablist `min-height 60px`, padding `6px`, gap `2px`; tabs `min-height 48px`, radius `999px`, `12px / 700`; icon `24 × 24px`; lens pill under the active tab |
| Command palette | trigger pill button; modal `dialog.wf-palette` `width: min(560px, calc(100vw − 24px))`, `max-height: min(74vh, 560px)`, margin `9vh auto auto`, padding `14px`, radius `24px`; input `min-height 48px`; options `min-height 48px`; close `min-width 44px` |
| Table of contents | block pool `width: 100%`, `max-width: 340px`, radius `24px`, padding `8px`, gap `2px`; links `min-height: 44px`, padding `6px 14px`, radius `14px`; lens box from `--wf-toc-*` |
| Notification centre | bell button inside an inline-block pill pool; generated `.wf-notif__badge` pill counter; portal `.wf-notif-panel` `width: min(340px, max(220px, vw − 24px))`, radius `24px`, row buttons `min-height 44px`, panel/list heights capped to the viewport |
| Drawer | trigger pill button; modal `dialog.wf-drawer` pinned to the chosen edge: `width: min(360px, calc(100vw − 40px))`, `height: 100vh` for left/right, `max-height: 80vh` for the bottom sheet, safe-area inset respected, radius `24px` on the inner edge, heading/body over a 66% ink scrim |
| Popover | trigger pill button; portal `.wf-popover` `width: min(320px, max(200px, vw − 16px))`, `left/top` fixed within 8px margins, panel body over a 66% ink scrim, focusable children `min-height 44px` |
| Alert banner | block pool `width: 100%`, radius `24px`; host `min-height: 64px`, padding `13px 14px 13px 18px`, gap `12px`, `15px / 600`; icon `24 × 24px`; dismiss button `min-height 44px`; level tint on fill/icon; dismissed state hides the pool wrapper |
| Skeleton loader | block pool `width: 100%`, radius `24px`; host `min-height: 118px`; generated blocks inset `0`, padding `20px 22px`, gap `11px`; bars `height 12px`, radius `999px`, widths from `--wf-sk-w`, opacity wave via shimmer (stops under reduced motion) |
| Spinner | inline-block circular pool `56 × 56px`, radius `50%`; host `56 × 56px`; authored ring 3px track with a theme-accent arc; CSS fallback rotates the ring, WebGL hides `.wf-spinner__ring` and draws the arc |
| Empty state | block pool `width: 100%`, radius `24px`; host padding `36px 24px`, gap `8px`; title `20px / 700`, body `14px / 1.5` max `44ch`; action pill `min-height: 44px`, padding `0 20px`, `14px / 700` |
| Avatar | inline-block circular pool `56 × 56px`, radius `50%`; initials `18px / 700`; presence dot `15 × 15px` radius `50%` with a deep-water border |
| Progress ring | inline-block circular pool `112 × 112px`, radius `50%`; host `112 × 112px`; CSS conic ring masked to a 12px annulus (`wf-ring-spin` `0.95s linear` when indeterminate); generated `.wf-progressring__value` centred |
| Data grid | block pool width `100%`, radius `24px`; scroller padding `6px`, radius `24px`, `max-height: 360px`, horizontal scroll; table `min-width: 520px`, `13.5px`; sticky header cells `12px / 700` uppercase, padding `10px 12px`; select column `46px` |
| Accordion | block pool width `100%`, radius `24px` (one per header); header `min-height: 56px`, padding `14px 54px 14px 18px`, `15px / 600`, radius `24px`; panel padding `2px 18px 12px`, `14px / 1.55` |
| List | block pool width `100%`, radius `24px`; host padding `10px`, gap `6px`; rows `min-height: 48px`, padding `10px 14px`, radius `16px`, `14px / 600`; lens radius `16px`; trail `12px / 600` |
| Timeline | block pool width `100%`, radius `24px`; host padding `16px 16px 16px 54px`, gap `14px`; 3px channel line, `14 × 14px` markers, date pill `12px / 700`, title `15px / 700`, body `13px / 1.5`; lens radius `16px` |
| Stat tile | block pool width `100%`, radius `24px`; host padding `18px 20px`, gap `4px`; label `12px / 700` uppercase, value `30px / 800`, delta `13px / 700`, optional sparkline `100% × 36px` |
| Sparkline | block pool width `100%`, radius `24px`, 64% ink scrim; host padding `16px 18px`, gap `6px`; label `12px / 700` uppercase; chart `100% × 72px`, line 2.6px with one-shot `wf-sparkline-draw` `0.9s ease-out`; value `26px / 800`, delta `13px / 700`, note `12px / 1.45` |
| Code block | block pool width `100%`, radius `24px`, 66% ink scrim; host padding `16px 18px`, gap `10px`; caption `12px / 700` uppercase with `92px` right padding; scroller radius `14px`, `overflow-x: auto`, `pre` padding `12px 14px`, `13px` mono, line-height `1.6`; generated Copy button `min-width 72px`, `min-height 44px`, pill, top `8px` right `14px`; numbered lines hanging indent `2.6em` with CSS counter |
| Carousel | block pool width `100%`, radius `24px`, 62% ink scrim; host padding `14px 14px 12px`; track radius `16px`, `scroll-snap-type: x mandatory`; slides `100%` wide, `min-height 150px`, padding `14px 14px 12px`, radius `16px`; controls gap `10px`; prev/next `44 × 44px` circles; dots `38 × 44px` (active pill `22 × 9px`); status `12px / 600` |
| Image with zoom | block pool width `100%`, radius `24px`, 62% ink scrim; host padding `14px`, gap `8px`; trigger radius `16px`, image `min-height 150px` (`scale(1.03)` on hover); generated "Zoom" pill bottom-right `10px`; caption `12px / 600`; modal `dialog.wf-imagezoom__dialog` `width: min(94vw, 980px)`, `max-height: 92vh`, padding `12px`, radius `24px`; toolbar buttons `min-width 44px`, `min-height 44px`; stage `max-height: calc(92vh − 96px)`; full image `max-height: calc(92vh − 110px)` |
| Divider | block pool width `100%`, radius `999px`, 62% ink scrim; host `min-height 56px`, padding `0 18px`, centred flex with two 2px gradient rules; label pill `12px / 700` uppercase, padding `4px 14px` on a 44% ink pill |
| Scroll area | block pool width `100%`, radius `24px`, 64% ink scrim; host `max-height 230px`, padding `14px 16px 16px`, `overflow-y: auto`, radius `24px`; body `13.5px / 1.55`; title `12px / 700` uppercase; sheen bars `26px` tall, top/bottom, opacity driven by `data-water-at-top`/`data-water-at-bottom` |
| Resizable split panels | block pool width `100%`, radius `24px`, 62% ink scrim; host flex, `min-height 168px`; panels padding `14px`, `13px / 1.5`; first panel `flex: 0 0 calc(var(--wf-split-ratio, 50%) − 11px)`, last `flex: 1 1 0`; handle `flex: 0 0 22px`, `min-height 44px`, 4×44px pill (`64px` on hover/focus) with a 9px expanded hit area each side |
| Back to top | fixed circular pool `56 × 56px`, radius `50%`, 62% ink scrim, `position: fixed` at `right: var(--wf-backtotop-right, 20px)` / `bottom: var(--wf-backtotop-bottom, 20px)`, `z-index: calc(var(--wf-z-pool) + 1)`; host fills the pool; icon `24 × 24px`; hidden state fades/translates (`opacity 0`, `visibility hidden`, delayed visibility transition) and leaves the tab order; docs/demo shell offsets it above the phone theme bar (`14px`, `calc(88px + safe-area)`) or left of the desktop rail (`calc(var(--dock-reserve) + 12px)`, `24px`) |

- **Touch targets:** every interactive hit area MUST be at least `44px` in both dimensions (the smallest shipped targets are the 46px tab/radio/toggle items and 48px menu rows). Non-interactive display components (future Badge/Card) are exempt from the 44px hit rule but still must meet contrast and reading order.
- **Pills use `border-radius: 999px`; rounded boxes use the existing scale** (`18px` checkbox/menu rows, `24px` portal panel, `26px` textarea). Do not invent per-component radii outside this scale.
- **No horizontal page overflow at 390px.** Wide docs/API tables use `.table-scroll` (`role="region"`, accessible label, `tabindex="0"`); future wide components (e.g. Table) follow the same scroller pattern.
- **Docs shell** uses the override tokens in `OVERRIDES.md`: `--doc-bg #04181f`, `--doc-surface #072a31`, `--doc-text #f4ead7`, `--doc-text-muted #c3d6d2`, `--doc-link/--doc-accent var(--wf-w-accent)`, `--doc-code-bg #02141a`, `--doc-code-text #e9f4ef`, `--doc-focus #fffdf4`; spacing `4/8/12/16/24/32/48/64`; radii `10px` controls, `16px` cards, `22px` pills; type scale `12/14/16/20/26/34px`; body ≥16px on mobile; line-height 1.55–1.65; display line-height ≥1.2; measure ~68ch; dark only.

### 3.5 Focus, scrim and contrast

- **Focus-visible pattern:** `outline: 3px solid var(--wf-focus, var(--wf-w-focus, #fffdf4))` with `outline-offset` `2–4px` plus an ink halo `box-shadow: 0 0 0 5px` (compact items) to `8px` (slider) of `var(--wf-ink, var(--wf-w-ink, #072a31))`. Every focusable native control/link MUST show this ring; do not rely on browser default outline or remove it.
- **Text-over-water:** a text-bearing pool MUST paint a quiet ink scrim above the water layer and below the native control (`::before`, `z-index: 1`; control `z-index: 2/3`), using `color-mix` with `--wf-w-ink` at the per-kind `--wf-scrim` value. Text-bearing kinds also use the shader's darker `deepAmt` and quieter highlights (`textQuiet`). Text is `#fffdf6`/`#ffffff` over the scrim with an ink text-shadow.
- **Contrast requirement:** text MUST reach **≥4.5:1** for normal text (≥3:1 for large text at ≥24px or ≥18.66px bold) in **all eight themes**, in **both** WebGL2 and CSS fallback renderers, measured against the worst pixel behind each line box (tests hide text for the backdrop capture). Documentation pages are checked at both phone and desktop widths. Do not put body copy over a pool without adding both the CSS scrim and a shader `deepAmt`/`textQuiet` branch.
- **Non-colour signal:** state/level/invalid must never be conveyed by water colour alone; text, `aria-invalid`, `aria-sort`, `aria-pressed`, `aria-expanded`, live regions or visible labels must carry the meaning.

### 3.6 Motion

- CSS transitions are short: `0.16–0.34s` (switches/tabs/radios/check focus lenses, toggle/option colors, surface hover brightness).
- Button defaults: fill `loadingMs = 1850ms`; success spill/drain `successMs = 2300ms`; spill shader is visible for `SPILL_DURATION = 1.55s` (the only component with the spill shader).
- Toast arrival: `500ms ÷ speed` (speed clamped `0.25–3`, default `1`), drops `1–12` default `5`, auto-hide default `3200ms` (`0` keeps it; `data-water-duration`/call override).
- Launch: fixed `520ms` fill then `duration` drain, default `3300ms`, minimum `150ms`.
- Simulation: wave speed `0.112`, damping `0.991–0.9918`, threshold `2e-4`; frame loop stops when no pool is moving; wake/current decays exponentially.
- Batch 4 motion: TOC lens slides with a `0.16s` transform/width transition; skeleton bars shimmer over `1.6s` ease-in-out (staggered by `--wf-sk-i`, CSS fallback only); spinner ring rotates once per `0.9s` in CSS fallback and the WebGL arc advances every frame; drawer/popover/palette transitions are short (`0.16–0.24s`); `.wf-pool--alert[data-water-state="dismissed"]` uses no animation.
- Batch 5 motion: the progress ring's indeterminate conic arc spins once per `0.95s` linear (`wf-ring-spin`) and the WebGL arc advances every frame; the list and timeline row lenses slide with a `0.16s` transition; datagrid/accordion/list/timeline/stat use the shared short transitions (`0.16–0.24s`); hover-water brightness stays `0.18s`.
- `prefers-reduced-motion: reduce`: renderer switches to CSS still water, transitions/animations are disabled, indeterminate progress animation stops, `.wf-toast-drops` is hidden, toast arrival is skipped, Launch is skipped. State changes still work immediately. Every new kind MUST add its transitions/animations to the reduced-motion rule or use static fallback (Batch 4 adds `.wf-toc__lens` to the transition-none list and `.wf-skeleton__line, .wf-spinner__ring` to the animation-none list; Batch 5 adds `.wf-progressring[data-water-state="indeterminate"] .wf-css-fill { animation: none !important; }`, the list/timeline lens transitions and the new kind selectors to the transition-none list).

---

## 4. Markup and DOM contract

### 4.1 Automatic mounting

- `Waterflow.init({ root })` (or auto-mount) finds every `[data-water]` inside the root, ignores elements already inside `[data-water-pool]`/`.wf-pool`, and wraps each recognized control. One instance per root; `init()` is idempotent per root; `refresh()` rescans for newly inserted controls.
- Auto-mount groups controls by nearest `[data-water-root]` ancestor, otherwise `<body>`; each group gets its own shared canvas/instance. The demo explicitly calls `init({ root: '#page' })`; docs guide pages with no `[data-water]` never call `init()`.
- The root is the snapshot/coordinate space. Fixed/overlay layers that must not appear in the refraction snapshot carry `data-water-ui` (toast dock, theme dock, generated pools, announcer, canvas, docs-only chrome). Readouts/hints/buttons for page logic also carry `data-water-ui` so they are not mounted or captured as controls.
- Controls inside `.wf-pool` are not remounted. New controls added later need `instance.refresh()` (or a new init), not a second renderer.

### 4.2 Generated wrapper anatomy

For each mounted control the library inserts:

```html
<div class="wf-pool wf-pool--<kind>"
     data-water-pool data-water-ui
     data-water-kind="<kind>" data-water-mode="webgl|css">
  <span class="wf-css-surface wf-css-surface--<kind>" aria-hidden="true">
    <!-- optional .wf-css-fill (fill-capable kinds) -->
  </span>
  <!-- optional decorative thumb / indicator / mark, all aria-hidden="true" -->
  <!-- the original native control stays here, first-class -->
</div>
```

- The original element remains the real interactive control: same tag, role, label, focus, keyboard, form participation and submit behavior. The library MUST NOT replace it with a div/span or move its value into generated text.
- The wrapper tracks state and mode: `data-water-state` is mirrored on control and wrapper for dynamic kinds; `data-water-mode="webgl|css"` toggles the fallback visibility. `.wf-pool[data-water-mode="webgl"] .wf-css-surface { display: none; }`.
- Decorative layers (canvas, CSS surfaces/fills, thumb, tab/radio indicator, checkbox mark, select chevron, generated drops) MUST be `aria-hidden="true"` and MUST NOT receive focus. Real text stays in the real control unless a component's docs explicitly define an accessible text node.
- Data attributes authored by users (`data-water`, `data-water-theme`, `data-water-drops`, `data-water-speed`, `data-water-duration`, `data-water-level`, etc.) are configuration, not visual state. The library writes library-owned attributes (`data-water-state`, `data-water-mode`, `data-water-pool`, `data-water-kind`, `data-water-open`, ARIA it owns) and captures/restores them on destroy.

### 4.3 Detection and explicit kinds

Existing detection MUST stay backward compatible. `data-water="<kind>"` is the opt-in escape hatch and, once a kind is registered, MUST take precedence over tag heuristics so existing fixtures do not change meaning:

- Plain `<textarea data-water>` remains **Field**; a future Textarea uses `<textarea data-water="textarea">`.
- `<button data-water>` stays **Button**; `<button data-water aria-expanded>` is **Disclosure**. A future Menu/Dialog/Tooltip trigger uses explicit `data-water="menu|dialog|tooltip"` so it does not silently become a Button/Disclosure.
- `<input type="checkbox" data-water>` stays **Switch**; Checkbox stays explicit `data-water="checkbox"`.
- `<input type="text" data-water>` stays **Field**; a future Combobox uses explicit `data-water="combobox"`.
- Unsupported tags/roles return no kind and are ignored.

### 4.4 State hooks, events, API and destroy

- **Events** bubble from the control element with `{ detail }` custom events; Launch emits `waterflow:launched` on `window`. Existing families:
  - `waterflow:state`: Button, Switch, Tabs, Toast, Radios, Disclosure, Checkbox, Select, Toggle group, Avatar, Accordion, List, Timeline, Stat tile (and new stateful kinds).
  - `waterflow:input`: Slider, Field (and new text-entry kinds).
  - `waterflow:progress`: Progress, Meter, Progress ring.
  - `waterflow:sort`: Table, Data grid; `waterflow:selection` and `waterflow:edit`: Data grid.
  - `waterflow:theme` on root/control; `waterflow:mode` on root.
- **State API** (`setState`/`getState`) is kind-specific and documented on each component page; invalid targets/states throw descriptive `Error`s. Slider has no state API (native value owns it). Display-only kinds (future Card) have no setter; for new kinds follow the contract row in §12.
- **Announcer:** each instance creates one `.wf-announcer.wf-sr-only[aria-live="polite"][aria-atomic="true"]` on the root for programmatic Button announcements and future live feedback. Do not add duplicate live regions when the native control already exposes the state; Do not announce decorative water changes.
- **destroy()** MUST cancel timers/RAF/observers, remove canvas, announcer, wrappers, portals, toast drops and delegated listeners, restore original attributes captured before mount (including role/aria/list/expanded/state on each kind), restore original text (Toast), original parent/order, root theme style, and any library-created ids; controls must keep working natively and a fresh `init()` must succeed. `debug()` must show destroyed state and no leaked pools.
- **No-JS:** author markup must be usable without script where the native element allows: real links/buttons/inputs/selects/datalists/tables stay visible and functional; docs nav's static fallback reveals all links and hides dead tab/select controls. Runtime-only enhancements (launch, modal show, portal menus) degrade to no overlay/closed state rather than hiding content. A component docs page MUST document any part that requires JS.

### 4.5 Portal contract (established by Select)

- Popup surfaces (Select option list; future menu list, combobox listbox, tooltip bubble) are created **lazily on first open**, appended to `document.body`, and use class `.wf-pool.wf-pool--selectmenu` + `.wf-css-surface.wf-css-surface--selectmenu` + `.wf-css-fill` so overflow-hidden stages cannot clip them and the shared renderer can draw them at kind index 13.
- Portal panel attributes: `data-water-pool`, `data-water-ui`, `data-water-kind="selectmenu"`, `data-water-mode`, `data-water-open` while open; semantic role (`role=listbox` or `role=menu`), id, accessible name; portalled rows use `min-height: 48px`; active row gets `data-active`/`aria-selected`/`aria-activedescendant` as appropriate.
- Portal panels are **not** added to `debug().pools` (Select menu pool is debugged via the select control entry); `debug().portalPools` lists every portal pool's `kind`, `hover`, `hoverTarget`, `hoverU`, `hoverV`, `alpha` and `animating` state. Portals never create a second WebGL canvas.
- Theme copy: portal panels sit outside the themed root, so the library copies all 8 `WF_THEME_CSS_VARS` onto the portal element whenever a Select/control theme changes; its pool gets the resolved theme object. New portals MUST follow `_applySelectMenuTheme`-style copying.
- Position: fixed within viewport, aligned to trigger width where appropriate, flipped/clamped above/below and horizontally within 12px margins; closed on outside pointer, scroll (unless inside panel), blur/Escape/Tab as specified, and removed/cleaned on `destroy()`.
- Exception: a future native modal `<dialog>` sits in the browser top layer above the shared fixed canvas. Its panel carries a CSS water surface built from the same `--wf-w-*` tokens (plus `::backdrop` scrim); it does not try to draw WebGL above the top layer.

---

## 5. Water renderer and behaviour contract

### 5.1 One renderer architecture

- **One `WaterRenderer` / WebGL2 context per capture root**, one fixed viewport `.wf-canvas` (`aria-hidden`, `data-water-ui`, `pointer-events: none`), appended to the root. The canvas CSS box equals the viewport; drawing buffer is viewport × DPR capped by `maxDpr` (default 2; renderer clamps to 2.5; tests run DPR 2). Do not size it to page height or create one canvas per control.
- **Two shader programs:** pool (`POOL_FRAG`) for every pool and spill (`SPILL_FRAG`) only for Button success. One height texture / WaveSim per pool. `KIND_INDEX` maps kind ids to shader integer indices; currently 0–62 controls plus 13 portal material (`selectmenu`) — baseline 0–12, Batch 1 14–21, Batch 2 22–29, Batch 3 30–38, Batch 4 39–46, Batch 5 47–54, Batch 6 55–62. New kinds append indices; never renumber existing indices.
- **Windowed snapshot:** backdrop capture is a vertical viewport window of the root at full DPR (bounded by texture/window limits, ~10 MP budget), reported by `debug().snapshot.window`; re-captured on debounce/mutation/resize/refresh when the visible band nears/leaves the window, not on every scroll frame. All controls inside the root are drawn from the captured page behind them.
- **Offscreen pools freeze:** `IntersectionObserver` (`rootMargin: '96px 0px'`) marks pools visibility; offscreen pools take no wave steps, no decay and no redraw, snap fill/state to target, and are not drawn outside viewport bounds. The frame loop stops completely when nothing is moving; CSS mode uses a 50ms Button clock only while busy. This is **not** lazy DOM mounting (see §9.4).
- **Render order:** `.wf-canvas` z `--wf-z-canvas` below `.wf-pool` z `--wf-z-pool`; portals sit at `pool z + 2`; toast drops at `pool z − 1`; generated pools/announcer/canvas carry `data-water-ui` to stay out of snapshots. Launch is a separate overlay with its own fixed canvas.
- **Fill signal:** library writes `--wf-fill` (0..1) on fill-capable pools for CSS fallback and sets the matching pool object's `fill` for WebGL. Additional signals: `current`, `flowPhase`, `focus` (0..1 lens/caret/row position), `indeterminate`, `zone` (meter), `alpha` (toast), `energy`, `hover` (every hoverable kind, §9.6; `progress`, `meter`, `toast`, `badge`, `skeleton`, `spinner`, `avatar`, `progressring` and `stat` are display-only and stay without hover). A new pool kind MUST declare how these map to its shader branch and fallback.

### 5.2 Rest / wake / ripple / fill / spill

- **Rest:** a static optical profile — shallow dome + meniscus, no simulation running, fill fixed at state target, loop idle. Rest is still recognizably water (dome/meniscus/caustics/rim), not a flat gradient.
- **Wake:** pointer press stamps a splash at the pointer (normalized pool coords); drag/hover over slider/card/channel calls `wakeSegment`; focus and state transitions add localized splashes/wake; pointer hover on **every hoverable pool and portal** raises the same soft lens/ring under the pointer that eases out on leave (mouse only; touch/keyboard never trigger the hover lens). Wide non-button pools scale the landing/wake stamps by `wfHoverWakeWeight(kind, w, h)` so the wave keeps energy; the lens geometry uses `min(w, h)` clamped to 28–56 px (Button keeps its height unit). Wake/current decays exponentially (`exp(-dt·rate)`), stops below `0.012`/`0.002` thresholds.
- **Ripple:** local state changes (typing, toggling, selecting, sorting, open/close) stamp a ring splash at the relevant position (caret, active row, control location); row/lens kinds also move `uFocus` smoothly.
- **Fill:** level changes approach target smoothly in WebGL (`wfApproach`, kind-specific rates 6.5–15) and snap in CSS fallback; exact fill values and states are in §5.3. CSS fallback reads `--wf-fill`: default `.wf-css-fill` rises bottom-up (`height: calc(var(--wf-fill) * 100%)`); Progress fills left→right (`width`) as a semi-transparent deep→base→mid theme gradient with a bright leading crest that fades at full and a tiny-fill opacity ramp, tabs/radios keep full height with lens opacity; invalid/meter zones change fallback gradient colour.
- **Spill:** **Button only.** Loading fills 0→1 over `loadingMs` (default 1850ms) while label counts up and `aria-busy="true"`; success enters spill: pool drains over `successMs` (default 2300ms) while the spill shader draws droplets/streams for the first 1.55s, label shows success, `aria-busy="false"` and `aria-disabled="true"` until idle. No other kind may set `spillTime` or run the spill shader. Toast's falling drops are a separate DOM overlay, not the spill shader.
- **Pause/hidden:** page hidden or offscreen stops simulation/rendering; reduced motion switches to CSS still water and never runs WebGL simulation. Background tab must not keep accumulating wave steps.

### 5.3 Fill levels and state by kind

| Kind | Fill / water level | State, API, events |
|---|---|---|
| `button` | idle 0; loading = progress 0→1; success `max(0, 1 − (elapsed / successMs) * 1.05)` with spill first 1.55s; hover lens | states `idle/loading/success`; `setState`/`getState` same string; `waterflow:state {state, progress}`; Enter/Space native; busy ignores clicks; `aria-busy`, `aria-disabled` while busy |
| `slider` | no fill (`uFill = 0`); `--p` places thumb; `uCurrent`/`uFlowPhase` drive advection ribbons, bow wave, wake | no `setState`/`getState` (throws); `waterflow:input {value, percent}`; native range keyboard; `aria-valuetext` where authored |
| `switch` | off `.20`, on `.94`; sluice ribbons; splash on change | state `on/off` + `checked`; set/get boolean; `waterflow:state {state, checked}`; Space toggles |
| `tabs` | fill 0; lens follows selected tab (`uFocus` = tab center fraction); `--wf-tab-x/w` | selection index; setState index/id/element; get selected index; `waterflow:state {state:'selected', index, tabId, panelId}`; roving tabindex, Arrow/Home/End |
| `progress` | known value = percent filled left→right with a semi-transparent deep→base→mid theme body and a bright leading lip that fades out at full (`frontVis`); indeterminate = fill 1 + `uIndeterminate`, sweeping crest; CSS mirrors the gradient, fades tiny fills in over the first ~2% and hides the crest at `full` | state `filling/full/indeterminate`; setState number or `null`; get number or `null`; `waterflow:progress {value, min, max, percent, indeterminate}`; native `<progress>` or `role=progressbar` |
| `toast` | hidden 0 → shown 1 + alpha/presence; separate drop overlay (5 default, 500ms ÷ speed) opens into pool; pointer-transparent while arriving | state `hidden/shown`; setState `'shown'|'hidden'`; get same; `waterflow:state {state, message}`; polite live region; click dismisses when shown |
| `field` | `0.24 + 0.72 × clamp(widest line width / content width, 0, 1)`; fallback `length / 24`; caret lens at caret x; line-aware measurement for `<textarea data-water>` | state `empty/filled/invalid`; set/get string value; `waterflow:input {value, length, percent}`; invalid via native/`aria-invalid`; no custom key handling |
| `radios` | constant `.62`; lens moves under checked radio (`--wf-radio-x/w/o`) | selection value/index/id/element via setState; get selected value or `null`; `waterflow:state {state:'selected', index, value, optionId, name}`; native radio group arrows |
| `disclosure` | closed `.30`, open `.96`; poured column + rings | state `closed/open`; set/get boolean (setState also accepts `'open'|'closed'`); `waterflow:state {state, expanded}`; native button Enter/Space, `aria-expanded`/`aria-controls` toggled |
| `meter` | percent of min..max; zone tint: optimum hi/highlight, suboptimum amber, poor coral (`uZone` 0/1/2) | state `optimum/suboptimum/poor`; set/get number clamped; `waterflow:progress {value, min, max, percent, indeterminate:false, zone, low, high, optimum}`; native `<meter>` semantics |
| `checkbox` | off `.20`, mixed `.50`, on `.94`; tick/mixed bar | state `off/mixed/on`; set/get boolean or `'mixed'` (aliases `'on'/'off'/'indeterminate'` accepted on set); `waterflow:state {state, checked, indeterminate}`; Space toggles; native checkbox |
| `select` | base `.28 + .62 × index/(n−1)` for n>1 (no selection `.28`; single option `.55`); chevron lens | state `selected`; setState index/value/label/id/element; get option value or `null`; `waterflow:state {state:'selected', index, value, optionId, label}`; real select stays focused; Arrow/Home/End/Enter/Space/Escape/Tab/type-ahead drive portalled `role=listbox` |
| `toggle` | base `.26 + .68 × pressedCount/totalCount`; lens moves to last pressed button | state `on/off`; setState array of values/indices/ids, boolean all/none, or one value/index/id; get pressed values array; `waterflow:state {state, index, active, value, pressed, count}`; native button activation |
| `selectmenu` (portal) | base `.26 + .68 × activeIndex/(n−1)` for n>1 (no active `.26`, single `.55`); `uFocus` = active row y-fraction; `--wf-menu-focus` | not a separate control; driven by Select, Menu, Combobox, Tooltip, Date picker, Time picker and Colour picker materials; `role=listbox`/`menu`/`tooltip`/`dialog`; excluded from `debug().pools`; theme tokens copied |
| `textarea` | `0.20 + 0.72 × clamp(wrappedLines / visibleRows, 0, 1)`; caret lens at caret x and line y (`uFocusY`), ripple at caret; invalid coral fill | states `empty/filled/invalid`; set/get string value; `waterflow:input {value, length, percent, lines}`; `aria-invalid`/`data-water-invalid` watched; logical `lines` in debug |
| `menu` | trigger closed `.34`, open `.88`; panel row lens uses selectmenu fill `.26 + .68 × active/(n−1)`, single `.55`, none `.26` | states `closed/open`; set/get boolean (`'open'/'closed'` accepted); `waterflow:state {state, open}`; source list hidden while mounted and restored on destroy |
| `dialog` | trigger closed `.42`, open `.90`; panel is CSS water tokens (`dialog[data-water-dialog]`) with ink `::backdrop`, no WebGL above the top layer | states `closed/open`; set/get boolean; `waterflow:state {state, open, source}`; native `showModal()`/`close()`, Escape, backdrop, `[data-dialog-close]` |
| `tooltip` | trigger constant `.48`; bubble constant `.62` with presence/alpha show-hide and show ring | states `hidden/shown`; set/get `'shown'|'hidden'` (setState also boolean); `waterflow:state {state, open, source}`; bubble portal `role=tooltip`, trigger `aria-describedby` wired while shown |
| `badge` | low `.32`, mid `.56`, high `.84`; missing/invalid level falls back to `mid` | level state; `setState('low'|'mid'|'high')` validates, `getState` returns level; `waterflow:state {state, level, percent}` on non-initial change; `data-water-level` mutation watched |
| `card` | constant `.44`; rounded-rect pool, pointerdown ripple, display-only | state `ready`; `setState`/`getState` throw `card has no state`; no events |
| `table` | constant `.34`; row lens follows hover/focus (`uFocusY`); sort click/focus ripple | state `ready/sorted`; `setState`/`getState` throw `table has no state`; `waterflow:sort {column, index, direction, rows}`; `aria-sort` + stable actual row reorder; `aria-sort`/row order restored on destroy |
| `combobox` | `0.24 + 0.72 × clamp(widest line width / content width, 0, 1)`; length/24 fallback; caret lens; listbox portal uses selectmenu row fill | states `empty/filled/invalid`; set/get string value; `waterflow:input {value, length, percent}`; `waterflow:state {state:'selected', index, value, label}` on commit; `aria-activedescendant` + native input/change on commit |
| `number` | `0.16 + 0.76 × clamp((value − min) / (max − min), 0, 1)`; empty/floor `.16`, top `.92` | states `empty/filled/invalid`; `setState` finite number (or `null`/`""` clears), `getState` number or `null`; `waterflow:input {value, number, min, max, step, percent}`; `waterflow:state {state, value, percent}`; step buttons ±step anchored at `min`, hold repeat 420ms then 110ms, disabled at bounds |
| `code` | `0.22 + 0.70 × filled / total`; empty `.22`, complete `.92`; lens follows active cell | states `empty/filled/complete/invalid`; `setState` string, `getState` concatenated string; `waterflow:input {value, length, filled, total, percent, activeIndex}`; `waterflow:state`; `waterflow:complete {value, length}` once per fill-to-complete; auto-advance, Backspace/Delete, arrows/Home/End, multi-char paste distributed |
| `search` | `0.24 + 0.72 × clamp(widest line width / content width, 0, 1)`; length/24 fallback; caret lens | states `empty/filled/invalid`; `setState` string (no native events), `getState` string; `waterflow:input {value, length, percent, results}`; `waterflow:state {state:'searched'|'cleared', value, results, length}`; `[data-water-result]` items filtered by substring, clear button + Escape clear, result count in `role=status` meta |
| `date` | empty `.24`, filled `.86`; calendar portal uses selectmenu material (fill follows selectmenu, `uFocus` = active day row) | states `empty/filled/invalid`; `setState` ISO date or `""`, `getState` ISO string; `waterflow:input {value, length, percent}`; `waterflow:state {state:'selected'|'cleared', value, percent}`; portalled `role=dialog` grid (`role=grid`/`row`/`gridcell`), `min`/`max` clamp; native input keeps focus + `aria-activedescendant`; arrows/PageUp/PageDown/Home/End/Enter/Escape |
| `time` | empty `.24`, filled `.86`; time portal uses selectmenu material with hour/minute(/second) listbox columns | states `empty/filled/invalid`; `setState` `HH:MM`/`HH:MM:SS` or `""`, `getState` string; `waterflow:input {value, length, percent, hour, minute, second}`; `waterflow:state`; `step` sets minute/second spacing and a sub-minute step or seconds value adds the seconds column; arrows adjust active column, Left/Right switch, PageUp/PageDown ±5, Enter/Done/last-column click commit |
| `color` | constant `.56`; swatch portal uses selectmenu material (constant `uFill`) on a 12-swatch grid | states `filled/invalid` (invalid mirrors an unparseable hex field); `setState` hex (3 or 6 digit, optional `#`), `getState` lowercase hex; `waterflow:input {value, hex, name, percent}`; `waterflow:state {state, value, hex, name, percent}`; native input/change on commit, live apply from `.wf-color__hex`, swatch grid arrows ±1/±4, Home/End, Enter/Escape |
| `filedrop` | `0.18 + 0.74 × clamp(max(count / maxFiles, totalSize / maxSize), 0, 1)`; empty `.18`, at limit `.92`; drag ripple at pointer | states `empty/filled/over/invalid`; `getState` file-name array, `setState` throws (files owned by native input); `waterflow:input {files, count, size, percent, over}`; `waterflow:state {state, count, size, percent, over}`; native input stretched over the pool; dragenter/dragover/drop + `data-water-dragover`; `DataTransfer` writes back and fires native `change` on drop |
| `range` | `--wf-fill` = span `(hi − lo) / (max − min)`; shader `uRange = [loFraction, hiFraction]` confines the water band between thumbs; `--wf-range-a/b` position the CSS band | state `ready`; `setState` `[lo, hi]` or `{min, max}` (snaps, swaps, gap-clamps), `getState` `[lo, hi]`; `waterflow:input {value, values, min, max, percent, span, which, source}`; `waterflow:state {state:'ready', values, min, max, percent, span, which}`; pointer chooses nearest thumb, native range keys work, `data-water-min-gap` enforced; `data-water-active`/`data-water-dragging` on pool |
| `rating` | `0.16 + 0.78 × value / max`; empty `.16`, top `.94`; `data-water-rating="N"` on pool | states `empty/selected/invalid`; `setState` radio value (fallback 1-based position), string value/id or element; `null`/`0`/`""` clears, `getState` value or `null`; `waterflow:input {value, index, max, percent}`; `waterflow:state {state:'selected'|'cleared', value, index, max, percent}`; native radio arrows + Home/End; re-clicking the selected label clears; `data-water-on` on filled labels; decorative `.wf-rating__drop` inserted when missing |
| `tag` | `0.18 + 0.74 × min(count / 5, 1)`; empty `.18`, five or more `.92` | states `empty/filled/invalid`; `setState` delimiter-separated string or string array (`null`/`""` clears), `getState` tag-array copy; `waterflow:input {tags, count, percent}`; `waterflow:state {state:'added'|'removed'|'updated'|'cleared', tags, count, percent, tag, source}`; `.wf-tags__chip` + real remove buttons + hidden `input.wf-tags__value` per tag named by `data-water-name` (default `tags`); Enter/`,`/`;` commit, Backspace on empty entry removes last; chips rebuilt from `data-water-initial` up to `data-water-max-tags` (default 6); polite `role=status` count |
| `password` | empty `.16`, weak `.36`, fair `.64`, strong `.92`; `data-water-strength` on pool | states `empty/weak/fair/strong/invalid`; hard password rule §7.1: never dots — one `.wf-password__drop` per character in an `aria-hidden` pointer-transparent overlay, native input text transparent; score = length ≥ 8 + length ≥ 12 + mixed case + digit + symbol (≤ 1 weak, 2 fair, ≥ 3 strong); `setState` string → native `.value` + mask refresh, `getState` native value; `waterflow:input {length, strength, score, percent}`; `waterflow:state {state, strength, score, percent, source}` — **never the value**; segmented `.wf-password__meter` + word-only `role=status` referenced by `aria-describedby` |
| `calendar` | empty `.30`, selected `.78`; shader `uFocusY` = active week row | states `empty/selected`; `setState` ISO date validated against `data-water-min`/`max` (moves view) or `""` clears, `getState` ISO string or `""`; `waterflow:input {value, percent}`; `waterflow:state {state:'selected'|'cleared', value, month, year, percent, source}`; generated `.wf-calendar__panel` replaces authored children: prev/next buttons, polite live month title, Monday-first header, `role=grid` of six rows × seven real day buttons with `data-iso`, `aria-selected`, `aria-current="date"`, `data-outside`, disabled outside bounds, roving tabindex; arrows/Home/End/PageUp/PageDown (`Shift` year)/Enter/Space |
| `breadcrumb` | constant `.44`; `.wf-breadcrumb__lens` behind the current item via `--wf-crumb-x/w` | state `ready`; no events; `setState`/`getState` throw `breadcrumb has no state — follow its links`; links never intercepted; current item = `[aria-current="page"]` else last `<li>` |
| `pagination` | `0.18 + 0.74 × (current − 1) / (total − 1)`; single page `.18`; lens pill via `--wf-page-x/w` | state `ready`; `setState` integer/digit string `1..total` (selects without navigating), `getState` page number; `waterflow:state {state:'selected', page, current, total, percent, source}`; above seven pages window is first/last/current ±1, other items `hidden` + generated `li.wf-pagination__gap`; hrefs from `data-water-href` (default `?page={page}`), `aria-current="page"`, prev/next `aria-disabled` at bounds; enabled click selects then navigates, disabled arrow cancels; ArrowLeft/Right/Home/End select and focus |
| `stepper` | `0.20 + 0.70 × index / (N − 1)`; single step `.20`; lens via `--wf-step-x/y/w/h` | state `ready`; `setState` 1-based number/digit string/value/id/panel id/label/element, `getState` 1-based current; `waterflow:state {state:'selected', index, current, step, label, completed, total, percent, source}`; steps `completed/current/upcoming`, `aria-current="step"`, future steps disabled, panels found by id and toggled `hidden`; ArrowLeft/Home move back only; click moves when enabled |
| `tree` | constant `.42`; `.wf-tree__lens` row band via `--wf-tree-x/y/w/h/op` | state `ready`; `setState` element/index/value/id/label (expands collapsed ancestors), `null`/`""` clears, `getState` selected value or `null`; `waterflow:state {state:'selected'|'cleared'|'expanded'|'collapsed', value, id, label, expanded, visible, total, percent, source}`; `waterflow:input {value, id, label, source}`; `aria-expanded`, `aria-selected`, roving tabindex; toggles `aria-label` Collapse/Expand + `tabindex="-1"` (generated when missing); ArrowDown/Up/Home/End/Right/Left/Enter/Space; row click selects, toggle only expands/collapses |
| `bottomtabs` | `--wf-fill` stays `0`; `.wf-bottomtabs__lens` under the active tab via `--wf-bt-x/w` | state `selected`; `setState` zero-based index/digit string, tab element, tab id, element id, label or href; `getState` zero-based index; `waterflow:state {state:'selected', index, tabId, href, panelId, total, percent:0, source}`; `aria-orientation="horizontal"`, `aria-selected`, roving tabindex; real links navigate (disabled cancels); ArrowLeft/Right cycle, Home/End jump; fixed pill with safe-area bottom + `--demo-toast-lift` |
| `commandpalette` | trigger closed `.40`, open `.88`; the native modal `<dialog class="wf-palette">` is a CSS-water top-layer panel (no WebGL above the top layer); rows hide via the list item `hidden` attribute; active option carries `data-active` | states `closed/open` plus `selected` event; `setState`/`getState` boolean (`'open'/'closed'` accepted); `waterflow:state {state:'open'|'closed'|'selected', open, source, results, total}` (+ `id/href/label/query` on select); `waterflow:input {query, results, total, active, activeId, source?}`; `aria-haspopup="dialog"`, `aria-expanded`, input `role="combobox"` + `aria-activedescendant`; native `showModal()`/Escape/backdrop/`[data-dialog-close]`, Ctrl/Cmd+K, ArrowUp/Down/Home/End/Enter |
| `toc` | `0.24 + 0.60 × index/(n−1)` (single section `.54`); `.wf-toc__lens` geometry via `--wf-toc-x/y/w/h` | state `active`; `setState` zero-based index/digit string, link element, target element/descendant, id, `#id`, href or label (case-insensitive), `getState` active index; `waterflow:state {state:'active', index, id, label, href, total, percent, source}`; observer tracks targets inside `rootMargin: -18% 0px -62% 0px`; ArrowDown/Up wrap, Home/End jump, focus follows; links navigate natively |
| `notifications` | bell closed `.30`, open `.84`; generated `.wf-notif__badge` shows unread count; body portal `.wf-notif-panel` uses selectmenu material at `.66` | states `closed/open` + `read`/`dismissed` events; `setState`/`getState` boolean (`'open'/'closed'` accepted); `waterflow:state {state:'open'|'closed'|'read'|'dismissed', open, unread, total, id?, source}`; source list hidden while mounted and restored on destroy; real mark-read/dismiss buttons with `role="status"` feedback; Escape/outside/scroll close |
| `drawer` | trigger closed `.42`, open `.90`; native modal `dialog.wf-drawer[data-water-dialog]` is CSS water tokens with theme-ink `::backdrop`; side from `data-water-side` (`right` default, `left`, `bottom`) | states `closed/open`; `setState`/`getState` boolean; `waterflow:state {state:'open'|'closed', open, side, source}`; native `showModal()`/`close()`, Escape, backdrop, `[data-drawer-close]`/`[data-dialog-close]`; focus returns to trigger |
| `popover` | trigger closed `.38`, open `.86`; authored panel moves into portal `.wf-pool--selectmenu.wf-popover` with pool fill `.66`; align from `data-water-align` (`start` default, `end`) | states `closed/open`; `setState`/`getState` boolean; `waterflow:state {state:'open'|'closed', open, source}`; panel moves back to its original parent/next sibling on close; focus moves to first focusable child, Escape/outside/scroll close and return focus |
| `alert` | level fills `info .46`, `success .54`, `warning .60`, `error .68` (zones 0–3); dismissed drops to `0` and hides the pool wrapper | state `info/success/warning/error/dismissed`; `setState` level or `'dismissed'` (case-insensitive), `getState` level (last level while dismissed); `waterflow:state {state, level, dismissed, percent, source}`; MutationObserver watches `data-water-level`/`hidden`; dismiss button sets native `hidden` |
| `skeleton` | constant `.40`; generated `.wf-skeleton__blocks` bars (`--wf-sk-w` percent, `--wf-sk-i`) shown while loading and hidden with native `hidden` when ready; CSS fallback shimmer | states `loading/ready`; `setState` `'loading'|'ready'` (case-insensitive), `getState` string; `waterflow:state {state, busy, lines, percent, source}`; `aria-busy` flips with state; non-interactive display role |
| `spinner` | constant `.56` on a `56 × 56` circular pool; WebGL draws the rotating arc and hides `.wf-spinner__ring`; CSS fallback rotates the ring | state `spinning`; `setState`/`getState` both throw (`spinner has no state — it spins until removed`); no state events; `role="progressbar"` keeps the authored label; stays active in the frame loop |
| `empty` | constant `.24`; 64% ink scrim on a 24 px radius; shader draws faint basin rings and the pool focus follows the action on pointerover/focusin; hoverable | state `ready`; `setState`/`getState` throw (`empty state has no state — use its action`); no events; the action is a real link or button |
| `avatar` | online `.70` (zone 2), away `.48` (zone 1), offline `.28` (zone 0); 60% ink scrim on a 50% radius; shader draws a presence ring; display-only | states `online/away/offline`; `setState` level (`online`/`away`/`offline`, else throws), `getState` level (default `offline`); `waterflow:state {state, level, percent, zone, source}` on non-initial change; level mirrored to `data-water-state` |
| `progressring` | percent of the ring on a `112 × 112` circular pool (50% radius, 62% ink scrim); known value = arc fill, indeterminate = fill 1 + `uIndeterminate` spinning arc; CSS conic ring spins with `wf-ring-spin` (`0.95s linear`) | states `filling/full/indeterminate`; `setState` finite number or `null` (indeterminate), `getState` number or `null`; `waterflow:progress {value, min, max, percent, indeterminate}`; generated `.wf-progressring__value` is aria-hidden; display-only |
| `datagrid` | constant `.38`; 64% ink scrim on a 24 px radius; shader draws a row band + column grid lines at the active cell; hoverable | states `ready/sorted/selected`; `setState` array of row indices/elements or `'none'`/`null`, `getState` selected indices in display order; `waterflow:selection {selected, count, all, some, source}`, `waterflow:edit {row, rowIndex, column, columnLabel, colIndex, value, value_previous, source}`, `waterflow:sort {column, index, direction, rows}`; roving cell focus, Space toggles the active row checkbox, editable cells commit on blur/Enter and Esc restores |
| `accordion` | closed `.30`, open `.96`; 66% ink scrim on a 24 px radius; shader crest on open with a reverse surge on close; hoverable | states `closed/open`; `setState` boolean or `'open'/'closed'`, `getState` boolean; `waterflow:state {state, expanded, triggerId, panelId, percent, source}`; ArrowUp/Down cycle group headers, Home/End jump, panels toggled with native `hidden` |
| `list` | constant `.44`; 62% ink scrim on a 24 px radius; `.wf-list__lens` row band via `--wf-lens-x/y/w/h`; shader draws a bright band at the lens height; hoverable | states `selected/cleared`; `setState` index/value/label/href/element or `null`/`'none'`, `getState` selected index or `-1`; `waterflow:state {state, index, value, href, label, selected, previous, percent, source}`; links get `aria-current="true"`, buttons `aria-pressed="true"`; ArrowUp/Down/Home/End move focus |
| `timeline` | `WF_TIMELINE_FILL.base .26 + .62 × revealed / total` (up to `.88`); 64% ink scrim on a 24 px radius; `.wf-timeline__lens` row band; shader draws a vertical channel with node highlights; hoverable | states `ready/revealed`; `setState` revealed count or `'all'`/`'none'`, `getState` revealed count; `waterflow:state {state:'revealed', index, revealedCount, total, percent, source}` (observer batches `index: -1`, `source: 'observer'`); IntersectionObserver reveals rows with `data-water-revealed` and `--wf-event-fill` |
| `stat` | positive `.60` (zone 1), negative `.58` (zone 2), neutral `.54` (zone 0); 66% ink scrim on a 24 px radius; level-tinted crest; display-only | states `positive/negative/neutral`; `setState` level (else throws), `getState` level (default `neutral`); `waterflow:state {state, level, percent, zone, source}` on non-initial change; level derived from a leading `+`/`▲`/`↑` or `-`/`▼`/`↓` when `data-water-level` is absent |
| `sparkline` | constant `.46`; 64% ink scrim on a 24 px radius; SVG line drawn once (`stroke-dashoffset` 1→0, `0.9s`), static under reduced motion; display-only | state `ready`; `setState`/`getState` throw `sparkline has no state — it is display-only`; no events; points counted from the authored `polyline`/`path` into `debug()` |
| `codeblock` | constant `.46`; 66% ink scrim on a 24 px radius; hoverable | state `ready`; `setState`/`getState` throw `codeblock has no state — use its copy button`; generated Copy button copies the exact code text, toggles `data-water-copied` for 1.6 s and emits `waterflow:copy {text, lines, percent, source}`; optional `data-water-numbers` wraps lines in `.wf-codeblock__line` |
| `carousel` | `0.26 + 0.62 × index/(n−1)` (first `.26`, last `.88`); 62% ink scrim on a 24 px radius; hoverable; water focus x tracks the active slide | states `ready/selected`; `setState` zero-based index/digit string, label, slide element or id, `getState` zero-based index; `waterflow:state {state:'selected', index, total, label, percent, source}`; prev/next/dot buttons, host ArrowLeft/Right/Home/End, loop by default (`data-water-loop="false"` stops wrapping), polite `.wf-carousel__status` |
| `imagezoom` | closed `.42`, open `.88`; 62% ink scrim on a 24 px radius; hoverable; the native modal `dialog.wf-imagezoom__dialog` is a CSS-water top-layer panel | states `closed/open`; `setState`/`getState` boolean (`'open'/'closed'` accepted); `waterflow:state {state, open, percent, source}`; trigger `aria-haspopup="dialog"`/`aria-expanded`; toolbar Close, −, Reset, + and live scale label (100→300% in 25% steps), double-click toggles 100↔200%, wheel nudges zoom, Escape/backdrop/close return focus to the trigger |
| `divider` | constant `.56`; 62% ink scrim on a 999px pill; display-only | state `ready`; `setState`/`getState` throw `divider has no state — it is display-only`; no events; label read from the authored text/aria-label into `debug()` |
| `scrollarea` | constant `.34`; 64% ink scrim on a 24 px radius; hoverable; sheen bars show while more content sits above/below | state `ready`; `setState`/`getState` throw `scrollarea has no state — scroll it natively`; no events; `data-water-at-top`/`data-water-at-bottom` mirrored on the host and pool; sheens toggle on scroll (rAF-throttled) |
| `split` | constant `.30`; 62% ink scrim on a 24 px radius; hoverable; focus x follows `--wf-split-ratio` | states `ready/resized`; `setState` number `0..100` (percentage clamped to `minRatio = min(0.45, minPx / width)`), `getState` rounded percentage; `waterflow:state {state:'resized', ratio, value, size, min, percent, source}` (ratio/value `0..1`, size `0..100`); handle `role="separator"`, ArrowLeft/Right ±2% (`Shift` ±10%), Home/End clamp, double-click resets to 50%, pointer drag |
| `backtotop` | hidden `0`; once `scrollY >= threshold`, `0.12 + 0.88 × clamp(scrollY / (scrollHeight − innerHeight), 0, 1)`; 62% ink scrim on a 50% radius; fixed 56×56 circle | states `hidden/shown`; `setState`/`getState` throw `back to top has no state — it follows scroll`; `waterflow:state {state, visible, progress, percent, source}`; threshold from `data-water-threshold` (default 240 px; `0` means always shown, so `shown` at the very top with `0.12`); `data-water-target` scrolls a chosen scroll container instead of the window; click scrolls to top (`behavior: 'smooth'` unless reduced motion) |

### 5.4 Per-kind shader accents (kinds 0–62)

`POOL_FRAG` already carries per-kind accents that new components should match in subtlety rather than amplify:

- Base: capsule/pill shape with rounded-rectangle branch for portal (radius 24); resting dome + meniscus + caustic network.
- Button (0): pointer hover lens + bright ring/glint (the only hover lens in the base shader).
- Slider (1): current ribbons and bow wake; no fill.
- Switch (2): sluice ribbons; strong splash on toggle.
- Tabs (3) / Radios (8) / Toggle (12): focus/selection lens + soft streak at `uFocus`; text-quiet treatment.
- Progress (4): left→right fill with a semi-transparent deep→base→mid theme body (deep at the resting end, base along the run, mid at the leading front) that keeps refraction and caustics alive, a bright wavy leading crest/lip that fades out at full, a deep-token trough rim plus top glint for legibility on near-white surfaces, and an unchanged indeterminate sweeping crest.
- Toast (5): concentric arrival rings; stronger deep mix.
- Field (6): caret lens at `uFocus`; line-gain reduced so text stays readable.
- Disclosure (7): poured column + rings.
- Meter (9): zone-tinted crest (optimum hi, suboptimum amber, poor coral).
- Select (11): chevron lens, text-quiet.
- Selectmenu (13): horizontal row band (Y lens), rounded-corner shape, text-quiet and deep mix.
- Batch 1 (14–21): textarea caret x/y lens; menu horizontal swell; dialog opening ring; tooltip soft bead; badge level glint; card diagonal wash/sheen; table row band at `uFocusY`; combobox caret lens + quiet sheen; rounded-rect shape for textarea/card/table.
- Batch 2 (22–29): number step-burst rings; code cell lens at active cell centre; search caret lens; date calendar-portal row band; time column-portal row band; colour swatch-portal focus ring; file-drop drag splash/ripple on pointer; dual-thumb range band confined between thumbs (`uRange`), rounded-rect shape for time/colour portals (28 shares the round-box branch for its 24px radius).
- Batch 3 (30–38): rating bead lens under the chosen drop + ripple rings; tag chip swell row + caret lens; password caret lens + concentric drop rings; calendar active-week lens band; breadcrumb trailing lens + current-item sheen; pagination pager lens + quiet stepping swell; stepper trail running along the step track; tree row band at `uFocusY`; bottom tab bar lens under the active tab + top glint; rounded-rect shape for tag/calendar/breadcrumb/tree; pill shape for rating/password/pagination/stepper/bottom tab bar.
- Batch 4 (39–46): command palette trigger with opening/closing pulse rings; table-of-contents lens focus tracking the active link (x/y); notifications bell with read/dismiss pulse; drawer trigger pulse; popover trigger pulse; alert level-tinted crest zones (`info` 0, `success` 1, `warning` 2, `error` 3) with dismiss pulse; skeleton slow diagonal wash over the 40% fill while loading; spinner rotating accent arc drawn over the 56% circular pool; rounded-rect shape for toc/alert/skeleton; circular pole for spinner; text-quiet treatment for toc/alert/skeleton/spinner and the portal panels.
- Batch 6 (55–62): sparkline sparkline line glint with soft end-dot (SVG line is authored CSS/HTML; the pool draws a quiet trend wash); code block monospaced row sheen + copy pulse; carousel slide-switch crest travelling with the active index; image with zoom opening ring in the viewer; divider horizontal seam glint; scroll area top/bottom edge sheen; split panels seam line at `--wf-split-ratio` with drag wake; back to top rising arcs; rounded-rect shape for codeblock/carousel/imagezoom/scrollarea/split; pill shape for divider; circular shape for backtotop; text-quiet treatment for sparkline/codeblock/carousel/imagezoom/divider/scrollarea/split/backtotop.
- Batch 5 (47–54): empty state basin rings; avatar presence ring; progress ring rotating arc over the pool; data grid row band + column grid lines at the active cell; accordion open/close crest surge; list bright row band at the lens height; timeline vertical channel with node highlights; stat level-tinted crest zones (neutral 0, positive 1, negative 2); circular shape for avatar/progressring; rounded-rect shape for empty/datagrid/accordion/list/timeline/stat; text-quiet treatment for empty/datagrid/accordion/list/timeline/stat.

### 5.5 CSS fallback and recovery

- Fallback `.wf-css-surface` is present in the DOM from markup time, visible before boot, in CSS mode, reduced motion, bootstrap/capture failure and after WebGL context loss. It MUST never be a blank box and MUST keep controls usable. Progress adds a theme-token trough rim/top glint on its surface so resting water reads on near-white pages without an opaque track.
- `.wf-css-fill` reflects `--wf-fill`/state with `height` (bottom-up), `width` (Progress left→right with a translucent deep→base→mid gradient, tiny-fill opacity ramp over the first ~2% and a token crest hidden at `[data-water-state="full"]`), full-height lens for tabs/radios, and per-state invalid/meter gradients. `[data-water-mode="webgl"] .wf-css-surface { display: none; }`.
- Mode changes dispatch `waterflow:mode` on the root and set `data-water-mode` on each pool; `data-water-mode="css"` returns fallback visibility. Recovery after context loss/capture failure MUST re-arm without console errors and without duplicating controls.
- Capture skips form values for `input[type=password|file|hidden]` (`PRIVATE_INPUT_TYPES` in `src/capture.js`) and neutralizes `[data-water-ui]` layers; keep that behavior (also required for the password rule).

---

## 6. Eight-theme contract

- **Presets:** exactly the eight in §3.2, in that order. `water` is the default.
- **Surfaces covered:** root background/accents, all pool shaders, CSS fallback gradients/shadows/highlights, focus rings, scrims, slider/switch thumbs, checkbox marks, toast drops, Select option list portal and Launch overlay tokens. New components MUST consume `--wf-w-*` (directly, via `color-mix`, or via resolved theme vectors); no hard-coded new component palette.
- **API:** `init({ theme })`, `setTheme(theme)` / `getTheme()`, root `data-water-theme`, per-control `data-water-theme`, and the docs theme dock. `setTheme` accepts preset name, `#rgb`/`#rrggbb`, or token object; missing object tokens derive from `base`; invalid names throw a descriptive error and leave state unchanged. Theme changes emit `waterflow:theme {theme, palette, scope, instance, control?}` and re-render/recapture as needed.
- **Theme dock:** eight real `<button type="button" aria-pressed>` controls in `docs/templates/shell.mjs`; on live pages it calls `setTheme`; on guide pages it sets `body[data-water-theme]` so shell accent tokens follow. Labels: Water, Orange, Grape, Apple, Berry, Matcha, Rose, Midnight. Dock buttons stay ≥44×44px. Below 1000 px the dock is a fixed bottom bar; from 1000 px it becomes a right-edge vertical rail (62 px wide, chips 48 × ≥44 px, centred vertically) pinned inside a reserved 76 px right gutter (`--dock-reserve: 76px`; `body { padding-right: var(--dock-reserve) }`) so it never covers page content, on the demo, every docs page and 404 alike.
- **Contrast gate:** every text-bearing surface MUST pass §3.5 in all eight themes × both renderers, including portal panels (copied tokens) and Launch CSS/WebGL. Do not accept a theme that passes only in the default teal.

---

## 7. Markup and accessibility contract

- **Native-first checklist:** a real focusable semantic element remains in the page; the wrapper is decorative chrome; every generated visual layer is `aria-hidden`; native labels (`<label for>`, `aria-labelledby`) and descriptions (`aria-describedby`) point at real elements; visible focus ring on every interactive target; accessible name exposed through native text/`aria-label`; no positive `tabindex`; no click handlers on non-interactive wrappers.
- **Targets:** ≥44px effective hit area; pointer events temporarily disabled during arrival animations (Toast); no hover-only essential information.
- **Keyboard patterns:**

| Kind | Keys / behavior |
|---|---|
| Button | Native `Tab`, `Enter`/`Space`; busy state ignores repeat activation |
| Slider | Native range keys (Arrow, PageUp/PageDown, Home/End); pointer drag/tap/swipe keeps native value |
| Switch | Native checkbox `Space`; `role="switch"` reflects checked |
| Tabs | Roving tabindex; ArrowLeft/Right/Up/Down, Home/End select and focus; hidden panels toggled; Tab leaves tablist |
| Progress / Meter | No custom key handling; native/ARIA value exposed; not focusable unless authored |
| Toast | Polite live region; not in tab order; click/pointer dismisses when shown; Escape optional not required |
| Field | Native typing/selection/caret/clipboard; Tab order; validation native + `aria-invalid` |
| Radios | Native radio group arrows; hidden 1px input remains focusable/announced, label is click surface; focus ring on label via `:has(:focus-visible)` with fallback |
| Disclosure | Native button `Enter`/`Space`; `aria-expanded`/`aria-controls`; panel visibility changes |
| Checkbox | Native checkbox `Space`; mixed state via `.indeterminate` + `aria-checked` where ARIA applied |
| Select | Focus stays on real `<select>`; Arrow/Home/End/Enter/Space/Escape/Tab/type-ahead drive listbox; `aria-activedescendant`; Escape closes and keeps focus; outside click/blur closes |
| Toggle group | Native buttons `Enter`/`Space`; `aria-pressed` on each; each button is a tab stop; group has accessible name |
| Rating | Native radio group arrows; `Home`/`End` pick first/last drop; `Enter`/`Space` on a focused radio selects; clicking the selected label clears |
| Tag input | Type + `Enter`, `,`, `;` commit; `Backspace` in an empty entry removes the last tag; chip remove buttons are real tab stops; `Tab` moves entry → remove buttons → next control |
| Password field | Native `<input type="password">` typing/paste/delete/selection; overlay never takes focus; focus ring on the native input; strength word referenced by `aria-describedby` |
| Calendar | Grid arrows (day/week), `Home`/`End` week ends, `PageUp`/`PageDown` month (`Shift` year), `Enter`/`Space` selects; roving tabindex; prev/next month buttons tabbable |
| Breadcrumb | Native link `Tab`/`Enter`; links never intercepted; current item not focusable |
| Pagination | Focus in the nav: `ArrowLeft`/`ArrowRight`/`Home`/`End` select and focus the current link; native link `Enter`; disabled arrows not tabbable |
| Stepper | `Tab` to current/earlier steps (future steps disabled); `ArrowLeft`/`Home` move back and focus; `Enter`/`Space` activate enabled steps |
| Tree view | Roving tabindex; `ArrowDown`/`ArrowUp` visible items, `Home`/`End` ends, `ArrowRight` expand or first child, `ArrowLeft` collapse or parent, `Enter`/`Space` select; generated toggles `tabindex="-1"` |
| Bottom tab bar | Roving tabindex; `ArrowLeft`/`ArrowRight` cycle, `Home`/`End` ends, focus follows; native link `Enter`/click navigates; disabled tabs cancelled |
| Command palette | `Ctrl`/`Cmd`+`K` toggles from anywhere (not while typing in an input/textarea/contenteditable when closed); input keeps focus; `ArrowUp`/`ArrowDown` wrap visible options, `Home`/`End` ends, `Enter` closes then activates the active real link, `Esc` closes via native `cancel`; backdrop and `[data-dialog-close]` close; focus returns to trigger |
| Table of contents | Focus in the nav: `ArrowDown`/`ArrowUp` move with wrap, `Home`/`End` jump, focus follows the active link; `Enter` follows the real anchor natively; links stay ordinary tab stops |
| Notification centre | Bell `Enter`/`Space` opens and focuses the first enabled row button; each row has real focusable mark-read (disabled once read) and dismiss buttons; `Esc`, outside pointer and scroll close; focus returns to the bell |
| Drawer | Native modal `<dialog>` supplies focus containment, `Esc` cancel and inert background; close button/backdrop close; focus returns to trigger; panel content remains ordinary tabbable controls |
| Popover | Trigger `Enter`/`Space` opens and moves focus to the first focusable child; `Esc` closes from anywhere in the panel; outside pointer/scroll closes; no focus trap; focus returns to trigger |
| Alert banner | Native dismiss button `Enter`/`Space` dismisses (native `hidden`); no custom key handling; live-region semantics stay authored (`role="status"`/`alert`) |
| Skeleton loader | No key handling; non-interactive; generated bars are `aria-hidden` and never focusable; state communicated by `aria-busy` |
| Spinner | No key handling; non-interactive; `role="progressbar"` with authored accessible name; never enters the tab order |
| Empty state | No custom keys; the action is a real link/button (`Tab`/`Enter`/`Space` native); the pool focus follows the action on pointer/focus only |
| Avatar | No key handling; display-only, never in the tab order; name from authored `role="img"`/`aria-label`; presence exposed through the level event and readout |
| Progress ring | No key handling; display-only; native `<progress>` or `role="progressbar"` keeps its authored name; the generated value label is `aria-hidden`; indeterminate is still labelled |
| Data grid | Roving cell focus (one Tab stop); arrows move the active cell, `Home`/`End` reach row edges, `Space` toggles the active row checkbox; sort buttons `Enter`/`Space`; editable cells commit on blur/`Enter`, `Esc` restores; polite selection/edit announcements |
| Accordion | Header buttons `Enter`/`Space` toggle; `ArrowDown`/`ArrowUp` cycle group headers, `Home`/`End` jump; panels hidden with native `hidden`, open content stays in the Tab order |
| List | Rows are real links/buttons (`Enter`/`Space`/link keys); `ArrowDown`/`ArrowUp` move and focus rows, `Home`/`End` ends; selection in `aria-current`/`aria-pressed` |
| Timeline | Real `<ol>` events with native links; `ArrowDown`/`ArrowUp` walk event links, `Home`/`End` ends; reveal is visual only (events always stay in the DOM and accessibility tree) |
| Stat tile | No key handling; display-only, never in the tab order; authored `<article>`/`aria-labelledby` kept; sign carried by the delta text, not colour alone |
| Sparkline | No key handling; display-only, never in the tab order; the authored `<svg role="img" aria-label>` carries the reading as text; the line is decorative |
| Code block | Scroller is a focusable `role="region"` (`tabindex="0"`, named "… — scrollable code") scrolled natively with arrows/Page keys; generated Copy button is a real `<button>` (`Enter`/`Space`); copy result announced politely by the button label ("Copied") |
| Carousel | Prev/Next and dot buttons are real tab stops (`Enter`/`Space`); host keydown answers `ArrowLeft`/`ArrowRight` (previous/next, wrapping unless `data-water-loop="false"`), `Home`/`End` (first/last) while focus is on a control or the host; polite status line announces "Slide N of M"; slides are `role="group"` `aria-roledescription="slide"` named "N of M" |
| Image with zoom | Trigger is a real `<button>` (`Enter`/`Space` opens); native modal `<dialog>` from `showModal()` supplies top layer, focus containment, `Escape` cancel and inert background; toolbar buttons Close/−/Reset/+ are real 44 px tab stops; focus moves to Close on open and returns to the trigger on close |
| Divider | No key handling; display-only, never in the tab order; `role="separator"` with `aria-label` (or text) names it |
| Scroll area | Native scrolling with arrows/PageUp/PageDown/Home/End when the `role="region"` host has focus (`tabindex="0"`); no custom key handling; focus ring on the host |
| Resizable split panels | Handle is `role="separator"` `aria-orientation="vertical"` `tabindex="0"` with `aria-valuenow/valuemin/valuemax/valuetext` and `aria-controls` listing both panel ids; `ArrowLeft`/`ArrowRight` move ±2% (`Shift` ±10%), `Home`/`End` clamp to the min-ratio bounds, double-click resets to 50%; each panel stays in normal reading order |
| Back to top | Real `<button>` (`Enter`/`Space`/click) scrolling to the top smoothly (instant under reduced motion); while `hidden` the pool uses `visibility: hidden` and leaves the tab order; focus ring stays on the button after click |
| Future portal menu/combobox/tooltip | Follow §12 specifics: roles, activedescendant/roving focus, Escape/return focus, no focus trap for non-modal popups, `aria-describedby` target on tooltip show |
| Future Dialog | Native `<dialog>` with `showModal()` provides top layer/inert/Escape; do not hand-roll a focus trap; return focus to trigger on close |

- **Announcements:** state that changes without a native focus change (Button loading/success; future Table sort; future Badge if live) uses the existing polite announcer or an authored live region. Avoid duplicate announcements. Announce meaningful results, not decorative ripples.
- **Focus return:** closing menus/popovers/dialogs returns focus to the trigger (unless closed by focus moving elsewhere); Escape closes without submitting; disabled items are skipped by keyboard and pointer.
- **Documentation of exceptions:** if a component cannot work without JS (native Dialog open, portal menus), its docs Accessibility section states it and its no-JS test asserts the content is not hidden/blocked.

### 7.1 Hard password rule (applies to batch 3 and any password UI)

If a password field is built:

- It MUST NOT mask with dots, bullets or asterisks. Each typed character is rendered for sighted users as a **water drop** in a visual overlay; the real `<input type="password">` stays underneath and owns the value.
- The password value MUST NEVER be written into page text, data/text attributes, ARIA (`aria-label`, `aria-description`, live text), live regions, console output, error messages, `debug()` output, snapshots, or token/theme events. Strength/validation copy is expressed in words and counts, not characters. Events expose at most length/strength metadata, never the value.
- Each character has one drop mask (paste adds multiple drops; delete/backspace removes them); the overlay is `aria-hidden`/pointer-transparent; the native input remains focusable/typeable and receives the focus ring; reduced motion still masks every character with static drops (do not fall back to dots).
- `capture.js` already excludes `password` from snapshot form-state copying; keep that entry and verify no component removes it. Assistive technology gets the native password input plus a strength description in words.

---

## 8. Documentation page template

### 8.1 Manifest and URLs

- `docs/manifest.mjs` is the single source of truth for `SITE`, `COMPONENTS` (control pages in order), `LAUNCH`, `GUIDES`, `SIDEBAR`, `ALL_PAGES`.
- Current baseline (2026-12-20, Batch 6): 62 `COMPONENTS` numbered `01`–`62`, `LAUNCH` page `63`, 4 guides (`getting-started` at `/docs/` named **Introduction**, `themes`, `api`, `browser-support`), and a `launch` page at `/` (slug `home`, output `index.html`). 68 manifest pages total (1 launch + 63 component/launch pages + 4 guides). `SIDEBAR` has three groups — Get started (4 guides) → Components (63 pages) → Resources (Plain example + GitHub repository, Author, Email) — 71 sidebar links. The builder emits the manifest outputs plus the getting-started alias.
- **Ordering rule for new components:** controls appear in build order `01..N`; Launch is always the final component page with `num = zero-padded(N+1)`. Batch 1 added 8 controls as `14`–`21` and moved Launch to `22`; Batch 2 added 8 more as `22`–`29` and moved Launch to `30`; Batch 3 added 9 more as `30`–`38` and moved Launch to `39`; Batch 4 added 8 more as `39`–`46` and moved Launch to `47`; Batch 5 added 8 more as `47`–`54` and moved Launch to `55`; Batch 6 added 8 more as `55`–`62` and moved Launch to `63`; URLs stay `/docs/<slug>/` (slug stable). All derived counts/labels (`SIDEBAR`, site index optgroups, doc comments, tests) update atomically. `SIDEBAR` order is Get started, Components, Resources; the launch page at `/` is not in the sidebar.
- Each component page output is `site/docs/<slug>/index.html`; `/docs/` is the Introduction; root `/` is the **launch page only** — the launch screen, the hero and the colophon; no live demo sits behind it and its every entry leads to `/docs/`. The live demo template is no longer built into `site/`; `node scripts/build-docs.mjs --fixture` writes it to `tests/fixtures/demo.html` for the test suites. `scripts/build-docs.mjs --check` must be clean after regenerating `site/`.

### 8.2 Page module contract (`docs/pages/<slug>.mjs`)

Default export MUST provide all fields (non-empty unless explicitly noted):

| Field | Shape | Rule |
|---|---|---|
| `live` | HTML string | Real, working sample markup. MUST include `<h3 class="kit-card__title" id="…">Name</h3>` (template strips it for the page body and throws if missing). Use real `<label for>`, unique ids, `aria-describedby`; readouts/hints carry `data-water-ui`. |
| `what` | HTML string | One or two paragraphs explaining behavior, with `<code>` for APIs. |
| `useFor` | string[] | Concrete recommended uses; include timing/limits where relevant. |
| `notFor` | string[] | Anti-patterns/counter-indications. |
| `options` | `{ term, html }[]` | Markup, states, fill/level math, timing, theming hooks, limits. |
| `code` | `{ label, code }[]` | 1–3 copyable examples: minimal markup, configure, script state. |
| `api` | `[member, htmlDescription][]` | `setState`/`getState` state values and errors, events and payloads, special members. |
| `a11y` | string[] | Role/name, keyboard keys, focus behavior, live announcements, contrast, 44px target, no-colour-only signal. |

### 8.3 Rendered component page anatomy

`docs/templates/component.mjs` emits, in order:

1. `<main class="doc-main" id="doc-main" tabindex="-1">` with `.doc-layout` holding three children: `sidebarNav()` → `<article class="doc-article">` → `<aside class="doc-toc">`.
2. Grouped sidebar `<nav class="doc-sidebar" aria-label="Documentation">` — Get started (4), Components (55), Resources (4, external links get `target="_blank" rel="noopener noreferrer"` and a ↗); current page link carries `aria-current="page"`. Hidden below 1280 px; sticky column 1 (210 px) from 1280 px.
3. `<article class="doc-article">`:
   - breadcrumb `<nav class="doc-breadcrumb" aria-label="Breadcrumb"><ol>` Docs → current page;
   - header: kicker `Component NN`, single `<h1 class="doc-title" id="doc-title">Name</h1>`, lede `.doc-lede`;
   - `#what-it-does` → What it does (description);
   - `#live-sample` → Live sample: `<div class="kit-card kit-card--<cssKind> doc-sample" id="page" aria-label="Live sample: Name">` wrapping `mod.live`, followed by the first code block (markup); Toast page additionally appends its inline toast dock (`<output id="demo-toast" data-water aria-live="polite" aria-atomic="true">`);
   - `#use-it-for` → Use it for / Not for (two-column responsive `.doc-use-grid`);
   - `#installation` → Installation (stylesheet + module snippet, link to `/docs/#install`);
   - `#usage` → Usage `<dl class="doc-dl">`;
   - `#examples` → Examples (remaining code blocks with label/copy button; phone horizontal scroll);
   - `#api` → API reference table wrapped in `.table-scroll[role="region"][aria-label="API reference table"][tabindex="0"]` with row `<th scope="row">`;
   - `#accessibility` → Accessibility list;
   - pager `<nav class="doc-pager" aria-label="Component pages">` previous/next with `rel` and empty placeholders at ends.
4. Right rail `<aside class="doc-toc" aria-label="On this page">` links to the eight section ids. Hidden below 1280 px; sticky column 3 (176 px) from 1280 px; `demo.js` scrollspy marks the active link `aria-current="location"`.
5. Below the `.doc-layout`: docs drawer (`docsNav` with `siteIndex` static variant; `aria-current="page"` on the current page) — off-canvas below 1280 px, opened by the topbar toggle; above 1280 px the toggle is hidden and the sidebar is the persistent index. Then `docFooter()` — site links (Documentation, Plain example) plus the project links (GitHub repository, Author, Email, 44 px targets); the same footer is emitted on `404.html`.

- One `h1` per page; sequential `h2`/`h3`; landmarks header/nav/main/footer; skip link is first focusable; `scroll-padding-top` keeps focused content clear of the sticky bar.
- Live sample is the page's Waterflow capture root (`#page`); guide pages with no `[data-water]` never call `init()`; component pages never auto-launch (Launch page only replays on click).
- `docs/templates/component.mjs`, guides and docs CSS use only tokens from `OVERRIDES.md`/`styles.css`; do not hard-code raw palette values in page modules or template markup.
- Links: every internal link resolves among generated pages; copy buttons have 44px target and a polite “Copied” live confirmation; no search box in v1; no external font/CDN imports; content visible without JS with static site-index fallback.

### 8.4 Guide pages

`GUIDES` pages exist at `/docs/` (getting-started, nav name **Introduction**), `/docs/themes/`, `/docs/api/`, `/docs/browser-support/`; they use `docs/templates/guide.mjs` with `lede` and `blocks` (h2/p/list/code/table/callout), the same three-column shell (`sidebarNav` + article + `.doc-toc`), no live Waterflow controls, theme dock changes shell tokens on `<body>`. The Introduction is written text only — no gallery of live components, no grid, no demo; each component keeps its live sample on its own page. API guide tables are the canonical summary of init options, instance members, setState/getState per kind, events and styling hooks; a new component MUST update `docs/pages/api.mjs` (state rows, events, hooks) and `docs/pages/themes.mjs` if theme coverage changes.

---

## 9. Demo page pattern

> **2026-12-20 restructure.** Pages marked "demo" here describe the kept demo
> template (`docs/templates/demo.mjs`), which is no longer built into `site/`
> and survives only as the test fixture `tests/fixtures/demo.html`
> (`node scripts/build-docs.mjs --fixture`). The site root `/` is now the
> launch page (`docs/templates/launch-page.mjs`): hero + colophon + theme dock,
> the launch screen auto-plays, and every way in — overlay "Tap to launch"
> (after the drain), hero "Dive in", the Documentation link and the masthead
> toggle — leads straight to `/docs/`. See §9.6.

### 9.1 Shape

- **One stacked vertical column at every width; nothing side by side.** `docs/templates/demo.mjs` renders `<main class="page" id="page" tabindex="-1">`; `demo/demo.css` caps width at `min(100%, 460px)` below 700px, `min(100%, 720px)` at 700–999.98px, `min(100%, 1180px)` at ≥1000px. Even desktop stays one column; no side rail, no card grid, no two-column rows. The site index is a full-width band after the hero. (On the launch page, the same `demo.css` rules apply through `:is(body[data-page="demo"], body[data-page="launch"])`; the launch page contains the hero stage and the colophon only.)
- **Band anatomy (each component):**
  ```html
  <section class="stage stage--pool" id="pool-<slug>" aria-labelledby="<title-id>">
    <div class="stage__inner">
      <p class="kit-eyebrow" aria-hidden="true">NN / LABEL</p>
      <div class="kit-card kit-card--<cssKind>" aria-labelledby="<label-id>">
        <div class="kit-live"> [live sample markup with h3 title, intro, real control, readout, hint] </div>
      </div>
    </div>
  </section>
  ```
  `linkTitle()` converts `h3.kit-card__title` into `<h2 class="kit-card__title"><a class="kit-card__link" href="/docs/<slug>/">Title</a> + anchor handle</h2>` and inserts `<p class="kit-intro">` directly after it. Every band has a `kit-anchor` copy-link handle for its section id (44px, accessible label “Copy link to … demo”).
- **Page order (current):** hero stage 01 → site index stage 02 → material intro stage 03 → Slider stage 04 (`02 / SLIDER`) → POOLS bands 03–62 (Switch, Tabs, Progress, Toast, Field, Radios, Disclosure, Meter, Checkbox, Select, Toggle group, Textarea, Menu, Dialog, Tooltip, Badge, Card, Table, Combobox, Number stepper, One-time code, Search, Date picker, Time picker, Colour picker, File drop, Dual-thumb range, Rating, Tag input, Password field, Calendar, Breadcrumb, Pagination, Stepper, Tree view, Bottom tab bar, Command palette, Table of contents, Notification centre, Drawer, Popover, Alert banner, Skeleton loader, Spinner, Empty state, Avatar, Progress ring, Data grid, Accordion, List, Timeline, Stat tile, Sparkline, Code block, Carousel, Image with zoom, Divider, Scroll area, Resizable split panels, Back to top) → Launch replay band (`63 / THE LAUNCH SCREEN`) → colophon footer → toast dock → theme dock. Every component band (`#pool-button`, `#current` and the sixty POOLS bands) is a lazily mounted band (§9.4).
- **Demo copy:** each band gets a short plain-text intro in `INTROS`; headings link to the docs page; full code/API/accessibility docs live on the docs page. Do not add code-doc blocks into bands; any owner decision about a demo-page code snippet is outside this contract (§9.5).
- **Theme dock:** `themeDock()` is a `role="group" aria-label="Water colour theme"` with 8 real buttons (`aria-pressed`), swatch `aria-hidden`, labels; wired in `demo/demo.js` to call `instance.setTheme` or set `body[data-water-theme]` on docs pages. Below 1000 px it is a fixed bottom bar and mobile layout must respect the dock strip (toast dock is lifted by dock height + 12px); from 1000 px it is a vertical right-edge rail in the reserved 76 px right gutter (`demo.js` drops `--demo-toast-lift` to `0px` at that width) so it never overlaps the page column.
- **Project links:** the demo hero carries a `.hero-links` row between the Button hint and the `.tide-band` (GitHub repository, Author, Email — real links, 44 px targets, external links `target="_blank" rel="noopener noreferrer"`), and the colophon repeats the project links (`.colophon__links--project`) plus site links (`.colophon__links--site`: Documentation `/docs/`, Plain example `/examples/plain.html`, Site index `#site-index` on the demo fixture only). The launch page colophon carries the project links and the site links Documentation `/docs/` · Plain example `/examples/plain.html` (no Site index link — nothing on the launch page points at a demo). Every docs page and 404 carries the project links in `docFooter()` (Documentation · Plain example + project links). No other personal information, local paths or localhost addresses appear on any page.

### 9.2 Navigation built from Waterflow controls

- `siteIndex()` in `docs/templates/shell.mjs` is the one site index used on the demo fixture (full band) and in the docs drawer (below 1280 px; the persistent grouped sidebar takes over from 1280 px):
  - a real `<select data-water>` (“Jump to a page”) with all destinations grouped by Get started / Components / Resources, plus real `<a href>` links; on the demo it carries `[data-water]` and is mounted by Waterflow; in docs shell it is static markup wired by `demo.js` to navigate on change;
  - a real `role="tablist"` (`Get started` / `Components` / `Resources`) with roving tabs and real `<a href>` links inside panels; live on the demo, wired by `demo.js` in docs;
  - every destination is a real anchor; `<noscript>` CSS reveals all panels and hides dead tab/select controls.
- Do not replace this navigation with a plain link list or a hand-made dropdown. On the demo fixture the site index's Select and Tabs are eager (never deferred), so they mount first alongside the toast dock and the in-view hero Button; once the bands scroll in, all sixty-six controls share one instance and canvas (2 site-index + 64 kit controls).

### 9.3 Demo script

`demo/demo.js` imports `dist/waterflow.min.js`, calls `Waterflow.init({ root: '#page', selector: '[data-water]:not([data-water-defer])', onModeChange })` only when `[data-water]` exists, exposes `window.waterflow`, marks every control inside a lazy band with `data-water-defer` before init and mounts bands on scroll (§9.4), wires site-index select/tabs, theme dock, drawer focus trap (docs only, not demo), scrollspy/hash anchors, readouts from `waterflow:state`, copy buttons, anchor copy links and Launch replay. Readout wiring keys off element presence so the same script drives component docs samples.

### 9.4 Lazy section mounting — required pattern

The demo pattern REQUIRES **component sections to be mounted only when they scroll into view**. It is shipped for every band (the original thirteen included):

- **Authored controls stay real, visible HTML.** There is no `<template>` clone: every band renders its live sample (heading link, intro, real control, readout, hint) in the static HTML, and `demo/demo.js` marks each `[data-water]` inside `[data-water-band="lazy"]` with `data-water-defer` before the instance boots (54 deferred controls at rest: one control in each of the fifty-one single-control lazy bands plus the accordion band's three header buttons; the hero Button is already in view and the toast band's trigger is not a water control). The authored controls remain visible and native-usable without JavaScript; docs pages carry live samples as before.
- **Initial mount excludes deferred controls.** `Waterflow.init({ root: '#page', selector: '[data-water]:not([data-water-defer])', onModeChange })` boots with only the hero Button, the site index's live Select and Tabs plus the toast dock (4 eager controls). No below-fold band has a `.wf-pool` at load.
- **IntersectionObserver mounts on first view.** `demo/demo.js` observes all 53 `data-water-band="lazy"` sections with `rootMargin: '96px 0px'`. On first intersection it removes the band's `data-water-defer` markers, sets `data-water-band="mounted"`, removes `data-lazy`, and calls `instance.refresh()` on the same instance so Waterflow scans and wraps the newly enabled control(s) into the same instance/canvas. The hero band intersects at load and mounts immediately (4 pools at rest); scrolling a band into view mounts it once; scrolling away and back is a no-op (no duplicate pools or controls). Without `IntersectionObserver` every band materialises immediately as a fallback.
- Pool visibility freezing (`rootMargin: '96px 0px'`) still pauses offscreen simulations after mount. Lazy DOM mounting and offscreen pool freezing are separate layers.
- **Recorded state (batch 6):** at load `elements == 4` (`button`, `select`, `tabs`, `toast`), `bands == 62`, `mountedBands == 1`, `lazyBands == 61`, `defer == 62`, no pool inside a lazy band, one canvas; scrolling a new band (e.g. `#pool-spinner`) mounts only that band's `wf-pool--spinner` (same instance id); scrolling every band ends with `elements == 66`, `poolCount == 66`, `controlCount == 66`, `mountedBands == 62`, `lazyBands == 0`, `defer == 0`, `bandPools == 63`, `pagePools == 66` on one canvas (Batch 4 recorded 4/46/1/45/44 at load and 48 after scrolling; Batch 3 recorded 4/38/1/37/36 at load and 40 after scrolling; Batch 2 recorded 4/29/1/28/27 at load and 31 after scrolling; Batch 1 recorded 4/21/1/20/19 at load and 23 after scrolling). `verify_final.py` checks this in the `library` section (`demo lazy` scenario) and `tests/verify_style_contract.py` checks it in the `demo` section.

### 9.5 Owner-frozen decisions (do not change in this contract round)

- **Launch-screen length:** keep the owner-decided length; current demo constant is `duration: 3300` (after the fixed 520ms fill) and tests assert it. Do not retune timing in this round.
- **Skipping launch when the URL has a section anchor:** the owner's decision is held; do not alter, add, or reinterpret launch hash/anchor behavior as part of contract/docs/drift-check work.
- **A code snippet on the demo page:** the owner's decision is held; do not add, remove or restyle a demo-page code snippet in this round.

### 9.6 Site restructure and hover water (2026-12-20)

**Site restructure (owner decision 2026-12-20 00:57 MYT).**

- **Launch page `/` → docs.** The launch page is the launch screen over the hero and the colophon; there is no live demo behind it. Every entry leads to the docs Introduction at `/docs/`: the overlay's "Tap to launch" button (after the 3300 ms drain, `onFinish` `reason: 'done'` assigns `/docs/`), the hero button "Dive in" (click assigns `/docs/`), the hero Documentation link (`/docs/`) and the masthead toggle (an `<a href="/docs/">` "Open the documentation"). Skipping the launch (`Escape`, reduced motion) stays on the launch page so the hero is readable and "Dive in" remains the way in.
- **Standalone live demo removed from the built site.** No demo page in `site/`, no link to one from the launch page, header, footer, docs or 404; no "Live demo" / "Site index" links; `sitemap.xml` lists only the manifest pages. Demo source files stay in the repository (`docs/templates/demo.mjs`, `docs/templates/demo-parts.mjs`, `docs/templates/anchor.mjs`, `demo/demo.css`, `demo/demo.js`); `scripts/build-docs.mjs --fixture` renders `tests/fixtures/demo.html` for the test suites and `server.py` serves it at `/tests/fixtures/demo.html`. The launch page reuses `HERO_FRAME_INNER` and the colophon/hero rules of `demo/demo.css` (selectors widened to `:is(body[data-page="demo"], body[data-page="launch"])`).
- **Docs navigation.** Below 1280 px the topbar toggle opens the unchanged phone drawer (`docsNav`). From 1280 px the layout is three columns inside `.doc-layout`: sticky grouped sidebar (Get started 4, Components 55, Resources 4 — Plain example; GitHub repository / Author / Email external), the wider article, and a sticky "On this page" rail (176 px); the drawer toggle is hidden. At 1000–1279 px the single 1180 px column and the drawer toggle remain.
- **Component page anatomy** is the eight-section template in §8.3 (description, live sample with code, use it for / not for, installation, usage, examples, API reference table, accessibility, previous/next pager). Each component keeps its live sample on its own page; the Introduction (`/docs/`) is written text only — no gallery.
- **Unused after the restructure:** `docs/templates/demo.mjs` (fixture only), `docs/templates/anchor.mjs` (imported only by `demo.mjs`), `CURRENT_FRAME_INNER` in `docs/templates/demo-parts.mjs`, and the demo-only stage/index/band rules in `demo/demo.css` (kept; hero + colophon rules are shared with the launch page).

**Hover water on every hoverable component (owner decision 2026-12-20 01:07 MYT).**

- **Same response as Button, existing tokens/renderer.** `WF_NO_HOVER_KINDS = progress, meter, toast, badge, skeleton, spinner, avatar, progressring, stat, sparkline, divider` are display-only and stay without hover; every other control kind plus the `selectmenu` portal is hoverable (`wfHoverable(kind)`). `_attachPointer` drives `hoverTarget/hoverU/hoverV` and the landing stamp for every hoverable pool; `_attachPortalHover` does the same for portals (select option list, menu, combobox, tooltip, date/time/colour pickers, notification centre, popover). The wake/landing amplitude scales with `wfHoverWakeWeight(kind, w, h)` (Button 1; others `clamp(0.55 × √(w·h / 16000), 0.55, 1.6)`) so wide pools keep wave energy.
- **Shader.** `POOL_FRAG` applies the hover lens/ring/glint/darken when `uHover.z > 0.001` for every kind; the lens distance unit is `uPoolSize.y` for Button (unchanged) and `clamp(min(w, h), 28, 56)` px for every other kind. `_syncRendererUniforms` approaches `pool.hover` generically for hoverable kinds, keeps the frame loop alive while `|hover − hoverTarget| > 0.002`, and resets non-hoverable pools to 0; portal pools approach their hover in `_syncPortalPool` / the select-menu sync and reset when closed.
- **CSS fallback.** `.wf-pool:not(.wf-pool--progress):not(.wf-pool--meter):not(.wf-pool--toast):not(.wf-pool--badge):not(.wf-pool--skeleton):not(.wf-pool--spinner):not(.wf-pool--avatar):not(.wf-pool--progressring):not(.wf-pool--stat):not(.wf-pool--sparkline):not(.wf-pool--divider):hover > .wf-css-surface { filter: brightness(1.1) saturate(1.12); transition: filter 0.18s ease; }`; reduced motion sets `transition: none !important`. Touch, keyboard focus and click behaviour are unchanged (hover only reacts to `pointerType === 'mouse'` with no button pressed).
- **Debug.** `debug().pools[]` entries gain `hoverTarget` and `hoverable`; `debug().portalPools` exposes the portal pools' hover state.
- **Checks.** `tests/verify_style_contract.py` (static: `WF_NO_HOVER_KINDS`, `wfHoverable`, `wfHoverWakeWeight`, shader `hoverAmt` block, the generic CSS hover selector and its reduced-motion override, contract text; browser: hover response on Select trigger + portal option list, Table of contents, Table, Card, Tabs, Button, Empty state, Data grid, Accordion, List and Timeline, and zero hover on Progress/Badge/Avatar/Stat) and `tests/verify_final.py` (`hover` section: per-part hover across the component pages, portal hover, leave/reduced-motion/touch no-hover, CSS fallback filter).

---

## 10. Test pattern and recorded baseline

### 10.1 Existing harness (`tests/verify_final.py`)

- Single Python Playwright suite; runs against a local preview server (default `http://127.0.0.1:8100/`, override with `WATERFLOW_URL` or `--base-url` for another address); writes `verification/final/report.json` and screenshots under `verification/final/<browser>/<target>/`.
- Browsers: `chromium`, `firefox`, `webkit` (headless Chromium uses SwiftShader WebGL2; frame numbers are lower bounds, not phone GPU measurements).
- Targets: `demo` (`/tests/fixtures/demo.html`, the kept demo template rendered by `node scripts/build-docs.mjs --fixture`; root `#page`, 64 kit controls + 2 site-index Select/Tabs duplicates = 66 controls; `load()` materialises every lazy band unless a scenario opts out) and `plain` (`/examples/plain.html`, root `body`, 62 controls).
- Default viewport: phone `390×844`, DPR 2, touch; layout tests sweep 320/390/768/1280/1440 and resize; existing docs/pages/hover tests also run 1280. From 1000 px the layout checks expect the theme rail inside the reserved 76 px right gutter; from 1280 px the docs layout is three columns (grouped sidebar, article, "On this page" rail) with the drawer toggle hidden, and below 1280 px the drawer remains.
- Sections: `flow, touch, keyboard, extras, fallback, layout, contrast, progress, perf, docs, pages, hover, gate, library`.
  - `flow/touch/keyboard/extras/fallback/layout/contrast/progress/perf` run for every browser × target.
  - `docs`, `pages` and `hover` run for `demo` only (once per browser); `gate` (Launch) and `library` (bare fixture/init/destroy/re-init/two roots/global build) run once per browser.
  - Matrix per browser = 11 demo + 9 plain + hover + gate + library = 23 sections; × 3 browsers = **69 sections**.
- Helper conventions: `open_page()` captures console/page errors; `load()` navigates and dismisses Launch through the real `.wf-launch__button`; `attach_api()` imports `/dist/waterflow.min.js` and sets `window.__wf`; `dbg()`, `control_of()`, `pool_of()`, `check()`, `skip()`, `finish_section()`, `shot()`, `img_diff()`, `tap_locator()`, `check_console()`. A check records name + detail; console errors/page errors fail the section; warnings are recorded only. Known expected skip: slider swipe-drag is Chromium-only (one touch skip on Firefox and WebKit for demo, and one for plain = 4 skips total).
- What sections cover:
  - `flow`: boot → mode ready, shared single canvas, geometry/snapshot, real tags/roles/names, initial states/fills, Button fill/spill/settle, slider/switch/tabs/progress/toast, final state.
  - `touch`: phone taps/drag/wake on controls and slider swipe (Chromium).
  - `keyboard`: tab order (including the demo hero's GitHub repository, Author and Email links), roving tabs/radios, disclosure, select menu keys, toggle, focus rings.
  - `extras`: detailed per-control DOM/state/portal behavior (field, radios, disclosure, meter, checkbox, select listbox, toggle, etc.).
  - `fallback`: no WebGL2, reduced motion, capture failure/recovery, context loss/recovery, still-water surface and usability.
  - `layout`: phone/tablet/desktop widths, resize, no page overflow, single-column demo, the desktop theme rail and reserved gutter, hero project links, targets.
  - `contrast`: eight themes × WebGL/CSS, worst-pixel backdrop behind hidden text, 4.5:1 normal / 3:1 large.
  - `progress`: progress/meter value sweeps across themes and fill/readout accuracy.
  - `perf`: frame timing, capture/window counts, loop stops when idle.
  - `docs`: launch page flow (launch overlay "Tap to launch" drains into `/docs/`; hero "Dive in", Documentation link and masthead toggle all lead to `/docs/`; skip stays on the launch page; hero title/theme rail/footer links kept; one live control; no demo link anywhere), docs navigation (phone drawer with 3 groups, 1280 px three-column layout with grouped sidebar and "On this page" rail, current-page marking), Introduction written-only, component page anatomy, 404 and redirects.
  - `pages`: sweeps all generated pages at 390 and 1280 for metadata, canonical, h1, sidebar current link, TOC ids, component section order, API tables, pager prev/next, guide content/links, no-JS fallback, built-site link/asset integrity, and no demo page in `site/`.
  - `hover`: hover-water response across the component pages — Select trigger and its portal option list, Table of contents links, Table rows/headers, Card, Tabs, Button, Menu trigger/portal, Breadcrumb, Pagination, Tree view, Radios and more; lens follows the pointer (`hover > 0.7`, `hoverU/V`), wakes the surface (energy/steps/running), eases out on leave; display-only kinds (`progress`, `meter`, `toast`, `badge`, `skeleton`, `spinner`, `avatar`, `progressring`, `stat`) stay at 0 with `hoverable: false`; touch never sets hover; reduced-motion/CSS fallback shows the brightness/lens-filter rule.
  - `gate`: Launch overlay role/inert/focus/Escape, live water sheet, Button spill, 3300ms drain/520ms fill, CSS fallback, reduced motion, skip/once/standalone/global builds and launch event.
  - `library`: auto-mount bare fixture, exact destroy/restore, re-init, two roots, refresh, snapshot window, events/state API errors, global build/package checks; demo destroy/restore across all 66 controls (including Batch 1's textarea/menu/dialog/tooltip/badge/card/table/combobox state, Batch 2's number/code/search/date/time/color/filedrop/range state, portals, scroller and row order, Batch 3's rating/tag/password/calendar/breadcrumb/pagination/stepper/tree/bottomtabs state, password drop mask, regenerated calendar panel, lens layers and re-init, Batch 4's commandpalette/toc/notifications/drawer/popover/alert/skeleton/spinner state, generated lens/bars, portals and dialog restoration, Batch 5's empty/avatar/progressring/datagrid/accordion/list/timeline/stat state, generated lenses/value labels, row selection and cell edits and Batch 6's sparkline/codeblock/carousel/imagezoom/divider/scrollarea/split/backtotop state, generated copy button, viewer dialog, carousel track/dots, split handle, scroller sheens and code line wrappers); and the demo lazy-mounting scenario (initial eager-only mount, per-band mount on scroll on the same instance, mount-once re-scroll, full 66-control convergence).
- **Per-batch additions:** every batch MUST extend `tests/verify_final.py` with the eight roadmap categories (mount/state, interaction, CSS fallback, reduced motion, theme/contrast, destroy/restore, no-JS, docs/demo) for the new components, plus the component-specific checks in §12. Keep console clean; do not mark a batch shipped without a recorded run.

### 10.2 Last recorded full run (Batch 6 round, 2026-12-20)

`verification/final/report.json` (generated `2026-12-20T16:32:17Z`): **5516 passed, 0 failed, 4 skipped, 69 sections**, `failedSections: []`. One uninterrupted `python tests/verify_final.py all` run on the final Batch 6 tree took 5976.3 s (~99.6 min) with no section re-runs or merges; the report is copied to `verification/final/report-batch6-full.json`. Earlier reports are retained only as history: the Batch 5 full run (`report-batch5-full.json`, 5204 passed, 0 failed, 4 skipped, 69 sections, 5134.8 s), the restructure and hover round (`report-restructure-full.json`, 4892 passed, 0 failed, 4 skipped, 69 sections, 4364.2 s), the Batch 4 full run (`report-batch4-full.json`, 5233 passed, 0 failed, 4 skipped, 66 sections, 4422.6 s), the Batch 3 full run (`report-batch3-full.json`, 4690 passed, 57 failed, 4 skipped, 4013.3 s) and the desktop-polish tree with five re-run sections merged (**4897 passed, 0 failed, 4 skipped**, generated `2026-12-19T11:20:15Z`).

| Browser | Passed | Failed | Skipped | Sections |
|---|---:|---:|---:|---:|
| chromium | 1839 | 0 | 0 | 23 |
| firefox | 1839 | 0 | 2 | 23 |
| webkit | 1838 | 0 | 2 | 23 |

All 69 sections passed in all three engines. The per-browser totals are `library` 138 + `gate` 43 + the 12 demo sections + the 9 plain sections: chromium demo 1287 / plain 371, firefox demo 1287 + 1 skipped / plain 371 + 1 skipped, webkit demo 1286 + 1 skipped / plain 371 + 1 skipped (the 4 skips are one slider swipe-drag per target in Firefox and WebKit; WebKit's demo `keyboard` section also has 1 fewer check — 55 vs 56 — because Safari's default Tab order skips links, so the hero Documentation link Tab-stop check is not asserted there). The drift suite was run on the final built tree (`verification/contract/report.json`, generated `2026-12-20T14:03:45Z`, copied to `verification/contract/report-batch6-full.json`): **9118 checks · 9118 passed · 0 failed · 0 skipped** — static 202, chromium 2970, firefox 2970, webkit 2976.


---

## 11. Drift-check design

**Location (implemented in batch 1):** `tests/verify_style_contract.py`, a standalone Python 3 Playwright script alongside `tests/verify_final.py` (no new runtime dependency). Invocation:

```text
python tests/verify_style_contract.py [--browsers chromium,firefox,webkit] [--base-url http://127.0.0.1:8100]
python tests/verify_style_contract.py --static-only
```

- Exit non-zero on any mismatch; write `verification/contract/report.json` with each assertion, observed value, expected value and pass/fail.
- Hold `EXPECTED_KINDS`, `EXPECTED_THEMES`, `EXPECTED_DOCS_FIELDS`, fill constants/selectors in the script as a literal mirror of this contract; a deliberate contract change must update **this file and the script** in the same change. The script must not auto-fix source.
- Wired as `npm run test:contract` and run after the full `verify_final.py` suite in CI/release; a batch cannot be declared shipped while either fails. It reuses `verify_final.py`’s browser/launch/harness conventions (Playwright sync API, base server, console capture) rather than introduce a second test framework.

### 11.1 Static/source assertions

1. **Registry parity**
   - Parse `docs/manifest.mjs` via Node JSON probe: `COMPONENTS` equals expected slugs/numbers/names in order; `LAUNCH.num` equals `len(COMPONENTS)+1`; `ALL_PAGES` count equals `1 + len(COMPONENTS) + 1 + len(GUIDES)` (1 launch + 63 component/launch + 4 guides); no duplicate slugs/numbers; `SIDEBAR` includes every component/guide; `SIDEBAR` group order Get started → Components → Resources with 4 / 63 / 4 links (Resources = Plain example + GitHub repository + Author + Email external links); `/` is the `launch` page (`index.html`), `/docs/` is the Introduction guide.
   - Parse `src/instance.js`, `src/water-renderer.js`, `src/shaders.js`:
     - every expected kind has exactly one entry in `WF_POOL_SIMS`, `WF_KIND_INDEX`, renderer `KIND_INDEX`, `WF_CONTROL_ATTRS`;
     - a setup dispatch branch and method exist for every kind; expected per-kind fill constants/state branches exist;
     - every `POOL_FRAG` kind index 0..62 has a branch/usage and shape handling (kind 10 stays the plain checkbox path); no duplicate indices;
     - `WF_KIND_INDEX` and renderer `KIND_INDEX` are identical maps for component kinds; `selectmenu` is the only portal kind and maps to 13;
     - **no unregistered kinds:** scan for `kind === '<name>'` / dictionary keys in production `src` and ensure each kind is in the expected set or an explicit portal/non-control allowlist. This catches partial branches left in source/builds before a component is shipped. (The source is clean at 62 kinds; the check stays strict for future WIP.)
   - Docs parity: each slug has `docs/pages/<slug>.mjs`; export fields are all present, non-empty and correct types (live HTML includes `h3.kit-card__title` with id; code blocks 1–3 with label+code; api pairs; code/API strings safe); `docs/templates/demo.mjs` has a band/intro entry for every component slug (fixture source); `docs/templates/component.mjs` section order/ids unchanged (`what-it-does, live-sample, use-it-for, installation, usage, examples, api, accessibility`); `scripts/build-docs.mjs --check` exits 0; generated site contains each page and no stale component pages; the launch page contains the copy control count, `ONE pool on this page`, one `[data-water]` control, no demo links; `tests/fixtures/demo.html` carries the demo site index with all 71 sidebar destinations; `site/` has no demo page; hover static guard (`WF_NO_HOVER_KINDS`, `wfHoverable`, `wfHoverWakeWeight`, shader `hoverAmt` block, the generic CSS hover selector + reduced-motion override, contract text).
   - `docs/style-contract.md` required tables/rows: every shipped kind has a row in the baseline inventory, fill table, geometry/accessibility/test docs (or fail on missing contract row). Contract change without drift-script update is flagged by comparing `EXPECTED_*` to parsed contract kind names.
   - Roadmap consistency (advisory or failing — decide once roadmap is corrected): stated candidate total equals sum of batch table rows; each batch heading count matches table rows; no batch status says “built/shipped” unless manifest + source + docs + tests contain it; password rule stays in batch 3 and contains “never mask with dots or asterisks/no value in page text/attrs/ARIA/live/console/debug”; display-only wording matches actual per-component setter behavior.

2. **Token/theme parity**
   - Extract all eight themes from `src/theme.js` and all eight `[data-water-theme]` CSS blocks plus `:root`; assert names/order, all 8 hex values equal the tables above; `:root` equals water; every preset has `tint/deepMix/hiMix` arrays of 3 numbers in 0..1; `THEMES` in `docs/templates/shell.mjs` matches ids/labels/order; generated docs CSS/JS/templates contain none of the declined indigo values `#4F46E5`/`#EEF2FF` or external font imports/CDNs.
   - Assert every component kind has `.wf-pool--<kind>` and `.wf-css-surface--<kind>` CSS rules; every fill-capable kind has `.wf-css-fill` creation in instance and `--wf-fill` writes; every text-bearing kind has a `::before` scrim rule using `var(--wf-w-ink...)`/`--wf-scrim`; every focusable kind has a `:focus-visible` rule with 3px `--wf-focus` outline and ink box-shadow; reduced-motion block covers every animated selector (including new kinds).
   - z-index token assertions: `.wf-canvas` uses `--wf-z-canvas`, `.wf-pool` uses `--wf-z-pool`, portal uses pool z+2, toast drops pool z−1, no `!important` layer overrides except documented Launch host.

### 11.2 Browser assertions (Playwright, 390×844 phone + 1280 desktop where noted)

1. **Mount/markup** — for every live docs sample and demo band: real tag/role/name present via Playwright roles; original element inside `.wf-pool--<kind>`; attributes `data-water-pool/kind/mode/state` as specified; generated layers `aria-hidden`; `data-water-ui` readouts never mounted; exactly one `.wf-canvas` per root; wrapper/mode state sync; `debug().controls` entry shape and `debug().pools` entry (portal excluded); 44px hit areas; no horizontal overflow.
2. **State and water behavior** — drive each state transition (pointer + API where applicable): assert `--wf-fill`, `debug().pools[...].fill`/`current`/`focus` convergence within tolerance, `data-water-state`, ARIA state sync, event name/detail and bubbling; assert invalid `setState` throws descriptive errors; assert Slider/display-only throw where contract says; assert offscreen pool snapshot values freeze; assert Button is the only spill (`debug().pools` spillTime only on button); assert fill math table values for all 62 kinds (e.g. switch .20/.94, checkbox .20/.50/.94, disclosure .30/.96, select .28+.62·i/(n−1), toggle .26+.68·count/total, field formula, textarea .20+.72·lines/rows, menu .34/.88, dialog .42/.90, tooltip trigger .48 / bubble .62, badge .32/.56/.84, card .44, table .34, combobox .24+.72·width, portal .26+.68·i/(n−1), number .16+.76·t, code .22+.70·filled/total, search .24+.72·width (empty .24), date/time .24 empty / .86 filled, color .56, filedrop .18+.74·capacity, range span hi−lo with the active thumb as focus, rating .16+.78·value/max, tag .18+.74·min(count/5,1), password .16/.36/.64/.92 by strength, calendar .30 empty / .78 selected, breadcrumb .44, pagination .18+.74·(current−1)/(total−1), stepper .20+.70·index/(N−1), tree .42, bottomtabs 0, commandpalette .40/.88, toc .24+.60·i/(n−1), notifications .30/.84, drawer .42/.90, popover .38/.86, alert .46/.54/.60/.68 then 0 dismissed, skeleton .40, spinner .56, empty .24, avatar .70/.48/.28, progressring percent (null indeterminate), datagrid .38, accordion .30/.96, list .44, timeline .26+.62·revealed/total, stat .54/.60/.58, sparkline .46, codeblock .46, carousel .26+.62·i/(n−1), imagezoom .42/.88, divider .56, scrollarea .34, split .30, backtotop .12+.88·progress).
3. **Interaction & keyboard** — click/tap/keyboard for each kind at phone and desktop; focus ring computed; roving tabs/radios; select listbox keys/typeahead/outside/Escape; modal Dialog top layer/focus/Escape/backdrop; menu/combobox/tooltip contracts per §12; focus return; no focus traps outside modals; disabled rows skipped.
4. **Portals & themes** — portal exists under `body`, `.wf-pool--selectmenu` family/kind 13, `role=listbox/menu`, themed vars copied, positioned inside viewport and flips/clamps, not in `debug().pools`, torn down on destroy; theme loop over all 8 asserts CSS vars, shader palette (debug/config or rendered pixel probe), theme dock `aria-pressed`, contrast.
5. **Fallback/motion** — block WebGL2: `.wf-css-surface` visible, `.wf-css-fill` tracks state, controls usable, zero console/page errors; context loss/recovery; reduced motion media: no transitions/animations, drops hidden, Launch skipped, state still changes; Launch fill/drain timing unchanged unless owner contract changed.
6. **Contrast** — eight themes × WebGL/CSS, all text-bearing controls/table/card/badge/portal/modal panel/docs pages at 390 and 1280; worst-pixel backdrop sampling after hiding text; ≥4.5:1 normal / ≥3:1 large; text-link/focus contrast; include captions/titles/body within Card/Table and panel text.
7. **No-JS** — JS-disabled context on docs/demo: all authored controls/links/datalist/table content visible and native-usable, static site-index panels visible, dead tab/select hidden, no blocking overlay; JS-required enhancements degrade closed; docs page content readable.
8. **Destroy/restore** — before-init DOM signature snapshot vs after-destroy (tags, attrs, text, child order): wrappers/canvas/announcer/portals/generated ids/drop layers removed; original attributes (including `role`, `aria-*`, `list`, `aria-sort`, `title`, `data-water-state`, value/progress attrs, dialog open state) restored; source lists/datalists restored; observers/listeners/timers zero/no leaks; re-init works; two roots independent.
9. **Docs & demo checks** — build-docs check; every generated page metadata/anchor/link/API table scroller/copy buttons/theme dock; component page module schema; demo fixture single-column at widths 390/768/1280; band count/order/titles/anchors/docs links; site index built from live Tabs+Select on the demo fixture with real anchors and no-JS fallback; **lazy mounting:** below-fold band live sample absent/unmounted at load, present only after scrolling into view, mounted exactly once, `refresh()` yields one new control in same instance/canvas; offscreen pooling still frozen; owner-frozen Launch option `duration === 3300` unchanged; launch page (`/`) auto-plays the launch screen and its entries lead to `/docs/` with no demo behind it; on 1280 px the docs three-column layout (grouped sidebar 3 groups with `aria-current`, article, "On this page" rail, toggle hidden, theme rail right of the content inside the reserved gutter, linked docs footer and `404.html` footer, hero/colophon project links as 44 px targets), on 390 px the phone drawer unchanged (sidebar/rail hidden, toggle visible, drawer opens/closes with focus return, bottom dock); site `sitemap.xml` / internal links contain no demo page; **hover water:** Select trigger + portal option list, Table of contents link, Table, Card, Tabs, Button, Empty state, Data grid, Accordion, List, Timeline, Code block, Carousel, Image with zoom, Scroll area, Resizable split panels and Back to top hover (`hover > 0.7`, `hoverU/V`, energy/steps, running) with `hoverable: true`, leave eases to 0, Progress/Badge/Avatar/Progress ring/Stat/Sparkline/Divider stay 0 with `hoverable: false`.
10. **Roadmap and shipping claims** — run static checks from §11.1; flag any page/README claiming a component shipped while its source/docs/demo/tests are missing.
11. **Password guard (active — Batch 3 registers `password`)** — assert `PRIVATE_INPUT_TYPES` still includes `password`; type a unique sentinel into the real `input[type=password]`; assert the overlay (`.wf-password__drops`) has one drop mask (`.wf-password__drop`) per character and no dot/bullet/asterisk text; assert the sentinel appears nowhere in DOM text, any attribute, ARIA, live regions, console output, `debug()`, state/input event details or snapshot; assert reduced motion still renders static drops; assert paste/delete updates the drop count and the native value owns the data; assert strength bands and word-only `aria-describedby` status.
12. **Console cleanliness** — every browser assertion runs through `check_console()`; any error/pageerror fails.

### 11.3 Resolved baseline status (Batch 1; drift baseline refreshed after the Batch 6 round)

The baseline gaps this design predicted were fixed in Batch 1, and the script is implemented and green:

- **Lazy demo mounting:** every component band (the original 13 included) now uses the §9.4 defer + IntersectionObserver loader. The `library` scenario and the drift demo checks verify the eager-only mount at load (4 pools, 62 bands, 1 mounted) and the 66-control convergence after scrolling, with no duplicate mounts on re-scroll.
- **Roadmap consistency:** the 60 rows equal the stated total, Batch 3’s heading is “(nine)”, Batch 8’s is “(four)”, the stale Batch 1 “(built this round)” label is gone, and the ground rules mark Card display-only and Badge level-settable. The static roadmap checks pass. Batch 4 (kinds 39–46), Batch 5 (kinds 47–54) and Batch 6 (kinds 55–62) are recorded as shipped in §13.1 with their contract rows in §2.1, §3.3, §3.4, §5.3, §5.4, §7 and §11.
- **Drift script implemented:** `tests/verify_style_contract.py` holds the literal contract mirror and is wired as `npm run test:contract`. Recorded full run on the final Batch 6 tree (`verification/contract/report.json`, generated `2026-12-20T14:03:45Z`, copied to `verification/contract/report-batch6-full.json`): **9118 checks · 9118 passed · 0 failed · 0 skipped** — static 202, chromium 2970, firefox 2970, webkit 2976.
- **Engine notes from that run:** WebKit’s engine default skips links in the Tab order (matching `verify_final.py`), so the Card check verifies Tab moves past the anchor to the next focusable and that direct focus paints the same `:focus-visible` ring. The Button’s `--wf-scrim` was raised from 60% to 66% after WebKit’s WebGL2 rendering of the light apple and matcha themes measured 4.25:1 and 4.42:1 on the hero button text; the token table above records the final value.
- **Restructure and hover round (2026-12-20):** the per-browser groups now also include `docslayout` (11 checks: 1440 wider article, 3-column grid, sticky rails, toggle hidden, 1000–1279 single column, phone drawer), `hover` (20 checks: Select trigger and portal option list, Table of contents, Table, Card, Tabs, Button, leave easing, display-only Progress/Badge, CSS fallback and reduced motion) and `demo` (28 checks: the fixture's launch, site index live Tabs+Select covering every page URL, band order and docs links, lazy mounting on scroll on one instance/canvas, single-column 390/768/1280 layout and the 76 px theme-rail gutter), and `contrast` samples the docs pages in light and dark themes (608 checks per browser). The native `close` handlers of Dialog, Drawer and Command palette ignore a stale close event for a reopened dialog (`if (dlg.open) return;`), and the drift `keyboard_focus()` waits 240 ms after Tab so the focus-scroll settles before a portal is opened.
- **Batch 5 round (2026-12-20):** the per-browser groups now cover the eight new kinds (empty state, avatar, progress ring, data grid, accordion, list, timeline, stat tile) in `mount`, `destroy`, `state` and `interaction` (736 / 273 / 510 / 235 checks per browser; WebKit's `interaction` adds 6). `hover` is now 28 checks per browser (was 20): the five new hoverable kinds (Empty state, Data grid, Accordion, List, Timeline) join the pointer tour and avatar, progress ring and stat tile join the display-only loop alongside progress, badge and meter. `contrast` stays at 608 checks per browser (the docs shell at 390 and 1280 in light and dark themes) and `docs` sweeps all sixty generated pages (title, h1, main, overflow, internal links, samples mounted). The data grid keeps its roving-cell keyboard model while an editable cell is focused (arrows, Home/End, PageUp/PageDown and Space navigate or toggle the row; Enter commits, Escape restores) and reports state priority sorted > selected > ready; the stat tile's `getState` returns its level.
- **Batch 6 round (2026-12-20):** the per-browser groups now cover the eight new kinds (Sparkline, Code block, Carousel, Image with zoom, Divider, Scroll area, Resizable split panels, Back to top) in `mount`, `destroy`, `state` and `interaction` (844 / 313 / 586 / 276 checks per browser; WebKit's `interaction` adds 6). `hover` is now 36 checks per browser (was 28): the six new hoverable kinds (Code block, Carousel, Image with zoom, Scroll area, Resizable split panels, Back to top) join the pointer tour and Sparkline and Divider join the display-only loop alongside progress, badge and meter. `contrast` is now 608 checks per browser (was 608) and `docs` sweeps all sixty-eight generated pages (title, h1, main, overflow, internal links, samples mounted).

---

## 12. Batch 1 build plan

**Scope:** eight new controls, in roadmap order: Textarea, Menu, Dialog, Tooltip, Badge, Card, Table, Combobox. **One batch only**; next batch starts only after the owner has seen this one. One batch per round.

### 12.1 Shared groundwork (land before or with the first component)

1. **Numbering and counts:** components `14`–`21`; Launch moves to `22`; manifest pages `19 → 27` (1 demo + 22 component/launch pages + 4 guides); sidebar/links 27; demo live control count `15 → 23` (2 site-index + 21 controls); doc/comment strings (“thirteen controls”, “NINETEEN PAGES”, “Fifteen pools”, tests expecting 15) update atomically. Keep all URLs/slugs stable; Launch URL `/docs/launch/` unchanged.
2. **Kind indices & renderer:** register kinds `textarea:14, menu:15, dialog:16, tooltip:17, badge:18, card:19, table:20, combobox:21`; add `WF_POOL_SIMS` presets and `KIND_INDEX` both in `instance.js` and `water-renderer.js`; add `POOL_FRAG` branches/shape radius/textQuiet/deepAmt for each; portal surfaces reuse kind 13 `.wf-pool--selectmenu` material (no new kind for menupanel/comboboxmenu/tooltipbubble; do not add those names). If a 2D caret/row focus (`uFocusY`) is needed for Textarea/Table/multiline lenses, add one scalar uniform to `POOL_UNIFORMS`, `_syncRendererUniforms`, renderer draw and `POOL_FRAG` with a neutral default; do not add a second canvas or renderer.
3. **Tokens/CSS:** no new palette; use `--wf-w-*`, `--wf-scrim`, existing radii/geometry. Add `.wf-pool--<kind>` layout, `.wf-css-surface--<kind>`, `.wf-css-fill` behaviour, focus ring, scrim where text sits over water, reduced-motion coverage, and portal styles. Dialog's panel is CSS water-token surface + `::backdrop` because it sits above the fixed canvas in the top layer. Tooltip bubble/Menu/Combobox portals use `.wf-pool--selectmenu` family styling and copy theme vars.
4. **Core lifecycle:** update detection for explicit `data-water="<kind>"` first; wrap/setup dispatch; `WF_CONTROL_ATTRS` capture/restore; announcer wiring; `debug()` entries; `destroy()` portal/timer/observer/attribute restoration; portal exclusion from `debug().pools`; `setState`/`getState` branches; event dispatch. Keep plain `<textarea data-water>`, `<button data-water>`, `<input type="checkbox" data-water>`, `<input type="text" data-water>` behaving exactly as today.
5. **Docs:** add 8 `docs/pages/<slug>.mjs` modules using the 10-field schema; update `docs/manifest.mjs`, `docs/templates/component.mjs` only if template extension is unavoidable (prefer no template changes), `docs/pages/api.mjs` state/event/hook rows, `docs/pages/themes.mjs` if needed, `docs/templates/shell.mjs`/sidebar count; regenerate `site/` and run build-docs check. README rows, TypeScript declarations and plain-example specimen are part of DoD.
6. **Demo:** append 8 bands in order before Launch with `NN / LABEL` eyebrows and `pool-<slug>` anchors; add one intro each; doc links; theme dock unaffected. Implement the §9.4 lazy band loader and convert the existing 13 bands to the same pattern (otherwise the drift check remains red); keep single column, no side rail, no code blocks in bands. Live count becomes 23 controls when all bands are mounted.
7. **Tests:** extend `tests/verify_final.py` fixtures/profiles and the existing sections (or a dedicated `batch1` section registered alongside them) for the eight new components across 390 phone and 1280 desktop, both renderers, reduced motion, 8-theme contrast, destroy/restore, no-JS, docs/pages sweep, console clean; update hard-coded counts (`19 pages`, `15 controls`, anchor count, etc.); add `tests/verify_style_contract.py` per §11 when implementing the batch and run both suites in Chromium/Firefox/WebKit. Record report + evidence.
8. **Do not touch:** existing 13 components’ visual contracts unless fixing a regression; Launch timing/anchor-skip/demo-snippet decisions (§9.5); password rule (batch 3).

### 12.2 Component contracts

Each component below lists **Water behaviour**, **Markup**, **Accessibility**, **Docs page**, **Tests** (plus API/state/events). All inherit §3–§8.

#### 12.2.1 Textarea (`textarea`, kind 14, page 14, slug `textarea`)

- **Water behaviour:** tall rounded vessel (existing textarea radius 26px, `min-height: 92px` floor, `rows` increases height) with explicit kind; level `0.20 + 0.72 × clamp(wrappedLines / visibleRows, 0, 1)`, where wrapped lines count each logical line wrapped at the measured content width/characters-per-line (same canvas `measureText` fallback pattern as Field; empty `.20`); rises/falls as text wraps or rows change; caret lens follows the caret's x **and** current line y (add/use `uFocusY` if needed); typing stamps a ripple at the caret; invalid (`aria-invalid`/data invalid hook) uses coral/invalid tint like Field; reduced motion static; CSS fallback `.wf-pool--textarea`/`.wf-css-surface--textarea`/`.wf-css-fill` bottom-up; focus ring and ink scrim same family as Field. Add a WaveSim preset for the taller vessel.
- **Markup:** opt-in `<textarea data-water="textarea" rows="4" id="…" aria-describedby="…"></textarea>` with real `<label for>`; plain `<textarea data-water>` remains Field (regression test). Example:
  ```html
  <label for="log-note">Log note</label>
  <textarea id="log-note" data-water="textarea" rows="4" placeholder="Write the tide note…"></textarea>
  <output for="log-note" data-water-ui>EMPTY · 0 LINES</output>
  ```
- **Accessibility:** native textarea owns focus/value/selection/validation; label + `aria-describedby`; no key handling; invalid via `aria-invalid` and visible state/hint, never colour alone; 44px+ target by height; line-count readout outside capture (`data-water-ui`) and not a live region unless authored; focus ring.
- **API/state/events:** states `empty/filled/invalid`; `setState` string → `.value` + refresh; `getState` returns `.value`; `waterflow:input {value, length, percent, lines}` (line count = logical `\n` lines, while fill uses wrapped lines); `debug().controls` includes `lines`; `aria-invalid` mutation watched.
- **Docs page:** live sample with rows=4, label, hint, readout; What/Use/Not/Options cover opt-in rule, fill math/line wrapping, caret lens, invalid; 2–3 code examples (markup, read/observe lines, setState); API and a11y; related Default Field? `field` is previous component.
- **Tests:** mount plain vs opt-in (old field fixture unchanged), fill growth at empty/short/wrapped/long/value dropped, line count in event and debug, caret lens x/y while moving across wrapped lines, setState/getState, invalid toggle, CSS fallback fill, reduced motion, all 8 themes contrast WebGL/CSS, destroy exact restore (attrs/style/parent), docs/demo lazy mount, console.

#### 12.2.2 Menu (`menu`, kind 15, page 15, slug `menu`)

- **Water behaviour:** trigger is a water pool (kind 15; fill `.34` closed → `.88` open) with press/open splash and focus ring; portal menu panel on first open uses `.wf-pool--selectmenu` family (kind 13) — active row band lens follows hover/keyboard (`uFocus` y fraction; fill `.26 + .68 × active/(n−1)` for n>1, `.26`/single `.55`); open/close ripples; CSS fallback; reduced motion disables transitions/animations.
- **Markup:** real trigger button + real `role="menu"` source list of links/buttons, explicit kind:
  ```html
  <button type="button" id="tide-actions" data-water="menu" aria-haspopup="menu" aria-expanded="false" aria-controls="tide-actions-menu">Tide actions</button>
  <ul id="tide-actions-menu" role="menu" aria-labelledby="tide-actions">
    <li role="none"><a role="menuitem" href="/docs/">Docs</a></li>
    <li role="none"><button type="button" role="menuitem" disabled>Disabled action</button></li>
  </ul>
  ```
  While mounted the library hides the source list (restoring its original hidden state on destroy), builds a body-portalled water panel on first open with the same items, updates trigger `aria-controls`/`aria-expanded`, and keeps links/buttons functional. Excluded from `debug().pools`; panel does not become a second canvas. Closed on outside pointer, Escape, Tab (without trapping), scroll/resize as appropriate; panel flips/clamps.
- **Accessibility:** native trigger button focused/activated with Enter/Space/ArrowDown/ArrowUp; `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; panel `role="menu"` named by trigger; rows `role="menuitem"` (real link/button semantics); disabled rows skipped by Arrow/Home/End, not activatable; Home/End first/last; Enter/Space activates; Escape closes and returns focus to trigger; type-ahead first-letter matching; Tab closes and moves on; focus visible on trigger/rows; no focus trap; no-JS shows source list links/buttons normally.
- **API/state/events:** state `closed/open`; `setState` accepts `true/false/'open'/'closed'`, `getState` boolean; `waterflow:state {state:'open'|'closed', open}`; trigger `aria-expanded` sync, source list hidden/restored.
- **Docs page:** live sample with 2 enabled links + 1 disabled action; options (explicit markup, portal behavior, fill/row lens, placement/flip); code examples (markup, JS open/state, events); API and a11y; note no submenus in batch 1 and source usability without JS.
- **Tests:** pointer open/close + link activation, keyboard open/Arrow/Home/End/Enter/Escape/Tab/type-ahead/disabled skip, active row geometry/fill/portal theme, outside/Escape close/focus return, panel flip/clamp, portal excluded from debug pools and one canvas, no-JS source links visible, reduced motion/CSS fallback, contrast all themes, destroy restores source list hidden state/trigger attrs/removes portal/listeners, docs/demo.

#### 12.2.3 Dialog (`dialog`, kind 16, page 16, slug `dialog`)

- **Water behaviour:** trigger pool (kind 16) fills `.42` closed → `.90` open with splash on open/close; native modal `<dialog>` sits in the browser top layer above the shared WebGL canvas, so the **panel itself** carries a CSS water surface built from `--wf-w-*` tokens (layered gradients/highlight, border radius from the rounded family) and `::backdrop` uses a theme ink scrim; no WebGL pool is attempted above the top layer; reduced motion static; CSS fallback trivially. Trigger stays in page and visible under backdrop.
- **Markup:** real trigger button with explicit kind + real `<dialog>`:
  ```html
  <button type="button" data-water="dialog" aria-haspopup="dialog" aria-expanded="false" aria-controls="tide-dialog">Open dialog</button>
  <dialog id="tide-dialog" aria-labelledby="tide-dialog-title">
    <h2 id="tide-dialog-title">Tide notice</h2>
    <p>…</p>
    <button type="button" data-dialog-close>Close</button>
  </dialog>
  ```
  Library wires trigger click to `showModal()`/`.close()`, syncs `aria-expanded`, missing `aria-controls`/id fixed then restored, closes on Escape (native `close` event sync), backdrop click when `event.target === dialogEl`, and `[data-dialog-close]` buttons; destroy closes a library-opened dialog and restores original open state/attrs. Native `<dialog>` stays in DOM (hidden when closed), no portal clone.
- **Accessibility:** native `<dialog>` + `showModal()` supplies top layer, background inertness and focus containment; do not hand-roll a focus trap or add `aria-modal` manually over native semantics; dialog named by `aria-labelledby`; focus moves inside on open (native first focusable/close button), Escape closes, close/backdrop closes and returns focus to trigger; trigger `aria-expanded`/`aria-haspopup="dialog"` sync; at least 44px close target; panel text contrast all 8 themes; no-JS leaves trigger/closed dialog inert (document JS requirement, content readable if authored `<dialog open>`? do not auto-open).
- **API/state/events:** state `closed/open`; `setState` accepts `true/false/'open'/'closed'`; `getState` boolean; `waterflow:state {state:'open'|'closed', open, source}`; `debug()` reports dialog id/open/percent; panel fill styling uses theme tokens, no canvas above top layer.
- **Docs page:** live sample button + dialog with heading/body/close; call out top-layer CSS-water exception; options (markup, close controls, backdrop click, focus return, timing/browser support); code examples; API; a11y section explaining native focus trap/inert/Escape and destroy behavior.
- **Tests:** native `showModal` opens top-layer modal, focus moves inside/trapped by browser, Escape/backdrop/close button all close, `aria-expanded`/state sync + events, inert/body scroll behavior restored after close, trigger fill transition, panel CSS-water surface + backdrop contrast in all 8 themes/CSS+WebGL run, CSS fallback/reduced motion, destroy closes library-opened dialog and restores original attributes/trigger, no-JS content/trigger not blocking, docs/demo/lazy band/console.

#### 12.2.4 Tooltip (`tooltip`, kind 17, page 17, slug `tooltip`)

- **Water behaviour:** focusable trigger pool (kind 17, constant fill `.48`, subtle focus/water surface); bubble portalled to body on first show using `.wf-pool--selectmenu`/kind 13 family with fill `.62`, alpha/presence + small ring ripple on show and alpha hide; flips above trigger, falls below when no room, clamps horizontally within 8px margins; reduced-motion static; CSS fallback.
- **Markup:** `data-water="tooltip"` on focusable trigger (`button`/`a`) with `aria-describedby` pointing to a real source `role="tooltip"` element; `title` fallback supported when no source is provided:
  ```html
  <button type="button" data-water="tooltip" aria-describedby="tide-tip">Tide info</button>
  <span id="tide-tip" role="tooltip">High tide is at 18:42.</span>
  ```
  Source tooltip stays in DOM (hidden while mounted; restored on destroy) for screen readers/No-JS; library creates the portalled bubble on first show with `role="tooltip"`, copies text, sets trigger `aria-describedby` to the bubble while active (restores original/source semantics on destroy), removes `title` while mounted when using fallback and restores it. Bubble `aria-hidden` never; `pointer-events: none`; never focusable; excluded from `debug().pools`.
- **Accessibility:** real focusable trigger; show on mouse hover + keyboard focus + focus-visible; hide on pointer leave, blur, Escape, scroll/outside pointerdown; never traps focus or steals focus; no interactive content inside tooltip; bubble `role="tooltip"` and trigger described-by it while shown; text is concise supplemental info (essential info must not live only in tooltip); contrast across all themes (text-bearing scrim); focus ring stays on trigger; touch users can show by focusing/tapping the trigger (native focus) and hide on blur; no-JS source content remains readable/visible.
- **API/state/events:** state `hidden/shown`; `setState` accepts `true/false/'shown'/'hidden'`; `getState` `'shown'|'hidden'`; `waterflow:state {state:'shown'|'hidden', open, source}`; `debug()` reports bubble id/open/percent.
- **Docs page:** live sample trigger + source tooltip; options (markup, title fallback, placement/flip, show/hide timing, reduced motion); code examples (markup, API show/hide, events); API; a11y (not for essential info, hover/focus behavior, Escape).
- **Tests:** hover show + focus show, leave/blur/Escape/scroll hide, outside pointerdown hide, `aria-describedby` wiring and source hidden/restored, `title` fallback removal/restore, placement flip above/below and horizontal clamp, focus stays on trigger/no focus trap, portal theme/contrast all themes, CSS fallback/reduced motion, destroy restores source attrs and removes bubble/listeners, no-JS source visible, docs/demo/console.

#### 12.2.5 Badge (`badge`, kind 18, page 18, slug `badge`)

- **Water behaviour:** small water pill (kind 18) whose fill encodes level: `low .32`, `mid .56`, `high .84`; `data-water-level` drives fill/state; optional mutation watch on `data-water-level`; no spill; CSS fallback `.wf-css-surface--badge` + `.wf-css-fill`; subtle hover/ripple not required (display-only); reduced-motion static; text-bearing scrim per §3.5.
- **Markup:** `<span data-water="badge" data-water-level="high">High tide</span>` (explicit kind); missing/invalid level falls back to `mid` and debug reports level; label text is visible readable content. Icon-only/dot badge must carry an accessible `aria-label` or visually hidden text; decorative dot/swatch `aria-hidden`. Do not add a button role unless interactive.
- **Accessibility:** non-interactive status text; water/level never the only signal — readable text/label states level; contrast ≥4.5:1 in all 8 themes; no focus requirement; no pointer target requirement; no live region by default (author can add `role=status` if dynamic announcement needed); 44px rule does not apply.
- **API/state/events:** `setState('low'|'mid'|'high')` validates/throws otherwise; `getState()` returns level; mutation observer updates on `data-water-level` changes; `waterflow:state {state, level, percent}` on non-initial change; `debug()` entry with level/percent. Roadmap ground rule line 30 conflict: the Batch 1 row and tests explicitly require `setState` on Badge — plan treats Badge as level-settable and Card as display-only; fix roadmap wording accordingly.
- **Docs page:** live sample with all three levels or tabs? Keep single column; show one badge plus code for levels; Options table of level → fill (.32/.56/.84), default/mutation; code examples (markup, setState, level mutation); API; a11y note text-not-colour.
- **Tests:** mount/level fills (.32/.56/.84) + state/debug, setState valid/invalid, mutation watch, CSS fallback, reduced motion, 8-theme contrast WebGL/CSS (including text over badge scrim), destroy restores attrs/wrapper, docs/demo/lazy mount/console.

#### 12.2.6 Card (`card`, kind 19, page 19, slug `card`)

- **Water behaviour:** rounded rectangle water pool (kind 19) around a content panel; constant fill `.44`; washed CSS surface + scrim and textQuiet shader branch for readable headings/body; subtle click/pointerdown ripple at pointer (no drag/hover lens required; no cursor pointer); CSS fallback with fill constant; reduced motion disables transitions; no spill. Use rounded-rect shape family (match 24–26px existing rounded pools) and 62% ink scrim (within existing 56–66 scale).
- **Markup:** `<article data-water="card" class="…">` containing real heading, paragraphs and links/buttons; explicit kind; real anchors remain native. Outer wrapper is block/full-width by default; page CSS may place it in a column. No generated close button/title/role; do not make the wrapper focusable or clickable as a button (ripple is decorative; clicks pass to inner content). Keep inner markup first in reading order.
  ```html
  <article data-water="card">
    <h2>Log the tide</h2>
    <p>…</p>
    <a href="/docs/">Read the field guide</a>
  </article>
  ```
- **Accessibility:** semantic `<article>`/heading/paragraph/link structure preserved; links are real keyboard-focusable with focus rings; body/headings at 4.5:1 across all 8 themes over scrim/water; no interactive semantics added to wrapper; no focus target added; generous target for inner links; click ripple does not block selection/clicks; no-JS content fully readable.
- **API/state/events:** display-only — `setState`/`getState` throw (“card has no state”); `data-water-state="ready"` + `--wf-fill=.44`; `debug()` entry state `ready`, percent `.44`; no events; pointerdown ripple only.
- **Docs page:** live sample article with heading/paragraph/link; options (markup, fill constant, ripple, scrim/contrast); code examples; API states display-only; a11y reading order/contrast; use for page sections, not for interactive clickable cards.
- **Tests:** mount/fill `.44`/debug, click ripple doesn't block link focus/activation (keyboard + pointer), inner text/link focus/contrast in all 8 themes WebGL/CSS, CSS fallback, reduced motion, destroy restores article/DOM, no-JS readable, docs/demo/lazy band/console.

#### 12.2.7 Table (`table`, kind 20, page 20, slug `table`)

- **Water behaviour:** rounded pool (kind 20, constant fill `.34`) around a real table; row lens follows hover/focus on `tbody tr` (`uFocus` y-fraction, soft horizontal band); sort click/focus stamps ripple; no reorder animation requirement (reorder DOM rows immediately; reduced motion safe); CSS fallback; horizontal scroll container must not trap the shared canvas; irrelevant offscreen pools freeze.
- **Markup:** `<table data-water="table">` with real `<caption>` or accessible name, `<thead>`/`<tbody>`, `th scope`, and real `<button type="button">` in sortable header cells (buttons are authored; no-JS table remains readable; JS wires sorting). Provide `data-water-sort="number|text|date"` (or equivalent documented hook) on sortable header/button; `aria-sort` on `<th>` toggles `none → ascending → descending` (first click ascending; repeat reverses; other column resets to none). Library may wrap table in a library-owned horizontal scroller inside the pool (like docs `.table-scroll`: `role="region"`, accessible label from caption/`aria-label`, `tabindex="0"`) and MUST remove it on destroy. Sort buttons keep native Enter/Space activation.
  ```html
  <table data-water="table">
    <caption>Tide stations</caption>
    <thead><tr>
      <th scope="col" aria-sort="none"><button type="button" data-water-sort="text">Station</button></th>
      <th scope="col" aria-sort="none"><button type="button" data-water-sort="number">Height (m)</button></th>
    </tr></thead>
    <tbody>…</tbody>
  </table>
  ```
- **Accessibility:** real table semantics + caption/`aria-label`; `aria-sort` only on sorted column (`none/ascending/descending`); sort buttons named and focusable with visible focus; stable sort by numeric/text/date keys with original order tie-break; keyboard activation works; reordering moves actual `<tbody>` rows (screen readers read new order); result announced via polite live region (instance announcer or authored) with column + direction; focus stays on activated sort button; horizontal scroll wrapper keyboard reachable with accessible region name; row lens is decorative; 44px+ header buttons (min 44px hit); text contrast all themes; no-JS table readable (buttons inert, table not hidden); phone width 390 scrolls table internally without page overflow.
- **API/state/events:** display/data-driven — `setState`/`getState` throw (no programmatic sort state in batch 1); `waterflow:sort {column, index, direction, rows}` dispatched on sort; `debug()` entry with rows, headers, activeRow, sortColumn, sortDirection, percent; `data-water-state` `ready`/`sorted`; restore original tbody order and `aria-sort` attributes on destroy.
- **Docs page:** live 4–5 row sample with numeric/text/date columns and caption; options (markup, hook names, sort rules, wrapper/scroller, announcement); code examples (markup, events, styling); API/events; a11y table semantics + aria-sort + phone scroll; note no multi-column sort/selection/data grid in batch 1 (Data grid is batch 5).
- **Tests:** sort each direction across text/number/date columns, `aria-sort` sync, actual `<tbody>` row order, tie stability, keyboard activation/Enter/Space, live announcement text, `waterflow:sort` detail, row lens/focus geometry, header button target/focus ring, phone 390 horizontal scroller with no page overflow + keyboard scroll region, contrast 8 themes, CSS fallback/reduced motion, no-JS table readable, destroy restores original row order/aria-sort/attrs and removes scroller, docs/demo/lazy mount/console.

#### 12.2.8 Combobox (`combobox`, kind 21, page 21, slug `combobox`)

- **Water behaviour:** editable input pool (kind 21) with Field-like level `0.24 + 0.72 × clamp(widest line width / content width, 0, 1)` (length/24 fallback) and caret lens; listbox portal on first open uses `.wf-pool--selectmenu` family/kind 13 with active row lens (`uFocus` y-fraction; fill `.26 + .68 × active/(n−1)` for n>1; no active `.26`/single `.55`); typing stamps ripple at caret; open/select/close ripples; CSS fallback; reduced motion static.
- **Markup:** editable `<input data-water="combobox" list="…">` plus real `<datalist>` with `<option value="…">` entries (and optional label/text); explicit kind so `<input>` is not Field. While mounted the library removes the `list` attribute (native list suppressed; captured and restored on destroy), reads datalist options, sets `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-haspopup="listbox"`, `aria-activedescendant` as appropriate (all captured/restored), and creates a body-portalled water listbox on first open (`role="listbox"` + `role="option"` rows, accessible name from input label, options excluded from `debug().pools`). Focus stays in the input; pointer options must not steal focus (prevent pointerdown default / select on click).
  ```html
  <label for="tide-spot">Spot</label>
  <input id="tide-spot" data-water="combobox" list="tide-spots" autocomplete="off" />
  <datalist id="tide-spots">
    <option value="Lagoon"></option>
    <option value="Reef"></option>
    <option value="Deep channel"></option>
  </datalist>
  ```
- **Accessibility:** real input owning focus/value/typing/selection; `<label for>` or aria-label; `role="combobox"` + `aria-expanded` + `aria-controls` + `aria-autocomplete="list"` + `aria-activedescendant`; ArrowDown/Up open/move active option (disabled/unavailable skipped), Enter commits active, Escape closes (leaving typed text; no focus trap), Tab closes and moves on, typing filters substring (case-insensitive) while open; listbox options `role="option"` with `aria-selected` on active; empty filtered result hides/closes listbox (`aria-expanded=false`, no stale activedescendant); focus stays in input; 44px+ option rows; focus ring on input; no-JS native datalist remains because `list` is untouched until JS mounts.
- **API/state/events:** states `empty/filled/invalid` + open/active exposed via debug/attributes; `setState` string sets `.value` + refreshes fill/closes; `getState` returns `.value`; typing emits `waterflow:input {value, length, percent}`; committing an option updates `.value`, dispatches native bubbling `input` and `change` events, emits `waterflow:state {state:'selected', index, value, label}` and closes; `debug()` includes open/activeIndex/options/total; destroy restores `list` attr, all ARIA attrs, original role if any, removes portal/observers/listeners.
- **Docs page:** live sample input + datalist; options (markup, native list suppression, filter/substring, keyboard/active, commit events, flip/clamp); code examples (markup, events/commit, setState); API; a11y (combobox roles/activedescendant/focus stays in input/no-JS datalist).
- **Tests:** mount/real input + native list suppressed & restored, filter substring/empty, keyboard open/move/Home/End? (specify Arrow/Enter/Escape/Tab per roadmap), active option `aria-activedescendant`/`aria-selected`, input focus stays, pointer selection doesn't blur, commit sets value and dispatches native input+change, listbox geometry/flip/clamp/theme, outside/Escape close, `waterflow:input`/state events, setState/getState/invalid, CSS fallback/reduced motion, 8-theme contrast input+portal, no-JS datalist works, destroy exact restore, docs/demo/lazy band/console.

---

## 13. Roadmap review (`docs/roadmap.md`)

### 13.1 Batches and counts

| Batch | Heading claim | Table rows | Finding |
|---|---|---|---|
| 1 — foundations for page-scale interfaces | 8 (Textarea, Menu, Dialog, Tooltip, Badge, Card, Table, Combobox) | 8 | Count matches; shipped in the Batch 1 implementation (kinds 14–21, docs pages, lazy bands, drift script); the stale “(built this round)” heading label was removed |
| 2 — form and input, part two | 8 | 8 | Count matches; planned |
| 3 — remaining inputs plus calendar and navigation basics | **eight** in heading | **9** (Rating, Tag input, Password field with strength, Calendar, Breadcrumb, Pagination, Stepper, Tree view, Bottom tab bar) | Heading/table mismatch; contains Password field with strength |
| 4 — navigation and overlays | 8 | 8 | Count matches; shipped in the Batch 4 implementation (kinds 39–46, docs pages, lazy bands, plain specimens, drift checks) |
| 5 — feedback and data display | 8 | 8 | Count matches; shipped in the Batch 5 implementation (kinds 47–54, docs pages, lazy bands, plain specimens, drift checks) |
| 6 — data display and layout | 8 | 8 | Count matches; shipped in the Batch 6 implementation (kinds 55–62, docs pages, lazy bands, plain specimens, drift checks) |
| 7 — layout tail and water-only part one | 7 | 7 | Count matches; planned |
| 8 — water-only part two | **five** in heading | **4** (Puddle dialog, Frozen state, Rain layer, Tide chart) | Heading/table mismatch |
| **Total** | **60 candidate components** (line 5) | **60 rows** | Sum of rows equals the stated total; headings for Batch 3 and Batch 8 were wrong |

- **Correction to an earlier draft of this review:** the table was first miscounted as 59 rows; the actual sum is 60 because Batch 3 has nine rows (8+8+9+8+8+8+7+4). The stated total of 60 was right and stays 60.
- Batch 3 lists nine components under an “(eight)” heading: if nine is intended, change the heading to “nine” (done in `docs/roadmap.md`) and keep line 5 at 60. Batch 8 lists four under a “five” heading: change it to “four” (done). Do not silently pad or delete rows to force a count.
- The roadmap says “eight batches of up to eight”; that cap is inconsistent with Batch 3’s nine rows, so it was changed to “up to nine”. The stated total must equal the sum of rows (60).

### 13.2 Statuses

- **Batch 1 is shipped in this tree.** All eight controls exist in `src/` (kinds 14–21), `docs/pages/`, the lazily mounted demo bands, `examples/plain.html`, the TypeScript declarations, README rows and the browser suites. `docs/roadmap.md` no longer carries the stale “(built this round)” label; its heading is “Batch 1 — foundations for page-scale interfaces (eight)”.
- **Batches 1–6 are shipped in this tree** (Batch 2 kinds 22–29, Batch 3 kinds 30–38, Batch 4 kinds 39–46, Batch 5 kinds 47–54, Batch 6 kinds 55–62); **Batches 7–8 remain planned/unbuilt** with no status label (consistent with the roadmap’s build-order wording).
- **Ground-rule wording resolved:** the roadmap now marks Card as display-only without a setter and Badge as level-settable. This matches the implementation: Badge accepts `setState('low'|'mid'|'high')`; Card and Table (sort driven by native clicks) throw on `setState`/`getState`.
- **Every batch ships complete:** sources, CSS fallback/reduced motion, TS declarations, plain-example specimen, README rows, docs page, lazily mounted demo band, tests across Chromium/Firefox/WebKit. The baseline demo bands were migrated to lazy mounting in Batch 1 (§9.4), so the rule holds for the current tree.

### 13.3 Password field location and rule

- **Batch 3**, row “Password field with strength” (roadmap line 75) in “Batch 3 — remaining inputs plus calendar and navigation basics” (heading read “(eight)” when reviewed; corrected to “(nine)” per §13.1). This is consistent with the dedicated “The password rule (batch 3…)” section at lines 156–163; **no batch mismatch**.
- Hard rule (must be preserved verbatim in intent): never mask with dots or asterisks; every typed character is a water drop in a visual overlay over a real `<input type="password">`; the value must never be copied into page text, attributes, ARIA, live regions, console output or `debug()`; drops are visual masks only; assistive technology gets the native input plus strength in words. Strength must not leak characters; tests named in the row plus §11.2 guard.

### 13.4 Cross-batch test contract

Lines 141–152 require every shipped batch to extend `tests/verify_final.py` with eight categories: mount/state, interaction, CSS fallback, reduced motion, theme/contrast, destroy/restore, no-JS, docs/demo. This contract adopts that list verbatim in §10.1 and adds the drift script in §11.

---

## 14. Known gaps and verification status (after Batch 6)

1. **Lazy demo mounting is implemented.** `docs/templates/demo.mjs` marks every component band `data-water-band="lazy" data-lazy`; `demo/demo.js` adds `data-water-defer` before the first `Waterflow.init()` pass and an `IntersectionObserver` (`rootMargin: 96px 0px`) calls `materializeBand()` + `instance.refresh()` when a band approaches the viewport (§9.4). The demo `library` scenario and the drift script record the initial eager-only mount (4 pools, 62 bands, 1 mounted) and the full 66-control convergence after scrolling.
2. **Roadmap inaccuracies resolved.** Batch 3 heading is “(nine)”, Batch 8 is “(four)”, the stated total of 60 equals the 60 rows (an earlier draft of §13 miscounted 59), “up to nine” replaces “up to eight”, the stale Batch 1 “(built this round)” label is gone and the ground rules mark Card as display-only and Badge as level-settable. Details in §13.
3. **Drift check exists and is wired.** `tests/verify_style_contract.py` (`npm run test:contract`) holds the literal contract mirror, runs static assertions plus the Playwright browser sections and writes `verification/contract/report.json`; §11.3 records the resolved baseline status.
4. **Last saved test report is fresh for the Batch 6 tree.** `verification/final/report.json` holds one uninterrupted `python tests/verify_final.py all` run on the final tree (5976.3 s, numbers in §10.2) — **5516 passed, 0 failed, 4 skipped, 69 sections** (generated `2026-12-20T16:32:17Z`); the report is copied to `verification/final/report-batch6-full.json`. Earlier reports are kept only as history: the Batch 5 full run (`report-batch5-full.json`: 5204 passed, 0 failed, 4 skipped, 69 sections, 5134.8 s), the restructure and hover round (`report-restructure-full.json`: 4892 passed, 0 failed, 4 skipped, 69 sections, 4364.2 s), the Batch 4 full run (`report-batch4-full.json`: 5233 passed, 0 failed, 4 skipped, 66 sections), the Batch 3 full run (`report-batch3-full.json`: 4690 passed, 57 failed, 4 skipped), the desktop-polish merged report (`4897 passed, 0 failed, 4 skipped`, `2026-12-19T11:20:15Z`), the Batch 2 report (`4498 passed, 0 failed, 4 skipped`, `2026-12-19T05:34:36Z`) and the `3788 passed, 0 failed, 4 skipped` baseline report (`2026-12-18T07:45:22Z`).
5. **Token-source caveat:** `docs/design-system/waterflow-ui/tokens.css|json` and `MASTER.md` remain generated indigo artifacts and are declined by `OVERRIDES.md`; this contract deliberately uses `src/theme.js` + `src/waterflow.css` + `styles.css` instead. Do not “fix” the library to match the generated palette.
6. **Batch 1 deliverables in this tree:** the eight new controls (kinds 14–21), eight docs pages, eight demo bands on the lazy loader, `examples/plain.html` specimens, TypeScript declarations, README rows, the extended `verify_final.py` sections and `tests/verify_style_contract.py`. No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
7. **Batch 2 deliverables in this tree:** the eight new controls (kinds 22–29: number, code, search, date, time, color, filedrop, range), eight docs pages (`number`, `one-time-code`, `search`, `date-picker`, `time-picker`, `colour-picker`, `file-drop`, `dual-range`), eight demo bands on the lazy loader (the Launch page number is now 30), `examples/plain.html` specimens, TypeScript declarations, README rows, the extended `verify_final.py` sections (145 demo + 116 plain contrast cases, per-kind component exercise, CSS surfaces for all 29 kinds, 31-control destroy/re-init and lazy convergence) and `tests/verify_style_contract.py` (the mount check now ignores library-generated `data-water-ui` parts inside a pool — number step buttons, search clear/meta, colour hex field, file-drop card, range thumbs — while still failing any authored readout pulled into a pool). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
8. **Batch 3 deliverables in this tree:** the nine new controls (kinds 30–38: rating, tag, password, calendar, breadcrumb, pagination, stepper, tree, bottomtabs), nine docs pages (`rating`, `tag-input`, `password-field`, `calendar`, `breadcrumb`, `pagination`, `stepper`, `tree-view`, `bottom-tab-bar`), nine demo bands on the lazy loader (the Launch page number is now 39), `examples/plain.html` specimens, TypeScript declarations, README rows and the generated-DOM list, the extended `verify_final.py` sections (191 demo + 151 plain contrast cases, per-kind component exercise, CSS surfaces for all 38 kinds, the hard password drop-mask guard across all 40 controls' destroy/re-init and lazy convergence) and `tests/verify_style_contract.py` (kinds 30–38 in the static parity checks, per-kind browser sections and the breadcrumb-current contrast probe). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
9. **Desktop polish in this tree:** the docs pages drop the three-zone layout for one full-width single column at every width (article 1180 px max from 1000 px, `.doc-toc { display: none }`, the off-canvas site index drawer is the only index layout and its toggle stays visible on desktop); the eight-theme dock moves from a fixed bottom bar to a 62 px right-edge vertical rail inside a reserved 76 px right gutter (`--dock-reserve: 76px`, `body { padding-right: var(--dock-reserve) }`) from 1000 px on the demo, every docs page and 404 — never covering content — while phones and tablets keep the bottom bar (the demo's `--demo-toast-lift` drops to `0px` via `matchMedia('(min-width: 1000px)')`, and its ResizeObserver callback defers the write through `requestAnimationFrame`); desktop section headings on the demo shrink (`.stage--pool .kit-card__title` `clamp(30px, 2.9vw, 38px)`, `.kit-card__label` 28 px, `.kit-title`/`.intro-title`/`.current-title__*` clamped down); the demo hero carries `.hero-links` (GitHub repository, Author, Email) between the Button hint and `.tide-band`, the colophon carries `.colophon__links--project` and `.colophon__links--site`, every docs page and `404.html` emit `docFooter()` with the project links, and the built site contains no local paths, localhost or Tailscale addresses. Verified on the final tree by `tests/verify_final.py` (`keyboard`, `layout`, `contrast`, `docs`, `pages` re-run in chromium, firefox and webkit, merged into `report.json`; 4897 passed, 0 failed) and `tests/verify_style_contract.py` (static + browser sections, recorded in §11.3). Checked with 11 desktop/phone screenshots (hero, mid-page rail, footer, docs column, docs footer at 1280/1440/390). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`), and the live site is untouched.
10. **Batch 4 deliverables in this tree:** the eight new controls (kinds 39–46: commandpalette, toc, notifications, drawer, popover, alert, skeleton, spinner), eight docs pages (`command-palette`, `table-of-contents`, `notification-centre`, `drawer`, `popover`, `alert-banner`, `skeleton`, `spinner`), eight demo bands on the lazy loader (the Launch page number is now 47; 46 components, 52 manifest pages, 52 sidebar links, 48 demo pools), `examples/plain.html` specimens, TypeScript declarations, README rows, the extended `verify_final.py` sections (mount/state, interaction, CSS fallback, reduced motion, contrast, destroy/re-init and lazy convergence for 48 controls) and `tests/verify_style_contract.py` (kinds 39–46 in the static parity checks, per-kind browser sections and contrast probes). The eight new kinds use the `_applyFillTarget` helper for `--wf-fill` writes. Verified on the final tree by one full `tests/verify_final.py all` run (5233 passed, 0 failed, 4 skipped, 4422.6 s; §10.2) and a full three-engine `tests/verify_style_contract.py` run (7238 checks, 7238 passed, 0 failed, `2026-12-19T16:49:30Z`; §11.3); contrast probes cover 230 demo + 180 plain cases. Checked with 32 screenshots at 390 and 1280 px in Water and Apple (`batch4-<slug>-<vw>-<theme>.png`). Measured on the built tree: demo content column 1180 px and docs article 1116 px at 1280/1440/1920; hero title 161.28 / 181.44 / 200 px. No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
11. **Restructure and hover water (2026-12-20) in this tree:** `/` is the launch page only (launch screen → `/docs/`, hero Dive in → `/docs/`, Documentation link and masthead toggle → `/docs/`; no live demo anywhere in `site/`; demo template kept as `tests/fixtures/demo.html`); docs pages use the three-column shell from 1280 px (grouped sidebar Get started / Components / Resources, wider article, "On this page" rail) and the phone drawer below; component pages carry the eight-section anatomy; the Introduction is written text only. Every hoverable control kind and portal carries the hover water lens (`WF_NO_HOVER_KINDS` = progress, meter, toast, badge, skeleton, spinner); the Dialog, Drawer and Command palette native `close` handlers ignore a stale close event when the dialog has been reopened. Verified on the final tree by one uninterrupted `tests/verify_final.py all` run (4892 passed, 0 failed, 4 skipped, 69 sections, 4364.2 s; §10.2; report copied to `verification/final/report-restructure-full.json`) and a full three-engine `tests/verify_style_contract.py` run (7359 checks, 7359 passed, 0 failed, 2026-12-19T19:32:54Z; §11.3; report copied to `verification/contract/report-restructure-full.json`). Checked with 15 screenshots — the launch overlay, launch page, Introduction and Select component page at 1280/1440/390 plus the hovered Select trigger, Select option list and Table of contents at 1280 (`round-*` in the bunny `screenshots/` folder; reports in `artifacts/restructure-hover-2026-12-20/`). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
12. **Batch 5 deliverables in this tree:** the eight new controls (kinds 47–54: empty, avatar, progressring, datagrid, accordion, list, timeline, stat), eight docs pages (`empty-state`, `avatar`, `progress-ring`, `data-grid`, `accordion`, `list`, `timeline`, `stat-tile`), eight demo bands on the lazy loader (the Launch page number is now 55; 54 components, 60 manifest pages, 63 sidebar links in three groups of 4 / 55 / 4, 54 bands — 53 deferred at load — with 4 eager pools at load and 58 mounted controls after scrolling; `examples/plain.html` carries a specimen for every kind), TypeScript declarations, README rows, the extended `verify_final.py` sections (mount/state, keyboard interaction, CSS fallback, reduced motion, contrast — 262 demo + 203 plain named cases — destroy/re-init and lazy convergence for 58 controls, `pages` at 711 checks and `hover` at 33 checks) and `tests/verify_style_contract.py` (kinds 47–54 in the static parity checks; per-kind `mount`, `destroy`, `state` and `interaction` checks in all three engines; hover water on the five new hoverable kinds; display-only checks for avatar, progress ring and stat tile). Hover water was added to five of the eight new kinds — Empty state, Data grid, Accordion, List and Timeline — while Avatar, Progress ring and Stat tile stay display-only (`WF_NO_HOVER_KINDS` now lists nine kinds: progress, meter, toast, badge, skeleton, spinner, avatar, progressring, stat). Verified on the final tree by one uninterrupted `tests/verify_final.py all` run (5204 passed, 0 failed, 4 skipped, 69 sections, 5134.8 s; §10.2; report copied to `verification/final/report-batch5-full.json`) and a full three-engine `tests/verify_style_contract.py` run (8267 checks, 8267 passed, 0 failed, 0 skipped, `2026-12-20T06:25:13Z`; §11.3; report copied to `verification/contract/report-batch5-full.json`). Checked with 24 screenshots at 1280, 1440 and 390 px in Water (`batch5-<slug>-<vw>.png` for the eight new component pages in the bunny `screenshots/` folder; reports under `artifacts/batch5-2026-12-20/`). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
13. **Batch 6 deliverables in this tree:** the eight new controls (kinds 55–62: sparkline, codeblock, carousel, imagezoom, divider, scrollarea, split, backtotop), eight docs pages (`sparkline`, `code-block`, `carousel`, `image-zoom`, `divider`, `scroll-area`, `split-panels`, `back-to-top`), eight demo bands on the lazy loader (the Launch page number is now 63; 62 components, 68 manifest pages, 71 sidebar links in three groups of 4 / 63 / 4, 62 bands — 61 deferred at load — with 4 eager pools at load and 66 mounted controls after scrolling; `examples/plain.html` carries a specimen for every kind), TypeScript declarations, README rows, the extended `verify_final.py` sections (mount/state, keyboard and pointer interaction, CSS fallback, reduced motion, contrast — 25 demo + 25 plain named cases — destroy/re-init and lazy convergence for 66 controls, `pages` at 807 checks and `hover` at 41 checks) and `tests/verify_style_contract.py` (kinds 55–62 in the static parity checks; per-kind `mount`, `destroy`, `state` and `interaction` checks in all three engines; hover water on the six new hoverable kinds; display-only checks for sparkline and divider). Hover water was added to six of the eight new kinds — Code block, Carousel, Image with zoom, Scroll area, Resizable split panels and Back to top — while Sparkline and Divider stay display-only (`WF_NO_HOVER_KINDS` now lists eleven kinds: progress, meter, toast, badge, skeleton, spinner, avatar, progressring, stat, sparkline, divider). Verified on the final tree by one uninterrupted `tests/verify_final.py all` run (5516 passed, 0 failed, 4 skipped, 69 sections, 5976.3 s; §10.2; report copied to `verification/final/report-batch6-full.json`) and a full three-engine `tests/verify_style_contract.py` run (9118 checks, 9118 passed, 0 failed, 0 skipped, `2026-12-20T14:03:45Z`; §11.3; report copied to `verification/contract/report-batch6-full.json`). Checked with 24 screenshots at 1280, 1440 and 390 px in Water (`batch6-<slug>-<vw>.png` for the eight new component pages in the bunny `screenshots/` folder; reports under `artifacts/batch6-2026-12-20/`). No deployment, npm publish or `package.json` version change was performed (the version stays `0.1.1`).
