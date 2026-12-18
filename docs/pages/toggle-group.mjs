export default {
  live: `<h3 class="kit-card__title" id="toggle-card-title">Toggle group</h3>
<span class="kit-card__label" id="toggle-label">Sea warnings</span>
<div role="group" aria-labelledby="toggle-label" id="alert-toggles" data-water>
  <button type="button" aria-pressed="false" data-value="swell" id="toggle-swell">Swell</button>
  <button type="button" aria-pressed="true" data-value="wind" id="toggle-wind">Wind</button>
  <button type="button" aria-pressed="false" data-value="rain" id="toggle-rain">Rain</button>
</div>
<output class="kit-card__readout" id="toggle-readout" data-water-ui>ACTIVE · WIND (1 OF 3)</output>
<p class="kit-card__hint" data-water-ui>TAP TO TOGGLE · MULTIPLE CAN BE ON</p>`,

  what: `<p>A real <code>role="group"</code> of <code>button[aria-pressed]</code> children. Any number of buttons can be on; each press raises the pool a step and drops a lens under the button you pressed.</p>`,

  useFor: [
    'Filter chips or multi-select tags — "show me swell, wind and rain warnings" — where several options can be active at once.',
    'Toolbar toggles that change the view immediately without a submit.',
  ],
  notFor: [
    'One-of-many choices — use Radios or Tabs; <code>aria-pressed</code> buttons do not exclude each other.',
    'Form values read on submit — use Checkboxes inside a form.',
  ],

  options: [
    { term: 'Markup', html: '<code>role="group" data-water</code> containing <code>&lt;button type="button" aria-pressed="false"&gt;</code> children. Name the group with <code>aria-labelledby</code> or <code>aria-label</code>. A child\'s value is its <code>data-value</code>, <code>value</code>, <code>id</code> or trimmed text.' },
    { term: 'Hooks', html: '<code>--wf-fill</code> is <code>0.26 + 0.68 × on / buttons</code>; <code>data-water-state</code> is <code>on</code> when any button is pressed, else <code>off</code>.' },
    { term: 'State', html: 'Pressed state lives in each button\'s <code>aria-pressed</code>; <code>waterflow:state</code> carries <code>{ state, index, active, value, pressed, count }</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div role="group" aria-label="Sea warnings" data-water>
  <button type="button" aria-pressed="false">Swell</button>
  <button type="button" aria-pressed="true">Wind</button>
  <button type="button" aria-pressed="false">Rain</button>
</div>`,
    },
    {
      label: 'Press from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const group = document.getElementById('alert-toggles');

wf.setState(group, ['wind', 'rain']); // exact set
wf.setState(group, true);             // all on
wf.setState(group, false);            // all off
wf.setState(group, 'swell');          // only this one pressed
wf.getState(group);                   // ['swell'] — pressed values`,
    },
    {
      label: 'Listen for changes',
      code: `group.addEventListener('waterflow:state', (event) => {
  const { state, index, active, value, pressed, count } = event.detail;
  console.log(state, active, value, pressed, count); // 'on', true, 'wind', true, 2
});`,
    },
  ],

  api: [
    ['setState(group, values[] | value | index | true | false)', 'An array sets an exact set; <code>true</code> / <code>false</code> turns all on or off; a single value, index or id presses only that one.'],
    ['getState(group)', 'Array of pressed values.'],
    ['waterflow:state', 'Bubbles from the group with <code>{ state, index, active, value, pressed, count }</code>.'],
  ],

  a11y: [
    'Buttons keep their native behaviour: <kbd>Tab</kbd> to reach one, <kbd>Space</kbd> / <kbd>Enter</kbd> to press it; the group is named with <code>aria-labelledby</code> or <code>aria-label</code>.',
    'Each button is at least 44 × 44 px with a visible focus ring.',
    'Pressed state is exposed with <code>aria-pressed</code> and repeated visually by the water level, the lens under the button and the readout text.',
  ],
};
