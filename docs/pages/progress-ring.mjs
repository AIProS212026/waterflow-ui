export default {
  live: `<h3 class="kit-card__title" id="progress-ring-card-title">Progress ring</h3>
<p class="kit-card__label" id="progressring-label">Uploading the catch log</p>
<progress class="wf-progressring" id="tide-ring" data-water="progressring" value="72" max="100" aria-label="Uploading the catch log">72%</progress>
<output class="kit-card__readout" id="progressring-readout" data-water-ui>72% · FILLING</output>
<p class="kit-card__hint" id="progressring-hint" data-water-ui>NATIVE PROGRESS AS A RING · CSS CONIC OR WEBGL ARC · SETSTATE(NULL) SPINS</p>`,

  what: `<p>A native <code>&lt;progress&gt;</code> element — or any element with <code>role="progressbar"</code> — drawn as a 112 px circular pool. On mount the library reads the element's own value and max (for ARIA hosts: <code>aria-valuenow</code>, <code>aria-valuemin</code> and <code>aria-valuemax</code>), turns it into a 0–1 fraction, and mirrors the state <code>filling</code>, <code>full</code> or <code>indeterminate</code> onto <code>data-water-state</code>. With a value it applies the fraction as fill, sets <code>aria-valuetext</code> to the rounded percentage and shows that percentage in a generated, <code>aria-hidden</code> value label at the ring's centre (an authored <code>.wf-progressring__value</code> or <code>[data-water-ring-value]</code> is reused instead). Without a value — a native progress with no <code>value</code> attribute or a missing <code>aria-valuenow</code> — it runs indeterminate: a full ring with a spinning accent arc in WebGL or a rotating CSS conic gradient in fallback. A MutationObserver watches the native value and ARIA attributes, so external updates re-sync the ring without calling the API.</p>`,

  useFor: [
    'Compact measured progress where a circle fits better than a bar — uploads, sync, quota or goal completion.',
    'An indeterminate spinner that must keep native progressbar semantics while still using the library\'s ring material.',
  ],
  notFor: [
    'A linear progress bar in a form or card — use Progress (05).',
    'A gauge with optimum and poor zones — use Meter (10).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;progress class="wf-progressring" data-water="progressring" value="72" max="100" aria-label="Uploading…"&gt;72%&lt;/progress&gt;</code>, or a <code>&lt;div data-water="progressring" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72"&gt;</code>. A native progress without <code>value</code>, or an ARIA host without <code>aria-valuenow</code>, is indeterminate.' },
    { term: 'Rendering', html: 'The pool is 112 × 112 with a 50% radius and a 62% ink scrim. CSS fallback fills a 12 px conic-gradient ring masked to an annulus and spins it with <code>wf-ring-spin</code> (0.95 s linear) while indeterminate; WebGL hides the opaque host and draws the arc over the pool, advancing it with the frame loop.' },
    { term: 'Value &amp; indeterminate', html: '<code>Waterflow.setState(ring, number)</code> writes the native <code>value</code> (or <code>aria-valuenow</code>); <code>setState(ring, null)</code> removes it so the ring becomes indeterminate. <code>getState</code> returns the number in the element\'s own units, or <code>null</code> when indeterminate.' },
    { term: 'Events &amp; reduced motion', html: '<code>waterflow:progress { value, min, max, percent, indeterminate }</code> bubbles when the value, max or indeterminate state changes through the API or attributes. Under <code>prefers-reduced-motion: reduce</code> the indeterminate CSS spin stops and the WebGL arc holds still.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<progress class="wf-progressring" data-water="progressring" value="72" max="100" aria-label="Uploading the catch log">72%</progress>

<!-- or an ARIA host -->
<div class="wf-progressring" data-water="progressring" role="progressbar"
     aria-label="Uploading the catch log" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72"></div>`,
    },
    {
      label: 'Set the value &amp; spin',
      code: `const wf = Waterflow.init({ root: '#page' });
const ring = document.querySelector('[data-water="progressring"]');

ring.addEventListener('waterflow:progress', (event) => {
  const { value, min, max, percent, indeterminate } = event.detail;
  console.log(value, percent, indeterminate);
});

wf.setState(ring, 86);   // writes the native value, updates the ring
wf.getState(ring);       // 86
wf.setState(ring, null); // indeterminate: aria-valuetext becomes "Loading"
wf.getState(ring);       // null`,
    },
  ],

  api: [
    ['<code>waterflow:progress</code>', '<code>{ value, min, max, percent, indeterminate }</code> bubbles from the control when the value, max or indeterminate flag changes via setState or attribute mutations.'],
    ['<code>Waterflow.setState(ring, value)</code>', 'A finite number in the element\'s own units, or <code>null</code> for indeterminate. Anything else throws <code>Waterflow.setState: progress ring state must be a number or null</code>.'],
    ['<code>Waterflow.getState(ring)</code>', 'The clamped numeric value, or <code>null</code> while indeterminate.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'progressring\'</code>, <code>state</code>, <code>value</code>, <code>min</code>, <code>max</code>, <code>percent</code> and <code>indeterminate</code>; the pool entry reports its fill and the indeterminate flag.'],
  ],

  a11y: [
    'The host is a real native <code>&lt;progress&gt;</code> or an element with <code>role="progressbar"</code> and an accessible name (<code>aria-label</code> or <code>aria-labelledby</code>); the library never replaces the role on a native progress.',
    'The generated percentage label is decorative — <code>aria-hidden="true"</code> and marked <code>data-water-ui</code> — while the value reaches assistive tech through native progress semantics and <code>aria-valuetext</code> ("72%" or "Loading").',
    'Progress ring is display-only and never enters the tab order; it has no focus ring because the host cannot be focused.',
    'Under <code>prefers-reduced-motion: reduce</code> the indeterminate spin stops in both modes and the ring stays visible at a 62% ink scrim, so motion-sensitive users still see a clear indicator.',
    'Destroy removes the generated value span and the pool wrapper and restores the control\'s authored attributes exactly; the generated span is the only DOM the component adds.',
  ],
};
