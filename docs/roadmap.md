# Waterflow UI component roadmap

This is the build plan for the components beyond the original thirteen controls
(Button, Slider, Switch, Tabs, Progress, Toast, Field, Radios, Disclosure, Meter,
Checkbox, Select, Toggle group) and the Launch screen. It covers the **60
candidate components** in eight batches of up to nine, one batch per round.
Every component ships complete: library source (and shader/renderer branches
where it owns a pool), CSS with a still-water fallback and reduced-motion
handling, TypeScript declarations, a plain-example specimen, README coverage,
its own generated docs page, a lazily mounted full-width demo band, and tests
across Chromium, Firefox and WebKit with the CSS fallback and destroy checks.

## Ground rules for every batch

- **Real HTML first.** Every component keeps a native, focusable element in the
  page; the pool is a thin wrapper (`.wf-pool--<kind>`) and the water is drawn
  by the one shared WebGL2 canvas. Without WebGL2 the CSS still-water surface
  takes over; without JavaScript the native element still works.
- **Portals stay water.** Popup surfaces (menu lists, combobox listboxes,
  tooltips) are portalled to `<body>` and wear the same pool material
  (`.wf-pool--selectmenu` family) so overflow-hidden stages cannot clip them.
  Native modal `<dialog>` sits in the browser top layer above the canvas, so
  its panel carries a CSS water surface built from the same theme tokens.
- **Keyboard, names, state.** Each component exposes its real ARIA semantics
  (`role=menu`, `role=listbox`, `role=tooltip`, `aria-sort`, etc.), visible
  focus rings, 44 px targets, Escape close and return focus where expected.
- **State and events.** New dynamic kinds join `setState` / `getState` where a
  state is meaningful, dispatch `waterflow:state` / `waterflow:input` /
  `waterflow:progress` / `waterflow:sort`, and report themselves in
  `debug().controls`. Display-only kinds (Card) report state without a
  setter; a kind that encodes a settable level (Badge) accepts `setState` for
  that level. Portal pools stay out of `debug().pools` like the Select option
  list.
- **Theme and contrast.** New pool kinds get a branch in `POOL_FRAG`, a
  `KIND_INDEX` entry, a `--wf-fill` hook, theme-token copy for portals, a
  reduced-motion rule, and a place in the contrast probe (text ≥ 4.5:1 in the
  WebGL2 and CSS renderers across all eight themes).
- **Docs and tests.** Each component gets `docs/pages/<slug>.mjs`, a manifest
  entry, a demo band mounted only when it scrolls into view, a plain-example
  panel, README rows, and tests in the browser suite (desktop + phone, WebGL2 +
  CSS fallback, destroy/restore, console clean).

## Batch 1 — foundations for page-scale interfaces (eight)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Textarea** | Opt-in `<textarea data-water="textarea">`: tall rounded vessel whose level tracks wrapped lines against the visible rows, caret lens on the current line, invalid state, `waterflow:input` with line count. Existing `<textarea data-water>` stays a Field so old fixtures do not change. | M | Mount/fill growth/line wrap, caret lens, setState/getState, invalid, CSS fallback, destroy restore, typing contrast. |
| **Menu** | Real trigger button + `role="menu"` source list of real links/buttons. JS hides the source list, portals a water menu panel under the trigger, roving active row lens, Arrow/Home/End/Enter/Escape/Tab, type-ahead, outside close, disabled rows, focus return. Source links stay usable without JS. | L | Open/close pointer + keyboard, link activation, disabled skip, active row geometry/fill, portal theme, outside/Escape close, destroy restores source list, no-JS links visible. |
| **Dialog** | Trigger button + native `<dialog>`: the trigger is a water pool whose fill rises when open; the modal uses the browser top layer for focus trap, inert background and Escape, with a water-token panel and `::backdrop`. Trigger `aria-expanded` syncs with `open`/`close`; close buttons and backdrop click close; destroy restores. | M | Open modal, focus inside, Escape/backdrop/close button, state sync, body scroll/inert unaffected, destroy closes a library-opened dialog and restores attrs. |
| **Tooltip** | Focus/hover trigger with `aria-describedby` pointing at a portalled water bubble; source tooltip stays in the DOM (hidden while mounted) for screen readers and no-JS. Shows on hover/focus, hides on leave/blur/Escape/scroll, flips above/below, never traps focus. | M | Hover + focus show, leave/blur/Escape hide, aria-describedby wiring, placement flip/clamp, title fallback, destroy restores source and attributes. |
| **Badge** | Small water pill (`<span data-water="badge" data-water-level="low|mid|high">`) whose fill encodes a level (0.32 / 0.56 / 0.84) and is settable through `setState('low'|'mid'|'high')`; readable label, optional mutation watch. Not an interactive control. | S | Level fill + state, setState level, CSS fallback, debug entry, destroy restore. |
| **Card** | Content panel (`<article data-water="card">`) wrapped in a rounded water pool with washed surface/scrim, readable headings, text and real links; subtle click ripple; display-only but gives page sections a water-backed container. | S | Mount + fill constant, text contrast, link focus/activation, CSS fallback, destroy restore. |
| **Table** | `<table data-water="table">` in a rounded water pool with row lens following hover/focus; header buttons sort rows (`aria-sort` none/ascending/descending, numeric/text/date keys), reorders real `<tbody>` rows, announces result, `waterflow:sort`; horizontally scrollable on phones; readable without JS. | L | Sort each direction across columns, aria-sort, row reorder, keyboard activation, live announcement, event detail, row lens/focus, CSS fallback, destroy restore, phone overflow. |
| **Combobox** | Editable `<input data-water="combobox" list="...">` + `<datalist>`: native list suppressed while mounted (attribute restored on destroy), parsed options open in a water listbox, substring filter while typing, Arrow/Enter/Escape/Tab, `aria-activedescendant`, focus stays in input, commits value with input/change events. | L | Filter, keyboard active/commit, aria wiring, input/change dispatch, list geometry/flip, outside/Escape close, destroy restores `list`, CSS fallback. |

