export default {
  lede: 'One entry point, four exports, a small instance surface and events that bubble. Everything the library exposes is listed here.',

  blocks: [
    { h2: 'Exports', id: 'exports' },
    {
      code: {
        label: 'ES module',
        code: `import Waterflow, { init, getInstances, launch, version } from './dist/waterflow.js';`,
      },
    },
    {
      list: [
        '<code>Waterflow.init(options?)</code> → <code>WaterflowInstance</code> (idempotent per root).',
        '<code>Waterflow.getInstances()</code> → live instances in creation order.',
        '<code>Waterflow.launch(options?)</code> → <code>WaterflowLaunch</code> controller. Self-contained; needs no <code>init()</code>.',
        '<code>Waterflow.version</code> → <code>"0.1.1"</code>.',
        'The plain-script build exposes the same object as <code>window.Waterflow</code>.',
      ],
    },

    { h2: 'init(options)', id: 'init' },
    {
      p: '<code>Waterflow.init(options)</code> also accepts a root element or selector as its only argument. Calling it again for the same root returns the same instance.',
    },
    {
      table: {
        label: 'init options',
        head: ['Option', 'Type', 'Default', 'Purpose'],
        rows: [
          ['<code>root</code>', '<code>Element | string</code>', '<code>&lt;body&gt;</code>', 'Element to snapshot and overlay. One instance per root.'],
          ['<code>selector</code>', '<code>string</code>', '<code>"[data-water]"</code>', 'Selector for controls inside the root.'],
          ['<code>theme</code>', 'preset | hex | object', '<code>\'water\'</code>', 'Initial water palette. A root <code>data-water-theme</code> takes precedence.'],
          ['<code>labels</code>', '<code>{ loading?, success? }</code>', '<code>Filling {percent}%</code>, <code>Spilled!</code>', 'Button label templates.'],
          ['<code>announcements</code>', '<code>{ loading?, success? }</code>', '—', 'Polite live-region text for the button states.'],
          ['<code>loadingMs</code>', '<code>number</code>', '<code>1850</code>', 'Button fill duration.'],
          ['<code>successMs</code>', '<code>number</code>', '<code>2300</code>', 'Button spill/drain duration.'],
          ['<code>toastMs</code>', '<code>number</code>', '<code>3200</code>', 'Toast auto-hide; <code>0</code> keeps it shown.'],
          ['<code>toastDrops</code>', '<code>number</code>', '<code>5</code>', 'Drops in a toast\u2019s arrival, rounded and clamped to 1–12 (<code>1</code> gives a single drop). <code>data-water-drops</code> or <code>showToast</code> options win per toast.'],
          ['<code>toastSpeed</code>', '<code>number</code>', '<code>1</code>', 'Toast arrival speed multiplier, clamped to 0.25–3 (higher is faster; <code>1</code> = 500 ms timeline). <code>data-water-speed</code> or <code>showToast</code> options win per toast.'],
          ['<code>maxDpr</code>', '<code>number</code>', '<code>2</code>', 'Cap on devicePixelRatio for capture and canvas backing store.'],
          ['<code>observe</code>', '<code>boolean</code>', '<code>true</code>', 'Re-capture on debounced DOM mutations, resize and layout changes. Scrolling never re-captures.'],
          ['<code>onModeChange</code>', '<code>function</code>', '—', 'Called with <code>{ mode, reason, instance }</code> when the renderer switches between <code>webgl</code> and <code>css</code>.'],
        ],
      },
    },

    { h2: 'Instance members', id: 'instance' },
    {
      table: {
        label: 'Instance members',
        head: ['Member', 'Description'],
        rows: [
          ['<code>id</code>, <code>root</code>, <code>elements</code>', 'Numeric id, capture root, managed control elements in document order.'],
          ['<code>refresh()</code> → <code>Promise&lt;boolean&gt;</code>', 'Rescan for new unclaimed controls, re-capture and redraw. Resolves <code>true</code> when WebGL2 is running.'],
          ['<code>setState(target, state)</code>', 'Drive a control yourself. <code>target</code> is an element or a selector resolved inside the instance.'],
          ['<code>getState(target)</code>', 'Read the state in the same units.'],
          ['<code>showToast(target, message, options?)</code>', 'Show a toast with a message; rejects non-toast targets. <code>options</code>: <code>{ drops?, speed?, duration? }</code> override the element\u2019s <code>data-water-drops</code> / <code>data-water-speed</code> / <code>data-water-duration</code> and the instance <code>toastDrops</code> / <code>toastSpeed</code> / <code>toastMs</code> for this show.'],
          ['<code>setTheme(theme)</code> / <code>getTheme()</code>', 'Change the water theme at runtime; read the resolved palette.'],
          ['<code>destroy()</code>', 'Remove canvas, pools, listeners, observers and timers; restore the original DOM. Controls keep working natively.'],
          ['<code>debug()</code>', 'Read-only diagnostics: mode/reason, loop state (<code>running</code>) and button clock (<code>buttonClock</code>), theme, pools, controls, frame stats, snapshot size.'],
          ['<code>snapshotDataUrl()</code>', 'PNG data URL of the current page snapshot, or <code>null</code>.'],
        ],
      },
    },

    { h2: 'setState / getState per kind', id: 'state' },
    {
      p: 'Invalid targets, unknown states and out-of-range indices throw an <code>Error</code> naming the problem (for example <code>Waterflow.setState: unknown tab "99"</code>).',
    },
    {
      table: {
        label: 'setState and getState per kind',
        head: ['Kind', '<code>setState(target, …)</code>', '<code>getState(target)</code>'],
        rows: [
          ['Button', '<code>\'idle\' | \'loading\' | \'success\'</code>. Manual loading counts to <code>Filling 100%</code> and stays; manual success stays spilled.', 'The same string.'],
          ['Slider', '<em>Not supported</em> — throws. Set <code>.value</code> and dispatch a native <code>input</code> event.', '<em>Not supported</em> — throws.'],
          ['Switch', '<code>true | false</code>', '<code>boolean</code> (<code>.checked</code>)'],
          ['Tabs', 'Zero-based index, tab element, or tab id (<code>\'tab-reef\'</code> or <code>\'#tab-reef\'</code>)', 'Selected index'],
          ['Progress', 'Number in the element\'s own units, or <code>null</code> for indeterminate', 'Number, or <code>null</code>'],
          ['Toast', '<code>\'shown\'</code> or <code>\'hidden\'</code>', '<code>\'shown\' | \'hidden\'</code>'],
          ['Field', 'A string — written to <code>.value</code>; fires <code>waterflow:input</code>', 'String (<code>.value</code>)'],
          ['Radios', 'Index, value (<code>\'reef\'</code>), radio id, or the radio element', 'Selected value, or <code>null</code>'],
          ['Disclosure', '<code>true | false | \'open\' | \'closed\'</code>', '<code>boolean</code> (expanded)'],
          ['Meter', 'Number in the element\'s own units, clamped to <code>min..max</code>', 'Number (clamped)'],
          ['Checkbox', '<code>true | false | \'mixed\'</code> (also <code>\'on\'</code>, <code>\'off\'</code>, <code>\'indeterminate\'</code>)', '<code>\'mixed\'</code> or <code>boolean</code>'],
          ['Select', 'Index, option value, label (case-insensitive), option id or the option element', 'Selected option value, or <code>null</code>'],
          ['Toggle group', 'Array of values/indices/ids for an exact set; <code>true</code>/<code>false</code> for all/none; one value/index/id for only that one', '<code>string[]</code> — pressed values in DOM order'],
          ['Textarea', 'A string — written to <code>.value</code>; fires <code>waterflow:input</code>. Non-strings throw.', 'String (<code>.value</code>)'],
          ['Menu', '<code>true | false | \'open\' | \'closed\'</code>', '<code>boolean</code> (open)'],
          ['Dialog', '<code>true | false | \'open\' | \'closed\'</code>', '<code>boolean</code> (open)'],
          ['Tooltip', '<code>true | false | \'shown\' | \'hidden\'</code>', '<code>\'shown\' | \'hidden\'</code>'],
          ['Badge', '<code>\'low\' | \'mid\' | \'high\'</code>', 'The level string'],
          ['Card', '<em>Not supported</em> — throws (<code>card has no state</code>)', '<em>Not supported</em> — throws.'],
          ['Table', '<em>Not supported</em> — throws (<code>table has no state</code>)', '<em>Not supported</em> — throws; read <code>aria-sort</code> and rows.'],
          ['Combobox', 'A string — written to <code>.value</code>, closes the list, fires <code>waterflow:input</code>. Non-strings throw.', 'String (<code>.value</code>)'],
          ['Number stepper', 'A number in the element\u2019s own units — snapped to <code>step</code>, clamped to <code>min..max</code>, refreshes fill/state and emits both custom events. Non-numbers throw.', 'Number, or <code>null</code>'],
          ['One-time code', 'A string written across the cells (sanitised to the pattern, capped at cell count); emits both custom events. Non-strings throw.', 'Concatenated string'],
          ['Search', 'A string — filters the results without firing native events.', 'String (<code>.value</code>)'],
          ['Date picker', 'An ISO date string (<code>\'2027-03-01\'</code>) or <code>\'\'</code>; writes directly and emits both custom events.', 'ISO date string'],
          ['Time picker', '<code>\'HH:MM\'</code>, <code>\'HH:MM:SS\'</code> (seconds kept only in seconds mode) or <code>\'\'</code>; anything else throws.', 'Time string'],
          ['Colour picker', 'A hex colour (<code>\'#0c8b96\'</code> or <code>\'#abc\'</code>), normalised to lowercase <code>#rrggbb</code>, syncs the hex field and emits both custom events; anything else throws.', 'Lowercase hex string'],
          ['File drop', '<em>Not supported</em> — throws (<code>filedrop has no state</code>). Files are owned by the native input.', 'Array of selected file names'],
          ['Dual-thumb range', '<code>[lo, hi]</code> or <code>{min, max}</code> — snaps, swaps if crossed, opens to <code>data-water-min-gap</code>, clamps and emits both custom events; anything else throws.', '<code>[lo, hi]</code>'],
          ['Rating', 'A radio value (falling back to a 1-based position), string value/id or element; <code>null</code>, <code>0</code> or <code>\'\'</code> clears; anything else throws.', 'Selected value, or <code>null</code>'],
          ['Tag input', 'A delimiter-separated string (<code>,</code>, <code>;</code>, newline), an array of strings, or <code>null</code>/<code>\'\'</code> to clear; anything else throws.', 'Copy of the tag array'],
          ['Password field', 'A string written to the native <code>.value</code> and the drop mask refreshed; non-strings throw. <code>getState</code> returns the native value — the application\u2019s own responsibility to keep.', 'String (native <code>.value</code>)'],
          ['Calendar', 'An ISO date string validated against <code>data-water-min</code>/<code>max</code> (moves the view and selects), or <code>\'\'</code> to clear; invalid or out-of-range throws.', 'ISO date string, or <code>\'\'</code>'],
          ['Breadcrumb', '<em>Not supported</em> — throws (<code>breadcrumb has no state — follow its links</code>)', '<em>Not supported</em> — throws.'],
          ['Pagination', 'An integer or digit string in <code>1..total</code>; selects without navigating; anything else throws.', 'Current page number'],
          ['Stepper', 'A 1-based number/digit string, step value, id, panel id, label (case-insensitive) or element; unknown input throws.', 'One-based current step'],
          ['Tree view', 'A treeitem element, zero-based index, value, id or case-insensitive label (expands collapsed ancestors); <code>null</code>/<code>\'\'</code> clears; unknown input throws.', 'Selected value, or <code>null</code>'],
          ['Bottom tab bar', 'A zero-based index/digit string, tab element, tab id, element id, label (case-insensitive) or href; unknown input throws.', 'Zero-based active index'],
        ],
      },
    },

    { h2: 'Events', id: 'events' },
    {
      p: 'Dispatched on the control element with <code>bubbles: true</code>; listen on the control, the root, or <code>document</code>. <code>waterflow:launched</code> is the exception — it is dispatched on <code>window</code>.',
    },
    {
      table: {
        label: 'Events',
        head: ['Event', 'Detail', 'Fired when'],
        rows: [
          ['<code>waterflow:mode</code> <span class="doc-muted">(root)</span>', '<code>{ mode, reason, instance }</code>', 'Renderer mode changes: <code>webgl</code> ↔ <code>css</code>.'],
          ['<code>waterflow:theme</code> <span class="doc-muted">(root / control)</span>', '<code>{ theme, palette, scope, control?, instance }</code>', 'Global or per-control theme changed.'],
          ['<code>waterflow:state</code>', 'button <code>{state, progress}</code>; switch <code>{state, checked}</code>; tabs <code>{state, index, tabId, panelId}</code>; toast <code>{state, message}</code>; radios <code>{state, index, value, optionId, name}</code>; disclosure <code>{state, expanded}</code>; checkbox <code>{state, checked, indeterminate}</code>; select <code>{state, index, value, optionId, label}</code>; toggle group <code>{state, index, active, value, pressed, count}</code>; menu <code>{state: \'open\'|\'closed\', open, source}</code>; dialog <code>{state: \'open\'|\'closed\', open, source}</code>; tooltip <code>{state: \'shown\'|\'hidden\', open, source}</code>; badge <code>{state, level, percent}</code>; combobox <code>{state: \'selected\', index, value, label}</code>; number <code>{state, value, percent}</code>; code <code>{state, value, length, filled, total, percent}</code>; search <code>{state: \'searched\'|\'cleared\', value, results, length}</code>; date <code>{state: \'selected\'|\'cleared\', value, percent}</code>; time <code>{state: \'selected\'|\'cleared\', value, percent, hour, minute, second}</code>; color <code>{state, value, hex, name, percent}</code>; filedrop <code>{state, count, size, percent, over}</code>; range <code>{state: \'ready\', values, min, max, percent, span, which}</code>; rating <code>{state: \'selected\'|\'cleared\', value, index, max, percent}</code>; tag <code>{state: \'added\'|\'removed\'|\'updated\'|\'cleared\', tags, count, percent, tag, source}</code>; password <code>{state, strength, score, percent, source}</code> (<strong>never the value</strong>); calendar <code>{state: \'selected\'|\'cleared\', value, month, year, percent, source}</code>; pagination <code>{state: \'selected\', page, current, total, percent, source}</code>; stepper <code>{state: \'selected\', index, current, step, label, completed, total, percent, source}</code>; tree <code>{state: \'selected\'|\'cleared\'|\'expanded\'|\'collapsed\', value, id, label, expanded, visible, total, percent, source}</code>; bottomtabs <code>{state: \'selected\', index, tabId, href, panelId, total, percent: 0, source}</code>', 'State transitions, including programmatic ones. Breadcrumb emits none.'],
          ['<code>waterflow:input</code>', 'slider <code>{value, percent}</code>; field <code>{value, length, percent}</code>; textarea <code>{value, length, percent, lines}</code>; combobox <code>{value, length, percent}</code>; number <code>{value, number, min, max, step, percent}</code>; code <code>{value, length, filled, total, percent, activeIndex}</code>; search <code>{value, length, percent, results}</code>; date <code>{value, length, percent}</code>; time <code>{value, length, percent, hour, minute, second}</code>; color <code>{value, hex, name, percent}</code>; filedrop <code>{files, count, size, percent, over}</code>; range <code>{value, values, min, max, percent, span, which, source}</code>; rating <code>{value, index, max, percent}</code>; tag <code>{tags, count, percent}</code>; password <code>{length, strength, score, percent}</code> (<strong>never the value</strong>); calendar <code>{value, percent}</code>; tree <code>{value, id, label, source}</code>', 'Slider, field, textarea, combobox or another text-entry control\u2019s value changed.'],
          ['<code>waterflow:complete</code>', 'code <code>{value, length}</code>', 'A one-time-code group becomes complete.'],
          ['<code>waterflow:progress</code>', 'progress <code>{value, min, max, percent, indeterminate}</code>; meter adds <code>{zone, low, high, optimum}</code> and <code>indeterminate:false</code>', 'Progress or meter value/zone changed.'],
          ['<code>waterflow:sort</code>', 'table <code>{column, index, direction, rows}</code>', 'A table header sort button reordered the rows.'],
          ['<code>waterflow:launched</code> <span class="doc-muted">(window)</span>', '<code>{reason, theme, duration, mode}</code>', 'A launch finished or was skipped.'],
        ],
      },
    },

    {
      p: '<strong>Password values never leave the input.</strong> The <code>password</code> kind reports only <code>length</code>, <code>strength</code>, <code>score</code> and <code>percent</code> in events and <code>debug()</code>; the typed value is never written to page text, attributes, ARIA, live regions, console output, error messages, snapshots or event details.',
    },

    { h2: 'Launch controller', id: 'launch-controller' },
    {
      table: {
        label: 'Launch controller members',
        head: ['Member', 'Description'],
        rows: [
          ['<code>element</code>', 'The overlay element while the screen is on screen, otherwise <code>null</code>.'],
          ['<code>skip()</code>', 'End the launch at once with reason <code>\'skipped\'</code>.'],
          ['<code>destroy()</code>', 'Remove the overlay, listeners, timers and frame without calling <code>onFinish</code>.'],
          ['<code>debug()</code>', 'Read-only diagnostics: state, drain progress, columns, rivulets, drops, theme, the button state and more.'],
        ],
      },
    },
    {
      p: 'See the <a href="/docs/launch/">Launch page</a> for every option, the declarative <code>data-water-launch</code> element and the event detail.',
    },

    { h2: 'Styling hooks', id: 'styling-hooks' },
    {
      table: {
        label: 'Custom properties',
        head: ['Property', 'Default', 'Purpose'],
        rows: [
          ['<code>--wf-z-canvas</code>', '<code>9000</code>', 'z-index of the shared canvas.'],
          ['<code>--wf-z-pool</code>', '<code>9001</code>', 'z-index of pool wrappers.'],
          ['<code>--wf-w-base</code>, <code>--wf-w-mid</code>, <code>--wf-w-deep</code>, <code>--wf-w-light</code>, <code>--wf-w-hi</code>, <code>--wf-w-accent</code>, <code>--wf-w-ink</code>, <code>--wf-w-focus</code>', 'preset values', 'Theme tokens.'],
          ['<code>--wf-scrim</code>', 'per kind (56–68%)', 'Quiet ink scrim over a text-bearing pool; override on a <code>.wf-pool--&lt;kind&gt;</code> to tune.'],
          ['<code>--wf-placeholder</code>', '<code>#ffffff</code>', 'Field placeholder colour.'],
          ['<code>--wf-fill</code>', '0..1', 'Pool fill level, written by the library on every pool that uses it.'],
          ['<code>--p</code>, <code>--wf-on</code>', '0..1', 'Slider position and switch/checkbox on amount.'],
          ['<code>--wf-radio-x</code>, <code>-w</code>, <code>-o</code>', '—', 'Radio lens geometry and opacity.'],
          ['<code>--wf-check</code>, <code>--wf-mixed</code>', '0/1', 'Checkbox tick and mixed-bar amount.'],
          ['<code>--wf-color</code>', 'hex', 'Current colour of a <code>color</code> picker.'],
          ['<code>--wf-range-a</code>, <code>-b</code>', '0..1', 'Dual-thumb range band edges.'],
          ['<code>--wf-crumb-x</code>, <code>-w</code>', '—', 'Breadcrumb current-item lens geometry.'],
          ['<code>--wf-page-x</code>, <code>-w</code>', '—', 'Pagination current-page lens geometry.'],
          ['<code>--wf-step-x</code>, <code>-y</code>, <code>-w</code>, <code>-h</code>', '—', 'Stepper lens geometry.'],
          ['<code>--wf-tree-x</code>, <code>-y</code>, <code>-w</code>, <code>-h</code>, <code>-op</code>', '—', 'Tree selection lens geometry and opacity.'],
          ['<code>--wf-bt-x</code>, <code>-w</code>', '—', 'Bottom tab bar lens geometry.'],
        ],
      },
    },
    {
      list: [
        'Generated DOM: <code>.wf-pool.wf-pool--&lt;kind&gt;</code> wraps each control, with <code>data-water-kind</code>, <code>data-water-mode</code> and <code>data-water-state</code>. Tables are wrapped in a <code>.wf-table__scroller</code> region; dialogs receive the <code>data-water-dialog</code> marker; menu, combobox, date, time, colour and tooltip bubbles mount portalled <code>.wf-pool--selectmenu</code> panels on <code>&lt;body&gt;</code> (<code>.wf-menu</code>, <code>.wf-combobox</code>, <code>.wf-datepicker</code>, <code>.wf-timepicker</code>, <code>.wf-colourpicker</code>, <code>.wf-tooltip</code>) without registering a second pool kind.',
        'Fallback layers: <code>.wf-css-surface</code> + <code>.wf-css-fill</code>, <code>.wf-switch__thumb</code>, <code>.wf-thumb</code>, <code>.wf-tab-indicator</code>, <code>.wf-radio-indicator</code>, <code>.wf-check__mark</code>, <code>.wf-range__thumb--min</code>/<code>--max</code> and <code>.wf-pool--select::after</code>.',
        'Generated parts on the newer controls: <code>.wf-rating__drop</code>; <code>.wf-tags__chip</code>, <code>.wf-tags__remove</code> and hidden <code>input.wf-tags__value</code>; <code>.wf-password__drops</code>, <code>.wf-password__drop</code>, <code>.wf-password__caret</code>, <code>.wf-password__meter</code>/<code>__segment</code> and <code>.wf-password__status</code> (the only visible text is the strength word); <code>.wf-calendar__panel</code>; <code>.wf-breadcrumb__lens</code>; <code>.wf-pagination__gap</code> and <code>.wf-pagination__lens</code>; <code>.wf-stepper__lens</code>; <code>.wf-tree__lens</code> and generated <code>.wf-tree__toggle</code>; <code>.wf-bottomtabs__lens</code>.',
        '<code>.wf-canvas</code> (one per root) and <code>.wf-announcer.wf-sr-only</code> (the polite live region used by button, select menu, menu, combobox and table sort announcements).',
        'Put <code>data-water-ui</code> on your own fixed layers (toast dock, sticky bars) to keep them out of the snapshot — the demo raises <code>--wf-z-canvas: 30; --wf-z-pool: 40</code>.',
      ],
    },
  ],
};
