export default {
  live: `<h3 class="kit-card__title" id="table-of-contents-card-title">Table of contents</h3>
<p class="kit-card__label" id="toc-label">On this page</p>
<nav class="wf-toc" id="tide-toc" data-water="toc" aria-label="Sample sections">
  <a href="#tide-toc-overview" aria-current="location">Overview</a>
  <a href="#tide-toc-currents">Currents</a>
  <a href="#tide-toc-shelter">Shelter</a>
  <a href="#tide-toc-marks">Marks</a>
</nav>
<div class="kit-toc-targets">
  <h4 id="tide-toc-overview">Overview</h4>
  <p>Four real anchor links sit in one water pool, with a lens that follows the active section.</p>
  <h4 id="tide-toc-currents">Currents</h4>
  <p>Scrolling through these headings lets the IntersectionObserver move the active link automatically.</p>
  <h4 id="tide-toc-shelter">Shelter</h4>
  <p>Arrow keys move between links and focus follows; Enter follows the real anchor normally.</p>
  <h4 id="tide-toc-marks">Marks</h4>
  <p>The active link carries aria-current="location", and the pool fill steps from 24% to 84% across the list.</p>
</div>
<output class="kit-card__readout" id="toc-readout" data-water-ui>ACTIVE · OVERVIEW · 1 / 4</output>
<p class="kit-card__hint" id="toc-hint" data-water-ui>ARROWS MOVE · HOME / END JUMP · SCROLL TRACKS THE ACTIVE SECTION</p>`,

  what: `<p>An in-page table of contents: a real <code>&lt;nav&gt;</code> of anchors pointing at real section ids. On mount the library pairs every <code>href="#…"</code> with its target element, appends a decorative lens span to the pool and marks the active link with <code>aria-current="location"</code>. Clicking a link selects it before the browser scrolls normally; with focus in the nav, <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> wrap through the links and <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends while focus follows. An <code>IntersectionObserver</code> watches the target sections inside a narrow reading band and selects the most visible one, so scrolling updates the lens without a scroll listener. The pool fill is derived from the active position — <code>24% + 60% × index/(n−1)</code> — and the lens geometry is written as <code>--wf-toc-x/-y/-w/-h</code> on the pool.</p>`,

  useFor: [
    'Long documentation, guide and article pages with four to twelve real sections.',
    'Mobile reading layouts where a compact linked list beats a sticky sidebar.',
  ],
  notFor: [
    'Primary site navigation between pages — use Tabs (04) or Breadcrumb (34).',
    'Wizard progress through a task — use Stepper (36).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;nav data-water="toc" class="wf-toc" aria-label="On this page"&gt;</code> containing <code>&lt;a href="#section-id"&gt;</code> links. Links whose target id does not exist are ignored. Author <code>aria-current="location"</code> on one link to pick the starting section; otherwise the first linked section starts active.' },
    { term: 'Lens &amp; pool geometry', html: 'A decorative <code>span.wf-toc__lens</code> (<code>aria-hidden</code>, <code>data-water-ui</code>) is appended to the pool. Its box comes from <code>--wf-toc-x</code>, <code>--wf-toc-y</code>, <code>--wf-toc-w</code> and <code>--wf-toc-h</code>, written in pixels; the pool\'s focus point tracks the active link center so WebGL ripples originate there.' },
    { term: 'Scroll tracking', html: 'An <code>IntersectionObserver</code> with <code>rootMargin: -18% 0px -62% 0px</code> and thresholds <code>[0, 0.05, 0.2, 0.5, 0.8]</code> stores the largest visible ratio per target and selects the strongest one. Observer changes dispatch with <code>source: \'observer\'</code>; pointer clicks use <code>pointer</code>, keyboard uses <code>keyboard</code> and the API uses <code>api</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'active\', index, id, label, href, total, percent, source }</code> bubbles from the nav on every change. <code>Waterflow.setState(nav, …)</code> accepts a zero-based index, digit string, link element, target element or descendant, id, <code>#id</code>, href or label (case-insensitive); unknown input throws <code>Waterflow.setState: unknown toc section "…"</code>. <code>getState</code> returns the active index.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<nav class="wf-toc" data-water="toc" aria-label="On this page">
  <a href="#overview" aria-current="location">Overview</a>
  <a href="#options">Options</a>
  <a href="#api">API</a>
  <a href="#accessibility">Accessibility</a>
</nav>

<section id="overview"><h2>Overview</h2>…</section>
<section id="options"><h2>Options</h2>…</section>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const toc = document.querySelector('[data-water="toc"]');

toc.addEventListener('waterflow:state', (event) => {
  const { index, id, percent, source } = event.detail;
  console.log(index, id, percent, source);
});

wf.setState(toc, 'api');   // by target id, label, href or index
wf.getState(toc);          // 2`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'active\', index, id, label, href, total, percent, source }</code> bubbles from the nav when the active section changes by pointer, keyboard, observer or API.'],
    ['<code>Waterflow.setState(nav, …)</code>', 'A zero-based index or digit string, a link element, a target element or descendant, a section id, <code>#id</code>, href or label (case-insensitive). Unknown input throws <code>Waterflow.setState: unknown toc section "…"</code>; an out-of-range index throws an index error.'],
    ['<code>Waterflow.getState(nav)</code>', 'The zero-based active section index.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'toc\'</code>, <code>state: \'active\'</code>, <code>active</code>, <code>total</code>, <code>activeId</code>, <code>activeLabel</code>, <code>percent</code>, <code>focus</code> and <code>focusY</code>.'],
  ],

  a11y: [
    'The component is a real <code>&lt;nav&gt;</code> with an accessible name and real anchor links to real section ids, so it works as a plain in-page index without JavaScript.',
    'The active link is marked with <code>aria-current="location"</code>; the lens is a decorative <code>aria-hidden</code>, <code>pointer-events: none</code> span inside the pool and never carries meaning alone.',
    'Each link is at least 44 px tall for touch; links wrap naturally on narrow screens and stay inside the card width at 390 px.',
    'Keyboard: <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> move with wrap-around, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends, and focus follows the selection. Links use a 3 px <code>--wf-focus</code> outline with an ink halo.',
    'The observer is disconnected and the generated lens is removed on destroy; original <code>aria-current</code> attributes on every link are restored, so the authored DOM matches byte for byte.',
  ],
};
