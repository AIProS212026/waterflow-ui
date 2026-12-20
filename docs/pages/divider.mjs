export default {
  live: `<h3 class="kit-card__title" id="divider-card-title">Divider</h3>
<div class="wf-divider" id="tide-divider" role="separator" aria-orientation="horizontal" aria-label="Next high tide at 14:32" data-water="divider">
  <span class="wf-divider__label">Next high tide · 14:32</span>
</div>
<output class="kit-card__readout" id="divider-readout" data-water-ui>READY · 56% FILL</output>
<p class="kit-card__hint" id="divider-hint" data-water-ui>DISPLAY-ONLY · ROLE=SEPARATOR · 56% FILL</p>`,

  what: `<p>A separator drawn as a shallow water pill. The host — <code>&lt;div class="wf-divider" role="separator" data-water="divider"&gt;</code> — is wrapped in a 56 px-tall rounded pool that settles at 56% fill, with the water surface itself acting as the rule. An optional <code>.wf-divider__label</code> child (for example "Next high tide · 14:32") sits centred between two fading highlight lines; when no label is authored the rule reads as a plain water band. The library reads the label from <code>aria-label</code> or the label element for diagnostics, mirrors <code>data-water-state="ready"</code> on the control and pool, and leaves the divider on the display-only list — no hover lens, no focus target, no state setters.</p>`,

  useFor: [
    'Breaking a long page or panel into chapters while keeping the water material continuous instead of dropping to a flat hairline.',
    'A labelled pause between two related readings — "Next high tide · 14:32", "Yesterday", "Section two" — where the label itself is useful context.',
  ],
  notFor: [
    'A draggable resize handle between panels — use Resizable split panels (61), whose separator is focusable and reports <code>aria-valuenow</code>.',
    'A purely cosmetic 1 px rule inside dense text where water would distract — a plain CSS border is lighter.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-divider" role="separator" data-water="divider"&gt;</code>; give it an <code>aria-orientation="horizontal"</code> and either an <code>aria-label</code> or a <code>&lt;span class="wf-divider__label"&gt;</code> child. The host becomes a 100%-wide pill with a 999 px radius and a 56 px minimum height.' },
    { term: 'Label', html: 'The label pill sits on a 44% ink tint above the pool and uses an uppercase 12 px weight-700 face. Both the label text and <code>aria-label</code> are read into the control diagnostics as <code>label</code>; keep them saying the same thing.' },
    { term: 'Display-only', html: 'Divider is on the no-hover list: the pool never takes the hover lens. <code>setState</code> and <code>getState</code> throw — the fill is fixed at 56% and recolours with the active theme.' },
    { term: 'Scrim &amp; themes', html: 'A 62% ink scrim keeps the label at or above 4.5:1 across all eight themes. Change <code>data-water-theme</code> on the root and the surface, fill, scrim and highlight lines follow without re-mounting.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-divider" role="separator" aria-orientation="horizontal"
     aria-label="Next high tide at 14:32" data-water="divider">
  <span class="wf-divider__label">Next high tide · 14:32</span>
</div>`,
    },
    {
      label: 'Inspect the pool',
      code: `const wf = Waterflow.init({ root: '#page' });
const divider = document.querySelector('[data-water="divider"]');

const info = wf.debug().controls.find((c) => c.kind === 'divider');
console.log(info.state, info.label, info.percent); // 'ready' 'Next high tide at 14:32' 0.56`,
    },
  ],

  api: [
    ['<code>data-water="divider"</code>', 'Marks the separator; the library wraps it in a 999 px pool, sets <code>data-water-state="ready"</code> and fills to 56%.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'divider\'</code>, <code>state: \'ready\'</code>, <code>label</code> and <code>percent: 0.56</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the divider has no state — it is display-only.'],
    ['<code>destroy()</code>', 'Removes the pool wrapper and restores the authored divider markup and attributes.'],
  ],

  a11y: [
    'The host keeps <code>role="separator"</code> with <code>aria-orientation="horizontal"</code>; when a label is present it is exposed through <code>aria-label</code> so assistive tech announces what the break stands for.',
    'The label is real text in the page, not an image or pseudo-element, so it scales with text zoom and is read in document order.',
    'Display-only: no tab stop, no hover lens, no motion. Both the 56% fill and the 62% ink scrim keep the label at 4.5:1 or better in every theme.',
    'If the divider is purely decorative, author <code>role="presentation"</code> yourself; the library still paints the pool but leaves your role untouched.',
  ],
};
