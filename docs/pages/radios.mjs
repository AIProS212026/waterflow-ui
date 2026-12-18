export default {
  live: `<h3 class="kit-card__title" id="radio-card-title">Radios</h3>
<span class="kit-card__label" id="anchorage-label">Anchorage</span>
<div role="radiogroup" aria-labelledby="anchorage-label" id="anchorage-radios" data-water>
  <label><input type="radio" name="anchorage" value="harbor" id="radio-harbor" checked /><span class="wf-radio__dot" aria-hidden="true"></span><span>Harbor</span></label>
  <label><input type="radio" name="anchorage" value="reef" id="radio-reef" /><span class="wf-radio__dot" aria-hidden="true"></span><span>Reef</span></label>
  <label><input type="radio" name="anchorage" value="deep" id="radio-deep" /><span class="wf-radio__dot" aria-hidden="true"></span><span>Deep</span></label>
</div>
<output class="kit-card__readout" id="radios-readout" data-water-ui>ANCHORED · HARBOR</output>
<p class="kit-card__hint" data-water-ui>ARROW KEYS MOVE THE WATER LENS</p>`,

  what: `<p>Native radio inputs grouped by <code>role="radiogroup"</code>. A water lens sits under the selected label and a wake crosses the pool when the choice changes.</p>`,

  useFor: [
    'Choosing exactly one option from a short visible list — two to five choices that all deserve to be seen.',
    'Any native radio group: the inputs keep their name, value and keyboard behaviour.',
  ],
  notFor: [
    'Many options (ten or more) — use a Select or a searchable list.',
    'Multiple answers at once — use a Toggle group or a set of Checkboxes.',
    'Immediate on/off settings — a Switch reads better for that.',
  ],

  options: [
    { term: 'Markup', html: '<code>[role="radiogroup"][data-water]</code> containing native <code>&lt;input type="radio"&gt;</code> inside wrapping <code>&lt;label&gt;</code>s. Mark one <code>checked</code> to start; if none is checked the lens stays hidden. A <code>&lt;span class="wf-radio__dot"&gt;</code> inside a label is optional styling.' },
    { term: 'Hooks', html: 'The pool exposes <code>--wf-radio-x</code>, <code>--wf-radio-w</code> and <code>--wf-radio-o</code> for the lens position, width and visibility.' },
    { term: 'State', html: 'Selection lives in the native <code>checked</code> attributes; <code>waterflow:state</code> carries <code>{ state: \'selected\', index, value, optionId, name }</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div role="radiogroup" data-water aria-label="Anchorage">
  <label><input type="radio" name="anchorage" value="harbor" checked />Harbor</label>
  <label><input type="radio" name="anchorage" value="reef" />Reef</label>
</div>`,
    },
    {
      label: 'Select from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const group = document.getElementById('anchorage-radios');

wf.setState(group, 'reef');  // by value
wf.setState(group, 2);       // by zero-based index
wf.setState(group, '#radio-deep'); // by option id
wf.getState(group);          // the selected value, e.g. 'reef'`,
    },
    {
      label: 'Listen for changes',
      code: `group.addEventListener('waterflow:state', (event) => {
  const { state, index, value, optionId, name } = event.detail;
  console.log(state, index, value, optionId, name); // 'selected', 1, 'reef', 'radio-reef', 'anchorage'
});`,
    },
  ],

  api: [
    ['setState(group, index | value | id)', 'Zero-based index, option value, element id (<code>\'radio-reef\'</code> or <code>\'#radio-reef\'</code>) or the input element.'],
    ['getState(group)', 'The selected radio\'s value.'],
    ['waterflow:state', 'Bubbles from the group with <code>{ state: \'selected\', index, value, optionId, name }</code>.'],
  ],

  a11y: [
    'Native radios in a <code>role="radiogroup"</code> named with <code>aria-labelledby</code> or <code>aria-label</code>.',
    '<kbd>Tab</kbd> enters the group on the selected radio; <kbd>↑</kbd> / <kbd>↓</kbd> / <kbd>←</kbd> / <kbd>→</kbd> move the selection exactly like native radios.',
    'Each label row is at least 44 px tall and the selected row shows a visible lens in the pool; the radio dot fills as well so colour is never the only cue.',
    'No radio is pre-selected when none is marked <code>checked</code>; the lens stays hidden until the user chooses.',
  ],
};
