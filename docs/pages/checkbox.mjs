export default {
  live: `<div class="kit-check-row">
  <div class="kit-check-copy">
    <h3 class="kit-card__title" id="checkbox-card-title">Checkbox</h3>
    <label class="kit-card__label" id="checkbox-label" for="checkbox-sample">Log the tide</label>
    <output class="kit-card__readout" id="checkbox-readout" data-water-ui for="checkbox-sample">UNCHECKED · 20%</output>
  </div>
  <input type="checkbox" id="checkbox-sample" data-water="checkbox" aria-labelledby="checkbox-label" aria-describedby="checkbox-hint" />
</div>
<div class="kit-progress-foot">
  <button type="button" class="kit-btn" id="checkbox-mixed">Mark mixed</button>
  <span class="kit-card__hint" id="checkbox-hint" data-water-ui>TAP THE SQUARE · SPACE TOGGLES</span>
</div>`,

  what: `<p>A real checkbox in a square pool. Off sits at a shallow 20%, a tick raises the water to 94%, and a mixed state holds it halfway with a bar instead of a tick.</p>`,

  useFor: [
    'Boolean choices in a form, especially lists where several can be ticked — including "select all" parents that can be mixed.',
    'Consent or confirmation rows that are read on submit.',
  ],
  notFor: [
    'Immediate on/off settings — use a Switch.',
    'Mutually exclusive choices — use Radios.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="checkbox" data-water="checkbox"&gt;</code>. A bare <code>data-water</code> checkbox stays a Switch — the explicit <code>checkbox</code> value is what makes it a square pool.' },
    { term: 'Mixed &amp; hooks', html: '<code>data-water-indeterminate="true"</code> starts it mixed. <code>data-water-state</code> is <code>off</code>, <code>mixed</code> or <code>on</code>. The pool exposes <code>--wf-fill</code> (0.2 / 0.5 / 0.94), <code>--wf-check</code> (0/1) and <code>--wf-mixed</code> (0/1).' },
    { term: 'State', html: 'The native <code>checked</code> and <code>indeterminate</code> properties stay the source of truth; <code>waterflow:state</code> carries <code>{ state, checked, indeterminate }</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<input type="checkbox" data-water="checkbox" id="log-tide"
       aria-label="Log the tide" />`,
    },
    {
      label: 'Drive the three states',
      code: `const wf = Waterflow.init({ root: '#page' });
const box = document.getElementById('log-tide');

wf.setState(box, true);    // on — 94%
wf.setState(box, 'mixed'); // mixed — 50%
wf.setState(box, false);   // off — 20%
wf.getState(box);          // true | false | 'mixed'`,
    },
    {
      label: 'Listen for changes',
      code: `box.addEventListener('waterflow:state', (event) => {
  const { state, checked, indeterminate } = event.detail;
  console.log(state, checked, indeterminate); // 'on' | 'off' | 'mixed'
});`,
    },
  ],

  api: [
    ['setState(target, true | false | \'mixed\')', 'Checks, unchecks or sets the native indeterminate state.'],
    ['getState(target)', 'Returns <code>true</code>, <code>false</code> or <code>\'mixed\'</code>.'],
    ['waterflow:state', 'Bubbles from the checkbox with <code>{ state, checked, indeterminate }</code>.'],
  ],

  a11y: [
    'A real checkbox: <kbd>Space</kbd>, click, tap and a <code>&lt;label for&gt;</code> toggle it.',
    'Name it with a visible label or <code>aria-label</code>; use <code>aria-describedby</code> for hints.',
    'Mixed is exposed natively through <code>indeterminate</code>, and the tick / bar glyph plus the readout repeat the state visually.',
    'The square pool is at least 44 × 44 px and shows a visible focus ring.',
  ],
};
