export default {
  live: `<h3 class="kit-card__title" id="spinner-card-title">Spinner</h3>
<p class="kit-card__label" id="spinner-label">Loading the tide table</p>
<div class="wf-spinner" id="tide-spinner" data-water="spinner" role="progressbar" aria-label="Loading the tide table">
  <span class="wf-spinner__ring" aria-hidden="true"></span>
</div>
<output class="kit-card__readout" id="spinner-readout" data-water-ui>SPINNING · 56% FILL</output>
<p class="kit-card__hint" id="spinner-hint" data-water-ui>WEBGL DRAWS THE ARC · CSS FALLBACK ROTATES THE RING · REDUCED MOTION STOPS IT</p>`,

  what: `<p>An always-turning indeterminate indicator: a 56 × 56 circular water pool with a real <code>role="progressbar"</code> host and an <code>aria-label</code>. The host contains one authored <code>span.wf-spinner__ring</code> (<code>aria-hidden="true"</code>). In WebGL mode the ring is hidden in CSS and the shader draws a rotating accent arc over the pool using the pool\'s flow phase and time while the frame loop keeps the pool alive; in CSS fallback the ring is visible and rotates with <code>wf-spinner-turn</code>. The pool holds a 56% fill and a 62% ink scrim. Under <code>prefers-reduced-motion: reduce</code> the CSS ring animation stops (and the WebGL arc stops advancing), leaving a still progress ring. The spinner has no settable state: it spins until removed.</p>`,

  useFor: [
    'Short indeterminate waits inside a card, button-adjacent status area or loading panel.',
    'Places where the spinner should keep the library\'s water pool material and share the active theme.',
  ],
  notFor: [
    'Measured progress — use Progress (05) or Meter (10).',
    'Page-shaped placeholder layouts — use Skeleton loader (45).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="spinner" class="wf-spinner" role="progressbar" aria-label="Loading…"&gt;&lt;span class="wf-spinner__ring" aria-hidden="true"&gt;&lt;/span&gt;&lt;/div&gt;</code>. The ring is authored decoration; the pool is 56 × 56 with a fully rounded scrim and surface.' },
    { term: 'Rendering', html: 'In WebGL mode <code>.wf-pool--spinner[data-water-mode="webgl"] .wf-spinner__ring</code> is hidden and the shader draws a rotating accent arc from the pool\'s <code>uFlowPhase</code> and time; the frame loop keeps the kind in its settling set whenever the instance is animating. In CSS fallback the ring shows and rotates once per 0.9 s.' },
    { term: 'Motion &amp; reduced motion', html: 'The spinner is deliberately always animating in live WebGL; under <code>prefers-reduced-motion: reduce</code> the CSS ring animation is disabled and the WebGL arc holds still, so the control remains visible without motion.' },
    { term: 'Events &amp; API', html: 'There is no state to set: <code>Waterflow.setState(spinner, …)</code> and <code>getState(spinner)</code> both throw (<code>Waterflow.setState: spinner has no state — it spins until removed</code>). <code>debug()</code> reports <code>state: \'spinning\'</code>, <code>spinning: true</code> and <code>percent: 0.56</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-spinner" data-water="spinner" role="progressbar" aria-label="Loading the tide table">
  <span class="wf-spinner__ring" aria-hidden="true"></span>
</div>`,
    },
    {
      label: 'Read &amp; debug',
      code: `const wf = Waterflow.init({ root: '#page' });
const entry = wf.debug().controls.find((c) => c.kind === 'spinner');

console.log(entry.state);    // 'spinning'
console.log(entry.spinning); // true
console.log(entry.percent);  // 0.56

// The spinner has no settable state — remove the element to stop it.
wf.setState(spinner, 'ready'); // throws Waterflow.setState: spinner has no state`,
    },
  ],

  api: [
    ['<code>Waterflow.setState(spinner, …)</code>', 'Always throws <code>Waterflow.setState: spinner has no state — it spins until removed</code>.'],
    ['<code>Waterflow.getState(spinner)</code>', 'Always throws; read <code>debug()</code> instead.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'spinner\'</code>, <code>state: \'spinning\'</code>, <code>spinning: true</code>, <code>percent: 0.56</code> and <code>focus</code>; the pool entry reports its kind and fill while the frame loop advances.'],
  ],

  a11y: [
    'The host is a real <code>role="progressbar"</code> with an accessible name from <code>aria-label</code> (or an authored <code>aria-labelledby</code>); the ring is decorative and <code>aria-hidden</code>.',
    'The spinner is non-interactive and never enters the tab order; it has no focus ring because it cannot receive keyboard focus.',
    'Under <code>prefers-reduced-motion: reduce</code> the animation stops and the ring stays clearly visible with the 56% pool and 62% ink scrim, so the indicator does not disappear for motion-sensitive users.',
    'The 56 px circular pool keeps the indicator a comfortable visual size with the arc in white / theme highlight over the dark scrim, maintaining clear contrast across all eight themes.',
    'Destroy removes the pool and restores authored <code>data-water-state</code> exactly; the spinner owns no generated DOM beyond the shared pool wrapper, surface and fill spans.',
  ],
};
