export default {
  live: `<h3 class="kit-card__title" id="timeline-card-title">Timeline</h3>
<p class="kit-card__label" id="timeline-label">Spring tide · 18–20 December</p>
<ol class="wf-timeline" id="tide-timeline" data-water="timeline" aria-labelledby="timeline-label">
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-18">Fri 18 Dec</time></p>
    <p class="wf-timeline__title">First flood begins</p>
    <p class="wf-timeline__body">Water starts to push up the estuary channel before dawn. <a href="#live-sample">Read the tide table</a></p>
  </li>
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-19">Sat 19 Dec</time></p>
    <p class="wf-timeline__title">High water at the bar</p>
    <p class="wf-timeline__body">The bar clears for an hour either side of 06:40 and again at 19:05.</p>
  </li>
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-20">Sun 20 Dec</time></p>
    <p class="wf-timeline__title">Ebb settles the channel</p>
    <p class="wf-timeline__body">By dusk the channel is back to its neap range and the marks stand clear.</p>
  </li>
</ol>
<output class="kit-card__readout" id="timeline-readout" data-water-ui>0 OF 3 EVENTS REVEALED · 26% FILL</output>
<p class="kit-card__hint" id="timeline-hint" data-water-ui>EVENTS FILL AS THEY SCROLL IN · ARROWS WALK THE LINKS · SETSTATE REVEALS</p>`,

  what: `<p>Ordered events along a vertical water channel with date markers and a per-event fill. The host is a real <code>&lt;ol&gt;</code> (or <code>&lt;ul&gt;</code>) carrying <code>data-water="timeline"</code> and the <code>wf-timeline</code> class; each event is an <code>li.wf-timeline__event</code> with a <code>&lt;time&gt;</code> date marker, a title, a body and optionally a real link. On mount the library appends a decorative lens (<code>aria-hidden</code>), reads any authored <code>data-water-revealed="true"</code> flags and paints each row with a <code>--wf-event-fill</code> of 0 or 1. An IntersectionObserver (root margin <code>0 0 -8% 0</code>, thresholds 0, 0.2 and 0.6) reveals each event as it scrolls into view: the marker and date tint fill, the pool's fill climbs from 26% toward 88% in proportion to the revealed count, and a single <code>waterflow:state</code> event reports the batch. Without IntersectionObserver every event reveals quietly on mount. Pointer movement and focus move the lens over an event row, and Arrow Down / Arrow Up / Home / End walk the events' links.</p>`,

  useFor: [
    'Release notes, project histories, trip logs or tide diaries where order and dates matter.',
    'A long event list that should fill in as the reader scrolls rather than animate all at once.',
  ],
  notFor: [
    'A sequence of wizard steps — use Stepper (36).',
    'A single date with an interactive calendar — use Calendar (33) or Date picker (25).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;ol class="wf-timeline" data-water="timeline"&gt;</code> with <code>&lt;li class="wf-timeline__event"&gt;</code> rows; each row holds a <code>&lt;time datetime="YYYY-MM-DD"&gt;</code> inside <code>.wf-timeline__date</code>, a <code>.wf-timeline__title</code>, a <code>.wf-timeline__body</code> and an optional <code>&lt;a href&gt;</code>. The channel line and markers are pure CSS on the list and rows.' },
    { term: 'Reveal &amp; fill', html: 'Rows reveal on intersection (or immediately when authored <code>data-water-revealed="true"</code>): <code>data-water-revealed="true"</code> is set, <code>--wf-event-fill</code> becomes 1, and the pool fill is <code>WF_TIMELINE_FILL.base (0.26) + 0.62 × revealed / total</code> — 26% with none revealed, up to 88% when all are. The control and pool mirror <code>data-water-state="revealed"</code> once any row is revealed.' },
    { term: 'Lens &amp; hover water', html: 'Timeline is hoverable. Pointer over an event row or focus inside it moves the decorative lens and the pool focus row; the shader draws a vertical channel with node highlights (kind 53). A selection surge accompanies API reveals.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'revealed\', index, revealedCount, total, percent, source }</code> bubbles from the control; observer batches send <code>index: -1</code> and <code>source: \'observer\'</code>, API calls send the last revealed index and <code>source: \'api\'</code>. <code>setState(timeline, count | \'all\' | \'none\')</code>; <code>getState</code> returns the revealed count.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<ol class="wf-timeline" data-water="timeline" aria-label="Spring tide, 18–20 December">
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-18">Fri 18 Dec</time></p>
    <p class="wf-timeline__title">First flood begins</p>
    <p class="wf-timeline__body">Water starts to push up the estuary channel before dawn. <a href="/tides/dec">Read the tide table</a></p>
  </li>
  <li class="wf-timeline__event">
    <p class="wf-timeline__date"><time datetime="2026-12-19">Sat 19 Dec</time></p>
    <p class="wf-timeline__title">High water at the bar</p>
    <p class="wf-timeline__body">The bar clears for an hour either side of 06:40 and again at 19:05.</p>
  </li>
</ol>`,
    },
    {
      label: 'Reveal &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const timeline = document.querySelector('[data-water="timeline"]');

timeline.addEventListener('waterflow:state', (event) => {
  const { state, revealedCount, total, percent, source } = event.detail;
  console.log(state, revealedCount, total, percent, source);
});

wf.setState(timeline, 'all');  // reveal every event at once
wf.getState(timeline);         // 2 (the number of events)
wf.setState(timeline, 1);      // reveal only the first event
wf.setState(timeline, 'none'); // hide every reveal again`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'revealed\', index, revealedCount, total, percent, source }</code> bubbles from the control when the observer reveals a batch or setState changes the revealed count.'],
    ['<code>Waterflow.setState(timeline, state)</code>', 'A revealed count from 0 to the number of events, or <code>\'all\'</code> / <code>\'none\'</code>. Any other value throws <code>Waterflow.setState: timeline state must be a revealed count, "all" or "none"</code>.'],
    ['<code>Waterflow.getState(timeline)</code>', 'The number of revealed events.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'timeline\'</code>, <code>state</code> (<code>ready</code> | <code>revealed</code>), <code>revealed</code>, <code>total</code>, <code>activeRow</code>, <code>percent</code>, <code>focus</code> and <code>focusY</code>.'],
  ],

  a11y: [
    'The host is an ordered list of real <code>&lt;li&gt;</code> events and each date is a <code>&lt;time datetime&gt;</code>, so the sequence and machine-readable dates survive without JavaScript.',
    'Reveal is purely visual: every event is always in the DOM and readable by assistive tech; only <code>data-water-revealed</code>, <code>--wf-event-fill</code> and the pool fill change, and nothing is removed from the accessibility tree before scrolling in.',
    'Links inside events are ordinary anchors; Arrow Down and Arrow Up walk the events\' links and Home and End jump to the first and last, with a 3 px <code>--wf-focus</code> outline and ink halo on focus.',
    'The lens and channel decoration are <code>aria-hidden</code>; the pool holds a 64% ink scrim on a 24 px radius, keeping titles, bodies and date pills at or above 4.5:1 across all themes.',
    'Under <code>prefers-reduced-motion: reduce</code> marker, date and lens transitions are removed while reveals still apply instantly. Destroy restores every row\'s authored attributes and inline style and removes the lens.',
  ],
};
