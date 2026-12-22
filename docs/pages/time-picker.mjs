export default {
  live: `<h3 class="kit-card__title" id="time-card-title">Time picker</h3>
<div class="kit-time-pair">
  <div class="kit-time-field">
    <label class="kit-card__label" id="time-label" for="tide-time">Slack water at · 24-hour</label>
    <input type="time" id="tide-time" data-water="time" value="18:30" step="300" aria-describedby="time-hint" />
    <output class="kit-card__readout" id="time-readout" data-water-ui for="tide-time">18:30 · 86%</output>
  </div>
  <div class="kit-time-field">
    <label class="kit-card__label" id="time-label-12" for="tide-time-12">Slack water at · 12-hour</label>
    <input type="time" id="tide-time-12" data-water="time" data-water-format="12h" value="06:30" step="300" aria-describedby="time-hint-12" />
    <output class="kit-card__readout" id="time-readout-12" data-water-ui for="tide-time-12">6:30 AM · 86%</output>
  </div>
</div>
<p class="kit-card__hint" id="time-hint" data-water-ui>DEFAULT 24-HOUR · DOWN OPENS · ↑↓ ADJUST · ←→ COLUMN · ENTER COMMITS</p>
<p class="kit-card__hint" id="time-hint-12" data-water-ui>12-HOUR FORMAT · HOUR / MINUTE / PERIOD COLUMNS · STORED VALUE STAYS 24-HOUR</p>`,

  what: `<p>A real <code>&lt;input type="time"&gt;</code> that keeps its value, focus and native semantics, enhanced with a portalled water time picker built like the Select, Menu and Date picker panels. Pressing the field (or <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> while focused) opens a body-level dialog with an hour column and a minute column — plus a second column whenever <code>step</code> is under a minute or the initial value carries seconds, and a Period (AM/PM) column when the field opts into the 12-hour display with <code>data-water-format="12h"</code>. Each column is a scrollable <code>role="listbox"</code> of real option buttons; the input keeps focus and points at the active option with <code>aria-activedescendant</code>. Arrow keys adjust the active column, <kbd>Left</kbd>/<kbd>Right</kbd> switch columns, and <kbd>Enter</kbd>, the Done button or clicking the last column commits: the native value is written, native <code>input</code> and <code>change</code> events fire, and the pool fills from 24% to 86%. The default is the 24-hour clock; in 12-hour mode the panel shows and selects <code>01</code>–<code>12</code> plus AM/PM while the field's value, <code>waterflow:input</code> and <code>waterflow:state</code> stay on the 24-hour <code>HH:MM</code> the form stores.</p>`,

  useFor: [
    'Opening times, booking slots and log timestamps where an <code>HH:MM</code> value is what the form stores — with the option of a 12-hour AM/PM picker for readers who expect it.',
    'Touch forms where typing a time is fiddly and big hour/minute columns are easier to thumb through.',
  ],
  notFor: [
    'Durations or elapsed time — use Slider (02), Dual-thumb range (29) or Number stepper (22).',
    'Dates without a time — use Date picker (25); for a date and a time together, pair the two.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="time" data-water="time" value="18:30" step="300"&gt;</code>. <code>step</code> (seconds; default 60) sets the minute and second option spacing: <code>step="300"</code> lists every five minutes, and a step under 60 or an initial value with seconds turns on the seconds column. Add <code>data-water-format="12h"</code> for the 12-hour clock (also accepts <code>12</code>, <code>12hr</code>, <code>12-hour</code>, <code>h12</code>, <code>ampm</code>, <code>am/pm</code>, <code>am-pm</code> or <code>12-hour-format</code>); omit it for the default 24-hour clock. The browser\'s own clock indicator is hidden; the native input keeps focus and value ownership. On mount it gets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and <code>aria-controls</code> pointing at the portal.' },
    { term: 'Time panel', html: 'The portal is a body-level <code>.wf-pool--selectmenu.wf-timepicker</code> with <code>role="dialog"</code> named <em>&lt;label&gt; time picker</em> (with the suffix <em>(12-hour)</em> in 12-hour mode) and <code>data-water-format="24h" | "12h"</code>. Inside: a polite live display of the pending time (<code>HH:MM</code> or <code>h:MM AM/PM</code>), a row of columns (Hour, Minute, Second when enabled, and Period in 12-hour mode) where each column has a label and a <code>role="listbox"</code> of <code>role="option"</code> buttons (<code>aria-selected="true"</code> on each current part, <code>data-active</code> on the active column\'s row), and a full-width Done button. Hour options are <code>00</code>–<code>23</code> in 24-hour mode and <code>01</code>–<code>12</code> with <code>AM</code>/<code>PM</code> options in 12-hour mode. The active row is centred by scrolling only its own column.' },
    { term: 'Keyboard &amp; pointer', html: 'Closed: <kbd>ArrowDown</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> opens on the current value (or 00:00). Open: <kbd>ArrowUp</kbd>/<kbd>ArrowDown</kbd> step the active column (wrapping), <kbd>ArrowLeft</kbd>/<kbd>ArrowRight</kbd> switch column, <kbd>Home</kbd>/<kbd>End</kbd> jump to the first/last option, <kbd>PageUp</kbd>/<kbd>PageDown</kbd> step by five, <kbd>Enter</kbd> commits, <kbd>Escape</kbd> closes without changing, <kbd>Tab</kbd> closes. Hovering an option previews it (mouse only); clicking an option sets that part and advances to the next column (Hour → Minute → Period or Done in 12-hour mode), clicking the last column commits, Done commits, and an outside pointer press closes the portal. Focus stays on the native input throughout.' },
    { term: 'Fill, events &amp; API', html: '<code>--wf-fill</code> is 24% when empty and 86% when a valid time is set (<code>WF_TIME_FILL.empty + span</code>); <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>. A commit fires native <code>input</code> and <code>change</code> plus <code>waterflow:input { value, length, percent, hour, minute, second }</code> and <code>waterflow:state { state: \'selected\', value, percent, hour, minute, second }</code>. The payload is always 24-hour, including in 12-hour display mode (<code>7:30 PM</code> stores and reports <code>19:30</code>, <code>hour: 19</code>). <code>setState(field, &quot;HH:MM&quot; | &quot;HH:MM:SS&quot; | &quot;&quot;)</code> writes directly and throws on anything else; <code>getState(field)</code> returns the 24-hour time string (with seconds only when the field is in seconds mode).' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-time">Slack water at</label>
<input type="time" id="tide-time" data-water="time" value="18:30" step="300" />

<!-- 12-hour display: hour 01–12 + AM/PM column; the value stays 24-hour -->
<label for="tide-time-12">Slack water at</label>
<input type="time" id="tide-time-12" data-water="time" data-water-format="12h"
       value="06:30" step="300" />`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-time');

field.addEventListener('waterflow:state', (event) => {
  const { state, value, hour, minute } = event.detail;
  console.log(state, value, hour, minute); // 'selected', '06:45', 6, 45
});

wf.setState(field, '06:45'); // writes the value and refreshes fill/state
wf.getState(field);          // '06:45'
wf.setState(field, '');      // clears → fill 0.24

// 12-hour display, same 24-hour API:
const ampm = document.getElementById('tide-time-12');
ampm.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.value, event.detail.hour); // '19:30', 19
});`,
    },
  ],

  api: [
    ['setState(field, time | "")', 'Writes an <code>HH:MM</code> or <code>HH:MM:SS</code> string (or clears), formatting it the way the field displays it (seconds only in seconds mode); throws <code>Waterflow.setState: time state must be an HH:MM or HH:MM:SS string or ""</code> otherwise.'],
    ['getState(field)', 'The current 24-hour time string, or <code>""</code> when empty.'],
    ['waterflow:input', 'Bubbles on a picker commit, native edits and API writes with <code>{ value, length, percent, hour, minute, second }</code> — 24-hour in both formats.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'selected\' | \'cleared\', value, percent, hour, minute, second }</code> — 24-hour in both formats.'],
  ],

  a11y: [
    'Real <code>&lt;input type="time"&gt;</code> keeps focus, value ownership and native semantics; the portal is <code>role="dialog"</code> with an accessible name and <code>aria-modal</code> is deliberately not set because the input stays focusable behind it.',
    'Each column is a labelled <code>role="listbox"</code> of real option buttons; the focused input points at the active option with <code>aria-activedescendant</code> and each current part is marked <code>aria-selected="true"</code>. In 12-hour mode the dialog name appends <em>(12-hour)</em> and the Period column is a third listbox with <code>AM</code> and <code>PM</code> options.',
    'Full keyboard support in both formats: open, adjust the active column, move between columns (including into and out of the Period column), jump to the ends, step by five, commit, cancel and close — focus never leaves the native input.',
    'The pending time display is a polite live region in the opted format (<code>18:30</code> or <code>6:30 AM</code>), so every arrow press is announced; the portal sits above the canvas at pool z + 2 and is removed on destroy.',
    'Option rows are 42 px tall inside a fixed 232 px column area with thin scrollbars, pointer mousing is prevented on the panel so focus stays put, and the focus-visible ring is 3 px <code>--wf-focus</code> with an ink halo.',
    'Without JavaScript the native time input and its built-in picker still work (the browser decides 24- or 12-hour display); destroy removes the portal and restores the input attributes.',
  ],
};
