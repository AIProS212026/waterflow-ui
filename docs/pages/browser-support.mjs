export default {
  lede: 'Built on WebGL2 with a CSS still-water fallback. Every control keeps working in all three engines, with or without the GPU path, with reduced motion, and without JavaScript.',

  blocks: [
    { h2: 'Engines', id: 'engines' },
    {
      p: 'Everything was exercised in headless <strong>Chromium, Firefox and WebKit</strong> via Playwright on Windows, at a 390 × 844 DPR 2 mobile profile plus 320 × 700 and 1280 × 900 checks.',
    },
    {
      list: [
        '<strong>Chromium, Firefox, WebKit</strong> — the demo, the plain example and the library fixtures run in all three.',
        '<strong>WebGL2</strong> renders the water. The tests ran on each browser\'s headless software renderer (SwiftShader); the viewport-fixed canvas and windowed capture have not been re-run on a hardware GPU.',
        '<strong>No WebGL2 needed.</strong> Without it, the CSS fallback shows still water and every control stays interactive.',
        '<strong>Phone first.</strong> The layout is tuned for 390 px (and down to 320 px) before it widens to desktop.',
      ],
    },

    { h2: 'Renderer modes and fallbacks', id: 'modes' },
    {
      p: 'The mode is visible on <code>instance.debug()</code>, on the <code>waterflow:mode</code> event, on each pool (<code>data-water-mode</code>) and on the canvas (<code>data-mode</code>).',
    },
    {
      table: {
        label: 'Renderer modes',
        head: ['Mode', 'Reason', 'What happens'],
        rows: [
          ['<code>css</code>', '<code>booting</code>', 'CSS still water is shown until the first snapshot finishes.'],
          ['<code>webgl</code>', '<code>ready</code>', 'The WebGL2 canvas is live.'],
          ['<code>css</code>', '<code>reduced-motion</code>', '<code>prefers-reduced-motion: reduce</code>; still water, transitions disabled.'],
          ['<code>css</code>', '<code>webgl2-unavailable</code>', 'No WebGL2 context; CSS still water.'],
          ['<code>css</code>', '<code>capture-failed</code>', 'The SVG snapshot did not load or timed out; CSS still water.'],
          ['<code>css</code>', '<code>shader-failed</code>', 'The shader program failed to build; CSS still water.'],
          ['<code>css</code>', '<code>context-lost</code>', 'The GL context was lost; CSS still water. <code>refresh()</code> builds a fresh canvas and context.'],
          ['—', '<code>no-controls</code>', 'Nothing matched; nothing is mounted.'],
          ['—', '<code>destroyed</code>', 'After <code>destroy()</code>.'],
        ],
      },
    },
    {
      p: 'In CSS mode the library does not render; each pool shows a <code>.wf-css-surface</code> with a <code>.wf-css-fill</code> driven by <code>--wf-fill</code>, <code>--wf-on</code> and <code>--p</code>, and the native control stays interactive. A 50 ms timer steps the Button\'s loading and success timings while it is busy (no <code>requestAnimationFrame</code> loop runs in CSS or reduced-motion modes); the WebGL2 render loop stops whenever nothing is moving and restarts on the next interaction.',
    },

    { h2: 'Reduced motion', id: 'reduced-motion' },
    {
      list: [
        'When <code>prefers-reduced-motion: reduce</code> matches, the renderer uses CSS still water and transitions are disabled.',
        'The <code>Waterflow.launch()</code> screen is skipped entirely and finishes at once with reason <code>\'reduced-motion\'</code>.',
        'The toast appears in place without the falling drops or the pool opening; the button returns to idle without the spill animation.',
      ],
    },

    { h2: 'What the snapshot captures', id: 'snapshot' },
    {
      p: 'The water bends a DOM-based snapshot of the page — not a pixel screenshot. The page is serialised to an SVG image and sampled as a texture, then redrawn each frame in the pools.',
    },
    {
      list: [
        'Elements marked <code>data-water-ui</code> or <code>data-water-no-capture</code> are left out — so live controls, their hints and readouts are not baked into the backdrop.',
        'Current form state is copied into the snapshot: input and textarea values (including <code>type="number"</code>), checkbox and radio checked state, the chosen <code>&lt;option&gt;</code> of each select, and the value of <code>&lt;progress&gt;</code> and <code>&lt;meter&gt;</code> elements.',
        '<code>password</code>, <code>file</code> and <code>hidden</code> inputs are never copied — the snapshot shows them empty.',
        'The canvas is a fixed layer covering the viewport (backing store = viewport × DPR, capped by <code>maxDpr</code>, default 2); it never grows to page height. Pools are quads in viewport coordinates, so scrolling moves them with their controls.',
        'The snapshot is a viewport window: a vertical slice of the root covering the visible band plus scroll head-room (up to 2.6 × viewport height, at most 4096 px on the long side and a ~10 MP budget), reported in <code>debug().snapshot.window</code> next to the full <code>page</code> size. A fresh slice is captured during scroll when the visible band nears or leaves the window.',
        'Capture also refreshes on debounced DOM mutations, resize/layout changes and <code>refresh()</code>; scrolling inside the captured window does not re-capture.',
      ],
    },

    { h2: 'Bundle as a global, CommonJS or AMD', id: 'umd' },
    {
      p: '<code>dist/waterflow.global.js</code> is a UMD wrapper: under AMD (<code>define</code>) it defines the factory, under CommonJS (<code>module.exports</code>) it exports the API, and otherwise it assigns <code>globalThis.Waterflow</code>. The same file is what <code>unpkg</code> and <code>jsdelivr</code> serve.',
    },
    {
      p: 'The npm tarball was bundled from disk with esbuild 0.28.2, Rollup 5.0.0, Vite 8.4.4 and webpack 5.113.0 in a throwaway folder outside the package, then each bundle was loaded in Chromium: it mounted the same pool, canvas, CSS rules, version and live Button interaction. The evidence is in <code>verification/bundler-smoke/report.json</code> in the repository.',
    },

    { h2: 'Known limits', id: 'limits' },
    {
      list: [
        '<strong>No real phone or screen reader was used.</strong> Accessibility is checked via roles, names, ARIA attributes, live-region text and keyboard behaviour in Chromium, Firefox and WebKit on this machine; frame rates come from SwiftShader software rendering, not a phone GPU. VoiceOver / TalkBack / NVDA and a physical device remain unverified.',
        '<strong>The launch overlay is always full-viewport.</strong> Draining a custom element or a region of a page is deliberately not supported.',
        '<strong><code>init()</code> is browser-only.</strong> Importing the module in Node or an SSR framework is safe; SSR output is plain HTML that hydrates and mounts <code>init()</code> or <code>launch()</code> from a client-only hook.',
        '<strong>Detection rules are intentional.</strong> A <code>&lt;button&gt;</code> is the fill Button unless it carries <code>aria-expanded</code> (Disclosure). Radios mount only inside <code>[role="radiogroup"]</code>. A bare <code>&lt;input type="checkbox" data-water&gt;</code> is a Switch; the square Checkbox is opt-in with <code>data-water="checkbox"</code>. Only single-select <code>&lt;select&gt;</code> elements mount. Toggle groups mount on a <code>[role="group"]</code> of <code>button[aria-pressed]</code> children.',
        '<strong>Toast detection.</strong> An <code>&lt;output&gt;</code> (or any other element) is a Toast only when it is a live region (<code>role="status"</code> / <code>role="alert"</code> or <code>aria-live="polite"</code> / <code>"assertive"</code>) or is explicitly marked <code>data-water="toast"</code>. A plain readout <code>&lt;output data-water&gt;</code> is ignored; readouts that should stay out of the snapshot use <code>data-water-ui</code>.',
        '<strong>Field fill is a text-width estimate.</strong> The pool level measures the widest rendered line against the field\'s content width with canvas <code>measureText</code> in the field\'s own font, and the caret lens follows the last line plus the input\'s text offset; when the browser exposes neither a layout width nor a selection (for example collapsed <code>type="number"</code>), it falls back to a 24-character length heuristic and the pool centre.',
        '<strong>Snapshot capture is DOM-based</strong>, not a pixel screenshot; <code>&lt;canvas&gt;</code> content, video, iframes and cross-origin stylesheet rules never appear in it (see <a href="#snapshot">What the snapshot captures</a>).',
      ],
    },
  ],
};
