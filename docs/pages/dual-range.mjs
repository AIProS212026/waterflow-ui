export default {
  live: `<h3 class="kit-card__title" id="range-card-title">Dual-thumb range</h3>
<p class="kit-card__label" id="range-label">Tide window (metres)</p>
<div class="kit-range" id="tide-range" data-water="range" role="group" aria-labelledby="range-label" data-water-min-gap="1" aria-describedby="range-hint">
  <input type="range" min="0" max="10" step="0.5" value="2" aria-label="Tide window minimum" />
  <input type="range" min="0" max="10" step="0.5" value="7" aria-label="Tide window maximum" />
</div>
<output class="kit-card__readout" id="range-readout" data-water-ui>2–7 M · SPAN 50%</output>
<p class="kit-card__hint" id="range-hint" data-water-ui>DRAG EITHER THUMB · ARROWS MOVE · MIN GAP 1 M</p>`,

  what: `<p>Two real <code>&lt;input type="range"&gt;</code> elements stacked in one water channel, drawn as a pair of lens-like handles with the water band filling between them. Pointer presses and drags on the pool pick the nearer thumb (or the one you press at an end), focus that native input, snap the value to the step and clamp it against the other thumb by the minimum gap. Both inputs stay real: Tab reaches each in turn, and the browser's own arrow, <kbd>Home</kbd>, <kbd>End</kbd>, <kbd>PageUp</kbd> and <kbd>PageDown</kbd> keys move the focused thumb, each move flowing through the same gap clamp. The active thumb enlarges, the water band and <code>--wf-fill</code> follow the span, and a ripple spreads from the moved thumb.</p>`,

  useFor: [
    'Selecting a window or band — depth ranges, price bands, time spans, dose ranges — where both ends matter.',
    'Touch forms where two large thumbs in one channel beat two separate sliders.',
  ],
  notFor: [
    'A single value — use Slider (02).',
    'Discrete options in a fixed order — use Radios (08) or Select (12).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="range" role="group" aria-labelledby="label-id" data-water-min-gap="1"&gt;</code> containing exactly two <code>&lt;input type="range"&gt;</code> elements: the first is the minimum, the second the maximum. Bounds and step are read from the first input and written back to both; <code>min</code> defaults to 0, <code>max</code> to 100 and <code>step</code> to 1. Give the group a name with <code>aria-labelledby</code> or <code>aria-label</code>; each input gets a default <code>aria-label</code> (<em>&lt;label&gt; minimum</em> / <em>maximum</em>) if it has none. The initial values are snapped, swapped if crossed and opened to the gap.' },
    { term: 'Thumbs &amp; fills', html: 'The library appends two <code>aria-hidden</code> handle spans (<code>.wf-range__thumb--min</code>, <code>--max</code>) and keeps the native inputs invisible over the pool. The groove spans the track inset by 21 px at each end; the water band sits between <code>--wf-range-a</code> and <code>--wf-range-b</code> (fractions of the track) and the active thumb is enlarged through <code>data-water-active="min"|"max"</code> on the pool. <code>--wf-fill</code> is the span fraction <code>(hi − lo) / (max − min)</code>; the shader receives the same two fractions via the <code>uRange</code> uniform so the water lives between the handles. <code>data-water-state="ready"</code> sits on the group, pool and both inputs.' },
    { term: 'Pointer &amp; keyboard', html: 'A pointer press on the pool chooses the thumb: at or left of the minimum value picks <code>min</code>, at or right of the maximum picks <code>max</code>, otherwise the nearer one. Dragging updates on window <code>pointermove</code> and ends on <code>pointerup</code>/<code>pointercancel</code>; the pool carries <code>data-water-dragging="min"|"max"</code> during a drag and focuses the chosen native input. Tabbing reaches the real inputs in order; the browser\'s native range keys move them and the library reacts to their <code>input</code> events, so the clamp applies to keyboard moves too. <code>data-water-min-gap</code> (default 0) keeps <code>lo ≤ hi − gap</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input { value, values: [lo, hi], min, max, percent: [a, b], span, which, source }</code> fires on pointer moves (<code>source: \'pointer\'</code>), key presses (<code>\'keyboard\'</code>), native input events and API writes (<code>\'api\'</code>). <code>waterflow:state { state: \'ready\', values, min, max, percent, span, which }</code> fires at drag end, native <code>change</code> and API writes; a pointer drag also fires a native <code>change</code> on the moved input at the end. <code>setState(group, [lo, hi])</code> or <code>{ min, max }</code> snaps, swaps and clamps the pair and emits both custom events; anything else throws; <code>getState(group)</code> returns <code>[lo, hi]</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="range-label">Tide window (metres)</p>
<div data-water="range" role="group" aria-labelledby="range-label" data-water-min-gap="1">
  <input type="range" min="0" max="10" step="0.5" value="2" aria-label="Tide window minimum" />
  <input type="range" min="0" max="10" step="0.5" value="7" aria-label="Tide window maximum" />
</div>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const group = document.getElementById('tide-range');

group.addEventListener('waterflow:input', (event) => {
  const { values, span, which, source } = event.detail;
  console.log(values, span, which, source); // [3, 7], 0.4, 'min', 'pointer'
});

group.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.values); // 'ready', [3, 7]
});

wf.setState(group, [3, 8]);   // snaps and clamps to the gap
wf.getState(group);           // [3, 8]
wf.setState(group, { min: 4, max: 1 }); // swapped → [1, 4]`,
    },
  ],

  api: [
    ['setState(group, [lo, hi] | { min, max })', 'Snaps to the step, swaps if <code>lo &gt; hi</code>, opens the pair to the minimum gap and clamps to the bounds, then emits both custom events; anything else throws <code>Waterflow.setState: range state must be [min, max] or { min, max } with finite numbers</code>.'],
    ['getState(group)', 'The current pair as <code>[lo, hi]</code>.'],
    ['waterflow:input', 'Bubbles on pointer moves, key moves, native edits and API writes with <code>{ value, values, min, max, percent, span, which, source }</code>.'],
    ['waterflow:state', 'Bubbles at drag end, native <code>change</code> and API writes with <code>{ state: \'ready\', values, min, max, percent, span, which }</code>.'],
  ],

  a11y: [
    'Two real <code>&lt;input type="range"&gt;</code> controls stay in the DOM and in the tab order, each named (<em>Tide window minimum</em> / <em>maximum</em>) and inside a <code>role="group"</code> named by <code>aria-labelledby</code>; assistive tech reads each value natively.',
    'The invisible native inputs keep every browser range key: arrows step, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> step faster, and the library reacts to their <code>input</code> events so the gap clamp holds for keyboard users too.',
    'The pool shows a 3 px <code>--wf-focus</code> ring with an ink halo while either native input has focus (<code>:has(input:focus-visible)</code>), and each native input also receives the same computed focus-visible ring.',
    'Pointer users get a whole-pool target: the pool is 48 px tall with 26 px handles (30 px when active) and <code>touch-action: pan-y</code>, so vertical page scrolling still works on a phone.',
    'Nothing relies on colour alone: the handles carry white rims and the active one grows, while the readout states both values and the span in words.',
    'Without JavaScript the two native range inputs remain in the channel and both work independently; with CSS-only fallback the groove, band and handles render as still water. Destroy removes the handle spans and restores the inputs\' attributes.',
  ],
};
