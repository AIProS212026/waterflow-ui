export default {
  lede: 'Waterflow UI is a small, zero-dependency component library where water is the interface material: seventy-three real, accessible HTML controls sitting in shallow pools that bend a live snapshot of the page, plus a full-viewport launch screen that drains away to reveal it.',

  blocks: [
    { h2: 'What you get', id: 'what-you-get' },
    {
      p: 'Every component is a native control — <code>&lt;button&gt;</code>, <code>&lt;input&gt;</code>, <code>&lt;textarea&gt;</code>, <code>&lt;select&gt;</code>, <code>&lt;progress&gt;</code>, <code>&lt;meter&gt;</code>, <code>&lt;output&gt;</code>, <code>&lt;dialog&gt;</code>, <code>&lt;table&gt;</code> or an ARIA widget — wrapped in a pool the library mounts around it. Keyboard, form and screen-reader behaviour stay native; the water is the surface, not a replacement for the element.',
    },
    {
      list: [
        '<strong>One ES module</strong> (<code>dist/waterflow.js</code>, minified <code>dist/waterflow.min.js</code>), <strong>one stylesheet</strong> (<code>dist/waterflow.css</code>, minified <code>dist/waterflow.min.css</code>), TypeScript declarations (<code>dist/waterflow.d.ts</code>) and a UMD build (<code>dist/waterflow.global.js</code> or <code>dist/waterflow.global.min.js</code> — global, CommonJS or AMD).',
        '<strong>Never stuck.</strong> When WebGL2 is unavailable, reduced motion is on, the snapshot fails or the context is lost, a CSS still-water fallback takes over and every control keeps working.',
        '<strong>Eight themes</strong> — water, orange, grape, apple, berry, matcha, rose, midnight — or any hex colour.',
        '<strong>A launch screen included.</strong> <code>Waterflow.launch()</code> needs no <code>init()</code> and is a real component too.',
        '<strong>Hover water everywhere.</strong> Every hoverable part — a button, a select trigger and its option rows, each table of contents link, a menu row, a tab, a table row, a chip or a card — shows the same water lens under the pointer.',
      ],
    },

    { h2: 'Add it to a page', id: 'install' },
    {
      p: 'The package is published on the public npm registry as <strong><code>waterflow-ui</code></strong> — install it with <code>npm install waterflow-ui</code> (the live site is <a href="/">waterflow-ui.pages.dev</a>). You can also use the <code>dist/</code> files directly, or install the tarball you build from the repository with <code>npm pack</code>.',
    },
    { h3: 'ES module (no bundler)', id: 'es-module' },
    {
      code: {
        label: 'index.html',
        code: `<link rel="stylesheet" href="dist/waterflow.css" />
<script type="module" src="dist/waterflow.js"></script>`,
      },
    },
    {
      p: 'ES modules need HTTP(S), not <code>file://</code>. On load the module finds every <code>[data-water]</code> control and auto-mounts it — no JavaScript call required.',
    },
    { h3: 'Plain script tag', id: 'plain-script' },
    {
      code: {
        label: 'index.html',
        code: `<link rel="stylesheet" href="dist/waterflow.css" />
<script src="dist/waterflow.global.js"></script>
<script>
  // window.Waterflow = { init, getInstances, launch, version }
  var wf = Waterflow.init({ root: '#page' });
</script>`,
      },
    },
    {
      p: 'The file is a UMD wrapper: it registers with AMD (<code>define</code>), exports through CommonJS (<code>module.exports</code>), or assigns <code>globalThis.Waterflow</code>. Omitting the inline <code>init()</code> also works: the plain script auto-mounts every <code>[data-water]</code> control on <code>DOMContentLoaded</code> (with a 100 ms fallback).',
    },
    { h3: 'With a bundler (npm)', id: 'bundler' },
    {
      code: {
        label: 'Terminal',
        code: `npm install waterflow-ui
# or, from a checkout of the repository, install the tarball you pack:
npm pack && npm install ./waterflow-ui-0.2.0.tgz`,
      },
    },
    {
      code: {
        label: 'app.js',
        code: `import Waterflow from 'waterflow-ui';
import 'waterflow-ui/waterflow.css';

Waterflow.init({ root: '#page' });`,
      },
    },
    {
      p: 'The package ships both readable and minified builds — these docs load <code>waterflow.min.js</code> and <code>waterflow.min.css</code>. The packed tarball was bundled with esbuild, Rollup, Vite and webpack and each bundle loaded in Chromium: the pool, canvas, stylesheet rules, version and live Button fill all arrive intact. See <a href="/docs/browser-support/#umd">Browser support</a> for versions and the smoke report.',
    },

    { h2: 'Mount your first control', id: 'first-control' },
    {
      p: 'Add <code>data-water</code> to a real control and load the library. Every <a href="/docs/button/">component page</a> carries a live sample of the control in its own pool, with the markup beside it.',
    },
    {
      code: {
        label: 'Markup',
        code: `<link rel="stylesheet" href="dist/waterflow.css" />
<button type="button" data-water>Dive in</button>
<input type="range" data-water min="0" max="100" value="40" aria-label="Strength" />
<script type="module" src="dist/waterflow.js"></script>`,
      },
    },
    {
      list: [
        'The library wraps each control in a <code>.wf-pool</code> and mounts one shared WebGL2 canvas per <strong>capture root</strong> — the nearest <code>[data-water-root]</code> ancestor, or <code>&lt;body&gt;</code>.',
        'To pass options or theme, import the module and call <code>Waterflow.init({ root: \'#page\' })</code> from your own module script.',
        'A bare <code>&lt;input type="checkbox" data-water&gt;</code> is a <strong>Switch</strong>. Opt into the square <strong>Checkbox</strong> with <code>data-water="checkbox"</code>.',
        'Mark your own overlays with <code>data-water-ui</code> so they stay out of the page snapshot.',
      ],
    },

    { h2: 'How these docs are organised', id: 'docs-map' },
    {
      p: 'The sidebar groups every page into <strong>Get started</strong>, five component families (<strong>Forms</strong>, <strong>Overlays</strong>, <strong>Navigation</strong>, <strong>Feedback</strong>, <strong>Display</strong>) and <strong>Resources</strong>. On a wide screen it stays on the left with an <strong>On this page</strong> list on the right; on a phone the menu button in the top bar opens the same grouped index in a drawer. The <strong>Search</strong> button in the top bar — or <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>K</kbd> — opens the library\'s Command palette search over every page and control.',
    },
    {
      table: {
        label: 'Documentation map',
        head: ['Section', 'What is there'],
        rows: [
          ['<a href="/docs/button/">Components 01–74</a>', 'One page per control and the launch screen: a live sample with its markup first, then what it does, use it for / not for, usage options, examples, an API reference table, accessibility notes and previous / next links. Installation is covered once on this page.'],
          ['<a href="/docs/themes/">Themes</a>', 'The eight presets, custom colours, tokens and contrast notes.'],
          ['<a href="/docs/api/">API reference</a>', 'Every <code>init()</code> option, instance member, state helper, event and styling hook.'],
          ['<a href="/docs/browser-support/">Browser support</a>', 'Engines tested, the CSS fallback modes, reduced motion and snapshot limits.'],
          ['Resources', 'The <a href="/examples/plain.html">plain example</a> — every control on one page with no docs shell — and links to the repository and author.'],
        ],
      },
    },

    { h2: 'Component index', id: 'components' },
    {
      p: 'All seventy-three controls plus the launch screen (page 74), grouped into five families. Every entry is a real link to its page.',
    },
    { componentsIndex: true },

    { h2: 'Next steps', id: 'next-steps' },
    {
      links: [
        { href: '/docs/button/', label: 'Button', text: 'Start with the control that fills like a vessel and spills over its rim.' },
        { href: '/docs/themes/', label: 'Themes', text: 'Pick one of the eight presets or derive a palette from a hex colour.' },
        { href: '/docs/api/', label: 'API reference', text: 'Options, events, state helpers and styling hooks in one table.' },
      ],
    },
  ],
};
