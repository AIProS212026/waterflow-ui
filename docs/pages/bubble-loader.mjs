export default {
  live: `<h3 class="kit-card__title" id="bubble-loader-card-title">Bubble loader</h3>
<div class="wf-bubbles" id="tide-bubbles" data-water="bubbles" data-water-count="7" role="status" aria-label="Loading tide report">
  <span>Loading tide report…</span>
</div>
<output class="kit-card__readout" id="bubble-loader-readout" data-water-ui>LOADING · 7 BUBBLES · 58% FILL</output>
<p class="kit-card__hint" id="bubble-loader-hint" data-water-ui>DISPLAY-ONLY · DATA-WATER-COUNT 3–14 · REDUCED MOTION STOPS THE RISE</p>`,

  what: `<p>A display-only loading pool where bubbles rise through a 58%-filled vessel. The host — <code>&lt;div class="wf-bubbles" data-water="bubbles" role="status" aria-label="Loading…"&gt;</code> — keeps its authored message as visible text. On mount the library appends one decorative <code>span.wf-bubbles__sheet</code> (<code>aria-hidden="true"</code>, <code>data-water-ui</code>) holding <code>data-water-count</code> generated <code>.wf-bubble</code> spans (7 by default, clamped 3–14). Each bubble gets its own lane position, size (6–17 px), delay and drift through the CSS custom properties <code>--wf-bubble-x</code>, <code>--wf-bubble-size</code>, <code>--wf-bubble-delay</code> and <code>--wf-bubble-drift</code>, then rises with <code>wf-bubble-rise</code> over 2.6 s. If the host has no <code>role</code> the library sets <code>role="status"</code>, and if it has no accessible name it writes <code>aria-label="Loading"</code>. Under <code>prefers-reduced-motion: reduce</code> the bubbles hold still. There is no hover lens, focus target or settable state.</p>`,

  useFor: [
    'A short indeterminate wait inside a card or panel where a still spinner feels too mechanical.',
    'A loading placeholder that should keep the pool material and share the active theme, with a real status message for assistive tech.',
  ],
  notFor: [
    'Measured progress with a known percentage — use Progress (05) or a Progress ring (49).',
    'Page-shaped loading skeletons — use Skeleton loader (45).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div class="wf-bubbles" data-water="bubbles" data-water-count="7" role="status" aria-label="Loading tide report"&gt;</code> containing your visible loading text. If <code>role</code> is absent it becomes <code>status</code>; if neither <code>aria-label</code> nor <code>aria-labelledby</code> is present it becomes <code>Loading</code>. The host is a rounded pool at a constant 58% fill.' },
    { term: 'Bubbles', html: '<code>data-water-count</code> sets how many bubbles are generated: default <code>7</code>, clamped to <code>3</code>–<code>14</code>; a non-numeric value falls back to 7. Each bubble is decorative (<code>aria-hidden</code>), 6–17 px wide, staggered up to 1.2 s and drifts ±4–13 px on the way up.' },
    { term: 'Motion &amp; reduced motion', html: 'Bubbles rise on <code>wf-bubble-rise</code> (2.6 s ease-in, infinite). Under <code>prefers-reduced-motion: reduce</code> the animation is removed and the bubbles rest in the pool.' },
    { term: 'Display-only', html: 'Bubble loader is on the no-hover list: the pool never takes the hover lens. <code>setState</code> and <code>getState</code> throw. The pool paints no ink scrim: the loading message is light ink with a dark text-shadow over the water.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-bubbles" data-water="bubbles" data-water-count="7"
     role="status" aria-label="Loading tide report">
  <span>Loading tide report…</span>
</div>`,
    },
    {
      label: 'Inspect the pool',
      code: `const wf = Waterflow.init({ root: '#page' });
const entry = wf.debug().controls.find((c) => c.kind === 'bubbles');

console.log(entry.state, entry.bubbles, entry.count, entry.percent);
// 'loading' 7 7 0.58

// The bubble loader has no settable state.
wf.setState(bubbles, 'ready'); // throws Waterflow.setState: bubble loader has no state — it is display-only`,
    },
  ],

  api: [
    ['<code>data-water-count</code>', 'Number of generated bubbles, clamped 3–14 (default 7). Read once on mount.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'bubbles\'</code>, <code>state: \'loading\'</code>, <code>bubbles</code>, <code>count</code> and <code>percent: 0.58</code>.'],
    ['<code>setState</code> / <code>getState</code>', 'Both throw: the bubble loader has no state — it is display-only.'],
    ['<code>destroy()</code>', 'Removes the generated bubble sheet and pool wrapper and restores authored attributes (<code>role</code>, <code>aria-label</code>, <code>data-water-state</code>).'],
  ],

  a11y: [
    'The host keeps real status semantics: <code>role="status"</code> is added only when you have not authored a role, and the visible loading text plus <code>aria-label</code> give it an accessible name; the bubble sheet is <code>aria-hidden="true"</code>.',
    'The pool is non-interactive: no tab stop, no focus ring and no hover lens, so it never competes with the content that is loading.',
    'Under <code>prefers-reduced-motion: reduce</code> the rise animation stops, leaving a still pool with the bubbles visible — the loader does not vanish for motion-sensitive users.',
    'The message is light ink with a dark text-shadow over the 58% fill (the pool paints no ink scrim), and the bubbles stay decorative behind the text layer.',
    'Destroy removes the generated sheet and restores every authored attribute exactly.',
  ],
};
