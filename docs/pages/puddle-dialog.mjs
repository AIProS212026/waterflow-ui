export default {
  live: `<h3 class="kit-card__title" id="puddle-dialog-card-title">Puddle dialog</h3>
<button type="button" id="tide-puddle-trigger" data-water="puddledialog" aria-controls="tide-puddle-dialog" aria-describedby="puddle-hint">Open tide notes</button>
<dialog class="kit-dialog" id="tide-puddle-dialog" aria-labelledby="tide-puddle-title" aria-describedby="tide-puddle-body">
  <h4 class="kit-dialog__title" id="tide-puddle-title">Tide notes</h4>
  <p class="kit-dialog__copy" id="tide-puddle-body">The spring tide clears the lower reef at dawn — the best window is 06:10 to 08:40.</p>
  <div class="kit-dialog__actions">
    <button type="button" class="kit-btn" data-dialog-close>Close</button>
  </div>
</dialog>
<output class="kit-card__readout" id="puddle-dialog-readout" data-water-ui>CLOSED · 38%</output>
<p class="kit-card__hint" id="puddle-hint" data-water-ui>NATIVE MODAL · PUDDLE BACKDROP · ESC OR BACKDROP CLOSES</p>`,

  what: `<p>A real trigger <code>&lt;button&gt;</code> that opens a native <code>&lt;dialog&gt;</code> with <code>showModal()</code>, in puddle dress. The dialog enters the browser's top layer as a CSS-water panel carrying the <code>data-water-dialog="puddle"</code> marker — an irregular 30–40 px lobed radius instead of the plain dialog's even corners — and its <code>::backdrop</code> is a spread of water: a radial highlight at 50% 58% over a deep mid-tinted ink pool. The trigger's pool fills from a closed 38% to an open 92%. Native modal semantics handle focus trapping, the inert background and <kbd>Escape</kbd>; the library keeps the trigger's state, the theme tokens and the authored DOM in sync exactly as Dialog (16) does.</p>`,

  useFor: [
    'Focused decisions or short reading that should interrupt the page with a softer, puddle-shaped panel — confirmations, tide notes, terms, a small form.',
    'Any flow where the browser\'s native modal behaviour (focus containment, <kbd>Escape</kbd>, top-layer stacking) is an advantage and the plainer Dialog feels too formal.',
  ],
  notFor: [
    'Messages that need no decision — use Toast (06) so focus is never stolen.',
    'Long scrolling documents; a modal should stay short and dismissible.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water="puddledialog" aria-controls="dlg-id"&gt;</code> paired with a native <code>&lt;dialog id="dlg-id"&gt;</code> (found by <code>aria-controls</code>, else the next sibling <code>&lt;dialog&gt;</code>; a missing id is generated). The library sets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> on the trigger, sets <code>data-water-dialog="puddle"</code> on the dialog, and copies the active theme tokens onto it inline so theme changes and per-control themes reach the panel.' },
    { term: 'Hooks', html: 'Trigger pool <code>--wf-fill</code> is <code>0.38</code> closed and <code>0.92</code> open; <code>data-water-state</code> is <code>closed</code> or <code>open</code> on the trigger and its pool. The open dialog is styled by <code>dialog[data-water-dialog="puddle"]</code> with a lobed border-radius and a layered radial <code>::backdrop</code>; the panel uses the theme\'s mid, deep, hi and ink tokens, so every preset restyles it.' },
    { term: 'Closing', html: 'The trigger toggles open and closed. Inside the dialog, any element with <code>data-dialog-close</code> closes it; clicking the backdrop (the dialog element itself outside its content) closes it; <kbd>Escape</kbd> fires the native <code>cancel</code> event and closes with source <code>escape</code>; a native <code>close()</code> is synced with source <code>native</code>. Closing returns focus to the trigger.' },
    { term: 'Events', html: '<code>waterflow:state</code> bubbles from the trigger with <code>{ state: \'open\' | \'closed\', open, source }</code>; <code>source</code> is <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>backdrop</code>, <code>close-button</code> or <code>native</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="puddledialog" aria-controls="tide-puddle-dialog">Open tide notes</button>
<dialog id="tide-puddle-dialog" aria-labelledby="tide-puddle-title">
  <h2 id="tide-puddle-title">Tide notes</h2>
  <p>The spring tide clears the lower reef at dawn.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>`,
    },
    {
      label: 'Open, close &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('tide-puddle-trigger');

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
    ['setState(trigger, true | false | \'open\' | \'closed\')', 'Opens with <code>showModal()</code> or closes the dialog and syncs the trigger state. Throws if no dialog element was found; anything else throws <code>Waterflow.setState: puddle dialog state must be true, false, "open" or "closed"</code>.'],
    ['getState(trigger)', 'Boolean — whether the dialog is open.'],
    ['waterflow:state', 'Bubbles from the trigger with <code>{ state, open, source }</code>.'],
    ['debug()', 'The control entry carries <code>kind: \'puddledialog\'</code>, <code>state</code>, <code>open</code>, <code>dialogId</code> and <code>percent</code>.'],
  ],

  a11y: [
    'The real <code>&lt;dialog&gt;</code> is opened with <code>showModal()</code>, so the browser puts it in the top layer, makes the rest of the page inert and keeps focus inside; <kbd>Escape</kbd> dismisses it natively.',
    'The trigger is a real button with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code>.',
    'Name the dialog with <code>aria-labelledby</code> pointing at its heading and describe it with <code>aria-describedby</code>; put a real close button (with <code>data-dialog-close</code>) inside, at least 44 px tall with a visible focus ring.',
    'Focus returns to the trigger after every close path — button, backdrop, <kbd>Escape</kbd> or script.',
    'The panel keeps at least 4.5:1 text contrast in every theme; the lobed corners and the puddle backdrop are decorative reinforcement, not the only signal, and reduced motion changes nothing because no transition is required.',
    'Without JavaScript the trigger is a plain button and the closed dialog is hidden by the browser; no modal is forced.',
  ],
};
