export default {
  live: `<h3 class="kit-card__title" id="tide-chart-card-title">Tide chart</h3>
<figure class="wf-tide-chart" id="tide-tidechart" data-water="tidechart" aria-labelledby="tide-chart-heading">
  <span class="wf-tide-chart__title" id="tide-chart-heading">Tide heights · 24 hours</span>
  <svg viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <polyline points="0,62 24,48 48,54 72,30 96,42 120,20 144,38 168,56 192,34 216,58 240,44"></polyline>
  </svg>
  <figcaption><span>Low 0.4 m · 10:00</span><span>High 1.9 m · 04:00</span></figcaption>
</figure>
<output class="kit-card__readout" id="tide-chart-readout" data-water-ui>READY · 11 POINTS · 4 HIGHS · 4 LOWS · 44% FILL</output>
<p class="kit-card__hint" id="tide-chart-hint" data-water-ui>DISPLAY-ONLY · COUNTS HIGH/LOW POINTS FROM THE POLYLINE · 44% FILL</p>`,

  what: `<p>A display-only tide curve inside a water figure. The host — a <code>&lt;figure class="wf-tide-chart" data-water="tidechart"&gt;</code> — holds a title, an <code>&lt;svg&gt;</code> with a <code>polyline</code> or <code>path</code>, and a <code>&lt;figcaption&gt;</code> summary. On mount the library finds the first <code>svg</code> and its first <code>polyline, path</code>, parses coordinate pairs from <code>points</code> (or <code>M</code>/<code>L</code> commands from <code>d</code>), and counts local highs (smaller y than both neighbours — a crest on screen) and local lows (larger y — a trough), excluding the two endpoints. Fewer than two points fall back to a flat two-point line. The figure settles at a 44% fill with <code>data-water-state="ready"</code>; the count is reported through <code>debug()</code>. It is display-only: on the no-hover list, no tab stop, and <code>setState</code> / <code>getState</code> throw.</p>`,

  useFor: [
    'A small, truthful tide, swell or water-level curve inside a card where the peak and trough count is useful for diagnostics and the caption repeats the readings in words.',
    'Any decorative curve that should sit in the water material and share the active theme.',
  ],
  notFor: [
    'An interactive chart with axes, legend and tooltips — author SVG with your own labels or ship a full chart.',
    'A plain trend line beside a KPI — use Sparkline (55), which draws itself once and carries meta rows.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;figure class="wf-tide-chart" data-water="tidechart" aria-labelledby="…"&gt;</code> with a <code>.wf-tide-chart__title</code> (or heading), an <code>svg</code> carrying a <code>polyline</code> or <code>path</code>, and a <code>figcaption</code> with the high/low readings. Mark the SVG <code>aria-hidden="true" focusable="false"</code> when the caption already states the numbers, or give it <code>role="img"</code> and an <code>aria-label</code> instead.' },
    { term: 'Point parsing', html: 'For a <code>polyline</code>, every numeric pair in <code>points</code> is one point; for a <code>path</code>, each <code>M</code> / <code>L</code> command with two numbers is a point. A local high is a point whose y is smaller than both neighbours (higher on screen); a local low is one whose y is larger than both. Endpoints never count. A chart with fewer than two points reports a flat two-point fallback.' },
    { term: 'Hooks &amp; fill', html: 'The host is wrapped in a full-width 24 px pool with a 64% ink scrim; <code>data-water-state="ready"</code> is set on the control and pool and the fill is a constant <code>0.44</code>. Styling hooks: <code>.wf-tide-chart svg</code>, <code>.wf-tide-chart polyline</code> (2.6 px theme highlight stroke), <code>.wf-tide-chart circle</code> and <code>.wf-tide-chart figcaption</code>.' },
    { term: 'Display-only', html: 'Tide chart is on the no-hover list: the pool never takes the hover lens. <code>setState</code> and <code>getState</code> throw — the chart has no interactive state. <code>debug()</code> reports <code>points</code>, <code>highs</code>, <code>lows</code> and <code>percent</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<figure class="wf-tide-chart" data-water="tidechart" aria-labelledby="tide-heading">
  <span class="wf-tide-chart__title" id="tide-heading">Tide heights · 24 hours</span>
  <svg viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <polyline points="0,62 24,48 48,54 72,30 96,42 120,20 144,38 168,56 192,34 216,58 240,44"></polyline>
  </svg>
  <figcaption><span>Low 0.4 m · 10:00</span><span>High 1.9 m · 04:00</span></figcaption>
</figure>`,
    },
    {
      label: 'Inspect the pool',
      code: `const wf = Waterflow.init({ root: '#page' });
const entry = wf.debug().controls.find((c) => c.kind === 'tidechart');

console.log(entry.state, entry.points, entry.highs, entry.lows, entry.percent);
// 'ready' 11 4 4 0.44

// The tide chart has no settable state.
wf.setState(chart, 'ready'); // throws Waterflow.setState: tide chart has no state — it is display-only`,
    },
  ],

  api: [
    ['<code>data-water="tidechart"</code>', 'Marks the figure; the library wraps it in a 24 px pool, counts points, highs and lows, sets <code>data-water-state="ready"</code> and fills to 44%.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'tidechart\'</code>, <code>state: \'ready\'</code>, <code>points</code>, <code>highs</code>, <code>lows</code> and <code>percent: 0.44</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the tide chart has no state — it is display-only.'],
    ['<code>destroy()</code>', 'Removes the pool wrapper and restores the authored figure and attributes.'],
  ],

  a11y: [
    'The figure keeps its authored <code>aria-labelledby</code> caption relationship, so screen readers announce the chart title and read the <code>figcaption</code> summary; when the SVG is marked <code>aria-hidden</code> the numbers are repeated in text, and if you prefer an image description give the SVG <code>role="img"</code> and an <code>aria-label</code> instead.',
    'The caption repeats the high and low readings in words, so line shape and colour are never the sole carrier of meaning.',
    'Display-only: no tab stop, no focus ring, no hover lens and no motion; nothing animates, so reduced motion needs no special case.',
    'The 44% fill and 64% ink scrim keep the title, caption and stroke legible at or above 4.5:1 text contrast in all eight themes, and the stroke uses the theme highlight token.',
    'Destroy removes the pool wrapper and restores every authored attribute exactly.',
  ],
};
