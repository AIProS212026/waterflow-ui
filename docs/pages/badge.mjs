export default {
  live: `<h3 class="kit-card__title" id="badge-card-title">Badge</h3>
<div class="kit-badge-row">
  <span class="kit-badge" id="tide-badge" data-water="badge" data-water-level="high">Spring tide</span>
  <button type="button" class="kit-btn" id="badge-button">Cycle level</button>
</div>
<output class="kit-card__readout" id="badge-readout" data-water-ui>HIGH · 84% · LEVEL SETTABLE</output>
<p class="kit-card__hint" data-water-ui>DISPLAY-ONLY · LOW / MID / HIGH SETS THE POOL</p>`,

  what: `<p>A small text label sitting in a shallow water pill. Its level is a settable word — <code>low</code>, <code>mid</code> or <code>high</code> — which raises the pool from 32% to 56% to 84%. It is not a button: the badge keeps its text semantics and is not focusable, while the level can change through <code>data-water-level</code> or <code>setState</code>.</p>`,

  useFor: [
    'Compact status words on cards, rows and headings — "Spring tide", "Calm", "Low risk" — where a little more hierarchy than plain text helps.',
    'Anywhere the label text already states the level and the water gives it a quick visual weight.',
  ],
  notFor: [
    'Actions or filters — use a Button, Toggle group (13) or Checkbox (11); a badge is display-only.',
    'Live announcements — use a Toast (06) or a polite live region; the badge never steals focus and fires no event on mount.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;span data-water="badge" data-water-level="low | mid | high"&gt;Spring tide&lt;/span&gt;</code>. Any element carrying the explicit <code>data-water="badge"</code> becomes a Badge; the level is read case-insensitively from <code>data-water-level</code> and anything unrecognised falls back to <code>mid</code>. Give it visible text (or an accessible name) as usual.' },
    { term: 'Hooks', html: '<code>--wf-fill</code> is <code>0.32</code> for <code>low</code>, <code>0.56</code> for <code>mid</code> and <code>0.84</code> for <code>high</code>. <code>data-water-state</code> is set to the level on the badge and its pool. The pill is at least 32 px tall with a 56% ink scrim behind light text.' },
    { term: 'Level changes', html: 'Change <code>data-water-level</code> on the element and a MutationObserver updates the pool; or call <code>setState(badge, \'low\' | \'mid\' | \'high\')</code>. Only a real change emits <code>waterflow:state</code> with <code>{ state, level, percent }</code>, so the initial mount is silent.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<span data-water="badge" data-water-level="low">Neap</span>
<span data-water="badge" data-water-level="mid">Mean</span>
<span data-water="badge" data-water-level="high">Spring tide</span>`,
    },
    {
      label: 'Set the level from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const badge = document.getElementById('tide-badge');

wf.setState(badge, 'mid');   // 'low' | 'mid' | 'high'
wf.getState(badge);          // 'mid'

badge.addEventListener('waterflow:state', (event) => {
  const { level, percent } = event.detail;
  console.log(level, percent); // 'mid', 0.56
});`,
    },
  ],

  api: [
    ['setState(badge, level)', 'Sets the level to <code>low</code>, <code>mid</code> or <code>high</code> and animates the pool; any other value throws <code>Waterflow.setState: unknown badge level</code>.'],
    ['getState(badge)', 'The current level string: <code>\'low\'</code>, <code>\'mid\'</code> or <code>\'high\'</code>.'],
    ['data-water-level', 'Reactive attribute — changing it updates the pool and emits <code>waterflow:state</code> when the level actually changes.'],
    ['waterflow:state', 'Bubbles from the badge with <code>{ state, level, percent }</code> on level changes (not on mount).'],
  ],

  a11y: [
    'The badge is real text in the document flow; screen readers read the label, and the water level is purely decorative.',
    'The level is never communicated by colour or water height alone — the visible words name it (the colour and fill reinforce it).',
    'It is not focusable and has no keyboard interaction, because it is not a control; if it must be interactive, use a Button or a link.',
    'The 32 px pill is intentionally below the 44 px touch-target minimum to stay visually small; never use a Badge as a tap target.',
    'Fresh level changes are not announced as a live region; if a change matters, say it in text or use a Toast.',
    'Light text sits on the dark tinted pool over a 64% ink scrim, at or above 4.5:1 in every theme.',
    'Without JavaScript the label is plain visible text in its authored colour.',
  ],
};
