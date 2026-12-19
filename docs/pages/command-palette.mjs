export default {
  live: `<h3 class="kit-card__title" id="command-palette-card-title">Command palette</h3>
<p class="kit-card__label" id="commandpalette-label">Jump anywhere</p>
<button type="button" class="wf-palette__trigger" id="tide-palette-trigger" data-water="commandpalette" aria-controls="tide-palette" aria-haspopup="dialog" aria-expanded="false">Open command palette</button>
<dialog class="wf-palette" id="tide-palette" aria-labelledby="tide-palette-heading">
  <div class="wf-palette__bar">
    <h4 class="wf-palette__title" id="tide-palette-heading">Jump to</h4>
    <button type="button" class="wf-palette__close" data-dialog-close>Esc</button>
  </div>
  <input class="wf-palette__input" id="tide-palette-input" type="search" placeholder="Search pages and controls" aria-label="Search commands" autocomplete="off">
  <ul class="wf-palette__list" id="tide-palette-list" role="listbox" aria-label="Matching destinations">
    <li><a class="wf-palette__option" id="tide-palette-opt-1" role="option" href="#what-it-does" data-water-keywords="overview intro">What it does</a></li>
    <li><a class="wf-palette__option" id="tide-palette-opt-2" role="option" href="#options" data-water-keywords="settings attributes">Options</a></li>
    <li><a class="wf-palette__option" id="tide-palette-opt-3" role="option" href="#markup-examples" data-water-keywords="code snippet">Markup and examples</a></li>
    <li><a class="wf-palette__option" id="tide-palette-opt-4" role="option" href="#api" data-water-keywords="methods events">API</a></li>
    <li><a class="wf-palette__option" id="tide-palette-opt-5" role="option" href="#accessibility" data-water-keywords="keyboard screen reader">Accessibility</a></li>
  </ul>
  <p class="wf-palette__empty" hidden>No command matches that search.</p>
  <p class="wf-palette__foot">Up and Down move · Enter opens · Esc closes</p>
</dialog>
<output class="kit-card__readout" id="commandpalette-readout" data-water-ui>CLOSED · 5 COMMANDS</output>
<p class="kit-card__hint" id="commandpalette-hint" data-water-ui>CTRL / CMD + K OPENS · TYPE TO FILTER · ARROWS MOVE · ENTER SELECTS</p>`,

  what: `<p>A command palette built from a real trigger button, a native modal <code>&lt;dialog&gt;</code>, a real search input and a list of real anchor links. On mount the library wires the trigger to its dialog, marks the input as a <code>role="combobox"</code> with <code>aria-autocomplete="list"</code> and <code>aria-expanded</code>, links it to the <code>role="listbox"</code> of <code>role="option"</code> rows, and assigns ids to options that lack one. Typing filters the rows by their visible text and optional <code>data-water-keywords</code>, hiding non-matches at the list-item level and showing an authored empty message when nothing matches. <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>K</kbd> toggles the palette from anywhere on the page, <kbd>ArrowUp</kbd>/<kbd>ArrowDown</kbd>/<kbd>Home</kbd>/<kbd>End</kbd> move the active option and <kbd>Enter</kbd> closes the dialog before clicking the active real link. Escape, a backdrop click and the close button close it natively and return focus to the trigger.</p>`,

  useFor: [
    'Site-wide jump-to-page and jump-to-section search opened from a keyboard shortcut or a visible trigger.',
    'Docs, dashboards and app shells where results are real links that must work with or without JavaScript.',
  ],
  notFor: [
    'Picking a value inside a form field — use Combobox (21) or Select (12).',
    'Confirming one destructive action — use Dialog (16).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button data-water="commandpalette" aria-controls="palette-id"&gt;</code> plus a native <code>&lt;dialog class="wf-palette"&gt;</code> containing an input, a <code>role="listbox"</code> list of <code>role="option"</code> links or buttons (options may sit inside <code>&lt;li&gt;</code> rows), an optional <code>.wf-palette__empty</code> element and a <code>[data-dialog-close]</code> button. If the trigger has no <code>aria-controls</code>, the next sibling <code>&lt;dialog&gt;</code> is used.' },
    { term: 'Filtering', html: 'Matching is a case-insensitive substring test over each option\'s text plus its <code>data-water-keywords</code>. The list item around the option receives the native <code>hidden</code> attribute at its authored value on destroy; the active option carries <code>data-active</code> and the input\'s <code>aria-activedescendant</code> points to its id.' },
    { term: 'Keyboard &amp; shortcut', html: '<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>K</kbd> toggles the palette unless focus is already in an input, textarea or contenteditable and the palette is closed. With the dialog open, <kbd>ArrowUp</kbd>/<kbd>ArrowDown</kbd> wrap through visible options, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends, <kbd>Enter</kbd> selects the active option and <kbd>Esc</kbd> closes (browser <code>cancel</code>). Pointer movement over a row updates the active option.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input { query, results, total, active, activeId, source }</code> bubbles on filtering and keyboard movement; <code>waterflow:state</code> fires with <code>state: \'open\' | \'closed\' | \'selected\'</code> carrying <code>source</code> and the selected option\'s <code>id</code>, <code>href</code>, <code>label</code> and <code>query</code>. <code>Waterflow.setState(trigger, true | false)</code> opens or closes; <code>getState</code> returns a boolean.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="commandpalette" aria-controls="site-palette">
  Open command palette
</button>
<dialog class="wf-palette" id="site-palette" aria-labelledby="palette-title">
  <h2 id="palette-title">Jump to</h2>
  <input class="wf-palette__input" type="search" aria-label="Search commands">
  <ul class="wf-palette__list" role="listbox" aria-label="Matches">
    <li><a class="wf-palette__option" role="option" href="/docs/">Getting started</a></li>
    <li><a class="wf-palette__option" role="option" href="/docs/api/" data-water-keywords="events methods">API</a></li>
  </ul>
  <p class="wf-palette__empty" hidden>No matches.</p>
  <button type="button" data-dialog-close>Close</button>
</dialog>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('site-palette-trigger');

trigger.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.source);
});
trigger.addEventListener('waterflow:input', (event) => {
  console.log(event.detail.query, event.detail.results);
});

