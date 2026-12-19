export default {
  live: `<h3 class="kit-card__title" id="popover-card-title">Popover</h3>
<p class="kit-card__label" id="popover-label">Anchored water panel</p>
<button type="button" class="wf-popover__trigger" id="tide-popover-trigger" data-water="popover" aria-controls="tide-popover-panel" data-water-align="start" aria-haspopup="dialog" aria-expanded="false">Next slack water</button>
<div class="wf-popover__panel" id="tide-popover-panel" role="dialog" aria-labelledby="tide-popover-title">
  <h3 id="tide-popover-title">Next slack water</h3>
  <p>The channel turns at 14:20 and stays quiet for about twenty minutes. Best window for the eastern passage.</p>
  <a href="#what-it-does">Read what it does</a>
</div>
<output class="kit-card__readout" id="popover-readout" data-water-ui>CLOSED · ALIGN START</output>
<p class="kit-card__hint" id="popover-hint" data-water-ui>CLICK THE TRIGGER · ESC OR OUTSIDE CLOSES · FLIPS ABOVE WHEN NEEDED</p>`,

  what: `<p>A trigger button paired with an authored panel (a sibling found through <code>aria-controls</code>, or the next <code>.wf-popover__panel</code> / <code>role="dialog"</code> element). On mount the panel is hidden in place and remembered; when opened, the library moves the authored panel into a fixed body portal that reuses the library\'s portal pool engine with its own theme tokens and water surface, fills the trigger pool from 38% to 86%, positions the portal below the trigger aligned to its start or end edge, flips it above when there is not enough room and clamps it inside 8 px viewport margins. Focus moves to the first focusable control inside the panel and returns to the trigger on Escape or a close. Outside pointer presses and scrolls close it. On close and on destroy the authored panel is put back in its original parent at its original next sibling position, with its <code>hidden</code> attribute and id restored exactly.</p>`,

  useFor: [
    'Short contextual details or a few links anchored to one trigger, opened on demand.',
    'Interfaces where the panel must escape an overflow-hidden ancestor while preserving authored DOM order on close.',
  ],
  notFor: [
    'A full-screen modal confirmation — use Dialog (16) or Drawer (42).',
    'A plain text hint with no focusable content — use Tooltip (17).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button data-water="popover" aria-controls="panel-id"&gt;</code> followed by an authored <code>&lt;div class="wf-popover__panel" role="dialog" id="panel-id"&gt;</code>. The panel keeps its own role, heading and focusable children. If <code>aria-controls</code> is absent, the next sibling matching <code>.wf-popover__panel, [role="dialog"]</code> is used.' },
    { term: 'Alignment &amp; placement', html: '<code>data-water-align="start"</code> (default) aligns the panel\'s left edge with the trigger; <code>data-water-align="end"</code> aligns the right edges. Width is <code>min(320px, max(200px, vw − 16px))</code>; the panel flips above the trigger when it does not fit below and clamps inside 8 px margins.' },
    { term: 'Portal &amp; DOM restoration', html: 'On first open a fixed <code>.wf-pool.wf-pool--selectmenu.wf-popover</code> portal is appended to <code>&lt;body&gt;</code>, carries <code>data-water-ui</code> and the trigger\'s resolved z-index, and the authored panel is moved inside it. On close the panel is moved back before its original next sibling (or appended to its original parent) and hidden; destroy removes the portal and restores the panel\'s id and hidden attribute.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'open\' | \'closed\', open, source }</code> bubbles from the trigger with <code>source</code> <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>outside</code>, <code>resize</code> or <code>native</code>. <code>Waterflow.setState(trigger, true | false)</code> opens or closes; <code>getState</code> returns a boolean.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="popover" aria-controls="slack-panel" data-water-align="start">
  Next slack water
</button>
<div class="wf-popover__panel" id="slack-panel" role="dialog" aria-labelledby="slack-title">
  <h3 id="slack-title">Next slack water</h3>
  <p>The channel turns at 14:20 for about twenty minutes.</p>
  <a href="/tides/">Full tide table</a>
</div>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.querySelector('[data-water="popover"]');

trigger.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.source);
});

wf.setState(trigger, true);  // open; focus moves inside
wf.getState(trigger);        // true
wf.setState(trigger, false); // close; panel returns to the document flow`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\', open, source }</code> bubbles from the trigger. <code>source</code> is <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>outside</code>, <code>resize</code> or <code>native</code>.'],
    ['<code>Waterflow.setState(trigger, boolean)</code>', '<code>true</code> / <code>\'open\'</code> moves the panel into the portal, positions it and focuses the first focusable child; <code>false</code> / <code>\'closed\'</code> returns the panel to its original place and hides it. Missing panel throws <code>Waterflow: popover panel not found</code> when opening.'],
    ['<code>Waterflow.getState(trigger)</code>', 'Boolean open state.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'popover\'</code>, <code>state</code>, <code>open</code>, <code>percent</code> and <code>focus</code>.'],
  ],

  a11y: [
    'The trigger is a real button with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> pointing at the authored panel\'s id; the panel keeps its own <code>role="dialog"</code> and <code>aria-labelledby</code> heading.',
    'Opening moves focus to the first focusable control inside the panel; <kbd>Esc</kbd> closes from anywhere inside the portal and returns focus to the trigger. Outside pointer presses and scrolls close without stealing focus.',
    'The panel is layered on a themed water surface with a 66% ink scrim; links and buttons inside take a 3 px <code>--wf-focus</code> outline with an ink halo.',
    'The portal and trigger pool are kept inside the viewport by flipping and clamping, so the panel remains fully reachable at 390 px.',
    'Without JavaScript the trigger is an ordinary button and the authored panel stays visible in the document flow. Destroy moves the panel back to its exact original parent/next-sibling slot, restores its id and hidden state, and removes the portal and its pool.',
  ],
};
