export default {
  live: `<h3 class="kit-card__title" id="wave-divider-card-title">Wave divider</h3>
<div class="wf-wave" id="tide-wave" data-water="wave" role="img" aria-label="Three-layer swell over a 52% pool">
  <span class="wf-wave__caption">Three-layer swell</span>
</div>
<output class="kit-card__readout" id="wave-divider-readout" data-water-ui>READY · 3 LAYERS · 52% FILL</output>
<p class="kit-card__hint" id="wave-divider-hint" data-water-ui>DISPLAY-ONLY · CSS LAYERS · REDUCED MOTION HOLDS THEM STILL</p>`,

  what: `<p>A display-only divider band drawn as three layered CSS water waves over a 52%-filled pool. On mount the library appends one decorative <code>span.wf-wave__stack</code> (<code>aria-hidden="true"</code>, <code>data-water-ui</code>) inside the host and fills it with three layers — <code>.wf-wave__layer--back</code>, <code>--mid</code> and <code>--front</code> — each a rounded swell tinted from the active theme's highlight, mid and base tokens. The layers sway slowly out of phase (<code>wf-wave-sway</code>, 6.5 s / 5.2 s / 4.4 s) and hold still under <code>prefers-reduced-motion: reduce</code>. Authored children such as <code>.wf-wave__caption</code> sit above the stack, so the wave reads as a labelled pause between sections. It has no hover lens, no focus target and no settable state.</p>`,

  useFor: [
    'A generous separator between page sections where the water material should carry the transition — a tide line, a chapter break, a footer crest.',
    'A decorative header or footer band with a caption or link text laid over the layered swell.',
  ],
  notFor: [
    'A labelled rule in a dense list — use Divider (59), which is shallow and quiet.',
    'A data chart of tide heights — use Tide chart (73), which plots a real SVG polyline with a text summary.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-wave" data-water="wave" role="img" aria-label="…"&gt;</code> with optional children (for example <code>&lt;span class="wf-wave__caption"&gt;</code>). The host becomes a full-width 24 px pool with a 112 px minimum height.' },
    { term: 'Layers', html: 'Mounting appends one <code>.wf-wave__stack</code> containing <code>.wf-wave__layer--back</code>, <code>--mid</code> and <code>--front</code>. The stack is <code>aria-hidden</code> and marked <code>data-water-ui</code>; authored content stays above it at <code>z-index: 1</code>. Fill is a constant <code>0.52</code>.' },
    { term: 'Motion &amp; reduced motion', html: 'Each layer drifts sideways and tilts by about 2.5% with its own duration and direction. Under <code>prefers-reduced-motion: reduce</code> the sway is disabled and the three layers stay in their resting shape.' },
    { term: 'Display-only', html: 'Wave divider is on the no-hover list: the pool never takes the hover lens. <code>setState</code> and <code>getState</code> throw — the fill is fixed at 52% and recolours with the active theme. The pool paints no ink scrim: the caption is light ink with a dark text-shadow over the water.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-wave" data-water="wave" role="img" aria-label="Three-layer swell">
  <span class="wf-wave__caption">Three-layer swell</span>
</div>`,
    },
    {
      label: 'Inspect the pool',
      code: `const wf = Waterflow.init({ root: '#page' });
const entry = wf.debug().controls.find((c) => c.kind === 'wave');

console.log(entry.state, entry.layers, entry.percent); // 'ready' 3 0.52
// The wave divider has no settable state.
wf.setState(wave, 'ready'); // throws Waterflow.setState: wave divider has no state — it is display-only`,
    },
  ],

  api: [
    ['<code>data-water="wave"</code>', 'Marks the host; the library wraps it in a 24 px pool, appends the three-layer stack, sets <code>data-water-state="ready"</code> and fills to 52%.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'wave\'</code>, <code>state: \'ready\'</code>, <code>layers: 3</code> and <code>percent: 0.52</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the wave divider has no state — it is display-only.'],
    ['<code>destroy()</code>', 'Removes the generated stack and the pool wrapper and restores the authored markup.'],
  ],

  a11y: [
    'The layered wave is decorative: the generated stack and every layer are <code>aria-hidden="true"</code>, and the caption is real author text. Give the host <code>role="img"</code> with an <code>aria-label</code> when the wave itself carries meaning, or leave your own role untouched.',
    'Display-only: no tab stop, no focus ring and no hover lens; nothing inside the band is interactive.',
    'Under <code>prefers-reduced-motion: reduce</code> the sway stops, leaving a still illustration rather than removing the divider.',
    'The caption is light ink with a dark text-shadow over the 52% fill (the pool paints no ink scrim), and the layers stay within the rounded pool so text never sits on a high-contrast edge.',
    'Destroy removes the stack element and restores authored attributes exactly, so a server-rendered or no-JavaScript page shows the plain host again.',
  ],
};
