export default {
  live: `<div class="kit-switch-row">
  <div>
    <h3 class="kit-card__title" id="kit-switch-title">Switch</h3>
    <label class="kit-card__label" id="switch-label" for="mode-switch">Night tide</label>
    <output class="kit-card__readout" id="mode-status" data-water-ui for="mode-switch">OFF · channel closed</output>
  </div>
  <input type="checkbox" role="switch" id="mode-switch" data-water aria-labelledby="switch-label" aria-describedby="switch-hint" />
</div>
<p class="kit-card__hint" id="switch-hint" data-water-ui>TAP THE CHANNEL · SPACE TOGGLES</p>`,

  what: `<p>A real checkbox dressed as a switch. Turning it on opens a sluice across its pool; turning it off drains the water back out.</p>`,

  useFor: [
    'Settings that take effect immediately — a single on/off preference toggled in place.',
    'Mobile settings rows where the label and the control sit side by side.',
  ],
  notFor: [
    'Submitting a choice at the end of a form — use a Checkbox or plain checkbox when the value is read on submit.',
    'Groups of options; use a Toggle group or Radios instead.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="checkbox" data-water&gt;</code>; the library adds <code>role="switch"</code> if it has no role. A <code>&lt;label for&gt;</code> names it.' },
    { term: 'Hooks', html: 'The pool receives <code>--wf-on</code> (0/1) and <code>--wf-fill</code> (0.2 off, 0.94 on) for the CSS fallback and custom styling.' },
    { term: 'State', html: '<code>data-water-state</code> reads <code>off</code> or <code>on</code> on the control and the pool.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="night-tide">Night tide</label>
<input type="checkbox" data-water id="night-tide" />`,
    },
    {
      label: 'Toggle from script',
      code: `const wf = Waterflow.init({ root: '#page' });

wf.setState('#night-tide', true);  // on
wf.setState('#night-tide', false); // off
wf.getState('#night-tide');        // true | false`,
    },
    {
      label: 'Listen for changes',
      code: `document.getElementById('night-tide').addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.checked); // 'on' | 'off', true | false
});`,
    },
  ],

  api: [
    ['setState(target, true | false)', 'Checks or unchecks the switch and updates the water.'],
    ['getState(target)', 'Returns the native <code>checked</code> boolean.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'on\' | \'off\', checked }</code>.'],
  ],

  a11y: [
    'A real checkbox: <kbd>Space</kbd>, click, tap and a wrapping <code>&lt;label for&gt;</code> toggle it; <code>role="switch"</code> is added automatically when no role is given.',
    'Name it with a visible <code>&lt;label for&gt;</code> or <code>aria-labelledby</code>; add <code>aria-describedby</code> for a hint.',
    'On/off is exposed through the native checked state; the water is decorative and never the only signal.',
    'The switch pool is at least 44 × 44 px and shows a visible focus ring.',
  ],
};
