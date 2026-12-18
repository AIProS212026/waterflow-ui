export default {
  live: `<h3 class="kit-card__title" id="kit-button-title">Button</h3>
<div class="doc-sample__row">
  <button type="button" class="wf-button" id="dive-button" data-water aria-describedby="button-hint">
    <span class="wf-button__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M12 2.6C8.5 8.1 5.4 12.2 5.4 15.7a6.6 6.6 0 0 0 13.2 0C18.6 12.2 15.5 8.1 12 2.6Z" fill="currentColor" />
        <path class="wf-button__icon-shine" d="M8.6 15.8c.2 1.6 1.3 2.7 2.9 2.9" fill="none" stroke="rgba(4,54,67,.55)" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </span>
    <span class="wf-button__label" id="dive-label" data-water-label>Dive in</span>
  </button>
</div>
<p class="hint hint--button" id="button-hint" data-water-ui>PRESS TO FILL <span>·</span> SWIPE FOR A WAKE</p>`,

  what: `<p>A real <code>&lt;button&gt;</code> that fills like a vessel and spills over its rim. On desktop, hovering bows the water under the pointer into a soft lens with a bright meniscus ring. While busy the label counts up, <code>aria-busy</code> is set and clicks are ignored; the root live region announces each step.</p>`,

  useFor: [
    'Submit, save or confirm actions that can afford a short moment of feedback — the default fill is 1.85 s and the spill 2.3 s.',
    'Primary calls to action that should feel like part of the water surface: the button sits in its own pool and bends the page behind it.',
    'Anywhere a native button belongs — it keeps focus, <kbd>Enter</kbd> / <kbd>Space</kbd> activation and form behaviour.',
  ],
  notFor: [
    'Moving between pages. Use a link (<code>&lt;a&gt;</code>) so back, new-tab and the status bar keep working.',
    'Actions that must look instant or fire repeatedly; shorten <code>loadingMs</code> and <code>successMs</code> or use a plain button.',
  ],

  options: [
    { term: 'Markup', html: '<code>data-water</code> marks the control. A bare <code>&lt;button data-water&gt;</code> without <code>aria-expanded</code> is a Button. The library wraps its content in <code>.wf-button__label</code> unless a <code>[data-water-label]</code> child exists, and reserves the button\'s min-width so the count-up never reflows the page.' },
    { term: 'Timing &amp; labels', html: '<code>loadingMs</code> and <code>successMs</code> set the fill and spill time (defaults 1850 / 2300 ms). <code>labels.loading</code> (<code>Filling {percent}%</code>) and <code>labels.success</code> (<code>Spilled!</code>) change the label text; <code>announcements</code> changes what screen readers hear.' },
    { term: 'State', html: '<code>data-water-state</code> is <code>idle</code>, <code>loading</code> or <code>success</code> on the control and on its pool. The pool receives <code>--wf-fill</code> and the spill amount as the fill animates.' },
    { term: 'Hover lens', html: 'With a mouse, moving over the button raises a local dome in the water, tracks the pointer while inside and eases out on leave. Touch and keyboard focus never trigger it, and press behaviour is unchanged.' },
  ],

  code: [
    {
      label: 'Minimal setup',
      code: `<link rel="stylesheet" href="dist/waterflow.css" />
<button type="button" class="wf-button" data-water>Dive in</button>
<script type="module" src="dist/waterflow.js"></script>`,
    },
    {
      label: 'Tune the timing and the words',
      code: `import Waterflow from './dist/waterflow.js';

Waterflow.init({
  root: '#page',
  loadingMs: 900,
  successMs: 1200,
  labels: { loading: 'Filling {percent}%', success: 'Spilled!' },
  announcements: {
    loading: 'Filling the water button.',
    success: 'Done — the water spilled over.',
  },
});`,
    },
    {
      label: 'Drive the states from script',
      code: `const wf = Waterflow.init({ root: '#page' });

wf.setState('#dive-button', 'loading'); // counts to Filling 100% and stays
wf.setState('#dive-button', 'success'); // stays spilled until changed
wf.setState('#dive-button', 'idle');    // back to the original label
wf.getState('#dive-button');            // 'idle' | 'loading' | 'success'`,
    },
  ],

  api: [
    ['setState(target, state)', "<code>'idle'</code>, <code>'loading'</code> or <code>'success'</code>. Manual loading counts to <code>Filling 100%</code> and stays there; manual success stays spilled until changed."],
    ['getState(target)', "<code>'idle'</code>, <code>'loading'</code> or <code>'success'</code>."],
    ['waterflow:state', 'Bubbles from the control with <code>{ state, progress }</code> — <code>progress</code> is 0–1.'],
  ],

  a11y: [
    'A real <code>&lt;button&gt;</code>: focusable, activates with <kbd>Enter</kbd> or <kbd>Space</kbd>, and at least 44 px tall.',
    'While busy <code>aria-busy="true"</code> and <code>aria-disabled="true"</code> are set and clicks are ignored; idle removes <code>aria-disabled</code> and restores the original label markup.',
    'A hidden polite live region (<code>aria-live="polite"</code>) announces loading and success text from <code>announcements</code>.',
    'Focus uses the theme focus token; the label keeps WCAG AA contrast over the pool in all eight themes and both renderers.',
  ],
};
