export default {
  live: `<h3 class="kit-card__title" id="date-card-title">Date picker</h3>
<label class="kit-card__label" id="date-label" for="tide-date">Survey date</label>
<input type="date" id="tide-date" data-water="date" min="2026-01-01" max="2027-12-31" value="2026-12-18" aria-describedby="date-hint" />
<output class="kit-card__readout" id="date-readout" data-water-ui for="tide-date">2026-12-18 · 86%</output>
<p class="kit-card__hint" id="date-hint" data-water-ui>DOWN OPENS THE CALENDAR · ARROWS MOVE · ENTER PICKS</p>`,

  what: `<p>A real <code>&lt;input type="date"&gt;</code> that keeps its value, focus and native semantics, enhanced with a portalled water calendar built like the Select, Menu and Combobox panels. Pressing the field (or <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> while focused) opens a Monday-first six-week grid in a body-level panel; the native input keeps focus and owns the value while the grid exposes <code>aria-activedescendant</code>. Arrow keys move a day, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> change month (with <kbd>Shift</kbd> a year), <kbd>Home</kbd>/<kbd>End</kbd> jump to the week\'s ends, and <kbd>Enter</kbd>/<kbd>Space</kbd> or a tap commits the highlighted day: the native value is written, native <code>input</code> and <code>change</code> events fire, and the pool fills from 24% to 86%. <code>min</code> and <code>max</code> clamp both navigation and the months the arrows can reach.</p>`,

  useFor: [
    'Booking, booking-like and log dates where an ISO value is what the form stores.',
    'Touch forms where the native date picker is awkward and a calendar grid is easier to navigate.',
  ],
  notFor: [
    'Dates with times — pair a Date picker (25) with a Time picker (26), or use a Field.',
    'Ranges of dates — use two Date pickers, or Dual-thumb range (29) for numeric spans.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="date" data-water="date" min="2026-01-01" max="2027-12-31" value="2026-12-18"&gt;</code>. The browser\'s own calendar indicator is hidden; the native input keeps focus and value ownership. On mount the input gets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> pointing at the portal.' },
    { term: 'Calendar grid', html: 'The portal is a body-level <code>.wf-pool--selectmenu.wf-datepicker</code> with <code>role="dialog"</code> named <em>&lt;label&gt; calendar</em>. Inside: a header with previous/next month buttons and a polite live month title, a Monday–Sunday weekday strip, and a <code>role="grid"</code> of six <code>role="row"</code> rows with 42 <code>role="gridcell"</code> day buttons. Today carries <code>aria-current="date"</code>, the committed day <code>aria-selected="true"</code>, days outside the month <code>data-outside</code>, and days beyond <code>min</code>/<code>max</code> are disabled with <code>aria-disabled="true"</code>.' },
    { term: 'Keyboard &amp; pointer', html: 'Closed: <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> opens on the value (or today, clamped to bounds). Open: arrows move ±1 day / ±7 days, <kbd>Home</kbd>/<kbd>End</kbd> to Monday/Sunday, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> ±1 month, with <kbd>Shift</kbd> ±1 year, <kbd>Enter</kbd>/<kbd>Space</kbd> commits, <kbd>Escape</kbd> closes without changing, <kbd>Tab</kbd> closes. Hovering moves the highlighted day (mouse only), clicking a day commits, clicking the nav buttons shifts the month, and an outside pointer press closes the portal. Focus stays on the native input throughout.' },
    { term: 'Fill, events &amp; API', html: '<code>--wf-fill</code> is 24% when empty and 86% when a valid date is set (<code>WF_DATE_FILL.empty + span</code>); <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>. A commit fires native <code>input</code> and <code>change</code> plus <code>waterflow:input { value, length, percent }</code> and <code>waterflow:state { state: \'selected\', value, percent }</code>. <code>setState(field, &quot;2027-03-01&quot;)</code> or <code>&quot;&quot;</code> writes directly and throws on anything that is not an ISO date or empty string; <code>getState(field)</code> returns the ISO string.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-date">Survey date</label>
<input type="date" id="tide-date" data-water="date"
       min="2026-01-01" max="2027-12-31" value="2026-12-18" />`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-date');

field.addEventListener('waterflow:state', (event) => {
  const { state, value, percent } = event.detail;
  console.log(state, value, percent); // 'selected', '2027-03-01', 0.86
});

wf.setState(field, '2027-03-01');
wf.getState(field); // '2027-03-01'
wf.setState(field, '');  // clears → fill 0.24`,
    },
  ],

  api: [
    ['setState(field, isoDate | "")', 'Writes the ISO date (or clears) and refreshes fill/state; throws <code>Waterflow.setState: date state must be an ISO date (YYYY-MM-DD) or ""</code> otherwise.'],
    ['getState(field)', 'The current ISO date string, or <code>""</code> when empty.'],
    ['waterflow:input', 'Bubbles on a calendar commit and native edits with <code>{ value, length, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'selected\' | \'cleared\', value, percent }</code>.'],
  ],

  a11y: [
    'Real <code>&lt;input type="date"&gt;</code> keeps focus, value ownership and native semantics; the calendar portal is <code>role="dialog"</code> with an accessible name and <code>aria-modal</code> is deliberately not set because the input stays focusable behind it.',
    'The grid is a real <code>role="grid"</code> with rows and gridcells; the focused input points at the highlighted day with <code>aria-activedescendant</code>, today is <code>aria-current="date"</code>, the chosen day is <code>aria-selected="true"</code> and out-of-range days are disabled and exposed as unavailable.',
    'Full keyboard support: open, move by day/week, jump by month/year, commit, cancel and close; Escape restores no state and focus never leaves the native input.',
    'The month title is a polite live region so month changes are announced; the portal sits above the canvas at pool z + 2 and is removed on destroy.',
    'Day targets are 40 px tall in a 7-column grid, pointer mousing is prevented on the panel so focus stays put, and the focus-visible ring is 3 px <code>--wf-focus</code> with an ink halo.',
    'Without JavaScript the native date input and its built-in picker still work; destroy removes the portal and restores the input attributes.',
  ],
};