wf.setState(trigger, true);  // open
wf.getState(trigger);        // true
wf.setState(trigger, false); // close`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\' | \'selected\', open, source, results, total }</code> bubbles from the trigger; a selection adds <code>id</code>, <code>href</code>, <code>label</code> and <code>query</code>. <code>source</code> is <code>trigger</code>, <code>shortcut</code>, <code>api</code>, <code>escape</code>, <code>backdrop</code>, <code>close-button</code>, <code>select</code> or <code>native</code>.'],
    ['<code>waterflow:input</code>', '<code>{ query, results, total, active, activeId, source }</code> bubbles from the trigger as the query changes and as the active option moves by keyboard.'],
    ['<code>Waterflow.setState(trigger, boolean)</code>', '<code>true</code> or <code>\'open\'</code> opens with the native <code>showModal()</code> and resets the query; <code>false</code> or <code>\'closed\'</code> closes and returns focus. An invalid state throws <code>Waterflow.setState: …</code>.'],
    ['<code>Waterflow.getState(trigger)</code>', 'Boolean open state.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'commandpalette\'</code>, <code>state</code>, <code>open</code>, <code>query</code>, <code>results</code>, <code>total</code>, <code>active</code> and <code>percent</code>.'],
  ],

  a11y: [
    'The trigger is a real <code>&lt;button&gt;</code> with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code>; the dialog is a native modal <code>&lt;dialog&gt;</code> opened with <code>showModal()</code>, so focus is trapped in the top layer and the page behind is inert.',
    'The search field is a real input upgraded to <code>role="combobox"</code> with <code>aria-autocomplete="list"</code>; its <code>aria-activedescendant</code> follows the active option, whose id is generated when missing.',
    'Options are real links with <code>role="option"</code>; hover or keyboard movement marks the active row visually and programmatically. <kbd>Enter</kbd> closes the dialog and follows the real link; <kbd>Esc</kbd> cancels through the dialog\'s native <code>cancel</code> event and focus returns to the trigger.',
    'The empty message is a real hidden element toggled with the native <code>hidden</code> attribute, and the filter never removes options from the DOM, so links remain reachable.',
    'The trigger and input take a 3 px <code>--wf-focus</code> outline with an ink halo. Without JavaScript the trigger is a plain button and the dialog stays closed until the browser\'s own dialog behaviour is invoked; destroy closes the dialog and restores the trigger, input, empty message and option ids exactly.',
  ],
};
