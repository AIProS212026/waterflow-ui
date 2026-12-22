<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="brand/lockup-light.svg">
  <img src="brand/lockup-light.svg" alt="Waterflow UI" width="360" height="72">
</picture>

# waterflow-ui

Water as an interface material. Waterflow UI is a small, zero-dependency component
library: seventy-three real, accessible HTML controls — **button, slider, switch,
tabs, progress, toast, field, radios, disclosure, meter, checkbox, select,
toggle group, textarea, menu, dialog, tooltip, badge, card, table, combobox,
number stepper, one-time code, search, date picker, time picker, colour
picker, file drop, dual-thumb range, rating, tag input, password field,
calendar, breadcrumb, pagination, stepper, tree view, bottom tab bar,
command palette, table of contents, notification centre, drawer, popover,
alert banner, skeleton loader, spinner, empty state, avatar, progress ring,
data grid, accordion, list, timeline, stat tile, sparkline, code block,
carousel, image with zoom, divider, scroll area, resizable split panels,
back to top, sticky header, wave divider, water-level gauge, bubble loader,
drip tooltip, fountain menu, stream list, puddle dialog, frozen (disabled)
state, rain layer, tide chart** — each sitting in a shallow pool whose surface
bends a live snapshot of the page behind it, ripples when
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
  `tree`, code, range and tag groups) — the Batch 6 kinds keep their real
  `<figure>`, `<pre><code>`, `<img>`, `<svg role="img">` and `<button>`
  content, and the Batch 7–8 kinds keep their real `<header>`/`<nav>`/`<div>`,
  `<figure>` + `<svg>` + `<figcaption>`, `<ul>` of `<li>` rows holding real
  `<a>`/`<button>`s, real `<button>`/`<a>` triggers (with a real
  `[role="tooltip"]`, `[role="menu"]` list or native `<dialog>` source) and
  real `<button>` hosts; keyboard, form and screen-reader behaviour stay
  intact — no fake divs replace the real element. Usage is declarative: add
  `data-water` and the library mounts the water around it (explicit
  `data-water="…"` opts into the kinds that share a tag with another component
  — `checkbox`, `textarea`, `menu`, `dialog`, `tooltip`, `badge`, `card`,
  `table`, `combobox`, `number`, `code`, `search`, `date`, `time`, `color`,
  `filedrop`, `range`, `rating`, `tag`, `password`, `calendar`, `breadcrumb`,
  `pagination`, `stepper`, `tree`, `bottomtabs`, `commandpalette`, `toc`,
  `notifications`, `drawer`, `popover`, `alert`, `skeleton`, `spinner`,
  `empty`, `avatar`, `progressring`, `datagrid`, `accordion`, `list`,
  `timeline`, `stat`, `sparkline`, `codeblock`, `carousel`, `imagezoom`,
  `divider`, `scrollarea`, `split`, `backtotop`, the Batch 7 kinds `sticky`,
  `wave`, `gauge`, `bubbles`, `driptooltip`, `fountainmenu`, `streamlist`,
  and the Batch 8 kinds `puddledialog`, `frozen`, `rain`, `tidechart`;
  `sticky` mounts on a `<header>`, `<nav>` or `<div>`, `wave` and `gauge` on
  any non-`<input>` host, `driptooltip` on a `<button>` or `<a>`,
  `fountainmenu`, `puddledialog` and `frozen` only on a `<button>`, and
  `bubbles`, `streamlist`, `rain` and `tidechart` on any element;
  `accordion` mounts on each header `<button data-water="accordion" aria-expanded aria-controls>`
  (a bare `<input type="checkbox" data-water>` stays a Switch and a plain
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

**Status:** version 0.2.0.

**Documentation site:** <https://waterflow-ui.pages.dev/> — the **landing page**
on `/` is a dark water gallery of five live pools (button, slider, switch,
field, date picker) that the library launch screen drains into on every visit,
with **Documentation** as the primary action and a linked index of all 74 pages
in the body. The **documentation** lives under
<https://waterflow-ui.pages.dev/docs/>: four guides
([Introduction](https://waterflow-ui.pages.dev/docs/),
[themes](https://waterflow-ui.pages.dev/docs/themes/),
[API](https://waterflow-ui.pages.dev/docs/api/),
[browser support](https://waterflow-ui.pages.dev/docs/browser-support/)) and one
page per control plus the launch screen
(<https://waterflow-ui.pages.dev/docs/button/> …
<https://waterflow-ui.pages.dev/docs/launch/>): library breadcrumb, live sample
first with its markup, what it does, use it for / not for, usage, examples, an
API reference table and accessibility notes. From 1280 px docs pages show a
grouped left sidebar (Get started / Forms / Overlays / Navigation / Feedback /
Display / Resources), the article and an "On this page" rail; below that the
grouped index opens from the topbar toggle, and a live library Command palette
searches every page from the topbar or Ctrl/Cmd+K. There is no standalone live
demo page in the built site — the demo template is kept as the test fixture
`tests/fixtures/demo.html`. Plain consumer example:
<https://waterflow-ui.pages.dev/examples/plain.html>.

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

All seventy-three are detected from the real element and its role/tag, with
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
`<nav>`; the other five mount on any `[data-water]` host), and the Batch 5
kinds `data-water="empty"`/`"avatar"`/`"progressring"`/`"datagrid"`/`"accordion"`/
`"list"`/`"timeline"`/`"stat"` (`progressring` mounts on a `<progress>`, a
`[role="progressbar"]` or a `<div>`, `datagrid` on a `<table>`, `timeline` on
an `<ol>`/`<ul>`, `accordion` on each header `<button>` and the others on any
`[data-water]` host), and the Batch 6 kinds `data-water="sparkline"`/`"codeblock"`/
`"carousel"`/`"imagezoom"`/`"divider"`/`"scrollarea"`/`"split"`/`"backtotop"`
(`backtotop` mounts only on a `<button>`; the others mount on any `[data-water]`
host), the Batch 7 kinds `data-water="sticky"`/`"wave"`/`"gauge"`/`"bubbles"`/
`"driptooltip"`/`"fountainmenu"`/`"streamlist"` (`sticky` mounts on a
`<header>`, `<nav>` or `<div>`, `wave` and `gauge` on any non-`<input>` host,
`driptooltip` on a `<button>` or `<a>`, `fountainmenu` only on a `<button>`,
and `bubbles` and `streamlist` on any `[data-water]` host), and the Batch 8
kinds `data-water="puddledialog"`/`"frozen"`/`"rain"`/`"tidechart"`
(`puddledialog` and `frozen` mount only on a `<button>`; `rain` and `tidechart`
mount on any `[data-water]` host). There is no `data-water="swim"` style kind
option.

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
| Empty state | `<div class="wf-empty" data-water="empty">` with `.wf-empty__title`, `.wf-empty__body` and one real `a[href]`/`button`/`[role="button"]` action | `data-water-state="ready"`, `--wf-fill` 0.24 | — none |
| Avatar | `<div class="wf-avatar" data-water="avatar" data-water-level="online\|away\|offline" role="img" aria-label="…">` with `.wf-avatar__initials` or `<img>` and decorative `.wf-avatar__presence` | `data-water-state="online\|away\|offline"`, `--wf-fill` 0.70/0.48/0.28 | `waterflow:state` `{state, level, percent, zone, source}` (level changes only) |
| Progress ring | `<progress class="wf-progressring" data-water="progressring" value max>` or `[role="progressbar"][data-water="progressring"]`; library appends `.wf-progressring__value` | `data-water-state="filling\|full\|indeterminate"`, `--wf-fill` 0–1, `aria-valuetext` | `waterflow:progress` `{value, min, max, percent, indeterminate}` |
| Data grid | `<table data-water="datagrid">` with `<caption>`/`aria-label`, header `<th data-water-sort="text\|number\|date"><button>`, `input[data-water-grid-select]` checkboxes (`data-water-grid-select-all` on the header one) and `contenteditable="true"`/`data-water-editable` cells; library wraps it in `.wf-datagrid__scroller` | `role="grid"`, `aria-multiselectable="true"`, `aria-rowcount`/`aria-colcount`/`aria-rowindex`/`aria-colindex`, `aria-selected` on rows, `aria-sort` on `<th>`, roving `tabindex` on cells, `data-water-state="ready\|selected\|sorted"`, `--wf-fill` 0.38 | `waterflow:selection` `{selected, count, all, some, source}`; `waterflow:edit` `{row, rowIndex, column, columnLabel, colIndex, value, value_previous, source}`; `waterflow:sort` `{column, index, direction, rows}` |
| Accordion | `<button type="button" data-water="accordion" aria-expanded aria-controls="…">` inside a `.wf-accordion` or `[data-water-accordion-group]` wrapper, paired with its panel through `aria-controls` | `data-water-state="open\|closed"`, `aria-expanded`, panel `hidden`, `--wf-fill` 0.96/0.30 | `waterflow:state` `{state:'open'\|'closed', expanded, triggerId, panelId, percent, source}` |
| List | `<ul class="wf-list" data-water="list" role="list">` of `li.wf-list__item` holding `a.wf-list__row[href]`/`button.wf-list__row` rows (or `[data-water-row]`) with `.wf-list__title` and `.wf-list__trail`; library appends `.wf-list__lens` | `data-water-state="ready\|selected"`, `aria-current="true"` on links, `aria-pressed` on buttons, `data-water-selected`, `--wf-fill` 0.44 | `waterflow:state` `{state:'selected'\|'cleared', index, value, href, label, selected, previous?, percent, source}` |
| Timeline | `<ol class="wf-timeline" data-water="timeline">` of `li.wf-timeline__event` rows (`.wf-timeline__date` + `<time>`, `.wf-timeline__title`, `.wf-timeline__body`, optional link); library appends `.wf-timeline__lens` | `data-water-revealed="true"` + `--wf-event-fill` per row, `data-water-state="ready\|revealed"`, `--wf-fill` `0.26 + 0.62 × revealed / total` | `waterflow:state` `{state:'revealed', index, revealedCount, total, percent, source}` |
| Stat tile | `<article class="wf-stat" data-water="stat" data-water-level="positive\|negative\|neutral">` with `.wf-stat__label`, `.wf-stat__value`, `.wf-stat__delta`, optional `svg.wf-stat__sparkline` | `data-water-state="positive\|negative\|neutral"`, `--wf-fill` 0.60/0.58/0.54 | `waterflow:state` `{state, level, percent, zone, source}` (level changes only) |
| Sparkline | `<figure class="wf-sparkline" data-water="sparkline">` with `.wf-sparkline__label`/`figcaption`, `svg.wf-sparkline__chart` (`polyline` or `path`) and optional `.wf-sparkline__meta` (`.wf-sparkline__value`, `.wf-sparkline__delta`, `.wf-sparkline__note`) | `data-water-state="ready"`, `--wf-fill` 0.46 | — none (display-only) |
| Code block | `<figure class="wf-codeblock" data-water="codeblock" data-water-numbers?>` with a real `<pre><code>`; library wraps `pre` in `.wf-codeblock__scroller` (`role="region"`, `tabindex="0"`) and appends `.wf-codeblock__copy` | `data-water-state="ready"`, `data-water-copied="true"` for 1.6 s, `--wf-fill` 0.46 | `waterflow:copy` `{text, lines, percent: 0.46, source: 'click'}` |
| Carousel | `<section class="wf-carousel" data-water="carousel" role="region" aria-roledescription="carousel">` with `.wf-carousel__slide` children (optional `data-water-loop="false"`, `data-water-index`); library builds `.wf-carousel__track`, prev/next, dots and `.wf-carousel__status` | `data-water-state="ready"`, `aria-current="true"` on the active dot, slide `role="group"`/`aria-roledescription="slide"`/`aria-label="N of M"`, `--wf-fill` `0.26 + 0.62 × index/(n−1)` | `waterflow:state` `{state:'selected', index, total, label, percent, source}` |
| Image with zoom | `<figure class="wf-imagezoom" data-water="imagezoom">` with `.wf-imagezoom__trigger` button around `<img>` (a bare image gets a generated trigger) + caption; opening builds `<dialog class="wf-imagezoom__dialog">` in the pool | `data-water-state="closed\|open"`, `aria-haspopup="dialog"`, `aria-expanded`, `data-water-dialog`, `--wf-fill` 0.42/0.88 | `waterflow:state` `{state:'open'\|'closed', open, percent, source}` |
| Divider | `<div class="wf-divider" data-water="divider" role="separator" aria-orientation="horizontal" aria-label="…">` with optional `.wf-divider__label` | `data-water-state="ready"`, `--wf-fill` 0.56 | — none (display-only) |
| Scroll area | `<div class="wf-scrollarea" data-water="scrollarea" tabindex="0" role="region" aria-label="…">` with authored content; library appends `.wf-scrollarea__sheen--top`/`--bottom` | `data-water-state="ready"`, `data-water-at-top="true"` / `data-water-at-bottom="true"`, `--wf-fill` 0.34 | — none |
| Resizable split panels | `<div class="wf-split" data-water="split" data-water-min="120" data-water-handle-label="…" role="group">` with two `.wf-split__panel`/`[data-water-panel]` children; library inserts `.wf-split__handle` (`role="separator"`, `tabindex="0"`, `aria-orientation="vertical"`, `aria-valuemin/max/now/text`, `aria-controls`) and writes `--wf-split-ratio` on the host | `data-water-state="ready\|resized"`, `--wf-split-ratio`, `--wf-fill` 0.30 | `waterflow:state` `{state:'resized', ratio, value, size, min, percent: 0.30, source}` |
| Back to top | `<button type="button" class="wf-backtotop" data-water="backtotop" data-water-threshold="240" aria-label="Back to top">` with decorative `.wf-backtotop__icon` (optional `data-water-target`); the pool is fixed 56 × 56, offset by `--wf-backtotop-right`/`--wf-backtotop-bottom` | `data-water-state="hidden\|shown"`, `--wf-fill` 0 hidden / `0.12 + 0.88 × scroll progress` shown | `waterflow:state` `{state:'shown'\|'hidden', visible, progress, percent, source}` |
| Sticky header | `<header class="wf-sticky-header" data-water="sticky" data-water-threshold="24">` (also `<nav>`/`<div>`) with any children; library wraps it in a sticky 24 px pool | `data-water-state="expanded\|condensed"`, `data-water-condensed` (empty attribute when condensed), `--wf-fill` 0.22/0.86 | `waterflow:state` `{state:'expanded'\|'condensed', condensed, top, threshold, percent, source}` |
| Wave divider | `<div class="wf-wave" data-water="wave" role="img" aria-label="…">` with optional `.wf-wave__caption`; library appends `.wf-wave__stack` (`.wf-wave__layer--back\|--mid\|--front`) | `data-water-state="ready"`, `--wf-fill` 0.52 | — none (display-only) |
| Water-level gauge | `<div class="wf-gauge" data-water="gauge" data-water-value="62" data-water-min="0" data-water-max="100" data-water-low="30" data-water-high="70" aria-label="…">` with optional `.wf-gauge__label`/`.wf-gauge__zone`; library sets `role="meter"` and appends `.wf-gauge__track` (5 ticks) + `.wf-gauge__readout` | `data-water-state`/`data-water-level="low\|normal\|high"`, `aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-valuetext`, `--wf-fill` `(value − min)/(max − min)` | `waterflow:state` `{state, zone, value, min, max, low, high, percent, source}` |
| Bubble loader | `<div class="wf-bubbles" data-water="bubbles" data-water-count="7" role="status" aria-label="…">` with visible loading text; library appends `.wf-bubbles__sheet` of `.wf-bubble` spans | `data-water-state="loading"`, `role="status"`/`aria-label` defaults, `--wf-fill` 0.58 | — none (display-only) |
| Drip tooltip | `<button\|a data-water="driptooltip" aria-describedby="…">` + `[role="tooltip"]` source (or `title`); library portals a `.wf-tooltip.wf-tooltip--drip` bubble with `.wf-tooltip__drop` | `data-water-state="hidden\|shown"`, `aria-describedby`, `title` | `waterflow:state` `{state:'shown'\|'hidden', open, source}` |
| Fountain menu | `<button data-water="fountainmenu" aria-controls="…">` + `[role="menu"]` source list of `<a>`/`<button>` rows; library portals a `.wf-menu.wf-fountainmenu` panel with three `.wf-fountainmenu__jet` spouts | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `--wf-fill` 0.30/0.92 | `waterflow:state` `{state:'open'\|'closed', open, source}` |
| Stream list | `<ul class="wf-list" data-water="streamlist" role="list">` of `li.wf-list__item` holding `a.wf-list__row[href]`/`button.wf-list__row` (or `[data-water-row]`) with `.wf-list__title` and `.wf-list__trail`; library appends `.wf-list__lens` and `.wf-streamlist__ribbon` | `data-water-state="ready\|selected"`, `aria-current="true"` on links, `aria-pressed` on buttons, `data-water-selected`, `--wf-fill` 0.42 | `waterflow:state` `{state:'selected'\|'cleared', index, value, href, label, selected, previous?, percent, source}` |
| Puddle dialog | `<button data-water="puddledialog" aria-controls="…">` + native `<dialog>` (elements with `data-dialog-close` inside close it); library sets `data-water-dialog="puddle"` on the dialog | `data-water-state="closed\|open"`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `data-water-dialog="puddle"`, `--wf-fill` 0.38/0.92 | `waterflow:state` `{state:'open'\|'closed', open, source}` |
| Frozen (disabled) state | `<button type="button" class="wf-frozen" data-water="frozen">`; library wraps the label like Button and sets `aria-disabled="true"` while frozen | `data-water-state="frozen\|active"`, `data-water-frozen="true"`, `aria-disabled="true"`, `--wf-fill` 0.18/0.62 | `waterflow:state` `{state:'frozen'\|'active', frozen, percent, source}` |
| Rain layer | `<div class="wf-rain" data-water="rain" data-water-drops="18" role="img" aria-label="…">` with optional `.wf-rain__caption`; library appends `.wf-rain__sheet` of `.wf-rain__drop` spans | `data-water-state="falling\|paused"`, `data-water-paused="true"`, `--wf-fill` 0.50 | `waterflow:state` `{state:'falling'\|'paused', paused, drops, percent, source}` |
| Tide chart | `<figure class="wf-tide-chart" data-water="tidechart" aria-labelledby="…">` with `.wf-tide-chart__title`, an `<svg>` `polyline`/`path` and `<figcaption>` | `data-water-state="ready"`, `--wf-fill` 0.44 | — none (display-only) |

Every event carries its payload in `event.detail` and bubbles, so one listener
on the root catches them all.

### Hover water

On a mouse pointer, every hoverable control kind responds like the Button:
entering the pool drops a ripple and raises a local water lens (refraction
dome, meniscus ring and glint) under the pointer, which tracks the pointer while
it stays inside and eases out on leave. The seventeen display-only kinds —
`progress`, `meter`, `toast`, `badge`, `skeleton`, `spinner`, `avatar`,
`progressring`, `stat`, `sparkline`, `divider`, `wave`, `gauge`, `bubbles`,
`tidechart`, `rain` and `frozen` — have no hover response (`hoverable: false`
in `debug()`); the remaining 56 control kinds are hoverable. The Batch 5
hoverable kinds — Empty state, Data grid, Accordion, List and Timeline — the
Batch 6 hoverable kinds — Code block, Carousel, Image with zoom, Scroll area,
Resizable split panels and Back to top — and the five new hoverable Batch 7–8
kinds — Sticky header, Drip tooltip, Fountain menu, Stream list and Puddle
dialog — respond to hover: the shared lens follows the pointer, and rows,
cells, headers or the empty state's action move the pool focus row. Portals
(the Select option list, menu and fountain-menu panel, combobox, tooltip and
drip-tooltip bubble, date/time/colour pickers, notification panel and popover
panel) get the same hover lens on their own pool. The lens is
mouse-only: touch pointers and keyboard focus never set `hover`, and click,
press and keyboard behaviour are unchanged. In the CSS fallback the surface
brightens (`filter: brightness(1.1) saturate(1.12)`); reduced motion drops the
transition. `debug().pools[]` exposes `hover`, `hoverTarget`, `hoverU`,
`hoverV` and `hoverable`, and `debug().portalPools` exposes the portal pools'
hover state.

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

On desktop, hovering **any hoverable component** adds the same water reaction
without changing press behaviour: the pointer raises a local dome in the surface
(refraction bulge under the cursor, a meniscus ring and a small glint), tracks
the pointer while it stays inside, and eases out when the pointer leaves;
entering also drops a larger ripple. This applies to every control kind except
the display-only `progress`, `meter`, `toast`, `badge`, `skeleton`, `spinner`,
`avatar`, `progressring`, `stat`, `sparkline`, `divider`, `wave`, `gauge`,
`bubbles`, `tidechart`, `rain` and `frozen` (which are status, loading,
reading or display surfaces, not hoverable controls), plus the
Select option-list portal under the pointer (see **Hover water** below, and the
`hover` controls in `debug()`). While the
Button's lens is active the water darkens slightly so the label keeps WCAG AA
contrast (measured worst pixel ≥ 4.70:1 across all eight themes while hovering).
Touch and keyboard focus never trigger the hover lens. In the CSS fallback the
still-water surface brightens slightly on hover (`brightness(1.1)
saturate(1.12)`); reduced motion drops the transition.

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

### Overlay opening water effect

Every component that opens a popup, menu, tooltip, drawer or dialog plays the
same water arrival as the Toast: a handful of drops fall from above the control,
converge on its slot and the pool opens from a small blob into its resting shape
while its content fades in. The opening reuses the shared keyframes
(`wf-toast-drop-fall`, `wf-toast-pool-open`, `wf-toast-text-in`) and covers
**all sixteen overlay kinds**: Dialog, Puddle dialog, Image with zoom,
Menu, Fountain menu, Tooltip, Drip tooltip, Popover, Select listbox, Combobox
listbox, Date picker, Time picker, Colour picker, Command palette, Notification
centre and Drawer (plus the Launch overlay's own button fill). A fixed,
`aria-hidden`, `pointer-events: none` layer `.wf-water-drops` (marked
`data-water-ui`, holding `.wf-water-drop` spans styled with the active theme's
`--wf-w-*` tokens) is appended to `<body>` — or to the top layer for a modal
`<dialog>` — just under the pool layer and removed when the arrival ends. The
opening pool carries `data-water-arrive` and `--wf-arrive-ms` (500 ms).

- Focus, keyboard handling, dismissal, positioning and ARIA are unchanged.
- Under `prefers-reduced-motion: reduce` the motion is skipped entirely and the
  overlay appears in place; in CSS still-water mode (no WebGL2) the overlay also
  opens without the drop motion. The control still opens.
- `destroy()` clears an in-flight arrival layer, attribute and timer.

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
- **12-hour or 24-hour display.** The panel is 24-hour by default (Hour
  00–23, Minute, optional Second; the native value stays `HH:MM[:SS]`). Add
  `data-water-format="12h"` to the input — accepted spellings: `12h`, `12`,
  `12hr`, `12-hour`, `h12`, `ampm`, `am/pm`, `am-pm`,
  `12-hour-format`; anything else keeps 24h — for an AM/PM panel: the dialog is
  named *&lt;label&gt; time picker (12-hour)*, a **Period** column (AM/PM)
  follows the hours, Hour lists 01–12, and the live display reads `6:30 AM`.
  Commits, native `.value`, the `input`/`change` events and
  `waterflow:input`/`waterflow:state` still carry the 24-hour value and
  `hour` (07 + PM + 30 commits `19:30`); `getState`/`setState` are
  unchanged. Keyboard, focus, `aria-selected` and dismissal work the same in
  both formats.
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
- **Remove one file.** Every file row carries a 44 × 44 remove button
  (`.wf-drop__remove`, accessible name `Remove <name>`). Click, tap or
  activate it from the keyboard to drop just that file: the library rebuilds the
  native `FileList` through `DataTransfer` (when available), fires native
  `input` + `change`, emits `waterflow:input {files, count, size, percent,
  over, removed: {name, size, type}}` and `waterflow:state {state, count,
  size, percent, over, removed}`, announces `Removed <name>. <n> files
  selected, <size>` in the polite live region, and moves focus to the next (or
  previous) remove button, or back to the input when none remain. Removing from
  an over-limit selection re-validates the fill, state and meta line at once.
- `waterflow:input {files: [{name, size, type}], count, size, percent, over}`
  and `waterflow:state {state, count, size, percent, over}` bubble after a drop
  or native pick (with `removed` added on a removal). `getState(field)`
  returns the selected file names array; `setState` throws
  `Waterflow.setState: filedrop has no state — files are owned by the native
  input`. `destroy()` removes the generated content and status region.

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

### Empty state

```html
<div class="wf-empty" data-water="empty">
  <p class="wf-empty__title">No tide marks saved yet</p>
  <p class="wf-empty__body">Save a reading from the gauge and it will settle here.</p>
  <a class="wf-empty__action" href="/readings/new">Save a reading</a>
</div>
```

- An illustration-free basin around a real host with `data-water="empty"` and
  the `wf-empty` class. Its first `a[href]`, `button` or `[role="button"]`
  descendant becomes the action target; the action is never intercepted, so
  navigation and your own click handlers work normally.
- `--wf-fill` is a constant 0.24 over a 64% ink scrim on a 24 px radius;
  `data-water-state="ready"` sits on the host and pool. In WebGL2 the shader
  draws slow concentric basin rings under the copy.
- Hover water rides the basin: pointer movement feeds the shared hover lens,
  the pool focus row moves over the action on `pointerover` and `focusin` and
  resets to the centre on `pointerleave`. The action keeps its native focus
  ring, keyboard behaviour and activation keys.
- It fires no events and has no settable state: `setState(empty, …)` throws
  `Waterflow.setState: empty state has no state — use its action` and
  `getState(empty)` throws the matching error. No live region is created.
  `debug()` reports `state: 'ready'`, `percent: 0.24` and `focus`. `destroy()`
  removes the pool and restores authored `data-water-state` attributes; the
  action element is untouched.

### Avatar

```html
<div class="wf-avatar" data-water="avatar" data-water-level="online" role="img" aria-label="Mira Chen">
  <span class="wf-avatar__initials" aria-hidden="true">MC</span>
  <span class="wf-avatar__presence" aria-hidden="true"></span>
</div>
```

- A 56 px circular pool around a host with `data-water="avatar"` and an
  optional `data-water-level` of `online`, `away` or `offline` (unknown or
  missing values normalise to `offline`). Inside: `.wf-avatar__initials` or an
  `<img>`, plus a decorative `.wf-avatar__presence` dot; the host keeps its
  `role="img"` and `aria-label`.
- The level is mirrored into `data-water-state` on the host and pool and sets
  `--wf-fill`: `online` 0.70 (zone 2, green dot), `away` 0.48 (zone 1, amber
  dot) and `offline` 0.28 (zone 0, grey dot) over a 60% ink scrim.
- Display-only: no hover lens, no focus target and no tab stop. A
  `MutationObserver` watches `data-water-level` and re-applies the fill, dot
  colour and shader presence ring.
- Only a real level change emits `waterflow:state {state, level, percent, zone,
  source}` (`source` `api` or `attribute`; the initial mount is silent).
  `setState(avatar, 'online' | 'away' | 'offline')` sets the level — anything
  else throws `Waterflow.setState: unknown avatar presence "…"` —
  `getState(avatar)` returns the current level string (default `offline`).
  `destroy()` restores authored `data-water-level` and `data-water-state`.

### Progress ring

```html
<progress class="wf-progressring" data-water="progressring" value="72" max="100"
          aria-label="Uploading the catch log">72%</progress>

<!-- or an ARIA host -->
<div class="wf-progressring" data-water="progressring" role="progressbar"
     aria-label="Uploading the catch log" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72"></div>
```

- A 112 px circular pool over a 62% ink scrim around a real `<progress>` or a
  `role="progressbar"` host (other hosts get `role="progressbar"` and missing
  `aria-valuemin="0"` / `aria-valuemax="1"` on mount). The library reads the
  element's own value and max (`aria-valuenow` / `aria-valuemin` /
  `aria-valuemax` for ARIA hosts) as a 0–1 fraction and mirrors
  `data-water-state` — `filling`, `full` or `indeterminate` — on the host and
  pool.
- The percentage is written to `aria-valuetext` (`"72%"`, or `"Loading"` when
  indeterminate) and shown in a generated `aria-hidden` `data-water-ui`
  `span.wf-progressring__value` in the pool (a `.wf-progressring__value` or
  `[data-water-ring-value]` authored inside the host is reused instead; it
  shows `…` while indeterminate).
- Determinate rings fill to the value fraction (`--wf-fill` = percent); a
  native `<progress>` with no `value` attribute, or an ARIA host with no
  `aria-valuenow`, runs indeterminate at `--wf-fill` 1 with a spinning accent
  arc (WebGL2) or a rotating conic ring (`wf-ring-spin`, 0.95 s linear). Under
  `prefers-reduced-motion: reduce` the spin stops and the arc holds still. A
  `MutationObserver` watches `value`, `max`, `aria-valuenow`, `aria-valuemin`
  and `aria-valuemax`.
- Display-only: no hover lens, no focus target and no tab stop. Value changes
  emit `waterflow:progress {value, min, max, percent, indeterminate}`; no
  `waterflow:state` event is fired. `setState(ring, number)` writes the native
  `value` (or `aria-valuenow`) and `setState(ring, null)` removes it so the
  ring becomes indeterminate — anything else throws
  `Waterflow.setState: progress ring state must be a number or null`;
  `getState(ring)` returns the clamped number or `null`. `destroy()` removes
  the generated value span and restores authored attributes.

### Data grid

```html
<table class="wf-datagrid" data-water="datagrid" aria-label="Harbour gauge readings">
  <caption>Harbour gauge readings</caption>
  <thead>
    <tr>
      <th scope="col" class="wf-datagrid__select"><input type="checkbox" data-water-grid-select data-water-grid-select-all aria-label="Select all rows" /></th>
      <th scope="col" data-water-sort="text"><button type="button">Station</button></th>
      <th scope="col" data-water-sort="number"><button type="button">Gauge (m)</button></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select North mole" /></td>
      <td contenteditable="true">North mole</td>
      <td>3.42</td>
    </tr>
  </tbody>
</table>
```

- An editable, selectable grid over a real `<table data-water="datagrid">` with
  a `<caption>` (or `aria-label`), a header row and body rows. On mount the
  library wraps the table in a focusable horizontal scroller
  `.wf-table__scroller.wf-datagrid__scroller` (`role="region"`, `tabindex="0"`,
  labelled from the caption or `aria-label`, table minimum width 520 px),
  promotes the table to `role="grid"` with `aria-multiselectable="true"` and
  writes `aria-rowcount`, `aria-colcount`, `aria-rowindex` and `aria-colindex`.
- Sortable headers hold a real `<button>` and carry
  `data-water-sort="text" | "number" | "date"` on the `<th>` (or the button);
  the library keeps `aria-sort` (`none`/`ascending`/`descending`), reorders the
  existing rows in place with the Table sort keys and announces "Sorted by
  {column}, {direction}.".
- Row checkboxes carry `data-water-grid-select` (the header one also
  `data-water-grid-select-all`, or any `thead` checkbox) and get
  `tabindex="-1"`; checking one sets `aria-selected` on the row and the header
  checkbox's `checked` / `indeterminate`, announces "N of M rows selected." and
  emits `waterflow:selection {selected, count, all, some, source}` (`source`
  `checkbox`, `select-all`, `keyboard` or `api`).
- Cells with `contenteditable="true"` or `data-water-editable` edit in place:
  `Enter` or blur commits a changed value, announces "Edited {column} in row
  {n}: {value}." and emits `waterflow:edit {row, rowIndex, column,
  columnLabel, colIndex, value, value_previous, source}`; `Escape` restores the
  original text and emits nothing.
- Keyboard: one non-select cell carries the roving `tabindex="0"` (the rest
  `-1`); Arrow keys move the active cell, `PageUp`/`PageDown` jump six rows,
  `Home`/`End` go to the row edges, `Ctrl`+`Home`/`Ctrl`+`End` to the grid
  corners, and `Space` toggles the active row's checkbox. There is no
  `aria-activedescendant`; focus moves with the active cell.
- `--wf-fill` is a constant 0.38 over a 64% ink scrim; `data-water-state` is
  `ready`, `selected` or `sorted` on the table and pool. Hovering or focusing a
  cell moves the pool lens and focus row; header sorts emit
  `waterflow:sort {column, index, direction, rows}` (`rows` is the row count).
- `setState(grid, [indicesOrRows])` selects those rows (`'none'` or `null`
  clears) and emits `waterflow:selection` with `source: 'api'`; an array,
  `'none'` or `null` is required — other shapes throw `Waterflow.setState:
  datagrid selection must be an array of row indices, row elements or "none"`
  and bad items throw `Waterflow.setState: datagrid selection must be an array
  of row indices or row elements`. `getState(grid)` returns the selected row
  indices in current display order. `destroy()` restores the original row
  order, unwraps the scroller and restores every authored attribute.

### Accordion

```html
<div class="wf-accordion" id="tide-accordion" aria-labelledby="accordion-label">
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-a" data-water="accordion"
            aria-expanded="true" aria-controls="acc-panel-1">What is a spring tide?</button>
    <div class="wf-accordion__panel" id="acc-panel-1">
      <p>A spring tide arrives twice a month, just after the new and full moons.</p>
    </div>
  </div>
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-b" data-water="accordion"
            aria-expanded="false" aria-controls="acc-panel-2">Why two highs a day?</button>
    <div class="wf-accordion__panel" id="acc-panel-2" hidden>
      <p>The moon lifts the sea on the side facing it and, through inertia, on the far side too.</p>
    </div>
  </div>
</div>
```

- A multi-open disclosure group in which every header is its own pool: a
  `.wf-accordion` or `[data-water-accordion-group]` wrapper holding
  `<button type="button" data-water="accordion" aria-expanded aria-controls>`
  headers, each paired with its panel by `aria-controls`. On mount the authored
  `aria-expanded` state is read and panels are synced with the native `hidden`
  attribute (open panels lose `hidden`, closed ones gain it).
- Any number of headers can be open at once, since each header is an
  independent control: `data-water-state` is `open`/`closed` on the header and
  pool, and `--wf-fill` is 0.96 open and 0.30 closed over a 66% ink scrim.
- Click, `Enter` or `Space` toggles the header (opening surges the current,
  closing reverses it, and WebGL2 stamps a crest). `ArrowDown`/`ArrowUp` cycle
  focus through the group's accordion headers and `Home`/`End` jump to the
  first and last; panels use the native `hidden` attribute, so open panel
  content stays in the normal tab order. A `MutationObserver` watches
  `aria-expanded` and `aria-controls`.
- The pools are hoverable: pointer movement feeds the hover lens and the pool
  focus row follows the hovered or focused header.
- Emits `waterflow:state {state:'open'|'closed', expanded, triggerId, panelId,
  percent, source}` (`triggerId` is the header id, `panelId` the panel id,
  `source` `click`, `api` or `attribute`; the initial mount is silent).
  `setState(header, true | false | 'open' | 'closed')` sets that header —
  anything else throws `Waterflow.setState: accordion state must be true,
  false, "open" or "closed"`; `getState(header)` returns a boolean. `destroy()`
  restores authored `aria-expanded`, panel `hidden` and `data-water-state`.

### List

```html
<ul class="wf-list" data-water="list" role="list" aria-label="Buoy watch">
  <li class="wf-list__item">
    <a class="wf-list__row" href="/stations/north" data-water-value="north" aria-current="true">
      <span class="wf-list__title">North mole light</span>
      <span class="wf-list__trail">Fl(2) 8s · 14 m</span>
    </a>
  </li>
  <li class="wf-list__item">
    <button type="button" class="wf-list__row" data-water-value="east" aria-pressed="false">
      <span class="wf-list__title">East channel buoy</span>
      <span class="wf-list__trail">Q(9) 15s · 6 m</span>
    </button>
  </li>
</ul>
```

- A real list host (`<ul class="wf-list" data-water="list" role="list">` of
  `<li class="wf-list__item">`) holding interactive rows: `a.wf-list__row[href]`,
  `button.wf-list__row`, or any element with `role="link"`/`"button"` marked
  `data-water-row` or `.wf-list__row`. A row's label is its `.wf-list__title`
  text (else its whole text) and trailing meta lives in `.wf-list__trail`. A
  decorative `aria-hidden` `data-water-ui` `span.wf-list__lens` is appended to
  the pool.
- The initial selection is the first row carrying `aria-current="true"`/`"page"`/
  `"location"`, `aria-pressed="true"` or `data-water-selected`. Clicking a row
  selects it: links get `aria-current="true"`, buttons get `aria-pressed="true"`,
  the chosen row gets `data-water-selected`, and the host and pool mirror
  `data-water-state="selected"` (no selection is `ready`). Links are never
  intercepted — a click selects the row and then navigates normally.
- `--wf-fill` is a constant 0.44 over a 62% ink scrim; rows are at least 48 px
  tall. List is hoverable: pointer movement or focus over a row moves the lens
  (`--wf-lens-x`/`-y`/`-w`/`-h` position `.wf-list__lens` in the CSS fallback
  and the shader draws a bright band at the row's height), and a selection
  pulses a ripple at the lens. `ArrowDown`/`ArrowUp` move focus between rows
  (wrapping), `Home`/`End` to the first and last.
- Emits `waterflow:state {state:'selected'|'cleared', index, value, href,
  label, selected, previous?, percent, source}` (`value` is `data-water-value`
  or the label; `previous` is the previously selected index on a selection;
  `source` `click` or `api`). `setState(list, index | value | label | href |
  element | null)` selects a row (`null` or `'none'` clears); unknown input
  throws `Waterflow.setState: list state must be a row index, value, label,
  href, element or null` and a bad index throws `Waterflow.setState: list index
  must be an integer from 0 to N-1`. `getState(list)` returns the selected
  index or `-1`. `destroy()` restores authored row attributes and removes the
  lens.

### Timeline

```html
<ol class="wf-timeline" data-water="timeline" aria-label="Spring tide, 18–20 December">
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-18">Fri 18 Dec</time></p>
    <p class="wf-timeline__title">First flood begins</p>
    <p class="wf-timeline__body">Water starts to push up the estuary channel before dawn.</p>
  </li>
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-19">Sat 19 Dec</time></p>
    <p class="wf-timeline__title">High water at the bar</p>
    <p class="wf-timeline__body">The bar clears for an hour either side of 06:40.</p>
  </li>
</ol>
```

- Ordered events along a vertical water channel: a real `<ol>` (or `<ul>`)
  carrying `data-water="timeline"` and the `wf-timeline` class, with
  `li.wf-timeline__event` rows holding a `.wf-timeline__date` with a `<time>`,
  a `.wf-timeline__title`, a `.wf-timeline__body` and an optional real link. A
  decorative `aria-hidden` `data-water-ui` `span.wf-timeline__lens` is appended
  to the pool; the channel line and markers are pure CSS.
- On mount every row is painted with `--wf-event-fill` `0` or `1`, and rows
  authored with `data-water-revealed="true"` (or
  `.wf-timeline__event--revealed`) start revealed.
- An `IntersectionObserver` (root margin `0px 0px -8% 0px`, thresholds `0`,
  `0.2`, `0.6`) reveals each row as it scrolls into view: the row gets
  `data-water-revealed="true"` and `--wf-event-fill: 1`, the pool fill climbs
  as `0.26 + 0.62 × revealed / total` (26% to 88%, over a 64% ink scrim) and
  the host and pool mirror `data-water-state="revealed"` once any row is
  revealed (`ready` with none). Without IntersectionObserver every event
  reveals quietly on mount. Reveal is purely visual — nothing leaves the DOM or
  accessibility tree.
- Timeline is hoverable: pointer movement or focus over an event row moves the
  lens and the pool focus row. `ArrowDown`/`ArrowUp` (wrapping) and
  `Home`/`End` walk the events' links when focus is on one.
- Observer batches emit one `waterflow:state {state:'revealed', index: -1,
  revealedCount, total, percent, source: 'observer'}`; API calls emit the last
  revealed index with `source: 'api'`. `setState(timeline, count | 'all' |
  'none')` sets the revealed count (0..events) — anything else throws
  `Waterflow.setState: timeline state must be a revealed count, "all" or
  "none"`; `getState(timeline)` returns the revealed count. `destroy()`
  restores each row's authored attributes and inline style and removes the
  lens.

### Stat tile

```html
<article class="wf-stat" data-water="stat" data-water-level="positive" aria-labelledby="stat-label">
  <p class="wf-stat__label" id="stat-label">Mean tide height · December</p>
  <p class="wf-stat__value">2.41 m</p>
  <p class="wf-stat__delta">▲ 0.18 m vs November</p>
  <svg class="wf-stat__sparkline" viewBox="0 0 120 36" aria-hidden="true" focusable="false">
    <polyline points="0,28 15,26 30,27 45,22 60,23 75,18 90,16 105,12 120,9"></polyline>
  </svg>
</article>
```

- A KPI tile in its own pool around a host (typically an `<article>`) with
  `data-water="stat"` and an optional `data-water-level` of `positive`,
  `negative` or `neutral`; `.wf-stat__label`, `.wf-stat__value`,
  `.wf-stat__delta` and an optional `svg.wf-stat__sparkline` stay authored
  HTML/SVG. Without an authored level, the level is derived from a leading `+`,
  `↑` or `▲` (positive) or `-`, `−`, `↓` or `▼` (negative) in
  `.wf-stat__delta` (or `[data-water-delta]`); anything else is neutral.
- The level is mirrored into `data-water-state` on the host and pool and sets
  `--wf-fill`: `positive` 0.60 (zone 1, green delta and sparkline), `negative`
  0.58 (zone 2, coral delta and sparkline) and `neutral` 0.54 (zone 0, theme
  highlight) over a 66% ink scrim. Level is never signalled by colour alone —
  the delta text keeps its own sign and words.
- Display-only: no hover lens, no focus target and no tab stop. A
  `MutationObserver` watches `data-water-level` and re-tints the tile (unknown
  or removed values fall back to `neutral`).
- Only a real level change emits `waterflow:state {state, level, percent, zone,
  source}` (`source` `api` or `attribute`; the initial mount is silent).
  `setState(stat, 'positive' | 'negative' | 'neutral')` sets the level —
  anything else throws `Waterflow.setState: unknown stat level "…"` —
  `getState(stat)` returns the current level string (default `neutral`).
  `destroy()` restores authored `data-water-level` and `data-water-state`.

### Sparkline

```html
<figure class="wf-sparkline" data-water="sparkline" aria-labelledby="spark-label">
  <figcaption class="wf-sparkline__label" id="spark-label">Harbour temperature · 12 h</figcaption>
  <svg class="wf-sparkline__chart" viewBox="0 0 300 72" preserveAspectRatio="none"
       role="img" aria-label="Temperature rising from 24.1 to 26.8 degrees">
    <polyline class="wf-sparkline__line" vector-effect="non-scaling-stroke" pathLength="1"
              points="4,58 100,45 196,31 296,9"></polyline>
  </svg>
  <div class="wf-sparkline__meta">
    <span class="wf-sparkline__value">26.8 °C</span>
    <span class="wf-sparkline__delta">▲ 2.7° in 12 h</span>
  </div>
  <p class="wf-sparkline__note">Low 24.1 °C at 03:00 · high 26.9 °C at 14:00.</p>
</figure>
```

- A display-only trend line in a water card: any host (typically a
  `<figure class="wf-sparkline">`) with `data-water="sparkline"` holding an
  optional caption (`.wf-sparkline__label` or `figcaption`), an
  `svg.wf-sparkline__chart` carrying `role="img"` and an `aria-label`, and a
  `polyline` or `path` child (`.wf-sparkline__line`, with `pathLength="1"` and
  `vector-effect="non-scaling-stroke"` so a stretched viewBox keeps a crisp
  stroke and the draw animation spans the whole path). Optional
  `.wf-sparkline__meta` rows hold `.wf-sparkline__value`,
  `.wf-sparkline__delta` and `.wf-sparkline__note`.
- On mount the library counts the plotted points — coordinate pairs in a
  `polyline` `points` attribute or `M`/`L` commands in a `path` `d` (two
  minimum) — sets `data-water-state="ready"` on the control and pool, settles
  the pool at 46% fill over a 64% ink scrim and fixes the pool focus at 0.5.
  The line draws itself once through the `wf-sparkline-draw` keyframes (0.9 s
  ease-out); under `prefers-reduced-motion: reduce` the animation is removed
  and the path renders complete.
- Display-only: sparkline is on the no-hover list — no hover lens, no focus
  target and no tab stop — and `setState`/`getState` throw
  `Waterflow.setState: sparkline has no state — it is display-only` (with the
  matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `points` and `percent: 0.46`; `destroy()` removes the pool wrapper and
  restores the authored figure.

### Code block

```html
<figure class="wf-codeblock" data-water="codeblock" data-water-numbers aria-labelledby="snippet-label">
  <figcaption class="wf-codeblock__caption" id="snippet-label">Mount a calm pool</figcaption>
<pre><code>import { init } from './dist/waterflow.js';

const wf = init({ root: '#page', theme: 'water' });
wf.refresh();</code></pre>
</figure>
```

- A real `<pre><code>` sample inside a water card: any host (typically a
  `<figure class="wf-codeblock">`) with `data-water="codeblock"`, a caption
  (`.wf-codeblock__caption` or `figcaption`) and the authored `<pre><code>`
  block. On mount the library wraps the `pre` in a focusable horizontal
  scroller `.wf-codeblock__scroller` (`data-water-ui`, `role="region"`,
  `tabindex="0"`, `aria-label` built from the host's `aria-label` or the
  caption plus " — scrollable code", with "Code sample" as the last fallback),
  appends a generated real `.wf-codeblock__copy` button
  (`type="button"`, `aria-label="Copy code"`, text "Copy", marked
  `data-water-ui` and `data-water-copy`) to the host, and fills the pool to 46%
  over a 66% ink scrim.
- With the boolean `data-water-numbers` attribute on the host, each source line
  is wrapped in a `span.wf-codeblock__line` span numbered by CSS counters; the
  line count is `text ? text.split('\n').length : 1` and the copied text still
  contains the original lines joined by newlines. `destroy()` restores the
  original code markup exactly.
- The generated copy button is the only interaction. Pressing it writes the
  code with `navigator.clipboard.writeText` when available, or marks
  synchronously when the clipboard is unavailable or the write rejects: the
  button text becomes "Copied", its `aria-label` "Code copied", and
  `data-water-copied="true"` is set on the button and host for 1,600 ms (repeat
  clicks restart the timer). Each attempt emits
  `waterflow:copy {text, lines, percent: 0.46, source: 'click'}`.
- Code block is hoverable: pointer movement feeds the hover lens and the pool
  focus row follows focus. `setState`/`getState` throw
  `Waterflow.setState: code block has no state — use its copy button` (with
  the matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `copied`, `lines`, `percent: 0.46` and `focus`. `destroy()` clears the copy
  timer, unwraps the scroller, removes the button and restores the authored
  figure.

### Carousel

```html
<section class="wf-carousel" data-water="carousel" role="region"
         aria-roledescription="carousel" aria-label="Tide forecast slides">
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Dawn · 06:00</p>
    <h4 class="wf-carousel__title">Slack high water</h4>
    <p class="wf-carousel__body">Small craft leave the north mole before the ebb.</p>
  </div>
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Dusk · 18:00</p>
    <h4 class="wf-carousel__title">Evening flood returns</h4>
    <p class="wf-carousel__body">The tide turns east again and the harbour settles.</p>
  </div>
</section>
```

- A touch-friendly slide deck over a water pool: any host (typically
  `<section class="wf-carousel">`) with `data-water="carousel"` containing two
  or more `.wf-carousel__slide` (or `[data-water-slide]`) children. On mount
  the library moves the slides into a generated scroll-snap track
  `.wf-carousel__track` (`data-water-ui`), adds a `.wf-carousel__controls` row
  with real `.wf-carousel__prev`/`.wf-carousel__next` buttons ("Previous
  slide"/"Next slide"), one `.wf-carousel__dot` button per slide
  (`aria-label="Show slide N of M"`, the active dot carrying
  `aria-current="true"`) and a polite `p.wf-carousel__status` live region
  reading "Slide N of M · label". Each slide is tagged `role="group"`,
  `aria-roledescription="slide"` and `aria-label="N of M"` when missing; the
  host gets `role="region"` and `aria-roledescription="carousel"` when
  missing, plus `data-water-state="ready"` on host and pool.
- Controls loop by default: `data-water-loop="false"` stops Prev/Next wrapping
  at the ends; `data-water-index="1"` opens on a later slide (clamped to the
  slide count). The host answers ArrowLeft, ArrowRight, Home and End when focus
  is inside it, and touch swipes stay in sync through a rAF-throttled scroll
  listener. Under `prefers-reduced-motion: reduce` every slide change jumps
  instantly.
- `--wf-fill` climbs from 0.26 at the first slide to 0.88 at the last
  (`0.26 + 0.62 × index / (N - 1)`) over a 62% ink scrim, and the pool focus
  point tracks the active slide (`(index + 0.5) / N`, clamped 0.05–0.95).
  Carousel is hoverable: pointer movement feeds the hover lens.
- Every slide change emits `waterflow:state {state: 'selected', index, total,
  label, percent, source}` (`index` zero-based, `label` the slide title,
  `source` `button`, `dot`, `keyboard`, `scroll` or `api`; the initial mount
  is silent). `setState(carousel, index | '2' | label | slideId | element)`
  selects a slide — an unknown slide throws `Waterflow.setState: carousel
  state must be a slide index, digit, label, slide id or element`; `getState`
  returns the active slide index. `destroy()` cancels the pending animation
  frame and sync timer, moves the slides back out of the track, restores the
  slide attributes and removes the track, controls and status line.

### Image with zoom

```html
<figure class="wf-imagezoom" data-water="imagezoom" aria-labelledby="chart-caption">
  <button type="button" class="wf-imagezoom__trigger" aria-label="Zoom image: reef chart">
    <img class="wf-imagezoom__thumb" src="reef-chart.svg" alt="Reef chart: pale sun over teal water with buoys">
  </button>
  <figcaption class="wf-imagezoom__caption" id="chart-caption">Reef chart — open the viewer to zoom</figcaption>
</figure>
```

- A real image inside a water frame with a click-to-zoom modal viewer: any
  host (typically `<figure class="wf-imagezoom">`) with `data-water="imagezoom"`
  holding a `.wf-imagezoom__trigger` button (or any `button`) around an
  `<img>`, or just an image — the library wraps the first `img` in a generated
  `.wf-imagezoom__trigger` button whose `aria-label` is `Zoom image: <alt>`
  (or `Zoom image: image`). On mount the trigger gains `aria-haspopup="dialog"`
  when missing and `aria-expanded="false"`, and host and pool settle at
  `data-water-state="closed"` with 42% fill over a 62% ink scrim.
- Opening lazily builds a native `<dialog class="wf-imagezoom__dialog">`
  (`data-water-dialog`, `data-water-ui`, labelled from the caption or alt text,
  "Image viewer" last) inside the pool and shows it with `showModal()`. Its
  `.wf-imagezoom__toolbar` holds `.wf-imagezoom__close` ("×", aria-label "Close
  image viewer", focused on open), `.wf-imagezoom__out` ("−", "Zoom out"),
  `.wf-imagezoom__reset` ("Reset", "Reset zoom"), `.wf-imagezoom__in` ("+",
  "Zoom in") and a polite `.wf-imagezoom__scale` readout ("100%");
  `.wf-imagezoom__stage` wraps `.wf-imagezoom__full`. Zoom clamps between 100%
  and 300% in 25% steps (out disabled at 100%, in at 300%), double-clicking the
  stage toggles 100% ↔ 200% and the mouse wheel steps the zoom by 25%.
  Escape (native dialog), the Close button or the API closes it and returns
  focus to the trigger.
- Open state is `data-water-state="open"` on host and pool at 88% fill with
  `aria-expanded="true"` on the trigger. Each transition emits
  `waterflow:state {state, open, percent, source}` (`state` `'open'` or
  `'closed'`, `open` boolean, `source` `click`, `close` or `api`; the initial
  mount is silent).
- Image with zoom is hoverable: pointer movement feeds the hover lens.
  `setState(figure, true | false | 'open' | 'closed')` opens or closes the
  viewer — anything else throws `Waterflow.setState: image zoom state must be
  true, false, "open" or "closed"`; `getState` returns a boolean. `debug()`
  reports `state` (`'open'`/`'closed'`), `open`, `percent` and `focus`.
  `destroy()` closes and removes the dialog, restores the trigger's
  `aria-haspopup`/`aria-expanded` and unwraps a generated trigger.

### Divider

```html
<div class="wf-divider" role="separator" aria-orientation="horizontal"
     aria-label="Next high tide at 14:32" data-water="divider">
  <span class="wf-divider__label">Next high tide · 14:32</span>
</div>
```

- A separator drawn as a shallow water pill: any host (typically a
  `<div class="wf-divider" role="separator">`) with `data-water="divider"`,
  `aria-orientation="horizontal"` and an optional `.wf-divider__label` child.
  The host becomes a 100%-wide pill with a 999 px radius and a 56 px minimum
  height, wrapped in its own pool; the water surface itself acts as the rule,
  with the label centred between two fading highlight lines. Without a label
  the divider reads as a plain water band.
- On mount the library reads the label from `aria-label` or the
  `.wf-divider__label` text into the control diagnostics (`label`), sets
  `data-water-state="ready"` on the control and pool, and fills the pool to 56%
  over a 62% ink scrim.
- Display-only: divider is on the no-hover list — no hover lens, no focus
  target and no tab stop — and `setState`/`getState` throw
  `Waterflow.setState: divider has no state — it is display-only` (with the
  matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `label` and `percent: 0.56`; `destroy()` removes the pool wrapper and
  restores the authored markup and attributes.

### Scroll area

```html
<div class="wf-scrollarea" data-water="scrollarea" tabindex="0"
     role="region" aria-label="Harbour notes" aria-describedby="notes-hint">
  <h4 class="wf-scrollarea__title">Harbour notes · tide log</h4>
  <p>High water reached 2.4 m at 14:32 …</p>
  <ul class="wf-scrollarea__list">
    <li>North mole lamp relit at dawn.</li>
    <li>East channel buoy re-anchored before the ferry run.</li>
  </ul>
</div>
<p id="notes-hint">Scroll for the rest of the log.</p>
```

- A scrollable panel with native scrolling and a water edge: any host
  (typically `<div class="wf-scrollarea">`) with `data-water="scrollarea"`
  holding any flowing content. On mount the library wraps it in a 24 px pool
  at 34% fill over a 64% ink scrim, makes sure the host is a focusable region
  (adding `tabindex="0"`, `role="region"` and a fallback `aria-label`
  "Scrollable content" only when missing, never overwriting authored values),
  and appends two decorative sheen spans — `.wf-scrollarea__sheen--top` and
  `.wf-scrollarea__sheen--bottom` (`aria-hidden="true"`, `data-water-ui`) — to
  the pool.
- The panel caps at 230 px tall and scrolls vertically with the browser's own
  scroller; nothing intercepts the wheel, touch, keyboard or scrollbar. A
  rAF-throttled passive scroll listener keeps `data-water-at-top="true"` and
  `data-water-at-bottom="true"` on the host while the scroller sits at that
  edge (removed otherwise), and the top and bottom sheens fade in from those
  attributes; when the content fits without scrolling both stay hidden.
- Scroll area is hoverable: pointer movement feeds the hover lens and the pool
  focus row follows focus. `setState`/`getState` throw
  `Waterflow.setState: scroll area has no state — scroll it natively` (with
  the matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `percent: 0.34`, `atTop`, `atBottom` and `focus`. `destroy()` cancels the
  pending animation frame, removes the sheens with the pool and restores the
  host's authored tabindex, role, label and edge attributes.

### Resizable split panels

```html
<div class="wf-split" data-water="split" data-water-min="80"
     data-water-handle-label="Resize tide readings and harbour log">
  <section class="wf-split__panel" id="split-readings" aria-label="Tide readings">
    <h4 class="wf-split__title">Tide readings</h4>
    <p>High 2.4 m at 14:32 · Low 0.6 m at 08:10</p>
  </section>
  <section class="wf-split__panel" id="split-log" aria-label="Harbour log">
    <h4 class="wf-split__title">Harbour log</h4>
    <p>North mole lamp relit at dawn.</p>
  </section>
</div>
```

- Two panels separated by a draggable water handle: any host (typically
  `<div class="wf-split">`) with `data-water="split"` holding two
  `.wf-split__panel` children (or `[data-water-panel]`, or its first two
  children). On mount the library inserts a generated `.wf-split__handle`
  (`data-water-ui`, `role="separator"`, `tabindex="0"`,
  `aria-orientation="vertical"`, `aria-valuemin="0"`, `aria-valuemax="100"`,
  `aria-valuenow="50"`, `aria-controls` listing both panels) before the second
  panel; missing panel ids are generated as
  `wf-split-<instance>-<control>-panel-<n>` and restored on destroy. The handle
  label comes from `data-water-handle-label`, defaulting to "Resize panels".
- The split ratio is published as `--wf-split-ratio` (a percentage, two
  decimals) on the host and drives the left panel's flex-basis. Drag the
  handle with a mouse or finger, or focus it and use ArrowLeft/ArrowRight (2%,
  Shift 10%), Home and End; double-click resets to 50%. `data-water-min="80"`
  keeps each panel at least 80 px wide (default 120 px, capped at 45% of the
  host per side), and Home/End clamp to that same range. A `ResizeObserver`
  silently re-clamps the ratio when the host changes width.
- The pool holds a constant 30% fill over a 62% ink scrim and its water focus
  point rides the seam. Split is hoverable: pointer movement feeds the hover
  lens. Moves emit `waterflow:state {state: 'resized', ratio, value, size, min,
  percent: 0.30, source}` (`ratio` and `value` are the 0–1 ratio rounded to
  three decimals, `size` the rounded integer percent, `min` the minimum px,
  `source` `drag`, `keyboard`, `reset` or `api`; the observer's silent re-clamp
  emits nothing, and `data-water-state` stays `ready` on host and pool until
  the first move).
- `setState(split, 0–100)` accepts a number or numeric string, clamps it to
  the allowed range and emits with `source: 'api'`; anything else throws
  `Waterflow.setState: split state must be a number from 0 to 100`.
  `getState(split)` returns the rounded percent of the host width given to the
  left panel (default 50). `debug()` reports `state` (`'ready'` or
  `'resized'`), `ratio`, `value`, `min` and `percent: 0.30`. `destroy()`
  disconnects the ResizeObserver, removes the handle and restores generated
  panel ids and the authored attributes.

### Back to top

```html
<button type="button" class="wf-backtotop" data-water="backtotop"
        data-water-threshold="240" aria-label="Back to top">
  <svg class="wf-backtotop__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 19V5M5 12l7-7 7 7"></path>
  </svg>
</button>
```

- A fixed circular water button that appears once the page has scrolled past a
  threshold and fills as the reader moves down the document. Back to top
  mounts only on a real `<button>` element (typically
  `<button type="button" class="wf-backtotop" data-water="backtotop"
  aria-label="Back to top">`, optionally holding an `svg.wf-backtotop__icon`);
  the library wraps it in a 56 px round pool fixed to the bottom-right corner
  at `calc(var(--wf-z-pool) + 1)`, offset by `--wf-backtotop-right` and
  `--wf-backtotop-bottom` (20 px each by default). The host is hoverable:
  pointer movement feeds the hover lens.
- `data-water-threshold` sets the scroll distance in pixels before the button
  appears (default 240; `0` shows it immediately; anything non-numeric or
  negative also falls back to 240). `data-water-target="#selector"` makes the
  button follow an inner scroll container instead of the window and scroll
  that element to the top on click. Below the threshold the pool is hidden
  (`data-water-state="hidden"`, fill 0, `opacity: 0`, `visibility: hidden`,
  `pointer-events: none`); at or above it the state is `shown` on host and
  pool and the fill is `0.12 + 0.88 × scroll progress`, so the pool is full
  at the very bottom.
- Scroll and resize listeners are passive and rAF-throttled. `waterflow:state
  {state: 'shown' | 'hidden', visible, progress, percent, source}` bubbles
  from the button when the state flips or progress moves by more than 0.004
  (the initial mount is silent; `source` is `scroll`). Clicking scrolls to the
  top with `behavior: 'smooth'`, or `'auto'` under
  `prefers-reduced-motion: reduce`.
- `setState`/`getState` throw `Waterflow.setState: back to top has no state
  — it follows scroll` (with the matching `Waterflow.getState` error).
  `debug()` reports `state` (`'shown'`/`'hidden'`), `visible`, `progress` and
  `percent`. `destroy()` cancels the pending animation frame, removes the
  listeners and restores the authored button.

### Sticky header

```html
<header class="wf-sticky-header" data-water="sticky" data-water-threshold="24">
  <div class="wf-sticky-header__row">
    <p class="wf-sticky-header__title">Harbour forecast</p>
    <span class="wf-sticky-header__meta">Expanded · 22%</span>
  </div>
</header>
```

- A real `<header>` (a `<nav>` or `<div>` also works) with `data-water="sticky"`
  and any children you like (the sample uses `.wf-sticky-header__row`,
  `.wf-sticky-header__title` and `.wf-sticky-header__meta`). The library wraps
  it in a full-width 24 px pool at `position: sticky; top: 0` (z-index 6), so
  it clings to the top of the viewport while its containing block scrolls
  past. The host is hoverable: pointer movement feeds the hover lens.
- `data-water-threshold` sets the scroll distance in pixels (default 24; `0`
  condenses immediately; anything non-numeric or negative falls back to 24).
  Scroll and resize listeners are passive and batched through
  `requestAnimationFrame`. Below the threshold the header is `expanded` at 22%
  fill; at or past it, `condensed` at 86% fill.
- `data-water-state` is `expanded` or `condensed` on the control and pool, and
  the condensed header carries the empty `data-water-condensed` attribute.
  Fill is `0.22` expanded and `0.86` condensed over a 66% ink scrim; the
  condensed meta line switches to the theme highlight colour. The pool, fill,
  scrim and text follow `data-water-theme` without re-mounting.
- `waterflow:state {state: 'expanded' | 'condensed', condensed, top, threshold,
  percent, source}` bubbles from the header when the state flips (the initial
  mount is silent; `source` is `scroll`, `resize` or `api`).
  `setState(header, true | false | 'condensed' | 'expanded')` (`true` condenses,
  `false` expands) drives either state and throws `Waterflow.setState: sticky
  header state must be true, false, "expanded" or "condensed"` on anything
  else; `getState(header)` returns `'expanded'` or `'condensed'`.
- The host stays a real `<header>` (or the landmark you authored) with its own
  heading and content; the pool wrapper only adds `aria-hidden` decoration,
  sticky positioning never traps focus or changes tab order, and state is
  carried in `data-water-state` and `data-water-condensed`, never colour alone.
  `debug()` reports `state`, `condensed`, `threshold`, `top`, `percent` and
  `focus`; `destroy()` cancels the pending frame, removes the window listeners
  and restores the authored attributes on the header.

### Wave divider

```html
<div class="wf-wave" data-water="wave" role="img" aria-label="Three-layer swell">
  <span class="wf-wave__caption">Three-layer swell</span>
</div>
```

- A display-only divider band: any non-`<input>` host (typically
  `<div class="wf-wave" role="img" aria-label="…">`) with
  `data-water="wave"` and optional children such as
  `<span class="wf-wave__caption">`. The host becomes a full-width 24 px pool
  with a 112 px minimum height; authored children stay above the waves at
  `z-index: 1`, and the caption is the real author text.
- On mount the library appends one decorative `span.wf-wave__stack`
  (`aria-hidden="true"`, `data-water-ui`) inside the host holding three spans —
  `.wf-wave__layer--back`, `--mid` and `--front` (each `aria-hidden="true"`) —
  each a rounded swell tinted from the active theme's highlight, mid and base
  tokens. They sway out of phase (`wf-wave-sway`, 6.5 s / 5.2 s / 4.4 s) and
  hold still under `prefers-reduced-motion: reduce`.
- The library sets `data-water-state="ready"` on the control and pool and fills
  the pool to a constant `0.52`; no ink scrim is painted on this pool (it has
  no per-kind scrim rule), and the fill recolours with the active theme.
- Display-only: wave divider is on the no-hover list — no hover lens, no focus
  target and no tab stop — and `setState`/`getState` throw
  `Waterflow.setState: wave divider has no state — it is display-only` (with
  the matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `layers: 3` and `percent: 0.52`; `destroy()` removes the generated stack and
  the pool wrapper and restores the authored markup and attributes.

### Water-level gauge

```html
<div class="wf-gauge" data-water="gauge"
     data-water-value="62" data-water-min="0" data-water-max="100"
     data-water-low="30" data-water-high="70" aria-label="Reservoir level">
  <span class="wf-gauge__label">Reservoir</span>
  <span class="wf-gauge__zone">normal</span>
</div>
```

- A live level readout drawn as a vertical water gauge: any non-`<input>` host
  (typically `<div class="wf-gauge" data-water="gauge">`) with optional
  children such as `.wf-gauge__label` and `.wf-gauge__zone`. The pool is
  capped at 260 px wide with a 24 px radius and a 190 px minimum host height.
- Range and reading come from `data-water-min` (default `0`), `data-water-max`
  (default `100`; a max not above min becomes `min + 100`),
  `data-water-low` (default 25% of the span), `data-water-high` (default 75%)
  and `data-water-value` (default the midpoint). Values are clamped to
  `min..max`; low and high are clamped so `low ≤ high`. `setState(gauge,
  number)` drives a new reading; the fill spans the pool from 0 to 1 as the
  value runs from min to max (62 on 0–100 fills 62%).
- On mount the library sets `role="meter"` on the host, defaults `aria-label`
  to "Water level" only when neither `aria-label` nor `aria-labelledby` exists,
  mirrors the range into `aria-valuemin`/`aria-valuemax`, and writes
  `aria-valuenow` plus a spoken `aria-valuetext` ("62 of 100 · normal"). It
  appends a decorative `.wf-gauge__track` (five `.wf-gauge__tick` marks) and a
  percent `.wf-gauge__readout` to the pool (`aria-hidden="true"`,
  `data-water-ui`).
- `data-water-state` and `data-water-level` are `low` (below the low mark),
  `normal` or `high` (above the high mark) on the control and pool; the fill
  and pool tint by zone and the readout changes colour at the extremes. No ink
  scrim is painted on this pool (it has no per-kind scrim rule): the label,
  zone pill and readout use light ink with a text shadow, and the zone pill
  and track paint their own ink tints.
- `waterflow:state {state: zone, zone, value, min, max, low, high, percent,
  source}` bubbles from the host when the value or zone changes via
  `setState`. `setState(gauge, number)` clamps the number and throws
  `Waterflow.setState: water-level gauge state must be a number` for anything
  non-finite; `getState(gauge)` returns the current numeric value (`0` before
  mount).
- Display-only for pointer and keyboard: no hover lens, no focus ring, no tab
  stop. The generated track, ticks and readout are `aria-hidden="true"` so
  screen readers hear one clean value. `debug()` reports `state`, `zone`,
  `value`, `min`, `max`, `low`, `high` and `percent`; `destroy()` removes the
  track and readout with the pool and restores every authored attribute,
  including `role` and `aria-*`.

### Bubble loader

```html
<div class="wf-bubbles" data-water="bubbles" data-water-count="7"
     role="status" aria-label="Loading tide report">
  <span>Loading tide report…</span>
</div>
```

- A display-only loading pool on any host (typically
  `<div class="wf-bubbles" role="status" aria-label="…">`) with
  `data-water="bubbles"` and your visible loading text; the host is a
  full-width 24 px pool with a 132 px minimum height. No ink scrim is painted
  on this pool (it has no per-kind scrim rule).
- `data-water-count` sets how many bubbles are generated: default `7`, clamped
  to `3`–`14`; a non-numeric value falls back to 7. Read once on mount. On
  mount the library appends one decorative `span.wf-bubbles__sheet`
  (`aria-hidden="true"`, `data-water-ui`) to the pool holding the generated
  `.wf-bubble` spans (each `aria-hidden="true"`), each with its own lane, size
  (6–17 px), stagger (up to 1.2 s) and drift via `--wf-bubble-x`,
  `--wf-bubble-size`, `--wf-bubble-delay` and `--wf-bubble-drift`, rising with
  `wf-bubble-rise` (2.6 s, infinite). Under `prefers-reduced-motion: reduce`
  the animation is removed and the bubbles rest in the pool.
- If the host has no `role`, the library sets `role="status"`; if it has no
  accessible name it writes `aria-label="Loading"`. Both, plus
  `data-water-state="loading"`, are restored on destroy.
- Display-only: bubble loader is on the no-hover list — no hover lens, no focus
  target and no tab stop — and `setState`/`getState` throw
  `Waterflow.setState: bubble loader has no state — it is display-only` (with
  the matching `Waterflow.getState` error). `debug()` reports
  `state: 'loading'`, `bubbles` (count), `count` and `percent: 0.58`;
  `destroy()` removes the generated sheet with the pool and restores every
  authored attribute it changed (`role`, `aria-label`, `data-water-state`).

### Drip tooltip

```html
<button type="button" data-water="driptooltip" aria-describedby="drip-tip">Drip rate</button>
<span id="drip-tip" role="tooltip">One drop every four seconds.</span>
```

- A tooltip trigger — a real `<button>` or `<a>` with
  `data-water="driptooltip"` — with a short description, dressed wetter than
  the plain Tooltip. The source element is found through `aria-describedby`
  (preferring `role="tooltip"`); if none exists a `title` attribute supplies
  the text and is removed while mounted. The source is hidden while mounted
  and restored on destroy; while the bubble is shown, `aria-describedby` points
  at the bubble's id instead.
- The bubble is a body-level
  `.wf-pool--selectmenu.wf-menu.wf-tooltip.wf-tooltip--drip` (`role="tooltip"`,
  fill `0.66`, `pointer-events: none`, 20 px radius, the shared 66% select-menu
  ink scrim) with a generated `.wf-tooltip__drop` droplet perched on its top
  edge (`aria-hidden="true"`); the trigger pool carries a constant `0.44` fill
  over a 66% ink scrim. `data-water-state` is `hidden`/`shown` on the trigger
  and pool. Placement, viewport clamping and flip-below behaviour are shared
  with the tooltip engine.
- Shown on mouse `pointerenter`, keyboard `focus` and `click` (tap); hidden on
  mouse `pointerleave` when the trigger is not focused, `blur`, `Escape`, an
  outside pointer press, scrolling or resizing. Focus never moves into the
  bubble and the bubble never contains interactive content.
- `waterflow:state {state: 'shown' | 'hidden', open, source}` bubbles from the
  trigger. `setState(trigger, true | false | 'shown' | 'hidden')` shows or
  hides and throws `Waterflow.setState: drip tooltip state must be true, false,
  "shown" or "hidden"` on anything else; `getState(trigger)` returns `'shown'`
  or `'hidden'`. `debug()` reports `state`, `open`, `source`, `bubbleId` and
  `percent`; `destroy()` removes the bubble and restores the source, the
  original `aria-describedby` and `title`.

### Fountain menu

```html
<button type="button" data-water="fountainmenu" aria-controls="tide-fountain"
        id="tide-fountain-trigger">
  Tide actions
</button>
<ul id="tide-fountain" role="menu" aria-labelledby="tide-fountain-trigger">
  <li role="none"><a role="menuitem" href="/docs/table/">Tide table</a></li>
  <li role="none"><button type="button" role="menuitem" id="export-log">Export log</button></li>
</ul>
```

- A real trigger `<button data-water="fountainmenu">` paired with a source list
  (`role="menu"`, `<ul>` or `<menu>`) of `<a>`, `<button>` or
  `[role="menuitem"]` items. The source is found through `aria-controls`, else
  the next sibling list; a missing id is generated. While mounted the source
  list is hidden and its items open in a body-level water panel
  (`.wf-pool--selectmenu.wf-menu.wf-fountainmenu`, `role="menu"` named by the
  trigger, 24 px radius) carrying three generated `.wf-fountainmenu__jet`
  spouts along its top rim (`aria-hidden="true"`, `data-water-ui`).
- The behaviour is the Menu engine: rows are real links or buttons with
  `role="menuitem"` and `tabindex="-1"`, disabled rows carry
  `disabled`/`aria-disabled="true"` and are skipped, activating a button row
  clicks the original source button while a link row follows its real `href`,
  and the panel reuses the select-menu rows (`.wf-selectmenu__option`,
  `data-active`, lens from `--wf-menu-focus`, row fill
  `0.26 + 0.68 × row / (rows − 1)`).
- Trigger fill `--wf-fill` is `0.30` closed and `0.92` open;
  `data-water-state` is `closed`/`open` on the trigger and pool, mirrored by
  `aria-expanded`. The trigger carries `aria-haspopup="menu"`,
  `aria-expanded`, `aria-controls` and, while a row is active,
  `aria-activedescendant`. The trigger pool carries a 68% ink scrim; the
  panel reuses the shared 66% select-menu scrim.
- Keyboard: click, `Enter` or `Space` opens on the first enabled item;
  `ArrowDown`/`ArrowUp` open on the first/last. While open arrows move
  (wrapping, skipping disabled), `Home`/`End` jump, `Enter`/`Space` activate,
  `Escape` closes and returns focus to the trigger, `Tab` closes and lets focus
  move on, and printable keys run a 600 ms type-ahead. Focus stays on the
  trigger with `aria-activedescendant` naming the active row; an outside
  pointer down, a window scroll or resize, or a blur leaving the trigger closes
  it.
- Emits `waterflow:state {state:'open'|'closed', open, source}`.
  `setState(trigger, true | false | 'open' | 'closed')` opens or closes
  (opening with no start target leaves no active row until an arrow key or
  pointer moves) and throws `Waterflow.setState: fountain menu state must be
  true, false, "open" or "closed"` on anything else; `getState(trigger)`
  returns a boolean. `debug()` reports `state`, `open`, `items`,
  `activeIndex` and `percent`; `destroy()` removes the panel and restores the
  trigger attributes and source-list visibility.

### Stream list

```html
<ul class="wf-list" data-water="streamlist" role="list" aria-label="Harbour buoys">
  <li class="wf-list__item">
    <a class="wf-list__row" href="/stations/north" data-water-value="north" aria-current="true">
      <span class="wf-list__title">North mole light</span>
      <span class="wf-list__trail">Fl(2) 8s · 14 m</span>
    </a>
  </li>
  <li class="wf-list__item">
    <button type="button" class="wf-list__row" data-water-value="east" aria-pressed="false">
      <span class="wf-list__title">East channel buoy</span>
      <span class="wf-list__trail">Q(9) 15s · 6 m</span>
    </button>
  </li>
</ul>
```

- A semantic list of interactive rows inside one water pool: any host with
  `data-water="streamlist"` — typically `<ul class="wf-list" role="list">` of
  `<li class="wf-list__item">` items — each row a real `<a href>` or
  `<button>` (or an element with `role="link"`/`"button"`), marked
  `.wf-list__row` or `[data-water-row]`, with `.wf-list__title` for the label
  (else the whole row text), trailing meta in `.wf-list__trail` and an
  optional `data-water-value` for the API value.
- On mount the library wraps the host in a 24 px pool at a constant `0.42`
  fill (instead of the plain list's 0.44) over a 62% ink scrim and appends two
  decorative spans to the pool: the row lens `.wf-list__lens` and the 4 px
  vertical ribbon `.wf-streamlist__ribbon` along the left edge (both
  `aria-hidden="true"`, `data-water-ui`); the list gains 18 px of left padding
  so text clears the ribbon.
- Initial selection comes from authored `aria-current` (`true`/`page`/
  `location`), `aria-pressed="true"` or `data-water-selected`. Clicking selects
  with `aria-current="true"` on links and `aria-pressed="true"` on buttons,
  sets `data-water-selected` on the selected row, and mirrors
  `data-water-state="selected"` (or `ready` with no selection) on the control
  and pool. Links navigate normally. Arrow Down/Up move focus to the next and
  previous row, Home/End to the first and last; focus rings use a 3 px
  `--wf-focus` outline with an ink halo.
- Stream list is hoverable: a pointer over a row or focus inside moves the lens
  (and the pool focus row) and a selection pulse stamps a ripple there.
  `waterflow:state {state: 'selected' | 'cleared', index, value, href, label,
  selected, previous, percent, source}` bubbles from the control with
  `percent: 0.42` (`value` comes from `data-water-value`, falling back to the
  row label).
- `setState(list, state)` takes a row index, `data-water-value`, label, href,
  row element (or its `li`), or `null` / `'none'` to clear; unknown input
  throws `Waterflow.setState: list state must be a row index, value, label,
  href, element or null` and a bad index throws `Waterflow.setState: list
  index must be an integer from 0 to N-1`. `getState(list)` returns the
  selected row's zero-based index, or `-1` when nothing is selected.
  `debug()` reports `state`, `selectedIndex`, `selectedLabel`, `href`, `rows`,
  `activeRow`, `percent: 0.42`, `focus` and `focusY`; `destroy()` removes the
  lens and ribbon and restores every authored row attribute (`aria-current`,
  `aria-pressed`, `tabindex`).

### Puddle dialog

```html
<button type="button" data-water="puddledialog" aria-controls="tide-puddle-dialog">Open tide notes</button>
<dialog id="tide-puddle-dialog" aria-labelledby="tide-puddle-title">
  <h2 id="tide-puddle-title">Tide notes</h2>
  <p>The spring tide clears the lower reef at dawn.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>
```

- A real trigger `<button data-water="puddledialog">` paired with a native
  `<dialog>` found through `aria-controls`, else the next sibling `<dialog>`;
  a missing id is generated. The trigger gets `aria-haspopup="dialog"`,
  `aria-expanded` and `aria-controls`; the dialog gets
  `data-water-dialog="puddle"` and the active theme tokens copied inline.
- Opening uses native `showModal()` (top layer, inert background, focus
  containment, native `Escape`) with a puddle-dressed panel: the open dialog
  carries a lobed `border-radius` (`38px 30px 40px 32px / 34px 40px 32px 40px`)
  and its `::backdrop` is a layered radial water pool built from the theme's
  hi, mid and ink tokens. Closing uses native `.close()`. The trigger toggles.
  Any `[data-dialog-close]` element inside closes it; clicking the backdrop
  (the dialog element itself outside its content) closes it; `Escape` closes
  with source `escape`; a native `.close()` syncs with source `native`.
  Closing returns focus to the trigger.
- Trigger fill is `0.38` closed and `0.92` open over a 66% ink scrim;
  `data-water-state` is `closed`/`open` on the trigger and pool.
- Emits `waterflow:state {state:'open'|'closed', open, source}` with source
  `trigger`, `api`, `escape`, `backdrop`, `close-button` or `native`.
  `setState(trigger, true | false | 'open' | 'closed')` opens with
  `showModal()` or closes the dialog, throws `Waterflow: dialog element not
  found` when opening with no dialog, and throws `Waterflow.setState: puddle
  dialog state must be true, false, "open" or "closed"` on anything else;
  `getState(trigger)` returns a boolean. `debug()` reports `state`, `open`,
  `dialogId` and `percent`; `destroy()` closes an open dialog, restores the
  authored dialog marker, id, style and trigger attributes.

### Frozen (disabled) state

```html
<button type="button" class="wf-frozen" data-water="frozen">Frozen valve</button>
```

- A real `<button data-water="frozen">` locked in an ice pool. The library
  wraps it like Button (label inside `.wf-button__label`, rounded 999 px pool,
  64% ink scrim) and immediately freezes it: `aria-disabled="true"`,
  `data-water-frozen="true"` on host and pool, `data-water-state="frozen"`,
  fill `0.18`. Thawed, the fill is `0.62`, the state is `active`, and
  `aria-disabled` / `data-water-frozen` are restored to their authored values
  (or removed).
- While frozen, a capture-phase guard on the host intercepts `click`,
  `dblclick`, `pointerdown`, `pointerup`, `mousedown`, `mouseup`, `touchstart`,
  `touchend`, `keydown`, `keypress`, `keyup`, `beforeinput`, `input`, `change`,
  `submit`, `dragstart` and `contextmenu`, calling `preventDefault()` on
  cancelable events and stopping immediate propagation before the button's own
  handlers can run. `Tab`, `Shift` and `Escape` always pass through, so the
  button stays focusable and keyboard users can move past it; pointer hover
  water is suppressed while frozen. `aria-disabled="true"` is used instead of
  the `disabled` attribute.
- `waterflow:state {state: 'frozen' | 'active', frozen, percent, source}`
  bubbles from the control when the frozen flag flips after mount (mount is
  silent). `setState(button, true | false | 'frozen' | 'thawed' | 'active')`
  freezes or thaws; any other value throws `Waterflow.setState: frozen state
  must be true, false, "frozen" or "thawed"`. `getState(button)` returns a
  boolean.
- The same locking works on any mounted control:
  `Waterflow.setFrozen(target, true | false)` freezes or thaws any control in
  the instance (throwing `Waterflow.setFrozen: frozen must be true or false`
  for a non-boolean or `Waterflow.setFrozen: control not found in this
  instance` for an unknown target), and `setState(target, { frozen: boolean })`
  does the same through `setState`. On kinds other than `frozen`, the guard,
  `data-water-frozen` and `aria-disabled` apply but the fill and
  `data-water-state` do not change.
- Frozen is on the no-hover list (and hover water stays suppressed while
  frozen): no hover lens; the frozen host shows `cursor: not-allowed` and the
  ice surface comes from the theme. `debug()` reports `state`, `frozen`,
  `percent` and `focus` (every control entry also carries a top-level `frozen`
  boolean); `destroy()` removes the capture-phase listeners and restores the
  authored `aria-disabled` and `data-water-frozen` values and the label markup.

### Rain layer

```html
<div class="wf-rain" data-water="rain" data-water-drops="18"
     role="img" aria-label="Rain falling over the harbour">
  <span class="wf-rain__caption">Rain over the harbour</span>
</div>
```

- A display-only decorative rain sheet: any host (typically
  `<div class="wf-rain" role="img" aria-label="…">`) with `data-water="rain"`
  and optional children such as `<span class="wf-rain__caption">`. The host
  becomes a full-width 24 px pool with a 156 px minimum height; no ink scrim
  is painted on this pool (it has no per-kind scrim rule).
- `data-water-drops` sets how many drops are generated: default `18`, clamped
  `4`–`40`; a non-numeric value falls back to 18. Read once on mount. On mount
  the library appends a decorative `span.wf-rain__sheet` (`aria-hidden="true"`,
  `data-water-ui`) to the pool holding the generated `.wf-rain__drop` spans
  (each `aria-hidden="true"`), each with its own lane (`--wf-rain-x`), start
  offset (`--wf-rain-delay`), duration (`--wf-rain-dur`, 0.9–2.3 s) and streak
  length (`--wf-rain-len`, 10–23 px), falling with `wf-rain-fall`.
- `data-water-state` on the control and pool is `falling` or `paused`. An
  `IntersectionObserver` on the pool pauses the rain whenever it leaves the
  viewport (`data-water-paused="true"` on host and pool, drops
  `animation-play-state: paused`) and resumes it as `falling` when it scrolls
  back in. Under `prefers-reduced-motion: reduce` the fall animation is
  removed, leaving still streaks. If you author a visible caption, do not put
  `aria-hidden="true"` on the host — an `aria-hidden` pool hides the caption's
  ink.
- `waterflow:state {state: 'falling' | 'paused', paused, drops, percent,
  source: 'visibility'}` bubbles from the host when the visibility-driven
  state flips. Rain is on the no-hover list and display-only: `setState` and
  `getState` throw `Waterflow.setState: rain layer has no state — it is
  display-only` (with the matching `Waterflow.getState` error). `debug()`
  reports `state`, `paused`, `drops` and `percent: 0.5`; `destroy()`
  disconnects the observer (decrementing the instance observer count), removes
  the sheet with the pool and restores authored attributes.

### Tide chart

```html
<figure class="wf-tide-chart" data-water="tidechart" aria-labelledby="tide-heading">
  <span class="wf-tide-chart__title" id="tide-heading">Tide heights · 24 hours</span>
  <svg viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <polyline points="0,62 24,48 48,54 72,30 96,42 120,20 144,38 168,56 192,34 216,58 240,44"></polyline>
  </svg>
  <figcaption><span>Low 0.4 m · 10:00</span><span>High 1.9 m · 04:00</span></figcaption>
</figure>
```

- A display-only tide curve inside a water figure: any host (typically
  `<figure class="wf-tide-chart" data-water="tidechart">`) holding a title
  (`.wf-tide-chart__title` or heading), an `<svg>` with a `polyline` or `path`
  (`aria-hidden="true" focusable="false"` when the caption already states the
  numbers, or `role="img"` + `aria-label` instead) and a `<figcaption>` with
  the high/low readings. The host becomes a full-width 24 px pool at a
  constant `0.44` fill over a 64% ink scrim.
- On mount the library finds the first `svg` and its first `polyline, path`,
  parses coordinate pairs from `points` (or `M`/`L` commands in `d`) and counts
  local highs (a point whose y is smaller than both neighbours) and local lows
  (larger than both), never counting the two endpoints. Fewer than two points
  fall back to a flat two-point line (`[0, 0]`, `[1, 0]`).
- The library sets `data-water-state="ready"` on the control and pool; the
  caption repeats the readings in words so line shape and colour are never the
  sole carrier of meaning. Styling hooks: `.wf-tide-chart svg`,
  `.wf-tide-chart polyline` (2.6 px theme highlight stroke),
  `.wf-tide-chart circle` and `.wf-tide-chart figcaption`.
- Display-only: tide chart is on the no-hover list — no hover lens, no focus
  target, no tab stop and no motion — and `setState`/`getState` throw
  `Waterflow.setState: tide chart has no state — it is display-only` (with the
  matching `Waterflow.getState` error). `debug()` reports `state: 'ready'`,
  `points`, `highs`, `lows` and `percent: 0.44`; `destroy()` removes the pool
  wrapper and restores the authored figure and attributes.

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

The documentation is a static site published at <https://waterflow-ui.pages.dev/>.
It is generated from `docs/` by `node scripts/build-docs.mjs` (zero
dependencies, Node ≥ 18) into `site/`, and `node scripts/build-docs.mjs --check`
fails if `site/` is out of date. Every generated page is a complete HTML document
(`lang="en"`, its own title, meta description and trailing-slash canonical on
`https://waterflow-ui.pages.dev/`), loads `dist/waterflow.min.css`,
`styles.css` and the single module script `demo/demo.js`, and carries the
`brand/favicon.svg` icon. `node scripts/build-docs.mjs --fixture` renders the
kept demo template to `tests/fixtures/demo.html` for the test suites; there is
**no standalone live demo page in `site/`**.

- **Self-hosted typefaces.** Instrument Serif (display headings, 400 normal +
  italic) and Instrument Sans (UI, labels, body; variable 400–700 + italic) live
  under `fonts/` with their SIL OFL licence files (`OFL-InstrumentSerif.txt`,
  `OFL-InstrumentSans.txt`). `styles.css` declares `@font-face` rules against
  `/fonts/…ttf`; `build-docs` copies `fonts/` into `site/fonts/` and
  `_headers` caches `/fonts/*`. Code keeps the system mono stack. The launch
  overlay reads `--font-display`, `--font-serif`, `--font-sans` and
  `--font-mono`.
- **Landing page `/` — library first.** The launch screen drains into the page
  itself (no redirect): a dark water hero holds five live pools — button
  (`#gallery-button`, readout `READY · PRESS TO FILL` → `FILLING · …%` →
  `SPILLED · …%`), slider (`#current-range`), switch (`#mode-switch`), field
  (`#log-field`) and date picker (`#tide-date`) — with **Documentation** as
  the primary action (plus a secondary `#components` jump), one sentence of
  launch copy on the button and no fallback notes (they live in the docs). Below
  the hero, the grouped linked index (`#index`) lists all 74 pages across the
  five component families; the footer is compact (five component links +
  `All 74 pages → /docs/#components`, GitHub repository and Author once, no
  email). `Escape` skips the launch to the same landing. There is no colophon
  poster, demo page or email link anywhere on the site.
- **Launch on every visit (landing + fixture only).** `/` calls
  `Waterflow.launch()` with `title: 'Water'`, `accent: 'flow'`,
  `theme: 'water'`, `duration: 3300`, `once: false`, `focusTarget:
  '#page'`, `text: 'Press the button to fill the pool and open the page.'`
  and `note: ''`. Pressing the launch button fills its pool (520 ms) and
  drains the screen (3300 ms) in ragged per-column fingers; when the drain ends
  the overlay removes itself, focus lands on `#page` — which now shows the
  five-pool gallery — and `waterflow:launched` fires with
  `{ reason: 'done', theme: 'water', duration: 3300, mode }`. `Escape` (or
  `controller.skip()`) dismisses at once with reason `'skipped'`. Without
  JavaScript, with `prefers-reduced-motion: reduce` (skipped, reason
  `'reduced-motion'`) or with the module script blocked, the landing is simply
  visible. Other pages never auto-launch; `/docs/launch/` keeps **Replay
  launch**.
- **Docs chrome follows all eight themes.** The docs `body.doc-body` derives
  `--doc-bg`, `--doc-surface`, `--doc-surface-2`, `--doc-topbar-bg`,
  `--doc-border`, `--doc-border-strong` and `--doc-focus` from the active
  `--wf-w-*` tokens with `color-mix()`, so topbar, sidebar, drawer, article
  glow, kickers, links, inline code and footer recolour with the theme dock
  (bottom bar below 1000 px with readable 10–11 px labels and content bottom
  padding so it never covers copy; right rail from 1000 px in a reserved gutter).
- **Grouped sidebar — 7 groups, 81 links.** From 1280 px the sticky left sidebar
  `#doc-sidebar` lists **Get started** (4 guides), **Forms** (23), **Overlays**
  (11), **Navigation** (11), **Feedback** (11), **Display** (18) and
  **Resources** (3: Plain example, GitHub repository, Author). Every page is in
  exactly one group, current page marked `aria-current="page"`, and the
  previous/next pager still follows `COMPONENT_PAGES` order (01–74). Below
  1280 px the topbar toggle `#docs-nav-toggle` opens the `#docs-nav` drawer
  with the same grouped links, a **Search pages and controls…** button
  (`#docs-nav-search`) and the drawer stacked above the theme dock.
- **Sidebar scroll and focus retention.** Sidebar, drawer and palette link
  clicks store the scroller position and a one-shot marker in `sessionStorage`
  (`wf:docs:sidebar-scroll`, `wf:docs:drawer-scroll`, `wf:docs:nav-source`).
  On the next docs page the sidebar restores that scroll position, keeps the
  current link centred and moves focus to it without scrolling the page; the
  phone drawer does the same when it opens. The previous/next pager
  intentionally clears the marker, so following the pager resets the sidebar to
  the top — the pager links themselves are unchanged.
- **Library Breadcrumb.** Every docs page (guides, control pages, the launch
  page) opens with `.doc-breadcrumb[data-water-root]` holding the library's own
  `nav.wf-breadcrumb[data-water="breadcrumb"][aria-label="Breadcrumb"]`,
  mounted via the library with the same links as before (Docs → page, or just
  Introduction on `/docs/`); the current item is `aria-current="page"` and
  its links navigate normally.
- **Live Command palette search.** The topbar trigger
  `#docs-search-trigger` is a real library Command palette
  (`data-water="commandpalette"`, `aria-controls="docs-palette"`);
  `#docs-palette` is a `dialog.wf-palette` listing all 78 docs pages as
  options (`01 · Button` style labels, `data-water-keywords` from group,
  number, href and summary). Typing filters, arrows move, Enter/click follows
  the link, Esc closes. The phone drawer's search button opens the same palette.
  One Ctrl/Cmd+K handler per docs page opens the docs palette — a sample
  Command palette on a component page never steals the shortcut.
- **Self-contained live samples; sample first.** Component pages open with the
  **Live sample** above **What it does** — section order: Live sample → What it
  does → Use it for / Not for → Usage → Examples → API reference → Accessibility
  — with the markup code block directly under the sample. Installation is not
  repeated on each page: the lede links once to **Installation & setup** on
  `/docs/#install`. Every docs sample is self-contained: a capture-phase click
  handler cancels the default action for anchors inside `#page` or inside a
  body-level library portal, so nav-like samples (breadcrumb, command palette,
  menu links, pagination, bottom tabs, table of contents, empty-state action,
  timeline link…) never change `location`, the hash or the sidebar's current
  page — they update the sample's own readout instead. Links in the docs chrome
  (library breadcrumb, palette, sidebar/drawer, pager, footer) still navigate.
  When a sample opens a portal, `.doc-sample` receives
  `data-portal-open="true"` and reserves bottom margin
  (`clamp(300px, 56vh, 460px)`) so the date picker calendar and other popups
  never cover the following content.
- **Component pages and dark plates.** `.kit-card.doc-sample#page` is the
  sample capture root; the page also mounts its breadcrumb and search instances
  (`window.waterflowDocs = { page, breadcrumb, search }`, `window.waterflow`
  is the main instance on control pages). Each control page mounts one pool over
  its sample canvas (the accordion page mounts three header pools); kinds 47–73
  carry dark-plate rules so labels, readouts and hints read as cream text with
  accent readouts on the dark live card. The topbar status pill reads
  `LIVE WATER`, or `STILL WATER · CSS` without WebGL2.
- **Compact footer everywhere.** Landing, docs pages, the custom 404 and the
  plain example list at most five component links plus `All 74 pages →
  /docs/#components`, the GitHub repository and the author once each — never
  all 73 controls and never an email address.
- **Guides.** `/docs/`, `/docs/themes/`, `/docs/api/`,
  `/docs/browser-support/` carry the same topbar, breadcrumb, sidebar, drawer,
  palette, footer and dock; prose, code blocks with Copy buttons, tables in
  focusable scroll regions and link cards. The Introduction holds the single
  Installation & setup block (`#install`) and the grouped **Component index**
  (`#components`). Guide pages mount only the breadcrumb and palette instances.
- **Plain example.** `/examples/plain.html` keeps the cream article look and
  every one of the 73 controls; its intro names the complete control set, its
  footer follows the compact footer rule with a way back to `/docs/` and
  `/docs/#components`, and the bottom tab bar is demonstrated in its own panel
  (`position: relative`) so it never floats over the article copy. From 900 px
  the article widens to an 840 px centred column.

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
- `Waterflow.version` → `"0.2.0"`

Instance members:

| Member | Description |
| --- | --- |
| `id`, `root`, `elements` | Numeric instance id, capture root, managed control elements in document order. |
| `refresh()` → `Promise<boolean>` | Rescan for new unclaimed controls, re-capture the page and redraw. Returns true when WebGL2 is running. |
| `setState(target, state)` | Drive a control yourself; state is sticky until you change it (button) or until its normal timer (toast). `target` is an element or a selector resolved inside the instance. See the table below. |
| `getState(target)` | Read the state in the same units. |
| `setFrozen(target, frozen)` | Freeze or thaw any control in the instance (`frozen` must be a boolean; returns the instance). While frozen, a capture-phase guard on the control swallows activation and input events (`click`, `dblclick`, `pointerdown`/`pointerup`, `mousedown`/`mouseup`, `touchstart`/`touchend`, `keydown`/`keypress`/`keyup`, `beforeinput`, `input`, `change`, `submit`, `dragstart`, `contextmenu`) with `preventDefault()` + `stopImmediatePropagation()`, while `Tab`, `Shift` and `Escape` always pass through; the control stays focusable (it gets `aria-disabled="true"` instead of `disabled`), carries `data-water-frozen="true"` on host and pool, and its pointer hover water is suppressed. On the `frozen` kind the fill and state also switch between `frozen` (0.18) and `active` (0.62) and `waterflow:state` fires. Throws `Waterflow.setFrozen: frozen must be true or false` for a non-boolean or `Waterflow.setFrozen: control not found in this instance` for an unknown target. Any kind also accepts `setState(target, { frozen: boolean })`. |
| `showToast(target, message, options?)` | Show a toast with a message. Rejects non-toast targets. `options` is `{ drops?, speed?, duration? }` — each overrides `data-water-drops` / `data-water-speed` / `data-water-duration` and the instance `toastDrops` / `toastSpeed` / `toastMs` for this show only (clamped ranges as above; a number as the third argument means `{ duration }`). |
| `setTheme(theme)` | Change the water theme at runtime: preset name, hex colour, theme object, or `null` to reset to `water`. See [Themes](#themes). |
| `getTheme()` | Current resolved palette (cloned): name, label, eight colour tokens and the `tint` / `deepMix` / `hiMix` shader vectors. |
| `destroy()` | Remove canvas, pools, listeners, observers and timers; restore original DOM attributes, button label, tab/panel attributes, disclosure panels (`aria-expanded` + `hidden`), meter `value`, field/radio attributes, checkbox `checked`/`indeterminate`, select selection, toggle `aria-pressed`, textarea/menu/dialog/tooltip/combobox generated attributes and portalled panels (closing an open dialog/menu/tooltip/combobox/date/time/colour picker and removing inline theme tokens), badge level, table row order and `aria-sort` (unwrapping the table), toast text, the new Batch 2 generated parts (number stepper buttons and hold timers, one-time code cell attributes, search clear/meta and result `hidden` state, date/time/colour portal panels and the colour hex field, file-drop content/list/status, dual-range thumb spans and input attributes), the Batch 5 parts (progress-ring value span, data-grid scroller and row order, list rows and selection, timeline reveals and lens, accordion panels, avatar/stat levels and empty-state attributes), the Batch 6 parts (sparkline pool and attributes, code-block scroller, copy button, line spans and copy timer, carousel track, controls, status and slide attributes, image-zoom dialog and generated trigger, divider pool, scroll-area sheens and edge attributes, split handle and generated panel ids, back-to-top attributes), the Batch 7–8 parts (sticky scroll/resize listeners and pending frame, wave stack element, gauge track/ticks/readout, bubble sheet, drip-tooltip droplet and bubble, fountain-menu jets and panel, stream-list ribbon and lens, puddle-dialog marker/id/style/theme tokens, frozen guard listeners and original attributes, rain observer and sheet, tide-chart attributes) and the root inline theme variables. Aftermath: controls keep working natively. |
| `debug()` | Read-only diagnostics: mode/reason, loop `running`, active `theme`, pools (energy, fill, focus, focusY, hover, hoverTarget, hoverU, hoverV, hoverable, alpha, indeterminate, time, `theme`, `themeBase`), `portalPools` (each portal pool's `kind`, `hover`, `hoverTarget`, `hoverU`, `hoverV`, `alpha`, `animating`), controls (including the per-kind fields: textarea `lines`/`wrappedLines`/`caretX`/`caretY`, menu `open`/`items`/`activeIndex`, dialog `open`/`dialogId`, tooltip `open`/`source`/`bubbleId`, badge `level`, table `rows`/`headers`/`activeRow`/`sortColumn`/`sortDirection`, combobox `open`/`activeIndex`/`options`/`total`; number `value`/`min`/`max`/`step`/`percent`/`invalid`; code `length`/`filled`/`total`/`complete`/`percent`/`activeIndex`; search `value`/`length`/`results`/`total`/`percent`; date `value`/`open`/`active`/`percent`; time `value`/`hour`/`minute`/`second`/`open`/`activeSegment`/`hasSeconds`/`stepSeconds`; color `value`/`hex`/`hexInvalid`/`percent`/`open`/`activeIndex` (state `'selected'`/`'invalid'`); filedrop `count`/`size`/`percent`/`names`/`maxFiles`/`maxSize`/`over`/`dragging`; range `values`/`min`/`max`/`gap`/`percent`/`span`/`active`/`dragging`; Batch 5: empty `focus`, avatar `level`/`zone`, progressring `value`/`min`/`max`/`indeterminate`, datagrid `rows`/`headers`/`selectedRows`/`count`/`activeRow`/`activeCol`/`editing`/`sortColumn`/`sortDirection`/`focusY`, accordion `expanded`/`panelId`/`panels`, list `selectedIndex`/`selectedLabel`/`href`/`rows`/`activeRow`/`focusY`, timeline `revealed`/`total`/`activeRow`/`focusY`, stat `level`/`zone`; Batch 6: sparkline `points`, codeblock `copied`/`lines`/`focus`, carousel `index`/`total`/`label`/`focus`, imagezoom `open`/`focus`, divider `label`, scrollarea `atTop`/`atBottom`/`focus`, split `ratio`/`value`/`min`, backtotop `visible`/`progress`; Batch 7–8: sticky `condensed`/`threshold`/`top`/`focus`, wave `layers`, gauge `zone`/`value`/`min`/`max`/`low`/`high`, bubbles `bubbles`/`count`, driptooltip `open`/`source`/`bubbleId`, fountainmenu `open`/`items`/`activeIndex`, streamlist `selectedIndex`/`selectedLabel`/`href`/`rows`/`activeRow`/`focus`/`focusY`, puddledialog `open`/`dialogId`, frozen `frozen`/`focus`, rain `paused`/`drops`, tidechart `points`/`highs`/`lows`; every control entry carries `frozen`), renderer frame stats, snapshot size, listener/observer counts. |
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
| Empty state | *not supported* — throws `empty state has no state — use its action` | *not supported* — throws. |
| Avatar | `'online' \| 'away' \| 'offline'` — also reactive to `data-water-level`; anything else throws | level string (`'offline'` when none) |
| Progress ring | a finite number in the element's own units, or `null` for indeterminate; anything else throws | clamped number, or `null` when indeterminate |
| Data grid | an array of row indices or row elements, or `'none'` / `null` to clear; other shapes throw | `number[]` — selected row indices in current display order |
| Accordion | `true \| false \| 'open' \| 'closed'` | `boolean` (expanded) |
| List | a row index, `data-water-value`, label, href, row element (or its `li`), or `null` / `'none'` to clear; unknown input throws | selected row index, or `-1` |
| Timeline | a revealed count `0..n`, `'all'` or `'none'`; anything else throws | revealed event count |
| Stat tile | `'positive' \| 'negative' \| 'neutral'` — also reactive to `data-water-level`; anything else throws | level string (`'neutral'` when none) |
| Sparkline | *not supported* — throws `sparkline has no state — it is display-only` | *not supported* — throws. |
| Code block | *not supported* — throws `code block has no state — use its copy button` | *not supported* — throws. |
| Carousel | zero-based slide index, digit string, slide label (case-insensitive), slide id, or an element/descendant inside a slide; unknown input throws | active slide index (zero-based) |
| Image with zoom | `true \| false \| 'open' \| 'closed'` — opens or closes the native modal viewer; anything else throws | `boolean` (open) |
| Divider | *not supported* — throws `divider has no state — it is display-only` | *not supported* — throws. |
| Scroll area | *not supported* — throws `scroll area has no state — scroll it natively` | *not supported* — throws. |
| Resizable split panels | a number or numeric string 0–100 (left panel percent), clamped to the allowed range and emitting `waterflow:state`; non-numeric throws | rounded percent given to the left panel (default 50) |
| Back to top | *not supported* — throws `back to top has no state — it follows scroll` | *not supported* — throws. |
| Sticky header | `true \| false \| 'condensed' \| 'expanded'` (`true` condenses, `false` expands) — drives the state directly; anything else throws | `'expanded' \| 'condensed'` |
| Wave divider | *not supported* — throws `wave divider has no state — it is display-only` | *not supported* — throws. |
| Water-level gauge | a finite number — clamped to the authored `min..max`, recomputes zone/fill/ARIA and emits `waterflow:state`; non-numbers throw | current numeric value (`0` before mount) |
| Bubble loader | *not supported* — throws `bubble loader has no state — it is display-only` | *not supported* — throws. |
| Drip tooltip | `true \| false \| 'shown' \| 'hidden'` | `'shown' \| 'hidden'` |
| Fountain menu | `true \| false \| 'open' \| 'closed'` | `boolean` (open) |
| Stream list | a row index, `data-water-value`, label, href, row element (or its `li`), or `null` / `'none'` to clear; unknown input throws (reuses the list state errors) | selected row index, or `-1` |
| Puddle dialog | `true \| false \| 'open' \| 'closed'` — opens with `showModal()` or closes and syncs the trigger; throws if no dialog element was found | `boolean` (open) |
| Frozen (disabled) state | `true \| false \| 'frozen' \| 'thawed' \| 'active'` (also `{ frozen: boolean }` for any kind) — freezes or thaws; anything else throws | `boolean` (frozen) |
| Rain layer | *not supported* — throws `rain layer has no state — it is display-only` | *not supported* — throws. |
| Tide chart | *not supported* — throws `tide chart has no state — it is display-only` | *not supported* — throws. |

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
`Waterflow.setState: card has no state — it is display-only`,
`Waterflow.setState: empty state has no state — use its action`,
`Waterflow.setState: unknown avatar presence "nope"`,
`Waterflow.setState: progress ring state must be a number or null`,
`Waterflow.setState: datagrid selection must be an array of row indices, row elements or "none"`,
`Waterflow.setState: accordion state must be true, false, "open" or "closed"`,
`Waterflow.setState: list state must be a row index, value, label, href, element or null`,
`Waterflow.setState: list index must be an integer from 0 to N-1`,
`Waterflow.setState: timeline state must be a revealed count, "all" or "none"`,
`Waterflow.setState: unknown stat level "nope"`,
`Waterflow.setState: sparkline has no state — it is display-only`,
`Waterflow.setState: code block has no state — use its copy button`,
`Waterflow.setState: carousel state must be a slide index, digit, label, slide id or element`,
`Waterflow.setState: image zoom state must be true, false, "open" or "closed"`,
`Waterflow.setState: divider has no state — it is display-only`,
`Waterflow.setState: scroll area has no state — scroll it natively`,
`Waterflow.setState: split state must be a number from 0 to 100`,
`Waterflow.setState: back to top has no state — it follows scroll`,
`Waterflow.setState: sticky header state must be true, false, "expanded" or "condensed"`,
`Waterflow.setState: wave divider has no state — it is display-only`,
`Waterflow.setState: water-level gauge state must be a number`,
`Waterflow.setState: bubble loader has no state — it is display-only`,
`Waterflow.setState: drip tooltip state must be true, false, "shown" or "hidden"`,
`Waterflow.setState: fountain menu state must be true, false, "open" or "closed"`,
`Waterflow.setState: puddle dialog state must be true, false, "open" or "closed"`,
`Waterflow.setState: frozen state must be true, false, "frozen" or "thawed"`,
`Waterflow.setFrozen: frozen must be true or false`,
`Waterflow.setState: rain layer has no state — it is display-only`,
`Waterflow.setState: tide chart has no state — it is display-only`).

## Events

Dispatched on the control element with `bubbles: true`; listen on the control,
the root, or `document`. (`waterflow:launched` is the exception: it is
dispatched on `window`.)

| Event | Detail | Fired when |
| --- | --- | --- |
| `waterflow:mode` (on the root) | `{mode, reason, instance}` | Renderer mode changes: `webgl` ↔ `css`. |
| `waterflow:theme` (on the root or an overridden control) | `{theme, palette, scope: 'instance' \| 'control', control?, instance}` | Global or per-control theme changed (`init({theme})` setup, `setTheme()`, or a `data-water-theme` attribute change). |
| `waterflow:state` | button: `{state, progress}`; switch: `{state:'on'\|'off', checked}`; tabs: `{state:'selected', index, tabId, panelId}`; toast: `{state:'shown'\|'hidden', message}`; radios: `{state:'selected', index, value, optionId, name}`; disclosure: `{state:'open'\|'closed', expanded}`; checkbox: `{state:'off'\|'mixed'\|'on', checked, indeterminate}`; select: `{state:'selected', index, value, optionId, label}`; toggle group: `{state:'on'\|'off', index, active, value, pressed, count}`; menu/dialog: `{state:'open'\|'closed', open, source}`; tooltip: `{state:'shown'\|'hidden', open, source}`; badge: `{state, level, percent}` (level changes only); combobox: `{state:'selected', index, value, label}`; number: `{state, value, percent}`; one-time code: `{state, value, length, filled, total, percent}`; search: `{state:'searched'\|'cleared', value, results, length}`; date: `{state:'selected'\|'cleared', value, percent}`; time: `{state:'selected'\|'cleared', value, percent, hour, minute, second}`; colour: `{state, value, hex, name, percent}`; file drop: `{state, count, size, percent, over}`; dual-thumb range: `{state:'ready', values, min, max, percent, span, which}`; avatar: `{state:'online'\|'away'\|'offline', level, percent, zone, source}` (level changes only); stat: `{state:'positive'\|'negative'\|'neutral', level, percent, zone, source}` (level changes only); accordion: `{state:'open'\|'closed', expanded, triggerId, panelId, percent, source}`; list: `{state:'selected'\|'cleared', index, value, href, label, selected, previous?, percent, source}`; timeline: `{state:'revealed', index, revealedCount, total, percent, source}`; carousel: `{state:'selected', index, total, label, percent, source}`; image zoom: `{state:'open'\|'closed', open, percent, source}`; split: `{state:'resized', ratio, value, size, min, percent, source}`; back to top: `{state:'shown'\|'hidden', visible, progress, percent, source}`; sticky header: `{state:'expanded'\|'condensed', condensed, top, threshold, percent, source}`; water-level gauge: `{state: zone, zone, value, min, max, low, high, percent, source}`; drip tooltip: `{state:'shown'\|'hidden', open, source}`; fountain menu: `{state:'open'\|'closed', open, source}`; stream list: `{state:'selected'\|'cleared', index, value, href, label, selected, previous?, percent, source}`; puddle dialog: `{state:'open'\|'closed', open, source}`; frozen: `{state:'frozen'\|'active', frozen, percent, source}`; rain: `{state:'falling'\|'paused', paused, drops, percent, source}` | State transitions, including programmatic ones (empty state, breadcrumb, progress ring, spinner, sparkline, code block, divider, scroll area, wave divider, bubble loader and tide chart emit none). |
| `waterflow:input` | slider: `{value, percent}`; field: `{value, length, percent}`; textarea: `{value, length, percent, lines}`; combobox: `{value, length, percent}`; number: `{value, number, min, max, step, percent}`; one-time code: `{value, length, filled, total, percent, activeIndex}`; search: `{value, length, percent, results}`; date: `{value, length, percent}`; time: `{value, length, percent, hour, minute, second}`; colour: `{value, hex, name, percent}`; file drop: `{files: [{name, size, type}], count, size, percent, over}`; dual-thumb range: `{value, values, min, max, percent, span, which, source}` | A control's value changed. |
| `waterflow:complete` | one-time code: `{value, length}` | A one-time code became full (once per fill-to-complete transition). |
| `waterflow:progress` | progress: `{value, min, max, percent, indeterminate}`; progress ring: `{value, min, max, percent, indeterminate}`; meter: adds `{zone, low, high, optimum}` (and `indeterminate:false`) | Progress, progress ring or meter value/zone changed. |
| `waterflow:sort` | `{column, index, direction, rows}` — `direction`: `'ascending' \| 'descending'` | A Table or data grid header button sorted its rows. |
| `waterflow:selection` | data grid: `{selected: number[], count, all, some, source}` — `source`: `'checkbox' \| 'select-all' \| 'keyboard' \| 'api'` | A data grid row checkbox changed. |
| `waterflow:edit` | data grid: `{row, rowIndex, column, columnLabel, colIndex, value, value_previous, source}` | An editable data grid cell committed a changed value on Enter or blur (Escape restores the text and emits nothing). |
| `waterflow:copy` | code block: `{text, lines, percent, source}` — `percent` is `0.46`, `source` `'click'`, `text` the copied code and `lines` its line count | The code block's generated Copy button completed a copy attempt (after the clipboard write resolves or rejects, or synchronously when the clipboard is unavailable). |
| `waterflow:launched` (on `window`) | `{reason, theme, duration, mode}` — `reason`: `'done' \| 'skipped' \| 'reduced-motion' \| 'once'`; `mode`: `'webgl' \| 'css' \| 'none'` | A launch finished or was skipped (not fired by `destroy()`). |

In `dist/waterflow.d.ts`, `WaterAvatarLevel` and `WaterStatLevel` name the
avatar and stat level unions, `WaterImageZoomState`, `WaterBackToTopState`
and `WaterSplitState` name the `'open' | 'closed'`, `'shown' | 'hidden'` and
`'ready' | 'resized'` unions, `WaterStickyState`, `WaterGaugeZone`,
`WaterFrozenState` and `WaterRainState` add `'expanded' | 'condensed'`,
`'low' | 'normal' | 'high'`, `'frozen' | 'active'` and `'falling' | 'paused'`,
`WaterControlKind` lists all 73 kinds, and
`WaterflowSelectionEventDetail`, `WaterflowEditEventDetail` and
`WaterflowCopyEventDetail` type the data-grid and code-block events.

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
| `--wf-z-pool` | `9001` | z-index of pool wrappers; the fixed Back to top pool sits one above at `calc(var(--wf-z-pool) + 1)`. |
| `--wf-w-base`, `--wf-w-mid`, `--wf-w-deep`, `--wf-w-light`, `--wf-w-hi`, `--wf-w-accent`, `--wf-w-ink`, `--wf-w-focus` | preset values | Theme tokens. The stylesheet defines all eight presets on `:root` / `[data-water-theme="…"]`; the library writes inline values on the root and on overridden pools. |
| `--wf-scrim` | per kind (56–68%) | Quiet ink scrim painted over a text-bearing pool, below the control. Per-pool rules set button 66%, disclosure 66%, field 66%, tabs 57%, radios 56%, toast 58%, select 62%, toggle 58%, selectmenu 66%, textarea 66%, menu 68%, dialog 66%, tooltip 68%, badge 64%, card 62%, table 62%, combobox 66%, number 66%, code 66%, search 66%, date 66%, time 66%, color 66%, filedrop 66%, empty 64%, avatar 60%, progressring 62%, datagrid 64%, accordion 66%, list 62%, timeline 64%, stat 66%, sparkline 64%, codeblock 66%, carousel 62%, imagezoom 62%, divider 62%, scrollarea 64%, split 62%, backtotop 62%, sticky 66%, driptooltip 66%, fountainmenu 68%, streamlist 62%, puddledialog 66%, frozen 64%, tidechart 64%; override on a `.wf-pool--<kind>` to tune. |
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
- Batch 5 generated parts: the progress-ring value label `.wf-progressring__value`
  (generated in the pool only when no `.wf-progressring__value` or
  `[data-water-ring-value]` is authored; `aria-hidden`, `data-water-ui`); the
  data-grid scroller `.wf-table__scroller.wf-datagrid__scroller` (`role="region"`,
  `tabindex="0"`, labelled from the caption or `aria-label`); and the decorative
  list and timeline lenses `.wf-list__lens` and `.wf-timeline__lens`
  (`aria-hidden`, `data-water-ui`).
- Batch 6 generated parts: the code-block horizontal scroller
  `.wf-codeblock__scroller` (`role="region"`, `tabindex="0"`, labelled) and
  generated `.wf-codeblock__copy` button (`data-water-copy`), plus per-line
  `.wf-codeblock__line` spans when `data-water-numbers` is set; the carousel
  track `.wf-carousel__track`, `.wf-carousel__controls` with
  `.wf-carousel__prev`/`__next`/`__dots`/`.wf-carousel__dot` and the polite
  `.wf-carousel__status`; the image-zoom viewer `.wf-imagezoom__dialog`
  (`data-water-dialog`) holding `.wf-imagezoom__toolbar` (`__close`, `__out`,
  `__reset`, `__in`, `__scale`) and `.wf-imagezoom__stage` >
  `.wf-imagezoom__full`, plus a generated `.wf-imagezoom__trigger` when no
  button wraps the image; the scroll-area sheen spans
  `.wf-scrollarea__sheen--top`/`--bottom`; and the split handle
  `.wf-split__handle` with generated panel ids where missing.
- Batch 7–8 generated parts: the wave-divider stack `.wf-wave__stack` with
  `.wf-wave__layer--back`/`--mid`/`--front`; the gauge track
  `.wf-gauge__track` (five `.wf-gauge__tick` marks) and `.wf-gauge__readout`;
  the bubble sheet `.wf-bubbles__sheet` of `.wf-bubble` spans; the drip
  tooltip droplet `.wf-tooltip__drop`; the fountain menu's three
  `.wf-fountainmenu__jet` spouts; the stream-list ribbon
  `.wf-streamlist__ribbon` (with the shared `.wf-list__lens`); and the rain
  sheet `.wf-rain__sheet` of `.wf-rain__drop` spans. All are decorative
  (`aria-hidden="true"`) and sit inside a `data-water-ui` container.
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
  active-row lens position as a top-down fraction), `--wf-lens-x` / `-y` / `-w` /
  `-h` (list and timeline row lens box). Each `.wf-timeline__event` row also
  carries `--wf-event-fill` (`0` or `1`). The split host carries
  `--wf-split-ratio` (left panel percentage, two decimals), and the Back to
  top pool reads `--wf-backtotop-right` / `--wf-backtotop-bottom` for its
  fixed corner offsets.
  Bubble and rain lanes read `--wf-bubble-x`/`--wf-bubble-size`/`--wf-bubble-delay`/`--wf-bubble-drift`
  and `--wf-rain-x`/`--wf-rain-delay`/`--wf-rain-dur`/`--wf-rain-len`.
  On the control: `data-water-state` (plus `aria-expanded`, `aria-busy`,
  `aria-valuenow`, `aria-pressed`, `data-water-copied="true"` on code blocks,
  `data-water-at-top="true"`/`data-water-at-bottom="true"` on scroll areas,
  `data-water-condensed` on a condensed sticky header,
  `data-water-frozen="true"` while frozen, `data-water-paused="true"` on a
  paused rain layer, etc. where the kind uses them).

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

`tests/verify_final.py` verifies this in its `contrast` section: 299 named cases
on the demo (including all eight dock chips) and 228 on the plain example, across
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

Measured worst-pixel contrast (2026-12-21, `python tests/verify_final.py all` on
the Batch 7–8 tree; 390×844 at DPR 1, headless Playwright on Windows; every named
case is sampled in all eight presets and both renderer modes). Themes in the
table are in order: water, orange, grape, apple, berry, matcha, rose, midnight.

| Browser | Page | Cases | WebGL2 min (eight themes, in order) | CSS fallback min (eight themes, in order) | Lowest case |
| --- | --- | --- | --- | --- | --- |
| Chromium | Demo (`/`) | 299 | 4.93 / 5.67 / 6.33 / 4.98 / 5.86 / 5.06 / 6.25 / 6.33 | 4.77 / 5.20 / 6.19 / 4.76 / 5.49 / 4.96 / 5.43 / 6.33 | `toc-current` 4.76 (apple, CSS fallback) / `sparkline-value` 4.93 (water, WebGL2) |
| Chromium | Plain example | 228 | 4.89 / 5.17 / 5.17 / 4.95 / 5.17 / 5.05 / 5.17 / 5.17 | 4.98 / 5.17 / 5.17 / 4.95 / 5.17 / 5.17 / 5.17 / 5.17 | `tab-oolong` 4.95 (apple, CSS fallback) / `tea-badge-label` 4.89 (water, WebGL2) |
| Firefox | Demo (`/`) | 299 | 4.93 / 5.66 / 6.36 / 4.98 / 5.86 / 5.06 / 5.88 / 6.36 | 4.76 / 5.16 / 6.13 / 4.69 / 5.48 / 4.95 / 5.40 / 6.36 | `toc-current` 4.69 (apple, CSS fallback) / `sparkline-value` 4.93 (water, WebGL2) |
| Firefox | Plain example | 228 | 5.17 / 5.17 / 5.17 / 5.17 / 5.17 / 5.17 / 5.17 / 5.17 | 4.91 / 5.17 / 5.17 / 4.86 / 5.17 / 5.08 / 5.17 / 5.17 | `toggle-ginger` 4.86 (apple, CSS fallback) / `kicker` 5.17 (water, WebGL2) |
| WebKit | Demo (`/`) | 299 | 4.93 / 5.67 / 6.01 / 4.98 / 5.57 / 5.06 / 5.95 / 6.40 | 4.84 / 5.18 / 6.14 / 4.75 / 5.57 / 4.95 / 5.48 / 6.40 | `toc-current` 4.75 (apple, CSS fallback) / `sparkline-value` 4.93 (water, WebGL2) |
| WebKit | Plain example | 228 | 5.06 / 5.14 / 5.14 / 5.13 / 5.14 / 5.14 / 5.14 / 5.14 | 4.92 / 5.14 / 5.14 / 4.93 / 5.14 / 5.14 / 5.14 / 5.14 | `toggle-ginger` 4.92 (water, CSS fallback) / `tea-badge-label` 5.06 (water, WebGL2) |

Each number is the lowest worst-pixel ratio in that browser / page / renderer
/ theme. The threshold is 4.5:1 for body text and 3:1 for large text (59
large-text cases on the demo, 4 on the plain example, all above 3:1).

Across all 25,296 case measurements (8,432 per browser: 527 cases × 8 themes ×
2 renderers), the lowest ratio was **4.69:1** — Firefox demo apple `toc-current` CSS fallback (body text, needs 4.5:1).
The lowest body-text ratio was
4.69:1 (Firefox demo apple `toc-current` CSS fallback) and the lowest
large-text ratio was 4.93:1 (Chromium demo water `sparkline-value` WebGL2). No case
falls below its own threshold in any engine, preset or renderer.

The same run proves the colours actually change: the sampled tabs/button pool
pixels shift between presets by an RGB distance (Euclidean, 0–441 scale) of at
least 10.3 in WebGL2 (nearest-pair minimum range 10.3–13.9) and at least 13.9
in CSS fallback (range 13.9–19.0) across all 28 preset pairs, both pages and
all three engines; root CSS variables and pool themes follow `setTheme`, the CSS
fallback water gradient differs for every preset.

Because the water is animated, repeated runs move each ratio by a few
hundredths; the tightest margin is +0.19 (Firefox, demo, apple, `toc-current`,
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

Measured run (2026-12-22 MYT, `python tests/verify_final.py all` on the review-pass
tree, 7936.0 s, headless Playwright on Windows; one uninterrupted run, no section
re-runs or merges):

| Browser | Library fixture checks | Gate checks | Demo checks | Plain example checks | Skipped | Failed |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium | 138 passed | 43 passed | 1624 passed | 373 passed | 0 | 0 |
| Firefox | 138 passed | 43 passed | 1624 passed + 1 skipped | 373 passed + 1 skipped | 2 | 0 |
| Webkit | 138 passed | 43 passed | 1623 passed + 1 skipped | 373 passed + 1 skipped | 2 | 0 |
| **Total** | **414 passed** | **129 passed** | **4871 passed + 2 skipped** | **1119 passed + 2 skipped** | **4** | **0** |

**6533 passed, 0 failed, 4 skipped across 69 sections.** All 69 sections
pass in all three engines in `verification/final/report.json` (generated
`2026-12-22T15:33:25Z`; the full report is copied to `verification/final/report-review-full.json`;
the earlier optimization-pass report is kept as
`verification/final/report-opt-full.json`). The gate's 43 checks
per browser include the Button spill-visible-before-host-melt checks at
390×844 and 1280×900 and the CSS-fallback hold check. The full `all` run took
7936.0 s. The 4 skipped checks are one touch swipe-drag on the slider
per target in Firefox and WebKit: Playwright's continuous CDP touch-event stream
is Chromium-only, so those runs verified a tap on the slider channel instead.
WebKit's demo `keyboard` section also records one fewer check (55 vs 56)
because Safari's default Tab order skips links, so the hero Documentation link
Tab stop (A.hero-docs__link → /docs/) is asserted only in Chromium and Firefox
(the site-index Tab walk asserts WebKit reaches none of the hero project links
either); every other check ran in all three engines.

Sections per target: `flow`, `touch`, `keyboard`, `extras`, `fallback`, `layout`, `contrast`, `progress`, `perf` — `flow` also
checks that the backdrop snapshot respects `MAX_TEXTURE_SIZE` (4096 and 2048), that the GL
viewport fills the actual drawing buffer, and that viewport units in the
snapshot are rewritten to live px so a synthetic vw/vh layout lands on
live-page geometry at 256 px and 4096 px capture scales, the Button's
pointer-hover water lens (hover amount and pointer-mapped centre, ripple energy,
a pixel diff against the resting screenshot, the lens held while the pointer
rests with the loop stopping once settled, and a drain to 0 on leave — the
`hover` section below covers the other hoverable kinds) and the Toast's
multi-drop arrival (a per-frame sample series and a deterministic keyframe seek
of all seven CSS animations show five separate drops starting at the top of the
viewport, converging toward the toast slot and merging into one pool that opens
past its width while the text fades in; `data-water-arrive` and the
pointer-transparent `aria-hidden` `data-water-ui` drop overlay carrying the
active theme's `--wf-w-*` tokens are present during the arrival, the overlay's
`z-index` is the pool's minus one, the pool and drops are click-through — the
touch section hit-tests the toast centre and sends a raw tap that leaves the
toast shown — both are removed once it settles, dismissing clears both, and
`destroy` removes an in-flight overlay and its timers); `fallback` checks the
still-water CSS hover brightening and the CSS multi-drop arrival, and that
reduced motion skips the drops and opening while the message stays readable in
place — and that custom drops/speed settings are ignored there too (no drops, no
arrival attribute, no animation) — plus, on the demo target of every browser, a `docs` section (58 checks: the landing page `/` on a phone — metadata, the
`Water that flows.` h1, gallery copy, eight-theme dock, the auto-played ready
WebGL launch overlay (tap to launch, fill-the-pool copy, enter/space hint) and
the five live gallery tiles (Button, Slider, Switch, Field, Date picker) with
their links, readouts and controls; Escape skipping the overlay on `/` with
focus restored to `#page`, and the landing gallery staying live afterwards — 5
pools / 1 canvas / 1 instance, the five tiles and controls, the grouped
75-link index ("Seventy-four pages, five families."), the 13-link footer inside
`#page` with the GitHub repository and Author once and no email, and no
colophon or demo link; the hero Documentation button opening `/docs/`; the
written-only Introduction (no live sample, breadcrumb + search only,
`seventy-three real, accessible HTML controls`, at least 5 code blocks, a
table, `#install` and `#components`, 15-link footer, no email); the phone
layout — rails hidden, 44 px drawer toggle, TOC = h2s, article fits 390 px;
the drawer opening with seven groups (Get started, Forms, Overlays, Navigation,
Feedback, Display, Resources), 81 links, no tabs or select, the current
Introduction marked and focused, the whole index inside the scrolling panel,
Escape closing it and returning focus to the toggle; a drawer link opening
`/docs/time-picker/` with the current marking and the rounded drawer scroll
stored, reopening restoring that scroll, keeping the current link in view and
focusing it; the drawer's Search all pages button closing the drawer and
opening the docs Command palette focused in its input (78 options, Time picker
current), typing "time" narrowing to One-time code, Time picker and Timeline
with the first option active, Enter opening One-time code with the palette
closed and the index marking the new page current, Ctrl+K reopening the
palette, "toast" leaving the Toast option alone and clicking it opening
`/docs/toast/`; the Toast component page — seven ordered sections with the live
sample first, `.doc-setup` link, pager, live sample interaction, footer and
skip link; the 1280 px launch — one 168 px hero title at 1280 / 1440 / 1920,
the 76 px rail gutter and the vertical 8-chip theme rail right of the page
column, the launch drain finishing on `/` with the 5-pool gallery live, focus
back on `#page`, the 75-link index and 13-link footer; the 1280 px
three-column layout (sticky seven-group sidebar with 81 links, fluid article,
sticky "On this page" rail, toggle hidden), the 8-theme dock repainting the
topbar, sidebar title, current link, kicker, footer links, TOC links and
search trigger distinctly per theme; a sidebar link opening
`/docs/time-picker/` with the sidebar's rounded scroll kept, the current link
scrolled into view inside the rail and focused without page scroll, and the
pager next link opening `/docs/colour-picker/` with the sidebar reset to the
top, body focus and no saved nav/sidebar/drawer scroll; a sidebar link opening
`/docs/select/` with current marking, the seven-section page, live sample
interaction, an On-this-page link jumping to Accessibility with the scrollspy
marking it `aria-current="location"`, and the 1440 px layout with a wider
article and the theme rail right of the TOC; the overlay opening water arrival
on all sixteen overlay/portal samples (one arriving sheet — a DIALOG for dialog
kinds — at 500 ms with `wf-toast-pool-open` plus one five-drop water layer on
`body`, both cleared by 840 ms while the overlay stays open; none under reduced
motion or the CSS fallback while the Select still opens); and the no-JavaScript
landing — no overlay, the hero, Documentation button, plain-example top link,
five gallery tiles and controls, full index, 13-link footer and eight-theme
dock visible with no overflow), a `pages` section (1096 checks: all
seventy-nine generated pages at 390 and 1280 px — HTTP 200, title,
description, canonical, lang, one h1, eight theme chips, no horizontal
overflow; every in-page anchor target exists; at 390 px rails hidden, a 44 px
drawer toggle, the article fitting the viewport, bottom dock, static
sidebar/drawer current link, TOC = h2s and footer links; guides written-only —
breadcrumb + search only (2 instances / 2 pools / 2 canvases), never
auto-launch, prose + code blocks + tables + key terms; component pages with the
seven ordered sections (live sample first), the `.doc-setup` link, mounted
breadcrumb, API tables, pager and their live sample mounted; one live
interaction per component sample; every link inside a live sample inert
(clicking each keeps the URL and the current sidebar page unchanged), and the
links inside the Menu and Popover portals inert too; the landing page's launch
overlay and, after Escape, the five-pool gallery, 75-link index and 13-link
footer; at 1280 px every docs page is the three-column grid with the toggle
hidden, drawer closed, 76 px rail gutter, current marking, TOC and footer
links; zero console errors per page; the internal-link crawl over all
seventy-nine pages (every link points at one of the pages or the plain example,
every target HTTP 200), `404.html` with the docs footer and no demo link, and
the `/docs/getting-started/` redirect stub; and the plain example at 390 and
1280 px — HTTP 200, orange theme, 9-link footer (5 component links, index,
docs, GitHub + Author once, no email), 75 pools / 1 canvas, an in-flow 4-tab
bottom bar clear of the closing paragraph and scrolled out of the viewport at
the bottom, and importing the library by hand booting its single WebGL
instance), and a `hover` section (52 checks:
the water hover lens on the Select trigger and its portal option list, the Table
of contents (resting on a link moves the lens to that row), Table, Card, Tabs,
Button, Menu, Breadcrumb, Pagination, Tree view, Empty state, Data grid,
Accordion, List, Timeline, Code block, Carousel, Image with zoom, Scroll area,
Resizable split panels, Back to top, Sticky header, Drip tooltip, Fountain
menu, Stream list and Puddle dialog — `hover > 0.7`, pointer-mapped `hoverU/V`,
wake energy/steps and loop running; leaving eases the Select trigger, its
portal list and the Table of contents back to 0; display-only `progress`,
`badge`, `meter`, `avatar`, `progressring`, `stat`, `sparkline`, `divider`,
`wave`, `gauge`, `bubbles`, `rain`, `tidechart` and `frozen` stay at 0 with
`hoverable: false`; a touch tap never triggers hover; the CSS fallback applies
`brightness(1.1) saturate(1.12)` to hoverable pools (Select, Empty state,
Stream list) and `none` to display-only ones; reduced motion keeps the filter
with no transition and no JS lens; zero console errors at every stage).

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
authored DOM; re-init mounts all 78 controls in document order (the Time picker band
contributes its 24-hour and 12-hour fields); the lazy scenario
checks 4 eager pools at load — hero button, site-index Select/Tabs and toast
dock — 72 deferred bands (74 deferred inputs: the Time picker band has two), per-band
mounting on the same instance and canvas as
each is scrolled to, no duplicate on re-scroll, and 78 mounted controls at the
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
one-column site index panel — full-width select, full-width tabs, the 74-link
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
  it carries `aria-expanded` (Disclosure), `data-water="accordion"` or an
  explicit opt-in `data-water="menu"`/`"dialog"`/`"tooltip"`; radios mount only
  on `[role="radiogroup"]`; a bare `<input type="checkbox" data-water>` is a
  Switch and the square Checkbox is opt-in with `data-water="checkbox"`; a
  plain `<textarea data-water>` is the single-line Field and the multi-line
  Textarea is opt-in with `data-water="textarea"`; Badge, Card, Table and
  Combobox mount only with their explicit `data-water` kind; only single-select
  `<select>` elements mount; toggle groups mount only on a `[role="group"]` of
  `button[aria-pressed]` children (their `aria-pressed` values are captured at
  mount and restored by `destroy()`). The Batch 5 kinds are opt-in as well:
  `empty`, `avatar`, `progressring` (on a `<progress>`, a `[role="progressbar"]`
  or a `<div>`), `datagrid` (on a `<table>`), `accordion` (on each header
  `<button>`), `list`, `timeline` (on an `<ol>`/`<ul>`) and `stat` mount only
  with their explicit `data-water` kind. The Batch 6 kinds are opt-in as well:
  `sparkline`, `codeblock`, `carousel`, `imagezoom`, `divider`, `scrollarea`
  and `split` mount on any element, while `backtotop` mounts only on a
  `<button>`; each mounts only with its explicit `data-water` kind.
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

## Optimization pass (2026-12-21)

Measured first on the Batches 7–8 tree, then cut what the measurements
justified. Behaviour, look, accessibility, all eight themes and the hover
water on every hoverable part are unchanged; the version stayed `0.1.1` for
that pass (the following review pass bumps it to `0.2.0`) and nothing was
published, packed or deployed by it.

### What was measured

`verification/bench.py` (headless Playwright Chromium on Windows) recorded:

- **Page weight** for every build output and the docs site (raw and gzip-9).
- **Load time**: median of five fresh navigations to `/` and `/docs/button/`
  at 390×844 DPR 2, from document start to `waterflow` WebGL ready, with
  document bytes and transfer sizes by type.
- **Frame cost with 64 controls on one page** (1280×900 DPR 1, SwiftShader
  software WebGL2): median full-redraw cost in five states, single dirty-pool
  redraw, `_syncRendererUniforms`, synthetic pointer dispatch over 320
  `pointermove` events across the 64 controls, and rAF interval sampling while
  idle, during a hover sweep and with active waves.
- **Hover-lens cost** comes from the single-dirty-hover and hover-sweep rows.

The baseline is `verification/opt-before.json`; the final run is
`verification/opt-after.json` (recorded 2026-12-21 21:59 local on the final tree).

### Before / after

Build outputs and site assets (bytes, gzip-9):

| File | Before raw | Before gzip | After raw | After gzip | Raw change |
| --- | ---: | ---: | ---: | ---: | ---: |
| `dist/waterflow.js` (readable) | 1,037,173 | 197,430 | 1,050,739 | 201,238 | +13,566 (+1.3%) |
| `dist/waterflow.min.js` | 779,881 | 162,586 | 604,235 | 139,919 | −175,646 (−22.5%) |
| `dist/waterflow.global.js` (readable) | 1,037,568 | 197,612 | 1,051,134 | 201,402 | +13,566 (+1.3%) |
| `dist/waterflow.global.min.js` | 780,223 | 162,764 | 604,528 | 140,046 | −175,695 (−22.5%) |
| `dist/waterflow.css` | 241,608 | 33,805 | 241,608 | 33,805 | 0 |
| `dist/waterflow.min.css` | 196,848 | 26,504 | 190,042 | 26,307 | −6,806 (−3.5%) |
| `dist/waterflow.d.ts` | 34,020 | 8,987 | 34,020 | 8,987 | 0 |
| `site/styles.css` | 88,391 | 17,003 | 63,432 | 11,708 | −24,959 (−28.2%) |
| `site/demo/demo.css` | 42,943 | 6,991 | 32,783 | 4,713 | −10,160 (−23.7%) |
| `site/demo/demo.js` | 70,989 | 16,425 | 38,442 | 10,879 | −32,547 (−45.8%) |
| `site/` total (101 files) | 9,319,601 | — | 8,920,920 | — | −398,681 (−4.3%) |

HTML is unchanged (82 files, 4,988,239 raw / 808,876 gzip in total): the 79
manifest pages, `404.html`, the getting-started redirect and the plain example
were not minified (see below). The readable `dist/` builds grew by 13,566 bytes
because of the new specialization, redraw and pointer code; the shipped
minified library shrank by 175,646 raw / 22,667 gzip bytes (−22.5% / −13.9%),
and the global build by the same amount. Gzip figures in the table for
`site/demo/demo.css` are measured from the source and built copy directly.

Load time (median of five runs, 390×844 DPR 2):

| Page | Metric | Before | After | Change |
| --- | --- | ---: | ---: | ---: |
| `/` | ready (ms) | 1555.8 | 908.1 | −41.6% |
| `/` | DCL / load (ms) | 80.7 / 80.7 | 74.9 / 74.9 | −5.8 ms |
| `/` | transferred bytes | 1,191,916 | 941,798 | −21.0% |
| `/` | JS / CSS bytes | 850,870 / 328,182 | 642,677 / 286,257 | −24.5% / −12.8% |
| `/docs/button/` | ready (ms) | 710.6 | 355.3 | −50.0% |
| `/docs/button/` | DCL / load (ms) | 87.8 / 87.9 | 86.6 / 86.7 | −1.2 ms |
| `/docs/button/` | transferred bytes | 1,197,466 | 957,508 | −20.0% |
| `/docs/button/` | JS / CSS bytes | 850,870 / 285,239 | 642,677 / 253,474 | −24.5% / −11.1% |

Frame cost and hover-lens cost (64 controls, 1280×900 DPR 1, SwiftShader
software WebGL2; medians unless noted):

| Measurement | Before | After | Change |
| --- | ---: | ---: | ---: |
| Full redraw, still | 163.3 ms | 52.8 ms | −68% |
| Full redraw, hover | 165.4 ms | 52.9 ms | −68% |
| Full redraw, waves | 162.5 ms | 56.9 ms | −65% |
| Single dirty hover (partial redraw) | 161.5 ms | 1.5 ms | ~108× faster |
| All 64 pools moving | 165.3 ms | 58.6 ms | −65% |
| `_syncRendererUniforms` | 0.03 ms/frame | 0.04 ms/frame | +0.01 ms (noise) |
| Pointer dispatch (320 events, 64 controls) | 43.1 ms total / 0.1347 ms per event | 25.6 ms total / 0.0800 ms per event | −41% |
| rAF idle | 9 frames, 166.7 ms avg, 6 fps | 88 frames, 16.7 ms avg, 60 fps | 10× |
| rAF hover sweep | 18 frames, 165.7 ms avg, 6 fps | 176 frames, 17.0 ms avg, 60 fps | ~10× |
| rAF active waves | 17 frames, 171.6 ms avg, 6 fps | 47 frames, 64.9 ms avg, 16 fps | 2.8× |

SwiftShader numbers are software WebGL, not phone-GPU measurements; the
relative drops come from removing work, so they carry over, but the absolute
milliseconds are a lower bound on a real device.

### What changed

1. **Per-kind shader specialization.** Profiling the fragment shader
   (`verification/shader_variants.json`) showed the cost was not the branches,
   `sampleWave`, caustics, specular or the SDF shapes (each variant alone stayed
   at 140–162 ms) but the 31 KB of dead per-kind `if (uKind == N)` blocks:
   stripping all kinds but the drawn one dropped a full redraw from 162.4 ms to
   48.7–54.9 ms. `poolFragForKind(kind)` in `src/shaders.js` now slices the
   unmodified `POOL_FRAG` template between its channel and hover-lens markers
   and brace-matches each kind block (nested braces and comments included);
   `WaterRenderer` compiles and caches one program per kind — at mount for pools that start hidden (`alpha` 0: the Toast dock and portals), lazily on first draw for visible pools — with its own
   uniform map, and `dispose()` deletes them all. The source `POOL_FRAG` still
   contains every kind branch and is the fallback if the markers are missing. Pools
   that start hidden (`alpha` 0: the Toast dock and portals) compile at mount so
   their first animated frame never stalls on shader compilation, while visible
   pools stay lazy so a long page never compiles every kind up front (compiling
   all 73 kinds at mount timed out the 20–25 s load limits in Firefox/WebKit).
   The `uWave` uniform also skips 20 height-texture fetches for a rested wave
   field.
2. **Damage-tracked partial redraw.** `WaterRenderer.render()` now keeps the
   signature and pixel rectangle of every pool it drew. An unchanged frame draws
   nothing; a small change clears and redraws only the dirty rectangles through
   a GL scissor. It falls back to a full clear + redraw when the snapshot window
   or drawing buffer changes, pools are added or removed, more than 24 pools are
   dirty, the cleared area exceeds half the buffer, or a dirty rectangle touches
   an untouched visible pool (blend order / erased pixels). `invalidateFull()`
   forces a full frame. This is what takes a single hover from 161.5 ms to
   1.5 ms and lets the rAF loop hold 60 fps while idle or sweeping the pointer.
3. **Shared hover and drag pointer listeners.** `src/instance.js` no longer
   attaches a window `pointermove` / `pointerup` / `pointercancel` handler per
   control (which made a hover sweep pay N handler calls and layout reads per
   event). Each instance attaches one passive set on `window`, maps
   `pointerId → Set<control>` for active drags, keeps `_pointerHover` for the
   hovered control and resolves the hovered pool by hit-testing `.wf-pool`
   (`closest`, then `document.elementFromPoint`). Hover lens, wake segments,
   slider-current drift, frozen-skip and active-pointer guards behave as before.
4. **Minification.** `scripts/minify.mjs` now loads a vendored Terser 5.51.4
   single-file bundle (`scripts/vendor/terser.min.js`, BSD-2-Clause, loaded in
   a Node `vm` sandbox so the build still needs no `npm install`) for the two
   JS builds, and a rewritten syntax-aware CSS minifier (strings, `url()`,
   `calc()`, custom properties and at-rules preserved). `scripts/build-docs.mjs`
   now also writes minified site copies of `styles.css`, `demo/demo.css` and
   `demo/demo.js` (same filenames; the repository sources stay readable). A
   Chromium CSSOM comparison (`verification/probe_css_equal.py`) parses source
   and minified CSS into the same rule count with 0 differences for all three
   files (1027 / 466 / 181 rules).
5. **Page count.** The manifest's **79 pages** is correct: the launch home page
   `/` plus 74 component pages (73 live controls + the Launch page) plus 4
   guides. `docs/pages/` holds 78 modules (74 component modules + 4 guide
   modules) because `/` is rendered from the launch template without a module;
   `site/docs/` likewise has 78 page directories plus `index.html`. The stale
   wording in the build-docs header (“54 component pages”) and in the layout
   table below was corrected.

### What was left alone, and why

- **HTML was not minified.** The 82 HTML files (4.99 MB raw, 809 KB gzip) are
  mostly repeated docs shell and prose; collapsing whitespace saves little after
  gzip and would risk text/whitespace assertions and code samples. Document
  load (`DCL` ~80–90 ms) is unchanged, and WebGL-ready time is driven by the
  JS/CSS bundles, which were cut.
- **Shader math was not rewritten.** Caustics, specular, simple SDF and
  `sampleWave` variants measured 140–162 ms against a 162.4 ms baseline; removing
  dead per-kind blocks was the only large win. Branch restructuring (`switch` /
  `else if`) measured 134–155 ms with variance and was rejected.
- **`uWave` skip was kept even though its own gain is not measurable on
  SwiftShader**: it is pixel-identical to the forced-`uWave = 1` shader on
  still scenarios and skips texture fetches on rested pools.
- **`_syncRendererUniforms` (~0.04 ms/frame) and the conservative partial-redraw
  thresholds were left alone** — no measurable win and the fallbacks protect
  pixel identity.
- **`examples/plain.html`, brand SVGs, `dist/waterflow.css` source and the
  launch overlay were untouched.** The library CSS keeps its readable source;
  only its minified build and the docs-site copies changed.
- **No new runtime dependency.** Terser is vendored under `scripts/vendor/`
  for the build only and is not in the npm tarball (package checks: 79 passed,
  15-file tarball unchanged).

### Verification

- `verification/probe_kind_equal.py`: specialized vs forced-full `POOL_FRAG`
  and forced `uWave = 1` over 12 deterministic stress scenarios — **0
  mismatches**.
- `verification/probe_partial_equal.py`: partial vs full redraw over 11
  scenarios — **0 differing bytes**.
- `verification/probe_css_equal.py`: CSSOM rule equality for
  `waterflow.css`, `styles.css`, `demo/demo.css` — **0 differences**.
- `verification/probe_hover_behavior.py`: real pointer hover and slider drag
  on `/docs/button/` and `/docs/slider/` — hover lens rises and drains, drag
  moves the value, no console errors.
- `verification/check_all_pages_ready.py`: all 78 tested pages (`/` plus 77
  docs component pages) reach WebGL ready with 0 errors, 76 pools.
- `node scripts/verify-package.mjs` — **PASS: 79 checks passed**.
- `python tests/verify_style_contract.py --static-only` — **213 passed, 0
  failed**.
- Targeted Chromium acceptance sections (`hover`, `perf`, `docs`, `pages`)
  re-ran clean: hover 52, perf 4 + 4, docs 26, pages 939 — 0 failed.
- `verification/probe_toast_fix.py` / `probe_lab_toast.py`: on the fixed build,
  Firefox and WebKit reach WebGL ready in 2.7–6.8 s on plain/demo/lab, only
  `toast` is hidden at boot, toast arrival samples are 59–64 (Firefox) and
  28–30 (WebKit) against the ≥6 requirement, and the lab toast alpha at 300 ms
  is 0.988 in both engines.
- Targeted Firefox/WebKit re-run of `library`, `flow` and `touch` on demo and
  plain after the hidden-pool compile fix: 10 sections, **658 passed, 0 failed,
  4 skipped** (666.8 s).
- **Full three-browser drift** on the final tree
  (`verification/contract/report-opt-full.json`, generated
  `2026-12-21T14:54:20Z`): **10351 checks · 10351 passed · 0 failed · 0
  skipped** — static 213, chromium 3377, firefox 3377, webkit 3384.
- **Full acceptance** on the final tree
  (`verification/final/report-opt-full.json`, generated
  `2026-12-21T18:28:14Z`): **5945 passed, 0 failed, 4 skipped, 69 sections**
  in 6262.5 s, one uninterrupted `python tests/verify_final.py all` run.
- **Test timing hardening.** The drift scroll-area check waits for the native
  `End` scroll's `scrollend` event (600 ms fallback) before pressing `Home` —
  the faster rAF loop exposed a Chromium race with the End scroll-animation
  tail. The acceptance keyboard check now snapshots the Button's loading state
  (`data-water-state`, `aria-busy`, `debug().buttonState`) in a
  `MutationObserver` at the attribute mutation instead of re-reading after
  `wait_for_function`: one full acceptance run hit that WebKit race (5944
  passed, 1 failed, 4 skipped — `Enter activates the button` read the later
  `success` state); the check keeps its name and count and the clean full run
  above was then run from scratch.

## Development

```sh
node scripts/build.mjs            # bundle src/ → dist/ (ES module + UMD global build + CSS + d.ts)
node scripts/build.mjs --check    # fail if dist/ is out of date
node scripts/build-docs.mjs       # generate the docs site (docs/ + styles.css + demo/demo.js → site/)
node scripts/build-docs.mjs --check  # fail if site/ is out of date
node scripts/build-docs.mjs --fixture  # render the demo template → tests/fixtures/demo.html (test suites)
node scripts/verify-package.mjs   # package.json / exports / SSR import / global+AMD+CJS vm / tarball checks (no network)
python tests/verify_final.py all  # full Playwright acceptance matrix
npm run test:contract             # style-contract drift script (static + Playwright browser sections)
```

`scripts/build.mjs` writes `dist/waterflow.js` (ES module),
`dist/waterflow.global.js` (UMD wrapper: AMD `define`, CommonJS
`module.exports`, otherwise `globalThis.Waterflow`), `dist/waterflow.css` and
`dist/waterflow.d.ts` with minified counterparts (`dist/waterflow.min.js`,
`dist/waterflow.global.min.js`, `dist/waterflow.min.css`). The minified JS is
produced by the vendored Terser 5.51.4 bundle in `scripts/vendor/` (loaded in a
Node `vm` sandbox, so the build still needs no npm install), and the CSS by the
syntax-aware `minifyCss` in `scripts/minify.mjs`. It then syntax-checks both JS
builds, verifies the ESM exports and evaluates the global build in a DOM-less
`vm` context plus its CommonJS and AMD branches.

`scripts/build-docs.mjs` is a zero-dependency generator (Node ≥ 18,
`node:fs`/`node:path`/`node:url` only): it renders the seventy-nine manifest pages
from `docs/manifest.mjs` (the landing page, four guides and seventy-four
component pages), the component and guide modules in `docs/pages/` and the
templates in `docs/templates/`, writes `site/404.html`, `site/sitemap.xml`,
`site/robots.txt`, `site/_headers`, `site/_redirects` and the
`/docs/getting-started/` redirect, copies `dist/`, `brand/`, `fonts/` and
`examples/plain.html` verbatim, writes minified site copies of `styles.css`,
`demo/demo.css` and `demo/demo.js` (the repository sources stay readable), and
prints the file count (107 files, 82 HTML). The demo template is no longer
built into `site/`: `--fixture` renders it to `tests/fixtures/demo.html` for
the test suites. Edit the sources under `docs/`, `styles.css`,
`demo/demo.js` or `fonts/` and re-run it — never edit `site/` directly (and
never while a browser test is running).

`python tests/verify_final.py` needs Playwright for Python with Chromium,
Firefox and WebKit installed, plus an HTTP server on the repository root
(`server.py` serves `site/`, with `/tests/fixtures/` and `/src/` from the
repository root); pass that server's base URL in `WATERFLOW_URL`. Sections:
`flow`, `touch`, `keyboard`, `extras`, `fallback`, `layout`, `contrast`,
`progress`, `perf`, `docs`, `pages`, `hover`, `gate`, `library`. `gate` and
`library` run once per browser; `docs`, `pages` and `hover` walk the generated
site once per browser; the rest run per browser × target (`demo` is
`/tests/fixtures/demo.html`, `plain` is `/examples/plain.html`). Narrow a run
with `--browsers chromium,firefox,webkit` and `--targets demo,plain` (for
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
| `fonts/` | Self-hosted Instrument Serif (Regular, Italic) and Instrument Sans (Variable, Italic Variable) TTFs plus their SIL OFL licence files; copied to `site/fonts/` by `build-docs`. |
| `src/launch.js` | Full-viewport launch screen: private Waterflow instance hosting the library Button component as the start control, inline brand mark (themed through `--wf-w-*`), per-column WebGL2 drain shader, CSS mask fallback, overlay lifecycle/focus/events, `[data-water-launch]` auto-mount. |
| `brand/` | Logo files (packaged in the npm tarball): `mark.svg` (themes via `--wf-w-*`), `mark-mono.svg` (one-ink stamp, usable only at 48 px or more), `favicon.svg` (fixed Water palette, does not follow the theme), `lockup-light.svg` (light surfaces, README top) and `lockup-dark.svg` (dark colour schemes). |
| `src/waterflow.css` | Pools, theme tokens, scrims, CSS still-water fallback, control chrome, focus rings, launch overlay and its CSS drain fallback. |
| `src/waterflow.d.ts` | TypeScript declarations. |
| `scripts/build.mjs` | Zero-dependency bundler (`src/` → `dist/`), verifies exports and the DOM-less UMD global/CommonJS/AMD builds; minified outputs come from `scripts/minify.mjs` (vendored Terser for JS, syntax-aware CSS minifier). |
| `scripts/build-docs.mjs` | Zero-dependency docs-site generator (`docs/` + `styles.css` + `demo/demo.js` → `site/`); `--check` compares the generated files with `site/`; `--fixture` renders the demo template to `tests/fixtures/demo.html`. Site copies of `styles.css`, `demo/demo.css` and `demo/demo.js` are minified. |
| `scripts/vendor/` | Vendored Terser 5.51.4 single-file bundle (`terser.min.js`, BSD-2-Clause, `terser.LICENSE`) used by `scripts/minify.mjs` at build time only; not part of the npm tarball. |
| `scripts/verify-package.mjs` | Checks the package manifest, exports, dist, SSR import, UMD global/AMD/CommonJS vm builds and tarball contents. |
| `dist/` | Built `waterflow.js`, `waterflow.min.js`, `waterflow.global.js`, `waterflow.global.min.js`, `waterflow.css`, `waterflow.min.css`, `waterflow.d.ts` — the npm payload. |
| `docs/` | Docs content model: `manifest.mjs` (pages, seven-group sidebar, component groups, site constants), `pages/` (78 page modules: 74 component modules + 4 guide modules — the landing page `/` is rendered from the launch template, so the manifest has 79 pages), `templates/` (shell with grouped sidebar/drawer/palette/footer/breadcrumb, landing gallery template, component, guide, demo template kept for the fixture, demo art). |
| `docs/design-system/waterflow-ui/` | Persisted design system (`MASTER.md`, `tokens.css`, `tokens.json`, `OVERRIDES.md`) generated with the UI UX Pro Max skill; `OVERRIDES.md` lists where Waterflow's own decisions win. |
| `styles.css` | `@font-face` rules for the self-hosted Instrument Serif/Sans; landing page styling (dark hero, five-pool gallery, grouped index, compact footer); docs layer (theme-following chrome via `--doc-*` color-mix tokens, topbar, grouped sidebar, three-column layout from 1280 px, grouped off-canvas drawer, Command palette dialog, "On this page" rail, prose, code blocks, tables, cards, pager, compact footer, `404`); dark-plate rules for kinds 47–73; portal spacing; readable theme dock. |
| `demo/demo.js` | The one module script every page loads: eight-theme dock; docs drawer, sidebar scroll/focus retention and pager reset; library Command palette search wiring (topbar trigger, drawer search, Ctrl/Cmd+K); self-contained sample click/readout handlers and portal-open spacing; copy buttons and focus trap; multi-instance Waterflow init (main sample, breadcrumb, search); time-picker 12h readout; landing gallery (button readout, slider, switch, field, date picker); launch on the landing page and demo fixture only; `window.waterflow`, `window.waterflowDocs`. |
| `site/` | Generated documentation site (101 files: 82 HTML — the 79 manifest pages plus `404.html`, `/docs/getting-started/` and `examples/plain.html` — `sitemap.xml`, `robots.txt`, `_headers`, `_redirects`, copied `dist/` and `brand/`, minified site copies of `styles.css`, `demo/demo.css`, `demo/demo.js`; no demo page). Not in the npm tarball. |
| `examples/plain.html` | Plain article page with the library dropped in (no `init()` call, `data-water-theme="orange"` on `<body>`); 75 controls, including Batch 6 panels for sparkline, code block, carousel, image with zoom, divider, scroll area, resizable split panels and back to top, and Batch 7–8 panels for sticky header, wave divider, water-level gauge, bubble loader, drip tooltip, fountain menu, stream list, puddle dialog, frozen (disabled) state, rain layer and tide chart. |
| `tests/fixtures/` | `demo.html` (the demo template rendered by `node scripts/build-docs.mjs --fixture`; `demo` target of `tests/verify_final.py` — 78 live pools across 73 lazy bands, including Batch 6–8 specimens and the Time picker band's 24-hour and 12-hour fields), `bare.html`, `two.html`, `lab.html`, `components.html`, `theme.html`, `global.html`, `launch-standalone.html`, `launch-global.html`, `limits.html` (dynamic disclosure panels, plain vs live `<output>` readouts, text-width field fill, textarea caret and snapshot form state) and `toast-options.html` fixtures used by the library and gate tests. |
| `tests/verify_final.py` | Acceptance suite; writes `verification/final/report.json` and screenshots. |
| `verification/final/`, `verification/bundler-smoke/`, `verification/prototype/` | Latest evidence, the esbuild/Rollup/Vite/webpack smoke report and screenshots, and the earlier prototype evidence. |

## Credits

- [LiquidGlass](https://liquidglass.onemorethink.dev/) — an early reference for
  material-led interface components.
- Built and tested with [Playwright](https://playwright.dev/); bundler smoke
  tests use esbuild, Rollup, Vite and webpack.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Waterflow UI contributors.
