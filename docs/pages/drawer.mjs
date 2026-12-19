export default {
  live: `<h3 class="kit-card__title" id="drawer-card-title">Drawer</h3>
<p class="kit-card__label" id="drawer-label">Edge sheet over the page</p>
<button type="button" class="wf-drawer__trigger" id="tide-drawer-trigger" data-water="drawer" aria-controls="tide-drawer" aria-haspopup="dialog" aria-expanded="false">Open field notes</button>
<dialog class="wf-drawer" id="tide-drawer" data-water-side="right" aria-labelledby="tide-drawer-title">
  <h3 id="tide-drawer-title">Field notes</h3>
  <p>An edge sheet on a native modal dialog. The page behind is inert while it is open.</p>
  <ul class="wf-drawer__list">
    <li>Slack water at 14:20 — the channel turns for twenty minutes.</li>
    <li>Wind backs north-west after the front clears the headland.</li>
    <li>Take the eastern passage; the western reef stays shallow.</li>
  </ul>
  <button type="button" class="wf-drawer__close" data-drawer-close>Close notes</button>
</dialog>
<output class="kit-card__readout" id="drawer-readout" data-water-ui>CLOSED · RIGHT EDGE</output>
<p class="kit-card__hint" id="drawer-hint" data-water-ui>OPENS FROM THE RIGHT · ESC · BACKDROP CLICK · RETURN FOCUS</p>`,

  what: `<p>An edge sheet built on the library\'s Dialog pattern: a real trigger button paired with a native modal <code>&lt;dialog&gt;</code> carrying <code>data-water-side="left" | "right" | "bottom"</code> and the <code>wf-drawer</code> class. On mount the library marks the dialog with <code>data-water-dialog</code>, copies the active theme tokens and CSS variables onto it, wires the trigger to open with <code>showModal()</code> and anchors the sheet to the chosen edge. The pool behind the trigger fills from 42% to 90% while the sheet is open and stamps the shared canvas at the trigger center. Escape, a backdrop click and any <code>[data-drawer-close]</code> or <code>[data-dialog-close]</code> control close it; focus returns to the trigger except when closed by the API with <code>returnFocus: false</code>.</p>`,

  useFor: [
    'Secondary navigation, filters or field notes that slide in from an edge on desktop and mobile.',
    'Long contexts that should stay out of the main column until the reader asks for them.',
  ],
  notFor: [
    'A compact confirmation at the center of the screen — use Dialog (16).',
    'Always-visible navigation — use the site sidebar or Tabs (04).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button data-water="drawer" aria-controls="drawer-id"&gt;</code> and a native <code>&lt;dialog class="wf-drawer" id="drawer-id" data-water-side="right"&gt;</code> with a heading, content and a <code>[data-drawer-close]</code> or <code>[data-dialog-close]</code> button. If the trigger lacks <code>aria-controls</code>, the next sibling <code>&lt;dialog&gt;</code> is used.' },
    { term: 'Sides', html: '<code>data-water-side="right"</code> (default) pins the sheet to the right edge, <code>left</code> to the left edge and <code>bottom</code> across the bottom as a sheet. Width is <code>min(360px, calc(100vw − 40px))</code>; height is <code>100vh</code> for side panels and up to <code>80vh</code> for the bottom sheet, with the safe-area inset respected.' },
    { term: 'Focus, scrim &amp; theming', html: 'The native <code>&lt;dialog&gt;</code> renders in the top layer over a theme-ink <code>::backdrop</code>, traps focus and handles Escape. On mount the library copies the current theme tokens inline so the dialog matches per-control themes. Closing restores focus to the trigger; API close with <code>{ returnFocus: false }</code> leaves focus where it is.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'open\' | \'closed\', open, side, source }</code> bubbles from the trigger. <code>Waterflow.setState(trigger, true | false)</code> opens or closes; <code>getState</code> returns a boolean. Anchor checks on <code>aria-controls</code> and <code>aria-expanded</code> stay in sync.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="drawer" aria-controls="filters-drawer">
  Open filters
</button>

<dialog class="wf-drawer" id="filters-drawer" data-water-side="right" aria-labelledby="filters-title">
  <h2 id="filters-title">Filters</h2>
  <p>Narrow the results by depth band and region.</p>
  <button type="button" data-drawer-close>Close</button>
</dialog>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('filters-trigger');

trigger.addEventListener('waterflow:state', (event) => {
  const { state, open, side, source } = event.detail;
  console.log(state, open, side, source);
});

wf.setState(trigger, true);  // open
wf.getState(trigger);        // true
wf.setState(trigger, false); // close and return focus`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\', open, side, source }</code> bubbles from the trigger. <code>source</code> is <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>backdrop</code>, <code>close-button</code> or <code>native</code>.'],
    ['<code>Waterflow.setState(trigger, boolean)</code>', '<code>true</code> / <code>\'open\'</code> opens with <code>showModal()</code>; <code>false</code> / <code>\'closed\'</code> closes and returns focus. If the dialog is missing, opening throws <code>Waterflow: drawer dialog element not found</code>.'],
    ['<code>Waterflow.getState(trigger)</code>', 'Boolean open state.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'drawer\'</code>, <code>state</code>, <code>open</code>, <code>side</code>, <code>percent</code> and <code>focus</code>.'],
  ],

  a11y: [
    'The trigger is a real button with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code>; the sheet is a native modal <code>&lt;dialog&gt;</code> shown with <code>showModal()</code>, giving a real focus trap, top-layer rendering and an inert background page.',
    'The sheet has <code>aria-labelledby</code> pointing at its heading and real buttons inside; Escape closes through the dialog\'s native <code>cancel</code> event and focus returns to the trigger.',
    'The backdrop is painted in the theme ink at 72% and the sheet surface carries a 66% ink scrim under its text, keeping body copy and controls at or above 4.5:1 across all eight themes.',
    'Buttons and links inside take a 3 px <code>--wf-focus</code> outline with an ink halo. Destroy closes an open dialog, restores the authored <code>open</code>, <code>id</code>, <code>data-water-dialog</code> and <code>style</code> exactly.',
  ],
};
