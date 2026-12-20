export default {
  live: `<h3 class="kit-card__title" id="backtotop-card-title">Back to top</h3>
<button type="button" class="wf-backtotop" id="tide-backtotop" data-water="backtotop" data-water-threshold="0" aria-label="Back to top">
  <svg class="wf-backtotop__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7"></path></svg>
</button>
<output class="kit-card__readout" id="backtotop-readout" data-water-ui>SHOWN · 12% FILL</output>
<p class="kit-card__hint" id="backtotop-hint" data-water-ui>FIXED CIRCULAR BUTTON · THRESHOLD 0 ON THIS PAGE · FILLS WITH SCROLL</p>`,

  what: `<p>A fixed circular water button that appears once the page has scrolled past a threshold and fills as the reader moves down the document. The host is a real <code>&lt;button type="button" class="wf-backtotop" data-water="backtotop" aria-label="Back to top"&gt;</code>; the library wraps it in a 56 px round pool pinned to the bottom-right corner (offset by <code>--wf-backtotop-right</code> and <code>--wf-backtotop-bottom</code>). While <code>window.scrollY</code> (or an optional <code>data-water-target</code> scroller) is below <code>data-water-threshold</code> — 240 px by default — the pool is hidden (<code>data-water-state="hidden"</code>, fill 0). Above it the button shows at 12% plus 88% of the scroll progress, so the pool is full at the very bottom. Clicking scrolls smoothly to the top, or jumps instantly under reduced motion; <code>waterflow:state</code> reports every change in visibility or progress.</p>`,

  useFor: [
    'Long documentation, changelog or legal pages where a reader deep in the page wants one thumb-reachable tap back to the top.',
    'Any scrollable layout that already uses water buttons — the fixed pool matches the rest of the theme and fills with reading progress.',
  ],
  notFor: [
    'A short page that barely scrolls — set a threshold above the page height or leave the button out.',
    'A scroll-to-section navigation list — use Table of contents (40) or the Bottom tab bar (38).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" class="wf-backtotop" data-water="backtotop" aria-label="Back to top"&gt;</code> containing an optional <code>svg.wf-backtotop__icon</code> (24 px, <code>aria-hidden="true"</code>). The button is the host, so keyboard activation and focus work natively.' },
    { term: 'Threshold &amp; target', html: '<code>data-water-threshold="240"</code> sets the scroll distance in pixels before the button appears (default 240; 0 shows it immediately). <code>data-water-target="#selector"</code> follows an inner scroll container instead of the window.' },
    { term: 'Fill &amp; states', html: 'Hidden: fill 0, <code>data-water-state="hidden"</code>, pool hidden with <code>opacity: 0</code> and <code>visibility: hidden</code>. Shown: fill = 0.12 + 0.88 × scroll progress, <code>data-water-state="shown"</code>. The offset reads <code>--wf-backtotop-right</code> and <code>--wf-backtotop-bottom</code> so layouts can lift it above a bottom dock.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'shown\' | \'hidden\', visible, progress, percent, source }</code> bubbles when the state or progress changes. Click scrolls to top with <code>behavior: \'smooth\'</code>, or <code>\'auto\'</code> under reduced motion. <code>setState</code> and <code>getState</code> throw — the button follows scroll.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" class="wf-backtotop" data-water="backtotop"
        data-water-threshold="240" aria-label="Back to top">
  <svg class="wf-backtotop__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 19V5M5 12l7-7 7 7"></path>
  </svg>
</button>

<style>
  /* Optional: lift the fixed button above a bottom dock. */
  .wf-pool--backtotop { --wf-backtotop-bottom: 88px; }
</style>`,
    },
    {
      label: 'Track the progress',
      code: `const wf = Waterflow.init({ root: '#page' });
const button = document.querySelector('[data-water="backtotop"]');

button.addEventListener('waterflow:state', (event) => {
  const { state, visible, progress, percent } = event.detail;
  console.log(state, visible, Math.round(progress * 100), Math.round(percent * 100));
});

// Clicking calls window.scrollTo({ top: 0, behavior: 'smooth' })
// (or 'auto' when prefers-reduced-motion: reduce).`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'shown\' | \'hidden\', visible, progress, percent, source }</code> bubbles from the button when visibility flips or scroll progress moves by more than 0.4%.'],
    ['<code>data-water-threshold</code>', 'Scroll distance in pixels before the button shows; default 240. <code>0</code> keeps it visible from the top of the page.'],
    ['<code>data-water-target</code>', 'Optional selector for an inner scroll container; the button then follows that element\'s <code>scrollTop</code> and scrolls it to the top on click.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'backtotop\'</code>, <code>visible</code>, <code>state</code>, <code>progress</code> and <code>percent</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw — back to top has no settable state; it follows scroll.'],
  ],

  a11y: [
    'The host is a real <code>&lt;button type="button"&gt;</code> with an <code>aria-label="Back to top"</code>, so it is keyboard reachable, activates with Enter or Space and announces its purpose.',
    'Hidden state uses <code>visibility: hidden</code> as well as opacity, which removes it from the tab order while hidden; when shown it paints a 3 px focus ring with an ink halo and is at least 56 × 56 px.',
    'Scrolling respects <code>prefers-reduced-motion: reduce</code>: the click jumps instantly instead of smooth-scrolling, and the opacity/transform transitions are removed.',
    'Scroll updates are batched through <code>requestAnimationFrame</code> on passive listeners; a <code>resize</code> listener re-measures the page so progress stays accurate and the fixed pool is repositioned by the renderer each frame.',
  ],
};
