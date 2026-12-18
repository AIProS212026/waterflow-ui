export default {
  live: `<div class="kit-progress-head">
  <div>
    <h3 class="kit-card__title" id="meter-card-title">Meter</h3>
    <label class="kit-card__label" id="salt-label" for="salt-meter">Salt level</label>
  </div>
  <output class="kit-progress-value" id="meter-value" data-water-ui for="salt-meter">68</output>
</div>
<meter id="salt-meter" min="0" max="100" low="35" high="70" optimum="85" value="68" data-water aria-labelledby="salt-label"></meter>
<div class="kit-progress-foot">
  <button type="button" class="kit-btn" id="meter-button">Raise +10</button>
  <span class="kit-card__hint" id="meter-zone" data-water-ui>ZONE · SUBOPTIMUM</span>
</div>`,

  what: `<p>A real <code>&lt;meter&gt;</code> whose native chrome is replaced by a water gauge. The fill and crest are tinted by zone: optimum teal, suboptimum amber, poor coral.</p>`,

  useFor: [
    'A scalar measurement inside a known range — salinity, disk usage, battery, score.',
    'Where the user benefits from seeing whether the reading is good, fair or poor at a glance.',
  ],
  notFor: [
    'Progress toward a goal — that is a Progress bar, which fills from zero.',
    'Values without a meaningful range or zones; show the number as text instead.',
  ],

  options: [
    { term: 'Attributes', html: '<code>min</code>, <code>max</code>, <code>low</code>, <code>high</code>, <code>optimum</code> and <code>value</code> follow the native HTML meter zone rules (<code>min</code> defaults to 0, <code>max</code> to 1). Name it with <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Hooks', html: '<code>--wf-fill</code> is <code>(value − min) / (max − min)</code> and <code>data-water-state</code> equals the zone: <code>optimum</code>, <code>suboptimum</code> or <code>poor</code>.' },
    { term: 'Updates', html: 'Change the <code>value</code> attribute, or call <code>setState(el, number)</code>; changes to the range attributes are observed too.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<meter data-water min="0" max="100" low="35" high="70" optimum="85"
       value="68" aria-label="Salt level"></meter>`,
    },
    {
      label: 'Update from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const meter = document.getElementById('salt-meter');

wf.setState(meter, 88);  // moves to 88, zone becomes 'optimum'
wf.getState(meter);      // 88

meter.addEventListener('waterflow:progress', (event) => {
  const { value, min, max, percent, zone, low, high, optimum } = event.detail;
  console.log(value, zone); // 88 'optimum'
});`,
    },
  ],

  api: [
    ['setState(target, number)', 'Sets the meter value (clamped to <code>min</code>–<code>max</code>) and moves the water.'],
    ['getState(target)', 'The current numeric value.'],
    ['waterflow:progress', 'Bubbles from the meter with <code>{ value, min, max, percent, zone, low, high, optimum }</code>.'],
  ],

  a11y: [
    'A real <code>&lt;meter&gt;</code>; browsers expose its value and zone semantics, and the library keeps <code>aria-valuetext</code> useful for custom styling.',
    'The zone is shown by colour <em>and</em> by the text readout beside it — never colour alone.',
    'Give it a visible label or <code>aria-label</code>; the number and unit should be visible next to the gauge.',
    'At least 44 px tall hit area and a visible focus ring when focusable.',
  ],
};
