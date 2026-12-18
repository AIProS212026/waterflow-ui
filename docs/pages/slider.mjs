export default {
  live: `<h3 class="kit-card__title" id="kit-slider-title">Slider</h3>
<input class="wf-range" id="current-range" type="range" min="0" max="100" step="1" value="36" data-water aria-label="Tide current strength" aria-describedby="slider-hint" />
<div class="slider-readout" data-water-ui aria-hidden="true">
  <span class="readout-label">TIDAL PULL</span>
  <output class="readout-value" id="current-value" for="current-range">36</output>
  <span class="readout-mood" id="current-mood">DRIFT</span>
</div>
<p class="hint hint--slider" id="slider-hint" data-water-ui>DRAG THE THUMB <span>·</span> TAP THE CHANNEL <span>·</span> SWIPE FOR WAKE</p>`,

  what: `<p>A native range input that stays exactly where it is. The pool follows the thumb, pushes a bow wave while you drag, splashes on tap and leaves a wake as a pointer crosses the channel.</p>`,

  useFor: [
    'Numeric settings with an immediate visible or audible effect — volume, strength, depth, speed.',
    'Any place a native <code>&lt;input type="range"&gt;</code> fits: the library never replaces the element or its keyboard behaviour.',
  ],
  notFor: [
    'Exact numeric entry — pair a slider with a number field or step buttons instead.',
    'Values that need an explicit confirmation before taking effect; the slider updates continuously.',
  ],

  options: [
    { term: 'Options', html: 'Native <code>min</code>, <code>max</code>, <code>step</code> and <code>value</code>; name it with <code>aria-label</code>. The library writes the position (0–1) to <code>--p</code> on the pool. It never rewrites <code>aria-valuetext</code> — keep that in sync in your own <code>input</code> handler.' },
    { term: 'Waves', html: 'Dragging pushes a bow wave ahead of the thumb; a tap splashes; a pointer crossing the channel leaves a wake in WebGL2. In the CSS fallback the fill and thumb follow <code>--p</code> with still water.' },
    { term: 'State', html: '<code>--p</code> (0–1) on the pool is the styling hook. The slider has no <code>data-water-state</code> and no <code>setState</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<input type="range" data-water min="0" max="100" step="1" value="36"
       aria-label="Tide current strength" />`,
    },
    {
      label: 'Keep the spoken value in sync',
      code: `const range = document.getElementById('current-range');
const readout = document.getElementById('current-value');

range.addEventListener('input', () => {
  readout.textContent = range.value;
  range.setAttribute('aria-valuetext', range.value + ' percent');
});

range.addEventListener('waterflow:input', (event) => {
  console.log(event.detail.value, event.detail.percent); // e.g. 36, 0.36
});`,
    },
    {
      label: 'Move it from script',
      code: `const range = document.getElementById('current-range');
range.value = 72;
range.dispatchEvent(new Event('input', { bubbles: true }));

// setState / getState are not supported for the slider and throw:
// Waterflow.setState: slider has no programmatic state — set value and dispatch input`,
    },
  ],

  api: [
    ['setState / getState', 'Not supported for the slider — both throw. Set <code>.value</code> and dispatch a native <code>input</code> event instead.'],
    ['waterflow:input', 'Bubbles from the input with <code>{ value, percent }</code>; <code>percent</code> is 0–1.'],
  ],

  a11y: [
    'The native range input keeps every keyboard behaviour: arrows, <kbd>Home</kbd> / <kbd>End</kbd>, <kbd>PageUp</kbd> / <kbd>PageDown</kbd>.',
    'Give it a name with <code>aria-label</code> or <code>aria-labelledby</code> and keep <code>aria-valuetext</code> in sync yourself when the raw number needs units.',
    'The thumb and track stay at least 44 px tall; focus shows the theme focus ring.',
  ],
};
