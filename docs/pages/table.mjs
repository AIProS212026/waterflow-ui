export default {
  live: `<h3 class="kit-card__title" id="table-card-title">Table</h3>
<table class="kit-table" id="tide-table" data-water="table">
  <caption class="kit-table__caption">Tide heights by day</caption>
  <thead>
    <tr>
      <th scope="col" aria-sort="none"><button type="button" class="kit-table__sort" data-water-sort="text">Day</button></th>
      <th scope="col" aria-sort="none"><button type="button" class="kit-table__sort" data-water-sort="date">Date</button></th>
      <th scope="col" aria-sort="none"><button type="button" class="kit-table__sort" data-water-sort="number">Height (m)</button></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Mon</td><td>2026-12-21</td><td>2.8</td></tr>
    <tr><td>Thu</td><td>2026-12-24</td><td>1.9</td></tr>
    <tr><td>Tue</td><td>2026-12-22</td><td>2.4</td></tr>
    <tr><td>Fri</td><td>2026-12-25</td><td>1.6</td></tr>
    <tr><td>Wed</td><td>2026-12-23</td><td>2.1</td></tr>
  </tbody>
</table>
<output class="kit-card__readout" id="table-readout" data-water-ui>5 ROWS · NOT SORTED</output>
<p class="kit-card__hint" data-water-ui>TAP A HEADER TO SORT · HOVER A ROW TO BEND THE LENS</p>`,

  what: `<p>A real <code>&lt;table data-water="table"&gt;</code> inside a focusable horizontal scroll region. Header buttons you author with <code>data-water-sort</code> sort the real <code>tbody</code> rows in place — text, numbers or dates — toggle <code>aria-sort</code> on the header cells, announce the result in a polite live region and fire <code>waterflow:sort</code>. Hovering or focusing a row slides a lens of light down the table.</p>`,

  useFor: [
    'Small readable datasets — tide tables, price lists, schedules — that should stay real tables for screen readers and copy-paste.',
    'Tables that need column sorting with clear visual and announced state, including on a narrow phone (the table scrolls sideways inside its own region).',
  ],
  notFor: [
    'Interactive grids with cell editing or row selection — that needs a dedicated data grid; this Table only sorts rows.',
    'Layout tables — use ordinary CSS grid or flex layout instead.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;table data-water="table"&gt;</code> with a <code>&lt;caption&gt;</code> (or <code>aria-label</code>) naming it. In <code>&lt;thead&gt;</code>, a sortable header holds a real <code>&lt;button type="button" data-water-sort="text | number | date"&gt;</code>; the header cell gets <code>aria-sort</code> managed by the library. Non-sortable headers are left untouched. The library wraps the table in <code>.wf-table__scroller</code> — <code>role="region"</code>, <code>tabindex="0"</code>, named from the caption (falling back to <code>aria-label</code> or “Data table”).' },
    { term: 'Sorting', html: 'Clicking or pressing a sort button toggles that column: first press <code>ascending</code>, next <code>descending</code>, then back to <code>ascending</code>; sortable sibling headers reset to <code>aria-sort="none"</code>. Numbers strip currency, units and commas before parsing; dates use <code>Date.parse</code>; text uses locale comparison with numeric collation. Unparseable numeric/date cells sort after valid ones, and equal keys keep their original row order in both directions.' },
    { term: 'Visuals &amp; state', html: '<code>--wf-fill</code> is a constant <code>0.34</code>. <code>data-water-state</code> starts <code>ready</code> and becomes <code>sorted</code> after a sort. CSS draws ▲ / ▼ / ↕ glyphs from <code>aria-sort</code>. Rows are at least 44 px tall, header buttons at least 44 × 44 px, and the table has a 460 px minimum width inside the scroller so columns never collapse on a phone.' },
    { term: 'Announcement &amp; events', html: 'Each sort updates the polite live region with “Sorted by <em>Column</em>, <em>direction</em>.” and emits <code>waterflow:sort</code> from the table with <code>{ column, index, direction, rows }</code>. There is no <code>setState</code>/<code>getState</code> — sorting happens through the real header buttons.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<table data-water="table" aria-label="Tide heights">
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
</table>`,
    },
    {
      label: 'Listen for sorts',
      code: `const wf = Waterflow.init({ root: '#page' });
const table = document.getElementById('tide-table');

table.addEventListener('waterflow:sort', (event) => {
  const { column, index, direction, rows } = event.detail;
  console.log(column, index, direction, rows); // 'Height (m)', 2, 'descending', 5
});`,
    },
  ],

  api: [
    ['waterflow:sort', 'Bubbles from the table with <code>{ column, index, direction, rows }</code> after each sort.'],
    ['setState(table, …)', 'Not supported — throws <code>Waterflow.setState: table has no state — sort with its header buttons</code>.'],
    ['getState(table)', 'Not supported — throws the matching <code>getState</code> error; read <code>aria-sort</code> and the rows directly.'],
    ['debug() control entry', 'Exposes <code>rows</code>, <code>headers</code>, <code>activeRow</code>, <code>sortColumn</code>, <code>sortDirection</code> and <code>percent</code> (<code>0.34</code>).'],
  ],

  a11y: [
    'Real <code>&lt;table&gt;</code> semantics: <code>&lt;caption&gt;</code>, <code>scope="col"</code> headers and real cells; the library only moves existing <code>&lt;tr&gt;</code> nodes, it never rebuilds cells as divs.',
    'Sortable headers are real buttons with visible labels and 44 × 44 px hit areas; <code>aria-sort</code> lives on the <code>&lt;th&gt;</code> and flips between <code>ascending</code>, <code>descending</code> and <code>none</code>, paired with a visible arrow glyph.',
    'Every sort is announced politely (“Sorted by Height, descending”) so screen-reader users hear the new order.',
    'The wrapper is a keyboard-focusable region with a name, so horizontal scrolling works with the keyboard; focus rings are 3 px <code>--wf-focus</code> with an ink halo.',
    'The row lens is decorative and follows pointer hover and keyboard focus without changing focus order.',
    'Header and cell text is light on the dark tinted pool over a 62% ink scrim, at or above 4.5:1 in every theme and both renderers.',
    'Without JavaScript the authored table, caption and sort buttons remain plain visible HTML (buttons inert).',
  ],
};
