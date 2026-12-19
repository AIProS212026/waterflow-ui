export default {
  live: `<h3 class="kit-card__title" id="number-card-title">Number stepper</h3>
<label class="kit-card__label" id="number-label" for="tide-number">Tide depth (metres)</label>
<input type="number" id="tide-number" data-water="number" min="0" max="12" step="0.5" value="3.5" inputmode="decimal" aria-describedby="number-hint" />
<output class="kit-card__readout" id="number-readout" data-water-ui for="tide-number">3.5 M · 38%</output>
<p class="kit-card__hint" id="number-hint" data-water-ui>STEP · HOLD TO REPEAT · CLAMPED 0–12</p>`,

  what: `<p>A real <code>&lt;input type="number"&gt;</code> flanked by two water step buttons. Each press steps the native value by the input's <code>step</code> (snapped to a grid anchored at <code>min</code>) and clamps it to <code>min</code>–<code>max</code>: pressing and holding repeats after a short delay, the buttons disable at the bounds, and the pool rises with the value between 16% and 92%. The native field stays editable — typing a number, the keyboard arrows and the browser's own validation all work untouched — and the library listens to native <code>input</code> and <code>change</code> events to resync fill, state and disabled buttons.</p>`,

  useFor: [
    'Quantities with clear bounds and a step — depths, counts, doses, seats, nights.',
    'Touch forms where a thumb wants big − / + targets beside the number instead of a tiny native spinner.',
  ],
  notFor: [
    'Continuous ranges — use Slider (02) or Dual-thumb range (29).',
    'Text, codes or values that must be formatted with leading zeros, commas or units — use Field (07) or a One-time code (23).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="number" data-water="number" min="0" max="12" step="0.5" value="3.5"&gt;</code>. <code>min</code> (default 0), <code>max</code> (default <code>min + 100</code> when missing or not greater than <code>min</code>) and <code>step</code> (default 1) are read once on mount and written back onto the native input; the native input keeps its <code>value</code> and fires native events. Name the field with <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Step buttons', html: 'Two <code>&lt;button type="button"&gt;</code> elements with <code>data-water-step="-1"</code> and <code>"1"</code> are inserted around the input inside the pool, labelled <em>increase</em> / <em>decrease</em> after the field\'s own label. A press steps once immediately, then holds: after 420 ms it repeats every 110 ms until pointer release, leave or window blur. The button disables at its bound; holding is stopped automatically at the limit.' },
    { term: 'Fill &amp; state', html: '<code>--wf-fill = 0.16 + 0.76 × clamp((value − min) / (max − min), 0, 1)</code>, so an empty or zero floor is 16% and the top of the range is 92%. <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code> (bad input such as text in the native number field, or <code>aria-invalid="true"</code>). A step press dispatches a guarded native <code>input</code> and <code>change</code> pair on the field.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input</code> carries <code>{ value, number, min, max, step, percent }</code>; <code>waterflow:state</code> carries <code>{ state, value, percent }</code>. <code>Waterflow.setState(field, 4.5)</code> snaps and clamps the value, updates the fill and emits the custom events without firing native events; <code>null</code> or <code>&quot;&quot;</code> clears, a non-finite value throws. <code>Waterflow.getState(field)</code> returns the number or <code>null</code> when empty.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-number">Tide depth (metres)</label>
<input type="number" id="tide-number" data-water="number"
       min="0" max="12" step="0.5" value="3.5" inputmode="decimal" />`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-number');

field.addEventListener('waterflow:input', (event) => {
  const { value, percent } = event.detail;
  console.log(value, percent); // 4, 0.413…
});

field.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state); // 'filled', 'empty' or 'invalid'
});

wf.setState(field, 9);   // snapped to the step grid and clamped to 0–12
wf.getState(field);      // 9
wf.setState(field, null); // clears the field`,
    },
  ],

  api: [
    ['setState(field, number | null)', 'Snaps to the <code>min</code>-anchored step grid, clamps to the bounds, writes the native value, refreshes fill and state and dispatches the two custom events (no native events). A non-finite value throws.'],
    ['getState(field)', 'The current numeric value, or <code>null</code> when the field is empty or unparseable.'],
    ['waterflow:input', 'Bubbles on edits and steps with <code>{ value, number, min, max, step, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'empty\' | \'filled\' | \'invalid\', value, percent }</code> on commit, blur change and API writes.'],
  ],

  a11y: [
    'The real <code>&lt;input type="number"&gt;</code> keeps focus, its value, keyboard editing and native validation; the two step buttons are real <code>&lt;button type="button"&gt;</code> elements with <code>aria-label</code>s built from the field label (<em>increase</em> / <em>decrease</em>).',
    'Buttons disable at <code>min</code> and <code>max</code>, so assistive tech reports them unavailable instead of silently doing nothing; holding the pointer stops at the same bounds.',
    'Focus rings are 3 px <code>--wf-focus</code> with an ink halo on the input and on each button; targets are 46 px in a 54 px pool.',
    'Every change is communicated through the native field and the custom events; the visible readout is marked <code>aria-hidden</code> or <code>data-water-ui</code> and is never the only signal.',
    'Invalid input is flagged with <code>data-water-state="invalid"</code> and the invalid text colour; <code>aria-invalid</code> on the native field is mirrored in automatically.',
    'Without JavaScript the authored number input still works with the browser\'s own spinner and validation; destroy removes both buttons and restores the field\'s attributes.',
  ],
};
