export default {
  live: `<h3 class="kit-card__title" id="pagination-card-title">Pagination</h3>
<p class="kit-card__label" id="pagination-label">Tide log pages</p>
<nav class="wf-pagination" id="tide-pagination" data-water="pagination" aria-label="Tide log pages" data-water-total="12" data-water-current="3" data-water-href="?page={page}" aria-describedby="pagination-hint">
  <a class="wf-pagination__arrow" data-water-page="prev" aria-label="Previous page" href="?page=2">‹</a>
  <ol class="wf-pagination__list">
    <li data-water-page="1"><a href="?page=1">1</a></li>
    <li data-water-page="2"><a href="?page=2">2</a></li>
    <li data-water-page="3"><a href="?page=3">3</a></li>
    <li data-water-page="4"><a href="?page=4">4</a></li>
    <li data-water-page="5"><a href="?page=5">5</a></li>
    <li data-water-page="6"><a href="?page=6">6</a></li>
    <li data-water-page="7"><a href="?page=7">7</a></li>
    <li data-water-page="8"><a href="?page=8">8</a></li>
    <li data-water-page="9"><a href="?page=9">9</a></li>
    <li data-water-page="10"><a href="?page=10">10</a></li>
    <li data-water-page="11"><a href="?page=11">11</a></li>
    <li data-water-page="12"><a href="?page=12">12</a></li>
  </ol>
  <a class="wf-pagination__arrow" data-water-page="next" aria-label="Next page" href="?page=4">›</a>
</nav>
<output class="kit-card__readout" id="pagination-readout" data-water-ui>PAGE 3 OF 12 · 31%</output>
<p class="kit-card__hint" id="pagination-hint" data-water-ui>ARROWS MOVE · ENTER FOLLOWS THE LINK · ELLIPSES FOR LONG RUNS</p>`,

  what: `<p>A real <code>&lt;nav&gt;</code> of page links with a sliding lens. The library collects every numeric <code>li[data-water-page]</code> and its anchor, plus optional prev/next arrows marked <code>data-water-page="prev"</code> and <code>"next"</code>. With more than seven pages it shows a compact window — first, last and the current page ±1 — hides the rest with the <code>hidden</code> attribute and inserts generated <code>aria-hidden</code> ellipsis gaps where numbers are skipped. The current page gets <code>aria-current="page"</code> and the only <code>tabindex="0"</code>; other links take <code>-1</code> and are reached with arrow keys. Hrefs are rewritten from <code>data-water-href</code> (default <code>?page={page}</code>), arrows are disabled at the ends, and the water lens slides behind the current page while the pool rises with its progress through the range.</p>`,

  useFor: [
    'Long result sets, logs and tables split across pages.',
    'Server-rendered lists where every page needs a real crawlable link.',
  ],
  notFor: [
    'Step-by-step forms — use Stepper (36).',
    'Small fixed sets of tabs within one page — use Tabs (04).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;nav data-water="pagination" aria-label="Pagination" data-water-total="12" data-water-current="3" data-water-href="?page={page}"&gt;</code> containing an <code>&lt;ol&gt;</code> whose items are <code>&lt;li data-water-page="N"&gt;&lt;a href="…"&gt;N&lt;/a&gt;&lt;/li&gt;</code>, plus optional prev/next anchors with <code>data-water-page="prev"</code> / <code>"next"</code>. The total comes from <code>data-water-total</code> (falling back to the number of items); the current page from <code>data-water-current</code> (default 1), clamped to 1–total.' },
    { term: 'Window &amp; ellipses', html: 'With total ≤ 7 every page is visible. Above that the visible set is first, last and current ±1; other items get <code>hidden</code> and generated <code>li.wf-pagination__gap[aria-hidden][data-water-ui]</code> elements containing a <code>span.wf-pagination__ellipsis</code> (<code>…</code>) are inserted before each jump. Every visible link\'s <code>href</code> is rewritten from <code>data-water-href</code> with <code>{page}</code> replaced. Prev/next arrows receive the target href, <code>aria-disabled="true"</code> and <code>tabindex="-1"</code> at the bounds.' },
    { term: 'Pointer, keyboard &amp; lens', html: 'Clicking an enabled link selects that page and lets the browser follow the href (real navigation); a disabled arrow cancels the click. With focus inside the nav, Left/Right select the previous/next page, <kbd>Home</kbd>/<kbd>End</kbd> the first/last, and focus moves to the new current link. The lens is positioned with <code>--wf-page-x</code>/<code>--wf-page-w</code>; roving <code>tabindex</code> keeps one tab stop. <code>--wf-fill = 0.18 + 0.74 × (current − 1) / (total − 1)</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'selected\', page, current, total, percent, source }</code> bubbles on every selection (<code>source</code> is <code>\'pointer\'</code>, <code>\'keyboard\'</code> or <code>\'api\'</code>). <code>Waterflow.setState(nav, 4)</code> accepts an integer or digit string from 1 to total and selects without navigating; anything else throws. <code>Waterflow.getState(nav)</code> returns the current page number.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<nav data-water="pagination" aria-label="Tide log pages"
     data-water-total="12" data-water-current="3" data-water-href="?page={page}">
  <a data-water-page="prev" aria-label="Previous page" href="?page=2">‹</a>
  <ol>
    <li data-water-page="1"><a href="?page=1">1</a></li>
    <li data-water-page="2"><a href="?page=2">2</a></li>
    <!-- … all twelve items … -->
  </ol>
  <a data-water-page="next" aria-label="Next page" href="?page=4">›</a>
</nav>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const pager = document.getElementById('tide-pagination');

pager.addEventListener('waterflow:state', (event) => {
  const { page, total, percent, source } = event.detail;
  console.log(page, total, percent, source); // 4, 12, 0.3818…, 'pointer'
});

wf.setState(pager, 6); // selects page 6 without navigating
wf.getState(pager);    // 6`,
    },
  ],

  api: [
    ['setState(nav, number | digitString)', 'Selects an integer page from 1 to the total, re-renders the window, moves the lens and emits <code>waterflow:state</code> without following the link. Anything else throws <code>Waterflow.setState: pagination page must be an integer from 1 to N</code>.'],
    ['getState(nav)', 'The current page number.'],
    ['waterflow:state', 'Bubbles on every page change with <code>{ state: \'selected\', page, current, total, percent, source }</code>.'],
  ],

  a11y: [
    'A real <code>&lt;nav&gt;</code> landmark with an accessible name wraps real anchors; the current page is marked <code>aria-current="page"</code> and every link keeps a real <code>href</code> so it can be opened, copied or crawled.',
    'Roving <code>tabindex</code> gives the nav one tab stop — the current page — and <kbd>ArrowLeft</kbd>, <kbd>ArrowRight</kbd>, <kbd>Home</kbd> and <kbd>End</kbd> change pages with focus following the new current link. Focus rings are 3 px <code>--wf-focus</code> with an ink halo.',
    'Generated ellipsis gaps are <code>aria-hidden="true"</code>; hidden page items use the native <code>hidden</code> attribute, so assistive tech only sees the visible window and never announces skipped numbers.',
    'Disabled prev/next arrows are marked <code>aria-disabled="true"</code>, removed from the tab order and ignore clicks; their dimming is backed by the disabled attribute, not colour alone.',
    'Links are at least 32 × 40 px targets inside a wrapping list so long ranges stay reachable on a phone; the readout states the page and total in words.',
    'Without JavaScript every page link and both arrows are plain anchors that work natively; destroy removes generated gaps, restores original hrefs, hidden states, <code>aria-current</code> and tabindex values, and drops the lens and pool.',
  ],
};
