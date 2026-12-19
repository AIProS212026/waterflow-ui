export default {
  live: `<h3 class="kit-card__title" id="stepper-card-title">Stepper</h3>
<p class="kit-card__label" id="stepper-label">Tide ritual</p>
<div class="wf-stepper" id="tide-stepper" data-water="stepper" role="group" aria-labelledby="stepper-label" data-water-current="2" aria-describedby="stepper-hint">
  <button type="button" class="wf-stepper__step" data-water-step="choose" aria-controls="stepper-panel-choose"><span class="wf-stepper__index" aria-hidden="true">1</span><span class="wf-stepper__label">Choose</span></button>
  <button type="button" class="wf-stepper__step" data-water-step="rinse" aria-controls="stepper-panel-rinse"><span class="wf-stepper__index" aria-hidden="true">2</span><span class="wf-stepper__label">Rinse</span></button>
  <button type="button" class="wf-stepper__step" data-water-step="dry" aria-controls="stepper-panel-dry"><span class="wf-stepper__index" aria-hidden="true">3</span><span class="wf-stepper__label">Dry</span></button>
</div>
<div class="wf-stepper__panels">
  <p class="wf-stepper__panel" id="stepper-panel-choose">Step 1 — Choose a slate and a basin for the ritual.</p>
  <p class="wf-stepper__panel" id="stepper-panel-rinse">Step 2 — Rinse the slate in low-tide water for a minute.</p>
  <p class="wf-stepper__panel" id="stepper-panel-dry">Step 3 — Let it dry in the salt air before the next mark.</p>
</div>
<output class="kit-card__readout" id="stepper-readout" data-water-ui>STEP 2 OF 3 · RINSE · 55%</output>
<p class="kit-card__hint" id="stepper-hint" data-water-ui>CLICK A STEP · ARROWS GO BACK · FUTURE STEPS LOCKED</p>`,

  what: `<p>A wizard step trail of real <code>&lt;button&gt;</code> steps above a set of panels. Each step declares the panel it controls with <code>aria-controls</code>; the library finds those panels by id (they may sit inside or outside the host), marks steps <code>completed</code>, <code>current</code> or <code>upcoming</code> via <code>data-water-state</code>, sets <code>aria-current="step"</code> on the current step, disables upcoming buttons (<code>disabled</code>, or <code>aria-disabled="true"</code> and <code>tabindex="-1"</code> for anchors), and shows only the active panel. Clicking a completed or current step — or pressing <kbd>ArrowLeft</kbd>/<kbd>Home</kbd> while focused in the trail — moves back. The lens slides behind the current step and the pool fill tracks progress through the steps.</p>`,

  useFor: [
    'Multi-step forms and wizards where completed steps stay reachable and future steps stay locked.',
    'Short ordered flows — checkout, onboarding, a guided ritual — with one panel visible at a time.',
  ],
  notFor: [
    'Switching between sibling views without a fixed order — use Tabs (04) or Bottom tab bar (38).',
    'Progress on a single task with no steps — use Progress (05).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="stepper" role="group" aria-labelledby="label-id" data-water-current="2"&gt;</code> containing one or more steps: <code>&lt;button type="button" class="wf-stepper__step" data-water-step="value" aria-controls="panel-id"&gt;</code> (anchors with the same attributes also work). Give each step a <code>.wf-stepper__label</code> (its visible text and event label) and optionally a decorative <code>.wf-stepper__index</code>. The panels are any elements whose ids match <code>aria-controls</code>; they may live outside the host.' },
    { term: 'States &amp; panels', html: 'The active step (from <code>data-water-current</code>, 1-based, or an authored <code>aria-current="step"</code>, else the first) gets <code>data-water-state="current"</code> and <code>aria-current="step"</code>; earlier steps get <code>completed</code>, later ones <code>upcoming</code>. Upcoming buttons are <code>disabled</code>; anchors get <code>aria-disabled="true"</code> and <code>tabindex="-1"</code>. Non-active panels receive the <code>hidden</code> attribute and the active panel has it removed; authored <code>hidden</code> values are restored on destroy. A decorative <code>span.wf-stepper__lens</code> is appended to the pool.' },
    { term: 'Pointer, keyboard &amp; lens', html: 'Clicking a step selects it when it is not disabled (anchors have their default prevented); upcoming steps cancel clicks. With focus on a step, <kbd>ArrowLeft</kbd> goes one step back and <kbd>Home</kbd> jumps to the first, moving focus to the newly current step; rightward keys do nothing so future steps stay locked. The lens is positioned with <code>--wf-step-x</code>, <code>--wf-step-y</code>, <code>--wf-step-w</code> and <code>--wf-step-h</code>. <code>--wf-fill = 0.20 + 0.70 × index / (N − 1)</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'selected\', index, current, step, label, completed, total, percent, source }</code> bubbles on each change — <code>index</code> is zero-based, <code>current</code> is one-based, <code>completed</code> counts the steps before the current one. <code>Waterflow.setState(host, 2)</code> accepts a 1-based number or digit string, a step value, id, panel id, label (case-insensitive) or element (step or panel); anything unknown throws. <code>Waterflow.getState(host)</code> returns the one-based current step.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="stepper-label">Tide ritual</p>
<div data-water="stepper" role="group" aria-labelledby="stepper-label" data-water-current="2">
  <button type="button" class="wf-stepper__step" data-water-step="choose" aria-controls="stepper-panel-choose">
    <span class="wf-stepper__index" aria-hidden="true">1</span>
    <span class="wf-stepper__label">Choose</span>
  </button>
  <button type="button" class="wf-stepper__step" data-water-step="rinse" aria-controls="stepper-panel-rinse">
    <span class="wf-stepper__index" aria-hidden="true">2</span>
    <span class="wf-stepper__label">Rinse</span>
  </button>
  <button type="button" class="wf-stepper__step" data-water-step="dry" aria-controls="stepper-panel-dry">
    <span class="wf-stepper__index" aria-hidden="true">3</span>
    <span class="wf-stepper__label">Dry</span>
  </button>
</div>
<p id="stepper-panel-choose">Step 1 — Choose a slate and a basin.</p>
<p id="stepper-panel-rinse">Step 2 — Rinse the slate in low-tide water.</p>
<p id="stepper-panel-dry">Step 3 — Let it dry in the salt air.</p>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const stepper = document.getElementById('tide-stepper');

stepper.addEventListener('waterflow:state', (event) => {
  const { index, current, label, total, percent } = event.detail;
  console.log(current, label, percent); // 3, 'Dry', 0.9
});

wf.setState(stepper, 3);       // third step by 1-based number
wf.setState(stepper, 'rinse'); // or by value, id, panel id or label
wf.getState(stepper);          // 2`,
    },
  ],

  api: [
    ['setState(host, number | string | element)', 'Selects the step by 1-based number/digit string, step value, id, panel id, label (case-insensitive) or an element (step or panel). Unknown input throws <code>Waterflow.setState: unknown stepper step &quot;…&quot;</code>.'],
    ['getState(host)', 'The one-based number of the current step.'],
    ['waterflow:state', 'Bubbles on each step change with <code>{ state: \'selected\', index, current, step, label, completed, total, percent, source }</code>.'],
  ],

  a11y: [
    'Each step is a real <code>&lt;button type="button"&gt;</code> (or anchor) with its visible label in the accessibility tree; the trail is a <code>role="group"</code> named by <code>aria-labelledby</code> or <code>aria-label</code>, and the active step carries <code>aria-current="step"</code>.',
    'Upcoming steps are truly disabled (<code>disabled</code> on buttons, <code>aria-disabled="true"</code> plus <code>tabindex="-1"</code> on anchors), so assistive tech reports them unavailable rather than letting focus land on a dead control.',
    'Non-active panels are hidden with the native <code>hidden</code> attribute, so only the active step\'s content is read or focused; panels sit right after the trail in DOM order.',
    '<kbd>ArrowLeft</kbd> and <kbd>Home</kbd> move to an earlier step and focus follows the new current step; focus rings are 3 px <code>--wf-focus</code> with an ink halo. Touch targets are at least 46 px tall.',
    'Completed, current and upcoming steps are distinguished by more than colour: the current index disc inverts, the lens marks the current step, and disabled steps report their state through attributes.',
    'Without JavaScript every step button and all panels are authored and visible; destroy removes the lens and pool, restores each step\'s attributes and each panel\'s original <code>hidden</code> value.',
  ],
};
