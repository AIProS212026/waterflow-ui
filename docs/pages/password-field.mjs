export default {
  live: `<h3 class="kit-card__title" id="password-field-card-title">Password field</h3>
<label class="kit-card__label" id="password-label" for="tide-password">Vault passphrase</label>
<input class="wf-password" type="password" id="tide-password" data-water="password" autocomplete="new-password" aria-describedby="password-hint" spellcheck="false" autocapitalize="off" />
<output class="kit-card__readout" id="password-readout" data-water-ui>STRENGTH · EMPTY · 16%</output>
<p class="kit-card__hint" id="password-hint" data-water-ui>EACH CHARACTER IS A WATER DROP · NEVER DOTS · STRENGTH IN WORDS</p>`,

  what: `<p>A real <code>&lt;input type="password"&gt;</code> that owns the value, with its characters masked as water drops rather than dots, bullets or asterisks. The native input keeps focus, selection, keyboard editing, paste and autofill; its text is made transparent so the only visible cue is a row of drop shapes in an <code>aria-hidden</code>, pointer-transparent overlay — one drop per character, so typing adds a drop and deleting removes one. A three-segment water meter and a word-based strength status follow the value. <strong>The value never leaves the input:</strong> the library never writes it to page text, attributes, ARIA, live regions, events, debug output or logs; the events carry only length and strength metadata, and the status speaks strength as a word.</p>`,

  useFor: [
    'Passphrases and passwords in sign-in, sign-up and account forms.',
    'Any secret entry where the masking style should match the water material without ever exposing what was typed.',
  ],
  notFor: [
    'Short codes and one-time codes — use One-time code (23).',
    'Non-secret text — use Field (07) or Search (24).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="password" data-water="password" autocomplete="new-password"&gt;</code> named by a <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>. The library appends an <code>aria-hidden</code> <code>.wf-password__drops</code> overlay (one <code>.wf-password__drop</code> per character plus a caret), a <code>.wf-password__meter</code> with three segments and a visually hidden <code>role="status"</code> element whose id is added to the input\'s <code>aria-describedby</code>.' },
    { term: 'Drop mask', html: 'The native input keeps its real type and value, but its text is rendered transparent (<code>color: transparent</code>, <code>-webkit-text-fill-color: transparent</code>, <code>-webkit-text-security: none</code>) so the browser never draws its own bullets. Every character — from typing, pasting or autofill — adds one <code>span.wf-password__drop</code>; deleting or clearing removes the surplus. The overlay is <code>aria-hidden</code> and <code>pointer-events: none</code>, and clicks pass through to the input. Reduced motion keeps every drop static and never falls back to dots.' },
    { term: 'Strength &amp; states', html: 'A five-point score adds one for length ≥ 8, one for length ≥ 12, one for mixed case, one for a digit and one for a symbol: score ≤ 1 is <code>weak</code>, 2 is <code>fair</code>, 3 or more is <code>strong</code>; an empty value is <code>empty</code>. <code>--wf-fill</code> follows <code>{ empty: 0.16, weak: 0.36, fair: 0.64, strong: 0.92 }</code>; one, two or three meter segments light up. <code>data-water-strength</code> sits on the pool and <code>data-water-state</code> is <code>empty</code>, <code>weak</code>, <code>fair</code>, <code>strong</code> or <code>invalid</code> on the input and pool. The live status reads <em>Password strength: weak | fair | strong | empty.</em>' },
    { term: 'Events &amp; API', html: '<code>waterflow:input { length, strength, score, percent }</code> and <code>waterflow:state { state, strength, score, percent, source }</code> bubble on every change — never the value itself, and the state event never even carries the length. <code>Waterflow.setState(input, string)</code> writes the native value (for autofill-style flows) and refreshes mask and strength; a non-string throws. <code>Waterflow.getState(input)</code> returns the native value — reading it is the application\'s responsibility, and the library never logs or renders it.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="vault-passphrase">Vault passphrase</label>
<input class="wf-password" type="password" id="vault-passphrase"
       data-water="password" autocomplete="new-password" spellcheck="false" />`,
    },
    {
      label: 'Listen without reading the value',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('vault-passphrase');

field.addEventListener('waterflow:input', (event) => {
  const { length, strength, percent } = event.detail;
  readout.textContent = strength.toUpperCase() + ' · ' + Math.round(percent * 100) + '%';
  console.log(length, strength); // 11, 'strong' — never the characters
});

field.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state); // 'empty', 'weak', 'fair', 'strong' or 'invalid'
});

wf.setState(field, ''); // clears the field and the drop mask`,
    },
  ],

  api: [
    ['setState(input, string)', 'Writes the native value, rebuilds the drop mask and re-scores strength, then emits both custom events with <code>source: \'api\'</code>; a non-string throws <code>Waterflow.setState: password state must be a string</code>.'],
    ['getState(input)', 'The native input\'s value. The library never logs, renders or copies it anywhere; treat the return value as secret in application code.'],
    ['waterflow:input', 'Bubbles with <code>{ length, strength, score, percent }</code> — never the value.'],
    ['waterflow:state', 'Bubbles with <code>{ state, strength, score, percent, source }</code> — strength and counts only.'],
  ],

  a11y: [
    'The real <code>&lt;input type="password"&gt;</code> keeps focus, selection, keyboard editing, paste and password-manager autofill; the label names it, and the library adds the strength status id to <code>aria-describedby</code> so assistive tech hears strength in words instead of characters.',
    'The drop overlay is <code>aria-hidden="true"</code> and <code>pointer-events: none</code>: screen readers never announce it and pointer events pass through to the input. A caret bar shows focus inside the field, alongside a 3 px <code>--wf-focus</code> ring with an ink halo on the input itself.',
    'Characters are masked with drops only — never dots, bullets or asterisks — including under <code>prefers-reduced-motion: reduce</code>, where the drops render statically and the caret stops blinking or transitioning.',
    'Strength is conveyed as a word in a polite live region (<em>Password strength: strong.</em>) plus meter segments that are decorative; colour is never the only signal.',
    'The value is never written into the page: not into text nodes, attributes, ARIA labels or descriptions, live regions, custom-event details, <code>debug()</code> output, console output or error messages. Error copy speaks about length and strength, not characters.',
    'Without JavaScript the native password input behaves exactly as the browser intends; destroy removes the drop overlay, meter and status element, restores <code>aria-describedby</code> and removes the pool. Snapshots from the demo\'s capture helper skip password fields entirely.',
  ],
};
