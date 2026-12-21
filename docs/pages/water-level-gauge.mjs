export default {
  live: `<h3 class="kit-card__title" id="water-level-gauge-card-title">Water-level gauge</h3>
<div class="wf-gauge" id="tide-gauge" data-water="gauge" data-water-value="62" data-water-min="0" data-water-max="100" data-water-low="30" data-water-high="70" aria-label="Reservoir level">
  <span class="wf-gauge__label">Reservoir</span>
  <span class="wf-gauge__zone">normal</span>
</div>
<output class="kit-card__readout" id="water-level-gauge-readout" data-water-ui>NORMAL · 62 / 100 · 62%</output>
<p class="kit-card__hint" id="water-level-gauge-hint" data-water-ui>LOW BELOW 30 · HIGH ABOVE 70 · SETSTATE TAKES A NUMBER</p>`,

  what: `<p>A live level readout drawn as a vertical water gauge. The host — typically a <code>&lt;div class="wf-gauge" data-water="gauge"&gt;</code> — carries its range in <code>data-water-min</code>, <code>data-water-max</code>, <code>data-water-low</code>, <code>data-water-high</code> and its current reading in <code>data-water-value</code>. On mount the library sets <code>role="meter"</code>, defaults <code>aria-label</code> to "Water level" when no name is authored, mirrors the range into <code>aria-valuemin</code> / <code>aria-valuemax</code>, appends a decorative track with five ticks and a percent readout to the pool, and tints the fill and pool by zone: <code>low</code> below the low mark, <code>normal</code> between the marks, <code>high</code> above the high mark. <code>aria-valuenow</code> carries the value and <code>aria-valuetext</code> spells it out ("62 of 100 · normal"). <code>setState(gauge, number)</code> drives a new reading; the fill spans the pool from 0 to 100% as the value runs from min to max.</p>`,

  useFor: [
    'A tank, reservoir, queue depth or any single bounded reading that should look like a glass gauge with zone marks.',
    'Dashboards where a number needs a zone quickly — low, normal, high — and screen readers need a proper <code>role="meter"</code> with <code>aria-valuetext</code>.',
  ],
  notFor: [
    'A task that has a start and an end — use Progress (05) or Progress ring (49).',
    'A native form control submitted with a form — use the real <code>&lt;meter&gt;</code> component, Meter (10).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-gauge" data-water="gauge" data-water-value="62" data-water-min="0" data-water-max="100" data-water-low="30" data-water-high="70" aria-label="Reservoir level"&gt;</code> with optional children such as <code>.wf-gauge__label</code> and <code>.wf-gauge__zone</code>. Defaults: min <code>0</code>, max <code>100</code> (a max not above min becomes min + 100), low at 25% of the span, high at 75%, value at the midpoint; values are clamped to min/max and low/high are clamped so <code>low ≤ high</code>.' },
    { term: 'Zones &amp; attributes', html: '<code>data-water-state</code> and <code>data-water-level</code> are <code>low</code>, <code>normal</code> or <code>high</code>; <code>aria-valuenow</code> is the value and <code>aria-valuetext</code> reads <code>"value of max · zone"</code>. Fill = <code>(value − min) / (max − min)</code>, so 62 on 0–100 fills 62%. The library sets <code>role="meter"</code> and only writes <code>aria-label</code> when neither <code>aria-label</code> nor <code>aria-labelledby</code> exists.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state: zone, zone, value, min, max, low, high, percent, source }</code> bubbles from the host when the value or zone changes via <code>setState</code>. <code>setState(gauge, 80)</code>; <code>getState(gauge)</code> returns the current numeric value (<code>0</code> before mount).' },
    { term: 'Rendering', html: 'The generated <code>.wf-gauge__track</code> (with five <code>.wf-gauge__tick</code> marks) and <code>.wf-gauge__readout</code> are decorative (<code>aria-hidden</code>, <code>data-water-ui</code>) and sit on the pool; the readout prints the rounded percent. The host paints no ink scrim: the label and zone are light ink with a dark text-shadow over the water, and the zone sits in a dark pill.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-gauge" data-water="gauge"
     data-water-value="62" data-water-min="0" data-water-max="100"
     data-water-low="30" data-water-high="70" aria-label="Reservoir level">
  <span class="wf-gauge__label">Reservoir</span>
  <span class="wf-gauge__zone">normal</span>
</div>`,
    },
    {
      label: 'Set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const gauge = document.getElementById('tide-gauge');

wf.setState(gauge, 80);  // high zone -> aria-valuenow 80, state high
wf.getState(gauge);      // 80

gauge.addEventListener('waterflow:state', (event) => {
  const { state, value, min, max, low, high, percent } = event.detail;
  console.log(state, value, min, max, low, high, percent);
});`,
    },
  ],

  api: [
    ['<code>setState(gauge, number)</code>', 'Clamps the number to the authored min/max, recomputes the zone and fill, updates <code>aria-valuenow</code> / <code>aria-valuetext</code> and the percent readout, and emits <code>waterflow:state</code>. A non-number throws <code>Waterflow.setState: water-level gauge state must be a number</code>.'],
    ['<code>getState(gauge)</code>', 'The current numeric value.'],
    ['<code>waterflow:state</code>', '<code>{ state, zone, value, min, max, low, high, percent, source }</code> bubbles from the gauge when the value or zone changes via the API.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'gauge\'</code>, <code>state</code>, <code>zone</code>, <code>value</code>, <code>min</code>, <code>max</code>, <code>low</code>, <code>high</code> and <code>percent</code>.'],
  ],

  a11y: [
    'The host is exposed as <code>role="meter"</code> with <code>aria-valuemin</code>, <code>aria-valuemax</code>, <code>aria-valuenow</code> and a spoken <code>aria-valuetext</code> ("62 of 100 · normal"); name it with <code>aria-label</code> or <code>aria-labelledby</code> — the library only supplies a default label when none exists.',
    'The generated track, ticks and percent readout are <code>aria-hidden="true"</code> so screen readers hear one clean value instead of duplicate decoration.',
    'The zone is carried in text (<code>data-water-state</code> and <code>aria-valuetext</code>) as well as tint, never colour alone.',
    'Display-only for pointer and keyboard: it never enters the tab order, has no focus ring and is on the no-hover list; update it from script or a form event.',
    'Light label text with a dark text-shadow and the zone\'s dark pill keep label and zone text readable in all eight themes (the pool paints no ink scrim), and Destroy removes the track and readout and restores every authored attribute including <code>role</code> and <code>aria-*</code>.',
  ],
};
