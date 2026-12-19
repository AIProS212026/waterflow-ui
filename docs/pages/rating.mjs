export default {
  live: `<h3 class="kit-card__title" id="rating-card-title">Rating</h3>
<p class="kit-card__label" id="rating-label">Tide report rating</p>
<div class="wf-rating" id="tide-rating" data-water="rating" role="radiogroup" aria-labelledby="rating-label" aria-describedby="rating-hint">
  <label class="wf-rating__item"><input type="radio" name="tide-rating" value="1" /><span class="wf-rating__glyph" aria-hidden="true">1</span><span class="wf-sr-only">1 out of 5</span></label>
  <label class="wf-rating__item"><input type="radio" name="tide-rating" value="2" /><span class="wf-rating__glyph" aria-hidden="true">2</span><span class="wf-sr-only">2 out of 5</span></label>
  <label class="wf-rating__item"><input type="radio" name="tide-rating" value="3" /><span class="wf-rating__glyph" aria-hidden="true">3</span><span class="wf-sr-only">3 out of 5</span></label>
  <label class="wf-rating__item"><input type="radio" name="tide-rating" value="4" checked /><span class="wf-rating__glyph" aria-hidden="true">4</span><span class="wf-sr-only">4 out of 5</span></label>
  <label class="wf-rating__item"><input type="radio" name="tide-rating" value="5" /><span class="wf-rating__glyph" aria-hidden="true">5</span><span class="wf-sr-only">5 out of 5</span></label>
</div>
<output class="kit-card__readout" id="rating-readout" data-water-ui>4 OF 5 · 78%</output>
<p class="kit-card__hint" id="rating-hint" data-water-ui>PICK A DROP · CLICK IT AGAIN TO CLEAR · HOME / END</p>`,

  what: `<p>A <code>role="radiogroup"</code> of real radio inputs drawn as a row of water drops. Every radio sits in its <label>, invisible but focusable and clickable over the whole drop, so the browser keeps ownership of the checked state and group arrow navigation. On mount the library inserts an <code>aria-hidden</code> drop span into each label (when one is not already authored) and marks every label up to the chosen one with <code>data-water-on</code>: hovering previews the same fill up to the pointer, and clicking the already-selected drop clears the rating entirely. The pool and <code>--wf-fill</code> rise with the chosen value between 16% and 94%.</p>`,

  useFor: [
    'Scores of one to five (or any small fixed set) — ratings, satisfaction, quality flags.',
    'Touch forms where a row of large drop targets beats a native radio list.',
  ],
  notFor: [
    'A single yes/no choice — use Switch (03) or Checkbox (11).',
    'Picking one option from a long list — use Radios (08) or Select (12).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="rating" role="radiogroup" aria-labelledby="label-id"&gt;</code> containing one <code>&lt;label class="wf-rating__item"&gt;</code> per value, each wrapping a native <code>&lt;input type="radio" name="…" value="N"&gt;</code>. The value of a drop is the radio\'s <code>value</code> (falling back to its position); the maximum is the number of radios. Name the group with <code>aria-labelledby</code> or <code>aria-label</code> and give each radio perceivable text (a visible <code>.wf-rating__glyph</code> plus a <code>.wf-sr-only</code> “N out of 5”, for example). A missing <code>.wf-rating__drop</code> span is generated on mount.' },
    { term: 'Drops &amp; fill', html: 'The library appends a <code>span.wf-rating__drop</code> (<code>aria-hidden</code>, <code>data-water-ui</code>) to any label without one and sets <code>data-water-on</code> on every label up to and including the active one. <code>--wf-fill = 0.16 + 0.78 × value / max</code> — 16% when empty, 94% at the top value. <code>data-water-state</code> is <code>empty</code>, <code>selected</code> or <code>invalid</code> on the group and pool; the pool carries <code>data-water-rating="N"</code>. <code>aria-invalid="true"</code> on the group is mirrored to <code>invalid</code>.' },
    { term: 'Pointer &amp; keyboard', html: 'Pressing a label checks its native radio and fires the group\'s <code>change</code> event; the library listens and updates fill and state. A pointer click on the already-selected label is cancelled and clears every radio. Non-touch hover previews the fill up to the hovered drop and returns to the chosen one on leave. Native radio arrow keys move the selection and fire <code>change</code>; the library adds <kbd>Home</kbd> and <kbd>End</kbd> to select the first or last drop and focus it.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input { value, index, max, percent }</code> and <code>waterflow:state { state: \'selected\' | \'cleared\', value, index, max, percent }</code> bubble on selection and clearing. <code>Waterflow.setState(group, 4)</code> picks the radio whose value matches (falling back to a 1-based position); a string matches the value or the radio id; an element selects that radio; <code>null</code>, <code>0</code> or <code>&quot;&quot;</code> clears. Anything else throws. <code>Waterflow.getState(group)</code> returns the chosen value or <code>null</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="rating-label">Tide report rating</p>
<div data-water="rating" role="radiogroup" aria-labelledby="rating-label">
  <label class="wf-rating__item">
    <input type="radio" name="tide-rating" value="1" />
    <span class="wf-rating__glyph" aria-hidden="true">1</span>
    <span class="wf-sr-only">1 out of 5</span>
  </label>
  <!-- … four more drops … -->
</div>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const group = document.getElementById('tide-rating');

group.addEventListener('waterflow:input', (event) => {
  const { value, max, percent } = event.detail;
  console.log(value, max, percent); // 4, 5, 0.784
});

group.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state); // 'selected' or 'cleared'
});

wf.setState(group, 5);   // selects the fifth drop
wf.getState(group);      // 5
wf.setState(group, null); // clears the rating`,
    },
  ],

  api: [
    ['setState(group, value | index | id | element | null)', 'Selects the matching radio by value (falling back to a 1-based position), id or element; <code>null</code>, <code>0</code> or <code>&quot;&quot;</code> clears; anything else throws <code>Waterflow.setState: rating state must be null, 0, &quot;&quot;, or a rating value/id/element</code>.'],
    ['getState(group)', 'The chosen rating value, or <code>null</code> when cleared.'],
    ['waterflow:input', 'Bubbles on selection and clearing with <code>{ value, index, max, percent }</code>.'],
    ['waterflow:state', 'Bubbles on selection and clearing with <code>{ state: \'selected\' | \'cleared\', value, index, max, percent }</code>.'],
  ],

  a11y: [
    'Real <code>&lt;input type="radio"&gt;</code> elements in real labels stay in the tab order and expose native checked state; the group is named by <code>aria-labelledby</code> (or <code>aria-label</code>), and each radio gets its own text from a visible glyph plus a screen-reader-only “N out of 5”.',
    'Native radio keys work untouched — arrow keys move and select within the group — and the library adds <kbd>Home</kbd> / <kbd>End</kbd> to jump to the first or last drop.',
    'The focus ring is drawn on the focused label with a 3 px <code>--wf-focus</code> outline and an ink halo (<code>:has(> input:focus-visible)</code>), so the ring follows keyboard focus across the whole drop, not the invisible input.',
    'Hover preview only applies to non-touch pointers and is purely visual; the checked radio is the single source of truth for assistive tech and forms.',
    'Invalid state is mirrored from <code>aria-invalid="true"</code> on the group to <code>data-water-state="invalid"</code>; the colour change is decorative and the radio state itself carries the meaning.',
    'Without JavaScript the native radios still work in their labels; destroy restores each radio\'s checked state and attributes and removes generated drop spans and <code>data-water-on</code> markers.',
  ],
};
