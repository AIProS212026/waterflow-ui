export default {
  live: `<h3 class="kit-card__title" id="select-card-title">Select</h3>
<label class="kit-card__label" id="select-label" for="depth-select">Depth band</label>
<select id="depth-select" data-water aria-labelledby="select-label" aria-describedby="select-hint">
  <option value="neap" id="depth-neap">Neap</option>
  <option value="mean" id="depth-mean" selected>Mean</option>
  <option value="spring" id="depth-spring">Spring</option>
  <option value="king" id="depth-king">King</option>
</select>
<output class="kit-card__readout" id="select-readout" data-water-ui for="depth-select">DEPTH · MEAN</output>
<p class="kit-card__hint" id="select-hint" data-water-ui>UP / DOWN CHANGES THE TIDE LINE</p>`,

  what: `<p>A native single-select whose pool level follows the chosen option, with a bright lens under the chevron and a ripple across the water when the choice changes. Opening it drops a water-styled option list — the same pool material as the trigger, with a lens band that tracks the active row.</p>`,

  useFor: [
    'One choice from a list of four or more options where space matters more than showing every choice at once.',
    'Anywhere a native <code>&lt;select&gt;</code> fits — the real select still owns focus, forms and screen readers, and its options open in the water listbox on every platform.',
  ],
  notFor: [
    'Two or three options that should all be visible — use Radios or a Toggle group.',
    'Multiple selection: <code>multiple</code> or <code>size&gt;1</code> selects are left untouched by the library.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;select data-water&gt;</code>, single select only. Name it with <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Hooks', html: '<code>--wf-fill</code> is <code>0.28 + 0.62 × index / (options − 1)</code>, or <code>0.55</code> with a single option. <code>data-water-state</code> is always <code>selected</code>.' },
    { term: 'Option list', html: 'Opening the select mounts a <code>role="listbox"</code> water pool in <code>document.body</code> (<code>.wf-pool--selectmenu</code>) under the trigger, sized to it and flipped above when there is no room below. Options are <code>role="option"</code> rows; <code>&lt;optgroup&gt;</code> becomes a labelled group, hidden options are skipped, and disabled options stay unselectable. The active row maps to <code>--wf-fill = 0.26 + 0.68 × index / (options − 1)</code> and a bright lens band follows the pointer and keyboard.' },
    { term: 'Menu contrast', html: 'Option text is light (<code>#e7f4f1</code>, white when active) on the dark tinted pool over a 66% ink scrim, measured at or above 4.5:1 in every theme and in both the WebGL2 and CSS renderers.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<select data-water id="depth" aria-label="Depth band">
  <option value="neap">Neap</option>
  <option value="mean" selected>Mean</option>
  <option value="spring">Spring</option>
</select>`,
    },
    {
      label: 'Select from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const select = document.getElementById('depth');

wf.setState(select, 'spring');   // by value
wf.setState(select, 3);          // by zero-based index
wf.setState(select, 'King');     // by visible label
wf.getState(select);             // 'king'`,
    },
    {
      label: 'Listen for changes',
      code: `select.addEventListener('waterflow:state', (event) => {
  const { state, index, value, optionId, label } = event.detail;
  console.log(state, index, value, label); // 'selected', 1, 'mean', 'Mean'
});`,
    },
  ],

  api: [
    ['setState(select, index | value | label | id)', 'Selects the matching option and moves the water.'],
    ['getState(select)', 'The selected option\'s value.'],
    ['waterflow:state', 'Bubbles from the select with <code>{ state: \'selected\', index, value, optionId, label }</code>.'],
  ],

  a11y: [
    'A real <code>&lt;select&gt;</code> stays visible, focusable and form-owning; the water option list mirrors its value with native <code>input</code> and <code>change</code> events, so form libraries and <code>change</code> listeners work unchanged.',
    'The open list is an ARIA listbox: the select carries <code>aria-haspopup="listbox"</code>, <code>aria-expanded</code>, <code>aria-controls</code> and <code>aria-activedescendant</code>; focus stays on the select while <code>ArrowUp</code>/<code>ArrowDown</code>, <code>Home</code>/<code>End</code>, <code>Enter</code>/<code>Space</code>, <code>Escape</code>, <code>Tab</code> and type-ahead move or commit rows.',
    'Name it with a <code>&lt;label for&gt;</code> or <code>aria-label</code>; the listbox takes the same name, and the readout beside it repeats the current choice in text.',
    'Option text is light on the dark tinted pool (white on the active ink pill), never dark ink on a light native list, so the open menu keeps at least 4.5:1 in every theme; the CSS fallback uses the same tokens.',
    'At least 44 px tall with a visible focus ring; rows are at least 48 px tall, and the active row is also marked with a filled pill, not colour alone.',
    'Without JavaScript or with a non-water select the browser\'s native picker is used unchanged.',
  ],
};
