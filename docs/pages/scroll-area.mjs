export default {
  live: `<h3 class="kit-card__title" id="scrollarea-card-title">Scroll area</h3>
<div class="wf-scrollarea" id="tide-scrollarea" data-water="scrollarea" tabindex="0" role="region" aria-label="Harbour notes" aria-describedby="scrollarea-hint">
  <h4 class="wf-scrollarea__title">Harbour notes · tide log</h4>
  <p>High water reached 2.4 m at 14:32, a hand above the spring prediction, and the basin stayed glassy until the ebb set in.</p>
  <ul class="wf-scrollarea__list">
    <li>North mole lamp relit at dawn; the keeper logged a clean burn by noon.</li>
    <li>East channel buoy drifted two metres on the ebb and was re-anchored before the ferry run.</li>
    <li>Reef cardinal heard clearly on channel 72; the outer mark is still on station.</li>
    <li>Slip four pump replaced; the float switch now trips at 180 mm instead of 140 mm.</li>
    <li>Two outriggers cleared the bar at 15:10 with half a metre under the keel.</li>
  </ul>
  <p>Evening flood expected at 20:48 with a light southwesterly and less than half a metre of swell. The night watch has the tide tables and the buoy list.</p>
  <p>Next log entry: 06:00 tomorrow, after the low at 03:15.</p>
</div>
<output class="kit-card__readout" id="scrollarea-readout" data-water-ui>READY · 34% FILL</output>
<p class="kit-card__hint" id="scrollarea-hint" data-water-ui>NATIVE SCROLLING · FOCUSABLE REGION · EDGE SHEEN FOLLOWS TOP AND BOTTOM</p>`,

  what: `<p>A scrollable panel with native scrolling and a water edge. The host — <code>&lt;div class="wf-scrollarea" data-water="scrollarea" tabindex="0" role="region" aria-label="…"&gt;</code> — caps at 230 px tall and scrolls vertically with the browser\'s own scroller, styled with a thin highlight thumb. On mount the library fills the pool to 34%, makes sure the host is a focusable region (adding <code>tabindex="0"</code>, <code>role="region"</code> and a fallback <code>aria-label</code> only when missing), and appends two decorative sheen spans to the pool. A scroll listener throttled through <code>requestAnimationFrame</code> keeps <code>data-water-at-top="true"</code> and <code>data-water-at-bottom="true"</code> in step with the native position, and the top and bottom sheens fade in from those attributes. Nothing intercepts the wheel, touch, keyboard or scrollbar — there is no scroll hijack.</p>`,

  useFor: [
    'Long side notes, logs or terms that would unbalance a page if shown in full, but should stay readable with the keyboard and a screen reader.',
    'A panel beside a Resizable split (61) or inside a Card where the water surface should make the boundary feel soft.',
  ],
  notFor: [
    'A short passage that fits without scrolling — plain paragraphs are simpler and the 230 px cap would only crop them.',
    'A virtualised list of hundreds of rows — use List (52) or Data grid (50) for row semantics and performance.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-scrollarea" data-water="scrollarea" tabindex="0" role="region" aria-label="Harbour notes"&gt;</code> with any flowing content — headings, paragraphs, lists. If <code>tabindex</code>, <code>role</code> or an accessible name is missing the library adds <code>0</code>, <code>region</code> and <code>"Scrollable content"</code>; authored values are never overwritten.' },
    { term: 'Size &amp; sheen', html: 'Content taller than 230 px scrolls; the panel is 24 px rounded with 14/16 px padding and a thin styled scrollbar. Two generated <code>.wf-scrollarea__sheen--top</code> and <code>--bottom</code> spans fade in at the matching edge; when the content fits without scrolling both stay hidden.' },
    { term: 'Edge attributes', html: '<code>data-water-at-top="true"</code> and <code>data-water-at-bottom="true"</code> are written on the host while the scroller is at that edge and removed as soon as it leaves. Use them in your own CSS or tests; they are restored on destroy.' },
    { term: 'API', html: '<code>setState</code> and <code>getState</code> throw — the scroll area has no library state, scroll it natively. <code>debug()</code> reports <code>atTop</code>, <code>atBottom</code>, <code>percent: 0.34</code> and <code>focus</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-scrollarea" data-water="scrollarea" tabindex="0"
     role="region" aria-label="Harbour notes" aria-describedby="notes-hint">
  <h4 class="wf-scrollarea__title">Harbour notes · tide log</h4>
  <p>High water reached 2.4 m at 14:32 …</p>
  <ul class="wf-scrollarea__list">
    <li>North mole lamp relit at dawn.</li>
    <li>East channel buoy re-anchored before the ferry run.</li>
  </ul>
</div>
<p id="notes-hint">Scroll for the rest of the log.</p>`,
    },
    {
      label: 'Read the edges',
      code: `const wf = Waterflow.init({ root: '#page' });
const panel = document.querySelector('[data-water="scrollarea"]');

panel.addEventListener('scroll', () => {
  const atTop = panel.getAttribute('data-water-at-top') === 'true';
  const atBottom = panel.getAttribute('data-water-at-bottom') === 'true';
  console.log(atTop, atBottom);
}, { passive: true });`,
    },
  ],

  api: [
    ['<code>data-water="scrollarea"</code>', 'Marks the scroller; the library wraps it in a 24 px pool, fills to 34% and adds edge sheens.'],
    ['<code>data-water-at-top</code> / <code>data-water-at-bottom</code>', 'Written as <code>"true"</code> on the host while the scroller sits at that edge, removed otherwise.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'scrollarea\'</code>, <code>state: \'ready\'</code>, <code>percent: 0.34</code>, <code>atTop</code>, <code>atBottom</code> and <code>focus</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw — scroll area has no state; scroll it natively.'],
    ['<code>destroy()</code>', 'Cancels the pending animation frame, removes the sheens with the pool and restores the host\'s tabindex, role, label and edge attributes.'],
  ],

  a11y: [
    'The host is a named <code>role="region"</code> with <code>tabindex="0"</code>, so keyboard users can focus it and scroll with the arrow keys, Page Up/Down, Home and End — native behaviour, untouched by the library.',
    'An <code>aria-describedby</code> hint (the visible note under the sample) explains that the panel scrolls, because a scrollable region that is not obviously clipped can be invisible to some readers.',
    'The sheens are decorative: <code>aria-hidden="true"</code>, <code>pointer-events: none</code> and never focusable. Focus paints a 3 px <code>--wf-focus</code> outline with an ink halo; text sits over a 64% ink scrim for 4.5:1 contrast in all eight themes.',
    'Under <code>prefers-reduced-motion: reduce</code> the sheen opacity transition is removed; the scrollbar thumb follows the theme highlight tokens.',
  ],
};
