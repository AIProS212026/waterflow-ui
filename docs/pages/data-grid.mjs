export default {
  live: `<h3 class="kit-card__title" id="data-grid-card-title">Data grid</h3>
<p class="kit-card__label" id="datagrid-label">Harbour gauge readings · select, sort and edit</p>
<table class="wf-datagrid" id="tide-grid" data-water="datagrid" aria-label="Harbour gauge readings">
  <caption>Harbour gauge readings</caption>
  <thead>
    <tr>
      <th scope="col" class="wf-datagrid__select"><input type="checkbox" data-water-grid-select data-water-grid-select-all aria-label="Select all rows" /></th>
      <th scope="col" data-water-sort="text"><button type="button">Station</button></th>
      <th scope="col" data-water-sort="number"><button type="button">Gauge (m)</button></th>
      <th scope="col">Tide</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select North mole" /></td>
      <td contenteditable="true">North mole</td>
      <td>3.42</td>
      <td>Rising</td>
    </tr>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select East channel" /></td>
      <td contenteditable="true">East channel</td>
      <td>2.87</td>
      <td>Falling</td>
    </tr>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select South reef" /></td>
      <td contenteditable="true">South reef</td>
      <td>1.94</td>
      <td>Rising</td>
    </tr>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select West jetty" /></td>
      <td contenteditable="true">West jetty</td>
      <td>2.15</td>
      <td>Slack</td>
    </tr>
  </tbody>
</table>
<output class="kit-card__readout" id="datagrid-readout" data-water-ui>0 OF 4 ROWS SELECTED · READY</output>
<p class="kit-card__hint" id="datagrid-hint" data-water-ui>ARROWS MOVE BETWEEN CELLS · SPACE TOGGLES A ROW · EDIT A CELL AND PRESS ENTER</p>`,

  what: `<p>An editable, selectable grid built over the Table sort engine. The host is a real <code>&lt;table data-water="datagrid"&gt;</code> with a caption or <code>aria-label</code>, a header row and body rows. On mount the library wraps the table in a focusable, horizontally scrollable region (<code>role="region"</code>, <code>tabindex="0"</code>, labelled with the caption), promotes the table to <code>role="grid"</code> with <code>aria-multiselectable="true"</code>, and writes <code>aria-rowcount</code>, <code>aria-colcount</code>, <code>aria-rowindex</code> and <code>aria-colindex</code> across the header and body. One non-select cell carries <code>tabindex="0"</code> — a roving tab stop: Arrow keys move between cells (Page Up and Page Down jump six rows, Home and End go to the row edges, Ctrl+Home and Ctrl+End to the grid corners); Space toggles the row's checkbox. Header buttons marked <code>data-water-sort="text" | "number" | "date"</code> sort rows and toggle <code>aria-sort</code>. Cells with <code>contenteditable="true"</code> or <code>data-water-editable</code> edit on focus: Enter or blur commits and dispatches an edit event, Escape restores the original text. A hover lens tracks the cell under the pointer or focus, and the pool holds a 38% fill.</p>`,

  useFor: [
    'Data tables where people pick rows for a bulk action, re-sort by a column and correct a cell in place.',
    'Records that need a real grid keyboard model and an ARIA grid with row selection exposed to assistive tech.',
  ],
  notFor: [
    'A read-only sortable table — use Table (20) for the lighter pattern without selection or editing.',
    'A layout table or key/value list — use a description list or Card (19).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;table data-water="datagrid"&gt;</code> with a <code>&lt;caption&gt;</code> (used as the scroller label), a <code>thead</code> row whose sortable headers hold <code>&lt;button type="button"&gt;</code> and <code>data-water-sort="text" | "number" | "date"</code>, and body rows. Row-selection checkboxes carry <code>data-water-grid-select</code> (plus <code>data-water-grid-select-all</code> on the header checkbox); editable cells carry <code>contenteditable="true"</code> or <code>data-water-editable</code>.' },
    { term: 'Selection', html: 'Checking a row updates <code>aria-selected</code> on the row and the header checkbox\'s <code>checked</code> / <code>indeterminate</code> state, then dispatches <code>waterflow:selection { selected, count, all, some, source }</code> and announces "N of M rows selected." Sources are <code>checkbox</code>, <code>select-all</code>, <code>keyboard</code> (Space) and <code>api</code>.' },
    { term: 'Sorting &amp; editing', html: 'Header buttons toggle <code>aria-sort</code> ascending → descending and reorder rows in the <code>tbody</code>; <code>waterflow:sort { column, index, direction, rows }</code> reports it. Editing commits on blur or Enter and dispatches <code>waterflow:edit { row, rowIndex, column, columnLabel, colIndex, value, value_previous, source }</code>; Escape restores the original text without an event.' },
    { term: 'State &amp; keyboard', html: '<code>Waterflow.setState(grid, [0, 2])</code> accepts an array of row indices or row elements, <code>\'none\'</code> (or null) to clear; <code>getState</code> returns selected indices in current display order. Non-array state throws <code>Waterflow.setState: datagrid selection must be an array of row indices, row elements or "none"</code>; bad items throw <code>…must be an array of row indices or row elements</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<table class="wf-datagrid" data-water="datagrid" aria-label="Harbour gauge readings">
  <caption>Harbour gauge readings</caption>
  <thead>
    <tr>
      <th scope="col" class="wf-datagrid__select"><input type="checkbox" data-water-grid-select data-water-grid-select-all aria-label="Select all rows" /></th>
      <th scope="col" data-water-sort="text"><button type="button">Station</button></th>
      <th scope="col" data-water-sort="number"><button type="button">Gauge (m)</button></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="wf-datagrid__select"><input type="checkbox" data-water-grid-select aria-label="Select North mole" /></td>
      <td contenteditable="true">North mole</td>
      <td>3.42</td>
    </tr>
  </tbody>
</table>`,
    },
    {
      label: 'Select, edit &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const grid = document.querySelector('[data-water="datagrid"]');

grid.addEventListener('waterflow:selection', (event) => {
  console.log(event.detail.selected, event.detail.count, event.detail.all);
});
grid.addEventListener('waterflow:edit', (event) => {
  console.log(event.detail.row, event.detail.column, event.detail.value, event.detail.value_previous);
});
grid.addEventListener('waterflow:sort', (event) => {
  console.log(event.detail.column, event.detail.direction, event.detail.rows);
});

wf.setState(grid, [0, 2]); // select rows 1 and 3
wf.getState(grid);         // [0, 2]
wf.setState(grid, 'none'); // clear the selection`,
    },
  ],

  api: [
    ['<code>waterflow:selection</code>', '<code>{ selected: number[], count, all, some, source }</code> bubbles from the table when row checkboxes change.'],
    ['<code>waterflow:edit</code>', '<code>{ row, rowIndex, column, columnLabel, colIndex, value, value_previous, source }</code> bubbles when an editable cell commits a changed value.'],
    ['<code>waterflow:sort</code>', '<code>{ column, index, direction, rows }</code> bubbles when a sortable header button toggles the sort.'],
    ['<code>Waterflow.setState(grid, state)</code>', 'An array of row indices or row elements, or <code>\'none\'</code> / <code>null</code> to clear. Invalid shapes throw clear <code>Waterflow.setState: datagrid …</code> errors.'],
    ['<code>Waterflow.getState(grid)</code>', 'The array of selected row indices in current display order.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'datagrid\'</code>, <code>state</code> (<code>ready</code> | <code>selected</code> | <code>sorted</code>), <code>rows</code>, <code>headers</code>, <code>selectedRows</code>, <code>count</code>, <code>activeRow</code>, <code>activeCol</code>, <code>editing</code>, <code>sortColumn</code>, <code>sortDirection</code>, <code>percent: 0.38</code>, <code>focus</code> and <code>focusY</code>.'],
  ],

  a11y: [
    'The table is promoted to <code>role="grid"</code> with <code>aria-multiselectable="true"</code> and a name from <code>caption</code> or <code>aria-label</code>; the wrapper region is labelled with the same caption and is the horizontal scroll container.',
    'The roving tab stop gives the grid one Tab stop; arrow keys move the active cell, Home and End reach the row edges, and Space toggles the active row\'s checkbox so selection never needs a mouse.',
    'Every checkbox has its own accessible name (the header one selects all rows); sortable headers expose state through <code>aria-sort</code> and keep a real button; editable cells keep their text content readable.',
    'Selection changes are announced through the polite live region ("N of M rows selected.") and edits announce "Edited {column} in row {n}: {value}."; focus rings use a 3 px <code>--wf-focus</code> outline with an ink halo.',
    'The table keeps a 520 px minimum width inside the scroller so narrow phones scroll horizontally rather than crushing columns; the 24 px pool with a 64% ink scrim keeps cell text at or above 4.5:1.',
    'Destroy restores the original row order, removes the wrapper and restores every authored cell, row, header and checkbox attribute — including checked and indeterminate states — exactly.',
  ],
};
