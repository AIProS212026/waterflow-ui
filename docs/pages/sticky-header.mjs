export default {
  live: `<h3 class="kit-card__title" id="sticky-header-card-title">Sticky header</h3>
<header class="wf-sticky-header" id="tide-sticky" data-water="sticky" data-water-threshold="16">
  <div class="wf-sticky-header__row">
    <p class="wf-sticky-header__title">Harbour forecast</p>
    <span class="wf-sticky-header__meta">Expanded · 22%</span>
  </div>
</header>
<output class="kit-card__readout" id="sticky-header-readout" data-water-ui>EXPANDED · 22% · THRESHOLD 16 PX</output>
<p class="kit-card__hint" id="sticky-header-hint" data-water-ui>SCROLL PAST THE THRESHOLD · CONDENSES TO 86%</p>`,

  what: `<p>A real <code>&lt;header&gt;</code> (a <code>&lt;nav&gt;</code> or <code>&lt;div&gt;</code> also works) wrapped in a pool that is <code>position: sticky; top: 0</code>, so it clings to the top of the viewport while its containing block scrolls past. The library watches <code>window.scrollY</code> on passive <code>scroll</code> and <code>resize</code> listeners batched through <code>requestAnimationFrame</code>: below <code>data-water-threshold</code> (24 px by default) the header is <code>expanded</code> at a shallow 22% fill; once the page scrolls past the threshold it switches to <code>condensed</code> at 86%, sets <code>data-water-condensed</code> on the control and lifts the pool with a wave. <code>waterflow:state</code> reports each transition with the scroll offset and threshold, and <code>setState</code> can drive either state directly.</p>`,

  useFor: [
    'A page-level header, forecast bar or filter bar that should stay in reach while the reader scrolls a long document.',
    'Any layout where the header should visibly tighten once the reader has left the top of the page — expanded at rest, condensed on scroll.',
  ],
  notFor: [
    'In-page section navigation with active highlighting — use Table of contents (40) or Tabs (04).',
    'A floating action button pinned to a corner — use Back to top (62) or a fixed Bottom tab bar (38).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;header class="wf-sticky-header" data-water="sticky"&gt;</code> — the host may be a <code>&lt;header&gt;</code>, <code>&lt;nav&gt;</code> or <code>&lt;div&gt;</code> with any children you like (the sample uses <code>.wf-sticky-header__row</code>, <code>.wf-sticky-header__title</code> and <code>.wf-sticky-header__meta</code>). The library wraps it in a full-width 24 px pool; author <code>position: sticky; top: 0</code> on the pool comes from the library, so place the header inside the container whose scroll should carry it.' },
    { term: 'Threshold &amp; states', html: '<code>data-water-threshold="24"</code> sets the scroll distance in pixels (default 24, <code>0</code> condenses immediately, negatives are ignored). <code>data-water-state</code> is <code>expanded</code> or <code>condensed</code> on the control and pool; a condensed header also carries the empty <code>data-water-condensed</code> attribute. Fill is <code>0.22</code> expanded and <code>0.86</code> condensed.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'expanded\' | \'condensed\', condensed, top, threshold, percent, source }</code> bubbles from the header when the state flips (<code>source</code> is <code>scroll</code>, <code>resize</code> or <code>api</code>). <code>setState(header, true | false | \'condensed\' | \'expanded\')</code>; <code>getState(header)</code> returns <code>\'expanded\'</code> or <code>\'condensed\'</code>.' },
    { term: 'Scrim &amp; themes', html: 'A 66% ink scrim over the 24 px pool keeps header text readable in all eight themes; the condensed meta line switches to the theme highlight colour. The pool, fill, scrim and text follow <code>data-water-theme</code> without re-mounting.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<header class="wf-sticky-header" data-water="sticky" data-water-threshold="24">
  <div class="wf-sticky-header__row">
    <p class="wf-sticky-header__title">Harbour forecast</p>
    <span class="wf-sticky-header__meta">Expanded · 22%</span>
  </div>
</header>`,
    },
    {
      label: 'Drive &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const header = document.querySelector('[data-water="sticky"]');

wf.setState(header, 'condensed');  // or true
wf.getState(header);               // 'condensed'
wf.setState(header, 'expanded');   // or false

header.addEventListener('waterflow:state', (event) => {
  const { state, condensed, top, threshold, percent } = event.detail;
  console.log(state, condensed, top, threshold, percent);
});`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'expanded\' | \'condensed\', condensed, top, threshold, percent, source }</code> bubbles from the header when the state changes from scroll, resize or API.'],
    ['<code>setState(header, true | false | \'condensed\' | \'expanded\')</code>', 'Condenses or expands the header directly; anything else throws <code>Waterflow.setState: sticky header state must be true, false, "expanded" or "condensed"</code>.'],
    ['<code>getState(header)</code>', '<code>\'expanded\'</code> or <code>\'condensed\'</code>.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'sticky\'</code>, <code>state</code>, <code>condensed</code>, <code>threshold</code>, <code>top</code>, <code>percent</code> and <code>focus</code>.'],
  ],

  a11y: [
    'The host stays a real <code>&lt;header&gt;</code> (or the landmark you authored) with its own heading and content; the pool wrapper only adds <code>aria-hidden</code> decoration, so document outline and landmark semantics are unchanged.',
    'Sticky positioning does not trap focus or change tab order; the header is not itself interactive, so it never adds a tab stop.',
    'State changes are announced in the event payload and reflected on <code>data-water-state</code>; the visual difference is fill depth plus the <code>data-water-condensed</code> hook, never colour alone.',
    'Scroll work is passive and rAF-batched, and both the position and the fill keep 4.5:1 text contrast under the 66% ink scrim in every theme.',
    'Destroy cancels the pending frame, removes the window listeners and restores the authored attributes on the header.',
  ],
};
