export default {
  live: `<h3 class="kit-card__title" id="breadcrumb-card-title">Breadcrumb</h3>
<p class="kit-card__label" id="breadcrumb-label">You are here</p>
<nav class="wf-breadcrumb" id="tide-breadcrumb" data-water="breadcrumb" aria-label="Breadcrumb trail" aria-describedby="breadcrumb-hint">
  <ol class="wf-breadcrumb__list">
    <li><a href="/docs/">Docs</a></li>
    <li><a href="/docs/api/">API</a></li>
    <li><span aria-current="page">Breadcrumb sample</span></li>
  </ol>
</nav>
<output class="kit-card__readout" id="breadcrumb-readout" data-water-ui>3 TRAIL ITEMS · 44%</output>
<p class="kit-card__hint" id="breadcrumb-hint" data-water-ui>REAL NAV &amp; LIST · LENS TRACKS THE CURRENT ITEM</p>`,

  what: `<p>A real <code>&lt;nav&gt;</code> and ordered list that keeps its authored links exactly as written. On mount the library appends a decorative water lens to the pool and measures the current item — the element carrying <code>aria-current="page"</code>, or else the last list item — writing <code>--wf-crumb-x</code> and <code>--wf-crumb-w</code> in pixels so the lens sits behind that item. Like Card, Breadcrumb is display-only: it holds its pool at a steady 44% and never intercepts clicks, so its links navigate normally. It re-measures on resize, scroll and layout changes (fonts, content, theme swaps).</p>`,

  useFor: [
    'Showing the current page\'s place in a hierarchy with real links back up the trail.',
    'Docs, store and dashboard headers that need a water highlight on the current crumb.',
  ],
  notFor: [
    'Moving between sibling views inside one page — use Tabs (04) or Bottom tab bar (38).',
    'Long sequences of page links — use Pagination (35).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;nav data-water="breadcrumb" aria-label="Breadcrumb"&gt;</code> wrapping an <code>&lt;ol&gt;</code> of trail items. Every item except the last is an <code>&lt;a href&gt;</code>; the last item carries <code>aria-current="page"</code> (or is the final <code>&lt;li&gt;</code>, which is treated as current). Name the nav with <code>aria-label</code> or <code>aria-labelledby</code>. The lens is generated as <code>span.wf-breadcrumb__lens</code> (<code>aria-hidden</code>, <code>data-water-ui</code>) inside the pool.' },
    { term: 'Lens &amp; geometry', html: 'The current item\'s box is measured relative to the pool; <code>--wf-crumb-x</code> (left offset) and <code>--wf-crumb-w</code> (width) position a 32 px rounded lens behind it. The lens is <code>pointer-events: none</code> and sits below the text, so links stay fully clickable. Measurements refresh on <code>ResizeObserver</code>, window resize, scrolling and <code>document.fonts.ready</code>.' },
    { term: 'Fill &amp; state', html: '<code>--wf-fill</code> is a constant <code>0.44</code> — the pool settles still at 44%, like Card. <code>data-water-state="ready"</code> is written to the nav and pool on mount; the pool carries the standard shader kind <code>breadcrumb</code>.' },
    { term: 'Events &amp; API', html: 'Breadcrumb has no mutable state and emits no <code>waterflow:*</code> events: links are native anchors and the browser handles them. <code>Waterflow.setState</code> and <code>Waterflow.getState</code> throw by design (<code>Waterflow.setState: breadcrumb has no state — follow its links</code>). The instance member <code>refresh()</code> re-measures the lens when content changes outside a resize.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<nav class="wf-breadcrumb" data-water="breadcrumb" aria-label="Breadcrumb trail">
  <ol class="wf-breadcrumb__list">
    <li><a href="/docs/">Docs</a></li>
    <li><a href="/docs/api/">API</a></li>
    <li><span aria-current="page">Breadcrumb sample</span></li>
  </ol>
</nav>`,
    },
    {
      label: 'Mount &amp; refresh',
      code: `const wf = Waterflow.init({ root: '#page' });
const trail = document.getElementById('tide-breadcrumb');

// Links are native anchors — the library never prevents their default.
trail.addEventListener('click', (event) => {
  console.log('following', event.target.closest('a')?.getAttribute('href'));
});

// If the current crumb changes after mount, re-measure the lens:
wf.refresh();`,
    },
  ],

  api: [
    ['setState(trail, …) / getState(trail)', 'Not applicable — Breadcrumb is display-only and throws <code>Waterflow.setState: breadcrumb has no state — follow its links</code> (and the matching <code>getState</code> error).'],
    ['waterflow:input / waterflow:state', 'None — Breadcrumb emits no custom events; its anchors navigate natively.'],
    ['refresh()', 'Re-measures the lens position and width after content, font or layout changes (also automatic on resize and scroll).'],
  ],

  a11y: [
    'A real <code>&lt;nav&gt;</code> landmark named by <code>aria-label</code> contains a real ordered list of links; assistive tech announces the trail structure and link count natively.',
    'The current page item carries <code>aria-current="page"</code>; separators are CSS <code>::before</code> glyphs (<code>›</code>) that are not duplicated in the accessibility tree.',
    'The lens is <code>aria-hidden="true"</code> and <code>pointer-events: none</code>, so it never intercepts clicks or adds noise; visible text still meets contrast against the 64% scrim.',
    'Each link has a 32 px minimum target height and receives a 3 px <code>--wf-focus</code> outline with an ink halo on <code>:focus-visible</code>.',
    'The trail wraps onto multiple lines on narrow screens rather than overflowing; the lens follows the single current item on whichever line it lands.',
    'Without JavaScript the authored nav, list and links are already complete and visible; destroy removes only the generated lens and the pool wrapper.',
  ],
};
