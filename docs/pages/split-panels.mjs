export default {
  live: `<h3 class="kit-card__title" id="split-card-title">Resizable split panels</h3>
<div class="wf-split" id="tide-split" data-water="split" data-water-min="80" data-water-handle-label="Resize tide readings and harbour log" role="group" aria-label="Tide readings and harbour log">
  <section class="wf-split__panel" id="tide-split-readings" aria-label="Tide readings">
    <h4 class="wf-split__title">Tide readings</h4>
    <p>High 2.4 m at 14:32 · Low 0.6 m at 08:10</p>
    <p>Wind SW 12 kn · swell 0.4 m</p>
  </section>
  <section class="wf-split__panel" id="tide-split-log" aria-label="Harbour log">
    <h4 class="wf-split__title">Harbour log</h4>
    <p>North mole lamp relit at dawn. The east buoy drifted two metres on the ebb and was re-anchored before noon.</p>
  </section>
</div>
<output class="kit-card__readout" id="split-readout" data-water-ui>50 / 50 · 30% FILL</output>
<p class="kit-card__hint" id="split-hint" data-water-ui>DRAG OR ARROW KEYS · SHIFT STEPS 10% · DOUBLE-CLICK RESETS</p>`,

  what: `<p>Two panels separated by a draggable water handle. The host — <code>&lt;div class="wf-split" data-water="split"&gt;</code> — holds two <code>.wf-split__panel</code> children (or <code>[data-water-panel]</code>, or just its first two children). On mount the library inserts a generated <code>role="separator"</code> handle between them with <code>tabindex="0"</code>, <code>aria-orientation="vertical"</code>, <code>aria-valuemin="0"</code>, <code>aria-valuemax="100"</code>, <code>aria-valuenow="50"</code>, an <code>aria-valuetext</code> and <code>aria-controls</code> naming both panels (ids are generated when missing). The split ratio is published as <code>--wf-split-ratio</code> on the host, which drives the left panel\'s flex-basis. Drag the handle with a mouse or finger, or focus it and use ArrowLeft/ArrowRight (2%, Shift 10%), Home and End; double-click resets to 50%. <code>data-water-min="80"</code> keeps each panel at least 80 px wide (default 120 px, capped at 45% of the host). The pool holds a steady 30% fill while the water focus point rides the seam.</p>`,

  useFor: [
    'Comparing two readings side by side — a chart and its table, a list and a detail pane — where the reader chooses how much room each deserves.',
    'Documentation or tool panes on desktop that still stack cleanly on a phone with a 44 px-tall grab area.',
  ],
  notFor: [
    'A fixed 50/50 layout the reader should never change — a plain CSS grid is simpler and has no extra tab stop.',
    'Three or more panes with nested splits — the component supports two panels; nest two splits only if an inner split truly helps.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-split" data-water="split" role="group" aria-label="…"&gt;</code> with two <code>section.wf-split__panel</code> children. Give each panel an <code>id</code> to control <code>aria-controls</code>; otherwise the library generates ids and removes them on destroy.' },
    { term: 'Minimum size &amp; label', html: '<code>data-water-min="80"</code> sets the minimum panel width in pixels (default 120, ignored below 0, capped at 45% of the host per side). <code>data-water-handle-label="Resize …"</code> overrides the handle\'s default accessible name "Resize panels".' },
    { term: 'Keyboard &amp; pointer', html: 'The handle is a focusable separator: ArrowLeft/ArrowRight move the seam by 2% (hold Shift for 10%), Home and End jump to the minimum and maximum allowed by the min width, double-click resets to 50%. Pointer drag captures the pointer and clamps to the same bounds. The ratio is written to <code>--wf-split-ratio</code> on the host.' },
    { term: 'Events &amp; API', html: 'A change emits <code>waterflow:state { state: \'resized\', ratio, value, size, min, percent: 0.30, source }</code> where <code>source</code> is <code>\'drag\'</code>, <code>\'keyboard\'</code>, <code>\'reset\'</code> or <code>\'api\'</code>. <code>Waterflow.setState(split, 0–100)</code> sets the left panel percent; <code>getState</code> returns the rounded percent; a non-number throws <code>Waterflow.setState: split state must be a number from 0 to 100</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-split" data-water="split" data-water-min="80"
     data-water-handle-label="Resize tide readings and harbour log">
  <section class="wf-split__panel" id="split-readings" aria-label="Tide readings">
    <h4 class="wf-split__title">Tide readings</h4>
    <p>High 2.4 m at 14:32 · Low 0.6 m at 08:10</p>
  </section>
  <section class="wf-split__panel" id="split-log" aria-label="Harbour log">
    <h4 class="wf-split__title">Harbour log</h4>
    <p>North mole lamp relit at dawn.</p>
  </section>
</div>`,
    },
    {
      label: 'Resize from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const split = document.querySelector('[data-water="split"]');

split.addEventListener('waterflow:state', (event) => {
  const { value, size, ratio, min, source } = event.detail;
  console.log(value, size + '%', ratio, min, source); // 70 70 0.7 80 'api'
});

wf.setState(split, 70);   // left panel takes 70% (clamped to data-water-min)
wf.getState(split);       // 70

const handle = split.querySelector('.wf-split__handle');
console.log(handle.getAttribute('aria-valuenow')); // '70'`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'resized\', ratio, value, size, min, percent: 0.30, source }</code> bubbles from the host whenever the seam moves; <code>value</code>/<code>size</code> are the rounded left percent.'],
    ['<code>Waterflow.setState(split, percent)</code>', 'Number or numeric string from 0 to 100; clamped to the allowed range. Anything else throws <code>Waterflow.setState: split state must be a number from 0 to 100</code>.'],
    ['<code>Waterflow.getState(split)</code>', 'The rounded percent of the host width given to the left panel (default 50).'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'split\'</code>, <code>state</code> (<code>\'ready\'</code> or <code>\'resized\'</code>), <code>ratio</code>, <code>value</code>, <code>min</code> and <code>percent: 0.30</code>.'],
    ['<code>destroy()</code>', 'Disconnects the ResizeObserver, removes the handle, restores generated panel ids and the authored attribute set.'],
  ],

  a11y: [
    'The handle is a real focusable <code>role="separator"</code> with <code>aria-orientation="vertical"</code>, <code>aria-valuemin</code>, <code>aria-valuemax</code>, <code>aria-valuenow</code> and an <code>aria-valuetext</code> ("70 percent"), linked to both panels with <code>aria-controls</code>.',
    'Keyboard resizing needs no pointer: Arrow keys nudge by 2% (Shift 10%), Home and End jump to the limits, and double-click resets — the handle paints a 3 px focus ring with an ink halo.',
    'The host is a named <code>role="group"</code>; each panel keeps its own heading or <code>aria-label</code> so the two regions are announced separately.',
    'Touch drag works across the 22 px seam because an invisible hit area widens it, and the handle keeps a 44 px minimum height. Text sits over a 62% ink scrim for 4.5:1 contrast in every theme.',
    'Under <code>prefers-reduced-motion: reduce</code> the handle\'s hover and fill transitions are removed; a ResizeObserver re-clamps the ratio when the container changes width.',
  ],
};
