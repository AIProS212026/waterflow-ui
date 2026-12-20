export default {
  live: `<h3 class="kit-card__title" id="avatar-card-title">Avatar</h3>
<p class="kit-card__label" id="avatar-label">Mira Chen · online</p>
<div class="wf-avatar" id="tide-avatar" data-water="avatar" data-water-level="online" role="img" aria-label="Mira Chen">
  <span class="wf-avatar__initials" aria-hidden="true">MC</span>
  <span class="wf-avatar__presence" aria-hidden="true"></span>
</div>
<output class="kit-card__readout" id="avatar-readout" data-water-ui>ONLINE · 70% FILL</output>
<p class="kit-card__hint" id="avatar-hint" data-water-ui>PRESENCE DOT: ONLINE, AWAY OR OFFLINE · SETSTATE CHANGES THE LEVEL</p>`,

  what: `<p>A 56 px circular water pool holding initials or a photo, with a small presence dot pinned to its lower-right edge. The host element carries <code>data-water="avatar"</code> and an optional <code>data-water-level</code> of <code>online</code>, <code>away</code> or <code>offline</code> (unknown or missing values normalize to <code>offline</code>). On mount the library mirrors the level into <code>data-water-state</code> on the control and pool, sets the fill to 70%, 48% or 28%, tints the presence dot through CSS and maps the level to a shader zone. A MutationObserver watches <code>data-water-level</code>, so changing the attribute re-applies the fill, dot colour and shader presence ring. The avatar is display-only: it never takes hover water, focus or a tab stop from its host element, and the image or initials inside stay authored markup.</p>`,

  useFor: [
    'People or account chips in a header, comment, table or message list where presence is useful at a glance.',
    'Anywhere an initials-or-photo circle should share the library\'s pool material and theme.',
  ],
  notFor: [
    'An interactive profile trigger — wrap or pair the avatar with your own real button or link.',
    'A status badge with a numeric count — use Badge (18) or a Stat tile (54) for a headline number.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-avatar" data-water="avatar" data-water-level="online"&gt;</code> containing <code>span.wf-avatar__initials</code> or an <code>&lt;img&gt;</code>, plus a decorative <code>span.wf-avatar__presence</code> (<code>aria-hidden="true"</code>). Give the host an accessible name with <code>role="img"</code> and <code>aria-label</code>.' },
    { term: 'Levels &amp; fills', html: '<code>online</code> 70% (zone 2, green dot), <code>away</code> 48% (zone 1, amber dot) and <code>offline</code> 28% (zone 0, grey dot). The level is reflected to <code>data-water-state</code> on the control and pool; CSS colours the dot while the shader draws a presence ring.' },
    { term: 'Display-only', html: 'Avatar is on the display-only list: it gets no hover lens, no focus target and no pointer tracking. Only the 56 px pool, scrim and presence dot are library-owned.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state, level, percent, zone, source }</code> bubbles from the control when the level changes. <code>Waterflow.setState(avatar, \'online\' | \'away\' | \'offline\')</code>; <code>getState</code> returns the current level. Invalid input throws <code>Waterflow.setState: unknown avatar presence "…"</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-avatar" data-water="avatar" data-water-level="online" role="img" aria-label="Mira Chen">
  <span class="wf-avatar__initials" aria-hidden="true">MC</span>
  <span class="wf-avatar__presence" aria-hidden="true"></span>
</div>`,
    },
    {
      label: 'Set the presence level',
      code: `const wf = Waterflow.init({ root: '#page' });
const avatar = document.querySelector('[data-water="avatar"]');

avatar.addEventListener('waterflow:state', (event) => {
  const { level, percent, zone } = event.detail;
  console.log(level, percent, zone); // 'away' 0.48 1
});

wf.setState(avatar, 'away');    // fill 48%, amber dot, zone 1
wf.getState(avatar);            // 'away'
wf.setState(avatar, 'offline'); // fill 28%, grey dot, zone 0`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'online\' | \'away\' | \'offline\', level, percent, zone, source }</code> bubbles from the control when setState or an attribute mutation changes the level.'],
    ['<code>Waterflow.setState(avatar, level)</code>', 'One of <code>\'online\'</code>, <code>\'away\'</code> or <code>\'offline\'</code>. Any other value throws <code>Waterflow.setState: unknown avatar presence "…"</code>.'],
    ['<code>Waterflow.getState(avatar)</code>', 'The current level string, defaulting to <code>\'offline\'</code> when the control has no level yet.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'avatar\'</code>, <code>state</code>, <code>level</code>, <code>percent</code>, <code>zone</code> and <code>focus</code>; the pool entry reports its fill and zone.'],
  ],

  a11y: [
    'The host keeps its authored <code>role="img"</code> and <code>aria-label</code>; initials are <code>aria-hidden</code> decoration so screen readers hear the name once, not the letters.',
    'The presence dot is decorative and <code>aria-hidden</code>; presence is exposed to assistive tech through the level event and readout. If presence is essential, render it as visible text beside the avatar as the sample does.',
    'Avatar is display-only and never enters the tab order or takes focus; keep any surrounding profile action on a real button or link.',
    'The 56 px pool keeps a 60% ink scrim behind white initials at or above 4.5:1 across the presets, and the presence dot has a 2 px deep-water border so it stays visible over any fill.',
    'Under <code>prefers-reduced-motion: reduce</code> the presence dot colour changes without a transition. Destroy restores authored <code>data-water-level</code> and <code>data-water-state</code> attributes exactly.',
  ],
};
