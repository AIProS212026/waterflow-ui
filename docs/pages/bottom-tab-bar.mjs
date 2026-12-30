export default {
  live: `<h3 class="kit-card__title" id="bottom-tab-bar-card-title">Bottom tab bar</h3>
<p class="kit-card__label" id="bottomtabs-label">Primary destinations</p>
<nav class="wf-bottomtabs" id="tide-bottomtabs" data-water="bottomtabs" role="tablist" aria-label="Primary destinations" aria-orientation="horizontal" aria-describedby="bottomtabs-hint">
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="guide" href="/docs/" aria-selected="true" tabindex="0"><span class="wf-bottomtabs__icon" aria-hidden="true">◈</span><span class="wf-bottomtabs__label">Guide</span></a>
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="api" href="/docs/api/" aria-selected="false" tabindex="-1"><span class="wf-bottomtabs__icon" aria-hidden="true">⌘</span><span class="wf-bottomtabs__label">API</span></a>
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="themes" href="/docs/themes/" aria-selected="false" tabindex="-1"><span class="wf-bottomtabs__icon" aria-hidden="true">◐</span><span class="wf-bottomtabs__label">Themes</span></a>
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="demo" href="/" aria-selected="false" tabindex="-1"><span class="wf-bottomtabs__icon" aria-hidden="true">◎</span><span class="wf-bottomtabs__label">Demo</span></a>
</nav>
<output class="kit-card__readout" id="bottomtabs-readout" data-water-ui>ACTIVE · GUIDE · 0%</output>
<p class="kit-card__hint" id="bottomtabs-hint" data-water-ui>ARROWS SWITCH TABS · ENTER FOLLOWS THE LINK · FIXED TO THE THUMB ZONE</p>`,

  what: `<p>A bottom tab bar that sits in the thumb zone. The nav is a real <code>role="tablist"</code> of anchors (or buttons) with <code>data-water-tab</code> identifiers; each tab is a real link, so a click selects the tab and then lets the browser follow its <code>href</code>. On mount the library fixes the pool near the bottom edge with a safe-area inset, sets <code>aria-orientation="horizontal"</code>, keeps <code>aria-selected</code> and roving <code>tabindex</code> in sync, and appends a thin glowing lens that slides under the active tab. Focused inside the tablist, <kbd>ArrowLeft</kbd>/<kbd>ArrowRight</kbd> cycle tabs, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends and focus follows; the pool itself holds a resting fill of 0% — the lens is the indicator.</p>`,

  useFor: [
    'Primary mobile navigation with three to five destinations reachable by thumb.',
    'App shells where the bar should stay fixed above the safe-area inset while content scrolls.',
  ],
  notFor: [
    'Switching panels inside one page without navigation — use Tabs (04).',
    'Long trails of hierarchy — use Breadcrumb (34) or Pagination (35).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;nav data-water="bottomtabs" role="tablist" aria-label="Primary destinations"&gt;</code> containing <code>&lt;a class="wf-bottomtabs__tab" role="tab" data-water-tab="guide" href="…"&gt;</code> items (buttons without <code>href</code> also work). Each tab holds a decorative <code>.wf-bottomtabs__icon</code> and a <code>.wf-bottomtabs__label</code>. The tab\'s identifier is its <code>data-water-tab</code> (falling back to id, or <code>tab-N</code>); the initially selected tab is the one with <code>aria-selected="true"</code>, else the first.' },
    { term: 'Fixed placement &amp; lens', html: 'The pool is <code>position: fixed</code>, centred with <code>width: min(calc(100% − 24px), 460px)</code> and placed <code>calc(max(12px, env(safe-area-inset-bottom)) + var(--wf-bottom-inset, 0px) + 8px)</code> from the bottom, so it clears the phone\'s home indicator; set <code>--wf-bottom-inset</code> to reserve space for a bottom dock (the demo shell binds it to its theme dock/toast height). A decorative <code>span.wf-bottomtabs__lens</code> is appended to the pool and positioned with <code>--wf-bt-x</code>/<code>--wf-bt-w</code>; the active icon inverts. <code>--wf-fill</code> stays at 0.' },
    { term: 'Pointer &amp; keyboard', html: 'Clicking a tab selects it (unless <code>aria-disabled="true"</code>, which cancels the click) and does not prevent the default on enabled links, so navigation happens normally; the selection is rendered before the browser leaves. With focus in the tablist, <kbd>ArrowRight</kbd> and <kbd>ArrowLeft</kbd> cycle with wrap-around, <kbd>Home</kbd>/<kbd>End</kbd> go to the first/last tab, and focus moves to the newly selected tab. Other keys are untouched.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'selected\', index, tabId, href, panelId, total, percent: 0, source }</code> bubbles on every change — <code>href</code> and <code>panelId</code> come from the tab\'s <code>href</code> and <code>aria-controls</code> (or <code>null</code>). <code>Waterflow.setState(nav, 2)</code> accepts a zero-based index or digit string, a tab element, tab id, element id, label (case-insensitive) or href; unknown input throws. <code>Waterflow.getState(nav)</code> returns the zero-based active index.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<nav data-water="bottomtabs" role="tablist" aria-label="Primary destinations">
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="guide" href="/docs/" aria-selected="true">
    <span class="wf-bottomtabs__icon" aria-hidden="true">◈</span>
    <span class="wf-bottomtabs__label">Guide</span>
  </a>
  <a class="wf-bottomtabs__tab" role="tab" data-water-tab="api" href="/docs/api/" aria-selected="false">
    <span class="wf-bottomtabs__icon" aria-hidden="true">⌘</span>
    <span class="wf-bottomtabs__label">API</span>
  </a>
  <!-- … themes, demo … -->
</nav>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const bar = document.getElementById('tide-bottomtabs');

bar.addEventListener('waterflow:state', (event) => {
  const { index, tabId, href, total, source } = event.detail;
  console.log(index, tabId, href); // 1, 'api', '/docs/api/'
});

wf.setState(bar, 'themes'); // by tab id, label or href
wf.getState(bar);           // 2`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'selected\', index, tabId, href, panelId, total, percent: 0, source }</code> bubbles from the nav on click, keyboard selection and <code>setState</code>; <code>source</code> is <code>pointer</code>, <code>keyboard</code> or <code>api</code>.'],
    ['<code>Waterflow.setState(nav, …)</code>', 'A zero-based index or digit string, a tab element, tab id, element id, label (case-insensitive) or href; unknown input throws <code>Waterflow.setState: unknown bottomtabs tab "…"</code> or an index-range error. Selecting through the API never navigates.'],
    ['<code>Waterflow.getState(nav)</code>', 'The zero-based active tab index.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'bottomtabs\'</code>, the active <code>index</code>, <code>tabId</code> and <code>href</code>; the pool entry carries the kind and its resting fill of 0.'],
  ],

  a11y: [
    'The bar is a real <code>&lt;nav&gt;</code> with <code>role="tablist"</code> and a name (<code>aria-label</code>); each tab is a real link or button with <code>role="tab"</code>, <code>aria-selected</code>, its visible label and a decorative <code>aria-hidden</code> icon, so assistive tech reads destinations naturally and the links can be followed, copied or opened in a new tab.',
    'Roving <code>tabindex</code> keeps one tab stop in the bar; <kbd>ArrowLeft</kbd>/<kbd>ArrowRight</kbd> cycle with wrap-around, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends, and focus moves with selection. Focus rings are 3 px <code>--wf-focus</code> with an ink halo on the tab.',
    'The active tab is marked by <code>aria-selected="true"</code>, a tinted pill, an inverted icon and the sliding lens — never by colour alone. The lens is <code>aria-hidden</code> and <code>pointer-events: none</code>.',
    'The bar sits in the thumb zone above the safe-area inset with 48 px minimum tab height, clears the demo toast dock through <code>--wf-bottom-inset</code> (set by the demo shell; the library default is 0px), and stays centred and within 12 px gutters on a 390 px phone.',
    'Disabled tabs use <code>aria-disabled="true"</code> and cancel clicks; the readout and events report the active label, index and destination.',
    'Without JavaScript the nav is a plain row of real links, fully visible and usable; destroy restores <code>aria-selected</code>, <code>tabindex</code> and <code>aria-disabled</code> on every tab, removes the lens and the pool, and removes the <code>aria-orientation</code> attribute if it was generated.',
  ],
};
