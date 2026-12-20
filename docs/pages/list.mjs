export default {
  live: `<h3 class="kit-card__title" id="list-card-title">List</h3>
<p class="kit-card__label" id="list-label">Buoy watch · three stations</p>
<ul class="wf-list" id="tide-list" data-water="list" role="list" aria-labelledby="list-label">
  <li class="wf-list__item">
    <a class="wf-list__row" href="#live-sample" data-water-row data-water-value="north" aria-current="true">
      <span class="wf-list__title">North mole light</span>
      <span class="wf-list__trail">Fl(2) 8s · 14 m</span>
    </a>
  </li>
  <li class="wf-list__item">
    <button type="button" class="wf-list__row" data-water-row data-water-value="east" aria-pressed="false">
      <span class="wf-list__title">East channel buoy</span>
      <span class="wf-list__trail">Q(9) 15s · 6 m</span>
    </button>
  </li>
  <li class="wf-list__item">
    <button type="button" class="wf-list__row" data-water-row data-water-value="south" aria-pressed="false">
      <span class="wf-list__title">South reef cardinals</span>
      <span class="wf-list__trail">VQ(3) 5s · 8 m</span>
    </button>
  </li>
</ul>
<output class="kit-card__readout" id="list-readout" data-water-ui>SELECTED · NORTH MOLE LIGHT</output>
<p class="kit-card__hint" id="list-hint" data-water-ui>ARROWS MOVE THE LENS · LINKS NAVIGATE · SETSTATE SELECTS A ROW</p>`,

  what: `<p>A semantic list of interactive rows inside one water pool. The host carries <code>data-water="list"</code> and the <code>wf-list</code> class — typically a real <code>&lt;ul role="list"&gt;</code> of <code>&lt;li&gt;</code> items — and each row is a real <code>&lt;a href&gt;</code>, <code>&lt;button&gt;</code> or element with <code>role="link" | "button"</code>, marked <code>.wf-list__row</code> or <code>[data-water-row]</code>. On mount the library appends a lens element (decorative, <code>aria-hidden</code>) to the pool and paints the initial selection from the first row that already carries <code>aria-current="true" | "page" | "location"</code>, <code>aria-pressed="true"</code> or <code>data-water-selected</code>. Pointer movement and keyboard focus move the row lens over the hovered or focused row and feed its vertical centre to the shader; the pool holds a 44% fill. Clicking a row selects it: links are marked <code>aria-current="true"</code>, buttons are marked <code>aria-pressed="true"</code>, the chosen row also gets <code>data-water-selected</code>, and an event lifts the pool. Links are never intercepted — a click selects the row and then navigates normally. Arrow Down, Arrow Up, Home and End move focus between rows.</p>`,

  useFor: [
    'Navigation or pick lists where each row is a real link or button and the current item should wear a water lens.',
    'Compact option lists, mailbox rows or track lists where rows carry trailing meta such as counts or durations.',
  ],
  notFor: [
    'A single choice among many in a form — use Radios (08) or Select (12).',
    'Hierarchical trees or multi-level navigation — use Tree view (37).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;ul class="wf-list" data-water="list" role="list"&gt;</code> with <code>&lt;li class="wf-list__item"&gt;</code> items holding an <code>a.wf-list__row[href]</code> or <code>button.wf-list__row</code>; add <code>data-water-row</code> if you prefer the attribute hook, and <code>data-water-value</code> to give a row an API value. The row label is read from <code>.wf-list__title</code> when present (else the whole row text); trailing meta lives in <code>.wf-list__trail</code>.' },
    { term: 'Selection', html: 'Initial selection is read from authored <code>aria-current</code> (true / page / location), <code>aria-pressed="true"</code> or <code>data-water-selected</code>. On select, link rows get <code>aria-current="true"</code>, button rows get <code>aria-pressed="true"</code>, and the selected row carries <code>data-water-selected</code>; the control and pool mirror <code>data-water-state="selected"</code>.' },
    { term: 'Lens &amp; hover water', html: 'List is hoverable. A pointer over a row or focus inside it moves the lens (CSS fallback positions <code>.wf-list__lens</code> from <code>--wf-lens-x/y/w/h</code>) and the shader draws a bright band at the row\'s height; a selection pulse stamps a ripple at the lens.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'selected\' | \'cleared\', index, value, href, label, selected, previous, percent, source }</code> bubbles from the control. <code>setState(list, index | value | label | href | element | null)</code>; <code>getState</code> returns the selected index or <code>-1</code>. Not-found input throws <code>Waterflow.setState: list state must be a row index, value, label, href, element or null</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<ul class="wf-list" data-water="list" role="list" aria-label="Buoy watch">
  <li class="wf-list__item">
    <a class="wf-list__row" href="/stations/north" data-water-value="north" aria-current="true">
      <span>North mole light</span>
      <span class="wf-list__trail">Fl(2) 8s · 14 m</span>
    </a>
  </li>
  <li class="wf-list__item">
    <button type="button" class="wf-list__row" data-water-value="east" aria-pressed="false">
      <span>East channel buoy</span>
      <span class="wf-list__trail">Q(9) 15s · 6 m</span>
    </button>
  </li>
</ul>`,
    },
    {
      label: 'Select &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const list = document.querySelector('[data-water="list"]');

list.addEventListener('waterflow:state', (event) => {
  const { state, index, value, label, href } = event.detail;
  console.log(state, index, value, label, href);
});

wf.setState(list, 'east');  // selects by data-water-value
wf.getState(list);          // 1
wf.setState(list, 0);       // selects by index
wf.setState(list, null);    // clears the selection -> state 'cleared'`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'selected\' | \'cleared\', index, value, href, label, selected, previous, percent, source }</code> bubbles from the control on click, API calls and clearing. <code>value</code> comes from <code>data-water-value</code>, falling back to the row label.'],
    ['<code>Waterflow.setState(list, state)</code>', 'A row index, <code>data-water-value</code>, label, href, row element (or its <code>li</code>), or <code>null</code> / <code>\'none\'</code> to clear. Unknown input throws <code>Waterflow.setState: list state must be a row index, value, label, href, element or null</code>; a bad index throws <code>Waterflow.setState: list index must be an integer from 0 to N-1</code>.'],
    ['<code>Waterflow.getState(list)</code>', 'The selected row\'s zero-based index, or <code>-1</code> when nothing is selected.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'list\'</code>, <code>state</code>, <code>selectedIndex</code>, <code>selectedLabel</code>, <code>href</code>, <code>rows</code>, <code>activeRow</code>, <code>percent: 0.44</code>, <code>focus</code> and <code>focusY</code>.'],
  ],

  a11y: [
    'The host keeps its real list semantics (<code>&lt;ul role="list"&gt;</code> with <code>&lt;li&gt;</code> items) and every row is a real link or button, so Enter, Space and browser link behaviour work without the library.',
    'Selection is exposed with <code>aria-current="true"</code> on links and <code>aria-pressed</code> on buttons — never colour alone; the lens is decorative <code>aria-hidden</code> and marked <code>data-water-ui</code>.',
    'Arrow Down and Arrow Up move focus to the next and previous row, Home and End to the first and last; focus rings use a 3 px <code>--wf-focus</code> outline with an ink halo.',
    'The pool sits at a 44% fill under a 62% ink scrim on a 24 px radius, keeping row text and trailing meta at or above 4.5:1 in all themes; rows are at least 48 px tall for touch.',
    'Destroy restores every authored row attribute (including <code>aria-current</code>, <code>aria-pressed</code> and <code>tabindex</code>) and removes the lens element exactly.',
  ],
};
