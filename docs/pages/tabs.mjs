export default {
  live: `<h3 class="kit-card__title" id="kit-tabs-title">Tabs</h3>
<div role="tablist" aria-label="Tide notes" id="tide-tabs" data-water>
  <button type="button" role="tab" id="tab-lagoon" aria-controls="panel-lagoon" aria-selected="true">Lagoon</button>
  <button type="button" role="tab" id="tab-reef" aria-controls="panel-reef" aria-selected="false">Reef</button>
  <button type="button" role="tab" id="tab-deep" aria-controls="panel-deep" aria-selected="false">Deep</button>
</div>
<div class="kit-panels">
  <div role="tabpanel" id="panel-lagoon" aria-labelledby="tab-lagoon" class="kit-panel kit-panel--lagoon">
    <strong>Lagoon</strong>
    <span>Warm, shallow, striped by the sun.</span>
  </div>
  <div role="tabpanel" id="panel-reef" aria-labelledby="tab-reef" class="kit-panel kit-panel--reef" hidden>
    <strong>Reef</strong>
    <span>Bright coral under moving light.</span>
  </div>
  <div role="tabpanel" id="panel-deep" aria-labelledby="tab-deep" class="kit-panel kit-panel--deep" hidden>
    <strong>Deep</strong>
    <span>Cold blue, slow swell, distant glow.</span>
  </div>
</div>
<output class="kit-card__readout" id="tabs-readout" data-water-ui>SELECTED · LAGOON</output>
<p class="kit-card__hint" data-water-ui>ARROW KEYS MOVE THE WATER LENS</p>`,

  what: `<p>An ARIA tablist over a water pool. A bright lens slides under the selected tab, the water follows it, and the matching panel is revealed.</p>`,

  useFor: [
    'Switching between a few sibling views or categories in place without leaving the page.',
    'Content that splits naturally into named panels — sizes, plans, notes, previews.',
  ],
  notFor: [
    'Site navigation on its own — tabs switch panels in place. Pair them with real <code>&lt;a href&gt;</code> links inside the panels and a home link (as the site index on this site does) so every destination still has a URL and works without JavaScript.',
    'Long forms split into steps; use a form stepper or separate sections instead.',
  ],

  options: [
    { term: 'Markup', html: '<code>[role="tablist"][data-water]</code> with <code>[role="tab"]</code> children. Every tab needs a unique <code>id</code> and <code>aria-controls</code> pointing at a panel <code>id</code>; panels use the <code>hidden</code> attribute. The initial tab is the one with <code>aria-selected="true"</code>, otherwise the first. Roving tabindex: only the selected tab is in the Tab order.' },
    { term: 'Panels', html: 'Panels may live anywhere in the document; each should carry <code>role="tabpanel"</code>, an <code>id</code> and <code>aria-labelledby</code> pointing back at its tab. Showing or hiding a panel schedules a debounced recapture so the water bends the newly visible content.' },
    { term: 'State', html: 'Selection lives in <code>aria-selected</code> and <code>hidden</code>; the pool has no separate state attribute.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div role="tablist" data-water aria-label="Tide notes">
  <button type="button" role="tab" id="tab-lagoon"
          aria-controls="panel-lagoon" aria-selected="true">Lagoon</button>
  <button type="button" role="tab" id="tab-reef"
          aria-controls="panel-reef">Reef</button>
</div>
<div role="tabpanel" id="panel-lagoon" aria-labelledby="tab-lagoon">…</div>
<div role="tabpanel" id="panel-reef" aria-labelledby="tab-reef" hidden>…</div>`,
    },
    {
      label: 'Select a tab from script',
      code: `const wf = Waterflow.init({ root: '#page' });

wf.setState('#tide-tabs', 2);          // zero-based index
wf.setState('#tide-tabs', 'tab-deep'); // or a tab id
wf.getState('#tide-tabs');             // 2`,
    },
    {
      label: 'Listen for changes',
      code: `document.getElementById('tide-tabs').addEventListener('waterflow:state', (event) => {
  const { state, index, tabId, panelId } = event.detail;
  console.log(state, index, tabId, panelId); // 'selected', 0, 'tab-lagoon', 'panel-lagoon'
});`,
    },
  ],

  api: [
    ['setState(target, index | tab | id)', 'Zero-based index, the tab element, or a tab id (<code>\'tab-reef\'</code> or <code>\'#tab-reef\'</code>).'],
    ['getState(target)', 'The selected zero-based index.'],
    ['waterflow:state', 'Bubbles from the tablist with <code>{ state: \'selected\', index, tabId, panelId }</code>.'],
  ],

  a11y: [
    'ARIA tabs pattern: <code>role="tablist"</code>, <code>role="tab"</code>, <code>role="tabpanel"</code> with <code>aria-labelledby</code>.',
    'Roving tabindex — only the selected tab is tabbable. <kbd>←</kbd> / <kbd>→</kbd> / <kbd>↑</kbd> / <kbd>↓</kbd> move and select (wrapping); <kbd>Home</kbd> / <kbd>End</kbd> jump to the first or last tab.',
    'Non-selected panels are <code>hidden</code>; the selected tab is marked with <code>aria-selected="true"</code>.',
    'Each tab is at least 44 px tall with a visible focus ring.',
  ],
};
