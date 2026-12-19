export default {
  live: `<h3 class="kit-card__title" id="calendar-card-title">Calendar</h3>
<p class="kit-card__label" id="calendar-label">Low-water window</p>
<div class="wf-calendar" id="tide-calendar" data-water="calendar" role="group" aria-labelledby="calendar-label" data-water-selected="2026-12-18" data-water-today="2026-12-19" data-water-min="2026-12-01" data-water-max="2027-02-28" aria-describedby="calendar-hint">
  <p class="wf-calendar__fallback">Calendar — enable JavaScript to pick a date.</p>
</div>
<output class="kit-card__readout" id="calendar-readout" data-water-ui>2026-12-18 · 78%</output>
<p class="kit-card__hint" id="calendar-hint" data-water-ui>ARROWS BY DAY · PAGE UP / DOWN BY MONTH · ENTER SELECTS</p>`,

  what: `<p>A month-grid calendar built from real buttons inside a pool. The authored fallback is replaced on mount by a generated panel: a month title in a polite live region between previous and next month buttons, a Monday-first weekday header, and six rows of seven <code>role="gridcell"</code> day buttons with <code>role="grid"</code> over them. Arrow keys move the active day (roving <code>tabindex</code>) and carry real focus with them; <kbd>PageUp</kbd>/<kbd>PageDown</kbd> jump months, <kbd>Shift</kbd> plus those keys jump years, <kbd>Home</kbd>/<kbd>End</kbd> jump to the week\'s ends, and <kbd>Enter</kbd>/<kbd>Space</kbd> selects the focused day. Bounds from <code>data-water-min</code>/<code>max</code> disable out-of-range days and clamp navigation.</p>`,

  useFor: [
    'Choosing a single date in a form — bookings, windows, deadlines.',
    'Date pickers that should live inline in the page rather than in a popup.',
  ],
  notFor: [
    'A date attached to a typed field with a popup — use Date picker (25).',
    'Choosing a time of day — use Time picker (26).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="calendar" role="group" aria-labelledby="label-id" data-water-selected="2026-12-18" data-water-today="2026-12-19" data-water-min="2026-12-01" data-water-max="2027-02-28"&gt;</code>. The element\'s authored children (a static fallback, for example) are removed on mount and restored on destroy. Dates are ISO <code>YYYY-MM-DD</code>; <code>data-water-today</code> defaults to the current local date, and a missing or out-of-bounds <code>data-water-selected</code> starts empty.' },
    { term: 'Generated panel', html: 'A <code>.wf-calendar__panel</code> holds the head (previous/next <code>&lt;button type="button"&gt;</code> with <code>aria-label</code>s, plus a <code>.wf-calendar__title</code> with <code>aria-live="polite"</code>), a <code>.wf-calendar__weekdays</code> row (Mo–Su, <code>aria-hidden</code>) and a <code>role="grid"</code> labelled by the title. Each day is a real button with <code>role="gridcell"</code>, <code>data-iso</code>, an <code>aria-label</code> with the full date, <code>aria-selected="true"</code> on the chosen day, <code>aria-current="date"</code> on today and a <code>data-outside</code> marker for days from an adjacent month. Out-of-range days are disabled with <code>aria-disabled</code>; roving <code>tabindex</code> puts 0 on the active day only.' },
    { term: 'Keyboard &amp; view', html: 'Left/Right move one day, Up/Down one week, <kbd>Home</kbd>/<kbd>End</kbd> jump to Monday/Sunday, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> change month and with <kbd>Shift</kbd> change year (day clamped to the target month\'s length and the bounds). Moving onto a day from another month flips the view. <kbd>Enter</kbd> or <kbd>Space</kbd> selects the focused day. The prev/next buttons change month within the bounds; day clicks commit directly.' },
    { term: 'Fill, events &amp; API', html: '<code>--wf-fill</code> is 30% empty and 78% selected. <code>data-water-state</code> is <code>empty</code>, <code>selected</code> or <code>invalid</code>. <code>waterflow:input { value, percent }</code> and <code>waterflow:state { state: \'selected\' | \'cleared\', value, month, year, percent, source }</code> bubble on selection and clearing. <code>Waterflow.setState(host, \'2027-01-05\')</code> validates ISO and bounds, selects and navigates there; <code>&quot;&quot;</code> clears; a bad or out-of-range date throws. <code>Waterflow.getState(host)</code> returns the ISO string or <code>&quot;&quot;</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="calendar-label">Low-water window</p>
<div data-water="calendar" role="group" aria-labelledby="calendar-label"
     data-water-selected="2026-12-18" data-water-today="2026-12-19"
     data-water-min="2026-12-01" data-water-max="2027-02-28">
  <p class="wf-calendar__fallback">Calendar — enable JavaScript to pick a date.</p>
</div>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const calendar = document.getElementById('tide-calendar');

calendar.addEventListener('waterflow:state', (event) => {
  const { state, value, month, year, percent } = event.detail;
  console.log(state, value, month, year); // 'selected', '2026-12-18', 12, 2026
});

wf.setState(calendar, '2027-01-05'); // jumps to January 2027 and selects the 5th
wf.getState(calendar);               // '2027-01-05'
wf.setState(calendar, '');           // clears the selection`,
    },
  ],

  api: [
    ['setState(host, isoString | \'\')', 'Parses an ISO date, rejects values outside <code>data-water-min</code>–<code>data-water-max</code>, selects it, moves the view to its month and emits both custom events. Invalid input throws <code>Waterflow.setState: calendar state must be an ISO date string or &quot;&quot;</code>; out-of-range throws <code>Waterflow.setState: calendar date is outside data-water-min/data-water-max</code>.'],
    ['getState(host)', 'The selected ISO date string, or <code>&quot;&quot;</code> when nothing is selected.'],
    ['waterflow:input', 'Bubbles on selection and clearing with <code>{ value, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'selected\' | \'cleared\', value, month, year, percent, source }</code>.'],
  ],

  a11y: [
    'The grid is a real <code>role="grid"</code> of <code>role="gridcell"</code> buttons inside rows, named by the live month title; each day button carries an <code>aria-label</code> with the full date and <code>aria-selected</code> on the chosen one, and today is marked <code>aria-current="date"</code>.',
    'Roving <code>tabindex</code> keeps a single tab stop in the grid: <kbd>Tab</kbd> lands on the active day, arrow keys move by day or week, <kbd>Home</kbd>/<kbd>End</kbd> move to the week\'s ends, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> change month (with <kbd>Shift</kbd>, year), and <kbd>Enter</kbd>/<kbd>Space</kbd> select. Focus follows the active day and shows a 3 px <code>--wf-focus</code> ring with an ink halo.',
    'Out-of-range days are disabled and marked <code>aria-disabled</code>; the prev/next month buttons disable at the bounds, so assistive tech reports unavailable controls instead of silently ignoring them.',
    'The month and year changes are announced through a polite live region on the title; the selected day is also stated by the visible readout.',
    'Touch targets are 40 px day buttons in a 7-column grid that fits a 390 px phone without horizontal scrolling; secondary text meets contrast with the 66% scrim behind the calendar.',
    'Without JavaScript the authored fallback stays visible and readable; destroy removes the generated panel and re-inserts the original children unchanged.',
  ],
};
