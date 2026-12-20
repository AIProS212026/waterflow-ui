export default {
  live: `<h3 class="kit-card__title" id="imagezoom-card-title">Image with zoom</h3>
<figure class="wf-imagezoom" id="tide-imagezoom" data-water="imagezoom" aria-labelledby="imagezoom-label">
  <button type="button" class="wf-imagezoom__trigger" aria-label="Zoom image: stylised reef chart with a pale sun over teal water">
    <img class="wf-imagezoom__thumb" src="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20640%20360'%3E%3Crect%20width='640'%20height='360'%20fill='%230c8b96'/%3E%3Cpath%20d='M0%20230%20Q160%20190%20320%20230%20T640%20230%20V360%20H0Z'%20fill='%2304505f'/%3E%3Cpath%20d='M0%20270%20Q160%20235%20320%20270%20T640%20270%20V360%20H0Z'%20fill='%23072a31'%20opacity='0.55'/%3E%3Ccircle%20cx='510'%20cy='90'%20r='42'%20fill='%23b8fff4'/%3E%3Ccircle%20cx='150'%20cy='120'%20r='10'%20fill='%23ffd166'/%3E%3Ccircle%20cx='220'%20cy='150'%20r='7'%20fill='%23ff6238'/%3E%3Ccircle%20cx='300'%20cy='110'%20r='12'%20fill='%239ef2e8'/%3E%3Cpath%20d='M120%20320%20L320%20260%20L520%20320'%20fill='none'%20stroke='%23b8fff4'%20stroke-width='4'%20stroke-dasharray='10%2012'/%3E%3C/svg%3E" alt="Stylised reef chart: pale sun over teal water with buoys, a dashed channel line and a deep foreground">
  </button>
  <figcaption class="wf-imagezoom__caption" id="imagezoom-label">Reef chart — open the viewer to zoom from 100% to 300%</figcaption>
</figure>
<output class="kit-card__readout" id="imagezoom-readout" data-water-ui>CLOSED · 42% FILL</output>
<p class="kit-card__hint" id="imagezoom-hint" data-water-ui>NATIVE MODAL VIEWER · ESCAPE CLOSES · FOCUS RETURNS TO THE TRIGGER</p>`,

  what: `<p>A real image inside a water frame with a click-to-zoom modal viewer. The host is a <code>&lt;figure class="wf-imagezoom" data-water="imagezoom"&gt;</code> holding a <code>.wf-imagezoom__trigger</code> button around the <code>&lt;img&gt;</code> (or just an image — the library wraps it in a generated button). On mount the trigger gains <code>aria-haspopup="dialog"</code> and <code>aria-expanded="false"</code>, and the pool settles at 42% fill in the closed state. Opening builds a native <code>&lt;dialog class="wf-imagezoom__dialog"&gt;</code> inside the pool and shows it with <code>showModal()</code>: a toolbar offers close, zoom out, reset, zoom in and a live scale label (100%–300% in 25% steps), while double-clicking the stage toggles 100% ↔ 200% and the mouse wheel nudges the zoom. Opening raises the fill to 88%, flips the trigger's <code>aria-expanded</code>, moves focus to the close button and emits <code>waterflow:state</code>; Escape, the close button or the API close it, return focus to the trigger and restore 42%.</p>`,

  useFor: [
    'A diagram, chart, product photo or map thumbnail that readers may want to inspect closely without leaving the page.',
    'Figures whose alt text already describes the image — the viewer reuses it for the full-size copy and names the dialog from the caption.',
  ],
  notFor: [
    'A full photo gallery with next/previous navigation — pair your own Carousel with this trigger, or use a dedicated lightbox library.',
    'Decorative art that carries no information — leave it as a plain image without <code>data-water</code>.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;figure class="wf-imagezoom" data-water="imagezoom" aria-labelledby="…"&gt;</code> with a <code>button.wf-imagezoom__trigger</code> wrapping an <code>&lt;img&gt;</code> (give the button an <code>aria-label</code> "Zoom image: …") and a <code>figcaption</code>. Without a button the library wraps the first <code>img</code> in a generated <code>.wf-imagezoom__trigger</code> with an aria-label built from the alt text.' },
    { term: 'Viewer toolbar', html: 'The modal dialog carries <code>.wf-imagezoom__close</code> ("×", focused on open), <code>−</code> (<code>.wf-imagezoom__out</code>), <code>Reset</code>, <code>+</code> (<code>.wf-imagezoom__in</code>) and a live <code>.wf-imagezoom__scale</code> readout. Zoom clamps between 100% and 300% in 25% steps; out disables at 100% and in at 300%. Double-click the stage toggles 200%, the wheel steps the zoom.' },
    { term: 'States &amp; events', html: '<code>data-water-state</code> on the figure and pool is <code>closed</code> (42% fill) or <code>open</code> (88% fill). <code>waterflow:state { state, open, percent, source }</code> bubbles on each transition; <code>source</code> is <code>\'click\'</code>, <code>\'close\'</code> (Escape, close button or native dialog close) or <code>\'api\'</code>.' },
    { term: 'API', html: '<code>Waterflow.setState(figure, true | false | \'open\' | \'closed\')</code> opens or closes the viewer; <code>getState</code> returns a boolean. The dialog is created lazily on first open and removed again on destroy, together with the generated trigger wrapper and attribute changes.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<figure class="wf-imagezoom" data-water="imagezoom" aria-labelledby="chart-caption">
  <button type="button" class="wf-imagezoom__trigger" aria-label="Zoom image: reef chart">
    <img class="wf-imagezoom__thumb" src="reef-chart.svg" alt="Reef chart: pale sun over teal water with buoys">
  </button>
  <figcaption class="wf-imagezoom__caption" id="chart-caption">Reef chart — open the viewer to zoom</figcaption>
</figure>`,
    },
    {
      label: 'Open, close &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const figure = document.querySelector('[data-water="imagezoom"]');

figure.addEventListener('waterflow:state', (event) => {
  const { state, open, percent, source } = event.detail;
  console.log(state, open, Math.round(percent * 100), source); // 'open' true 88 'click'
});

wf.setState(figure, 'open');  // same as the trigger click; focus moves to the close button
wf.setState(figure, false);   // closes and returns focus to the trigger
wf.getState(figure);          // false`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\', open, percent, source }</code> bubbles from the figure whenever the viewer opens or closes.'],
    ['<code>Waterflow.setState(figure, state)</code>', 'Boolean or <code>\'open\' | \'closed\'</code> (anything else throws). Opens or closes the native modal viewer.'],
    ['<code>Waterflow.getState(figure)</code>', 'Boolean: whether the viewer is open.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'imagezoom\'</code>, <code>open</code>, <code>state</code>, <code>percent</code> and <code>focus</code>.'],
    ['<code>destroy()</code>', 'Closes and removes the dialog, restores the trigger\'s <code>aria-haspopup</code>/<code>aria-expanded</code>, unwraps a generated trigger and restores the authored figure.'],
  ],

  a11y: [
    'The trigger is a real button with an explicit label ("Zoom image: …") and <code>aria-haspopup="dialog"</code>; <code>aria-expanded</code> tracks the open state so screen readers hear it change.',
    'The viewer is a native <code>&lt;dialog&gt;</code> opened with <code>showModal()</code>: the page behind is inert, Escape closes it, focus starts on the Close button and returns to the trigger when it closes.',
    'The full-size image keeps the authored <code>alt</code> text; the dialog\'s accessible name comes from the caption (or alt text), and the scale readout is a polite live region ("125%").',
    'Zoom controls are at least 44 × 44 px with visible focus rings; the zoom is not the only way to read the figure because the caption and alt text stay in the page.',
    'Under <code>prefers-reduced-motion: reduce</code> the hover scale and zoom transform transitions are removed; the dialog background is a solid dark ink mix for 4.5:1 contrast in every theme.',
  ],
};
