export default {
  live: `<h3 class="kit-card__title" id="codeblock-card-title">Code block</h3>
<figure class="wf-codeblock" id="tide-codeblock" data-water="codeblock" data-water-numbers aria-labelledby="codeblock-label">
  <figcaption class="wf-codeblock__caption" id="codeblock-label">Mount a calm pool</figcaption>
<pre><code>import { init } from './dist/waterflow.js';

const wf = init({ root: '#page', theme: 'water' });
wf.refresh();</code></pre>
</figure>
<output class="kit-card__readout" id="codeblock-readout" data-water-ui>READY · 46% FILL</output>
<p class="kit-card__hint" id="codeblock-hint" data-water-ui>COPY BUTTON GENERATED · SCROLLER FOCUSABLE · LINE NUMBERS OPTIONAL</p>`,

  what: `<p>A real <code>&lt;pre&gt;&lt;code&gt;</code> sample inside a water card. The host is a <code>&lt;figure class="wf-codeblock" data-water="codeblock"&gt;</code> that keeps its authored caption and code untouched by the author. On mount the library wraps the <code>pre</code> in a focusable horizontal scroller (<code>.wf-codeblock__scroller</code>, <code>role="region"</code>, <code>tabindex="0"</code>, labelled "… — scrollable code"), appends a real generated <strong>Copy</strong> button, and fills the pool to 46%. With <code>data-water-numbers</code> on the figure, each source line is wrapped in a <code>.wf-codeblock__line</code> span and numbered with CSS counters — the copied text still contains the original lines joined by newlines. Pressing Copy writes the code with the async clipboard API (falling back to marking the button when the clipboard is unavailable), toggles the button to "Copied" with <code>data-water-copied="true"</code> for 1.6 seconds, and emits <code>waterflow:copy</code>.</p>`,

  useFor: [
    'Short install or usage snippets embedded in documentation, marketing pages or developer tools that should share the pool material.',
    'Samples where a reader needs the exact text — the generated button copies the real code, line breaks and indentation intact.',
  ],
  notFor: [
    'Live code editing with syntax highlighting state — use a textarea or a dedicated editor component.',
    'Log output or long files: the scroller is horizontal only, so put very tall output in a Scroll area (60) instead.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;figure class="wf-codeblock" data-water="codeblock" aria-labelledby="…"&gt;</code> with a <code>figcaption</code> (or <code>.wf-codeblock__caption</code>) and a real <code>&lt;pre&gt;&lt;code&gt;</code> block. Escape HTML inside the code as usual; the library reads it as text.' },
    { term: 'Line numbers', html: 'Add the boolean <code>data-water-numbers</code> attribute to the figure. Lines are wrapped in <code>span.wf-codeblock__line</code> and numbered by <code>counter(wf-code-line)</code>; numbers are non-selectable, and destroy restores the original inner markup exactly.' },
    { term: 'Copy behaviour', html: 'The generated <code>.wf-codeblock__copy</code> button carries its own <code>aria-label</code> ("Copy code" → "Code copied") and sits at the top-right of the figure. It shows the copied state for 1600 ms; multiple clicks restart the timer. Without <code>navigator.clipboard</code> the button still marks and announces so feedback is never silent.' },
    { term: 'Scroller &amp; API', html: 'The horizontal scroller keeps native touch scrolling and is keyboard focusable with a visible focus ring. <code>setState</code> and <code>getState</code> throw — the copy button is the only interaction. The <code>waterflow:copy</code> event detail carries <code>{ text, lines, percent: 0.46, source: \'click\' }</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<figure class="wf-codeblock" data-water="codeblock" data-water-numbers aria-labelledby="snippet-label">
  <figcaption class="wf-codeblock__caption" id="snippet-label">Mount a calm pool</figcaption>
<pre><code>import { init } from './dist/waterflow.js';

const wf = init({ root: '#page', theme: 'water' });
wf.refresh();</code></pre>
</figure>`,
    },
    {
      label: 'Listen for a copy',
      code: `const block = document.querySelector('[data-water="codeblock"]');

block.addEventListener('waterflow:copy', (event) => {
  const { text, lines, percent, source } = event.detail;
  console.log(lines, percent, source); // 4 0.46 'click'
});

// The generated button toggles itself:
// block.querySelector('.wf-codeblock__copy') -> "Copied", data-water-copied="true"`,
    },
  ],

  api: [
    ['<code>data-water="codeblock"</code>', 'Marks the figure; the library adds the scroller wrapper and the generated <code>.wf-codeblock__copy</code> button and fills the pool to 46%.'],
    ['<code>data-water-numbers</code>', 'Optional boolean attribute on the figure: wraps each source line in <code>span.wf-codeblock__line</code> with CSS-counter numbers.'],
    ['<code>waterflow:copy</code>', '<code>{ text, lines, percent: 0.46, source: \'click\' }</code> bubbles from the figure after a copy attempt completes.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'codeblock\'</code>, <code>state: \'ready\'</code>, <code>copied</code>, <code>lines</code>, <code>percent: 0.46</code> and <code>focus</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw — code block has no settable state; use its copy button.'],
  ],

  a11y: [
    'The code stays real <code>&lt;pre&gt;&lt;code&gt;</code> text, so screen readers, browser find and copy-by-selection all work; the generated button is a native <code>&lt;button type="button"&gt;</code> reachable by Tab and activated by Enter or Space.',
    'The scroller is a named <code>role="region"</code> (<code>tabindex="0"</code>) so keyboard users can scroll long lines with the arrow keys; it paints the same 3 px focus ring as every other control.',
    'Copy feedback is not colour-only: the button text changes to "Copied" and its <code>aria-label</code> to "Code copied" for 1.6 seconds, satisfying status announcements from the focused button.',
    'The 66% ink scrim and the darker code panel keep code at or above 4.5:1 across all eight themes; the pool is 24 px rounded and the copy button is at least 44 px tall.',
    'Under <code>prefers-reduced-motion: reduce</code> the button transitions are removed; destroy clears the timer, unwraps the scroller, removes the button and restores the original code markup.',
  ],
};
