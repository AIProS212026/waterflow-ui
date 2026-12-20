export default {
  live: `<h3 class="kit-card__title" id="carousel-card-title">Carousel</h3>
<section class="wf-carousel" id="tide-carousel" data-water="carousel" role="region" aria-roledescription="carousel" aria-label="Tide forecast slides">
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Dawn · 06:00</p>
    <h4 class="wf-carousel__title">Slack high water</h4>
    <p class="wf-carousel__body">The basin sits full and glassy. Small craft leave the north mole before the ebb begins at 07:40.</p>
  </div>
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Midday · 12:00</p>
    <h4 class="wf-carousel__title">Strong ebb west</h4>
    <p class="wf-carousel__body">Two knots across the outer channel. Keep clear of the reef cardinal while the spring tide drains.</p>
  </div>
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Dusk · 18:00</p>
    <h4 class="wf-carousel__title">Evening flood returns</h4>
    <p class="wf-carousel__body">The tide turns east again and the harbour settles. Lanterns on, swell under half a metre.</p>
  </div>
</section>
<output class="kit-card__readout" id="carousel-readout" data-water-ui>SLIDE 1 OF 3 · 26% FILL</output>
<p class="kit-card__hint" id="carousel-hint" data-water-ui>PREV / NEXT / DOTS / SWIPE · ARROWS + HOME + END · LOOP ON</p>`,

  what: `<p>A touch-friendly slide deck over a water pool. Authored slides — <code>.wf-carousel__slide</code> elements inside a <code>&lt;section class="wf-carousel" data-water="carousel"&gt;</code> — are moved into a generated scroll-snap track (<code>.wf-carousel__track</code>) that swipes horizontally. The library adds real <strong>Previous</strong> and <strong>Next</strong> buttons, one dot button per slide, and a polite status line ("Slide 1 of 3 · …"). Each slide is tagged <code>role="group"</code>, <code>aria-roledescription="slide"</code> and <code>aria-label="N of M"</code>. The pool fill climbs from 26% at the first slide to 88% at the last, and the water focus point tracks the active slide. Controls loop by default (<code>data-water-loop="false"</code> turns wrapping off), the host answers ArrowLeft, ArrowRight, Home and End, and the scroll position stays in sync with touch swipes. Under reduced motion every slide change jumps instantly.</p>`,

  useFor: [
    'A short set of 2–6 cards — tides, forecasts, announcements — that readers flip through at their own pace, including by swipe on a phone.',
    'Step-by-step highlights where each slide is short text and the same pool material should keep the band alive.',
  ],
  notFor: [
    'An auto-playing banner: the carousel never advances on a timer, so it is not a marquee.',
    'A set of equal-height panels the reader must compare at once — use Tabs (04) or Resizable split panels (61) instead.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;section class="wf-carousel" data-water="carousel" role="region" aria-roledescription="carousel" aria-label="…"&gt;</code> containing two or more <code>div.wf-carousel__slide</code> children. Use <code>.wf-carousel__eyebrow</code>, <code>.wf-carousel__title</code> and <code>.wf-carousel__body</code> for the built-in type scale.' },
    { term: 'Loop &amp; start', html: '<code>data-water-loop="false"</code> stops Prev/Next wrapping at the ends. <code>data-water-index="1"</code> opens on a later slide (clamped to the slide count). Without them the carousel loops and starts on the first slide.' },
    { term: 'Events', html: 'Every change emits <code>waterflow:state { state: \'selected\', index, total, label, percent, source }</code>, where <code>source</code> is <code>\'button\'</code>, <code>\'dot\'</code>, <code>\'keyboard\'</code>, <code>\'scroll\'</code> or <code>\'api\'</code> and <code>label</code> is the slide title text. The initial mount does not emit.' },
    { term: 'Keyboard &amp; API', html: 'With focus inside the carousel, ArrowLeft/ArrowRight step, Home jumps to the first slide and End to the last. <code>Waterflow.setState(carousel, index | \'2\' | label | slideId | element)</code>; <code>getState</code> returns the active slide index. An unknown slide throws <code>Waterflow.setState: carousel state must be a slide index, digit, label, slide id or element</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<section class="wf-carousel" data-water="carousel" role="region"
         aria-roledescription="carousel" aria-label="Tide forecast slides">
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Dawn · 06:00</p>
    <h4 class="wf-carousel__title">Slack high water</h4>
    <p class="wf-carousel__body">Small craft leave the north mole before the ebb.</p>
  </div>
  <div class="wf-carousel__slide">
    <p class="wf-carousel__eyebrow">Midday · 12:00</p>
    <h4 class="wf-carousel__title">Strong ebb west</h4>
    <p class="wf-carousel__body">Two knots across the outer channel.</p>
  </div>
</section>`,
    },
    {
      label: 'Drive it from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const carousel = document.getElementById('tide-carousel');

carousel.addEventListener('waterflow:state', (event) => {
  const { index, total, label, percent, source } = event.detail;
  console.log(index + 1, 'of', total, label, Math.round(percent * 100), source);
});

wf.setState(carousel, 1);              // zero-based slide index
wf.setState(carousel, 'Evening flood returns'); // or its label
wf.getState(carousel);                 // 2`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'selected\', index, total, label, percent, source }</code> bubbles from the host on every slide change.'],
    ['<code>Waterflow.setState(carousel, state)</code>', 'Accepts a zero-based slide index, a digit string, a slide label (case-insensitive), a slide id or an element inside a slide.'],
    ['<code>Waterflow.getState(carousel)</code>', 'Returns the active slide index (0-based).'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'carousel\'</code>, <code>index</code>, <code>total</code>, <code>label</code>, <code>percent</code> and <code>focus</code>.'],
    ['<code>destroy()</code>', 'Cancels timers, moves slides back out of the track, removes generated controls and status, restores slide attributes and the authored DOM.'],
  ],

  a11y: [
    'The region is labelled and carries <code>aria-roledescription="carousel"</code>; every slide is a <code>role="group"</code> with <code>aria-roledescription="slide"</code> and an "N of M" label, so assistive tech announces position without guessing.',
    'Prev, Next and every dot are real <code>&lt;button type="button"&gt;</code> elements with explicit labels ("Previous slide", "Show slide 2 of 3"); the active dot carries <code>aria-current="true"</code>.',
    'A polite live region announces the current slide as "Slide 2 of 3 · Strong ebb west" after each change, while arrow keys, Home and End work from any focused control inside the carousel.',
    'All text sits over a 62% ink scrim and a darker slide panel for 4.5:1 contrast in all eight themes; focus rings are 3 px <code>--wf-focus</code> with an ink halo.',
    'Under <code>prefers-reduced-motion: reduce</code> smooth scrolling is switched off and slide changes jump instantly; destroy removes every generated node and restores slide roles and labels.',
  ],
};
