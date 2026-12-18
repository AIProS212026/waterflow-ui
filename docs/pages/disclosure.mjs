export default {
  live: `<h3 class="kit-card__title" id="disclosure-card-title">Disclosure</h3>
<span class="kit-card__label" id="disclosure-label">Harbour forecast</span>
<div class="kit-disclosure-row">
  <button type="button" id="detail-toggle" data-water aria-expanded="false" aria-controls="detail-panel">
    <span>Tide forecast</span>
    <span class="kit-disclosure__chevron" aria-hidden="true">▾</span>
  </button>
</div>
<div id="detail-panel" class="kit-panel kit-panel--detail" hidden>
  <strong>High tide · 18:42</strong>
  <span>Calm water at the reef passage until the turn, then a steady push toward the harbour.</span>
</div>
<output class="kit-card__readout" id="disclosure-readout" data-water-ui>CLOSED · PANEL HIDDEN</output>
<p class="kit-card__hint" data-water-ui>SPACE / ENTER TOGGLES THE PANEL</p>`,

  what: `<p>A real button with <code>aria-expanded</code> and <code>aria-controls</code>. Opening it pours water up the column and ripples at the rim; it also toggles the <code>hidden</code> attribute on every panel it controls.</p>`,

  useFor: [
    'Progressive disclosure — a short panel of detail hidden behind a labelled toggle until asked for.',
    'FAQ rows, extra settings, explanations that would crowd the surface if always open.',
  ],
  notFor: [
    'Navigation or page sections; use links or a Tabs pattern instead.',
    'Anything that must stay open on reload — the state is in the DOM, not stored.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water aria-expanded="false" aria-controls="detail-panel"&gt;</code>. Panels are resolved from <code>aria-controls</code> at mount and re-resolved whenever <code>aria-controls</code> changes, so panels added later are followed too; <code>aria-controls</code> may list several space-separated ids.' },
    { term: 'Hooks', html: '<code>data-water-state</code> is <code>closed</code> or <code>open</code>; <code>--wf-fill</code> goes from 0.3 to 0.96.' },
    { term: 'State', html: 'Changing <code>aria-expanded</code> yourself is observed too — the panels follow it.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water aria-expanded="false"
        aria-controls="detail-panel">Tide forecast</button>
<div id="detail-panel" hidden>High tide · 18:42</div>`,
    },
    {
      label: 'Open from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const toggle = document.getElementById('detail-toggle');

wf.setState(toggle, true);   // open — shows the panel
wf.setState(toggle, false);  // closed — hides it
wf.getState(toggle);         // true | false`,
    },
    {
      label: 'Listen for changes',
      code: `toggle.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.expanded); // 'open' | 'closed', true | false
});`,
    },
  ],

  api: [
    ['setState(target, true | false)', 'Opens or closes the button and toggles <code>hidden</code> on every panel in <code>aria-controls</code>.'],
    ['getState(target)', 'Returns the expanded boolean.'],
    ['waterflow:state', 'Bubbles from the button with <code>{ state: \'open\' | \'closed\', expanded }</code>.'],
  ],

  a11y: [
    'A real <code>&lt;button&gt;</code> with <code>aria-expanded</code> and <code>aria-controls</code>; <kbd>Enter</kbd> and <kbd>Space</kbd> toggle it like any button.',
    'Panels use the native <code>hidden</code> attribute so closed content leaves the accessibility tree.',
    'At least 44 px tall with a visible focus ring; the chevron is decorative (<code>aria-hidden</code>).',
  ],
};
