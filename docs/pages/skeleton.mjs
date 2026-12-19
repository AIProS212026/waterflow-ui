export default {
  live: `<h3 class="kit-card__title" id="skeleton-card-title">Skeleton loader</h3>
<p class="kit-card__label" id="skeleton-label">Loading the species list</p>
<div class="wf-skeleton" id="tide-skeleton" data-water="skeleton" data-water-lines="4" aria-busy="true" aria-label="Loading the species list"></div>
<output class="kit-card__readout" id="skeleton-readout" data-water-ui>LOADING · 4 LINES · 40%</output>
<p class="kit-card__hint" id="skeleton-hint" data-water-ui>SHIMMER STOPS UNDER REDUCED MOTION · READY HIDES THE LINES</p>`,

  what: `<p>A quiet water pool carrying placeholder bars while content loads. The host is a real element with <code>data-water="skeleton"</code>, <code>data-water-lines</code> (1–8, default 4) and an authored <code>aria-busy="true"</code> and <code>aria-label</code>. On mount the library appends a generated <code>div.wf-skeleton__blocks</code> (<code>aria-hidden="true"</code>, <code>data-water-ui</code>) to the pool and fills it with <code>data-water-lines</code> <code>span.wf-skeleton__line</code> bars of cycling widths written as <code>--wf-sk-w</code> and a stagger index in <code>--wf-sk-i</code>. The pool holds a 40% fill; in WebGL mode a diagonal wash drifts across the surface while loading, and in CSS fallback the bars shimmer with a linear-gradient animation (disabled under reduced motion). Setting the state to <code>ready</code> hides the blocks and flips <code>aria-busy</code> to <code>false</code>.</p>`,

  useFor: [
    'Placeholder layouts while a list, card or table loads, with the pool keeping the page\'s water material present.',
    'Reduced-motion-safe loading states where the bars must stay legible as static placeholders.',
  ],
  notFor: [
    'A determinate or indeterminate progress indicator — use Progress (05) or Spinner (46).',
    'Real content that is already available — render it directly.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="skeleton" class="wf-skeleton" data-water-lines="4" aria-busy="true" aria-label="Loading…"&gt;&lt;/div&gt;</code>. The host is intentionally empty; the library appends the generated bars inside the pool. Author <code>data-water-state="ready"</code> to mount it already settled, or an authored <code>hidden</code> / omitted state is respected on destroy.' },
    { term: 'Lines &amp; bars', html: '<code>data-water-lines</code> clamps to 1–8 (default 4). Bar widths cycle through 92%, 78%, 86%, 62%, 88%, 74%, 82% and 58% via <code>--wf-sk-w</code>; each bar also carries its index in <code>--wf-sk-i</code>. The container is 118 px minimum height with 11 px gaps.' },
    { term: 'Motion &amp; reduced motion', html: 'In CSS fallback the bars play <code>wf-skeleton-shimmer</code> (1.6 s ease-in-out, staggered per index); in WebGL the shader adds a slow diagonal wash. Under <code>prefers-reduced-motion: reduce</code> the animation stops and the bars remain static. Ready hides the blocks with the native <code>hidden</code> attribute while the pool keeps its 40% resting fill.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: \'loading\' | \'ready\', busy, lines, percent, source }</code> bubbles from the host on each change. <code>Waterflow.setState(skeleton, \'loading\' | \'ready\')</code>; any other value throws <code>Waterflow.setState: skeleton state must be "loading" or "ready"</code>. <code>getState</code> returns the state string.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-skeleton"
     data-water="skeleton"
     data-water-lines="4"
     aria-busy="true"
     aria-label="Loading the species list"></div>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const skeleton = document.querySelector('[data-water="skeleton"]');

skeleton.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.busy, event.detail.lines);
});

wf.setState(skeleton, 'ready');   // hide the bars, aria-busy="false"
wf.getState(skeleton);            // 'ready'
wf.setState(skeleton, 'loading'); // show them again`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'loading\' | \'ready\', busy, lines, percent: 0.4, source }</code> bubbles from the host when the state changes.'],
    ['<code>Waterflow.setState(skeleton, state)</code>', '<code>\'loading\'</code> or <code>\'ready\'</code> (case-insensitive); anything else throws <code>Waterflow.setState: skeleton state must be "loading" or "ready"</code>.'],
    ['<code>Waterflow.getState(skeleton)</code>', '<code>\'loading\'</code> or <code>\'ready\'</code>.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'skeleton\'</code>, <code>state</code>, <code>busy</code>, <code>lines</code>, <code>percent</code> and <code>focus</code>.'],
  ],

  a11y: [
    'The host keeps authored <code>aria-busy</code> and <code>aria-label</code>; <code>setState(\'ready\')</code> flips <code>aria-busy</code> to <code>"false"</code> so assistive tech knows loading has finished.',
    'The generated blocks container and every bar are decorative: the wrapper is <code>aria-hidden="true"</code> and none of the generated nodes is focusable.',
    'Under <code>prefers-reduced-motion: reduce</code> the shimmer animation is removed in CSS; the static bars plus the 40% pool and busy state still communicate loading without motion.',
    'The focus point stays centred and the surface keeps a 62% ink scrim; there is no interactive control inside, so nothing extra enters the tab order.',
    'Without JavaScript the host is an empty labelled busy region of fixed minimum height; destroy removes the generated blocks and restores authored <code>aria-busy</code>, <code>data-water-state</code> and hidden attributes exactly.',
  ],
};
