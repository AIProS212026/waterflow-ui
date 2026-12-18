export default {
  live: `<h3 class="kit-card__title" id="field-card-title">Field</h3>
<label class="kit-card__label" id="field-label" for="log-field">Log title</label>
<input type="text" id="log-field" data-water placeholder="Name this tide…" aria-labelledby="field-label" aria-describedby="field-hint" />
<output class="kit-card__readout" id="field-readout" data-water-ui for="log-field">EMPTY · 0 CHARS</output>
<p class="kit-card__hint" id="field-hint" data-water-ui>TYPE TO RAISE THE LEVEL · CARET RIPPLE</p>`,

  what: `<p>A real text input or textarea whose pool rises with the width of the text while a lens of light tracks the caret.</p>`,

  useFor: [
    'Short free-text entry — a title, a name, a note — where the water level gives a playful sense of how full the field is.',
    'Textareas too: the same pool reacts to <code>&lt;textarea data-water&gt;</code>.',
  ],
  notFor: [
    'Long rich-text editors or code fields; the level is tuned for short strings.',
    'Inputs where the level would be read as a validation mark — it tracks text width, not correctness.',
  ],

  options: [
    { term: 'Elements', html: '<code>&lt;input&gt;</code> of type <code>text</code>, <code>search</code>, <code>email</code>, <code>password</code>, <code>tel</code>, <code>url</code> or <code>number</code>, or a <code>&lt;textarea&gt;</code>, marked <code>data-water</code>.' },
    { term: 'Level &amp; state', html: '<code>--wf-fill</code> is <code>0.24 + 0.72 × clamp(measured widest line / content width, 0, 1)</code>, measured with canvas <code>measureText</code> in the field\'s own font against its padding box: empty is a 24% pool and text that reaches the right edge fills it. When no width or canvas is available (e.g. <code>type="number"</code>), it falls back to <code>length / 24</code>. <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>; set <code>aria-invalid="true"</code> to show invalid. Placeholder colour: <code>--wf-placeholder</code>.' },
    { term: 'Typing', html: 'Focus, selection, validation and form submit stay native. The caret lens follows the last line of text plus the input\'s text offset (so it moves along a wrapped textarea line and down to the next line) and a ripple spreads on each keystroke.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="log-title">Log title</label>
<input type="text" data-water id="log-title"
       aria-label="Log title" placeholder="Name this tide…" />`,
    },
    {
      label: 'Read &amp; set the value',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('log-title');

field.addEventListener('waterflow:input', (event) => {
  const { value, length, percent } = event.detail;
  console.log(length, percent); // characters typed, pool level 0–1
});

wf.setState(field, 'A longer tide note'); // updates value and water
wf.getState(field);                      // 'A longer tide note'`,
    },
  ],

  api: [
    ['setState(target, text)', 'Sets <code>.value</code> and refreshes the pool level and state.'],
    ['getState(target)', 'Returns the current <code>.value</code> string.'],
    ['waterflow:input', 'Bubbles from the field with <code>{ value, length, percent }</code>; <code>percent</code> is 0–1.'],
  ],

  a11y: [
    'A real input or textarea: label via <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>; hints via <code>aria-describedby</code>.',
    'Validation is native — set <code>aria-invalid="true"</code> yourself; the water turns to the invalid treatment but is never the only signal.',
    'Focus keeps the native caret and the theme focus ring; the field is at least 44 px tall.',
    'The pool level is decorative — screen readers read the value and the invalid state, not the water height.',
  ],
};