## Batch 2 — form and input, part two (eight)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Number stepper** | `<input type="number">` flanked by decrement/increment water buttons; level tracks value within min/max; native input stays editable. | S | Step buttons, hold, min/max/step, keyboard, invalid, form value, fallback. |
| **One-time code input** | Row of real single-character inputs in one segmented water channel; auto-advance/backspace/paste; `inputmode=numeric`, autocomplete one-time-code. | M | Typing/paste/backspace/arrows, complete event, paste fill, fallback, a11y group. |
| **Search field** | `<input type="search">` pool with clear button (water pill) and results count/empty hint; Escape clears. | S | Clear button, Escape, native search events, fill, fallback. |
| **Date picker** | Native `<input type="date">` or text input + calendar portal water panel; month navigation, min/max, keyboard grid. | L | Grid keyboard, month nav, commit, aria-dialog, fallback, portal theme. |
| **Time picker** | `<input type="time">` or segmented hour/minute water columns in a portal; steppers and arrow keys. | M | Segment keys, commit, formatting, fallback. |
| **Colour picker** | Native `<input type="color">` swatch pool plus hex field; change events and hex sync; water stays readable. | S | Change events, hex sync, fallback, destroy. |
| **File drop** | Drag-and-drop zone pool that ripples on dragover and fills by file count/size; real `<input type="file">` inside. | M | Drag/drop simulation, file list, keyboard open, fallback. |
| **Dual-thumb range** | Two native range inputs stacked in one channel with active handle lens and range fill between thumbs. | M | Both thumbs, pointer, keyboard, min gap, value event, fallback. |

## Batch 3 — remaining inputs plus calendar and navigation basics (nine)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Rating** | Row of real radio inputs shaped as droplets; checked raises fill and drops a ripple; hover preview. | S | Radios keyboard, clear, hover preview, value event, fallback. |
| **Tag input** | Field pool that fills with chips (real buttons to remove); Enter/comma adds, Backspace removes; live region count. | M | Add/remove, paste split, duplicate guard, keyboard, form value, fallback. |
| **Password field with strength** | **Rule (hard): never mask with dots or asterisks.** A real password input sits underneath; each typed character is rendered as a water drop in an overlay, with a strength pool that fills from weak to strong. The password value must never be copied into page text, data attributes, ARIA, live regions or debug output; drops are visual masks only. `aria-describedby` reports strength in words, not characters. | L | Overlay drop count created/destroyed, value never in DOM text/attrs/debug, paste/delete, strength bands, keyboard, a11y, CSS fallback. |
| **Calendar** | Standalone month grid (not attached to an input) in a water pool; arrow-key grid roving tabindex, today/selected markers, month nav; real buttons. | M | Grid keys, month nav, selection event, aria grid, fallback. |
| **Breadcrumb** | `<nav aria-label="Breadcrumb"><ol>` of real links; water lens follows the current page item; truncation on phones keeps current visible. | S | Semantics, current item, focus, phone wrap, no-JS, fallback. |
| **Pagination** | Native links prev/page/next with current page pool; ellipsis logic; keyboard unchanged (links). | S | Current aria-current, links navigate, ellipsis, phone fit, no-JS, fallback. |
| **Stepper (wizard steps)** | Ordered steps with real buttons/links; completed/current/upcoming fill levels and lens; optional panel switching. | M | Step state machine, aria-current/disabled, keyboard, events, fallback. |
| **Tree view** | `role="tree"` of `role="treeitem"` with disclosure controls, arrow keys, roving tabindex, selection lens. | L | All tree keyboard patterns, expand/collapse, a11y, fallback. |
| **Bottom tab bar** | Fixed thumb-reachable `role="tablist"`/navigation bar on phones using tabs pool; respects safe-area inset; real links/tabs. | M | Fixed placement/safe area, tab semantics, links, orientation, fallback. |

