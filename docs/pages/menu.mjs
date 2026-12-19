export default {
  live: `<h3 class="kit-card__title" id="menu-card-title">Menu</h3>
<button type="button" id="tide-menu-trigger" data-water="menu" aria-controls="tide-menu-list" aria-describedby="menu-hint">Tide actions</button>
<ul class="kit-menu-list" id="tide-menu-list" role="menu" aria-labelledby="tide-menu-trigger">
  <li role="none"><a role="menuitem" href="/docs/">Lagoon chart</a></li>
  <li role="none"><a role="menuitem" href="/docs/table/">Tide table</a></li>
  <li role="none"><button type="button" role="menuitem" disabled>Export log</button></li>
</ul>
<output class="kit-card__readout" id="menu-readout" data-water-ui>CLOSED · 34% · NO ACTIVE ROW</output>
<p class="kit-card__hint" id="menu-hint" data-water-ui>CLICK OR PRESS DOWN · ARROWS MOVE · ESC CLOSES</p>`,

  what: `<p>A real trigger <code>&lt;button&gt;</code> plus a real <code>role="menu"</code> source list of links and buttons. While mounted the source list is hidden and its items open in a portalled water panel below (or above) the trigger — rows are real <code>&lt;a&gt;</code> and <code>&lt;button&gt;</code> elements with <code>role="menuitem"</code>, disabled items are skipped, and activating a button row clicks the original source button.</p>`,

  useFor: [
    'A compact set of actions behind one trigger — "Tide actions", row overflow menus, account or share menus.',
    'Mixed menus where some items are links and some are actions; both keep their real element type inside the water panel.',
  ],
  notFor: [
    'Choosing a form value — use Select (12) or Combobox (21), which own a value.',
    'Long lists of destinations that should always be visible — use a navigation list or Tabs.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water="menu" aria-controls="menu-id"&gt;</code> paired with a source list (<code>role="menu"</code>, <code>&lt;ul&gt;</code> or <code>&lt;menu&gt;</code>) holding <code>&lt;a&gt;</code>, <code>&lt;button&gt;</code> or <code>[role="menuitem"]</code> items. The source is found by <code>aria-controls</code> id, else the next sibling list; a missing id is generated. The trigger is named by its text, <code>aria-label</code> or <code>aria-labelledby</code>.' },
    { term: 'Hooks', html: 'Trigger pool <code>--wf-fill</code> is <code>0.34</code> closed and <code>0.88</code> open; <code>data-water-state</code> is <code>closed</code> or <code>open</code>, mirrored by <code>aria-expanded</code>. The panel reuses the <code>.wf-pool--selectmenu</code> material as <code>.wf-menu</code>: rows use the select-menu fill <code>0.26 + 0.68 × row / (rows − 1)</code>, the active row is a filled pill with <code>data-active</code>, and <code>--wf-menu-focus</code> carries the lens position.' },
    { term: 'Keyboard', html: 'Click, <kbd>Enter</kbd> or <kbd>Space</kbd> opens on the first enabled item; <kbd>ArrowDown</kbd> / <kbd>ArrowUp</kbd> open on the first / last item. While open: arrows move (wrapping and skipping disabled items), <kbd>Home</kbd> / <kbd>End</kbd> jump to the first / last enabled item, <kbd>Enter</kbd> / <kbd>Space</kbd> activate, <kbd>Escape</kbd> closes and returns focus to the trigger, <kbd>Tab</kbd> closes and lets focus move on, and printable keys run a 600 ms type-ahead over item labels. Focus stays on the real trigger with <code>aria-activedescendant</code> pointing at the active row.' },
    { term: 'Menu contrast', html: 'Rows are light text (<code>#e7f4f1</code>, white when active) on the dark tinted pool over a 68% ink scrim on the trigger and 66% on the panel, so the open menu keeps at least 4.5:1 in every theme and in both renderers.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="menu" aria-controls="tide-menu" id="tide-menu-trigger">
  Tide actions
</button>
<ul id="tide-menu" role="menu" aria-labelledby="tide-menu-trigger">
  <li role="none"><a role="menuitem" href="/docs/table/">Tide table</a></li>
  <li role="none"><button type="button" role="menuitem" id="export-log">Export log</button></li>
</ul>`,
    },
    {
      label: 'Open from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('tide-menu-trigger');

wf.setState(trigger, 'open');    // or true
wf.getState(trigger);            // true
wf.setState(trigger, 'closed');  // or false

trigger.addEventListener('waterflow:state', (event) => {
  const { state, open, source } = event.detail;
  console.log(state, open, source); // 'open', true, 'api' | 'trigger' | 'keyboard' | 'item' | ...
});`,
    },
  ],

  api: [
    ['setState(trigger, true | false | \'open\' | \'closed\')', 'Opens or closes the menu; opening with no start target leaves no active row until an arrow key or pointer moves.'],
    ['getState(trigger)', 'Boolean — whether the menu is open.'],
    ['waterflow:state', 'Bubbles from the trigger with <code>{ state: \'open\' | \'closed\', open, source }</code>.'],
  ],

  a11y: [
    'The trigger stays a real <code>&lt;button&gt;</code> with <code>aria-haspopup="menu"</code>, <code>aria-expanded</code> and <code>aria-controls</code>; focus never leaves it while the menu is open — <code>aria-activedescendant</code> names the active row.',
    'The portalled panel is <code>role="menu"</code> named after the trigger; rows are real links or buttons with <code>role="menuitem"</code> and <code>tabindex="-1"</code>, disabled rows carry <code>aria-disabled="true"</code>/<code>disabled</code> and are skipped by the keyboard.',
    'Full keyboard support: arrows, <kbd>Home</kbd>/<kbd>End</kbd>, <kbd>Enter</kbd>/<kbd>Space</kbd>, <kbd>Escape</kbd> (closes and returns focus), <kbd>Tab</kbd> (closes and moves on) and type-ahead.',
    'The trigger is at least 54 px tall and rows at least 48 px; focus rings are 3 px <code>--wf-focus</code> with an ink halo.',
    'Row text is light on the dark tinted pool and the active row adds a filled pill and weight change, never colour alone.',
    'Without JavaScript the authored trigger and source list are plain visible HTML.',
  ],
};
