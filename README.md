<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="brand/lockup-light.svg">
  <img src="brand/lockup-light.svg" alt="Waterflow UI" width="360" height="72">
</picture>

# waterflow-ui

Water as an interface material. Waterflow UI is a small, zero-dependency component
library: forty-six real, accessible HTML controls — **button, slider, switch,
tabs, progress, toast, field, radios, disclosure, meter, checkbox, select,
toggle group, textarea, menu, dialog, tooltip, badge, card, table, combobox,
number stepper, one-time code, search, date picker, time picker, colour
picker, file drop, dual-thumb range, rating, tag input, password field,
calendar, breadcrumb, pagination, stepper, tree view, bottom tab bar,
command palette, table of contents, notification centre, drawer, popover,
alert banner, skeleton loader, spinner** — each sitting in a shallow
pool whose surface bends a live snapshot of the page behind it, ripples when
touched and settles when left alone. It also ships a reusable full-viewport
**launch screen** (`Waterflow.launch()`) that liquefies and drains away to reveal
the page.

With thanks to [LiquidGlass](https://liquidglass.onemorethink.dev/) — an early
reference for material-led interface components. Here the material is **water**:
it moves, sloshes, spills and settles, and the progress vessel fills from the
left like a tide coming in.

- **Real controls.** Every component is a native `<button>`, `<input>`
  (text, number, search, checkbox, radio, range, date, time, colour, file),
  `<select>`, `<textarea>`, `<dialog>`, `<table>`, `<progress>`, `<meter>`,
  `<output>` or an ARIA widget (`tablist`, `progressbar`, `radiogroup`, `group`
  of `aria-pressed` buttons, `menu`, `combobox` + `listbox`, `tooltip`, `grid`,
  `tree`, code, range and tag groups); keyboard, form and screen-reader behaviour stay intact — no
  fake divs replace the real element. Usage is declarative: add `data-water` and
  the library mounts the water around it (explicit `data-water="…"` opts into
  the kinds that share a tag with another component — `checkbox`, `textarea`,
  `menu`, `dialog`, `tooltip`, `badge`, `card`, `table`, `combobox`, `number`,
  `code`, `search`, `date`, `time`, `color`, `filedrop`, `range`, `rating`,
  `tag`, `password`, `calendar`, `breadcrumb`, `pagination`, `stepper`, `tree`,
  `bottomtabs`, `commandpalette`, `toc`, `notifications`, `drawer`, `popover`,
  `alert`, `skeleton`, `spinner`; a bare `<input type="checkbox" data-water>` stays a Switch and a plain
  `<textarea data-water>` stays a Field).
- **Never stuck.** WebGL2 renders the water. When WebGL2 is unavailable, when
  `prefers-reduced-motion: reduce` is set, when the page snapshot fails, or when
  the GL context is lost, a CSS still-water fallback takes over automatically
  and every control keeps working in all of those modes.
- **A launch screen included.** `Waterflow.launch()` builds a full-viewport
  water sheet, a real launch button and title/copy; pressing it fills the pool,
  shows the Button's own spill for about 500 ms while its host stays intact,
  then drains the whole screen in uneven vertical columns — narrow columns clear
  first, so the edge breaks into ragged fingers, while rivulets and single drops
  run ahead with thin trails that clear last — then removes itself and moves
  focus to the page. It works on the ES module and plain-script builds, needs no
  `init()`, supports a declarative `data-water-launch` element, and is skipped
  under reduced motion.
- **Eight themes.** Juice-and-water palettes — **water**, **orange**, **grape**,
  **apple**, **berry**, **matcha**, **rose**, **midnight** — recolour the shaders,
  the CSS fallback, focus rings and accent text; or pass any hex colour. Labels
  over pools are measured for WCAG AA contrast in every theme and mode.
- **No framework, no build step, no runtime dependencies.** One ES module
  (`dist/waterflow.js`), one stylesheet (`dist/waterflow.css`), TypeScript
  declarations (`dist/waterflow.d.ts`), and a UMD build
  (`dist/waterflow.global.js` — global, CommonJS or AMD) for pages without
  modules or a bundler.

**Status:** version 0.1.1.

**Live demo:** <https://waterflowui.loc.cc/> — the documentation site: the
all-components demo on `/` (the library launch screen on every visit, then the
**site index** built from the library's own Tabs and Select, an introduction,
forty-six live controls on preview cards whose titles open their pages, launch
replay and the eight-theme dock — no code blocks). **Documentation** lives under
<https://waterflowui.loc.cc/docs/>: four guides
([getting started](https://waterflowui.loc.cc/docs/),
[themes](https://waterflowui.loc.cc/docs/themes/),
[API](https://waterflowui.loc.cc/docs/api/),
[browser support](https://waterflowui.loc.cc/docs/browser-support/)) and one
page per control plus the launch screen
(<https://waterflowui.loc.cc/docs/button/> …
<https://waterflowui.loc.cc/docs/launch/>) with a live sample, what it does,
options, markup, API and accessibility notes. Plain consumer example:
<https://waterflowui.loc.cc/examples/plain.html>.

## Install

### With a bundler (npm)

```sh
npm install waterflow-ui
```

```js
import Waterflow from 'waterflow-ui';
import 'waterflow-ui/waterflow.css';
```

`package.json` declares `exports` (`.` → ES module + types, `./waterflow.css`,
`./waterflow.min.css`, `./waterflow.min.js`, `./style.css`, `./package.json`),
`main`, `module`, `browser`, `types`, `style`, `sideEffects` (the CSS and the JS
builds) and `unpkg`/`jsdelivr` → `dist/waterflow.global.js`.

### Without a bundler (ES module)

Copy `dist/waterflow.js` and `dist/waterflow.css` next to your page and load
them directly (ES modules need HTTP(S), not `file://`):

```html
<link rel="stylesheet" href="dist/waterflow.css" />
<script type="module" src="dist/waterflow.js"></script>
```

`dist/waterflow.d.ts` describes the whole API for TypeScript editors.

### Plain `<script>` tag (no modules, no bundler)

```html
<link rel="stylesheet" href="dist/waterflow.css" />
<script src="dist/waterflow.global.js"></script>
<script>
  // window.Waterflow = { init, getInstances, launch, version }
  var wf = Waterflow.init({ root: '#page' });
</script>
```

`dist/waterflow.global.js` is the same library wrapped in a UMD wrapper: under
AMD (`define`) it registers the factory, under CommonJS (`module.exports`) it
exports the API, and otherwise it assigns `globalThis.Waterflow`. Omitting the
inline `init()` also works: the script auto-mounts every `[data-water]` control
on `DOMContentLoaded` (or after a 100 ms fallback). The global is also declared
in `dist/waterflow.d.ts` (`interface Window { Waterflow: … }`).

### Server-side rendering (Node, SSR frameworks)

Importing the ES module where `window` and `document` do not exist is safe: it
has no side effects and never throws (auto-mount only runs in a browser).
Calling `init()` or `launch()` without a DOM throws a descriptive error —
`Waterflow.init requires a browser DOM (document is not available in this
environment)` / `Waterflow.launch requires a browser DOM (document is not
available in this environment)` — so render the markup on the server and call
them from a client-only hook (`useEffect`, `onMounted`, …). The plain-script
build can also be evaluated in a DOM-less context; it only touches the DOM when
`init()` or `launch()` runs.

## Compatibility

| How you use it | Status | How it was checked |
| --- | --- | --- |
| ES module in the browser (`type="module"`) | Supported | demo, plain example and fixtures in Chromium, Firefox and WebKit |
| Plain `<script>` tag (`dist/waterflow.global.js`) | Supported; UMD wrapper (AMD `define`, CommonJS `module.exports`, otherwise `globalThis.Waterflow`) | `tests/fixtures/global.html` in all three engines: `window.Waterflow`, explicit init, theme attr → pools, click → fill → spill, `destroy()` leaf-clean; `scripts/build.mjs` and `scripts/verify-package.mjs` evaluate the AMD and CommonJS branches in `vm` |
| Launch screen (`Waterflow.launch()`) | Supported; needs no `init()`. Its start control is the library's own Button component (the same `[data-water]` button as `#dive-button`), driven by a private instance the launch creates and destroys itself | `gate` section in all three engines: demo launch on phone and desktop, `tests/fixtures/launch-standalone.html` (ES module without `init()`), `tests/fixtures/launch-global.html` (plain-script declarative mount), no-WebGL2 CSS fallback, reduced motion, JavaScript disabled and a blocked module script; the launch control is asserted to be the library Button component (same pool markup, labels, announcer, computed styling and fill/spill behaviour, while `#dive-button` is checked unchanged) |
| Bundler (`import 'waterflow-ui'`) | Supported | Tarball packed with `npm pack` and bundled with **esbuild 0.28.2, Rollup 5.0.0, Vite 8.4.4 and webpack 5.113.0** in a throwaway folder outside the package; each bundle loaded in Chromium — version, one pool per control, shared canvas, CSS rules, WebGL2 mode and a live Button fill all intact (`verification/bundler-smoke/report.json`). Also `exports` / `main` / `module` / `browser` / `types` / `sideEffects` fields + Node self-reference `import('waterflow-ui')` |
| SSR / Node import | Import is side-effect free and safe; `init()` and `launch()` throw clearly without a DOM | `node scripts/verify-package.mjs`: imports `dist/waterflow.js` with no DOM, asserts the `init()` and `launch()` errors, evaluates `dist/waterflow.global.js` in a DOM-less `vm` context |
| npm tarball | 15 files: `package.json`, `README.md`, `LICENSE`, `dist/waterflow.js`, `dist/waterflow.min.js`, `dist/waterflow.global.js`, `dist/waterflow.global.min.js`, `dist/waterflow.css`, `dist/waterflow.min.css`, `dist/waterflow.d.ts`, `brand/mark.svg`, `brand/mark-mono.svg`, `brand/favicon.svg`, `brand/lockup-light.svg`, `brand/lockup-dark.svg` | `npm pack --dry-run --json` inside `verify-package.mjs` |
| `destroy()` | Removes canvas, pools, announcer, listeners, observers, timers and inline theme variables; restores original DOM | library fixtures (bare, two-root, demo, components, lab, theme), the global-script fixture and the launch screen |

Limits, plainly:

- **The launch overlay is fixed to the viewport.** `launch()` always builds its
  own full-screen dialog; draining a custom element or part of a page is
  deliberately not supported.
- **`init()` is browser-only.** SSR output is plain HTML that hydrates and mounts
  on the client.
- **Snapshot capture is DOM-based**, not a pixel screenshot; see
  [What the snapshot captures](#what-the-snapshot-captures--and-what-it-does-not)
  for exclusions and the texture-size / ~4.6 MP cap.
- **No real device or screen reader.** Testing ran in headless Chromium, Firefox
  and WebKit, with software WebGL2 and one desktop GPU — see
  [Browser support](#browser-support).

## Quick start

Five lines of markup, zero JavaScript calls:

```html
<link rel="stylesheet" href="dist/waterflow.css" />
<button type="button" data-water>Dive in</button>
<input type="range" data-water min="0" max="100" value="40" aria-label="Strength" />
<script type="module" src="dist/waterflow.js"></script>
```

On load the module finds every `[data-water]` control, wraps it in a
`.wf-pool`, and mounts one shared WebGL2 canvas per **capture root** — the
nearest `[data-water-root]` ancestor, or `<body>` if there is none. To pass
options or control the timing, import the module and call `init()` from your own
module script (it runs before the auto-mount):

```js
import Waterflow from './dist/waterflow.js';

const wf = Waterflow.init({
  root: '#page',          // element or selector to snapshot (default: <body>)
  theme: 'water',         // 'water' | 'orange' | 'grape' | 'apple' | 'berry' | 'matcha' | 'rose' | 'midnight' | '#rrggbb' | { base, ... }
  loadingMs: 1600,        // button fill duration
  successMs: 2000,        // spill duration
  toastMs: 3200,          // default toast auto-hide (0 = stays until dismissed)
  toastDrops: 5,          // drops per toast arrival, clamped 1–12 (1 = one centred drop)
  toastSpeed: 1,          // arrival speed multiplier, clamped 0.25–3 (1 = 500 ms timeline)
});
```

`init()` is idempotent per root: calling it again returns the same instance.
To theme declaratively without JavaScript, add `data-water-theme="orange"` to
your capture root (or `<body>`), or to a single `[data-water]` control — see
[Themes](#themes).

The launch screen is a separate one-call entry point — no `init()` required:

```js
import Waterflow from './dist/waterflow.js';

Waterflow.launch({
  title: 'Water', accent: 'flow',
  text: 'The water drains down the screen and the page opens.',
  buttonLabel: 'Tap to launch',
  theme: 'water',
  duration: 3300,       // drain phase in ms after the 520 ms fill (default)
  once: false,          // true = show once per browser (localStorage)
  onFinish: ({ reason, mode }) => console.log('launched', reason, mode),
});
```

See [Launch screen](#launch-screen) for every option, the controller, the
declarative `data-water-launch` element and the event.

## Components

All forty-six are detected from the real element and its role/tag, with
explicit opt-ins where one tag serves several components: `data-water="checkbox"`
(a bare `<input type="checkbox" data-water>` stays a Switch),
`data-water="textarea"` (a plain `<textarea data-water>` stays the single-line
Field), `data-water="menu"`/`"dialog"`/`"tooltip"` on a button (or a link for
tooltip), `data-water="badge"`/`"card"`/`"table"`/`"combobox"`, the Batch 2
kinds `data-water="number"`/`"code"`/`"search"`/`"date"`/`"time"`/`"color"`/
`"filedrop"`/`"range"`, the Batch 3 kinds `data-water="rating"`/`"tag"`/
`"password"`/`"calendar"`/`"breadcrumb"`/`"pagination"`/`"stepper"`/`"tree"`/
`"bottomtabs"`, and the Batch 4 kinds `data-water="commandpalette"`/`"toc"`/
`"notifications"`/`"drawer"`/`"popover"`/`"alert"`/`"skeleton"`/`"spinner"`
(`commandpalette`, `drawer` and `popover` opt in on a `<button>` and `toc` on a
`<nav>`; the other five mount on any `[data-water]` host). There is no
`data-water="swim"` style kind option.

| Component | Real element | State attribute on control + pool | Event on the control (bubbles) |
| --- | --- | --- | --- |
| Button | `<button data-water>` (no `aria-expanded`) | `data-water-state="idle\|loading\|success"` | `waterflow:state` `{state, progress}` |
| Slider | `<input type="range" data-water>` | `--p` (0..1) on the pool | `waterflow:input` `{value, percent}` |
| Switch | `<input type="checkbox" data-water>` | `data-water-state="off\|on"` | `waterflow:state` `{state, checked}` |
| Tabs | `[role="tablist"][data-water]` with `[role="tab"]` children | selection in `aria-selected` / `hidden` | `waterflow:state` `{state:'selected', index, tabId, panelId}` |
| Progress | `<progress data-water>` or `[role="progressbar"][data-water]` | `data-water-state="filling\|full\|indeterminate"` | `waterflow:progress` `{value, min, max, percent, indeterminate}` |
| Toast | `<output data-water>` (or `[role="status"]` / `[aria-live="polite"]`) | `data-water-state="hidden\|shown"` | `waterflow:state` `{state:'shown'\|'hidden', message}` |
| Field | `<input type="text\|search\|email\|password\|tel\|url\|number" data-water>` or `<textarea data-water>` | `data-water-state="empty\|filled\|invalid"`, `--wf-fill` | `waterflow:input` `{value, length, percent}` |
| Radios | `[role="radiogroup"][data-water]` with native `<input type="radio">` inside `<label>`s | checked input + indicator geometry in `--wf-radio-x`/`-w`/`-o` | `waterflow:state` `{state:'selected', index, value, optionId, name}` |
| Disclosure | `<button data-water aria-expanded aria-controls="…">` | `data-water-state="closed\|open"`, `aria-expanded` | `waterflow:state` `{state:'open'\|'closed', expanded}` |
| Meter | `<meter data-water>` | `data-water-state="optimum\|suboptimum\|poor"` (zone), `--wf-fill` | `waterflow:progress` `{value, min, max, percent, indeterminate:false, zone, low, high, optimum}` |
| Checkbox | `<input type="checkbox" data-water="checkbox">` | `data-water-state="off\|mixed\|on"`, `--wf-fill`, `--wf-check`, `--wf-mixed` | `waterflow:state` `{state:'off'\|'mixed'\|'on', checked, indeterminate}` |
| Select | `<select data-water>` (single-select) | `data-water-state="selected"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `--wf-fill` | `waterflow:state` `{state:'selected', index, value, optionId, label}` |
| Toggle group | `[role="group"][data-water]` with `<button type="button" aria-pressed>` children | `aria-pressed` per button; `data-water-state="on\|off"` and `--wf-fill` on group + pool | `waterflow:state` `{state:'on'\|'off', index, active, value, pressed, count}` |
| Textarea | `<textarea data-water="textarea">` | `data-water-state="empty\|filled\|invalid"`, `--wf-fill`, caret lens in pool | `waterflow:input` `{value, length, percent, lines}` |
| Menu | `<button data-water="menu" aria-controls="…">` + `[role="menu"]` source list | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-activedescendant` | `waterflow:state` `{state:'open'\|'closed', open, source}` |
| Dialog | `<button data-water="dialog" aria-controls="…">` + native `<dialog>` | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`; `data-water-dialog` on the dialog | `waterflow:state` `{state:'open'\|'closed', open, source}` |
| Tooltip | `<button\|a data-water="tooltip" aria-describedby="…">` + `[role="tooltip"]` source (or `title`) | `data-water-state="hidden\|shown"`, `aria-describedby`, `title` | `waterflow:state` `{state:'shown'\|'hidden', open, source}` |
| Badge | any element with `data-water="badge" data-water-level="low\|mid\|high"` | `data-water-state="low\|mid\|high"`, `--wf-fill` 0.32/0.56/0.84 | `waterflow:state` `{state, level, percent}` (level changes only) |
| Card | any element with `data-water="card"` | `data-water-state="ready"`, `--wf-fill` 0.44 | — none |
| Table | `<table data-water="table">` with `<th><button data-water-sort="text\|number\|date">` in `<thead>` | `data-water-state="ready\|sorted"`, `aria-sort` on `<th>`, `.wf-table__scroller` region | `waterflow:sort` `{column, index, direction, rows}` |
| Combobox | `<input type="text" data-water="combobox" list="…">` + `<datalist>` | `data-water-state="empty\|filled\|invalid"`, `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `--wf-fill` | `waterflow:state` `{state:'selected', index, value, label}`; `waterflow:input` `{value, length, percent}` |
| Number stepper | `<input type="number" data-water="number" min max step>`; library inserts two step buttons | `data-water-state="empty\|filled\|invalid"`, `--wf-fill` 0.16–0.92, buttons disabled at bounds | `waterflow:input` `{value, number, min, max, step, percent}`; `waterflow:state` `{state, value, percent}` |
| One-time code | `[data-water="code"]` group of single-character `<input>` cells (`data-water-pattern="numeric"` optional) | `data-water-state="empty\|filled\|complete\|invalid"`, `data-water-complete="true"`, `--wf-fill` 0.22–0.92 | `waterflow:input` `{value, length, filled, total, percent, activeIndex}`; `waterflow:state`; `waterflow:complete` `{value, length}` |
| Search | `<input type="search" data-water="search" data-water-results="#list">` | `data-water-state="empty\|filled\|invalid"`, `data-water-has-results="true\|false"`, `--wf-fill`, `.wf-search__clear`/`.wf-search__meta` | `waterflow:input` `{value, length, percent, results}`; `waterflow:state` `{state:'searched'\|'cleared', value, results, length}` |
| Date picker | `<input type="date" data-water="date" min max value>` + lazy calendar portal | `data-water-state="empty\|filled\|invalid"`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `--wf-fill` 0.24/0.86 | `waterflow:input` `{value, length, percent}`; `waterflow:state` `{state:'selected'\|'cleared', value, percent}` |
| Time picker | `<input type="time" data-water="time" step>` + lazy columns portal | `data-water-state="empty\|filled\|invalid"`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `--wf-fill` 0.24/0.86 | `waterflow:input` `{value, length, percent, hour, minute, second}`; `waterflow:state` `{state:'selected'\|'cleared', value, percent, hour, minute, second}` |
| Colour picker | `<input type="color" data-water="color">`; library appends `.wf-color__hex` text field + lazy swatch portal | `data-water-state="filled\|invalid"`, `--wf-fill` 0.56, `--wf-color`, hex `aria-invalid`, `aria-expanded`, `aria-controls`, `aria-activedescendant` | `waterflow:input` `{value, hex, name, percent}`; `waterflow:state` `{state, value, hex, name, percent}` |
| File drop | `<input type="file" data-water="filedrop" multiple data-water-max-files data-water-max-size data-water-prompt>` | `data-water-state="empty\|filled\|over\|invalid"`, `data-water-dragover`, `--wf-fill` 0.18–0.92, `.wf-drop__content`/`__list` | `waterflow:input` `{files, count, size, percent, over}`; `waterflow:state` `{state, count, size, percent, over}` |
| Dual-thumb range | `[data-water="range"]` group with two `<input type="range">` (min, max), optional `data-water-min-gap` | `data-water-state="ready"`, `data-water-active="min\|max"`, `data-water-dragging`, `--wf-range-a`/`-b`, `--wf-fill` (span), `.wf-range__thumb--min`/`--max` | `waterflow:input` `{value, values, min, max, percent, span, which, source}`; `waterflow:state` `{state:'ready', values, min, max, percent, span, which}` |
| Rating | `[data-water="rating"][role="radiogroup"]` with native radios in `.wf-rating__item` labels | `data-water-state="empty\|selected\|invalid"`, `data-water-on` on filled labels, `data-water-rating="N"`, `--wf-fill` 0.16–0.94 | `waterflow:input` `{value, index, max, percent}`; `waterflow:state` `{state:'selected'\|'cleared', value, index, max, percent}` |
| Tag input | `[data-water="tag"][role="group"]` with `.wf-tags__list` + `.wf-tags__entry`, `data-water-initial`, `data-water-max-tags`, `data-water-name` | `data-water-state="empty\|filled\|invalid"`, `--wf-fill` 0.18–0.92, generated chips/hidden inputs/status | `waterflow:input` `{tags, count, percent}`; `waterflow:state` `{state:'added'\|'removed'\|'updated'\|'cleared', tags, count, percent, tag, source}` |
| Password field | `<input type="password" data-water="password">`; library appends drop mask, strength meter and a word-only status | `data-water-state="empty\|weak\|fair\|strong\|invalid"`, `data-water-strength`, `--wf-fill` 0.16/0.36/0.64/0.92 | `waterflow:input` `{length, strength, score, percent}`; `waterflow:state` `{state, strength, score, percent, source}` — never the value |
| Calendar | `[data-water="calendar"][role="group"]` with `data-water-selected\|today\|min\|max`; library replaces children with a month grid | `data-water-state="empty\|selected"`, `--wf-fill` 0.30/0.78, `aria-selected`, `aria-current="date"` | `waterflow:input` `{value, percent}`; `waterflow:state` `{state:'selected'\|'cleared', value, month, year, percent, source}` |
| Breadcrumb | `<nav data-water="breadcrumb">` wrapping an `<ol>`; library appends `.wf-breadcrumb__lens` | `data-water-state="ready"`, `--wf-fill` 0.44, `--wf-crumb-x`/`-w` | — none |
| Pagination | `<nav data-water="pagination" data-water-total data-water-current data-water-href>` with `li[data-water-page="N"] > a` and optional prev/next | `data-water-state="ready"`, `aria-current="page"`, `hidden` items, generated `.wf-pagination__gap`, `--wf-page-x`/`-w`, `--wf-fill` 0.18–0.92 | `waterflow:state` `{state:'selected', page, current, total, percent, source}` |
| Stepper | `[data-water="stepper"][role="group"]` with `[data-water-step][aria-controls]` steps, optional `data-water-current`; panels found by id | `data-water-state="ready"` on host; steps carry `completed\|current\|upcoming`, `aria-current="step"`, future steps disabled, panels `hidden`, `--wf-step-x/y/w/h`, `--wf-fill` 0.20–0.90 | `waterflow:state` `{state:'selected', index, current, step, label, completed, total, percent, source}` |
| Tree view | `<ul data-water="tree" role="tree">` with `[role="treeitem"]` items, `.wf-tree__row`, toggles and `[role="group"]` | `data-water-state="ready"`, `aria-expanded`, `aria-selected`, roving `tabindex`, generated toggles, `.wf-tree__lens`, `--wf-tree-x/y/w/h/op`, `--wf-fill` 0.42 | `waterflow:state` `{state:'selected'\|'cleared'\|'expanded'\|'collapsed', value, id, label, expanded, visible, total, percent, source}`; `waterflow:input` `{value, id, label, source}` |
| Bottom tab bar | `<nav data-water="bottomtabs" role="tablist">` with `[data-water-tab]` links/buttons | `data-water-state="selected"`, `aria-orientation="horizontal"`, `aria-selected`, roving `tabindex`, `.wf-bottomtabs__lens`, `--wf-bt-x`/`-w`, `--wf-fill` 0 | `waterflow:state` `{state:'selected', index, tabId, href, panelId, total, percent:0, source}` |
| Command palette | `<button data-water="commandpalette" aria-controls="…">` + native modal `<dialog class="wf-palette">` holding `input.wf-palette__input`, `ul.wf-palette__list[role="listbox"]` of `a.wf-palette__option[role="option"]` links, optional `.wf-palette__empty` and `[data-dialog-close]` | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `data-water-dialog`; option `data-active` + input `aria-activedescendant`; `--wf-fill` 0.40/0.88 | `waterflow:state` `{state:'open'\|'closed'\|'selected', open, source, results, total, id?, href?, label?, query?}`; `waterflow:input` `{query, results, total, active, activeId, source}` |
| Table of contents | `<nav class="wf-toc" data-water="toc">` with real `a[href="#id"]` links; library appends `.wf-toc__lens` | `data-water-state="active"`, `aria-current="location"`, `--wf-fill` `0.24 + 0.60 × index/(n−1)`, `--wf-toc-x/y/w/h` | `waterflow:state` `{state:'active', index, id, label, href, total, percent, source}` |
| Notification centre | `<div data-water="notifications">` with real `.wf-notif__bell` button and `.wf-notif__source` list of `[data-water-notification]` items (`data-water-id`/`title`/`time`/`level`/`unread`); library appends `.wf-notif__badge` and a body-portalled `.wf-notif-panel` | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, bell `aria-label` with unread count; `--wf-fill` 0.30/0.84 | `waterflow:state` `{state:'open'\|'closed'\|'read'\|'dismissed', open, unread, total, id?, source}` |
| Drawer | `<button data-water="drawer" aria-controls="…">` + native modal `<dialog class="wf-drawer" data-water-side="right\|left\|bottom">` with `[data-drawer-close]` | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `data-water-dialog` on the dialog; `--wf-fill` 0.42/0.90 | `waterflow:state` `{state:'open'\|'closed', open, side, source}` |
| Popover | `<button class="wf-popover__trigger" data-water="popover" aria-controls="…" data-water-align="start\|end">` + authored `.wf-popover__panel[role="dialog"]` | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`; `--wf-fill` 0.38/0.86 (panel 0.66) | `waterflow:state` `{state:'open'\|'closed', open, source}` |
| Alert banner | `<div class="wf-alert" data-water="alert" data-water-level="info\|success\|warning\|error" role="status">` with `[data-water-dismiss]`; dismissed sets native `hidden` and hides the pool | `data-water-state="info\|success\|warning\|error\|dismissed"`, `--wf-fill` 0.46/0.54/0.60/0.68 (0 dismissed) | `waterflow:state` `{state, level, dismissed, percent, source}` |
| Skeleton loader | `<div class="wf-skeleton" data-water="skeleton" data-water-lines="4" aria-busy="true" aria-label="…">`; library appends `.wf-skeleton__blocks` of `.wf-skeleton__line` bars (`--wf-sk-w`, `--wf-sk-i`) | `data-water-state="loading\|ready"`, `aria-busy`; `--wf-fill` 0.40 | `waterflow:state` `{state:'loading'\|'ready', busy, lines, percent, source}` |
| Spinner | `<div class="wf-spinner" data-water="spinner" role="progressbar" aria-label="…"><span class="wf-spinner__ring" aria-hidden="true"></span></div>` | `data-water-state="spinning"`, `--wf-fill` 0.56 | — none |

Every event carries its payload in `event.detail` and bubbles, so one listener
on the root catches them all.

### Button

```html
<button type="button" data-water id="save">Dive in</button>
```

Click, tap, `Enter` or `Space` drops a ripple, then:

- **loading** — the label counts up (`Filling 42%` by default), the pool fills
  like a vessel, `aria-busy="true"` and `aria-disabled="true"` are set, and the
  root announcer says “Filling the water button.”
- **success** — the label becomes `Spilled!`, the surface tips over its rim,
  `aria-busy="false"` / `aria-disabled="true"`; the announcer says
  “Done — the water spilled over.”
- **idle** — the original label markup is restored, `aria-busy="false"`, and
  `aria-disabled` is removed.

While busy, clicks are ignored. The library wraps the button's content in
`.wf-button__label` (unless a `[data-water-label]` child exists) and reserves the
button's min-width so the label count-up does not reflow the page.

On desktop, hovering the button adds a water reaction without changing press
behaviour: the pointer raises a local dome in the surface (refraction bulge under
the cursor, a meniscus ring and a small glint), tracks the pointer while it stays
inside, and eases out when the pointer leaves; entering also drops a larger
ripple. While the lens is active the water darkens slightly so the label keeps
WCAG AA contrast (measured worst pixel ≥ 4.70:1 across all eight themes while
hovering). Touch and keyboard focus do not trigger the hover lens. In the CSS
fallback the still-water surface brightens slightly on hover. Only the Button
has the lens — other controls keep their existing pointer wake.

### Slider

```html
<input type="range" data-water min="0" max="100" step="1" value="36"
       aria-label="Tide current strength" aria-valuetext="36 percent" />
```

The native range input stays in place and keeps all of its native keyboard
behaviour (arrows, `Home`/`End`, `PageUp`/`PageDown`). The library writes the
fraction `0..1` to `--p` on the pool, pushes a bow wave ahead of the thumb while
dragging, splashes on tap, and leaves a wake when a pointer crosses the channel
(WebGL2 mode). It does **not** rewrite `aria-valuetext`; keep that in sync in
your own `input` handler if you want a spoken value. There is no
`setState`/`getState` for the slider — set `.value` and dispatch `input`
natively.

### Switch

```html
<input type="checkbox" data-water id="night-tide" aria-label="Night tide" />
```

A real checkbox. If it has no `role`, the library adds `role="switch"`; it
accepts clicks, taps, `Space` and a wrapping `<label for="…">`. Turning it on
opens a sluice across the pool; turning it off drains it. The pool receives
`--wf-on` (`0`/`1`) and `--wf-fill` (`0.2` off, `0.94` on) for CSS fallbacks and
styling hooks.

### Tabs

```html
<div role="tablist" aria-label="Tide notes" data-water id="tide-tabs">
  <button type="button" role="tab" id="tab-lagoon" aria-controls="panel-lagoon" aria-selected="true">Lagoon</button>
  <button type="button" role="tab" id="tab-reef" aria-controls="panel-reef" aria-selected="false">Reef</button>
  <button type="button" role="tab" id="tab-deep" aria-controls="panel-deep" aria-selected="false">Deep</button>
</div>
<div role="tabpanel" id="panel-lagoon" aria-labelledby="tab-lagoon">…</div>
<div role="tabpanel" id="panel-reef" aria-labelledby="tab-reef" hidden>…</div>
<div role="tabpanel" id="panel-deep" aria-labelledby="tab-deep" hidden>…</div>
```

Each `[role="tab"]` needs a unique `id` and `aria-controls` pointing at a panel
`id` (panels may live anywhere in the document). The library wires:

- **Click / tap** to select the tab.
- **Roving tabindex** — only the selected tab is in the Tab order.
- **Keyboard** — `ArrowRight`/`ArrowDown` selects the next tab,
  `ArrowLeft`/`ArrowUp` the previous (wrapping), `Home`/`End` the first/last;
  focus and selection move together.
- **Panels** — `hidden` is toggled and a debounced recapture is scheduled, so the
  water bends the newly shown panel.
- A lens indicator slides under the selected tab and the water follows it.

The initial selection is the tab with `aria-selected="true"`, otherwise the
first tab. Restore on `destroy()` puts original `aria-selected`, `tabindex` and
`hidden` values back.

### Progress

Native `<progress>`:

```html
<progress data-water id="fill" max="100" value="25" aria-labelledby="fill-label"></progress>
```

or an ARIA progressbar:

```html
<div role="progressbar" data-water aria-label="Sluice level"
     aria-valuemin="0" aria-valuemax="100" aria-valuenow="40"></div>
```

- **Determinate — fills left → right.** 0% sits at the left edge, 100% reaches
  the right edge. Update the `value` attribute (`<progress>`) or
  `aria-valuenow` (`role="progressbar"`), and `max` / `aria-valuemax` /
  `aria-valuemin` as needed; a per-control `MutationObserver` picks up value
  changes and the water eases to the new level with a slosh. The leading edge is
  a bright curved **crest** — the moving water front, with a bow and a ridge
  that fade once the vessel is full — instead of a flat rectangle. (Setting the
  JS property without the attribute is not observed.)
- **Indeterminate — travels left → right.** A `<progress>` with **no** `value`
  attribute, or a `role="progressbar"` with **no** `aria-valuenow`. In WebGL2 a
  crest band sweeps left → right across the full-width vessel and the render
  loop stays alive; in the CSS fallback the full-width fill carries the same
  crest at its right edge and a repeating highlight band animates left → right
  (`wf-progress-flow`), while the element rests in `data-water-state="indeterminate"`.

`--wf-fill` (0..1) is kept on the pool. The CSS fallback fill is anchored at the
left (`left: 0`, width `calc(var(--wf-fill) * 100%)`) and its crest is the
`::after` pseudo-element on the fill's right edge. The `progress` test section
measures direction in both renderers and every theme — pixel columns in WebGL2
and fill geometry + pixels in the CSS fallback.

### Toast

```html
<output data-water id="toast" aria-live="polite" aria-atomic="true"></output>
```

The live region **is** the toast. An `<output>` (or any other element) is
mounted as a Toast only when it is a live region (`role="status"`,
`role="alert"`, `aria-live="polite"` or `"assertive"`) or is explicitly marked
`data-water="toast"`; a plain readout `<output data-water>` with no live-region
role is ignored (use a non-water `<output data-water-ui>` for readouts). It
starts hidden while empty. Show it by setting its `textContent` (or calling
`showToast`): by default **five separate water drops** fall from the top of the
viewport on staggered lanes, run together and merge at the toast slot, and the
pool opens from a small blob into the message pill while the text fades in. The
whole arrival is one CSS timeline — `wf-toast-drop-fall` on each drop,
`wf-toast-pool-open` on the pool and `wf-toast-text-in` on the label — lasting
500 ms ÷ speed (500 ms at the default speed 1), with the message fully opaque
by 70 % of it (350 ms at default; the old single-drop fade was opaque at
328 ms). `data-water-arrive` is present on the pool while the arrival plays and
the pool stays click-through until it finishes, when the attribute and the drop
overlay are removed. The pool ripples and settles, and screen readers announce
the text through `role="status"`. The library guarantees `role="status"`,
`aria-live="polite"` and `aria-atomic="true"` if you omit them.

- **Drop count and arrival speed are configurable** at three levels, with
  precedence call options > element attributes > init options:
  - Page / instance: `Waterflow.init({ toastDrops: 5, toastSpeed: 1 })`.
    `toastDrops` defaults to 5, is rounded and clamped to **1–12** (`1` spawns
    one centred drop). `toastSpeed` defaults to 1, is a multiplier clamped to
    **0.25–3** (2 = twice as fast, 250 ms arrival; 0.5 = half speed, 1000 ms).
  - Per element: `data-water-drops="3" data-water-speed="1.5"` on the toast
    element; read on every show.
  - Per show: `wf.showToast('#toast', 'Saved.', { drops: 1, speed: 2 })`.
    `options` is `{ drops?, speed?, duration? }`; `duration` overrides
    `data-water-duration` and `toastMs` for this show (`0` keeps it open), and
    calling `showToast(target, message)` with no options uses the configured
    defaults unchanged. Out-of-range numbers are clamped, and non-numeric
    values fall through to the next level (so `data-water-drops="abc"` uses
    `toastDrops`, and `drops: 'abc'` uses the element attribute or
    `toastDrops`). A number as the third argument is shorthand for
    `{ duration }`.
  ```js
  const wf = Waterflow.init({ root: '#page', toastDrops: 3, toastSpeed: 1.5 });
  wf.showToast('#toast', 'Tide logged.');                      // 3 drops, ~333 ms arrival
  wf.showToast('#toast', 'One drop.', { drops: 1, speed: 2 }); // overrides both for this show
  wf.showToast('#toast', 'Hold this.', { duration: 0 });       // stays until dismissed
  ```
- **Drops are a decorative overlay.** The library spawns a `<div class="wf-toast-drops" aria-hidden="true" data-water-ui>` on `<body>` for the arrival, with one `<span class="wf-toast-drop">` child per configured drop (five by default; each styled with the active theme's `--wf-w-*` tokens). The layer is `position: fixed; inset: 0; pointer-events: none` (so it never blocks clicks on the page regardless of count or speed) and sits at `z-index: calc(var(--wf-z-pool, 9001) - 1)`. Because the layer is on `<body>` — possibly outside the ancestor that scopes `--wf-z-pool` — the library copies the pool's resolved z-index onto the layer as `--wf-z-pool`, so the drops land just under the pool layer and above the canvas, passing behind fixed chrome and staying clear of controls' hit areas. Each drop gets its lane, merge point, size and timing as inline `--wf-drop-*` custom properties and converges on the centre of the toast slot, where the pool's opening animation takes over; `--wf-toast-arrive-ms` on the pool (500 ms ÷ speed) scales the pool opening and text fade, while drop delays and durations divide by the same speed. The layer is removed when the arrival finishes (or on hide/destroy).
- Auto-hides after `options.toastMs` (default 3200 ms). Per-element override:
  `data-water-duration="600"` (milliseconds; `0` means stay until hidden);
  per-show override: `showToast(target, message, { duration: 600 })`.
- Click/tap on the toast dismisses it early; hiding removes `data-water-arrive`,
  removes the drop overlay and clears its text.
- Whatever the drop count or speed, the message ends fully opaque and legible,
  and the drops never intercept pointer events.
- Under `prefers-reduced-motion: reduce` the arrival is skipped entirely — no
  drops are spawned, `data-water-arrive` is not set, and the message appears in
  place, fully visible, whatever `toastDrops` / `toastSpeed` / attributes say.
- If the element already has text when mounted, it is shown immediately.
- Give it a stable box (e.g. inside a fixed dock) so its size does not shift the
  page while it appears.

### Field

```html
<input type="text" data-water id="log-title" aria-label="Log title" placeholder="Name this tide…" />
<!-- or -->
<textarea data-water id="notes" aria-label="Notes" rows="3"></textarea>
```

- Supported elements: `<input>` of type `text`, `search`, `email`, `password`,
  `tel`, `url` or `number`, and `<textarea>`. The real input stays focusable,
  typeable and submits normally.
- The water level follows the width of the text:
  `--wf-fill = 0.24 + 0.72 × clamp(measured widest line / content width, 0, 1)`,
  measured with canvas `measureText` in the field's own computed font against
  its padding box (`clientWidth` minus left/right padding), so an empty field
  holds a shallow 24 % pool and text that reaches the right edge fills it; a
  textarea measures its widest wrapped line. When no layout width or canvas is
  available (e.g. `type="number"`), it falls back to `length / 24`.
  `data-water-state` is `empty`, `filled` or `invalid` on the control and the
  pool.
- While typing, the water lens tracks the caret — the input's text offset plus
  the measured width of the text after its last newline in a textarea, so it
  follows a wrapped line and drops to the next (falls back to the pool centre
  when the browser does not expose a selection, e.g. `type="number"`); ripples
  follow the caret in WebGL2.
- Validation is yours: set `aria-invalid="true"` (or `data-water-invalid="true"`)
  on the field and the library observes it, switches to `invalid` and leaves the
  value and fill alone; remove it to return to `filled`/`empty`.
- Native `input` events emit `waterflow:input {value, length, percent}` (also on
  `setState`). `drag`-free, no hidden mirror input is created.

### Radios

```html
<div role="radiogroup" aria-labelledby="anchorage-label" data-water id="anchorage">
  <label><input type="radio" name="anchorage" value="harbor" checked />Harbor</label>
  <label><input type="radio" name="anchorage" value="reef" />Reef</label>
  <label><input type="radio" name="anchorage" value="deep" />Deep</label>
</div>
```

- Native radio inputs inside wrapping `<label>`s keep their native keyboard
  behaviour (Tab enters on the checked radio, arrow keys move selection) and
  their form semantics. Standalone `input[type="radio"]` elements outside a
  `[role="radiogroup"]` are ignored.
- A lens `.wf-radio-indicator` is positioned over the selected `<label>` using
  three pool custom properties: `--wf-radio-x` (offset from the pool's left
  edge), `--wf-radio-w` (option width) and `--wf-radio-o` (`1` when a radio is
  selected, `0` when none is). The pool's water focus follows the same option and
  a wake crosses the pool on change.
- Selection emits `waterflow:state {state:'selected', index, value, optionId, name}`
  — `optionId` is the radio's `id`, `name` is its `name` attribute.
- Initial selection comes from the `:checked` radio; if none is checked the
  indicator stays hidden (`--wf-radio-o: 0`).
- The library enforces a single checked radio even if names are missing; the
  optional `<span class="wf-radio__dot" aria-hidden="true"></span>` inside a label
  is just a styled dot.

### Disclosure

```html
<button type="button" data-water aria-expanded="false" aria-controls="detail-panel">Tide forecast</button>
<div id="detail-panel" hidden>…</div>
```

- A real `<button>` with `aria-expanded` is detected as a disclosure instead of
  the fill button. Click, tap, `Enter` and `Space` toggle `aria-expanded` and flip
  `hidden` on every id listed in `aria-controls` (space-separated ids allowed).
  Panels are resolved from `aria-controls` at mount and re-resolved whenever
  `aria-controls` changes, so panels added to the DOM later are followed too;
  `destroy()` still restores each panel's original `hidden` value.
- `data-water-state` is `closed` or `open` on the control and pool; `--wf-fill`
  goes from `0.3` to `0.96`, and the water column pours up (flowing, pulsing
  rings at the rim in WebGL2). Showing or hiding the panel also triggers the
  normal debounced recapture, so the water bends the newly visible panel.
- Emits `waterflow:state {state:'open'|'closed', expanded}`.
- Setting or removing `aria-expanded` yourself is observed and syncs the water
  and panels; `setState(target, true|false|'open'|'closed')` does the same.
  `destroy()` restores the original `aria-expanded` and panel `hidden` values.

### Meter

```html
<meter data-water id="salt" min="0" max="100" low="35" high="70" optimum="85"
       value="68" aria-labelledby="salt-label"></meter>
```

- A real `<meter>` sits in a pool; the native meter chrome is hidden and the water
  is the gauge. The crest and fill are tinted by zone in both renderers:
  **optimum** teal, **suboptimum** amber, **poor** coral.
- Zones follow the HTML specification's rule:
  - `optimum < low`: `value <= low` optimum, `<= high` suboptimum, above poor.
  - `optimum > high`: `value >= high` optimum, `>= low` suboptimum, below poor.
  - otherwise `low <= value <= high` is optimum, outside it suboptimum.
- `data-water-state` (control and pool) equals the zone; `--wf-fill` is
  `(value - min) / (max - min)`. `min` defaults to `0`, `max` to `1`.
- Change the `value` attribute, or call `setState` with a number. The observer
  also re-reads `min`, `max`, `low`, `high` and `optimum` when those attributes
  change and eases the water to the new level (with a slosh in WebGL2).
- Emits `waterflow:progress {value, min, max, percent, indeterminate:false, zone, low, high, optimum}`
  — the same event as progress, with the meter zone fields added.

### Checkbox

```html
<input type="checkbox" data-water="checkbox" id="night-tide" aria-label="Night tide" />
```

A real checkbox drawn as a 56 px rounded-square pool with a tick mark over the
water. The explicit `data-water="checkbox"` matters: a bare
`<input type="checkbox" data-water>` is a [Switch](#switch).

- A click, tap, `Space` or a wrapping `<label for="…">` toggles it natively;
  the library follows the checkbox's `change` event. The pool's water level is
  `--wf-fill` `0.2` off, `0.5` mixed and `0.94` on, the tick draws in through
  `--wf-check` (`0`/`1`) and a mixed state shows a bar through `--wf-mixed`
  (`0`/`1`). The mark is the generated `.wf-check__mark` span (with
  `aria-hidden="true"`); the real input stays full-size, transparent and on top.
- `data-water-state` is `off`, `mixed` or `on` on the control and pool.
- **Indeterminate:** set `el.indeterminate = true` and dispatch `change`
  natively, start mixed with `data-water-indeterminate="true"` on the input, or
  call `setState(el, 'mixed')`.
- Emits `waterflow:state {state:'off'|'mixed'|'on', checked, indeterminate}`.
- `setState(target, true|false|'mixed')` — also accepts `'on'`, `'off'`,
  `'indeterminate'` and `'checked'`/`'unchecked'`; `getState(target)` returns
  `'mixed'` while indeterminate, otherwise a boolean. `destroy()` restores the
  original `checked` and `indeterminate` values.

### Select

```html
<select data-water id="depth" aria-label="Depth">
  <option value="neap">Neap</option>
  <option value="mean" selected>Mean</option>
  <option value="spring">Spring</option>
</select>
```

- A real single-select `<select>` sits over the pool; the native chrome is
  hidden (`appearance: none`) and a CSS chevron (`.wf-pool--select::after`)
  marks the right edge (it turns up while the option list is open). A
  `<select multiple>` or one with a numeric `size` above 1 is ignored and left
  native.
- **Water option list.** Clicking, tapping or pressing `ArrowDown`/`ArrowUp`/
  `Enter`/`Space` on the select opens a library-owned listbox instead of the
  browser's native popup. The menu is created lazily on first open as
  `div.wf-pool.wf-pool--selectmenu#wf-selectmenu-<instanceId>-<controlId>`
  (`role="listbox"`, `aria-label` taken from the select's label) and portalled
  to `document.body`, so it is never clipped by an ancestor's overflow and
  stays out of the page's pool count until used. It floats in the viewport
  (fixed, 8 px below the trigger, or flipped above when it does not fit; width
  matches the pool and clamps to at least 140 px and the viewport, with an 8 px
  margin), and the option list scrolls inside it (`max-height` set to the room
  available). Options are `div.wf-selectmenu__option[role="option"]` rows
  (≥ 48 px, wrapping text) carrying `id`, `data-index`, `data-value`,
  `data-option-id`, `aria-selected` and `aria-disabled`; hidden options are
  skipped and `<optgroup>` becomes a `role="group"` with a visible group label.
  The menu is the same pool material as the other controls: a rounded-rect
  shader kind (`selectmenu`, index 13), a horizontal lens band that follows the
  active row and the active pill, or the CSS still-water fallback; theme variables
  are copied onto the portal so a per-control `data-water-theme` still applies.
- **Menu state and fill.** While open the select carries `aria-expanded="true"`,
  `aria-controls="<menuId>"` and `aria-activedescendant="<optionId>"` (focus
  stays on the select); the menu and pool carry `data-water-open`, the active
  row carries `data-active`, and `--wf-menu-focus` (row centre as a top-down
  fraction) and `--wf-fill` track the active row. The menu's fill follows
  `--wf-fill = 0.26 + 0.68 × index / (options − 1)` with the active option as
  the starting row; the trigger's own fill keeps the chosen option's position
  below. Closing removes `data-water-open` and the active-row marks, sets
  `aria-expanded="false"`, removes `aria-activedescendant`, keeps `aria-controls`
  pointing at the hidden menu, and hides it (`display: none`).
- **Menu interaction.** Hovering a row with a mouse makes it active; clicking
  a row (or `Enter`/`Space` on the active row) commits it — the native
  `selectedIndex` is set and native `input` then `change` events are dispatched
  (bubbling), so existing listeners, form libraries and `setState` paths all
  fire; the menu closes and focus returns to the select. Selecting the already
  selected row just closes. `ArrowUp`/`ArrowDown` move the active row (wrapping,
  skipping disabled and hidden options), `Home`/`End` jump to the first/last
  enabled row, `Escape` or `Alt+ArrowUp` closes without changing the value,
  `Tab` closes and moves focus on, and printable characters run a 600 ms
  type-ahead (starts-with match, cycling from the active row). An outside
  pointer down, a window scroll, a resize, a blur that leaves the select/menu
  (140 ms grace while the pointer is on the menu) or an external value change
  (`select.value = …` + `change`, `selectOption`, `setState`) closes the menu.
  Touch taps are handled with `touchstart` (passive, prevented) so the list
  opens on the first tap and a row commits on the next tap.
- The water level follows the chosen option's position:
  `--wf-fill = 0.28 + 0.62 × index / (options − 1)`; a single-option select
  rests at `0.55`, and no selection sits at `0.28`. The lens focuses under the
  chevron at `0.86` of the pool width.
- `data-water-state` is `selected` on the control and pool.
- Emits `waterflow:state {state:'selected', index, value, optionId, label}` on
  a native change or `setState` — `optionId` is the option's `id` or `null`,
  `label` is its trimmed text.
- `setState(target, …)` accepts a zero-based index, an option `value`, an
  option label (case-insensitive), an option `id` (`'#depth-reef'`), the option
  element, or a numeric string. `getState(target)` returns the selected
  option's value (or `null` when nothing is selected). `destroy()` restores the
  original selection, removes the menu element from the body, unregisters its
  pool and restores the original `aria-*` attributes.

### Toggle group

```html
<div role="group" aria-label="Alerts" data-water id="alerts">
  <button type="button" aria-pressed="false" data-value="swell">Swell</button>
  <button type="button" aria-pressed="true" data-value="wind">Wind</button>
  <button type="button" aria-pressed="false" data-value="rain">Rain</button>
</div>
```

- A `role="group"` containing `<button type="button" aria-pressed>` children.
  Each button is an independent toggle (0..n pressed); every button keeps its
  native button behaviour (Tab, `Enter`, `Space`, click/tap) and the library
  flips the clicked button's `aria-pressed` and paints pressed buttons as a
  dark ink pill.
- A button's value is `data-value`, else `value`, else its `id`, else its
  trimmed text. Only buttons whose nearest `[role="group"]` is the water group
  take part.
- The water level follows how many buttons are pressed:
  `--wf-fill = 0.26 + 0.68 × pressed / total`; the lens tracks the centre of
  the last toggled button. `data-water-state` is `on` when at least one button
  is pressed, otherwise `off`, on the group and the pool.
- Emits `waterflow:state {state:'on'|'off', index, active, value, pressed, count}`
  — `pressed` lists the pressed button values in DOM order.
- `setState(target, …)`: an array is the exact pressed set; `true`/`false`
  presses or clears every button; a single value, index, id, element or numeric
  string presses only that one. `getState(target)` returns the pressed-values
  array in DOM order. `destroy()` restores each button's original
  `aria-pressed`.

### Textarea

```html
<label for="log-body">Log entry</label>
<textarea id="log-body" data-water="textarea" rows="4"></textarea>
```

- A real multi-line `<textarea data-water="textarea">`. A plain
  `<textarea data-water>` without the explicit kind keeps the single-line Field
  (07) behaviour.
- `--wf-fill = 0.20 + 0.72 × clamp(wrappedLines / rows, 0, 1)`: `wrappedLines`
  counts soft-wrapped visual lines plus hard newlines (measured with canvas
  text metrics against the content width; empty text is 0) and `rows` defaults
  to 4. An empty textarea sits at 20%; text filling the visible rows reaches
  92%.
- The caret lens tracks the caret's x and y as fractions of the pool, including
  wrapped lines and `scrollTop`; typing stamps a ripple at the caret and flips
  the flow direction as the text grows or shrinks. Changing `rows` or
  `aria-invalid` updates the level live.
- `data-water-state` is `empty`, `filled` or `invalid` (`aria-invalid="true"`),
  on the textarea and its pool.
- Emits `waterflow:input {value, length, percent, lines}` on input (native
  `input` also fires) and from `setState`. `setState(target, text)` writes the
  string to `.value` and refreshes the pool; `getState(target)` returns the
  string. Non-strings throw. `destroy()` restores the original attributes.

### Menu

```html
<button type="button" data-water="menu" aria-controls="tide-menu"
        id="tide-menu-trigger">Tide actions</button>
<ul id="tide-menu" role="menu" aria-labelledby="tide-menu-trigger">
  <li role="none"><a role="menuitem" href="/docs/table/">Tide table</a></li>
  <li role="none"><button type="button" role="menuitem" disabled>Export log</button></li>
</ul>
```

- A real trigger `<button data-water="menu">` paired with a source list
  (`role="menu"`, `<ul>` or `<menu>`) of `<a>`, `<button>` or
  `[role="menuitem"]` items. The source is found through `aria-controls`, else
  the next sibling list; a missing id is generated. While mounted the source
  list is hidden and its items open in a body-level water panel
  (`.wf-pool.wf-pool--selectmenu.wf-menu`, `role="menu"` named by the trigger)
  placed below or above the trigger and clamped to the viewport.
- Rows are real links or buttons with `role="menuitem"` and `tabindex="-1"`;
  disabled rows carry `disabled`/`aria-disabled="true"` and are skipped.
  Activating a button row clicks the original source button; a link row follows
  its real `href`. The panel reuses the select-menu material (kind 13):
  `.wf-selectmenu__option` rows, active row `data-active`, lens position from
  `--wf-menu-focus`, menu fill `0.26 + 0.68 × row / (rows − 1)`.
- Trigger fill `--wf-fill` is `0.34` closed and `0.88` open;
  `data-water-state` is `closed`/`open` on the trigger and pool, mirrored by
  `aria-expanded`. The trigger carries `aria-haspopup="menu"`, `aria-expanded`,
  `aria-controls` and, while a row is active, `aria-activedescendant`.
- Keyboard: click, `Enter` or `Space` opens on the first enabled item;
  `ArrowDown`/`ArrowUp` open on the first/last. While open arrows move (wrapping,
  skipping disabled), `Home`/`End` jump, `Enter`/`Space` activate, `Escape`
  closes and returns focus to the trigger, `Tab` closes and lets focus move on,
  and printable keys run a 600 ms type-ahead. An outside pointer down, a window
  scroll or resize, or a blur leaving the trigger closes it. Focus stays on the
  trigger with `aria-activedescendant` naming the active row.
- Emits `waterflow:state {state:'open'|'closed', open, source}`.
  `setState(target, true | false | 'open' | 'closed')` opens or closes;
  `getState(target)` returns a boolean. `destroy()` removes the panel and
  restores the trigger attributes and source list visibility.

### Dialog

```html
<button type="button" data-water="dialog" aria-controls="tide-dialog">Open tide notes</button>
<dialog id="tide-dialog" aria-labelledby="tide-dialog-title">
  <h2 id="tide-dialog-title">Tide notes</h2>
  <p>The spring tide clears the lower reef at dawn.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>
```

- A real trigger `<button data-water="dialog">` paired with a native `<dialog>`
  found through `aria-controls`, else the next sibling `<dialog>`; a missing id
  is generated. The trigger gets `aria-haspopup="dialog"`, `aria-expanded` and
  `aria-controls`; the dialog gets the `data-water-dialog` marker and the
  active theme tokens copied inline.
- Opening uses native `showModal()` (top layer, inert background, focus
  containment, native `Escape`); closing uses native `.close()`. The trigger
  toggles. Any `[data-dialog-close]` element inside closes it; clicking the
  backdrop (the dialog element itself outside its content) closes it; `Escape`
  closes with source `escape`; a native `.close()` syncs with source `native`.
  Closing returns focus to the trigger.
- Trigger fill is `0.42` closed and `0.90` open over a 66% ink scrim;
  `data-water-state` is `closed`/`open` on the trigger and pool. The open
  dialog is styled by
  `dialog[data-water-dialog]` with `::backdrop` at 72% of the theme ink and a
  gradient sheet built from the theme's mid, deep, hi and ink tokens.
- Emits `waterflow:state {state:'open'|'closed', open, source}` with source
  `trigger`, `api`, `escape`, `backdrop`, `close-button` or `native`.
  `setState(target, true | false | 'open' | 'closed')` opens or closes and
  throws if no dialog element was found; `getState(target)` returns a boolean.
  `destroy()` closes an open dialog, strips the generated trigger/dialog
  attributes and removes the inline theme tokens exactly.

### Tooltip

```html
<button type="button" data-water="tooltip" aria-describedby="depth-tip">Spring depth</button>
<span id="depth-tip" role="tooltip">Depth is measured at low tide.</span>
```

- A focusable trigger (`<button>` or `<a>`) with `data-water="tooltip"` and a
  source element named by `aria-describedby` (preferring `role="tooltip"`). If
  none exists, a `title` attribute supplies the text and is removed while
  mounted. The source is hidden while mounted and restored on destroy; while
  the bubble is shown, `aria-describedby` points at the bubble's id instead.
- The bubble is a body-level `.wf-pool--selectmenu.wf-tooltip` (`role="tooltip"`,
  fill `0.62`, `pointer-events: none`, 18 px radius, the shared 66% select-menu
  ink scrim; the trigger pool carries a 68% ink scrim), placed
  above the trigger or flipped below when there is no room, clamped inside the
  viewport margins. Trigger fill is constant `0.48`; `data-water-state` is
  `hidden`/`shown` on the trigger and pool.
- Shown on mouse `pointerenter`, keyboard `focus` and `click` (tap); hidden on
  mouse `pointerleave` when the trigger is not focused, `blur`, `Escape`, an
  outside pointer press, scrolling or resizing. Focus never moves into the
  bubble and the bubble never contains interactive content.
- Emits `waterflow:state {state:'shown'|'hidden', open, source}` with source
  `pointer`, `pointerleave`, `focus`, `blur`, `click`, `escape`, `outside`,
  `scroll`, `resize` or `api`. `setState(target, true | false | 'shown' |
  'hidden')` shows or hides and throws on anything else; `getState(target)`
  returns `'shown'` or `'hidden'`. `destroy()` removes the bubble and restores
  the source and `title`.

### Badge

```html
<span data-water="badge" data-water-level="high">Spring tide</span>
```

- Any element with `data-water="badge"` becomes a small water pill;
  `data-water-level="low|mid|high"` (case-insensitive, anything unknown falls
  back to `mid`) sets `--wf-fill` to `0.32`, `0.56` or `0.84`.
  `data-water-state` is the level on the badge and its pool. The pill is at
  least 32 px tall with a 64% ink scrim; it is not focusable and is never a tap
  target.
- Changing `data-water-level` is observed (MutationObserver) and
  `setState(badge, 'low' | 'mid' | 'high')` sets the level. Only a real change
  emits `waterflow:state {state, level, percent}` — the initial mount is
  silent. Unknown levels throw `Waterflow.setState: unknown badge level "…"`.
  `getState(badge)` returns the current level string.

### Card

```html
<article data-water="card" aria-labelledby="tide-card-heading">
  <h2 id="tide-card-heading">Spring tide window</h2>
  <p>The lower reef clears at dawn. Best window: 06:10 to 08:40.</p>
  <a href="/docs/table/">See the tide table</a>
</article>
```

- Any element with `data-water="card"` becomes a display-only rounded reading
  panel floating in a constant `0.44` pool; `data-water-state="ready"` sits on
  the card and pool. The panel uses a 26 px radius, 24 px padding and a 62% ink
  scrim. Headings, paragraphs and links inside keep their real tags and
  semantics; links inside are at least 44 px tall with a 3 px focus ring.
- The card itself is not clickable or focusable and fires no events. It has no
  state: `setState` throws `Waterflow.setState: card has no state — it is
  display-only` and `getState` throws the matching
  `Waterflow.getState: card has no state — it is display-only` error.
  `destroy()` restores the authored DOM.

### Table

```html
<table data-water="table" aria-label="Tide heights">
  <caption>Tide heights by day</caption>
  <thead>
    <tr>
      <th scope="col"><button type="button" data-water-sort="text">Day</button></th>
      <th scope="col"><button type="button" data-water-sort="number">Height (m)</button></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Mon</td><td>2.8</td></tr>
    <tr><td>Thu</td><td>1.9</td></tr>
  </tbody>
</table>
```

- A real `<table data-water="table">` named by its `<caption>` (or
  `aria-label`), wrapped in a focusable horizontal scroll region
  `.wf-table__scroller` (`role="region"`, `tabindex="0"`, named from the
  caption, `aria-label` or "Data table"). The table keeps a 460 px minimum
  width inside the scroller so columns never collapse on a phone.
- A sortable header holds a real `<button data-water-sort="text | number | date">`
  inside its `<th>`; the library manages `aria-sort`
  (`none`/`ascending`/`descending`) on that `<th>` and CSS draws ▲ / ▼ / ↕
  glyphs from it. Non-sortable headers are left untouched.
- Clicking or pressing a sort button toggles ascending → descending →
  ascending; sortable sibling headers reset to `aria-sort="none"`. Numbers
  strip currency, units and commas; dates use `Date.parse`; text uses locale
  comparison with numeric collation. Unparseable numeric/date cells sort after
  valid ones, and equal keys keep their original row order in both directions.
  Existing `<tr>` nodes are moved in place; cells are never rebuilt.
- `--wf-fill` is constant `0.34`; `data-water-state` starts `ready` and becomes
  `sorted` after a sort. Hovering or focusing a row slides the lens down the
  table. Rows are at least 44 px tall and header buttons at least 44 × 44 px.
- Each sort announces "Sorted by {column}, {direction}." in the polite live
  region and emits `waterflow:sort {column, index, direction, rows}` from the
  table. `setState` throws `Waterflow.setState: table has no state — sort with
  its header buttons` and `getState` throws the matching error. `destroy()`
  restores row order, `aria-sort` and attributes and unwraps the table back to
  its original parent.

### Combobox

```html
<label for="spot-combobox">Anchorage</label>
<input type="text" id="spot-combobox" data-water="combobox" list="tide-spots" autocomplete="off" />
<datalist id="tide-spots">
  <option value="Lagoon Bay"></option>
  <option value="Reef Point"></option>
</datalist>
```

- An editable `<input type="text" data-water="combobox" list="…">` backed by a
  native `<datalist>`. Options are read once on mount (value and label;
  disabled options stay unselectable) and the `list` attribute is removed while
  mounted and restored on destroy.
- The input gets `role="combobox"`, `aria-expanded`, `aria-controls`,
  `aria-autocomplete="list"`, `aria-haspopup="listbox"` and
  `aria-activedescendant`; focus never leaves the input. The portal is a
  body-level `.wf-pool--selectmenu.wf-combobox` (`role="listbox"` named by the
  input's label) with `role="option"` rows; the active row carries
  `aria-selected` and a lens band, and row fill follows the select-menu rule
  `0.26 + 0.68 × row / (rows − 1)`.
- Click or `ArrowDown`/`ArrowUp` opens the full list (active none/first/last).
  Typing filters rows by case-insensitive substring on value or label and
  resets the active row; zero matches closes the list. Arrows move (skipping
  disabled), `Home`/`End` jump, `Enter` commits the active option, `Escape`
  closes and `Tab` closes leaving the typed value. Hovering moves the active
  row; clicking commits (`mousedown` on the panel is prevented so focus stays
  in the input).
- Committing writes the `.value`, fires native bubbling `input` then `change`,
  emits `waterflow:state {state:'selected', index, value, label}` and closes
  the list. Free text stays in the field when nothing is committed.
- `--wf-fill = 0.24 + 0.72 × clamp(measured widest value width / content width,
  0, 1)`, falling back to `length / 24` when width cannot be measured; empty is
  24%. `data-water-state` is `empty`, `filled` or `invalid`
  (`aria-invalid="true"`). Every edit emits
  `waterflow:input {value, length, percent}`.
- `setState(target, text)` writes the string, closes the list and refreshes
  fill, caret and state (non-strings throw); `getState(target)` returns the
  `.value` string. `destroy()` removes the portal and restores the `list` and
  other generated attributes.

### Number stepper

```html
<label for="tide-number">Tide depth (metres)</label>
<input type="number" id="tide-number" data-water="number"
       min="0" max="12" step="0.5" value="3.5" />
```

- A real `<input type="number" data-water="number">` flanked by two
  library-inserted `<button type="button">` step buttons (`data-water-step="-1"`
  / `"1"`, labelled *increase* / *decrease* after the field label). `min`
  (default 0), `max` (default `min + 100`) and `step` (default 1) are read on
  mount and written back onto the native input.
- Pressing a button steps by `step` (snapped to a grid anchored at `min`) and
  clamps to `min`–`max`; holding repeats after 420 ms every 110 ms until
  pointer release/leave or window blur. Buttons disable at their bound and the
  repeat stops there. Typing, native arrow keys and browser validation still
  work on the input.
- `--wf-fill = 0.16 + 0.76 × clamp((value − min) / (max − min), 0, 1)` (empty or
  zero floor 16%, top 92%). `data-water-state` is `empty`, `filled` or
  `invalid` (bad input / `aria-invalid="true"`). Each button step dispatches a
  guarded native `input` + `change` pair.
- `waterflow:input {value, number, min, max, step, percent}` and
  `waterflow:state {state, value, percent}` bubble from the input.
  `setState(target, 4.5)` snaps, clamps, refreshes fill/state and emits the
  custom events (no native events); `null` or `""` clears; a non-finite value
  throws. `getState(target)` returns the number or `null`.
- `destroy()` stops any hold timer, removes both buttons and restores the
  input's attributes.

### One-time code

```html
<p id="code-label">Six-digit tide pass</p>
<div data-water="code" data-water-pattern="numeric" role="group" aria-labelledby="code-label">
  <input type="text" aria-label="Digit 1" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 2" maxlength="1" inputmode="numeric" autocomplete="off" />
  <!-- one input per character -->
</div>
```

- A group of real single-character `<input>` elements in one water channel.
  `data-water-pattern="numeric"` (or `inputmode="numeric"` on any cell) accepts
  digits only; otherwise letters and digits are kept. The library sets
  `inputmode`, `maxlength="1"`, `autocomplete="one-time-code"` on the first
  cell and `"off"` on the rest, and gives unlabelled cells an
  `aria-label` like *Code character 2 of 6*.
- Typing a single allowed character fills the cell and advances focus; an
  `input` event with several characters (paste, OTP autofill, IME) is sanitised
  and distributed from the focused cell onward. `Backspace` clears the current
  cell or steps back to clear the previous; `Delete` clears ahead when the
  current cell is empty; arrows and `Home`/`End` move between cells.
- `--wf-fill = 0.22 + 0.70 × filled / total` (empty 22%, complete 92%); the
  lens follows the focused cell. `data-water-state` is `empty`, `filled`,
  `complete` or `invalid` and `data-water-complete="true"` marks a full code.
- `waterflow:input {value, length, filled, total, percent, activeIndex}`,
  `waterflow:state {state, value, length, filled, total, percent}` and
  `waterflow:complete {value, length}` (once per fill-to-complete transition)
  bubble from the group.
- `setState(group, "482913")` writes the sanitised characters and emits the
  custom events (non-strings throw); `getState(group)` returns the concatenated
  string. `destroy()` restores each cell's original attributes.

### Search

```html
<label for="tide-search">Search anchorages</label>
<input type="search" id="tide-search" data-water="search"
       data-water-results="#tide-search-results" />
<ul id="tide-search-results">
  <li data-water-result>Lagoon Bay</li>
  <li data-water-result>Reef Point</li>
</ul>
```

- A real `<input type="search" data-water="search">`. When the input carries
  `data-water-results="#list"` (or `aria-controls` pointing at a list), the
  library filters that list's items — `[data-water-result]` children, or element
  children when none carry that marker — by case-insensitive substring as you
  type, toggling the native `hidden` attribute. An empty query restores every
  item's original `hidden` state.
- The library appends a `<button type="button" class="wf-search__clear"
  aria-label="Clear search">` shown only while the query is non-empty, and a
  `role="status" aria-live="polite"` meta label reading `N RESULTS` /
  `1 RESULT` / `NO MATCHES`. `data-water-has-results="true|false"` mirrors the
  count. Clear (pointer, `Enter` or `Space`) and `Escape` on a non-empty field
  clear the query, restore the list and return focus to the input; native
  cancel/decoration pseudo-elements are hidden.
- `--wf-fill = 0.24 + 0.72 × clamp(measured text width / content width, 0, 1)`
  with a `length / 24` fallback; the caret lens tracks the insertion point.
  `data-water-state` is `empty`, `filled` or `invalid`.
- `waterflow:input {value, length, percent, results}` bubbles on edits;
  `waterflow:state {state:'searched'|'cleared', value, results, length}` on the
  native `search` event, clear button, Escape and API writes. `setState(field,
  text)` filters without firing native events; `getState(field)` returns the
  query string. `destroy()` restores each item's `hidden` state and removes
  the clear button and meta.

### Date picker

```html
<label for="tide-date">Survey date</label>
<input type="date" id="tide-date" data-water="date"
       min="2026-01-01" max="2027-12-31" value="2026-12-18" />
```

- A real `<input type="date" data-water="date">` enhanced with a lazily built
  body-level calendar portal (`.wf-pool--selectmenu.wf-datepicker`,
  `role="dialog"` named *&lt;label&gt; calendar*). The native input keeps focus
  and value ownership; the calendar indicator is hidden. The input gets
  `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`.
- The portal holds previous/next month buttons, a polite live month title, a
  Monday–Sunday weekday strip and a `role="grid"` of six `role="row"` rows of
  42 `role="gridcell"` day buttons. Today is `aria-current="date"`, the chosen
  day `aria-selected="true"`, days outside the month `data-outside`, and days
  beyond `min`/`max` disabled with `aria-disabled="true"`. The focused input
  points at the highlighted day with `aria-activedescendant`.
- Click/`ArrowDown`/`Enter`/`Space` opens on the value (or today, clamped);
  arrows move ±1 day / ±7 days, `Home`/`End` go to Monday/Sunday,
  `PageUp`/`PageDown` change month (`Shift` a year), `Enter`/`Space` commits,
  `Escape` closes without changing, `Tab` closes. Hover highlights (mouse),
  clicking a day commits, the nav buttons shift the month, an outside pointer
  press closes.
- `--wf-fill` is 24% empty and 86% filled; `data-water-state` is `empty`,
  `filled` or `invalid`. A commit writes the native `.value`, fires native
  `input` and `change`, and emits `waterflow:input {value, length, percent}`
  and `waterflow:state {state:'selected'|'cleared', value, percent}`.
- `setState(field, "2027-03-01")` or `""` writes directly and emits the custom
  events; anything that is not an ISO date or empty string throws.
  `getState(field)` returns the ISO string. `destroy()` removes the portal and
  restores the input attributes.

### Time picker

```html
<label for="tide-time">Slack water at</label>
<input type="time" id="tide-time" data-water="time" value="18:30" step="300" />
```

- A real `<input type="time" data-water="time">` enhanced with a lazily built
  body-level portal (`.wf-pool--selectmenu.wf-timepicker`, `role="dialog"` named
  *&lt;label&gt; time picker*). `step` (seconds, default 60) sets the option
  spacing in the minute column; a step under 60 or an initial value with
  seconds turns on a seconds column. The native input keeps focus and value
  ownership and gets `aria-haspopup="dialog"`, `aria-expanded`,
  `aria-controls`.
- The portal holds a polite live display of the pending time, a row of columns
  (Hour, Minute, optional Second) where each column is a labelled
  `role="listbox"` of `role="option"` buttons, and a full-width Done button.
  Each current part is `aria-selected="true"`, the active column's row carries
  `data-active` and the input points at it with `aria-activedescendant`.
- Click/`ArrowDown`/`Enter`/`Space` opens on the current value; `ArrowUp`/
  `ArrowDown` step the active column (wrapping), `ArrowLeft`/`ArrowRight`
  switch column, `Home`/`End` jump to the ends, `PageUp`/`PageDown` step by
  five, `Enter` commits, `Escape` closes without changing, `Tab` closes.
  Clicking an option sets that part and advances a column; clicking the last
  column, Done or `Enter` commits. Hover previews (mouse only); an outside
  pointer press closes.
- `--wf-fill` is 24% empty and 86% filled; `data-water-state` is `empty`,
  `filled` or `invalid`. A commit writes the native `.value`, fires native
  `input` and `change`, and emits `waterflow:input {value, length, percent,
  hour, minute, second}` and `waterflow:state {state:'selected'|'cleared',
  value, percent, hour, minute, second}`.
- `setState(field, "06:45" | "06:45:30" | "")` writes directly (seconds are
  kept only in seconds mode) and throws on anything else; `getState(field)`
  returns the time string. `destroy()` removes the portal and restores the
  input attributes.

### Colour picker

```html
<label for="tide-color">Marker colour</label>
<input type="color" id="tide-color" data-water="color" value="#0c8b96" />
```

- A real `<input type="color" data-water="color">` styled as a 58 × 44 rounded
  swatch inside the pill, plus a real text input the library appends
  (`.wf-color__hex`, `maxlength="7"`, labelled *&lt;label&gt; hex colour*,
  `spellcheck="false"`) and a lazily built body-level swatch portal
  (`.wf-pool--selectmenu.wf-colourpicker`, `role="dialog"` named *&lt;label&gt;
  colour picker*, title *Choose a colour*).
- The portal grid is a `role="listbox"` of twelve `role="option"` buttons —
  Lagoon `#0c8b96`, Orange `#f08a24`, Grape `#8d46d8`, Apple `#4fae2f`, Berry
  `#2f6fd0`, Matcha `#7d9a2e`, Rose `#e0568a`, Midnight `#233f9e`, Coral
  `#ff6238`, Sun `#ffd166`, Ink `#072a31`, Paper `#fffdf4` — each named by
  colour name and hex, the current colour `aria-selected="true"` and the
  keyboard cursor `data-active` + `aria-activedescendant` on the input.
- Click/`ArrowDown`/`Enter`/`Space` opens on the current colour;
  `ArrowLeft`/`ArrowRight` move ±1 swatch, `ArrowUp`/`ArrowDown` move ±4,
  `Home`/`End` jump, `Enter`/`Space` commits, `Escape`/`Tab` close; hover
  previews and an outside press closes. In the hex field any parseable value
  (three or six hex digits, with or without `#`) applies live as you type;
  `Enter` commits with native events, `Escape` restores the current colour, and
  blur commits or reverts an unparseable entry. Invalid hex sets
  `aria-invalid="true"` on the field and `data-water-state="invalid"`.
- The pool sits at `--wf-fill` 0.56 (`--wf-color` carries the hex).
  `waterflow:input {value, hex, name, percent}` and `waterflow:state {state,
  value, hex, name, percent}` bubble on native edits, swatch commits, hex entry
  and API writes (`name` is the matching water-token name or `null`).
- `setState(field, "#0c8b96" | "#abc")` normalises to lowercase `#rrggbb`,
  syncs the hex field and emits both custom events (no native events); throws
  `Waterflow.setState: color state must be a hex colour like "#0c8b96"`
  otherwise. `getState(field)` returns the lowercase hex. `destroy()` removes
  the hex field and portal and restores the input attributes.

### File drop

```html
<label for="tide-files">Tide logs</label>
<input type="file" id="tide-files" data-water="filedrop" multiple
       data-water-prompt="Drop tide logs here or tap to browse"
       data-water-max-files="4" data-water-max-size="5242880" />
```

- A real `<input type="file" data-water="filedrop">` stretched invisibly over a
  rectangular pool, so the native chooser opens by tap, click, `Enter` or
  `Space`, while the pool shows a `.wf-drop__content` block with the prompt
  (`data-water-prompt`), a meta line, a hidden `role="list"` of file rows and a
  visually hidden `role="status" aria-live="polite"` announcer.
  `data-water-max-files` defaults to 4 and `data-water-max-size` (total bytes)
  to 5 MB; without `multiple` only the first file is kept.
- `dragenter`/`dragover` prevent default, add `data-water-dragover` to the
  pool and stamp a throttled ripple at the pointer; `dragleave`, `drop`, window
  `drop` and `dragend` end the drag state. Drop accepts the files, lists name
  and size per row, writes the list back onto `el.files` through a
  `DataTransfer` (guarded) and fires a native `change`. The meta reads
  *UP TO 4 FILES · 5.0 MB TOTAL* when empty, then *2 FILES · 128 KB* and
  *· OVER LIMIT* when `count > maxFiles || totalSize > maxSize`.
- `--wf-fill = 0.18 + 0.74 × clamp(max(count / maxFiles, totalSize / maxSize),
  0, 1)` (empty 18%, at either limit 92%); `data-water-state` is `empty`,
  `filled`, `over` or `invalid`. Sizes format in B/KB/MB/GB/TB.
- `waterflow:input {files: [{name, size, type}], count, size, percent, over}`
  and `waterflow:state {state, count, size, percent, over}` bubble after a drop
  or native pick. `getState(field)` returns the selected file names array;
  `setState` throws `Waterflow.setState: filedrop has no state — files are owned
  by the native input`. `destroy()` removes the generated content and status
  region.

### Dual-thumb range

```html
<p id="range-label">Tide window (metres)</p>
<div data-water="range" role="group" aria-labelledby="range-label" data-water-min-gap="1">
  <input type="range" min="0" max="10" step="0.5" value="2" aria-label="Tide window minimum" />
  <input type="range" min="0" max="10" step="0.5" value="7" aria-label="Tide window maximum" />
</div>
```

- Two real `<input type="range">` elements (first is the minimum, second the
  maximum) stacked in one channel; bounds and step are read from the first
  input and written back to both. Missing `aria-label`s become *&lt;label&gt;
  minimum* / *maximum*. The library appends two `aria-hidden` handle spans
  (`.wf-range__thumb--min` / `--max`) and draws the water band between them
  (`--wf-range-a`/`-b` on the pool; the shader receives the same fractions via
  `uRange`).
- Pointer presses on the pool choose the nearer thumb (at/left of the minimum
  picks `min`, at/right of the maximum picks `max`), focus that native input
  and drag on window `pointermove` until `pointerup`/`pointercancel`; the pool
  carries `data-water-active="min|max"` and `data-water-dragging="min|max"`.
  `Tab` reaches each real input and the browser's native range keys work; the
  library reacts to their `input` events. `data-water-min-gap` (default 0)
  keeps `lo ≤ hi − gap` for pointer, keyboard and API writes; values snap to
  the step grid.
- `--wf-fill` is the span `(hi − lo) / (max − min)`; `data-water-state="ready"`
  sits on the group, pool and both inputs. Each change fires a native `input`
  on the moved input (and `change` for keyboard/API, or at drag end).
- `waterflow:input {value, values, min, max, percent, span, which, source}`
  (`source` is `pointer`, `keyboard`, `native` or `api`) and
  `waterflow:state {state:'ready', values, min, max, percent, span, which}`
  bubble from the group.
- `setState(group, [lo, hi])` or `{min, max}` snaps, swaps if crossed, opens
  the pair to the minimum gap, clamps to the bounds and emits both custom
  events (no native events); anything else throws. `getState(group)` returns
  `[lo, hi]`. `destroy()` removes the handle spans and restores the inputs'
  attributes.

### Rating

```html
<p id="rating-label">Tide report rating</p>
<div data-water="rating" role="radiogroup" aria-labelledby="rating-label">
  <label class="wf-rating__item">
    <input type="radio" name="tide-rating" value="1" />
    <span class="wf-rating__glyph" aria-hidden="true">1</span>
    <span class="wf-sr-only">1 out of 5</span>
  </label>
  <!-- … one label + native radio per value … -->
</div>
```

- A `role="radiogroup"` of real radio inputs; each radio sits invisibly over
  its `.wf-rating__item` label. The library inserts an `aria-hidden`
  `.wf-rating__drop` span where one is missing and sets `data-water-on` on
  every label up to the selected one; non-touch hover previews the same fill.
  Clicking the already-selected label cancels the native click and clears
  every radio.
- `--wf-fill = 0.16 + 0.78 × value / max` (empty 16%, top 94%);
  `data-water-state` is `empty`, `selected` or `invalid` on the group and
  pool, and the pool carries `data-water-rating="N"`. `aria-invalid="true"` on
  the group mirrors to `invalid`.
- Native radio arrow keys fire `change`, which the library follows; it adds
  `Home`/`End` to select the first or last drop and focus it.
- `waterflow:input {value, index, max, percent}` and `waterflow:state
  {state:'selected'|'cleared', value, index, max, percent}` bubble on change.
  `setState(group, 4)` picks the radio by value (falling back to a 1-based
  position), string value/id or element; `null`, `0` or `""` clears; anything
  else throws. `getState(group)` returns the value or `null`. `destroy()`
  removes generated drops and restores checked state and attributes.

### Tag input

```html
<p id="tag-label">Reef tags</p>
<div data-water="tag" role="group" aria-labelledby="tag-label"
     data-water-name="reef-tags" data-water-max-tags="6" data-water-initial="reef, lagoon">
  <ul class="wf-tags__list" aria-label="Selected tags"></ul>
  <input class="wf-tags__entry" type="text" aria-label="Add a tag" autocomplete="off" />
</div>
```

- A real text entry (`.wf-tags__entry`, or the first `input[type="text"]`)
  beside a list that is cleared and rebuilt from `data-water-initial`
  (comma/semicolon/newline separated, trimmed, de-duplicated
  case-insensitively, capped at `data-water-max-tags`, default 6). Each tag is
  `li.wf-tags__chip[data-water-tag]` with `.wf-tags__text` and a real
  `button.wf-tags__remove` named *Remove &lt;tag&gt;*; one hidden
  `input.wf-tags__value` per tag is appended to the host with
  `name = data-water-name` (default `tags`). A hidden `role="status"
  aria-live="polite"` element reports *No tags selected*, *N tag(s)* or
  *N tags, maximum reached*.
- Typing `,`, `;` or a newline splits the entry on `input`; `Enter`, `,` and
  `;` commit it on keydown; `Backspace` in an empty entry removes the last
  tag. Chip × buttons remove their tag and return focus to the entry.
- `--wf-fill = 0.18 + 0.74 × min(count / 5, 1)`; `data-water-state` is
  `empty`, `filled` or `invalid`.
- `waterflow:input {tags, count, percent}` and `waterflow:state {state:
  'added'|'removed'|'updated'|'cleared', tags, count, percent, tag, source}`
  bubble. `setState(host, "reef, kelp")`, an array of strings or `null`
  replaces/clears the tags; anything else throws. `getState(host)` returns a
  copy of the array. `destroy()` restores the original list children, entry
  value and attributes and removes generated nodes.

### Password field

```html
<label for="vault-passphrase">Vault passphrase</label>
<input class="wf-password" type="password" id="vault-passphrase"
       data-water="password" autocomplete="new-password" spellcheck="false" />
```

- **Never dots.** The real `<input type="password">` owns focus, selection,
  keyboard editing, paste and autofill, but its text is rendered transparent
  (`color: transparent`, `-webkit-text-fill-color: transparent`,
  `-webkit-text-security: none`). The library appends an `aria-hidden`,
  `pointer-events: none` `.wf-password__drops` overlay containing one
  `.wf-password__drop` span per character plus a caret, so each typed or
  pasted character adds a drop and deleting removes one — including under
  `prefers-reduced-motion: reduce`, where drops are static and never fall back
  to bullets.
- **The value never leaves the input.** It is never written to page text,
  attributes, ARIA, live regions, console output, error messages, `debug()`
  output, snapshots or event details — events carry only length and strength
  metadata. The status text speaks strength as a word.
- Strength scores length ≥ 8, length ≥ 12, mixed case, a digit and a symbol:
  ≤ 1 is `weak`, 2 is `fair`, ≥ 3 is `strong`; empty is `empty`.
  `--wf-fill` is `{empty: 0.16, weak: 0.36, fair: 0.64, strong: 0.92}`; a
  three-segment `.wf-password__meter` lights one, two or three segments. The
  pool carries `data-water-strength`; `data-water-state` is `empty`, `weak`,
  `fair`, `strong` or `invalid`; the hidden `role="status"` (added to the
  input's `aria-describedby`) reads *Password strength: weak.*
- `waterflow:input {length, strength, score, percent}` and `waterflow:state
  {state, strength, score, percent, source}` bubble. `setState(input, string)`
  writes the native value and refreshes the mask; a non-string throws.
  `getState(input)` returns the native value — the application's own
  responsibility to keep. `destroy()` removes the overlay, meter and status.

### Calendar

```html
<div data-water="calendar" role="group" aria-labelledby="calendar-label"
     data-water-selected="2026-12-18" data-water-today="2026-12-19"
     data-water-min="2026-12-01" data-water-max="2027-02-28">
  <p class="wf-calendar__fallback">Calendar — enable JavaScript to pick a date.</p>
</div>
```

- The authored children are kept aside and replaced by a generated
  `.wf-calendar__panel`: prev/next month buttons, a `role="grid"` of six rows
  × seven real day buttons labelled by a polite live month title, and a
  Monday-first weekday header. Each day carries `data-iso`, an `aria-label`
  with the full date, `aria-selected="true"` on the chosen day,
  `aria-current="date"` on today, `data-outside` on adjacent-month days and
  disabled + `aria-disabled` outside `data-water-min`/`max`. Roving
  `tabindex` puts 0 on the active day only.
- Arrow keys move by day or week, `Home`/`End` jump to the week's ends,
  `PageUp`/`PageDown` move a month (`Shift` a year, day clamped), `Enter` or
  `Space` selects; moving across months flips the view. Prev/next disable at
  the bounds.
- `--wf-fill` is 0.30 empty and 0.78 selected; `data-water-state` is
  `empty` or `selected`. `waterflow:input {value, percent}` and
  `waterflow:state {state:'selected'|'cleared', value, month, year, percent,
  source}` bubble. `setState(host, "2027-01-05")` validates ISO and bounds,
  selects and moves the view; `""` clears; invalid or out-of-range throws
  (`… calendar state must be an ISO date string or ""` / `… calendar date is
  outside data-water-min/data-water-max`). `getState(host)` returns the ISO
  string or `""`. `destroy()` removes the panel and restores the authored
  children.

### Breadcrumb

```html
<nav data-water="breadcrumb" aria-label="Breadcrumb trail">
  <ol>
    <li><a href="/docs/">Docs</a></li>
    <li><span aria-current="page">Breadcrumb sample</span></li>
  </ol>
</nav>
```

- A real `<nav>` + `<ol>` trail with a generated `aria-hidden`,
  `pointer-events: none` `.wf-breadcrumb__lens` appended to the pool. The
  current item — `[aria-current="page"]`, else the last `<li>` — is measured
  against the pool into `--wf-crumb-x`/`--wf-crumb-w`, refreshed on resize,
  scroll, `document.fonts.ready` and `refresh()`. Links are never intercepted.
- `--wf-fill` is a constant 0.44; `data-water-state="ready"`. Breadcrumb has
  no state: it emits no events and `setState`/`getState` throw
  (`Waterflow.setState: breadcrumb has no state — follow its links`).
  `destroy()` removes the lens and restores the authored markup.

### Pagination

```html
<nav data-water="pagination" aria-label="Tide log pages"
     data-water-total="12" data-water-current="3" data-water-href="?page={page}">
  <a data-water-page="prev" aria-label="Previous page" href="?page=2">‹</a>
  <ol>
    <li data-water-page="1"><a href="?page=1">1</a></li>
    <!-- … one li per page … -->
  </ol>
  <a data-water-page="next" aria-label="Next page" href="?page=4">›</a>
</nav>
```

- Collects every numeric `li[data-water-page]` and its anchor plus optional
  prev/next arrows (`[data-water-page="prev"|"next"]`). Above seven pages the
  visible set is first, last and current ±1; other items get `hidden` and
  generated `li.wf-pagination__gap[aria-hidden]` ellipsis items are inserted
  before each jump. Hrefs are rewritten from `data-water-href` (default
  `?page={page}`), the current link gets `aria-current="page"` and
  `tabindex="0"` (others `-1`), and arrows get `aria-disabled="true"` +
  `tabindex="-1"` at the bounds.
- Clicking an enabled link selects the page and lets the browser navigate;
  disabled arrows cancel the click. With focus inside the nav,
  `ArrowLeft`/`ArrowRight`/`Home`/`End` select and focus the new current link.
  Lens geometry uses `--wf-page-x`/`--wf-page-w`;
  `--wf-fill = 0.18 + 0.74 × (current − 1) / (total − 1)`.
- `waterflow:state {state:'selected', page, current, total, percent, source}`
  bubbles. `setState(nav, 4)` (integer or digit string, 1..total) selects
  without navigating; anything else throws. `getState(nav)` returns the page
  number. `destroy()` removes gaps, restores hrefs/hidden/aria-current/
  tabindex and drops the lens.

### Stepper

```html
<div data-water="stepper" role="group" aria-labelledby="stepper-label" data-water-current="2">
  <button type="button" class="wf-stepper__step" data-water-step="choose" aria-controls="panel-choose">
    <span class="wf-stepper__index" aria-hidden="true">1</span>
    <span class="wf-stepper__label">Choose</span>
  </button>
  <!-- … more steps … -->
</div>
<p id="panel-choose">Step 1 — …</p>
```

- Steps are `[data-water-step]` buttons (anchors work too) whose
  `aria-controls` points at panels anywhere in the document. The initial step
  comes from `data-water-current` (1-based) or an authored
  `aria-current="step"`, else the first. Earlier steps become
  `data-water-state="completed"`, the active one `current` +
  `aria-current="step"`, later ones `upcoming` and disabled (`disabled` on
  buttons; `aria-disabled="true"` + `tabindex="-1"` on anchors). Non-active
  panels get `hidden`. A decorative `.wf-stepper__lens` is appended to the
  pool and positioned through `--wf-step-x/y/w/h`;
  `--wf-fill = 0.20 + 0.70 × index / (N − 1)`.
- Clicking a step moves to it when not disabled; `ArrowLeft`/`Home` move back
  (future steps stay locked) and focus follows.
- `waterflow:state {state:'selected', index, current, step, label, completed,
  total, percent, source}` bubbles. `setState(host, 2)` accepts a 1-based
  number/digit string, value, id, panel id, label (case-insensitive) or
  element; unknown input throws `Waterflow.setState: unknown stepper step
  "…"`. `getState(host)` returns the one-based current step. `destroy()`
  restores step attributes and each panel's original `hidden` value.

### Tree view

```html
<ul data-water="tree" role="tree" aria-labelledby="tree-label">
  <li class="wf-tree__item" role="treeitem" data-water-value="reef-shelf" aria-expanded="true" aria-selected="false">
    <div class="wf-tree__row">
      <button type="button" class="wf-tree__toggle"><span aria-hidden="true">▾</span></button>
      <span class="wf-tree__label">Reef shelf</span>
    </div>
    <ul class="wf-tree__group" role="group">
      <li class="wf-tree__item" role="treeitem" data-water-value="tide-pool" aria-selected="true">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Tide pool</span>
        </div>
      </li>
    </ul>
  </li>
</ul>
```

- Keeps the authored `role="tree"` / `role="treeitem"` / `role="group"`
  structure. Toggles get `aria-label` *Collapse/Expand &lt;label&gt;* and
  `tabindex="-1"`; a toggle is generated for parents without one. Collapsed
  groups are `hidden`; every item gets `aria-selected` and roving `tabindex`
  (0 on the visible active item). Values come from `data-water-value`, then
  id, then a label slug. A decorative `.wf-tree__lens` sits behind the
  selected row (`--wf-tree-x/y/w/h/op`); `--wf-fill` is a constant 0.42.
- `ArrowDown`/`ArrowUp` move among visible items, `Home`/`End` jump to the
  ends, `ArrowRight` expands or moves to the first child, `ArrowLeft`
  collapses or moves to the parent, `Enter`/`Space` select. Clicking a row
  selects; clicking a toggle only expands/collapses.
- `waterflow:state {state:'selected'|'cleared'|'expanded'|'collapsed', value,
  id, label, expanded, visible, total, percent, source}` and
  `waterflow:input {value, id, label, source}` bubble. `setState(tree,
  'tide-pool')` expands collapsed ancestors then selects; it also accepts an
  element, zero-based index, value, id or case-insensitive label, or `null`/
  `""` to clear; unknown input throws. `getState(tree)` returns the selected
  value or `null`. `destroy()` restores attributes and removes generated
  toggles and the lens.

### Bottom tab bar

```html
<nav data-water="bottomtabs" role="tablist" aria-label="Primary destinations">
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="guide" href="/docs/" aria-selected="true">
    <span class="wf-bottomtabs__icon" aria-hidden="true">◈</span>
    <span class="wf-bottomtabs__label">Guide</span>
  </a>
  <!-- … up to four more destinations … -->
</nav>
```

- A fixed pill bar in the thumb zone: the pool is `position: fixed`, centred
  with `width: min(calc(100% − 24px), 460px)` and placed
  `calc(max(12px, env(safe-area-inset-bottom)) + var(--demo-toast-lift, 112px)
  + 8px)` from the bottom (override `--demo-toast-lift` to clear a dock). The
  library sets `aria-orientation="horizontal"`, keeps `aria-selected` and
  roving `tabindex` in sync, and appends a thin `.wf-bottomtabs__lens`
  positioned with `--wf-bt-x`/`--wf-bt-w`. `--wf-fill` stays 0.
- Clicks select and then follow the link (enabled links are never prevented;
  `aria-disabled="true"` cancels). With focus in the tablist,
  `ArrowLeft`/`ArrowRight` cycle, `Home`/`End` jump to the ends and focus
  follows.
- `waterflow:state {state:'selected', index, tabId, href, panelId, total,
  percent:0, source}` bubbles. `setState(nav, 2)` accepts a zero-based index
  or digit string, tab element, tab id, element id, label
  (case-insensitive) or href; unknown input throws. `getState(nav)` returns
  the zero-based active index. `destroy()` restores tab attributes and
  removes the lens and pool.

### Command palette

```html
<button type="button" data-water="commandpalette" aria-controls="site-palette">
  Open command palette
</button>
<dialog class="wf-palette" id="site-palette" aria-labelledby="palette-title">
  <h2 id="palette-title">Jump to</h2>
  <input class="wf-palette__input" type="search" aria-label="Search commands">
  <ul class="wf-palette__list" role="listbox" aria-label="Matches">
    <li><a class="wf-palette__option" role="option" href="/docs/">Getting started</a></li>
    <li><a class="wf-palette__option" role="option" href="/docs/api/" data-water-keywords="events methods">API</a></li>
  </ul>
  <p class="wf-palette__empty" hidden>No matches.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>
```

- A real trigger `<button data-water="commandpalette">` paired with a native
  modal `<dialog class="wf-palette">` found through `aria-controls` (else the
  next sibling `<dialog>`); a missing dialog id is generated. The trigger gets
  `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`; the dialog
  gets the `data-water-dialog` marker and the active theme tokens copied
  inline. The search input is upgraded to `role="combobox"` with
  `aria-autocomplete="list"` and `aria-expanded`, linked to the
  `role="listbox"` of `role="option"` anchors (options may sit inside `<li>`
  rows) and given ids where missing; the input's `aria-activedescendant`
  follows the active option, which is marked `data-active`.
- Typing filters by a case-insensitive substring over each option's text plus
  its `data-water-keywords`, hiding non-matching list items with the native
  `hidden` attribute and showing the authored `.wf-palette__empty` element
  when nothing matches (options stay in the DOM). `Ctrl`/`Cmd`+`K` toggles the
  palette from anywhere on the page unless focus is already in an input,
  textarea or contenteditable while it is closed. With the dialog open,
  `ArrowUp`/`ArrowDown` wrap through the visible options, `Home`/`End` jump to
  the ends, `Enter` closes the dialog before clicking the active real link
  (state `selected`), and pointer movement over a row updates the active
  option. `Escape` (native `cancel`), a backdrop click and any
  `[data-dialog-close]` close it and return focus to the trigger.
- Trigger fill is `0.40` closed and `0.88` open over a 66% ink scrim;
  `data-water-state` is `closed`/`open` on the trigger and pool.
- Emits `waterflow:state {state:'open'|'closed'|'selected', open, source,
  results, total}` (a selection adds `id`, `href`, `label` and `query`) and
  `waterflow:input {query, results, total, active, activeId, source}`; `source`
  is `trigger`, `shortcut`, `api`, `escape`, `backdrop`, `close-button`,
  `select` or `native`. `setState(trigger, true | false | 'open' | 'closed')`
  opens with native `showModal()` (resetting the query) or closes;
  `getState(trigger)` returns a boolean. `destroy()` closes the dialog and
  restores the trigger, input, empty message and option ids exactly.

### Table of contents

```html
<nav class="wf-toc" data-water="toc" aria-label="On this page">
  <a href="#overview" aria-current="location">Overview</a>
  <a href="#options">Options</a>
  <a href="#api">API</a>
  <a href="#accessibility">Accessibility</a>
</nav>
```

- A real `<nav data-water="toc">` of `<a href="#id">` anchors pointing at real
  section ids (links whose target does not exist are ignored). Author
  `aria-current="location"` on one link to pick the starting section,
  otherwise the first linked section starts active. A decorative `aria-hidden`,
  `pointer-events: none` `span.wf-toc__lens` is appended to the pool and
  positioned through `--wf-toc-x`/`-y`/`-w`/`-h`; the active link carries
  `aria-current="location"` and the pool's focus point tracks the active link.
- An `IntersectionObserver` (`rootMargin: -18% 0px -62% 0px`, thresholds
  `[0, 0.05, 0.2, 0.5, 0.8]`) watches the target sections and selects the most
  visible one, so scrolling moves the lens without a scroll listener. Clicking
  a link selects it and lets the browser scroll normally; with focus in the
  nav, `ArrowDown`/`ArrowUp` wrap through the links and `Home`/`End` jump to
  the ends while focus follows.
- `--wf-fill = 0.24 + 0.60 × index / (n − 1)` over a 64% ink scrim;
  `data-water-state="active"` on the nav and pool.
- Emits `waterflow:state {state:'active', index, id, label, href, total,
  percent, source}` with `source` `pointer`, `keyboard`, `observer` or `api`.
  `setState(nav, …)` accepts a zero-based index or digit string, a link
  element, a target element or descendant, a section id, `#id`, href or label
  (case-insensitive); unknown input throws `Waterflow.setState: unknown toc
  section "…"`. `getState(nav)` returns the zero-based active index.
  `destroy()` disconnects the observer, removes the lens and restores the
  authored `aria-current` attributes.

### Notification centre

```html
<div data-water="notifications" data-water-empty="You are all caught up.">
  <button type="button" class="wf-notif__bell" aria-label="Notifications">
    <svg viewBox="0 0 24 24" aria-hidden="true">…</svg>
  </button>
  <ul class="wf-notif__source">
    <li data-water-notification data-water-id="n1" data-water-title="Tide table refreshed"
        data-water-time="09:40" data-water-level="info" data-water-unread>
      Tide table refreshed
    </li>
    <li data-water-notification data-water-id="n2" data-water-title="Moon phase updated"
        data-water-time="Yesterday" data-water-level="info">
      Moon phase updated
    </li>
  </ul>
</div>
```

- A real bell `<button class="wf-notif__bell">` and a source list
  (`.wf-notif__source`) of `[data-water-notification]` items whose
  `data-water-id` (fallback `note-N`), `data-water-title` (fallback text
  content), `data-water-time`, `data-water-level`
  (`info`/`success`/`warning`/`error`) and boolean `data-water-unread` describe
  each entry. On mount the source list is hidden in place, a decorative
  `aria-hidden` `span.wf-notif__badge` is appended to the bell and the bell's
  `aria-label` carries the unread count.
- Opening lazily builds a body-level `.wf-notif-panel` portal (`role="dialog"`,
  `aria-labelledby`) holding a heading, a `role="list"` whose rows are rebuilt
  from the source items, an empty message (`data-water-empty`) and a polite
  `role="status"` line. Each row has a real *Mark read*/*Read* button (disabled
  once read) and a real *Dismiss* button, both named with the notification
  title. The panel opens below the bell or flips above when there is more
  room, clamps inside 12 px viewport margins and scrolls its list internally;
  focus moves to the first enabled row button. `Escape`, an outside pointer
  press or scroll, or a resize closes it and returns focus to the bell.
- Trigger fill is `0.30` closed and `0.84` open over a 66% ink scrim;
  `data-water-state` is `closed`/`open` on the host and pool.
- Emits `waterflow:state {state:'open'|'closed'|'read'|'dismissed', open,
  unread, total, id?, source}` with `source` `trigger`, `api`, `escape`,
  `outside`, `resize` or `button`. `setState(host, true | false | 'open' |
  'closed')` opens or closes; `getState(host)` returns a boolean. Mark-read and
  dismiss change only the library's working copy; `destroy()` removes the
  badge and portal and restores the authored source list's `hidden` state and
  the bell's ARIA attributes exactly.

### Drawer

```html
<button type="button" data-water="drawer" aria-controls="filters-drawer">
  Open filters
</button>
<dialog class="wf-drawer" id="filters-drawer" data-water-side="right" aria-labelledby="filters-title">
  <h2 id="filters-title">Filters</h2>
  <p>Narrow the results by depth band and region.</p>
  <button type="button" data-drawer-close>Close</button>
</dialog>
```

- A real trigger `<button data-water="drawer">` paired with a native modal
  `<dialog class="wf-drawer" data-water-side="right" | "left" | "bottom">`
  found through `aria-controls` (else the next sibling `<dialog>`). The trigger
  gets `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`; the
  dialog gets the `data-water-dialog` marker and the active theme tokens
  copied inline. `right` (default) pins the sheet to the right edge, `left` to
  the left edge and `bottom` across the bottom (`min(360px, 100vw − 40px)`
  wide; `100vh` tall for side sheets, up to `80vh` for the bottom sheet,
  safe-area inset respected).
- Opening uses native `showModal()` (top layer, inert background, focus
  containment); `Escape` (native `cancel`), a backdrop click and any
  `[data-drawer-close]`/`[data-dialog-close]` close it and return focus to the
  trigger. The `::backdrop` is the theme ink at 72% and the sheet carries a
  66% ink scrim.
- Trigger fill is `0.42` closed and `0.90` open; `data-water-state` is
  `closed`/`open` on the trigger and pool.
- Emits `waterflow:state {state:'open'|'closed', open, side, source}` with
  `source` `trigger`, `api`, `escape`, `backdrop`, `close-button` or `native`.
  `setState(trigger, true | false | 'open' | 'closed')` opens with `showModal()`
  or closes and returns focus (throws `Waterflow: drawer dialog element not
  found` if the dialog is missing); `getState(trigger)` returns a boolean.
  `destroy()` closes an open dialog and restores the authored attributes.

### Popover

```html
<button type="button" data-water="popover" aria-controls="slack-panel" data-water-align="start">
  Next slack water
</button>
<div class="wf-popover__panel" id="slack-panel" role="dialog" aria-labelledby="slack-title">
  <h3 id="slack-title">Next slack water</h3>
  <p>The channel turns at 14:20 for about twenty minutes.</p>
  <a href="/tides/">Full tide table</a>
</div>
```

- A trigger `<button class="wf-popover__trigger" data-water="popover"
  aria-controls="…" data-water-align="start" | "end">` paired with an authored
  `.wf-popover__panel[role="dialog"]` (found through `aria-controls`, else the
  next sibling matching `.wf-popover__panel, [role="dialog"]`; a missing panel
  id is generated). The panel is hidden in place on mount and keeps its own
  role, heading and focusable children; the trigger gets `aria-haspopup="dialog"`,
  `aria-expanded` and `aria-controls`.
- On open the panel moves into a fixed body portal
  `.wf-pool--selectmenu.wf-popover` (reusing the select-menu material,
  `data-water-ui`, the trigger's resolved z-index) with its own theme tokens
  and water surface (fill `0.66`). It is positioned below the trigger,
  aligned to its start (default) or end edge, flips above when there is not
  enough room and clamps inside 8 px viewport margins (width
  `min(320px, max(200px, vw − 16px))`). Focus moves to the first focusable
  child; `Escape` closes from inside the portal and returns focus to the
  trigger; an outside pointer press or scroll closes without stealing focus.
  On close and on `destroy()` the panel is put back in its original parent at
  its original next-sibling slot with its id and `hidden` state restored.
- Trigger fill is `0.38` closed and `0.86` open over a 66% ink scrim;
  `data-water-state` is `closed`/`open` on the trigger and pool.
- Emits `waterflow:state {state:'open'|'closed', open, source}` with `source`
  `trigger`, `api`, `escape`, `outside`, `resize` or `native`.
  `setState(trigger, true | false | 'open' | 'closed')` opens or closes
  (throws `Waterflow: popover panel not found` when opening without a panel);
  `getState(trigger)` returns a boolean. `destroy()` removes the portal and
  restores the authored panel in place.

### Alert banner

```html
<div class="wf-alert" data-water="alert" data-water-level="warning" role="status" aria-live="polite">
  <span class="wf-alert__icon" aria-hidden="true">!</span>
  <p class="wf-alert__body">Small craft advisory until dusk.</p>
  <button type="button" class="wf-alert__dismiss" data-water-dismiss>Dismiss</button>
</div>
```

- A live-region banner — `role="status"` with `aria-live="polite"`, or
  `role="alert"` for urgent errors; the authored role stays — with
  `data-water="alert"`, an initial `data-water-level` of `info`, `success`,
  `warning` or `error` (unknown values normalise to `info`) and a real
  `[data-water-dismiss]` button. On mount the level is mirrored into
  `data-water-state` on the control and pool, maps to the fill — 46%, 54%, 60%
  and 68% — and tints the shader crest by zone (0–3) over a 66% ink scrim.
- Pressing dismiss sets the native `hidden` attribute on the control, hides the
  pool wrapper, drops the fill to 0 and moves the state to `dismissed`. A
  `MutationObserver` on `data-water-level` and `hidden` re-applies author-side
  changes: removing `hidden` restores the banner and its level.
- Emits `waterflow:state {state, level, dismissed, percent, source}` with
  `source` `dismiss`, `api` or `attribute`. `setState(alert, 'info' |
  'success' | 'warning' | 'error' | 'dismissed')` (case-insensitive; setting a
  level after dismissal un-hides and restores it; anything else throws
  `Waterflow.setState: alert state must be …`); `getState(alert)` returns the
  current level (the last level while dismissed). `destroy()` restores the
  authored `hidden`, `data-water-level` and `data-water-state` attributes.

### Skeleton loader

```html
<div class="wf-skeleton"
     data-water="skeleton"
     data-water-lines="4"
     aria-busy="true"
     aria-label="Loading the species list"></div>
```

- An empty host with `data-water="skeleton"`, `data-water-lines` (clamped 1–8,
  default 4), an authored `aria-busy="true"` and `aria-label`. On mount the
  library appends a generated `div.wf-skeleton__blocks` (`aria-hidden="true"`,
  `data-water-ui`) to the pool holding `data-water-lines` `span.wf-skeleton__line`
  bars whose cycling widths (92%, 78%, 86%, 62%, 88%, 74%, 82%, 58%) are
  written as `--wf-sk-w` and whose stagger index is `--wf-sk-i`.
- `--wf-fill` is a constant 0.40 over a 62% ink scrim; `data-water-state` is
  `loading` or `ready`. In CSS fallback the bars play `wf-skeleton-shimmer`
  (1.6 s ease-in-out, staggered per bar); in WebGL a slow diagonal wash drifts
  across the pool — under `prefers-reduced-motion: reduce` the shimmer stops.
  `ready` hides the blocks with the native `hidden` attribute and flips
  `aria-busy` to `"false"`; `loading` shows them again.
- Emits `waterflow:state {state:'loading'|'ready', busy, lines, percent,
  source}`. `setState(skeleton, 'loading' | 'ready')` (case-insensitive;
  anything else throws `Waterflow.setState: skeleton state must be "loading"
  or "ready"`); `getState(skeleton)` returns the state string. `destroy()`
  removes the generated blocks and restores the authored `aria-busy`,
  `data-water-state` and `hidden` attributes.

### Spinner

```html
<div class="wf-spinner" data-water="spinner" role="progressbar" aria-label="Loading the tide table">
  <span class="wf-spinner__ring" aria-hidden="true"></span>
</div>
```

- A 56 × 56 circular pool around a real `role="progressbar"` host with an
  authored `aria-label` (or `aria-labelledby`) and one authored decorative
  `span.wf-spinner__ring` (`aria-hidden="true"`). It is non-interactive: no
  tab stop, no focus ring.
- In WebGL mode the ring is hidden in CSS and the shader draws the rotating
  accent arc over the pool (the frame loop keeps the pool animating); in CSS
  fallback the ring shows and rotates with `wf-spinner-turn` (0.9 s per turn).
  `--wf-fill` is a constant 0.56 over a 62% ink scrim; `data-water-state` is
  `spinning`. Under `prefers-reduced-motion: reduce` the CSS ring animation
  stops and the WebGL arc holds still, leaving a visible still progress ring.
- It has no settable state: `setState(spinner, …)` and `getState(spinner)` both
  throw (`Waterflow.setState: spinner has no state — it spins until removed`);
  `debug()` reports `state: 'spinning'`, `spinning: true` and `percent: 0.56`.
  `destroy()` removes the pool and restores authored attributes exactly.

## Themes

Water colour is themeable. Eight juice-and-water presets ship in the CSS, the
shaders and the TypeScript union:

| Preset | `data-water-theme` | Base | Deep | Accent | Ink |
| --- | --- | --- | --- | --- | --- |
| Water (default teal) | `water` | `#0c8b96` | `#04505f` | `#5ee6d8` | `#072a31` |
| Orange juice | `orange` | `#f08a24` | `#7c3305` | `#ffc56e` | `#2b1406` |
| Grape juice | `grape` | `#8d46d8` | `#37105e` | `#d2acff` | `#1b0930` |
| Apple juice | `apple` | `#4fae2f` | `#1d4d12` | `#a8e86e` | `#102a09` |
| Berry water | `berry` | `#2f6fd0` | `#0e2a63` | `#bcdbff` | `#081b3d` |
| Matcha | `matcha` | `#7d9a2e` | `#2d3d0c` | `#cfe36e` | `#1a2205` |
| Rose water | `rose` | `#e0568a` | `#7a1c3f` | `#ffc0d4` | `#3a0a1e` |
| Midnight | `midnight` | `#233f9e` | `#0a1238` | `#c4d0ff` | `#050a20` |

Every preset — and every derived custom palette — recolours **all** water
layers: the WebGL2 depth tint, caustics, waterline, rim, spill, slider/switch
ribbons, caret/reading lenses, selected-tab, radio, select and select option-list
and toggle lenses, the checkbox mark, toast drops and rings, and progress/meter crests; the CSS still-water
fallback surfaces and fills; focus
rings; and page text or icons that reference the theme tokens.

Declarative use — put the attribute on the capture root (or `<body>`) and
override individual controls where needed:

```html
<body data-water-theme="orange">
  <button type="button" data-water>Brew a cup</button>
  <button type="button" data-water data-water-theme="grape">Grape button</button>
</body>
```

Or control it from JavaScript:

```js
const wf = Waterflow.init({ root: '#page', theme: 'orange' });

wf.setTheme('grape');                                 // preset → writes data-water-theme on the root
wf.setTheme('#00a86b');                               // hex → derives a full palette
wf.setTheme({ base: '#0a84ff', accent: '#ffd166' });  // custom tokens, the rest derived from base
wf.setTheme(null);                                    // back to the default "water"
wf.getTheme();   // { name, label, base, mid, deep, light, hi, accent, ink, focus, tint, deepMix, hiMix }
```

- **Precedence:** a root `data-water-theme` attribute beats the `theme` option.
  `setTheme(string)` writes that attribute so markup stays the source of truth;
  `setTheme(object)` clears the attribute and applies the object; `setTheme(null)`
  resets to `water`. A `data-water-theme` on one `[data-water]` control overrides
  the global theme for that pool only. Changes re-render immediately; in WebGL2
  mode the snapshot is re-captured so the pool rim refracts the new colours.
- **Custom colours:** a hex string or `{ base }` object derives `mid`, `deep`,
  `light`, `hi`, `accent`, `ink`, `focus` and the three shader vectors (`tint`,
  `deepMix`, `hiMix`). Derivation lifts `accent`/`focus`/`hi` and darkens
  `ink`/`deep` so text and scrims stay legible on any base. Override any token
  explicitly, e.g. `{ name: 'orange', accent: '#ffd166' }` keeps the orange
  palette and replaces only the accent.
- **Validation:** unknown names, non-hex colours and objects without a base
  throw a descriptive `Error` (from `init({ theme })` or `setTheme(...)`).
- **Event:** `waterflow:theme` bubbles from the root (`scope: 'instance'`) or
  from an overridden control (`scope: 'control'`, with `detail.control`):
  `{ theme, palette, scope, control?, instance }`, where `theme` is the preset
  name or `'custom'`.
- **Generated tokens:** the root and each pool get `--wf-w-base`, `--wf-w-mid`,
  `--wf-w-deep`, `--wf-w-light`, `--wf-w-hi`, `--wf-w-accent`, `--wf-w-ink` and
  `--wf-w-focus`. Pools without their own override inherit the root's inline
  values (ancestor CSS attribute selectors still work). `destroy()` removes the
  inline variables it wrote.
- **Demo & example:** the demo's fixed bottom dock shows all eight chips
  (`Water`, `Orange`, `Grape`, `Apple`, `Berry`, `Matcha`, `Rose`, `Midnight`);
  on phones each chip stacks its swatch above its label so all eight fit one
  row at 390 px (two rows at 320 px), every chip at least 44 × 44 px and inside
  the viewport, and the toast dock lifts above it automatically. From 700 px the
  dock returns to horizontal pill chips. From 1000 px the dock becomes a
  vertical right-edge rail (62 px wide, chips 48 × ≥44 px) in a reserved 76 px
  right gutter so it never covers page content; the toast dock drops back to
  the bottom edge (`--demo-toast-lift: 0px`). Chips call `setTheme()`, keep
  `aria-pressed` in sync and follow `waterflow:theme` events. The plain example
  sets `data-water-theme="orange"` on `<body>` with no JavaScript call.
- **Contrast:** the contrast section measures all eight presets in both
  renderers, including each dock chip as its own case, so every palette meets
  the same WCAG AA rule (see [Legibility over pools](#legibility-over-pools)).

## Launch screen

`Waterflow.launch(options?)` mounts a full-viewport launch screen — a title, a
line of copy and, over a sheet of water, the library's own **Button component**
(the same component as a page's `[data-water]` button: same `<button
data-water>` wrapped in `.wf-pool--button`, same pool fill and spill, wake and
ripple, theming, labels and accessibility) — and drains the whole screen away
when that button is pressed. It is self-contained: it does not need `init()`,
and it drives the start control with a private `WaterflowInstance` created for
the overlay only. That private instance is not returned by `getInstances()`,
and its canvas, pool and announcer are removed together with the overlay when
the launch finishes or is skipped.

```js
import Waterflow from './dist/waterflow.js';

const launch = Waterflow.launch({
  title: 'Water', accent: 'flow',
  text: 'The water drains down the screen and the page opens.',
  buttonLabel: 'Tap to launch',
  theme: 'water',
  duration: 3300,
  once: false,
  onFinish: ({ reason, theme, duration, mode }) => console.log('launched', reason),
});

launch.skip();   // end it now (reason "skipped")
```

**What happens.** While the overlay is up it is a modal dialog
(`role="dialog"`, `aria-modal="true"`, labelled by the title and described by
the copy). Every other child of `<body>` is saved, then made `inert` and
`aria-hidden="true"`, and the document gets `html.wf-launch-open`; the page
behind never moves. The launch button is the library's Button component — a
native `<button type="button" data-water>` wrapped in the same `.wf-pool--button`
(own canvas, pool, `Filling N%` → `Spilled!` labels and polite announcer) as any
other button, mounted by the private instance with `loadingMs: 520`,
`successMs: duration + 120`, `labels: { loading: 'Filling {percent}%', success:
'Spilled!' }` and `announcements: { loading: 'Filling the launch pool.',
success: 'Opening the page.' }`. It is focused when the screen opens; `Tab`
stays on it, and a tap on the water backdrop refocuses it so `Enter`/`Space`
still launch.

Above the eyebrow sits the brand mark — the Refractive Pill from
`brand/mark.svg`, inlined as a decorative SVG at 96–120 px (`clamp(96px, 9vw,
120px)`, so 96 px at 390 px and about 115 px at 1280 px). Its water gradient
stops read the theme's `--wf-w-*` variables written on the overlay, so the
mark's water follows `theme` like the rest of the screen, and it melts with
the other copy during the drain.

Press click, tap, `Enter` or `Space`: the Button component enters its loading
state — the button pool fills for 520 ms, the button gets `aria-busy="true"` and
`aria-disabled="true"`, its label counts `Filling 1%` … `Filling 100%`, and the
component's polite live region says “Filling the launch pool.” Pressing again is
ignored while it fills. It then enters its success state (`Spilled!`,
`aria-busy="false"`, `aria-disabled="true"`, “Opening the page.”) while the
drain runs for `duration` (default 3300 ms). At that moment the Button's pool
spills — droplets and streams around the pill, drawn on its own viewport-aligned
canvas inside the control host — and the host keeps its shape for 500 ms
(`--wf-launch-spill-hold`) so the spill is seen before the host melts; the
full-screen drain and the title/copy melts still start immediately, and the
hold shrinks on short durations so hold + melt finish inside `duration`
(default: 500 ms hold + 2508 ms melt = 3008 ms of 3300 ms):

- **WebGL2:** the water sheet is painted by a per-column shader. Every vertical
  column has its own delay and duration — narrow columns clear first — so the
  water edge breaks into ragged fingers instead of a straight line. Faster
  rivulets and single drops run ahead with thin trails that clear last,
  falling off the bottom edge. Pointer and touch add wake rings anywhere on the
  sheet.
- **CSS fallback (no WebGL2, shader failure or context loss):** layered
  `.wf-launch__strip` masks, streams and drops move at different speeds and
  positions, so the screen drips rather than sliding as one block.
- **Text melts in place:** the title, copy and button stretch downward, drip
  through a moving mask and fade, while a pre-blurred static ghost cross-fades
  over the title and copy (no animated CSS `filter: blur()`) — no solid block
  travels across the screen, and the page behind stays still and is revealed
  through the widening gaps. The button host waits out the 500 ms spill hold
  before it stretches, so the Button's spill is visible first.
- **When the drain ends** the overlay removes itself, `inert`/`aria-hidden` and
  focus are restored, `onFinish(detail)` is called once and `window` receives
  `waterflow:launched`. Focus goes to `focusTarget` (element or selector), else
  the previously focused element, else `main` / `[role="main"]`.
- **`Escape` dismisses the screen at once** — no fill or drain — with reason
  `'skipped'`, removing the overlay and restoring `inert`/`aria-hidden`, focus
  and the page exactly like `controller.skip()`.

The screen appears on **every visit and reload** by default (`once: false`) and
writes nothing to storage. With `once: true` it is shown once per browser and
later calls skip it: showing it writes `localStorage['waterflow:launch:seen'] =
'1'`, and later calls finish at once with reason `'once'`.

### Launch options

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `title` | `string` | `'Waterflow UI'` | Title line. |
| `accent` | `string` | `''` | Optional accented part appended to the title (e.g. `'flow'` → Water**flow**). |
| `eyebrow` | `string` | `'WATER AS INTERFACE MATERIAL'` | Small line above the title; `''` hides it. |
| `text` | `string` | explanatory sentence | Copy under the title (also the dialog's description); `''` hides it. |
| `buttonLabel` | `string` | `'Tap to launch'` | Idle label of the library Button component (during fill it shows `Filling N%`, on spill `Spilled!`). |
| `hint` | `string` | `'ENTER OR SPACE WORKS TOO'` | Small line under the button; `''` hides it. |
| `note` | `string` | fallback note | Small footnote under the hint; `''` hides it. |
| `theme` | preset \| `'#rrggbb'` \| `{ base, … }` | `'water'` | Same theme input as `init({theme})`; recolours the shader sheet, the CSS fallback and the button pool. Invalid themes throw. |
| `duration` | `number` | `3300` | Drain length in milliseconds after the fixed 520 ms fill. Every per-column delay/duration, rivulet and drop timing and the melt animations are proportional to it, so any value speeds up or slows down the whole drain coherently; values below 150 ms are raised to 150. The button host's 500 ms spill hold shrinks on short durations so hold + melt finish inside the drain. |
| `once` | `boolean` | `false` | `true` shows the launch once per browser (localStorage) and skips later visits; `false` shows it on every visit and reload. |
| `skip` | `boolean` | `false` | `true` skips the launch entirely — no overlay is built and the finish reason is `'skipped'`. |
| `focusTarget` | `Element \| string` | previous focus, else `main` / `[role="main"]` | Where focus lands when the launch ends or is skipped. |
| `onFinish` | `(detail) => void` | — | Called once when the launch finishes or is skipped. |

`detail` is `{ reason, theme, duration, mode }`: `reason` is `'done'`,
`'skipped'`, `'reduced-motion'` or `'once'`; `theme` is the resolved theme name
(or `'custom'`); `mode` is `'webgl'`, `'css'` or `'none'` (when skipped).

### Launch controller

`launch(options?)` returns a controller immediately:

| Member | Description |
| --- | --- |
| `element` | The overlay element while the screen is on screen, otherwise `null`. |
| `skip()` | End the launch at once with reason `'skipped'` (safe to call more than once; does nothing once the launch has finished). |
| `destroy()` | Remove the overlay, listeners, timers and animation frame without calling `onFinish` or dispatching the event. |
| `debug()` | Read-only diagnostics: `state`, `finishReason`, `mode`/`modeReason`, `drainProgress`, `time`, `duration`, `fillMs`, `spillHoldMs`, `theme`, `columns` (per-column `left`, `width`, `delay`, `dur`, `finish`), `columnCount`, `clearedColumns`, `remainingColumns`, `rivulets`, `drops`, `wakes`, `energy`, `still`, canvas size, `buttonFocused`, `htmlOpen`, `button` (the start control's live Button-component state: `{ library: true, kind: 'button', instanceId, mode, modeReason, state, label, progress, focused, canvas, pool: { fill, spillTime, energy, still, theme, themeBase } }`, or `null` once gone) and `buttonInstanceError` (`null` normally; a string if the private instance or its pool could not be created). |

### Declarative (no-code) launch

Put `data-water-launch` on any element — it is only a configuration marker and
is never shown (the examples use a hidden `<div>`) — and include the library
script. On load the library builds the launch from the element's attributes:

```html
<link rel="stylesheet" href="dist/waterflow.css" />
<div hidden data-water-launch
     data-water-launch-title="Water" data-water-launch-accent="flow"
     data-water-launch-theme="orange"
     data-water-launch-duration="1200"
     data-water-launch-focus="#content"
     data-water-launch-once></div>
<script src="dist/waterflow.global.js"></script>
```

| Attribute | Maps to |
| --- | --- |
| `data-water-launch-title`, `-accent`, `-eyebrow`, `-text`, `-button`, `-hint`, `-note` | `title`, `accent`, `eyebrow`, `text`, `buttonLabel`, `hint`, `note` |
| `data-water-launch-theme` | `theme` |
| `data-water-launch-duration` | `duration` (number) |
| `data-water-launch-focus` | `focusTarget` (selector) |
| `data-water-launch-once` | `once` — `false`/`0`/`off`/`no` turns it off; any other value turns it on |
| `data-water-launch-skip` | `skip` — same boolean rules |

Auto-mount runs from the ES module (`dist/waterflow.js`) and the plain script
(`dist/waterflow.global.js`) on `DOMContentLoaded` (with a 100 ms fallback),
mounting the first `[data-water-launch]` element it finds. Pages without one
are untouched.

### Launch event

| Event | Detail | Fired when |
| --- | --- | --- |
| `waterflow:launched` (on `window`) | `{reason, theme, duration, mode}` | A launch finished (`'done'`) or was skipped (`'skipped'`, `'reduced-motion'`, `'once'`). Not fired by `destroy()`. |

### Launch performance

Measured with headless Playwright Chromium on Windows (NVIDIA RTX 3080 via
ANGLE D3D11 unless noted) on a 390×844 DPR 2.625 touch viewport (launch DPR
1.5) and a 1280×800 DPR 1 desktop viewport, over one 3.3 s drain per run:

| Renderer | Viewport | CPU throttle | Before: fps / p99 / max / frames > 33 ms / dropped | After: fps / p99 / max / frames > 33 ms / dropped |
| --- | --- | --- | --- | --- |
| GPU | phone 390×844 | 1× | 49.1 / 100.0 ms / 183.4 ms / 8 / 36 | 60.0 / 16.8 ms / 16.8 ms / 0 / 0 |
| GPU | phone 390×844 | 4× | 50.3 / 83.3 ms / 183.4 ms / 6 / 32 | 60.0 / 16.8 ms / 16.8 ms / 0 / 0 |
| GPU | desktop 1280×800 | 1× | 49.1 / 83.3 ms / 183.4 ms / 7 / 36 | 59.4 / 16.8 ms / 50.0 ms / 1 / 2 |
| GPU | desktop 1280×800 | 4× | 49.1 / 100.0 ms / 183.2 ms / 7 / 36 | 59.7 / 16.8 ms / 33.3 ms / 0 / 1 |
| SwiftShader (software) | phone 390×844 | 1× | 8.1 / 150.1 ms / 150.1 ms / 26 / 167 | 6.9 / 166.7 ms / 166.7 ms / 23 / 177 |
| SwiftShader (software) | phone 390×844 | 4× | 7.5 / 166.7 ms / 166.7 ms / 24 / 169 | 6.6 / 166.8 ms / 166.8 ms / 22 / 177 |
| SwiftShader (software) | desktop 1280×800 | 1× | 6.3 / 183.4 ms / 183.4 ms / 21 / 179 | 5.3 / 200.0 ms / 200.0 ms / 18 / 184 |

What was slow, and what changed:

- **Hash work per pixel in the WebGL2 drain shader.** The fragment shader
  recomputed `fract(sin(...))` seeds for the rivulet and drop shapes on every
  pixel of every frame. The seeds are constant for the life of the overlay, so
  they are now computed once in JavaScript and uploaded as uniform arrays
  (`uRivA`, `uRivB`, `uDropA`, `uDropB`, `uDropC`); the shader only reads
  them. The same rivulets, drops and trails are drawn.
- **Animated `filter: blur()` in the CSS melt.** The title and copy animated
  their blur every frame. Each now has a static pre-blurred ghost layer
  (title `blur(9px)`, copy `blur(5px)`) that cross-fades over the text with
  opacity, and the base text mask is no longer re-applied while draining;
  `will-change` is set on the layers that actually animate.
- **Unchanged:** the 3300 ms default `duration`, the ragged per-column drain
  (narrow columns clear first), rivulets and drops falling off the bottom
  edge, the in-place text melt, the CSS fallback (same static ghosts, no
  animated blur) and the reduced-motion skip.

On the GPU path the drain went from dropping 32–36 frames per run to 0–2, with
no frame over 33 ms on the phone viewport even at 4× CPU throttling. The
SwiftShader rows are software WebGL with no GPU and are listed for
completeness: they were already far below real time and are slightly lower
after the change (6.9 vs 8.1 fps on the phone viewport) because the static
blurred ghost layers still have to be composited in software. Browsers with a
working GPU take the GPU path.

### Launch limits and fallbacks

- **Needs JavaScript.** With JavaScript disabled no overlay is created; the
  page is simply visible.
- **Reduced motion skips the screen.** When `prefers-reduced-motion: reduce`
  matches, `launch()` builds no overlay and finishes at once with reason
  `'reduced-motion'`.
- **Still water without WebGL2.** When WebGL2 is unavailable, the shader fails
  or the context is lost, the launch switches to layered CSS masks for the same
  drain; the button still fills and the overlay still removes itself.
- **One launch at a time.** Calling `launch()` while another launch is on
  screen removes the older overlay first.
- **No arbitrary-element drain.** The launch always drains its own
  full-viewport overlay; draining a custom container or a region of your page is
  deliberately out of scope.

## Documentation site

The documentation is a static site published at <https://waterflowui.loc.cc/>
— the live demo on `/` and docs under `/docs/`. It is generated from `docs/` by
`node scripts/build-docs.mjs` (zero dependencies, Node ≥ 18) into `site/`:
fifty-two pages plus `404.html`, `sitemap.xml`, `robots.txt`, `_headers`,
`_redirects`, the `/docs/getting-started/` redirect and copies of `dist/`
(7 files), `brand/` (5), `examples/plain.html`, `styles.css`, `demo/demo.css`
and `demo/demo.js` (74 files in total). `node scripts/build-docs.mjs --check`
fails if `site/` is out of date. Every page is a complete HTML document
(`lang="en"`, its own title, meta description and trailing-slash canonical on
`https://waterflowui.loc.cc`), loads `dist/waterflow.css`, `styles.css` and
the single module script `demo/demo.js`, carries the eight-theme dock
(`#theme-dock`: a fixed bottom bar below 1000 px, a right-edge vertical rail in
a reserved 76 px gutter from 1000 px) and the `brand/favicon.svg` icon. Design tokens and the
design-system notes live in `docs/design-system/waterflow-ui/` (`OVERRIDES.md`
records where Waterflow's own decisions win over the UI UX Pro Max guidance).

| Page | URL | Kind |
| --- | --- | --- |
| Live demo | `https://waterflowui.loc.cc/` | showroom: all controls live, no code |
| Getting started | `https://waterflowui.loc.cc/docs/` | guide |
| Themes | `https://waterflowui.loc.cc/docs/themes/` | guide |
| API reference | `https://waterflowui.loc.cc/docs/api/` | guide |
| Browser support | `https://waterflowui.loc.cc/docs/browser-support/` | guide |
| Button … Launch (01–47) | `https://waterflowui.loc.cc/docs/button/` … `https://waterflowui.loc.cc/docs/launch/` | one component page per control and for the launch screen |

### The live demo (`/`)

The demo is the showroom: **no code blocks and no reference cards**. After
the launch screen drains away, the hero poster holds the **Dive in** button
and its hint, and its masthead link (`#docs-nav-toggle`, 44 px, "Jump to the
site index") jumps to the index on the page. The **site index** follows
(`section#site-index`, "Find your way") — the shared navigation rendered live
inside `#page`: a *Jump to a page* `<select>` (`#site-jump`, 52 options in
three optgroups, whose options open in the library's water listbox), a Waterflow Tabs tablist (`#site-tabs`: Get started /
Components) with a water lens, a **Live demo** home link marked current
(`a.site-index__home`), and two tab panels of **real links** — four guides and
forty-seven component/launch pages (`a.site-index__link`, 51 links), each
≥ 44 px tall, in one column at every width (full-width select, full-width
tabs, then the one-column Components list stacked below). Both the select and
the tablist carry `data-water`, so they are the library's own Select and
Tabs controls: **forty-eight pools** share the page's canvas (forty-six controls
plus these two). The bands below stack in one vertical column: the
introduction ("The material is water.") with the LiquidGlass credit, the
slider stage ("Ride the current"), then **one full-width band per control**
(`03–46 / …`,
each a live preview card whose title is a link to the component's page —
`a.kit-card__link`, `id="card-link-<slug>"`; the card's accessible name still
comes from its control label, `aria-labelledby` → `switch-label`,
`field-label`, `textarea-label`, `combobox-label`, `number-label`,
`code-label`, `search-label`, `date-label`, `time-label`, `color-label`,
`filedrop-label`, `range-label`, `rating-label`, `tag-label`,
`password-label`, `calendar-label`, `breadcrumb-label`, `pagination-label`,
`stepper-label`, `tree-label`, `bottomtabs-label`, `commandpalette-label`,
`toc-label`, `notifications-label`, `drawer-label`, `popover-label`,
`alert-label`, `skeleton-label`, `spinner-label` or the card title),
followed by `47 / THE LAUNCH SCREEN` ("Drain to reveal"), which pairs the
**Replay launch** button (`#replay-launch`) with a link to `/docs/launch/`.
The linked colophon closes the page (project links — GitHub repository,
Author, Email — plus site links to `/docs/`, `/examples/plain.html` and
`#site-index`). The hero reads **"Water that flows."**
(`WATER` / `THAT.` / `flows.`). The hero also links to the Button page
(`a.hero-docs__link`, "Button page →", mono uppercase cobalt above the striped
band), and the Slider stage lead links to the Slider page
(`a.stage__docs-link`, "Slider page →", bold accent colour on the dark band);
both sit above the page art, are real keyboard tab stops with a visible focus
ring, and have 44 px hit height. Between the Button hint and the striped tide
band the hero adds one row of project links (`.hero-links`):
`https://github.com/AIProS212026/waterflow-ui` (GitHub repository),
`https://github.com/AIProS212026` (Author) and `mailto:Maplemule10001@gmail.com`
(Email) — real links, 44 px targets, the external two `target="_blank"
rel="noopener noreferrer"`, and real Tab stops before the site index in
Chromium and Firefox (WebKit's engine default skips anchors).

**Mount on scroll.** Every component band on the demo — the hero Button
(`#pool-button`), the Slider stage (`#current`) and all forty-four remaining
control bands (stages 01–46) — carries `data-water-band="lazy" data-lazy`.
`demo.js` excludes the controls inside those bands from the first
`Waterflow.init()` pass with `data-water-defer` and mounts them only when an
IntersectionObserver sees the band within 96 px of the viewport: it removes
the defer attribute, marks the band `data-water-band="mounted"` and calls
`instance.refresh()` on the one shared instance. No pool, wrapper or canvas
work is done for a band below the fold until it is approached, while the
controls themselves are ordinary visible HTML in the document at all times
(so they stay readable and usable with JavaScript off). The site index's Tabs
and Select and the toast dock stay eager so the instance always has something
to boot with; scrolling a band into view mounts it permanently and `destroy()`
removes every pool and restores the authored DOM.

- **Launch screen — "Tap to launch" — every visit, every reload, on the demo
  only.** The demo opens through the library's own `Waterflow.launch()` call
  (`demo/demo.js`) — the same public entry point documented under
  [Launch screen](#launch-screen) — with `title: 'Water'`, `accent: 'flow'`,
  `theme: 'water'`, `duration: 3300`, `once: false` and
  `focusTarget: '#page'`. The overlay is a modal dialog (`role="dialog"`,
  `aria-modal="true"`) with the library's Button component — the same
  component as **Dive in** — focused over a live water sheet. Press
  click/tap/`Enter`/`Space`: the Button component fills its pool (520 ms,
  labels `Filling N%` → `Spilled!`), then the whole screen drains for 3300 ms —
  in WebGL2 the water sheet tears into uneven vertical fingers (narrow columns
  clear first) while rivulets, drops and thin trails run ahead and clear
  last, falling off the bottom edge; without WebGL2 layered CSS masks move at
  different speeds so it drips instead of sliding. The title, copy and button
  liquefy in place (stretched downward, mask-dripped, faded, with a
  pre-blurred static ghost cross-fading over the title and copy) while the
  demo page behind is `inert` + `aria-hidden`, stays completely still and is
  revealed through widening gaps. When the drain ends the overlay removes
  itself, focus moves to `#page`, the demo's own single shared canvas is
  untouched, and `window` receives `waterflow:launched` with
  `{reason: 'done', theme: 'water', duration: 3300, mode: 'webgl' | 'css'}`.
  `Escape` (or `controller.skip()`) dismisses the screen at once — no fill or
  drain — with `reason: 'skipped'`, restoring focus and the page.
  **Replay launch** in Stage 06 calls `Waterflow.launch()` again with the
  same options. The screen is shown on **every visit and every reload**
  (`once: false`); it stores no flag. It fails open by design:
  - **No JavaScript:** the overlay is created by JavaScript, so none exists;
    the whole demo page (hero, introduction, component cards, controls) is
    visible and usable.
  - **`prefers-reduced-motion: reduce`:** `launch()` skips the screen — no
    overlay is built — and finishes with reason `'reduced-motion'`.
  - **No WebGL2:** the launch switches to its CSS water fallback (layered
    `.wf-launch__strip` masks with streams and drops); the Button component
    still fills in its CSS surface and drains the overlay.
  - **Module script blocked or crashed:** the launch never runs, so the plain
    demo page is what loads.
  The other fifty-one pages never auto-launch; `/docs/launch/` has its own
  **Replay launch** button that runs the same `Waterflow.launch()` with
  `focusTarget: '#replay-launch'`.
- **Site index — built from the library's own Tabs and Select.** One shared
  `siteIndex()` template renders the navigation on the demo (live) and in the
  docs shell (static, wired by `demo.js`): a *Jump to a page* select with 52
  options in three optgroups (Live demo; Get started; Components) that open in
  the Waterflow select's water listbox on the demo (the long list scrolls inside
  the floating menu), two tabs
  (Get started / Components), a **Live demo** home link, and panels of real
  `<a href>` links — 51 guide and component/launch links, each ≥ 44 px tall, with
  the current page marked `aria-current="page"`. There is no numbered rail
  anywhere. On the demo the masthead toggle is an anchor to `#site-index`; on
  docs pages the same 44 px button (`aria-controls="docs-nav"`, "Open site
  index") opens the `#docs-nav` drawer holding the static copy of the index,
  which stops above the fixed theme dock. Tab stays inside the open drawer;
  Esc, the scrim or a link closes it and returns focus to the toggle; choosing
  a link navigates to that page and marks it current. The drawer is the only
  index layout at every width — there is no static sidebar, and the toggle
  stays visible on desktop; the demo's anchor stays visible too. Both the tabs
  and the select work without Waterflow on docs
  pages: the tablist switches panels in place (click and arrow keys) and the
  select follows its value. With JavaScript off a `<noscript>` stylesheet
  hides the select and tab controls and shows both link panels — every
  destination remains a real link — and the docs index becomes a plain
  in-flow section.
- **Phone and desktop layout.** Mobile-first from 320 px up; every width is
  one stacked vertical column of full-width bands (no side rail, no two-column
  rows) capped at 460 px below 700 px, 720 px at 700–999 px and 1180 px from
  1000 px, with the single `--u` variable growing type and pool sizes. Desktop
  section headings are scaled down: `.stage--pool .kit-card__title` is
  `clamp(30px, 2.9vw, 38px)` from 700 px (it measured 56–63 px at 1280–1440 px
  before), `.kit-card__label` 28 px (was 34 px), `.kit-title`
  `clamp(40px, 4.4vw, 56px)`, `.intro-title` `clamp(44px, 4.8vw, 64px)`,
  `.current-title__script` `clamp(34px, 3.8vw, 54px)` and
  `.current-title__big` `clamp(56px, 7.6vw, 104px)`. The site index stays one
  column at every width: full-width select, full-width tabs, then the 47-link
  Components list stacked below. The theme dock stacks each chip's swatch above
  its label so all eight chips fit one row at 390 px (two rows at 320 px); from
  700 px the chips become a horizontal pill row. From 1000 px the dock moves
  out of the content flow altogether: a 62 px vertical rail pinned 10 px from
  the right edge inside a reserved 76 px right gutter (`--dock-reserve: 76px`,
  `body { padding-right: var(--dock-reserve) }`), every chip 48 × ≥44 px, so it
  never covers the column, the colophon or a docs article. The shared canvas
  and the forty-eight pools track live window resizes (1440 → 390 → 1280 recaptures
  the snapshot and moves every pool with its control).

### Guides and component pages

- **Guides** (`/docs/`, `/docs/themes/`, `/docs/api/`, `/docs/browser-support/`):
  a lead, an "On this page" list of the h2s, prose, code blocks (label +
  `Copy` button; clicking copies the snippet, announces `Copied: <label>` in
  the visually hidden polite live region `#doc-copy-status` and resets after
  about 1.8 s), tables inside focusable horizontal-scroll regions and link
  cards — and no live water sample: guide pages never mount the library.
- **Component pages** (`/docs/button/` … `/docs/launch/`, one per control in
  sidebar order plus the launch screen, numbered `01`–`47`): breadcrumb →
  kicker `Component 0N` + `<h1>` + lede → a **live sample**
  (`section.kit-card.doc-sample#page`, also the page's Waterflow capture root)
  → **What it does** → **Use it for / Not for** → **Options** (`<dl>`) →
  **Markup & examples** (code blocks with Copy) → **API** (`<table>`) →
  **Accessibility** → **Related** cards → previous/next pager. Each of the
  forty-six control pages mounts exactly one pool over one shared canvas
  (`LIVE WATER` on the topbar status pill; `STILL WATER · CSS` without WebGL2,
  where the sample keeps a CSS still-water surface and stays interactive).
  `/docs/launch/` mounts nothing until **Replay launch** is pressed: that runs
  the library's launch modal over the page (`#doc-main` inert + `aria-hidden`,
  focus on the launch button), Esc/skip closes it with reason `'skipped'`,
  removes the overlay, clears `wf-launch-open` and returns focus to
  `#replay-launch`.
- **Every page** carries the eight-theme dock (the bottom bar on phones and
  tablets, the right-edge rail from 1000 px): choosing a theme sets
  `body[data-water-theme]`, `--wf-w-accent` and the pool themes, and pressing
  Water resets. Docs pages start with a `Skip to content` link
  (`href="#doc-main"`), keep a sticky top bar (brand mark linking home; on
  component pages the renderer status pill beside it), and stack in one
  full-width single column at every width — the article is capped at 1180 px
  from 1000 px (`36px 0 72px` padding) and sits inside the reserved rail
  gutter. The site index is the off-canvas `#docs-nav` drawer opened by the
  44 px "Open site index" toggle at every width (no static sidebar; focus kept
  inside while open, Esc/scrim close returns focus to the toggle), the "On
  this page" TOC stays in the DOM but `display: none` at every width, and the
  docs footer carries the project links (GitHub repository, Author, Email) and
  site links beside the sitemap; `404.html` emits the same `doc-footer()`
  above the theme dock. The site index's tabs and select in the docs shell are
  wired by `demo.js` without mounting Waterflow, so guide pages stay
  water-free.
- **Contrast**: docs text runs are sampled from rendered pixels at 390 px in
  the Water and Midnight themes, with and without WebGL2, on four docs pages
  (`/docs/`, `/docs/themes/`, `/docs/button/`, `/docs/api/`), against WCAG AA
  (4.5:1 normal, 3:1 large) — the same text-hidden screenshot sampler the
  `contrast` section uses on the demo and plain example. The live sample card
  on component pages is excluded there because the `contrast` section already
  samples the same controls in every theme and renderer.
- **Plain example on wide screens.** From 900 px the article widens to an 840 px
  centred column with larger type, panel padding and control readouts; below
  900 px it is unchanged.

## Options

`Waterflow.init(options)` (or `init(root)` / `init(selector)`):

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `root` | `Element \| string` | `<body>` | Element to snapshot and overlay. One instance per root. |
| `selector` | `string` | `"[data-water]"` | Selector for controls inside the root. Non-water elements matched by a custom selector are ignored unless they are a supported kind. |
| `theme` | `'water' \| 'orange' \| 'grape' \| 'apple' \| 'berry' \| 'matcha' \| 'rose' \| 'midnight' \| '#rrggbb' \| object` | `'water'` | Initial water palette. A root `data-water-theme` attribute, if present, takes precedence. See [Themes](#themes). |
| `labels` | `{loading?, success?}` | `Filling {percent}%`, `Spilled!` | Button label templates. `{percent}` is replaced with 0–100. |
| `announcements` | `{loading?, success?}` | — | Polite live-region text for the button's loading and success states. |
| `loadingMs` | `number` | `1850` | Button fill duration. |
| `successMs` | `number` | `2300` | Spill/drain duration. |
| `toastMs` | `number` | `3200` | Toast auto-hide; `0` keeps it shown. |
| `toastDrops` | `number` | `5` | Drops in a toast's arrival, rounded and clamped to 1–12 (`1` gives a single centred drop). `data-water-drops` or `showToast` `{ drops }` overrides per toast. |
| `toastSpeed` | `number` | `1` | Toast arrival speed multiplier, clamped to 0.25–3 (higher is faster; `1` = the 500 ms timeline). `data-water-speed` or `showToast` `{ speed }` overrides per toast. |
| `maxDpr` | `number` | `2` | Cap on devicePixelRatio for capture and canvas backing store. |
| `observe` | `boolean` | `true` | Re-capture on debounced DOM mutations, resize and layout changes. Scrolling does not re-capture. |
| `onModeChange` | `({mode, reason, instance}) => void` | — | Called whenever the renderer switches between `webgl` and `css`. |

## JavaScript API

```js
import Waterflow, { init, getInstances, launch, version } from 'waterflow-ui';
```

- `Waterflow.init(options?)` → `WaterflowInstance` (idempotent per root)
- `Waterflow.getInstances()` → live instances in creation order
- `Waterflow.launch(options?)` → `WaterflowLaunch` controller for the
  full-viewport launch screen (self-contained; uses a private unregistered
  instance for its Button component — see [Launch screen](#launch-screen))
- `Waterflow.version` → `"0.1.1"`

Instance members:

| Member | Description |
| --- | --- |
| `id`, `root`, `elements` | Numeric instance id, capture root, managed control elements in document order. |
| `refresh()` → `Promise<boolean>` | Rescan for new unclaimed controls, re-capture the page and redraw. Returns true when WebGL2 is running. |
| `setState(target, state)` | Drive a control yourself; state is sticky until you change it (button) or until its normal timer (toast). `target` is an element or a selector resolved inside the instance. See the table below. |
| `getState(target)` | Read the state in the same units. |
| `showToast(target, message, options?)` | Show a toast with a message. Rejects non-toast targets. `options` is `{ drops?, speed?, duration? }` — each overrides `data-water-drops` / `data-water-speed` / `data-water-duration` and the instance `toastDrops` / `toastSpeed` / `toastMs` for this show only (clamped ranges as above; a number as the third argument means `{ duration }`). |
| `setTheme(theme)` | Change the water theme at runtime: preset name, hex colour, theme object, or `null` to reset to `water`. See [Themes](#themes). |
| `getTheme()` | Current resolved palette (cloned): name, label, eight colour tokens and the `tint` / `deepMix` / `hiMix` shader vectors. |
| `destroy()` | Remove canvas, pools, listeners, observers and timers; restore original DOM attributes, button label, tab/panel attributes, disclosure panels (`aria-expanded` + `hidden`), meter `value`, field/radio attributes, checkbox `checked`/`indeterminate`, select selection, toggle `aria-pressed`, textarea/menu/dialog/tooltip/combobox generated attributes and portalled panels (closing an open dialog/menu/tooltip/combobox/date/time/colour picker and removing inline theme tokens), badge level, table row order and `aria-sort` (unwrapping the table), toast text, the new Batch 2 generated parts (number stepper buttons and hold timers, one-time code cell attributes, search clear/meta and result `hidden` state, date/time/colour portal panels and the colour hex field, file-drop content/list/status, dual-range thumb spans and input attributes) and the root inline theme variables. Aftermath: controls keep working natively. |
| `debug()` | Read-only diagnostics: mode/reason, loop `running`, active `theme`, pools (energy, fill, focus, focusY, hover, hoverU, hoverV, alpha, indeterminate, time, `theme`, `themeBase`), controls (including the per-kind fields: textarea `lines`/`wrappedLines`/`caretX`/`caretY`, menu `open`/`items`/`activeIndex`, dialog `open`/`dialogId`, tooltip `open`/`source`/`bubbleId`, badge `level`, table `rows`/`headers`/`activeRow`/`sortColumn`/`sortDirection`, combobox `open`/`activeIndex`/`options`/`total`; number `value`/`min`/`max`/`step`/`percent`/`invalid`; code `length`/`filled`/`total`/`complete`/`percent`/`activeIndex`; search `value`/`length`/`results`/`total`/`percent`; date `value`/`open`/`active`/`percent`; time `value`/`hour`/`minute`/`second`/`open`/`activeSegment`/`hasSeconds`/`stepSeconds`; color `value`/`hex`/`hexInvalid`/`percent`/`open`/`activeIndex` (state `'selected'`/`'invalid'`); filedrop `count`/`size`/`percent`/`names`/`maxFiles`/`maxSize`/`over`/`dragging`; range `values`/`min`/`max`/`gap`/`percent`/`span`/`active`/`dragging`), renderer frame stats, snapshot size, listener/observer counts. |
| `snapshotDataUrl()` | PNG data URL of the current page snapshot, or `null`. |

`setState` / `getState` per kind:

| Kind | `setState(target, …)` | `getState(target)` |
| --- | --- | --- |
| Button | `'idle' \| 'loading' \| 'success'` — manual loading counts to `Filling 100%` and stays there until changed; manual success stays spilled until changed. | `'idle' \| 'loading' \| 'success'` |
| Slider | *not supported* — throws; use the native `.value` + `input`. | *not supported* — throws. |
| Switch | `true \| false` | `boolean` (`.checked`) |
| Tabs | zero-based index, tab element, or tab id (`'tab-reef'` or `'#tab-reef'`) | selected index |
| Progress | number in the element's own units, or `null` for indeterminate | number, or `null` when indeterminate |
| Toast | `'shown'` (reuses the current text or last message; a no-op if there is none) or `'hidden'` | `'shown' \| 'hidden'` |
| Field | a string — written to the element's `.value`; state and `--wf-fill` update and `waterflow:input` fires | string (`.value`) |
| Radios | zero-based index, radio value (`'reef'`), radio id (`'radio-reef'` or `'#radio-reef'`), or the radio element | selected radio's value, or `null` when none |
| Disclosure | `true \| false \| 'open' \| 'closed'` | `boolean` (`expanded`) |
| Meter | number in the element's own units (clamped to `min..max`) | number (clamped value) |
| Checkbox | `true \| false \| 'mixed'` (also `'on'`, `'off'`, `'indeterminate'`, `'checked'`, `'unchecked'`) | `'mixed'` when indeterminate, otherwise `boolean` (`.checked`) |
| Select | zero-based index, option value (`'reef'`), option label (case-insensitive), option id (`'#opt-reef'`), the option element, or a numeric string | selected option's value, or `null` when nothing is selected |
| Toggle group | array of values/indices/ids to press exactly those; `true`/`false` for all/none; one value, index, id, button element or numeric string to press only that one | `string[]` — pressed button values in DOM order |
| Textarea | a string — written to `.value`; wrapping, caret lens, state and `--wf-fill` update and `waterflow:input` fires; non-strings throw | string (`.value`) |
| Menu | `true \| false \| 'open' \| 'closed'` | `boolean` (open) |
| Dialog | `true \| false \| 'open' \| 'closed'` — opens with `showModal()` or closes and syncs the trigger; throws if no dialog element was found | `boolean` (open) |
| Tooltip | `true \| false \| 'shown' \| 'hidden'` | `'shown' \| 'hidden'` |
| Badge | `'low' \| 'mid' \| 'high'` — also reactive to `data-water-level` | level string |
| Card | *not supported* — throws `card has no state` (display-only) | *not supported* — throws. |
| Table | *not supported* — throws `table has no state`; sort with the header buttons | *not supported* — throws; read `aria-sort` and rows. |
| Combobox | a string — written to `.value`, closes the list and refreshes fill/caret/state; non-strings throw | string (`.value`) |
| Number stepper | a finite number (or numeric string) — snapped to `step`, clamped to `min..max`, refreshes fill/state and emits `waterflow:input` + `waterflow:state`; `null` or `""` clears; non-finite throws | number, or `null` when empty |
| One-time code | a string — sanitised per cell pattern, distributed across the cells, refreshes fill/state and emits `waterflow:input` + `waterflow:state` (`waterflow:complete` when it fills the last cell); non-strings throw | concatenated cell string |
| Search | a string — written to `.value`, closes the clear button, refreshes fill/state and emits `waterflow:input` + `waterflow:state` without native events; non-strings throw | string (`.value`) |
| Date picker | an ISO `YYYY-MM-DD` date or `""` — written directly, refreshes fill/state and emits `waterflow:input` + `waterflow:state`; invalid dates throw | ISO date string, or `""` |
| Time picker | `HH:MM`, `HH:MM:SS` or `""` — written directly without snapping to `step`, refreshes fill/state and emits `waterflow:input` + `waterflow:state`; invalid strings throw | time string, or `""` |
| Colour picker | a hex colour (`#0c8b96`, `#abc`, bare `0c8b96`) — normalised to lowercase `#rrggbb`, synced to the native input and hex field, emits `waterflow:input` + `waterflow:state`; non-hex throws | lowercase `#rrggbb` |
| File drop | *not supported* — throws `filedrop has no state — files are owned by the native input` | `string[]` — selected file names |
| Dual-thumb range | `[lo, hi]` or `{ min, max }` — snapped, swapped if crossed, widened to `data-water-min-gap`, refreshes fill/state and emits `waterflow:input` + `waterflow:state`; non-finite values throw | `[lo, hi]` |

Invalid targets, unknown states and out-of-range indices throw an `Error` with a
message naming the problem (for example `Waterflow.setState: unknown tab "99"`,
`Waterflow.setState: unknown radio "nope"`, `Waterflow.setState: meter state must be a number`,
`Waterflow.setState: unknown select option "nope"`, `Waterflow.setState: unknown toggle "nope"`,
`Waterflow.setState: checkbox state must be true, false or "mixed"`,
`Waterflow.setState: unknown badge level "nope"`,
`Waterflow.setState: number state must be a finite number`,
`Waterflow.setState: date state must be an ISO date (YYYY-MM-DD) or ""`,
`Waterflow.setState: time state must be an HH:MM or HH:MM:SS string or ""`,
`Waterflow.setState: color state must be a hex colour like "#0c8b96"`,
`Waterflow.setState: range state must be [min, max] or { min, max } with finite numbers`,
`Waterflow.setState: filedrop has no state — files are owned by the native input`,
`Waterflow.setState: card has no state — it is display-only`).

## Events

Dispatched on the control element with `bubbles: true`; listen on the control,
the root, or `document`. (`waterflow:launched` is the exception: it is
dispatched on `window`.)

| Event | Detail | Fired when |
| --- | --- | --- |
| `waterflow:mode` (on the root) | `{mode, reason, instance}` | Renderer mode changes: `webgl` ↔ `css`. |
| `waterflow:theme` (on the root or an overridden control) | `{theme, palette, scope: 'instance' \| 'control', control?, instance}` | Global or per-control theme changed (`init({theme})` setup, `setTheme()`, or a `data-water-theme` attribute change). |
| `waterflow:state` | button: `{state, progress}`; switch: `{state:'on'\|'off', checked}`; tabs: `{state:'selected', index, tabId, panelId}`; toast: `{state:'shown'\|'hidden', message}`; radios: `{state:'selected', index, value, optionId, name}`; disclosure: `{state:'open'\|'closed', expanded}`; checkbox: `{state:'off'\|'mixed'\|'on', checked, indeterminate}`; select: `{state:'selected', index, value, optionId, label}`; toggle group: `{state:'on'\|'off', index, active, value, pressed, count}`; menu/dialog: `{state:'open'\|'closed', open, source}`; tooltip: `{state:'shown'\|'hidden', open, source}`; badge: `{state, level, percent}` (level changes only); combobox: `{state:'selected', index, value, label}`; number: `{state, value, percent}`; one-time code: `{state, value, length, filled, total, percent}`; search: `{state:'searched'\|'cleared', value, results, length}`; date: `{state:'selected'\|'cleared', value, percent}`; time: `{state:'selected'\|'cleared', value, percent, hour, minute, second}`; colour: `{state, value, hex, name, percent}`; file drop: `{state, count, size, percent, over}`; dual-thumb range: `{state:'ready', values, min, max, percent, span, which}` | State transitions, including programmatic ones. |
| `waterflow:input` | slider: `{value, percent}`; field: `{value, length, percent}`; textarea: `{value, length, percent, lines}`; combobox: `{value, length, percent}`; number: `{value, number, min, max, step, percent}`; one-time code: `{value, length, filled, total, percent, activeIndex}`; search: `{value, length, percent, results}`; date: `{value, length, percent}`; time: `{value, length, percent, hour, minute, second}`; colour: `{value, hex, name, percent}`; file drop: `{files: [{name, size, type}], count, size, percent, over}`; dual-thumb range: `{value, values, min, max, percent, span, which, source}` | A control's value changed. |
| `waterflow:complete` | one-time code: `{value, length}` | A one-time code became full (once per fill-to-complete transition). |
| `waterflow:progress` | progress: `{value, min, max, percent, indeterminate}`; meter: adds `{zone, low, high, optimum}` (and `indeterminate:false`) | Progress or meter value/zone changed. |
| `waterflow:sort` | `{column, index, direction, rows}` — `direction`: `'ascending' \| 'descending'` | A Table header button sorted its rows. |
| `waterflow:launched` (on `window`) | `{reason, theme, duration, mode}` — `reason`: `'done' \| 'skipped' \| 'reduced-motion' \| 'once'`; `mode`: `'webgl' \| 'css' \| 'none'` | A launch finished or was skipped (not fired by `destroy()`). |

## Renderer modes and fallbacks

The mode is on `instance.debug()`, on the `waterflow:mode` event, on each pool
(`data-water-mode="webgl|css"`), and on the canvas (`data-mode`). Reasons:

| Reason | Meaning |
| --- | --- |
| `booting` | CSS still water is shown until the first snapshot finishes. |
| `ready` | WebGL2 canvas is live. |
| `reduced-motion` | `prefers-reduced-motion: reduce`; CSS still water, transitions disabled. |
| `webgl2-unavailable` | No WebGL2 context; CSS still water. |
| `capture-failed` | The SVG snapshot did not load or timed out; CSS still water. |
| `shader-failed` | Shader program failed to build; CSS still water. |
| `context-lost` | The WebGL context was lost; CSS still water. `refresh()` builds a fresh canvas and context. |
| `no-controls` | Nothing matched; nothing is mounted. |
| `destroyed` | After `destroy()`. |

In CSS mode the library does not render; each pool shows a `.wf-css-surface`
with `.wf-css-fill` driven by `--wf-fill`, `--wf-on` and `--p`, and the native
control stays interactive. The render loop stops whenever nothing is moving
(zero `requestAnimationFrame` calls at rest in WebGL2 mode) and restarts on the
next interaction. In CSS and reduced-motion modes the Button's click-driven
loading → success → idle sequence is stepped by a 50 ms timer while the button
is busy — the same timings as the WebGL2 loop, with no `requestAnimationFrame`
calls; a manual `setState(…, 'success')` stays sticky.

## Styling hooks

Set these custom properties on the root, a pool, or any ancestor:

| Property | Default | Purpose |
| --- | --- | --- |
| `--wf-z-canvas` | `9000` | z-index of the shared canvas. |
| `--wf-z-pool` | `9001` | z-index of pool wrappers. |
| `--wf-w-base`, `--wf-w-mid`, `--wf-w-deep`, `--wf-w-light`, `--wf-w-hi`, `--wf-w-accent`, `--wf-w-ink`, `--wf-w-focus` | preset values | Theme tokens. The stylesheet defines all eight presets on `:root` / `[data-water-theme="…"]`; the library writes inline values on the root and on overridden pools. |
| `--wf-scrim` | per kind (56–68%) | Quiet ink scrim painted over a text-bearing pool, below the control. Per-pool rules set button 66%, disclosure 66%, field 66%, tabs 57%, radios 56%, toast 58%, select 62%, toggle 58%, selectmenu 66%, textarea 66%, menu 68%, dialog 66%, tooltip 68%, badge 64%, card 62%, table 62%, combobox 66%, number 66%, code 66%, search 66%, date 66%, time 66%, color 66%, filedrop 66%; override on a `.wf-pool--<kind>` to tune. |
| `--wf-placeholder` | `#ffffff` | Field placeholder colour (set on the field control, used by `::placeholder`). |
| `--wf-ink`, `--wf-focus`, `--wf-teal-deep` | `#072a31`, `#fffdf4`, `#04505f` | Legacy fallbacks for focus outlines/halos and slider grip lines when the `--wf-w-*` tokens are not present. |

If your page has its own stacked layers (a fixed toast dock, sticky headers),
raise the canvas/pool values or your layers above them — the demo uses
`--wf-z-canvas: 30; --wf-z-pool: 40`, and the plain example uses `10`/`20` with
its toast dock at `30`. The Toast's falling-drops overlay takes
`calc(var(--wf-z-pool, 9001) - 1)`, with the pool's resolved z-index copied
onto the overlay as `--wf-z-pool` (the overlay sits on `<body>`, outside any
scoped custom property), so it stays above the canvas and below the pool layer
and any fixed chrome placed above the pools.

Generated DOM and state attributes you can style:

- `.wf-pool.wf-pool--<kind>` (`data-water-kind`, `data-water-mode`,
  `data-water-state`) wraps each control in place.
- `.wf-css-surface.wf-css-surface--<kind>` + `.wf-css-fill`, `.wf-switch__thumb`,
  `.wf-thumb`, `.wf-tab-indicator`, `.wf-radio-indicator`, the generated
  `.wf-check__mark` checkbox mark (tick and mixed bar are its pseudo-elements)
  and the `.wf-pool--select::after` chevron are the CSS fallback and decoration
  layers.
- Batch 2 generated parts: `.wf-number__btn` (`--dec`/`--inc`, `data-water-step`),
  `.wf-search__clear` and `.wf-search__meta`, `.wf-color__hex`, the file-drop
  `.wf-drop__content` (`__prompt`, `__meta`, `__list`, `__item`, `__name`,
  `__size`) and `.wf-drop__status`, and the dual-range handle spans
  `.wf-range__thumb--min` / `--max`.
- Batch 3 generated parts: `.wf-rating__drop` (one per radio where missing);
  tag chips `.wf-tags__chip` with `.wf-tags__value`, `.wf-tags__text` and the
  `.wf-tags__remove` button, plus `.wf-tags__list` and `.wf-tags__status`
  when the markup omits them; the password overlay `.wf-password__drops`
  holding one `.wf-password__drop` per character plus `.wf-password__caret`,
  the strength meter `.wf-password__meter` (`__segment`s) and the word-only
  `.wf-password__status`; the generated month grid `.wf-calendar__panel`
  (`__head`, `__nav`, `__prev`, `__title`, `__next`, `__weekdays`, `__grid`,
  `__row`, `__day`); the sliding lenses `.wf-breadcrumb__lens`,
  `.wf-pagination__lens` (with `.wf-pagination__gap` / `.wf-pagination__ellipsis`),
  `.wf-stepper__lens`, `.wf-tree__lens` and `.wf-bottomtabs__lens`; and
  generated `.wf-tree__toggle` buttons where the markup omits them.
- Batch 4 generated parts: the table-of-contents lens `.wf-toc__lens`
  (`aria-hidden`, `data-water-ui`); the notification badge `.wf-notif__badge`
  appended to the bell and the body-level notification portal
  `.wf-pool--selectmenu.wf-notif-panel` (heading, `role="list"`, empty and
  polite status regions, per-row mark-read/dismiss buttons, `data-water-ui`);
  the body-level `.wf-pool--selectmenu.wf-popover` portal that hosts the
  authored `.wf-popover__panel` while open and returns it on close; the
  skeleton `.wf-skeleton__blocks` container holding `.wf-skeleton__line` bars
  (`--wf-sk-w`, `--wf-sk-i`); and generated ids for the command-palette dialog
  and options, the drawer dialog and popover panels where the markup omits
  them.
- `.wf-table__scroller` (the focusable horizontal scroll region wrapped around a
  Table, `role="region"` + `tabindex="0"`), `dialog[data-water-dialog]` and its
  `::backdrop` (the native modal panel opened by a Dialog trigger), and the
  body-level portals `.wf-pool--selectmenu.wf-menu`, `.wf-tooltip`,
  `.wf-combobox`, `.wf-datepicker`, `.wf-timepicker` and `.wf-colourpicker`
  (reusing the select-menu material; `.wf-selectmenu__option` rows, `data-active`,
  `aria-selected`).
- `.wf-canvas` (one per root) and `.wf-announcer.wf-sr-only` (the button's polite
  live region).
- `.wf-toast-drops` (portalled to `<body>` while a toast arrives) holding one
  `.wf-toast-drop` element per configured drop (five by default); the layer is
  `aria-hidden="true"`, `data-water-ui`, `pointer-events: none`, themed with
  the active `--wf-w-*` tokens and removed once the arrival settles. While it
  arrives, the pool carries `data-water-arrive` and an inline
  `--wf-toast-arrive-ms` (500 ms ÷ speed).
- `.wf-launch` (also `[data-wf-launch]`, `[data-water-ui]`,
  `[data-water-no-capture]`) is the launch overlay; it carries
  `data-wf-launch-state="ready|filling|draining"` and
  `data-wf-launch-water="webgl|css"`, and `html.wf-launch-open` is set while it
  is up. Inside it: `.wf-launch__stage`, `__canvas`, `__css`, `__title`,
  `__copy`, `__slot`, `__control` (hosts the library Button component:
  `.wf-pool--button` > `.wf-launch__button[data-water]` + `.wf-announcer` +
  `.wf-canvas`), `__hint`, `__note`.
- On the pool: `--wf-fill` (0..1), `--wf-on` (`0`/`1`), `--p` (slider 0..1),
  `--wf-radio-x` / `--wf-radio-w` / `--wf-radio-o` (radios indicator geometry),
  `--wf-check` / `--wf-mixed` (checkbox tick and mixed-bar amount, `0`/`1`),
  `--wf-color` (colour picker hex), `--wf-range-a` / `--wf-range-b` (dual-range
  thumb fractions), `--wf-menu-focus` (menu/select/combobox/date/time/colour
  active-row lens position as a top-down fraction).
  On the control: `data-water-state` (plus `aria-expanded`, `aria-busy`,
  `aria-valuenow`, `aria-pressed`, etc. where the kind uses them).

Put `data-water-ui` on any of your own elements that must stay out of the
snapshot; `data-water-no-capture` does the same for one element.

## Legibility over pools

Every label, readout, hint, value, placeholder, status line, toast message and
theme-switch button on the demo and plain pages meets **WCAG 2.x AA**: at least
**4.5:1** for body text and **3:1** for large text (≥24px, or ≥18.66px bold),
measured against the worst pixel actually rendered behind each text box — in
every theme, in WebGL2 and CSS fallback, in Chromium, Firefox and WebKit.

How it is kept:

- **Quiet scrims, not weaker water.** Text-bearing pools paint a translucent
  ink scrim (`.wf-pool--<kind>::before`, 56–68%) between the water and the
  control, tinted with the theme's `ink` token, so it follows every theme and
  the water stays visible around and through it.
- **Quieter highlights under text.** In the shaders, text-bearing pools
  (`button`, `tabs`, `toast`, `field`, `disclosure`, `radios`, `select`, `toggle`)
  attenuate
  specular highlights (×0.3), caustics (×0.5), waterline crests (×0.45, ×0.18
  on the field) and their lens/ring accents; the toast pool is deepened, and
  the falling drops carry the active theme's tokens. Other pools keep their full
  highlights.
- **Dark scrim selectors.** The selected-tab and selected-radio indicator pills
  and the pressed toggle-group button are ink-tinted dark scrims with a light
  rim instead of a white overlay, so the white selected label keeps its contrast
  over any water colour.
- **Solid text and calm page art.** All text over or next to pools uses opaque
  solid colours (no text `opacity`); demo card patterns and the plain dark
  panels behind accent-coloured headings were toned down so nothing bright sits
  behind small text.
- **Focus rings** follow each theme (`--wf-w-focus` outline, `--wf-w-ink` halo).

`tests/verify_final.py` verifies this in its `contrast` section: 191 named cases
on the demo (including all eight dock chips) and 151 on the plain example, across
all eight presets and both renderer modes (`webgl` and `css` with WebGL2
blocked). Text is hidden
with a stylesheet before sampling, each screenshot is decoded in the page and
the WCAG relative-luminance ratio of the computed text colour is taken against
the worst background pixel inside the text's own bounding box. The same section
saves per-theme screenshots (`contrast-<mode>-<theme>-top.png` and `-kit.png`),
checks that root variables, pool themes, CSS fallback gradients and the sampled
pool pixels actually change between themes, and that the demo dock's
`aria-pressed` follows.

The generated docs pages are covered separately by the same pixel-sampling
method: the `pages` section hides the text with a stylesheet, takes banded
screenshots at 390 px in Water and Midnight with WebGL2 and with WebGL2
blocked, and compares each line fragment of every visible text node's computed
colour against the worst background pixel behind that fragment (boxes are
inset 1 px so a neighbouring inline badge is not sampled, and horizontally
clipped table cells and long code lines are measured by scrolling their own
scroller). Live sample cards on component pages are excluded there because
the `contrast` section above samples the same controls through screenshots.

Measured worst-pixel contrast (2026-12-19, `python tests/verify_final.py
keyboard layout contrast docs pages --browsers chromium,firefox,webkit
--targets demo,plain` on the desktop-polish tree, merged into
`verification/final/report.json`; 390×844 at DPR 1, headless Playwright on
Windows; every named case is sampled in all eight presets and both renderer
modes). Themes in the table are in order: water, orange, grape, apple, berry,
matcha, rose, midnight.

| Browser | Page | Cases | WebGL2 min (eight themes, in order) | CSS fallback min (eight themes, in order) | Lowest case |
| --- | --- | --- | --- | --- | --- |
| Chromium | Demo (`/`) | 191 | 4.99 / 5.63 / 6.33 / 5.02 / 5.46 / 5.31 / 5.60 / 6.33 | 5.10 / 5.57 / 6.19 / 5.05 / 5.58 / 5.28 / 5.69 / 6.33 | `card-heading` 5.05 (apple, CSS) / `field-value` 4.99 (water, WebGL2) |
| Chromium | Plain example | 151 | 4.89 / 5.12 / 5.12 / 4.95 / 5.12 / 5.05 / 5.12 / 5.12 | 4.98 / 5.12 / 5.12 / 4.95 / 5.12 / 5.12 / 5.12 / 5.12 | `tab-oolong` 4.95 (apple, CSS) / `tea-badge-label` 4.89 (water, WebGL2) |
| Firefox | Demo (`/`) | 191 | 5.08 / 5.83 / 6.36 / 5.13 / 6.09 / 5.39 / 6.35 / 6.36 | 5.11 / 5.59 / 6.22 / 5.06 / 5.64 / 5.32 / 5.72 / 6.36 | `card-heading` 5.06 (apple, CSS) / `field-value` 5.08 (water, WebGL2) |
| Firefox | Plain example | 151 | 5.17 / 5.17 / 5.17 / 5.06 / 5.17 / 5.17 / 5.17 / 5.17 | 4.91 / 5.17 / 5.17 / 4.86 / 5.17 / 5.08 / 5.17 / 5.17 | `toggle-ginger` 4.86 (apple, CSS) / `field-value` 5.06 (apple, WebGL2) |
| WebKit | Demo (`/`) | 191 | 5.16 / 5.80 / 6.40 / 5.12 / 5.89 / 5.40 / 6.40 / 6.40 | 5.11 / 5.57 / 6.19 / 5.06 / 5.64 / 5.30 / 5.71 / 6.40 | `card-heading` 5.06 (apple, CSS) / `field-value` 5.12 (apple, WebGL2) |
| WebKit | Plain example | 151 | 5.06 / 5.14 / 5.14 / 5.13 / 5.14 / 5.14 / 5.14 / 5.14 | 4.92 / 5.14 / 5.14 / 4.93 / 5.14 / 5.14 / 5.14 / 5.14 | `toggle-ginger` 4.92 (water, CSS) / `tea-badge-label` 5.06 (water, WebGL2) |

Each number is the lowest worst-pixel ratio in that browser / page / renderer
/ theme. The threshold is 4.5:1 for body text and 3:1 for large text (34
large-text cases on the demo, 4 on the plain example, all above 3:1).

Across all 16,416 case measurements (5,472 per browser: 342 cases × 8 themes ×
2 renderers), the lowest ratio was **4.86:1** — Firefox, plain example, apple,
`toggle-ginger`, CSS fallback (body text, needs 4.5:1). The lowest body-text ratio was
4.86:1 (Firefox, plain example, apple, `toggle-ginger`, CSS fallback) and the lowest
large-text ratio was 5.05:1 (Chromium, demo, apple, `card-heading`, CSS fallback). No case
falls below its own threshold in any engine, preset or renderer.

The same run proves the colours actually change: the sampled tabs/button pool
pixels shift between presets by an RGB distance (Euclidean, 0–441 scale) of at
least 10.3 in WebGL2 (nearest-pair minimum range 10.3–13.9) and at least 13.9
in CSS fallback (range 13.9–19.0) across all 28 preset pairs, both pages and
all three engines; root CSS variables and pool themes follow `setTheme`, the CSS
fallback water gradient differs for every preset.

Because the water is animated, repeated runs move each ratio by a few
hundredths; the tightest margin is +0.36 (Firefox, plain example, apple, `toggle-ginger`,
CSS fallback).

## What the snapshot captures — and what it does not

Waterflow does not redraw your page inside WebGL. It clones the root, strips
Waterflow's own UI, serialises it as an SVG `<foreignObject>`, rasterises that
to a 2D canvas, and samples that texture inside the pools. So the pixels bending
inside a pool are your page's own content. Limits:

- **Only HTML and CSS are captured.** `<canvas>` content (2D or WebGL), video,
  iframes and anything loaded from an external URL do not appear in the
  snapshot — those areas show the background.
- **Current form state is copied** into the clone: input and textarea values
  (including `type="number"`), checkbox and radio `checked`, the selected
  `<option>` of each `<select>`, and the `value` of `<progress>` and `<meter>`
  elements. `password`, `file` and `hidden` inputs are never copied — the
  snapshot shows them empty.
- **Cross-origin stylesheets are skipped** (their `cssRules` are unreadable).
  Same-origin and inline styles are included.
- **Elements marked `[data-water-ui]` or `[data-water-no-capture]`, plus the
  canvas and pools, are replaced by same-size blank placeholders** so layout does
  not collapse, but they are invisible in the snapshot.
- **Fixed and sticky elements are captured where they sit at capture time**, so a
  scrolled fixed header appears frozen into the snapshot at that position.
- **The canvas is a fixed layer covering the viewport.** One `position: fixed`
  canvas spans the viewport in CSS pixels; its drawing buffer is viewport ×
  DPR, with DPR capped by `maxDpr` (default 2). It never grows to the page
  height, so the water stays crisp at 1×–2×. Pools are drawn as quads in
  viewport coordinates, so scrolling moves them with their controls.
  `debug().renderer` reports the viewport, the requested canvas size and the
  real `gl.drawingBufferWidth/Height`.
- **The snapshot is a viewport window, not the whole page.** Each capture
  clones the DOM and rasterises only a vertical slice of the root covering the
  visible band plus scroll head-room (up to 2.6 × viewport height, capped by
  the GPU texture limit — at most 4096 px on the long side — and a ~10 MP
  budget). `debug().snapshot` reports that window (`window.x/y/width/height`,
  `pixelWidth/pixelHeight`) alongside the full page size
  (`page.width/page.height`). When the visible band approaches the window edge
  or leaves it, a fresh slice is captured during scroll, biased toward the
  scroll direction; scrolling inside the window does not re-capture.
- **Viewport units are rewritten at capture time**: `vw`, `vh`, `vmin`, `vmax`
  and their `s`/`l`/`d` variants in the cloned CSS (and inline styles) are
  replaced with px measured from the live page's `100vw`/`100vh`, so the
  snapshot lays out exactly like the page even when it is rasterised at a
  different size (Firefox otherwise resolves them against the raster target,
  and Chromium against the snapshot root rather than the viewport).
- **One root, one fixed canvas.** A root with `overflow: hidden` still clips
  its CSS pools; use `[data-water-root]` sections if you need several
  independent water regions. Pools outside the root's box are not drawn.
- **Re-capture** happens on boot, on resize/orientation changes, after
  debounced DOM mutations (e.g. showing a tab panel), on `refresh()`, and on
  scroll when the viewport nears or leaves the captured window. Own label
  updates while a button fills are ignored.
- **If capture fails** (image error, timeout, tainted canvas) the instance drops
  to `css/capture-failed` and stays usable; calling `refresh()` retries.

## Browser support

Everything was exercised in headless **Chromium, Firefox and WebKit** via
Playwright on Windows, at a 390×844 DPR 2 mobile profile plus 320×700 and
1280×900 checks. WebGL2 ran on each browser's headless software renderer
(SwiftShader), so frame-rate numbers are a lower bound, not a phone-GPU
measurement; the fixed-canvas, windowed-capture renderer has not been re-run
on a hardware GPU. In headless Chromium at 1280×900 and 1600×900 (DPR 1) the
viewport-fixed canvas brought the rAF interval from ~67.5 ms (40 frames in
~2.6 s) to 16.67 ms average / 16.7 ms p95 (157 frames), with render time
falling from ~0.22 ms to ~0.08 ms per frame; the captured window was
1180×2180 for a 1180×10628 page at 1× instead of a downscaled full-height
4096 px texture.

Measured run (2026-12-19, `python tests/verify_final.py all` on the Batch 3
tree, 4013.3 s, headless Playwright on Windows; the failing sections fixed and
re-run, then the desktop-polish tree's changed sections re-run in all three
engines, as noted below):

| Browser | Library fixture checks | Gate checks | Demo checks | Plain example checks | Skipped | Failed |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium | 138 passed | 43 passed | 1081 passed | 371 passed | 0 | 0 |
| Firefox | 138 passed | 43 passed | 1081 passed + 1 skipped | 371 passed + 1 skipped | 2 | 0 |
| WebKit | 138 passed | 43 passed | 1079 passed + 1 skipped | 371 passed + 1 skipped | 2 | 0 |
| **Total** | **414 passed** | **129 passed** | **3241 passed + 2 skipped** | **1113 passed + 2 skipped** | **4** | **0** |

**4897 passed, 0 failed, 4 skipped across 66 sections.** All 66 sections
pass in all three engines in `verification/final/report.json` (the gate's 43
checks per browser include the Button spill-visible-before-host-melt checks at
390×844 and 1280×900 and the CSS-fallback hold check). The full `all` run took
4013.3 s and reported 4690 passed, 57 failed, 4 skipped across the 66
sections; the failures exposed three defects, all fixed in the tree: the
breadcrumb current-page lens and the bottom tab bar's selected pill now use
ink-tinted glass scrims so their white text clears 4.5:1 over the light
fallback and plain page content, the plain example lifts its toast dock above
the bottom tab bar (`--demo-toast-lift: 0px`), and the plain keyboard Tab walk
skips the added Batch 3 specimen panels. After rebuilding, the affected
sections (`contrast` on demo and plain, `keyboard` on plain) were re-run green
in Chromium, Firefox and WebKit (975.0 s) and merged into `report.json`. The
desktop-polish tree then re-ran the five sections whose surfaces or assertions
changed (`keyboard`, `layout`, `contrast`, `docs`, `pages`; demo and plain as
applicable) in all three engines (1907.0 s): that run recorded one WebKit-only
failure — `ResizeObserver loop completed with undelivered notifications` on
the live 1440 → 390 → 1280 resize, caused by writing `--demo-toast-lift` inside
the theme dock's ResizeObserver callback — fixed in `demo/demo.js` by
deferring the lift write to `requestAnimationFrame`; after rebuilding, the
`layout` section was re-run green in all three engines on demo and plain
(254.7 s) and merged (the rAF change touches only the resize observer path;
`keyboard`, `contrast`, `docs` and `pages` run at fixed viewports). The
sections polish did not touch (`flow`, `touch`,
`extras`, `fallback`, `progress`, `perf`, `library`, `gate`) are carried from
the Batch 3 full run. The 4
skipped checks are one touch swipe-drag on the slider per target in Firefox
and WebKit: Playwright's continuous CDP touch-event stream is Chromium-only,
so those runs verified a tap on the slider channel instead. WebKit's demo
`keyboard` section also records two fewer checks (55 vs 57) because Safari's
default Tab order skips links, so the two hero link Tab-stop checks (the
copy-link handle and the Button page link) are asserted only in Chromium and
Firefox (the site-index Tab walk asserts WebKit reaches none of the hero
project links either); every other check ran in all three engines.

Sections per target: `flow`, `touch`, `keyboard`, `extras`, `fallback`, `layout`, `contrast`, `progress`, `perf` — `flow` also
checks that the backdrop snapshot respects `MAX_TEXTURE_SIZE` (4096 and 2048), that the GL
viewport fills the actual drawing buffer, and that viewport units in the
snapshot are rewritten to live px so a synthetic vw/vh layout lands on
live-page geometry at 256 px and 4096 px capture scales, the Button's
pointer-hover water lens (Button only: hover amount and pointer-mapped centre,
ripple energy, a pixel diff against the resting screenshot, the lens held
while the pointer rests with the loop stopping once settled, and a drain to 0
on leave) and the Toast's multi-drop arrival (a per-frame sample series and a
deterministic keyframe seek of all seven CSS animations show five separate drops
starting at the top of the viewport, converging toward the toast slot and
merging into one pool that opens past its width while the text fades in;
`data-water-arrive` and the pointer-transparent `aria-hidden` `data-water-ui`
drop overlay carrying the active theme's `--wf-w-*` tokens are present during
the arrival, the overlay's `z-index` is the pool's minus one, the pool and drops
are click-through — the touch section hit-tests the toast centre and sends a raw
tap that leaves the toast shown — both are removed once it settles, dismissing
clears both, and `destroy` removes an in-flight overlay and its timers);
`fallback` checks the still-water CSS hover brightening and the CSS
multi-drop arrival, and that reduced motion skips the drops and opening while
the message stays readable in place — and that custom drops/speed settings are
ignored there too (no drops, no arrival attribute, no animation) — plus, on the demo target of
every browser, a `docs` section (37 checks: the demo as a showroom — the hero
wording and the LiquidGlass credit, the `#site-index` stage between the hero
and the intro (eyebrow "SITE INDEX · FIFTY-TWO PAGES", a 44 px masthead
anchor to `#site-index`, a home link marked current, a live Select with 52
destinations in Demo / Get started / Components optgroups, live Tabs that
switch by click and ArrowLeft/ArrowRight, 51 real `a[href]` links — 4 guides
and 47 component/launch pages — 44 px tall and inside the card, and no
numbered rail and no demo drawer: no `#docs-nav`, no `#ref-index`), 44 kit
cards in a single column at 1280 px, the launch stage's replay button and
launch-page link, no code blocks or reference cards, the masthead brand mark
(~28 px) and the favicon links, the eight-theme dock, phone (390) and desktop
(1280) layout of the demo index (one full-width column at every width: select,
tabs, then the one-column 47-link Components panel below) and the static site
index in the docs
shell — the phone-width drawer (toggle, scrollable nav, shared
select/tabs/links, focus trap in order close → home → select → active tab →
visible links, Esc and scrim close returning focus, select navigation on the
demo (`/docs/themes/`) and in the drawer (`/docs/launch/`), drawer links opening `/docs/toast/` and `/docs/toggle-group/`, tab
arrow keys and panel scrolling, the guide-page drawer focus order and its
static-tab switching) and the 1280 px single-column layout (the drawer stays
closed with the 44 px toggle visible, the TOC hidden, the 1000+ px article
inside the reserved 76 px rail gutter with the theme rail right of it, and the
docs footer carrying the repository, author and email links as 44 px targets;
the toggle opens the drawer over a scrim with focus on the close button and Esc
returns focus; the drawer link opens `/docs/switch/` with the drawer closed and
the static 51-link index marking it current, and its tabs switch groups in
place; the drawer select opens `/docs/api/` in the Get started group and closes
the drawer again), plus a
no-JavaScript pass (`<noscript>` CSS reveals both link panels and hides the
script-only controls, clicking a real link reaches `/docs/select/`, and the demo index
stays visible) and a `pages` section (630 checks: all fifty-two generated
pages at 390 and 1280 px — HTTP 200, title, description, canonical, lang, one
h1, eight theme chips, no horizontal overflow; in-page anchors; the demo's
51-link site index and four live pools at load (site index Tabs/Select, toast
dock and hero button over one canvas; the forty-five bands mount on scroll),
its hero's three 44 px project links (GitHub repository, Author, Email — the
first two `_blank` with `noopener noreferrer`) and its colophon's six 44 px
links (the same three plus Documentation, Plain example and Site index); the
52-destination site index (home link + 51 links) marking the current page, the
skip link and TOC = h2s, and each docs footer's repository/author/email links;
at 1280 px every docs page is a single column (toggle visible, TOC hidden, the
1000+ px article inside the reserved 76 px rail gutter with the theme rail
clear of it) and the demo's theme rail sits in the gutter beside its 1180 px
column and colophon; guide and component-page structure (code blocks with
Copy, API tables in focusable scroll regions, key terms, related cards,
prev/next pager); one live interaction per control sample and the launch
replay on `/docs/launch/` (modal dialog, `#doc-main` inert, skip restores
focus); zero console errors per page; the internal-link crawl (hash-stripped)
and HTTP 200 for every page including the minified production builds,
`sitemap.xml`, `robots.txt`, the styled `404.html`, `_headers` and the
`/docs/getting-started/` redirect; the Copy button and its polite live region;
the theme dock restyling a component page; the CSS-fallback sample without
WebGL2; and a pixel-sampled WCAG AA contrast pass over four docs pages ×
Water/Midnight × WebGL2/CSS — banded screenshots at 390 px, every visible text
line fragment measured against the worst pixel behind it with a 1 px inset,
horizontally clipped cells and code lines sampled by scrolling their own
scroller, live sample cards excluded).

Per browser: one `library` section (138 checks: `bare.html`, `two.html`, `lab.html`, `components.html`, `theme.html`,
`toast-options.html` (init `toastDrops`/`toastSpeed`/`toastMs` applied and clamped — 99→12 drops, 0→0.25× gives a 2000 ms arrival — and non-numeric init values falling back to 5 drops / 500 ms; per-element `data-water-drops`/`data-water-speed` and per-call `showToast(target, message, { drops, speed, duration })` overriding them; single drop centred with width 16 px; fractions rounding; out-of-range values clamping; non-numeric values falling through one level; a 0.25× arrival staying click-through past 520 ms then ending fully legible and dismissing on click; and duration precedence with `data-water-duration`/`toastMs` where `duration: 0` stays open and a short duration hides before the arrival ends and clears the overlay, attribute and `--wf-toast-arrive-ms`),
events/state API, destroy/restore — including a toast shown right before
`destroy()` whose in-flight drops overlay and arrival timers are removed —
snapshot exclusions, visibility pause and
offscreen WaveSim freeze with a scrolling viewport-window recapture, indeterminate
progress, toast auto-hide and the theme API, precedence, per-control
overrides, destroy restore, the `limits.html` fixture (plain `<output>` readouts ignored as
Toasts while `role="status"` and `data-water="toast"` outputs become Toast pools; a Disclosure observer
re-syncs panels added to `aria-controls` after mount and opens/closes both; Field fill
follows measured text width — `iiii` fills less than `MMMM` for an input and a
textarea — and the textarea caret follows the last line; snapshot form-state
pixels show typed text, the selected option, checkbox/radio, range, progress
and meter (Chromium all of them, WebKit all except meter, Firefox
text/textarea/select because its SVG foreignObject snapshot does not paint
native controls), with password never copied; a reduced-motion Button clock
keeps progress moving with `requestAnimationFrame` never called, lands sticky success and stops
after idle), the demo destroy/restore and lazy-mounting scenarios (pre-destroy
drives the eight Batch 1 controls into non-default state; destroy removes all
pools, portals, the table scroller and generated hooks and restores the
authored DOM; re-init mounts all 48 controls in kind order; the lazy scenario
checks 4 eager pools at load — hero button, site-index Select/Tabs and toast
dock — 45 deferred bands, per-band mounting on the same instance and canvas as
each is scrolled to, no duplicate on re-scroll, and 48 mounted controls at the
end), the plain-script `tests/fixtures/global.html` fixture and `scripts/verify-package.mjs`), one `gate` section (43
checks: the library launch screen on phone and desktop — every visit and
reload, the modal dialog and inert page, the focused launch control asserted
to be the library's Button component (same `[data-water]` pool, labels, announcer and
computed styling as `#dive-button`, whose own look is checked unchanged), the brand mark
above the title (96–128 px, decorative, its water following the theme
variables), the hint shown without the removed 'SHOWN ON EVERY VISIT' line
while the every-visit behaviour stays, the per-column WebGL2 sheet and its
ragged drain edge, the Button's spill visible while its host is still intact
for the 500 ms hold before the host melts (live droplets/streams outside the
pill on a viewport-aligned pool canvas at 390 and 1280 px, hold + melt inside
the duration), the in-place text melt (static pre-blurred ghosts over
title and copy, no animated blur) with durations scaled from the 3300 ms
duration, ~3.3 s drain timing in WebGL2 and the CSS fallback (columns,
streams, drops and melt all scaled from `duration`, with the same 500 ms host
hold), cleanup, focus return and `waterflow:launched`,
Escape-key dismissal, a touch wake, reduced motion, JavaScript disabled, a blocked module script,
the no-WebGL2 CSS mask fallback, the standalone ES module fixture
(options/controller/skip/once/destroy contracts) and the plain-script `data-water-launch`
fixture) and a `layout` section (51 checks on demo, 28 on plain) that checks
320, 390, 768, 1280 and 1440 px (the docs shell's closed drawer and 44 px
toggle at 320/768; the demo's single-column bands at every width with its
one-column site index panel — full-width select, full-width tabs, the 47-link
panel stacked below; the hero's three 44 px project links at 390 px; at 1280
and 1440 px the eight-theme dock as a vertical rail in the reserved 76 px
right gutter, clear of the page column and the colophon, all 8 chips ≥44×44 px
inside it; no numbered rail) plus a live 1440 → 390 → 1280 resize on one
instance (the dock-lift write is deferred to `requestAnimationFrame` so WebKit
reports no ResizeObserver loop error). The
`contrast` section writes 16 per-theme screenshots per browser, page and renderer
(32 per browser and page across both renderers; 192 in total).

The full machine-readable results, failure details and screenshots are in
`verification/final/report.json` and `verification/final/<browser>/<target>/`.

Known limits:

- **No real phone or screen reader was used.** Frame measurements came from
  headless Chromium on this machine, and the suite's WebGL2 runs use each
  browser's SwiftShader software renderer; the viewport-fixed, windowed
  renderer has not been re-run on a hardware GPU, and a real phone's GPU was
  not observed. Accessibility was verified via roles, accessible names, ARIA
  attributes, live-region text and keyboard behaviour in the three browser
  engines, not with VoiceOver/TalkBack/NVDA.
- **The launch overlay is always full-viewport.** Draining a custom element or
  region is deliberately not supported.
- **`init()` is browser-only.** SSR output is plain HTML that hydrates and
  mounts on the client.
- **Detection rules are intentional.** A `<button>` is the fill Button unless
  it carries `aria-expanded` (Disclosure) or an explicit opt-in
  `data-water="menu"`/`"dialog"`/`"tooltip"`; radios mount only on
  `[role="radiogroup"]`; a bare `<input type="checkbox" data-water>` is a
  Switch and the square Checkbox is opt-in with `data-water="checkbox"`; a
  plain `<textarea data-water>` is the single-line Field and the multi-line
  Textarea is opt-in with `data-water="textarea"`; Badge, Card, Table and
  Combobox mount only with their explicit `data-water` kind; only single-select
  `<select>` elements mount; toggle groups mount only on a `[role="group"]` of
  `button[aria-pressed]` children (their `aria-pressed` values are captured at
  mount and restored by `destroy()`).
- **Toast detection.** An `<output>` (or any element) is a Toast only when it
  is a live region (`role="status"`/`role="alert"` or
  `aria-live="polite"`/`"assertive"`) or is explicitly marked
  `data-water="toast"`. A plain readout `<output data-water>` is ignored;
  `tests/fixtures/limits.html` pins both sides. In the demo, readouts are
  non-water `<output>` elements.
- **Field fill is a text-width estimate.** `--wf-fill` measures the widest
  rendered line against the field's content width with canvas `measureText` in
  its computed font (`0.24 + 0.72 × clamp(width ratio, 0, 1)`; empty 0.24) and
  the caret lens follows the last line plus the input's text offset; when no
  layout width or selection exists (e.g. `type="number"`) it falls back to the
  24-character length heuristic and the pool centre.
- **Snapshot capture is DOM-based**, not a pixel screenshot: current form
  state (inputs, textareas, checked boxes, chosen options, progress/meter
  values) is copied into the clone except `password`/`file`/`hidden`, while
  `<canvas>`, video, iframes and cross-origin stylesheet rules are never
  captured. See
  [What the snapshot captures](#what-the-snapshot-captures--and-what-it-does-not).

## Development

```sh
node scripts/build.mjs            # bundle src/ → dist/ (ES module + UMD global build + CSS + d.ts)
node scripts/build.mjs --check    # fail if dist/ is out of date
node scripts/build-docs.mjs       # generate the docs site (docs/ + styles.css + demo/demo.js → site/)
node scripts/build-docs.mjs --check  # fail if site/ is out of date
node scripts/verify-package.mjs   # package.json / exports / SSR import / global+AMD+CJS vm / tarball checks (no network)
python tests/verify_final.py all  # full Playwright acceptance matrix
npm run test:contract             # style-contract drift script (static + Playwright browser sections)
```

`scripts/build.mjs` writes `dist/waterflow.js` (ES module),
`dist/waterflow.global.js` (UMD wrapper: AMD `define`, CommonJS
`module.exports`, otherwise `globalThis.Waterflow`), `dist/waterflow.css` and
`dist/waterflow.d.ts`, then syntax-checks both JS builds, verifies the ESM
exports and evaluates the global build in a DOM-less `vm` context plus its
CommonJS and AMD branches.

`scripts/build-docs.mjs` is a zero-dependency generator (Node ≥ 18,
`node:fs`/`node:path`/`node:url` only): it renders the fifty-two pages from
`docs/manifest.mjs`, the component and guide modules in `docs/pages/` and the
templates in `docs/templates/`, writes `site/404.html`, `site/sitemap.xml`,
`site/robots.txt`, `site/_headers`, `site/_redirects` and the
`/docs/getting-started/` redirect, copies `dist/`, `brand/`,
`examples/plain.html`, `styles.css`, `demo/demo.css` and `demo/demo.js`, and
prints the file count. Edit the sources under `docs/`, `styles.css` or
`demo/demo.js` and re-run it — never edit `site/` directly (and never while a
browser test is running).

`python tests/verify_final.py` needs Playwright for Python with Chromium,
Firefox and WebKit installed, plus an HTTP server for the repository root
(`site/`, `tests/fixtures/` and `src/`); pass that server's base URL in
`WATERFLOW_URL`. Sections: `flow`, `touch`, `keyboard`, `extras`, `fallback`,
`layout`, `contrast`, `progress`, `perf`, `docs`, `pages`, `gate`, `library`.
`gate` and `library` run once per browser; `docs` and `pages` walk the
generated site once per browser; the rest run per browser × target. Narrow a
run with `--browsers chromium,firefox,webkit` and `--targets demo,plain` (for
example `python tests/verify_final.py pages --browsers chromium`). The suite
writes `verification/final/report.json` and screenshots.

Repository layout:

| Path | Purpose |
| --- | --- |
| `src/index.js` | Public entry: `init`, `getInstances`, `launch`, `version`, auto-mount. |
| `src/instance.js` | One capture root: control setup, state machines, events, API. |
| `src/water-renderer.js`, `src/shaders.js`, `src/wave-sim.js` | WebGL2 renderer, GLSL shaders, per-pool wave simulation. |
| `src/theme.js` | Theme presets (`water`, `orange`, `grape`, `apple`, `berry`, `matcha`, `rose`, `midnight`), custom colour derivation, token/shader maps. |
| `src/capture.js` | DOM → SVG `<foreignObject>` → backdrop canvas snapshot. |
| `src/launch.js` | Full-viewport launch screen: private Waterflow instance hosting the library Button component as the start control, inline brand mark (themed through `--wf-w-*`), per-column WebGL2 drain shader, CSS mask fallback, overlay lifecycle/focus/events, `[data-water-launch]` auto-mount. |
| `brand/` | Logo files (packaged in the npm tarball): `mark.svg` (themes via `--wf-w-*`), `mark-mono.svg` (one-ink stamp, usable only at 48 px or more), `favicon.svg` (fixed Water palette, does not follow the theme), `lockup-light.svg` (light surfaces, README top) and `lockup-dark.svg` (dark colour schemes). |
| `src/waterflow.css` | Pools, theme tokens, scrims, CSS still-water fallback, control chrome, focus rings, launch overlay and its CSS drain fallback. |
| `src/waterflow.d.ts` | TypeScript declarations. |
| `scripts/build.mjs` | Zero-dependency bundler (`src/` → `dist/`), verifies exports and the DOM-less UMD global/CommonJS/AMD builds. |
| `scripts/build-docs.mjs` | Zero-dependency docs-site generator (`docs/` + `styles.css` + `demo/demo.js` → `site/`); `--check` compares the generated files with `site/`. |
| `scripts/verify-package.mjs` | Checks the package manifest, exports, dist, SSR import, UMD global/AMD/CommonJS vm builds and tarball contents. |
| `dist/` | Built `waterflow.js`, `waterflow.min.js`, `waterflow.global.js`, `waterflow.global.min.js`, `waterflow.css`, `waterflow.min.css`, `waterflow.d.ts` — the npm payload. |
| `docs/` | Docs content model: `manifest.mjs` (pages, sidebar, site constants), `pages/` (46 component modules + 5 guide/launch modules), `templates/` (shell, demo, component, guide, demo art). |
| `docs/design-system/waterflow-ui/` | Persisted design system (`MASTER.md`, `tokens.css`, `tokens.json`, `OVERRIDES.md`) generated with the UI UX Pro Max skill; `OVERRIDES.md` lists where Waterflow's own decisions win. |
| `styles.css` | Demo and docs styling: the showroom styles (site index stage, kit cards, hero/current frames) plus the docs layer (top bar, off-canvas site index drawer, hidden TOC, prose, code blocks, tables, cards, pager, linked footer, `404`) and the desktop theme rail in its reserved right gutter. |
| `demo/demo.js` | The one module script every page loads: theme dock (bottom bar or desktop rail, adjusting the toast lift), site index wiring (jump select + static tablists; drawer on docs), copy buttons, focus trap, page-aware Waterflow init, launch on the demo only, `window.waterflow`. |
| `site/` | Generated documentation site (74 files: 52 pages + `404.html`, `sitemap.xml`, `robots.txt`, `_headers`, `_redirects`, the `/docs/getting-started/` redirect + copied `dist/`, `brand/`, `examples/plain.html`, `styles.css`, `demo/demo.css`, `demo/demo.js`). Not in the npm tarball. |
| `examples/plain.html` | Plain article page with the library dropped in (no `init()` call, `data-water-theme="orange"` on `<body>`). |
| `tests/fixtures/` | `bare.html`, `two.html`, `lab.html`, `components.html`, `theme.html`, `global.html`, `launch-standalone.html`, `launch-global.html` and `limits.html` (dynamic disclosure panels, plain vs live `<output>` readouts, text-width field fill, textarea caret and snapshot form state) fixtures used by the library and gate tests. |
| `tests/verify_final.py` | Acceptance suite; writes `verification/final/report.json` and screenshots. |
| `verification/final/`, `verification/bundler-smoke/`, `verification/prototype/` | Latest evidence, the esbuild/Rollup/Vite/webpack smoke report and screenshots, and the earlier prototype evidence. |

## Credits

- [LiquidGlass](https://liquidglass.onemorethink.dev/) — an early reference for
  material-led interface components.
- Built and tested with [Playwright](https://playwright.dev/); bundler smoke
  tests use esbuild, Rollup, Vite and webpack.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Waterflow UI contributors.