## Batch 4 — navigation and overlays (eight)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Command palette** | Dialog + combobox/water listbox combined for Ctrl/Cmd+K site search; filtered results, arrow/enter, real anchors. | L | Shortcut open/close, filter, active row, navigation, focus trap, fallback. |
| **Table of contents** | Sticky in-page nav list with active-section lens updates on scroll (IntersectionObserver), real anchor links. | M | Active tracking, anchors, sticky/phone, no-JS, fallback. |
| **Notification centre** | Bell button pool with count badge + portal list of notifications (read/unread levels, dismiss buttons, live region). | M | Bell badge, open/close, mark read/dismiss, empty state, events, fallback. |
| **Drawer / sheet** | Edge/inline sheet with focus trap, scrim, Escape, return focus; CSS water surface like Dialog, optional native `<dialog>` mode on phones. | L | Open/close variants, scrim, focus trap, Escape, return focus, fallback. |
| **Popover** | Anchored portal water panel (reuse menu panel engine) with focusable content, click/focus trigger, outside/Escape close, flip. | M | Placement/flip, focus, outside/Escape, aria-expanded/controls, destroy. |
| **Alert banner** | `role=alert`/`status` banner pool with level tint and dismiss button; page-level stack layout. | S | Role live, dismiss, levels, contrast, fallback. |
| **Skeleton loader** | Placeholder blocks in a water pool with gentle CSS shimmer (reduced-motion off); `aria-hidden=true`, container `aria-busy`. | S | Busy/aria-hidden, motion off, fallback, destroy. |
| **Spinner** | Indeterminate ring/arc pool using progress pool animation; `role=progressbar` with accessible label, reduced-motion falls back to static. | S | Indeterminate animation, label, reduced motion, fallback. |

## Batch 5 — feedback and data display (eight)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Empty state** | Centered illustration-free water basin with a headline, body and a real action link/button; pool low fill. | S | Content/a11y, action focus, fallback, destroy. |
| **Avatar** | Initials or image inside a circular pool; presence dot level; image alt or `aria-hidden` decoration. | S | Circular pool, image/initials, presence levels, fallback. |
| **Progress ring** | Native progress drawn as a ring (`role=progressbar`) with CSS conic + WebGL circular pool branch; indeterminate spin option. | M | Value/aria, ring geometry, indeterminate, reduced motion, fallback. |
| **Data grid** | Editable/selectable grid over the Table sort engine: row selection checkboxes, sticky header, cell focus, keyboard grid, `aria-rowcount`/`aria-colcount`, horizontal scroll. | L | Sort + select + keyboard grid, sticky, selection events, fallback, phone scroll. |
| **Accordion (multi-open)** | Disclosure group of buttons + panels; each open pours its own pool; Arrow keys between headers; multiple may open. | M | Multi-open, keyboard, aria-expanded/controls, events, no-JS panels, fallback. |
| **List** | `role="list"` of interactive list rows in one water pool; row lens tracks hover/focus, trailing meta/badges; links work. | M | Row lens, links/buttons, current/selected, a11y, fallback. |
| **Timeline** | Ordered events along a vertical water channel with date markers and per-event fill; semantic `<ol>` with `<time>`. | M | Structure/time semantics, scroll reveal, focus, fallback. |
| **Stat tile** | KPI tile pool with big value, delta and sparkline; positive/negative tint levels but readable text. | S | Value/aria, delta sign, contrast, fallback. |

## Batch 6 — data display and layout (eight)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Sparkline / chart** | Accessible SVG chart (line/bars) inside a water card with table fallback or `aria-describedby` summary; optional animated draw (reduced-motion off). | M | SVG role/img + summary, data points, motion off, fallback, theme. |
| **Code block** | `<pre><code>` in a water card with copy button (reuses docs copy behaviour), optional line numbers, wraps on phones. | S | Copy button feedback, keyboard, horizontal scroll, contrast, fallback. |
| **Carousel** | Scroll-snap track of slides with real buttons/dots, prev/next, keyboard, touch swipe, reduced-motion instant jump. | L | Prev/next/dots, keyboard, swipe, loop boundaries, aria-roledescription, fallback. |
| **Image with zoom** | Real `<img>` in a water frame with click-to-zoom lightbox/dialog and pinch/double-tap; alt text preserved. | M | Zoom open/close, Escape, focus return, alt text, reduced motion, fallback. |
| **Divider** | Horizontal rule with a water meniscus line/pool ripple; `role=separator`; label variant. | S | Separator role, label, theme, fallback. |
| **Scroll area** | Scrollable panel with styled scrollbar and edge water sheen; native scrolling and keyboard preserved. | M | Overflow scroll, keyboard/focus, phone touch, no custom hijack, fallback. |
| **Resizable split panels** | Two panels with draggable `role=separator` handle (arrow-key resizing, aria-valuenow) and a water seam pool at the divider. | L | Pointer drag, keyboard arrows, aria values, min sizes, fallback. |
| **Back to top** | Fixed circular water button appears after scroll threshold, fills with scroll progress, smooth/instant scroll respecting reduced motion. | S | Threshold show/hide, scroll progress fill, click scrolls, keyboard, reduced motion, fallback. |

