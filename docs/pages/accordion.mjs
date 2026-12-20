export default {
  live: `<h3 class="kit-card__title" id="accordion-card-title">Accordion</h3>
<p class="kit-card__label" id="accordion-label">Tide questions · three sections</p>
<div class="wf-accordion" id="tide-accordion" aria-labelledby="accordion-label">
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-a" data-water="accordion" aria-expanded="true" aria-controls="acc-panel-1">What is a spring tide?</button>
    <div class="wf-accordion__panel" id="acc-panel-1">
      <p>A spring tide arrives twice a month, just after the new and full moons, when the sun and moon pull in line and the range between high and low water is largest.</p>
    </div>
  </div>
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-b" data-water="accordion" aria-expanded="false" aria-controls="acc-panel-2">Why two highs a day?</button>
    <div class="wf-accordion__panel" id="acc-panel-2" hidden>
      <p>The moon lifts the sea on the side facing it and, through inertia, on the far side too — so most coasts see two high waters in a lunar day of about 24 hours 50 minutes.</p>
    </div>
  </div>
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-c" data-water="accordion" aria-expanded="false" aria-controls="acc-panel-3">When is slack water?</button>
    <div class="wf-accordion__panel" id="acc-panel-3" hidden>
      <p>Slack water is the short pause between flood and ebb, when the current is weakest. It usually falls near mid-tide, but the gap varies with the shape of the channel.</p>
    </div>
  </div>
</div>
<output class="kit-card__readout" id="accordion-readout" data-water-ui>OPEN 1 OF 3 · 96% / 30%</output>
<p class="kit-card__hint" id="accordion-hint" data-water-ui>EACH HEADER IS ITS OWN POOL · ANY NUMBER CAN BE OPEN · ARROWS WALK THE HEADERS</p>`,

  what: `<p>A multi-open disclosure group where every header button is its own water pool. Each header carries <code>data-water="accordion"</code>, <code>aria-expanded="true" | "false"</code> and <code>aria-controls</code> pointing at a panel id. On mount the library reads the authored expanded state, syncs the panels through <code>aria-controls</code> — open panels lose the <code>hidden</code> attribute, closed ones gain it — and fills the header pool to 96% when open or drains it to 30% when closed. Clicking the button, or pressing Enter or Space on it, toggles that header on its own: any number of headers can be open at once, because each pool is an independent control. Arrow Down and Arrow Up cycle focus between the group's headers (Home and End jump to the first and last), discovering the group through the nearest <code>.wf-accordion</code> or <code>[data-water-accordion-group]</code> parent. A MutationObserver watches <code>aria-expanded</code> and <code>aria-controls</code>, so authored attribute changes re-apply the panels and the fill. The pool surface stays on the header only; the panel content below is authored prose outside the pool.</p>`,

  useFor: [
    'FAQ lists, settings groups and long-form answers where more than one section may be open at once.',
    'Disclosure groups that should share the library\'s fill level as a readable open / closed signal.',
  ],
  notFor: [
    'A single show/hide pair — use Disclosure (09).',
    'Tabbed views where only one panel can be visible — use Tabs (04).',
  ],

  options: [
    { term: 'Markup', html: 'A group wrapper (<code>.wf-accordion</code> or <code>[data-water-accordion-group]</code>) containing <code>&lt;button type="button" data-water="accordion" aria-expanded="false" aria-controls="panel-id"&gt;</code> followed by its <code>&lt;div id="panel-id"&gt;</code> panel. Give each header a unique id so events can report <code>triggerId</code>.' },
    { term: 'Open &amp; closed fills', html: 'A closed header holds 30% and an open header 96%; the state names <code>closed</code> and <code>open</code> are mirrored to <code>data-water-state</code> on the control and pool. Opening surges the current, closes it with a reverse surge, and stamps a crest on the shader in WebGL mode.' },
    { term: 'Keyboard &amp; panels', html: 'Click, Enter or Space toggles the focused header. Arrow Down / Arrow Up cycle through the group\'s accordion headers, Home and End jump to the first and last. Panels are hidden only with the native <code>hidden</code> attribute, so each open panel\'s links and text stay in the normal tab order.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'open\' | \'closed\', expanded, triggerId, panelId, percent, source }</code> bubbles from the header. <code>Waterflow.setState(header, true | false | \'open\' | \'closed\')</code>; <code>getState</code> returns a boolean. Invalid input throws <code>Waterflow.setState: accordion state must be true, false, "open" or "closed"</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-accordion" id="tide-accordion">
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-a" data-water="accordion"
            aria-expanded="true" aria-controls="acc-panel-1">What is a spring tide?</button>
    <div class="wf-accordion__panel" id="acc-panel-1">
      <p>A spring tide arrives twice a month, just after the new and full moons.</p>
    </div>
  </div>
  <div class="wf-accordion__item">
    <button type="button" id="tide-accordion-b" data-water="accordion"
            aria-expanded="false" aria-controls="acc-panel-2">Why two highs a day?</button>
    <div class="wf-accordion__panel" id="acc-panel-2" hidden>
      <p>The moon lifts the sea on the side facing it and, through inertia, on the far side too.</p>
    </div>
  </div>
</div>`,
    },
    {
      label: 'Set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const header = document.getElementById('tide-accordion-b');

header.addEventListener('waterflow:state', (event) => {
  const { state, expanded, triggerId, panelId, percent } = event.detail;
  console.log(state, expanded, triggerId, panelId, percent);
});

wf.setState(header, 'open');  // panel 2 loses hidden, fill rises to 0.96
wf.getState(header);          // true
wf.setState(header, false);   // panel 2 gets hidden again, fill drops to 0.30`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\', expanded, triggerId, panelId, percent, source }</code> bubbles from the header button through click, keyboard, setState or attribute mutations. <code>percent</code> is 0.96 when open and 0.30 when closed.'],
    ['<code>Waterflow.setState(header, state)</code>', 'A boolean or <code>\'open\'</code> / <code>\'closed\'</code>. Any other value throws <code>Waterflow.setState: accordion state must be true, false, "open" or "closed"</code>.'],
    ['<code>Waterflow.getState(header)</code>', 'The boolean expanded state of that header.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'accordion\'</code>, <code>state</code>, <code>expanded</code>, <code>panelId</code>, <code>panels</code> and <code>percent</code>; each header has its own pool entry.'],
  ],

  a11y: [
    'Every header is a real <code>&lt;button type="button"&gt;</code> with an accessible name from its text, an <code>aria-expanded</code> boolean and <code>aria-controls</code> naming its panel; panels are shown and hidden with the native <code>hidden</code> attribute.',
    'Each header is its own controls target, so multiple panels can be open at once without breaking the expanded / controls relationship; screen readers announce each header\'s own state.',
    'Arrow Down and Arrow Up cycle between the group\'s headers and Home and End jump to the ends, while Tab moves naturally into open panel content; focus rings use a 3 px <code>--wf-focus</code> outline with an ink halo.',
    'The header pool holds a 66% ink scrim on a 24 px radius, keeping the header text at or above 4.5:1 in every theme whether the pool sits at 30% or 96%.',
    'These pools are hoverable: the pointer drives the hover lens and the focus row follows the hovered or focused header. Destroy restores authored <code>aria-expanded</code>, panel <code>hidden</code> and <code>data-water-state</code> attributes exactly.',
  ],
};
