export default {
  live: `<h3 class="kit-card__title" id="kit-launch-title">Launch</h3>
<p class="kit-card__copy">The welcome screen is part of the library: a full-viewport sheet of water with the library's own Button component on it. Press it and the water drains in uneven fingers, the words melt in place, and the page opens.</p>
<div class="doc-sample__row">
  <button type="button" class="kit-btn" id="replay-launch">Play the launch screen</button>
</div>
<p class="kit-card__hint" data-water-ui>FULL VIEWPORT · 3.3 S DRAIN · ESC TO SKIP</p>`,

  what: `<p>A full-viewport water launch screen: the library's own Button component — the same <code>[data-water]</code> pool as every other button — sits over a live water sheet. Pressing it fills the pool for 520 ms, then the Button spills — droplets and streams around the pill with the <code>Spilled!</code> label — while its host keeps its shape for 500 ms so the spill is visible before it melts. The full-screen drain starts immediately: the water drains in uneven vertical columns — narrow columns clear first, so the edge breaks into ragged fingers — while rivulets and single drops run ahead with thin trails that clear last, falling off the bottom edge. After the 500 ms hold the title, copy and button liquefy in place (stretched downward, softened, fading) with no solid block moving; the page behind stays still and is revealed through the widening gaps. The overlay removes itself when the drain ends.</p>`,

  useFor: [
    'A first-visit welcome screen or a section-opening reveal where one short water moment sets the tone of the page.',
    'Any page that wants the same launch on every visit (<code>once: false</code>, the default) or once per browser (<code>once: true</code>).',
  ],
  notFor: [
    'Every route or every click — it is a full-viewport modal dialog that stays up for the drain duration (3.3 s by default).',
    'Draining a custom element or a region of the page; the overlay is always fixed to the viewport.',
  ],

  options: [
    { term: 'Words', html: '<code>title</code> (default <code>\'Waterflow UI\'</code>), <code>accent</code> (appended accented part, e.g. <code>\'flow\'</code> → Water<strong>flow</strong>), <code>eyebrow</code>, <code>text</code>, <code>buttonLabel</code> (<code>\'Tap to launch\'</code>), <code>hint</code> (<code>\'ENTER OR SPACE WORKS TOO\'</code>) and <code>note</code> set every line; pass <code>\'\'</code> to hide one.' },
    { term: 'Theme &amp; timing', html: '<code>theme</code> takes any preset, hex colour or token object. <code>duration</code> is the drain length in ms after the fixed 520 ms fill (default 3300; values below 150 are raised to 150). Every per-column delay, rivulet/drop timing and the melt scale with it, and the button host\'s 500 ms spill hold shrinks on short durations so hold plus melt always finish inside the drain.' },
    { term: 'Once, skip, focus', html: '<code>once: true</code> remembers the launch in <code>localStorage</code> so later visits skip it (default <code>false</code>). <code>skip: true</code> suppresses the screen. <code>focusTarget</code> chooses where focus lands when it ends (default: previous focus, else <code>main</code>). <code>onFinish({ reason, theme, duration, mode })</code> fires once; <code>window</code> emits <code>waterflow:launched</code>.' },
    { term: 'Declarative (no code)', html: 'Put <code>data-water-launch</code> on any element (it is only a config marker) with <code>data-water-launch-title</code>, <code>-accent</code>, <code>-eyebrow</code>, <code>-text</code>, <code>-button</code>, <code>-hint</code>, <code>-note</code>, <code>-theme</code>, <code>-duration</code>, <code>-focus</code>, <code>-once</code> and <code>-skip</code>. The library mounts the first one it finds on load.' },
  ],

  code: [
    {
      label: 'ES module',
      code: `import Waterflow from './dist/waterflow.js';

const launch = Waterflow.launch({
  title: 'Water',
  accent: 'flow',
  theme: 'water',
  duration: 3300,
  once: false,
  focusTarget: '#page',
  onFinish: ({ reason, mode }) => console.log('launched', reason, mode),
});

// launch.skip();    // end it now (reason "skipped")
// launch.destroy(); // remove it without finishing
// launch.debug();   // columns, rivulets, drops, drain progress…`,
    },
    {
      label: 'Declarative (plain script build)',
      code: `<link rel="stylesheet" href="dist/waterflow.css" />
<div hidden data-water-launch
     data-water-launch-title="Water" data-water-launch-accent="flow"
     data-water-launch-theme="orange"
     data-water-launch-duration="1200"
     data-water-launch-focus="#content"
     data-water-launch-once></div>
<script src="dist/waterflow.global.js"></script>`,
    },
  ],

  api: [
    ['launch(options)', 'Builds the overlay and returns a controller immediately. Needs no <code>init()</code>.'],
    ['controller.element', 'The overlay element while the screen is on screen, otherwise <code>null</code>.'],
    ['controller.skip()', 'Ends the launch at once with reason <code>\'skipped\'</code> (safe to call more than once).'],
    ['controller.destroy()', 'Removes the overlay, listeners, timers and animation frame without calling <code>onFinish</code> or dispatching the event.'],
    ['controller.debug()', 'Read-only diagnostics: state, finishReason, mode, drainProgress, spillHoldMs, columns, rivulets, drops, wakes, energy, canvas size, the start button\'s live Button state.'],
    ['waterflow:launched', 'On <code>window</code> with <code>{ reason, theme, duration, mode }</code>; <code>reason</code> is <code>\'done\' | \'skipped\' | \'reduced-motion\' | \'once\'</code>, <code>mode</code> is <code>\'webgl\' | \'css\' | \'none\'</code>.'],
  ],

  a11y: [
    'While up, the overlay is a modal dialog: <code>role="dialog"</code>, <code>aria-modal="true"</code>, labelled by the title and described by the copy. Every other child of <code>&lt;body&gt;</code> is made <code>inert</code> and <code>aria-hidden="true"</code>, and <code>html.wf-launch-open</code> is set.',
    'The start control is the library\'s Button component — a native <code>&lt;button type="button" data-water&gt;</code> — focused on open. <kbd>Tab</kbd> stays on it; a tap on the water backdrop refocuses it so <kbd>Enter</kbd> / <kbd>Space</kbd> still launch. <kbd>Escape</kbd> dismisses the screen at once with reason <code>\'skipped\'</code>, removing the overlay and restoring focus and the page.',
    'When the drain ends, <code>inert</code> / <code>aria-hidden</code> and focus are restored: focus goes to <code>focusTarget</code>, else the previously focused element, else <code>main</code> / <code>[role="main"]</code>.',
    'Under <code>prefers-reduced-motion: reduce</code> the screen is skipped with reason <code>\'reduced-motion\'</code>; without WebGL2 the overlay renders on the CSS still-water fallback and the drain still runs; with JavaScript disabled no overlay is created and the page is simply visible.',
  ],
};
