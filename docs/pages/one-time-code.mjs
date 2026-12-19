export default {
  live: `<h3 class="kit-card__title" id="code-card-title">One-time code</h3>
<p class="kit-card__label" id="code-label">Six-digit tide pass</p>
<div class="kit-code" id="tide-code" data-water="code" data-water-pattern="numeric" role="group" aria-labelledby="code-label" aria-describedby="code-hint">
  <input type="text" aria-label="Digit 1" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 2" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 3" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 4" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 5" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 6" maxlength="1" inputmode="numeric" autocomplete="off" />
</div>
<output class="kit-card__readout" id="code-readout" data-water-ui>0 OF 6 · 22%</output>
<p class="kit-card__hint" id="code-hint" data-water-ui>TYPE OR PASTE THE CODE · BACKSPACE STEPS BACK</p>`,

  what: `<p>A row of real single-character <code>&lt;input&gt;</code> elements sitting in one segmented water channel. Typing a character fills the cell and advances to the next; <kbd>Backspace</kbd> on an empty cell steps back and clears the previous one; <kbd>ArrowLeft</kbd>/<kbd>ArrowRight</kbd>, <kbd>Home</kbd>/<kbd>End</kbd> move between cells. Pasting a full code (or any multi-character string) distributes its characters across the cells from the focused one. The first cell advertises <code>autocomplete="one-time-code"</code> so mobile keyboards can offer an SMS or authenticator code, and a numeric group uses <code>inputmode="numeric"</code>. When every cell is filled the pool fills completely and a <code>waterflow:complete</code> event fires once.</p>`,

  useFor: [
    'SMS, email or authenticator verification codes — six digits or an alphanumeric token.',
    'Short invite or pairing codes where seeing one character per cell makes typos easy to spot.',
  ],
  notFor: [
    'Passwords or any persistent secret — a password field must never expose characters; that is a separate Batch 3 control.',
    'Long free text or variable-length codes — use Field (07).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="code" role="group" aria-labelledby="label-id"&gt;</code> containing one <code>&lt;input&gt;</code> per character. Add <code>data-water-pattern="numeric"</code> (or set <code>inputmode="numeric"</code> on any cell) to accept digits only; otherwise letters and digits are kept. The library sets <code>inputmode</code>, <code>maxlength="1"</code>, <code>autocomplete="one-time-code"</code> on the first cell and <code>"off"</code> on the rest, and gives any unlabelled cell an <code>aria-label</code> like <em>Code character 2 of 6</em>.' },
    { term: 'Typing &amp; paste', html: 'A single allowed character overwrites the cell and moves focus forward (not past the last cell). Other characters are rejected. An <code>input</code> event carrying several characters — from paste, an OTP autofill or an IME — is sanitised and distributed from the focused cell onward, then focus lands on the next empty cell or stays on the last. <kbd>Backspace</kbd> clears the current cell or steps back to clear the previous; <kbd>Delete</kbd> clears the next cell when the current one is empty; <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends.' },
    { term: 'Fill &amp; state', html: '<code>--wf-fill = 0.22 + 0.70 × filled / total</code>, so an empty row is 22%, each character adds a step and a complete code is 92%. <code>data-water-state</code> is <code>empty</code>, <code>filled</code>, <code>complete</code> or <code>invalid</code> (on the group and the pool); <code>data-water-complete="true"</code> is written while complete. The shader lens follows the focused cell across the channel.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input</code> carries <code>{ value, length, filled, total, percent }</code>; <code>waterflow:state</code> carries <code>{ state, value, length, filled, total, percent }</code>; <code>waterflow:complete</code> carries <code>{ value, length }</code> once when the last cell becomes filled. <code>Waterflow.setState(group, &quot;482913&quot;)</code> writes the characters and dispatches input and state; a non-string throws. <code>Waterflow.getState(group)</code> returns the concatenated string. Unused characters are ignored; the string is sanitised like typed input.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="code-label">Six-digit tide pass</p>
<div data-water="code" data-water-pattern="numeric" role="group"
     aria-labelledby="code-label">
  <input type="text" aria-label="Digit 1" maxlength="1" inputmode="numeric" autocomplete="off" />
  <input type="text" aria-label="Digit 2" maxlength="1" inputmode="numeric" autocomplete="off" />
  <!-- … one input per character … -->
</div>`,
    },
    {
      label: 'Listen for a complete code',
      code: `const wf = Waterflow.init({ root: '#page' });
const group = document.querySelector('[data-water="code"]');

group.addEventListener('waterflow:complete', (event) => {
  const { value, length } = event.detail;
  console.log(value, length); // '482913', 6
});

group.addEventListener('waterflow:input', (event) => {
  console.log(event.detail.filled, event.detail.total);
});

wf.setState(group, '482913'); // fills every cell
wf.getState(group);           // '482913'`,
    },
  ],

  api: [
    ['setState(group, text)', 'Sanitises the string, writes one character per cell, updates fill/state and dispatches custom events; a non-string throws.'],
    ['getState(group)', 'The concatenated cell values as one string.'],
    ['waterflow:input', 'Bubbles on every edit with <code>{ value, length, filled, total, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state, value, length, filled, total, percent }</code>.'],
    ['waterflow:complete', 'Fires once when all cells become filled, with <code>{ value, length }</code>; it does not repeat for the same filled state.'],
  ],

  a11y: [
    'Real <code>&lt;input&gt;</code> elements inside a <code>role="group"</code> named by <code>aria-labelledby</code>; each cell carries its own label (<em>Digit 1</em> or the generated <em>Code character 1 of 6</em>).',
    'The first cell carries <code>autocomplete="one-time-code"</code>; numeric groups set <code>inputmode="numeric"</code> on every cell so a numeric keypad appears on phones.',
    'Keyboard: type to fill and advance, <kbd>Backspace</kbd> to step back, <kbd>Delete</kbd> to clear ahead, arrows / <kbd>Home</kbd> / <kbd>End</kbd> to move, paste to fill from the current cell.',
    'Cells are 50 px tall, evenly sized by flex, with a 3 px <code>--wf-focus</code> outline and ink halo on the focused cell (never colour alone).',
    'Each cell is a single-character field, so screen readers announce the digit and its position; typed characters are never mirrored into the visible readout.',
    'Without JavaScript every input still accepts one character; destroy restores each cell\'s original attributes.',
  ],
};
