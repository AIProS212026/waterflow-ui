export default {
  live: `<h3 class="kit-card__title" id="empty-card-title">Empty state</h3>
<p class="kit-card__label" id="empty-label">Empty state · no marks saved yet</p>
<div class="wf-empty" id="tide-empty" data-water="empty">
  <p class="wf-empty__title">No tide marks saved yet</p>
  <p class="wf-empty__body">Save a reading from the gauge and it will settle here with its height and time.</p>
  <a class="wf-empty__action" id="empty-action" href="#live-sample">Save a reading</a>
</div>
<output class="kit-card__readout" id="empty-readout" data-water-ui>READY · 24% FILL</output>
<p class="kit-card__hint" id="empty-hint" data-water-ui>ONE POOL, NO ILLUSTRATION · THE ACTION IS A REAL LINK · HOVER WATER RIDES THE BASIN</p>`,

  what: `<p>An illustration-free water basin with a headline, one line of body copy and a real action link or button. The host element carries <code>data-water="empty"</code> and the <code>wf-empty</code> class; its first <code>a[href]</code>, <code>button</code> or <code>[role="button"]</code> becomes the action target. On mount the library applies a low 24% fill and a 64% ink scrim on a 24 px rounded pool, reflects <code>data-water-state="ready"</code> on the control and pool, and in WebGL draws slow concentric basin rings under the copy. Hovering or focusing the action moves the pool's focus row over it and settles the lens back to the centre on pointer leave. The action stays an ordinary link or button — the library never intercepts it, so navigation and your own click handlers work normally.</p>`,

  useFor: [
    'An empty list, inbox, search result or dashboard section that needs a way out, not just an apology.',
    'Places where the empty moment should stay on the water material instead of switching to a flat grey panel.',
  ],
  notFor: [
    'A loading placeholder while the content is still on its way — use Skeleton loader (45).',
    'An error that needs a dismiss or severity level — use Alert banner (44).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-empty" data-water="empty"&gt;</code> with <code>.wf-empty__title</code>, <code>.wf-empty__body</code> and one real <code>a.wf-empty__action</code> or <code>button.wf-empty__action</code>. The first link, button or <code>[role="button"]</code> inside the control is treated as the action.' },
    { term: 'Fill &amp; rendering', html: 'A fixed 24% fill with a 64% ink scrim on a 24 px radius, so the centred copy keeps white-on-water contrast. The shader draws faint basin rings (kind 47); the CSS fallback paints the same low pool.' },
    { term: 'Hover water', html: 'Empty state is hoverable: pointer movement feeds the shared hover lens and the pool focus follows the action link or button on <code>pointerover</code>, <code>focusin</code> and resets to the centre on <code>pointerleave</code>.' },
    { term: 'State &amp; API', html: 'There is no state: <code>Waterflow.setState(empty, …)</code> throws <code>Waterflow.setState: empty state has no state — use its action</code> and <code>getState</code> throws the matching error. Read the action element from your own DOM; <code>debug()</code> reports <code>state: \'ready\'</code>, <code>percent: 0.24</code> and <code>focus</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-empty" data-water="empty">
  <p class="wf-empty__title">No tide marks saved yet</p>
  <p class="wf-empty__body">Save a reading from the gauge and it will settle here.</p>
  <a class="wf-empty__action" href="/readings/new">Save a reading</a>
</div>`,
    },
    {
      label: 'Read &amp; debug',
      code: `const wf = Waterflow.init({ root: '#page' });
const entry = wf.debug().controls.find((c) => c.kind === 'empty');

console.log(entry.state);   // 'ready'
console.log(entry.percent); // 0.24

wf.setState(empty, 'ready'); // throws: empty state has no state — use its action`,
    },
  ],

  api: [
    ['<code>Waterflow.setState(empty, …)</code>', 'Always throws <code>Waterflow.setState: empty state has no state — use its action</code>.'],
    ['<code>Waterflow.getState(empty)</code>', 'Always throws; the empty state has nothing to read back.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'empty\'</code>, <code>state: \'ready\'</code>, <code>percent: 0.24</code> and <code>focus</code>; the pool entry reports the 0.24 fill.'],
  ],

  a11y: [
    'The headline and body are ordinary paragraphs in reading order; the action is a real link or button with its own accessible name and never a click-handled div.',
    'Hovering or focusing the action only moves the decorative water lens — the action keeps its native keyboard behaviour, focus ring and activation keys.',
    'The action takes a 3 px <code>--wf-focus</code> outline with an ink halo on keyboard focus; the pool is 24 px rounded with a 64% ink scrim so copy stays at or above 4.5:1 in every theme.',
    'No live region is created: announcing an empty state is the surrounding page\'s job, so the component does not double-speak it.',
    'Destroy removes the pool wrapper, surface and fill spans and restores authored <code>data-water-state</code> attributes exactly; the action element is untouched.',
  ],
};
