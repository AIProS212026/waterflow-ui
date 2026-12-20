export default {
  live: `<h3 class="kit-card__title" id="sparkline-card-title">Sparkline</h3>
<figure class="wf-sparkline" id="tide-sparkline" data-water="sparkline" aria-labelledby="sparkline-label">
  <figcaption class="wf-sparkline__label" id="sparkline-label">Harbour temperature · last 12 hours</figcaption>
  <svg class="wf-sparkline__chart" viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label="Line chart of harbour temperature rising from 24.1 to 26.8 degrees over twelve hours">
    <polyline class="wf-sparkline__line" vector-effect="non-scaling-stroke" pathLength="1" points="4,58 28,55 52,50 76,52 100,45 124,41 148,44 172,36 196,31 220,26 244,21 274,13 296,9"></polyline>
  </svg>
  <div class="wf-sparkline__meta">
    <span class="wf-sparkline__value">26.8 °C</span>
    <span class="wf-sparkline__delta">▲ 2.7° in 12 h</span>
  </div>
  <p class="wf-sparkline__note">Readings, 03:00 to 15:00: 24.1, 24.4, 25.0, 24.7, 25.6, 26.0, 25.7, 26.4, 26.8 °C. Peak 26.9 °C at 14:00.</p>
</figure>
<output class="kit-card__readout" id="sparkline-readout" data-water-ui>READY · 46% FILL</output>
<p class="kit-card__hint" id="sparkline-hint" data-water-ui>DISPLAY-ONLY · SVG ROLE=IMG · 46% FILL</p>`,

  what: `<p>A display-only line chart inside a water card. The host — a <code>&lt;figure class="wf-sparkline" data-water="sparkline"&gt;</code> — holds a caption, an <code>&lt;svg class="wf-sparkline__chart"&gt;</code> with a <code>polyline</code> or <code>path</code>, and an optional meta row for the value and delta. On mount the library counts the plotted points, sets <code>data-water-state="ready"</code> on the control and pool, and settles the pool at 46% fill; the SVG line draws itself once through a dash-offset animation tied to <code>pathLength="1"</code>. The sparkline is display-only: it is added to the no-hover list, never takes focus or a tab stop, and under <code>prefers-reduced-motion: reduce</code> the line appears already drawn.</p>`,

  useFor: [
    'A compact trend line inside a card or stat beside a headline number — temperature, tide height, queue depth.',
    'Charts whose values are short enough to repeat in a sentence, so the picture reinforces the words instead of carrying them alone.',
  ],
  notFor: [
    'A multi-series or interactive chart with axes, tooltips and legend — ship a full chart component with a data table.',
    'A KPI with a level signal — use Stat tile (54), which adds positive, negative and neutral tints.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;figure class="wf-sparkline" data-water="sparkline" aria-labelledby="…"&gt;</code> with a <code>figcaption</code> or <code>.wf-sparkline__label</code>, an <code>svg.wf-sparkline__chart</code> carrying <code>role="img"</code> and an <code>aria-label</code>, and a <code>polyline</code> or <code>path</code> child. Optional <code>.wf-sparkline__meta</code> rows hold <code>.wf-sparkline__value</code>, <code>.wf-sparkline__delta</code> and <code>.wf-sparkline__note</code>.' },
    { term: 'Line &amp; draw', html: 'Style the series with <code>.wf-sparkline__line</code> and add <code>pathLength="1"</code> plus <code>vector-effect="non-scaling-stroke"</code> so a stretched viewBox keeps a crisp 2.6 px stroke and the draw animation spans the whole path. Use <code>preserveAspectRatio="none"</code> for fluid width; the chart is 72 px tall.' },
    { term: 'Points &amp; summary', html: 'The library counts coordinate pairs in a <code>polyline</code> <code>points</code> attribute (or <code>M</code>/<code>L</code> commands in a <code>path</code> <code>d</code>) and reports the count through <code>debug()</code>. Give the SVG an <code>aria-label</code> and repeat the numbers in visible text or the note — the chart stays decorative to assistive tech when the values are already written out.' },
    { term: 'Display-only', html: 'Sparkline is on the display-only list: no hover lens, no focus target, and <code>setState</code>/<code>getState</code> throw. The pool is fixed at 46% fill and its fill colour follows the active theme.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<figure class="wf-sparkline" data-water="sparkline" aria-labelledby="spark-label">
  <figcaption class="wf-sparkline__label" id="spark-label">Harbour temperature · 12 h</figcaption>
  <svg class="wf-sparkline__chart" viewBox="0 0 300 72" preserveAspectRatio="none"
       role="img" aria-label="Temperature rising from 24.1 to 26.8 degrees">
    <polyline class="wf-sparkline__line" vector-effect="non-scaling-stroke" pathLength="1"
              points="4,58 100,45 196,31 296,9"></polyline>
  </svg>
  <div class="wf-sparkline__meta">
    <span class="wf-sparkline__value">26.8 °C</span>
    <span class="wf-sparkline__delta">▲ 2.7° in 12 h</span>
  </div>
  <p class="wf-sparkline__note">Low 24.1 °C at 03:00 · high 26.9 °C at 14:00.</p>
</figure>`,
    },
    {
      label: 'Read the pool',
      code: `const wf = Waterflow.init({ root: '#page' });
const chart = document.querySelector('[data-water="sparkline"]');

const info = wf.debug().controls.find((c) => c.kind === 'sparkline');
console.log(info.points, info.percent); // plotted points, 0.46`,
    },
  ],

  api: [
    ['<code>data-water="sparkline"</code>', 'Marks the figure as a sparkline control; the library wraps it in a pool, sets <code>data-water-state="ready"</code> and fills to 46%.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'sparkline\'</code>, <code>state: \'ready\'</code>, <code>points</code> (counted data points) and <code>percent: 0.46</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the sparkline has no interactive state.'],
    ['<code>destroy()</code>', 'Removes the pool wrapper, restores the authored figure and clears the control entry.'],
  ],

  a11y: [
    'The chart is a single <code>&lt;svg role="img"&gt;</code> with an <code>aria-label</code> that states the trend in words; screen readers announce one concise image instead of reading coordinates.',
    'The numbers are never image-only: the value, delta and note repeat the readings as text, so colour, line shape and animation are never the sole carrier of meaning.',
    'The figure keeps its authored <code>aria-labelledby</code> caption relationship; the pool scrim (64% ink) keeps text at or above 4.5:1 across all eight themes.',
    'Display-only: no tab stop, no hover lens, no ARIA state changes. The line animation is disabled under <code>prefers-reduced-motion: reduce</code> so the path renders complete and still.',
  ],
};
