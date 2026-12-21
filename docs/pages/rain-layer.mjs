export default {
  live: `<h3 class="kit-card__title" id="rain-layer-card-title">Rain layer</h3>
<div class="wf-rain" id="tide-rain" data-water="rain" data-water-drops="18" role="img" aria-label="Rain falling over the harbour">
  <span class="wf-rain__caption">Rain over the harbour</span>
</div>
<output class="kit-card__readout" id="rain-layer-readout" data-water-ui>FALLING · 18 DROPS · 50% FILL</output>
<p class="kit-card__hint" id="rain-layer-hint" data-water-ui>DISPLAY-ONLY · PAUSES OFF-SCREEN · REDUCED MOTION STOPS THE FALL</p>`,

  what: `<p>A display-only decorative rain sheet over a 50%-filled pool. On mount the library appends one decorative <code>span.wf-rain__sheet</code> (<code>aria-hidden="true"</code>, <code>data-water-ui</code>) holding <code>data-water-drops</code> generated <code>.wf-rain__drop</code> spans (18 by default, clamped 4–40). Each drop gets its own lane through <code>--wf-rain-x</code>, start offset through <code>--wf-rain-delay</code>, duration through <code>--wf-rain-dur</code> (0.9–2.3 s) and streak length through <code>--wf-rain-len</code> (10–23 px), then falls with <code>wf-rain-fall</code>. An <code>IntersectionObserver</code> on the pool pauses the rain whenever it leaves the viewport — <code>data-water-state</code> flips to <code>paused</code>, <code>data-water-paused="true"</code> is set and <code>waterflow:state</code> fires — and resumes as <code>falling</code> when it scrolls back in. Under <code>prefers-reduced-motion: reduce</code> the drops hold still.</p>`,

  useFor: [
    'An atmospheric header, hero band or footer strip where falling rain should sit over a water pool while the authored caption stays readable.',
    'Any decorative band that should stop animating when scrolled out of sight, saving frames on long pages.',
  ],
  notFor: [
    'A loading indicator — use Bubble loader (66) or Spinner (46).',
    'Interactive content or text that must stay crisp — the rain sheet is decoration; put interactive controls in their own pools.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-rain" data-water="rain" data-water-drops="18" role="img" aria-label="Rain over the harbour"&gt;</code> with optional children such as <code>&lt;span class="wf-rain__caption"&gt;</code>. The host becomes a full-width 24 px pool with a 156 px minimum height. Do not put <code>aria-hidden="true"</code> on the host if you author a visible caption — the library hides the caption’s ink for aria-hidden pools.' },
    { term: 'Drops', html: '<code>data-water-drops</code> sets how many drops are generated: default <code>18</code>, clamped <code>4</code>–<code>40</code>; a non-numeric value falls back to 18. Lanes repeat a 29-step pattern across the width, durations cycle 0.9 / 1.25 / 1.6 / 1.95 / 2.3 s and lengths 10–23 px; negative delays start the drops mid-fall.' },
    { term: 'Visibility &amp; motion', html: '<code>data-water-state</code> on the control and pool is <code>falling</code> or <code>paused</code>; a paused pool also carries <code>data-water-paused="true"</code> and its drops get <code>animation-play-state: paused</code>. An <code>IntersectionObserver</code> drives the pause from viewport visibility. Under <code>prefers-reduced-motion: reduce</code> the fall animation is removed, leaving still streaks.' },
    { term: 'Events &amp; display-only', html: '<code>waterflow:state { state: \'falling\' | \'paused\', paused, drops, percent, source }</code> bubbles from the host when the visibility-driven state flips. Rain is on the no-hover list; <code>setState</code> and <code>getState</code> throw because it is display-only.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-rain" data-water="rain" data-water-drops="18"
     role="img" aria-label="Rain falling over the harbour">
  <span class="wf-rain__caption">Rain over the harbour</span>
</div>`,
    },
    {
      label: 'Listen &amp; inspect',
      code: `const wf = Waterflow.init({ root: '#page' });
const rain = document.querySelector('[data-water="rain"]');

rain.addEventListener('waterflow:state', (event) => {
  const { state, paused, drops, percent, source } = event.detail;
  console.log(state, paused, drops, percent, source); // 'paused' | 'falling', 'visibility'
});

const entry = wf.debug().controls.find((c) => c.kind === 'rain');
console.log(entry.state, entry.paused, entry.drops, entry.percent); // 'falling' false 18 0.5`,
    },
  ],

  api: [
    ['<code>data-water-drops</code>', 'Number of generated drops, clamped 4–40 (default 18). Read once on mount.'],
    ['<code>waterflow:state</code>', '<code>{ state: \'falling\' | \'paused\', paused, drops, percent, source: \'visibility\' }</code> bubbles from the host when the pool enters or leaves the viewport.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'rain\'</code>, <code>state</code>, <code>paused</code>, <code>drops</code> and <code>percent: 0.5</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the rain layer has no state — it is display-only.'],
  ],

  a11y: [
    'The generated rain sheet and every drop are <code>aria-hidden="true"</code>; the host is decorative — give it <code>role="img"</code> with an <code>aria-label</code> when the scene carries meaning, or author a real text caption that stays in the accessibility tree.',
    'Display-only: no tab stop, no focus ring, no hover lens and no ARIA state changes; nothing inside the pool is interactive.',
    'The pool holds a 50% fill and paints no ink scrim: the caption is light ink with a dark text-shadow over the water.',
    'The rain pauses automatically when scrolled out of view via <code>IntersectionObserver</code>, and under <code>prefers-reduced-motion: reduce</code> the drops stop falling entirely.',
    'Destroy disconnects the observer, removes it from the instance observer list (so <code>debug().observers</code> returns to its previous count), removes the sheet and restores authored attributes.',
  ],
};
