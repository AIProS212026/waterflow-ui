export default {
  live: `<h3 class="kit-card__title" id="textarea-card-title">Textarea</h3>
<label class="kit-card__label" id="textarea-label" for="log-body">Log entry</label>
<textarea id="log-body" data-water="textarea" rows="4" placeholder="Write the tide log…" aria-labelledby="textarea-label" aria-describedby="textarea-hint"></textarea>
<output class="kit-card__readout" id="textarea-readout" data-water-ui for="log-body">EMPTY · 0 LINES · 20%</output>
<p class="kit-card__hint" id="textarea-hint" data-water-ui>TYPE TO RAISE THE LEVEL · THE LENS FOLLOWS THE CARET</p>`,

  what: `<p>A real <code>&lt;textarea data-water="textarea"&gt;</code> whose pool rises with the number of wrapped lines the text occupies, while a lens of light follows the caret across lines and through scrolling. A plain <code>&lt;textarea data-water&gt;</code> without the explicit kind stays the single-line Field (07) behaviour.</p>`,

  useFor: [
    'Multi-line free text — a log entry, notes, a short message — where the water level shows how full the visible box is.',
    'Anywhere wrapping matters: the level counts soft-wrapped visual lines as well as hard newlines, measured in the textarea\'s own font.',
  ],
  notFor: [
    'Rich-text or code editors with custom overlays; the caret lens is tuned for plain textareas.',
    'Single-line text — use Field (07) for <code>&lt;input&gt;</code> and single-line wrapping.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;textarea data-water="textarea" rows="4"&gt;</code> — the explicit <code>textarea</code> kind is what selects this component. Name it with a <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>; connect hints with <code>aria-describedby</code>.' },
    { term: 'Level &amp; state', html: '<code>--wf-fill</code> is <code>0.20 + 0.72 × clamp(wrappedLines / rows, 0, 1)</code>. <code>wrappedLines</code> counts visual lines after soft wrap (measured with canvas text metrics against the content width; each newline starts a line; empty text is 0), and <code>rows</code> defaults to 4. So an empty textarea sits at 20% and text that fills the visible rows reaches 92%. <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>; set <code>aria-invalid="true"</code> for invalid.' },
    { term: 'Caret &amp; typing', html: 'The caret lens tracks the caret\'s x and y as fractions of the pool, including wrapped lines and <code>scrollTop</code>. Typing stamps a ripple at the caret and flips the flow direction when the text grows or shrinks; changing <code>rows</code> or <code>aria-invalid</code> updates the level live. Resizing is vertical and native.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="log-body">Log entry</label>
<textarea id="log-body" data-water="textarea" rows="4"
          placeholder="Write the tide log…"></textarea>`,
    },
    {
      label: 'Set, read & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const area = document.getElementById('log-body');

area.addEventListener('waterflow:input', (event) => {
  const { value, length, percent, lines } = event.detail;
  console.log(length, lines, percent); // characters, logical lines, pool level 0–1
});

wf.setState(area, 'Dawn flood clears the lower reef.\\nWatch the 06:40 swell.');
wf.getState(area); // the current value string`,
    },
  ],

  api: [
    ['setState(area, text)', 'Writes the string to <code>.value</code>, re-measures wrapping and caret position and refreshes the pool. Non-strings throw.'],
    ['getState(area)', 'Returns the current <code>.value</code> string.'],
    ['waterflow:input', 'Bubbles from the textarea with <code>{ value, length, percent, lines }</code>; <code>percent</code> is 0–1.'],
  ],

  a11y: [
    'A real <code>&lt;textarea&gt;</code>: label via <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>; hints via <code>aria-describedby</code>; native selection, undo, resize and form submission stay intact.',
    'Validation stays native — set <code>aria-invalid="true"</code>; the water switches to the invalid treatment but never replaces an error message.',
    'Focus keeps the native caret and a 3 px theme focus ring; the textarea is at least 54 px tall (92 px for the multi-line default) with a 16 px font.',
    'The pool level and caret lens are decorative: screen readers hear the text and the invalid state, not the water height.',
    'Without JavaScript the authored textarea is shown plain and usable.',
  ],
};
