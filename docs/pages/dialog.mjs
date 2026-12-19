export default {
  live: `<h3 class="kit-card__title" id="dialog-card-title">Dialog</h3>
<button type="button" id="tide-dialog-trigger" data-water="dialog" aria-controls="tide-dialog" aria-describedby="dialog-hint">Open tide notes</button>
<dialog class="kit-dialog" id="tide-dialog" aria-labelledby="tide-dialog-title" aria-describedby="tide-dialog-body">
  <h4 class="kit-dialog__title" id="tide-dialog-title">Tide notes</h4>
  <p class="kit-dialog__copy" id="tide-dialog-body">The spring tide clears the lower reef at dawn — the best window is 06:10 to 08:40.</p>
  <div class="kit-dialog__actions">
    <button type="button" class="kit-btn" data-dialog-close>Close</button>
  </div>
</dialog>
<output class="kit-card__readout" id="dialog-readout" data-water-ui>CLOSED · 42%</output>
<p class="kit-card__hint" id="dialog-hint" data-water-ui>NATIVE MODAL · ESC OR BACKDROP CLOSES</p>`,

  what: `<p>A real trigger <code>&lt;button&gt;</code> that opens a native <code>&lt;dialog&gt;</code> with <code>showModal()</code>. The dialog enters the browser's top layer as a CSS-water panel — a themed gradient sheet with a deep ink backdrop — while the trigger's pool fills from 42% to 90%. Native modal semantics handle focus trapping, the inert background and <kbd>Escape</kbd>; the library keeps the trigger's state, the theme tokens and the authored DOM in sync.</p>`,

  useFor: [
    'Focused decisions or short reading that must interrupt the page — confirmations, tide notes, terms, a small form.',
    'Any flow where the browser\'s native modal behaviour (focus containment, <kbd>Escape</kbd>, top-layer stacking) is an advantage.',
  ],
  notFor: [
    'Messages that need no decision — use Toast (06) so focus is never stolen.',
    'Long scrolling documents; a modal should stay short and dismissible.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water="dialog" aria-controls="dlg-id"&gt;</code> paired with a native <code>&lt;dialog id="dlg-id"&gt;</code> (found by <code>aria-controls</code>, else the next sibling <code>&lt;dialog&gt;</code>; a missing id is generated). The library sets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> on the trigger, adds the <code>data-water-dialog</code> marker to the dialog, and copies the active theme tokens onto it inline so theme changes and per-control themes reach the panel.' },
    { term: 'Hooks', html: 'Trigger pool <code>--wf-fill</code> is <code>0.42</code> closed and <code>0.90</code> open; <code>data-water-state</code> is <code>closed</code> or <code>open</code> on the trigger and its pool. The open dialog is styled by <code>dialog[data-water-dialog]</code> with <code>::backdrop</code> at 72% of the theme ink; the panel uses the theme\'s mid, deep, hi and ink tokens, so every preset restyles it.' },
    { term: 'Closing', html: 'The trigger toggles open and closed. Inside the dialog, any element with <code>data-dialog-close</code> closes it; clicking the backdrop (the dialog element itself outside its content) closes it; <kbd>Escape</kbd> fires the native <code>cancel</code> event and closes with source <code>escape</code>; a native <code>close()</code> is synced with source <code>native</code>. Closing returns focus to the trigger.' },
    { term: 'Events', html: '<code>waterflow:state</code> bubbles from the trigger with <code>{ state: \'open\' | \'closed\', open, source }</code>; <code>source</code> is <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>backdrop</code>, <code>close-button</code> or <code>native</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="dialog" aria-controls="tide-dialog">Open tide notes</button>
<dialog id="tide-dialog" aria-labelledby="tide-dialog-title">
  <h2 id="tide-dialog-title">Tide notes</h2>
  <p>The spring tide clears the lower reef at dawn.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>`,
    },
    {
      label: 'Open, close & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('tide-dialog-trigger');

wf.setState(trigger, 'open');   // or true
wf.getState(trigger);           // true
wf.setState(trigger, false);    // closes and returns focus to the trigger

trigger.addEventListener('waterflow:state', (event) => {
  const { state, open, source } = event.detail;
  console.log(state, open, source); // 'closed', false, 'escape' | 'backdrop' | 'api' | ...
});`,
    },
  ],

  api: [
    ['setState(trigger, true | false | \'open\' | \'closed\')', 'Opens with <code>showModal()</code> or closes the dialog and syncs the trigger state. Throws if no dialog element was found.'],
    ['getState(trigger)', 'Boolean — whether the dialog is open.'],
    ['waterflow:state', 'Bubbles from the trigger with <code>{ state, open, source }</code>.'],
  ],

  a11y: [
    'The real <code>&lt;dialog&gt;</code> is opened with <code>showModal()</code>, so the browser puts it in the top layer, makes the rest of the page inert and keeps focus inside; <kbd>Escape</kbd> dismisses it natively.',
    'The trigger is a real button with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code>.',
    'Name the dialog with <code>aria-labelledby</code> pointing at its heading and describe it with <code>aria-describedby</code>; put a real close button (with <code>data-dialog-close</code>) inside, at least 44 px tall with a visible focus ring.',
    'Focus returns to the trigger after every close path — button, backdrop, <kbd>Escape</kbd> or script.',
    'The panel keeps at least 4.5:1 text contrast in every theme; its watery gradient, backdrop and trigger fill are decorative reinforcement, not the only signal.',
    'Without JavaScript the trigger is a plain button and the closed dialog is hidden by the browser; no modal is forced.',
  ],
};
