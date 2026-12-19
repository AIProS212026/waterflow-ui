export default {
  live: `<h3 class="kit-card__title" id="card-card-title">Card</h3>
<article class="kit-card-sample" id="tide-card" data-water="card" aria-labelledby="tide-card-heading">
  <h4 class="kit-card-sample__title" id="tide-card-heading">Spring tide window</h4>
  <p class="kit-card-sample__copy">The lower reef clears at dawn. Best window: 06:10 to 08:40, swell under one metre.</p>
  <a class="kit-card-sample__link" href="/docs/table/">See the tide table</a>
</article>
<output class="kit-card__readout" id="card-readout" data-water-ui>DISPLAY ONLY · FILL 44%</output>
<p class="kit-card__hint" data-water-ui>READ-ONLY SURFACE · NO STATE, NO CONTROLS</p>`,

  what: `<p>A display-only rounded reading panel floating in a 44% pool. Put ordinary headings, paragraphs and links inside — the Card preserves their real semantics (an <code>&lt;article&gt;</code> stays an article, an <code>&lt;a&gt;</code> stays a link), scrims the text for contrast and gives links 44 px touch targets and a visible focus ring. It has no state and fires no events.</p>`,

  useFor: [
    'Grouping a short piece of reading content — a summary, a note, a highlighted fact — directly on the page.',
    'Surfaces that should feel like a quiet raised sheet of water without becoming a control or a form field.',
  ],
  notFor: [
    'Anything interactive as a whole — a Card cannot be clicked or focused; place real Buttons or links inside.',
    'Dense navigation or grids of many links — use plain lists or the site index patterns.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;article data-water="card"&gt;…&lt;/article&gt;</code> (any element with the explicit <code>data-water="card"</code> works). Headings, paragraphs and links inside keep their native tags; add <code>aria-labelledby</code> to name the article from its heading.' },
    { term: 'Hooks', html: '<code>--wf-fill</code> is a constant <code>0.44</code>; <code>data-water-state</code> is <code>ready</code> on the card and its pool. The panel uses a 26 px radius, 24 px padding and a 62% ink scrim so light text stays legible over the water.' },
    { term: 'Content styling', html: 'Headings inside the pool render white and bold, paragraphs light with a soft text shadow, and links white and underlined at least 44 px tall. All of it can be overridden with ordinary CSS; the water only supplies the surface.' },
    { term: 'No state', html: 'Card is display-only: <code>setState</code> and <code>getState</code> throw <code>card has no state</code>, there are no <code>waterflow:*</code> events, and the pool never animates on its own beyond the pointer wake every pool receives.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<article data-water="card" aria-labelledby="tide-card-heading">
  <h2 id="tide-card-heading">Spring tide window</h2>
  <p>The lower reef clears at dawn. Best window: 06:10 to 08:40.</p>
  <a href="/docs/table/">See the tide table</a>
</article>`,
    },
    {
      label: 'Display-only',
      code: `const wf = Waterflow.init({ root: '#page' });
const card = document.getElementById('tide-card');

wf.setState(card, 'ready'); // throws: Waterflow.setState: card has no state — it is display-only
wf.getState(card);          // throws: Waterflow.getState: card has no state — it is display-only`,
    },
  ],

  api: [
    ['setState(card, …)', 'Not supported — throws <code>Waterflow.setState: card has no state — it is display-only</code>.'],
    ['getState(card)', 'Not supported — throws the matching <code>getState</code> error.'],
    ['debug() control entry', 'Exposes <code>{ kind: \'card\', state: \'ready\' }</code>; the pool entry carries the constant fill <code>0.44</code>.'],
  ],

  a11y: [
    'Real document semantics are kept: an <code>&lt;article&gt;</code> stays an article, headings stay in the heading outline and links stay real anchors.',
    'Links inside the card are at least 44 px tall with a 3 px <code>--wf-focus</code> outline and ink halo when focused via keyboard; the card itself is not in the tab order.',
    'Text is selectable and zoomable; nothing inside is hidden or replaced by generated layers.',
    'The scrim keeps light text over the pool at or above 4.5:1 in every theme and both renderers, measured against the worst pixel behind the text.',
    'The pool and its ripple are decorative; the card works as a plain article if the water never starts.',
    'Without JavaScript the card is ordinary authored HTML with its original colours.',
  ],
};
