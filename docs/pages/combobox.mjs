export default {
  live: `<h3 class="kit-card__title" id="combobox-card-title">Combobox</h3>
<label class="kit-card__label" id="combobox-label" for="spot-combobox">Anchorage</label>
<input type="text" id="spot-combobox" data-water="combobox" list="tide-spots" placeholder="Start typing a bay…" autocomplete="off" aria-labelledby="combobox-label" aria-describedby="combobox-hint" />
<datalist id="tide-spots">
  <option value="Lagoon Bay"></option>
  <option value="Reef Point"></option>
  <option value="Coral Cove"></option>
  <option value="Anchor Shoal"></option>
  <option value="Driftwood Inlet"></option>
</datalist>
<output class="kit-card__readout" id="combobox-readout" data-water-ui for="spot-combobox">EMPTY · 5 OPTIONS · 24%</output>
<p class="kit-card__hint" id="combobox-hint" data-water-ui>TYPE TO FILTER · ARROWS MOVE · ENTER SELECTS</p>`,

  what: `<p>An editable text input backed by a native <code>&lt;datalist&gt;</code>. The library reads the datalist's options, removes the browser's picker and opens them in a portalled water listbox instead: clicking or pressing <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> opens the full list, typing filters it by case-insensitive substring, and <kbd>Enter</kbd> or a tap commits the highlighted option — while still letting the field hold free text. Commit writes the real <code>.value</code> and fires native <code>input</code> and <code>change</code> events.</p>`,

  useFor: [
    'Suggestions with free text — a port, anchorage or tag that is usually in a list but sometimes not.',
    'A findable long list where typing three letters beats scrolling a Select.',
  ],
  notFor: [
    'A closed choice that must be one of the options — use Select (12) or Radios (08).',
    'Very large dynamic datasets (hundreds of options loaded over the network); options are read once from the datalist on mount.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="text" data-water="combobox" list="options-id"&gt;</code> with <code>&lt;datalist id="options-id"&gt;&lt;option value="Lagoon Bay"&gt;&lt;/option&gt;…&lt;/datalist&gt;</code>. Name the field with <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>. On mount the <code>list</code> attribute is removed and restored on destroy; options are read once (value and label; disabled options stay unselectable).' },
    { term: 'ARIA &amp; listbox', html: 'The input gets <code>role="combobox"</code>, <code>aria-expanded</code>, <code>aria-controls</code>, <code>aria-autocomplete="list"</code>, <code>aria-haspopup="listbox"</code> and <code>aria-activedescendant</code>. The portal is a body-level <code>.wf-pool--selectmenu.wf-combobox</code> with <code>role="listbox"</code> named by the input\'s label; rows are <code>role="option"</code> with <code>aria-selected</code> tracking the active row. Focus stays in the input.' },
    { term: 'Filtering &amp; keyboard', html: 'Click or <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> opens (active none / first / last). Typing filters rows by substring on value or label and resets the active row; zero matches closes the list. <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> move (skipping disabled), <kbd>Home</kbd>/<kbd>End</kbd> jump, <kbd>Enter</kbd> commits the active option, <kbd>Escape</kbd> closes and <kbd>Tab</kbd> closes and leaves the value. Pointer: hovering moves the active row, clicking commits (mousedown on the panel is prevented so focus stays in the input).' },
    { term: 'Fill &amp; state', html: '<code>--wf-fill = 0.24 + 0.72 × clamp(measured widest value width / content width, 0, 1)</code>, falling back to <code>length / 24</code> when width cannot be measured; empty is 24%. <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code> (<code>aria-invalid="true"</code>). The active row uses the select-menu fill <code>0.26 + 0.68 × row / (rows − 1)</code> and a lens band; the portal text is light on the dark pool at or above 4.5:1 in every theme.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="spot-combobox">Anchorage</label>
<input type="text" id="spot-combobox" data-water="combobox" list="tide-spots" autocomplete="off" />
<datalist id="tide-spots">
  <option value="Lagoon Bay"></option>
  <option value="Reef Point"></option>
  <option value="Coral Cove"></option>
</datalist>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('spot-combobox');

field.addEventListener('waterflow:input', (event) => {
  const { value, length, percent } = event.detail;
  console.log(length, percent); // characters typed, pool level 0–1
});

field.addEventListener('waterflow:state', (event) => {
  const { state, index, value, label } = event.detail;
  console.log(state, index, value, label); // 'selected', 2, 'Coral Cove', 'Coral Cove'
});

wf.setState(field, 'Reef Point'); // sets the value, closes the list
wf.getState(field);               // 'Reef Point'`,
    },
  ],

  api: [
    ['setState(field, text)', 'Writes the string to <code>.value</code>, closes the list and refreshes fill, caret and state; non-strings throw.'],
    ['getState(field)', 'The current <code>.value</code> string (free text or a committed option).'],
    ['waterflow:input', 'Bubbles from the input with <code>{ value, length, percent }</code> on every edit.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'selected\', index, value, label }</code> when an option is committed; native <code>input</code> and <code>change</code> events also fire.'],
  ],

  a11y: [
    'Real <code>&lt;input type="text"&gt;</code> with <code>role="combobox"</code>, <code>aria-expanded</code>, <code>aria-controls</code>, <code>aria-autocomplete="list"</code> and <code>aria-activedescendant</code>; focus never leaves the input, so typing and screen-reader editing stay native.',
    'Label it with <code>&lt;label for&gt;</code> or <code>aria-labelledby</code>; the portalled listbox takes the same name and rows expose <code>role="option"</code> with <code>aria-selected</code>.',
    'Keyboard: <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd>, <kbd>Home</kbd>/<kbd>End</kbd>, <kbd>Enter</kbd>, <kbd>Escape</kbd> and <kbd>Tab</kbd>; disabled options are skipped and cannot be committed.',
    'Rows are at least 48 px tall, the input is at least 54 px tall, and focus rings are 3 px <code>--wf-focus</code> with an ink halo.',
    'Filtering is a plain case-insensitive substring match; when nothing matches the list closes and the typed text stays in the field, so users are never trapped.',
    'The portal reuses the select-menu pool material with light text over a dark scrim (≥ 4.5:1 in every theme, both renderers) and a filled active row, never colour alone.',
    'Without JavaScript the authored input and visible datalist options work as plain HTML; destroy restores the <code>list</code> attribute and removes the portal.',
  ],
};
