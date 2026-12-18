export default {
  live: `<div class="kit-progress-head">
  <div>
    <h3 class="kit-card__title" id="kit-progress-title">Progress</h3>
    <label class="kit-card__label" id="fill-label" for="fill-progress">Vessel fill</label>
  </div>
  <output class="kit-progress-value" id="fill-value" data-water-ui for="fill-progress">25%</output>
</div>
<progress id="fill-progress" max="100" value="25" data-water aria-labelledby="fill-label"></progress>
<div class="kit-progress-foot">
  <button type="button" class="kit-btn" id="fill-button">Pour +25%</button>
  <span class="kit-card__hint" data-water-ui>FILLS FROM LEFT TO RIGHT</span>
</div>`,

  what: `<p>A native <code>&lt;progress&gt;</code> (or <code>role="progressbar"</code>) drawn as a vessel that fills left → right with a bright moving crest. With no value it becomes indeterminate: a crest band sweeps across.</p>`,

  useFor: [
    'Tasks with a known completion ratio — uploads, saves, sync, onboarding steps.',
    'Indeterminate waiting where nothing is known about duration yet — omit <code>value</code> and let the crest sweep.',
  ],
  notFor: [
    'Decorative level readouts like temperature or salinity — use a Meter.',
    'Values that can go above or below a target; a progress bar only moves between 0 and <code>max</code>.',
  ],

  options: [
    { term: 'Markup', html: '<code>max</code> and <code>value</code> attributes on a native <code>&lt;progress&gt;</code>; omit <code>value</code> (or <code>aria-valuenow</code>) for indeterminate. Name it with <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Hooks', html: 'The pool gets <code>--wf-fill</code> (0–1) and <code>data-water-state</code> is <code>filling</code>, <code>full</code> or <code>indeterminate</code>.' },
    { term: 'Updates', html: 'Update the <em>attribute</em> — a per-control observer watches it — or call <code>setState(el, number|null)</code>. The water eases to the new level.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<progress data-water max="100" value="25" aria-label="Upload progress"></progress>

<!-- indeterminate: leave out the value attribute -->
<progress data-water max="100" aria-label="Waiting for the server"></progress>`,
    },
    {
      label: 'Drive it from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const bar = document.getElementById('fill-progress');

wf.setState(bar, 60);   // fills to 60%
wf.setState(bar, 100);  // full
wf.setState(bar, null); // indeterminate sweep
wf.getState(bar);       // the current number, or null`,
    },
    {
      label: 'Listen for progress',
      code: `document.getElementById('fill-progress').addEventListener('waterflow:progress', (event) => {
  const { value, max, percent, indeterminate } = event.detail;
  console.log(value, max, percent, indeterminate);
});`,
    },
  ],

  api: [
    ['setState(target, number | null)', 'Sets the value in the element\'s own units; <code>null</code> makes it indeterminate.'],
    ['getState(target)', 'The current numeric value, or <code>null</code> when indeterminate.'],
    ['waterflow:progress', 'Bubbles from the progress element with <code>{ value, min, max, percent, indeterminate }</code>.'],
  ],

  a11y: [
    'A real <code>&lt;progress&gt;</code> element; screen readers get its value, <code>max</code> and label natively. Keep a visible label or <code>aria-label</code>.',
    'The library sets <code>aria-valuetext</code> to the rounded percentage (or <code>filling</code> when indeterminate) so the number is spoken with units.',
    'Indeterminate is conveyed by the missing value, not by the animation alone; the crest also stops under reduced motion.',
    'At least 44 px tall hit area around the vessel with a visible focus ring when focusable.',
  ],
};
