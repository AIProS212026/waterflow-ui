export default {
  live: `<h3 class="kit-card__title" id="frozen-state-card-title">Frozen (disabled) state</h3>
<div class="doc-sample__row">
  <button type="button" class="wf-frozen" id="tide-frozen" data-water="frozen" aria-describedby="frozen-hint">Frozen valve</button>
</div>
<output class="kit-card__readout" id="frozen-state-readout" data-water-ui>FROZEN · 18% · INPUT BLOCKED</output>
<p class="kit-card__hint" id="frozen-hint" data-water-ui>FOCUSABLE, NOT ACTIVATABLE · TAB STILL PASSES · THAW WITH SETSTATE(FALSE)</p>`,

  what: `<p>A real <code>&lt;button&gt;</code> locked in an ice pool. The <code>frozen</code> kind mounts as a Button at a frozen 18% fill: the library sets <code>aria-disabled="true"</code>, <code>data-water-frozen="true"</code> on the host and pool, and <code>data-water-state="frozen"</code>. A capture-phase guard on the host intercepts <code>click</code>, <code>dblclick</code>, pointer, mouse and touch presses, <code>keydown</code> / <code>keypress</code> / <code>keyup</code>, <code>beforeinput</code>, <code>input</code>, <code>change</code>, <code>submit</code>, <code>dragstart</code> and <code>contextmenu</code>, calling <code>preventDefault()</code> and stopping propagation — activation is impossible, yet the button stays focusable: <kbd>Tab</kbd>, <kbd>Shift</kbd> and <kbd>Escape</kbd> pass through untouched so keyboard users can move past it. Thawing with <code>setState(el, false)</code> or the instance-wide <code>setFrozen(el, false)</code> removes the guard's effect, drops <code>aria-disabled</code>, and fills the pool to a live 62% in the <code>active</code> state.</p>`,

  useFor: [
    'A destructive or gated action waiting on a condition — permissions, a signed form, a day lock — where the control should stay visible and explain itself rather than disappear.',
    'Any existing water control that needs to be temporarily locked from script: <code>setFrozen(el, true)</code> works on every mounted control, not only the <code>frozen</code> kind.',
  ],
  notFor: [
    'A permanently unavailable action — prefer removing it or using a plain disabled button so the page does not promise interaction.',
    'A loading state while a request is in flight — Button (01) already owns <code>loading</code> with <code>aria-busy</code> and a count-up label.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" class="wf-frozen" data-water="frozen"&gt;Frozen valve&lt;/button&gt;</code>. The host must be a real <code>&lt;button&gt;</code>; it is wrapped in a rounded 999 px pool and takes the same label wrapping (<code>.wf-button__label</code>) as Button. The sample starts frozen.' },
    { term: 'States &amp; fills', html: '<code>data-water-state</code> is <code>frozen</code> or <code>active</code> on the host and pool; <code>data-water-frozen="true"</code> is present only while frozen. Fill is <code>0.18</code> frozen and <code>0.62</code> active. The pool is on the no-hover list and the frozen host uses <code>cursor: not-allowed</code>; the ice surface and a 64% ink scrim come from the theme.' },
    { term: 'Blocking', html: 'A capture-phase guard on the host swallows activation and input events while frozen (<code>event.cancelable</code> events are <code>preventDefault</code>ed and propagation stops before the button handler can run). Keyboard <kbd>Tab</kbd>, <kbd>Shift</kbd> and <kbd>Escape</kbd> are always allowed; pointer hover water is suppressed while frozen. <code>aria-disabled="true"</code> is set instead of the <code>disabled</code> attribute so focus and discovery still work.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'frozen\' | \'active\', frozen, percent, source }</code> bubbles from the control when it flips (not on mount). <code>setState(button, true | false | \'frozen\' | \'thawed\' | \'active\')</code> or <code>{ frozen: boolean }</code>; <code>Waterflow.setFrozen(target, boolean)</code> freezes or thaws any control in the instance and returns the instance. <code>getState(button)</code> returns a boolean.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" class="wf-frozen" data-water="frozen">Frozen valve</button>`,
    },
    {
      label: 'Thaw, freeze &amp; freeze any control',
      code: `const wf = Waterflow.init({ root: '#page' });
const valve = document.getElementById('tide-frozen');

wf.setState(valve, false);        // or 'thawed' / 'active' -> 62% fill
wf.getState(valve);               // false
wf.setState(valve, 'frozen');     // or true -> 18% fill, aria-disabled

// The same capability works on any mounted control:
wf.setFrozen('#dive-button', true);
wf.setFrozen('#dive-button', false);

valve.addEventListener('waterflow:state', (event) => {
  const { state, frozen, percent, source } = event.detail;
  console.log(state, frozen, percent, source);
});`,
    },
  ],

  api: [
    ['<code>setState(button, true | false | \'frozen\' | \'thawed\' | \'active\')</code>', 'Freezes or thaws the control. Any other value throws <code>Waterflow.setState: frozen state must be true, false, "frozen" or "thawed"</code>. Passing <code>{ frozen: boolean }</code> to <code>setState</code> works for any kind.'],
    ['<code>Waterflow.setFrozen(target, frozen)</code>', 'Freezes or thaws any control in the instance; returns the instance; a non-boolean throws <code>Waterflow.setFrozen: frozen must be true or false</code>.'],
    ['<code>getState(button)</code>', 'Boolean — <code>true</code> while frozen.'],
    ['<code>waterflow:state</code>', '<code>{ state: \'frozen\' | \'active\', frozen, percent, source }</code> bubbles from the control when the frozen flag flips after mount.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'frozen\'</code>, <code>state</code>, <code>frozen</code>, <code>percent</code> and <code>focus</code>.'],
  ],

  a11y: [
    'The host stays a real <code>&lt;button&gt;</code> and stays focusable: while frozen it carries <code>aria-disabled="true"</code> and <code>data-water-frozen="true"</code>, and activation through mouse, touch, <kbd>Enter</kbd> or <kbd>Space</kbd> is stopped before any handler runs.',
    '<kbd>Tab</kbd>, <kbd>Shift</kbd> and <kbd>Escape</kbd> are never intercepted, so keyboard users are not trapped; the 3 px focus ring with an ink halo still paints on <code>:focus-visible</code>.',
    'The state is exposed in text and attributes (<code>data-water-state="frozen"</code>, <code>aria-disabled</code>, <code>cursor: not-allowed</code>), not by colour alone; the ice tint is reinforcement.',
    'Hover water is suppressed while frozen, so the surface does not invite a click that cannot land; the pool is on the no-hover list.',
    'Thawing restores the exact authored <code>aria-disabled</code> and <code>data-water-frozen</code> values (or removes them if they were absent), and Destroy removes the capture-phase listeners and restores the label markup.',
  ],
};