## Batch 7 — layout tail and water-only part one (seven)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Sticky header** | Sticky page header pool that condenses on scroll (`.wf-sticky--condensed`), real nav links, skip-link intact. | M | Sticky position, condense threshold, focus, phone, fallback. |
| **Wave divider** | Decorative SVG/CSS wave band between sections, reduced-motion static; `aria-hidden`. | S | Decorative aria-hidden, static reduced motion, theme tokens, no overflow. |
| **Water-level gauge** | Vertical tank gauge (`role=meter`) with tick marks and numeric readout; native `<meter>` or ARIA meter; level and zone. | M | Value/zone, vertical orientation, aria, fallback. |
| **Bubble loader** | Decorative bubble stream loader with `aria-hidden` + visually hidden "Loading"; CSS/WebGL bubble particles, stops with reduced motion. | S | Busy/status text, motion off, fallback. |
| **Drip tooltip** | Tooltip variant where the bubble forms from a falling drop; same aria-describedby semantics as Tooltip; reduced-motion goes straight to static. | S | Show/hide, reduced motion instant, placement, a11y, fallback. |
| **Fountain menu** | Menu variant whose panel ripples outward from the trigger; same keyboard/links rules as Menu. | M | Open/keyboard/link, ripple reduced motion, portal position, fallback. |
| **Stream list** | List variant with a continuous flow ribbon behind rows; same list keyboard/link rules as List. | M | Row lens/flow, links, a11y, reduced motion, fallback. |

## Batch 8 — water-only part two (four)

| Component | What it does in Waterflow terms | Effort | Tests |
|---|---|---|---|
| **Puddle dialog** | Dialog variant whose backdrop/panel spreads like a puddle; native `<dialog>` semantics; reduced-motion instant. | M | Modal semantics, focus, Escape, motion off, fallback. |
| **Frozen (disabled) state** | Shared visual treatment (`data-water-frozen`, `aria-disabled`) for any control: ice surface, no ripples, pointer events blocked while focusable/disabled semantics stay correct. | S | Disabled interactions blocked, aria-disabled, visual state, restore, all kinds. |
| **Rain layer** | Page/hero decorative rain layer that respects reduced motion and pauses offscreen; `aria-hidden`. | M | aria-hidden, pause offscreen, reduced motion, perf, destroy. |
| **Tide chart** | Time-series chart with tide curve + high/low markers, accessible summary/table fallback; SVG + water card. | L | Data render, summary/table, keyboard/reading, theme, fallback. |

## Cross-batch test contract

Every shipped batch extends `tests/verify_final.py` with:

1. **Mount & state** — the real element keeps its tag/semantics, pool wrapper/kind/theme, debug entry, state helpers where applicable.
2. **Interaction** — pointer and keyboard paths at 390 px phone and 1280 px desktop, with focus rings and return focus.
3. **CSS fallback** — no-WebGL2 run shows the `.wf-css-surface`, keeps controls usable, zero console errors.
4. **Reduced motion** — transitions/animations disabled, state still changes, controls work.
5. **Theme & contrast** — all eight presets, text at or above 4.5:1 in WebGL2 and CSS; portal surfaces themed.
6. **Destroy/restore** — wrappers, portal DOM, listeners, timers and renderer pools removed; original attributes/listeners restored.
7. **No-JS** — real controls and links remain visible and usable where the markup allows.
8. **Docs & demo** — generated page metadata/content, lazy demo band mounts on scroll into view, page sweep and link crawl stay green.

## The password rule (batch 3, stored here so it is never lost)

The Password field must **not** mask with dots or asterisks. Every typed
character is shown to sighted users as a water drop drawn in a visual overlay
while the real `<input type="password">` stays underneath and owns the value.
The value must never be written into page text, attributes, ARIA, live regions,
console output or `debug()`; drops are a visual mask only. Assistive technology
gets the native password input plus a strength description in words.
