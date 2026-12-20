export default {
  live: `<h3 class="kit-card__title" id="stat-tile-card-title">Stat tile</h3>
<article class="wf-stat" id="tide-stat" data-water="stat" data-water-level="positive" aria-labelledby="stat-label">
  <p class="wf-stat__label" id="stat-label">Mean tide height · December</p>
  <p class="wf-stat__value">2.41 m</p>
  <p class="wf-stat__delta">▲ 0.18 m vs November</p>
  <svg class="wf-stat__sparkline" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <polyline points="0,28 15,26 30,27 45,22 60,23 75,18 90,16 105,12 120,9"></polyline>
  </svg>
</article>
<output class="kit-card__readout" id="stat-readout" data-water-ui>POSITIVE · 60% FILL</output>
<p class="kit-card__hint" id="stat-hint" data-water-ui>POSITIVE, NEGATIVE OR NEUTRAL TINT · SETSTATE CHANGES THE LEVEL</p>`,

  what: `<p>A KPI tile floating in its own water pool: a small uppercase label, a large value, a delta line and an optional sparkline. The host element — typically an <code>&lt;article&gt;</code> — carries <code>data-water="stat"</code> and <code>data-water-level="positive" | "negative" | "neutral"</code>. When no level is authored, the library derives one from the delta text: a leading <code>+</code>, <code>↑</code> or <code>▲</code> reads positive, a leading <code>-</code>, <code>−</code>, <code>↓</code> or <code>▼</code> reads negative, anything else is neutral. On mount it mirrors the level to <code>data-water-state</code> on the control and pool, applies the level fill — 60% positive, 58% negative, 54% neutral — maps the level to a shader zone and tints the delta, sparkline stroke and CSS fill gradient. A MutationObserver watches <code>data-water-level</code>, so author-side attribute changes re-tint the tile. The stat tile is display-only: it never takes hover water, focus or a tab stop from its host.</p>`,

  useFor: [
    'Dashboard headline numbers — revenue, temperature, readings — that want one consistent positive, negative or neutral signal.',
    'Compact KPI cards where a value, a delta and a small trend line should share the pool material and active theme.',
  ],
  notFor: [
    'An editable value or a gauge against thresholds — use Meter (10) or a field component.',
    'A fixed reading with no level — use Card (19).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;article class="wf-stat" data-water="stat" data-water-level="positive" aria-labelledby="stat-label"&gt;</code> with <code>.wf-stat__label</code>, <code>.wf-stat__value</code>, <code>.wf-stat__delta</code> and optionally an <code>svg.wf-stat__sparkline</code> holding a <code>polyline</code> or <code>path</code>.' },
    { term: 'Levels &amp; fills', html: '<code>positive</code> 60% (zone 1, green delta and sparkline), <code>negative</code> 58% (zone 2, coral delta and sparkline) and <code>neutral</code> 54% (zone 0, theme highlight). Without <code>data-water-level</code>, the level is derived from a leading <code>+</code>/<code>▲</code>/<code>↑</code> or <code>-</code>/<code>▼</code>/<code>↓</code> in the delta text; unknown values normalize to <code>neutral</code>.' },
    { term: 'Display-only', html: 'Stat tile is on the display-only list: it gets no hover lens and no focus target. Only the pool, scrim, fill and level tints are library-owned; the label, value, delta and sparkline stay authored HTML/SVG.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state, level, percent, zone, source }</code> bubbles from the control when the level changes. <code>Waterflow.setState(stat, \'positive\' | \'negative\' | \'neutral\')</code>; <code>getState</code> returns the current level. Invalid input throws <code>Waterflow.setState: unknown stat level "…"</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<article class="wf-stat" data-water="stat" data-water-level="positive" aria-labelledby="stat-label">
  <p class="wf-stat__label" id="stat-label">Mean tide height · December</p>
  <p class="wf-stat__value">2.41 m</p>
  <p class="wf-stat__delta">▲ 0.18 m vs November</p>
  <svg class="wf-stat__sparkline" viewBox="0 0 120 36" aria-hidden="true" focusable="false">
    <polyline points="0,28 15,26 30,27 45,22 60,23 75,18 90,16 105,12 120,9"></polyline>
  </svg>
</article>`,
    },
    {
      label: 'Set the level &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const stat = document.querySelector('[data-water="stat"]');

stat.addEventListener('waterflow:state', (event) => {
  const { level, percent, zone } = event.detail;
  console.log(level, percent, zone); // 'negative' 0.58 2
});

wf.setState(stat, 'negative'); // coral delta and sparkline, 58% fill
wf.getState(stat);             // 'negative'
wf.setState(stat, 'neutral');  // theme highlight, 54% fill`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'positive\' | \'negative\' | \'neutral\', level, percent, zone, source }</code> bubbles from the control when setState or an attribute mutation changes the level.'],
    ['<code>Waterflow.setState(stat, level)</code>', 'One of <code>\'positive\'</code>, <code>\'negative\'</code> or <code>\'neutral\'</code>. Any other value throws <code>Waterflow.setState: unknown stat level "…"</code>.'],
    ['<code>Waterflow.getState(stat)</code>', 'The current level string, defaulting to <code>\'neutral\'</code> when no level can be derived.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'stat\'</code>, <code>state</code>, <code>level</code>, <code>percent</code>, <code>zone</code> and <code>focus</code>; the pool entry reports its fill and zone.'],
  ],

  a11y: [
    'The tile keeps its authored <code>&lt;article&gt;</code> and <code>aria-labelledby</code> relationship, so assistive tech hears the label, value and delta in reading order.',
    'Level is never signalled by colour alone: the delta text carries its own sign and words (+ / ▲ and "vs November"), while the green or coral tint is reinforcement.',
    'The sparkline is decorative and marked <code>aria-hidden="true"</code> with <code>focusable="false"</code>; put any number the chart stands for in the value or body text.',
    'Stat tile is display-only and never enters the tab order or takes focus; the 24 px pool with a 66% ink scrim keeps the label, value and delta at or above 4.5:1 across all eight themes.',
    'Under <code>prefers-reduced-motion: reduce</code> the sparkline and fill transitions are removed. Destroy restores authored <code>data-water-level</code> and <code>data-water-state</code> attributes exactly.',
  ],
};
