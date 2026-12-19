export default {
  live: `<h3 class="kit-card__title" id="color-card-title">Colour picker</h3>
<label class="kit-card__label" id="color-label" for="tide-color">Marker colour</label>
<input type="color" id="tide-color" data-water="color" value="#0c8b96" aria-describedby="color-hint" />
<output class="kit-card__readout" id="color-readout" data-water-ui for="tide-color">LAGOON · #0C8B96 · 56%</output>
<p class="kit-card__hint" id="color-hint" data-water-ui>DOWN OPENS TWELVE SWATCHES · HEX FIELD APPLIES LIVE</p>`,

  what: `<p>A real <code>&lt;input type="color"&gt;</code> swatch in a water pill, paired with a hex text field the library adds beside it and a portalled water swatch picker. Pressing the native swatch (or <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> while focused) opens a body-level dialog with the twelve water tokens — Lagoon, Orange, Grape, Apple, Berry, Matcha, Rose, Midnight, Coral, Sun, Ink and Paper — in a four-column grid. Arrows move across the grid, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends and <kbd>Enter</kbd> or a tap commits, writing the native value and firing native <code>input</code> and <code>change</code> events. Typing a hex colour in the field applies it live once it parses (three- or six-digit, with or without <code>#</code>); an unparseable entry flags <code>aria-invalid</code> and reverts on blur, Enter or Escape.</p>`,

  useFor: [
    'Tag, marker or highlight colours where users pick from a small, known palette or type a brand hex.',
    'Forms that need the native colour value to stay in sync with a readable hex code beside it.',
  ],
  notFor: [
    'Open-ended colour mixing with saturation and hue sliders — this picker offers the twelve water swatches and hex entry only.',
    'Non-colour tokens such as themes or depth levels — use Toggle group (13) or Select (12).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="color" data-water="color" value="#0c8b96"&gt;</code>. The native swatch is styled into a 58 × 44 rounded square inside the pill; the library appends a real text input <code>.wf-color__hex</code> (maxlength 7, labelled <em>&lt;label&gt; hex colour</em>, <code>spellcheck="false"</code>) that shows and edits the same lowercase hex. The native input gets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> pointing at the portal.' },
    { term: 'Swatch panel', html: 'The portal is a body-level <code>.wf-pool--selectmenu.wf-colourpicker</code> with <code>role="dialog"</code> named <em>&lt;label&gt; colour picker</em> and a <em>Choose a colour</em> title. Its four-column grid is a <code>role="listbox"</code> of twelve <code>role="option"</code> buttons, each with an <code>aria-label</code> like <em>Lagoon #0c8b96</em>; the current colour is <code>aria-selected="true"</code> and the keyboard-active swatch gets <code>data-active</code> (linked from the input through <code>aria-activedescendant</code>).' },
    { term: 'Hex field &amp; panel keys', html: 'Closed on the swatch: <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> opens the panel on the current colour. Open: <kbd>Left</kbd>/<kbd>Right</kbd> move ±1 swatch, <kbd>Up</kbd>/<kbd>Down</kbd> move ±4 (one row), <kbd>Home</kbd>/<kbd>End</kbd> go to the ends, <kbd>Enter</kbd>/<kbd>Space</kbd> commits, <kbd>Escape</kbd> and <kbd>Tab</kbd> close; hovering previews (mouse only) and an outside pointer press closes. In the hex field a valid value applies live as you type; <kbd>Enter</kbd> commits (firing native events), <kbd>Escape</kbd> restores the current colour, and blur commits or reverts an invalid entry.' },
    { term: 'Fill, events &amp; API', html: 'The pool stays at <code>--wf-fill</code> 56% because the native value always parses (<code>WF_COLOR_FILL</code>); <code>data-water-state</code> is <code>filled</code> or <code>invalid</code> (the latter mirrored while the hex field holds an unparseable entry). Every change fires <code>waterflow:input</code> and <code>waterflow:state</code> with <code>{ value, hex, name, percent }</code>, where <code>name</code> is the matching water-token name or <code>null</code>. <code>setState(field, &quot;#0c8b96&quot; | &quot;#abc&quot;)</code> normalises the hex and emits both custom events (no native events) and throws <code>Waterflow.setState: color state must be a hex colour like &quot;#0c8b96&quot;</code> on anything else; <code>getState(field)</code> returns the lowercase hex.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-color">Marker colour</label>
<input type="color" id="tide-color" data-water="color" value="#0c8b96" />`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-color');

field.addEventListener('waterflow:state', (event) => {
  const { state, hex, name } = event.detail;
  console.log(state, hex, name); // 'filled', '#f08a24', 'Orange'
});

wf.setState(field, '#f08a24'); // selects the Orange swatch
wf.getState(field);            // '#f08a24'
wf.setState(field, '#abc');    // '#aabbcc'`,
    },
  ],

  api: [
    ['setState(field, hex)', 'Normalises <code>#abc</code>, <code>abc</code>, <code>#aabbcc</code> or <code>AABBCC</code> to lowercase <code>#aabbcc</code>, syncs the native input and hex field, refreshes fill/state and dispatches both custom events (no native events); throws on anything that is not a hex colour.'],
    ['getState(field)', 'The current colour as a lowercase <code>#rrggbb</code> string.'],
    ['waterflow:input', 'Bubbles on native edits, swatch commits, hex entry and API writes with <code>{ value, hex, name, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'filled\' | \'invalid\', value, hex, name, percent }</code>.'],
  ],

  a11y: [
    'Real <code>&lt;input type="color"&gt;</code> keeps its value and native semantics; the hex field is a real text input labelled <em>&lt;label&gt; hex colour</em>; the panel is a <code>role="dialog"</code> with an accessible name that is not marked modal because the input stays focusable behind it.',
    'The swatch grid is a real <code>role="listbox"</code> of twelve option buttons, each named by colour name and hex, with the current choice marked <code>aria-selected="true"</code> and the keyboard cursor linked by <code>aria-activedescendant</code>.',
    'Full keyboard support in both the panel (open, move by swatch or row, jump, commit, cancel) and the hex field (type to apply, Enter commits, Escape restores, invalid entry reverts on blur).',
    'Invalid hex input sets <code>aria-invalid="true"</code>, a coral ring and <code>data-water-state="invalid"</code> on the pool — never colour alone, because the field keeps the typed text and reverts to the valid hex on commit.',
    'Swatches are 40 px or larger in a four-column grid; the focus-visible ring is 3 px <code>--wf-focus</code> with an ink halo, and the panel sits above the canvas at pool z + 2 and is removed on destroy.',
    'Without JavaScript the native colour input and its built-in picker still work; destroy removes the extra hex field and portal and restores the input attributes.',
  ],
};
