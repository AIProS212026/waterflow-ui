export default {
  lede: 'Water colour is themeable. Eight presets ship in the CSS, the shaders and the TypeScript union — and any hex colour can derive a full palette.',

  blocks: [
    { h2: 'Eight presets', id: 'presets' },
    {
      p: 'Try them on any page: the theme bar at the bottom of this site calls <code>setTheme()</code> and every pool, focus ring and accent follows.',
    },
    {
      table: {
        label: 'Theme presets',
        head: ['Preset', '<code>data-water-theme</code>', 'Base', 'Deep', 'Accent', 'Ink'],
        rows: [
          ['Water (default teal)', '<code>water</code>', '<code>#0c8b96</code>', '<code>#04505f</code>', '<code>#5ee6d8</code>', '<code>#072a31</code>'],
          ['Orange juice', '<code>orange</code>', '<code>#f08a24</code>', '<code>#7c3305</code>', '<code>#ffc56e</code>', '<code>#2b1406</code>'],
          ['Grape juice', '<code>grape</code>', '<code>#8d46d8</code>', '<code>#37105e</code>', '<code>#d2acff</code>', '<code>#1b0930</code>'],
          ['Apple juice', '<code>apple</code>', '<code>#4fae2f</code>', '<code>#1d4d12</code>', '<code>#a8e86e</code>', '<code>#102a09</code>'],
          ['Berry water', '<code>berry</code>', '<code>#2f6fd0</code>', '<code>#0e2a63</code>', '<code>#bcdbff</code>', '<code>#081b3d</code>'],
          ['Matcha', '<code>matcha</code>', '<code>#7d9a2e</code>', '<code>#2d3d0c</code>', '<code>#cfe36e</code>', '<code>#1a2205</code>'],
          ['Rose water', '<code>rose</code>', '<code>#e0568a</code>', '<code>#7a1c3f</code>', '<code>#ffc0d4</code>', '<code>#3a0a1e</code>'],
          ['Midnight', '<code>midnight</code>', '<code>#233f9e</code>', '<code>#0a1238</code>', '<code>#c4d0ff</code>', '<code>#050a20</code>'],
        ],
      },
    },
    {
      p: 'Every preset — and every derived custom palette — recolours all water layers: the WebGL2 depth tint, caustics, waterline, rim, spill, slider and switch ribbons, caret and reading lenses, selected-tab, radio, select and toggle lenses, the checkbox mark, toast drops and rings, progress and meter crests, the CSS still-water fallback, focus rings and any page text using the theme tokens.',
    },

    { h2: 'Set a theme', id: 'set-a-theme' },
    { h3: 'Declaratively', id: 'declarative' },
    {
      p: 'Put <code>data-water-theme</code> on the capture root (or <code>&lt;body&gt;</code>) — and override individual controls where needed.',
    },
    {
      code: {
        label: 'HTML',
        code: `<body data-water-theme="orange">
  <button type="button" data-water>Brew a cup</button>
  <button type="button" data-water data-water-theme="grape">Grape button</button>
</body>`,
      },
    },
    { h3: 'From JavaScript', id: 'from-javascript' },
    {
      code: {
        label: 'Theme API',
        code: `const wf = Waterflow.init({ root: '#page', theme: 'orange' });

wf.setTheme('grape');                                 // preset
wf.setTheme('#00a86b');                               // hex → derives a full palette
wf.setTheme({ base: '#0a84ff', accent: '#ffd166' });  // custom tokens
wf.setTheme(null);                                    // back to "water"
wf.getTheme(); // { name, label, base, mid, deep, light, hi, accent, ink, focus, tint, deepMix, hiMix }`,
      },
    },
    {
      list: [
        '<strong>Precedence:</strong> a root <code>data-water-theme</code> attribute beats the <code>theme</code> option. <code>setTheme(string)</code> writes that attribute; <code>setTheme(object)</code> clears the attribute and applies the object.',
        '<strong>Per-control override:</strong> a <code>data-water-theme</code> on one <code>[data-water]</code> control overrides the global theme for that pool only.',
        '<strong>Validation:</strong> unknown names, non-hex colours and objects without a base throw a descriptive <code>Error</code>.',
        '<strong>Event:</strong> <code>waterflow:theme</code> bubbles from the root (<code>scope: \'instance\'</code>) or an overridden control (<code>scope: \'control\'</code>).',
      ],
    },

    { h2: 'Custom colours', id: 'custom-colours' },
    {
      p: 'A hex string or a <code>{ base }</code> object derives <code>mid</code>, <code>deep</code>, <code>light</code>, <code>hi</code>, <code>accent</code>, <code>ink</code>, <code>focus</code> and the three shader vectors (<code>tint</code>, <code>deepMix</code>, <code>hiMix</code>). Derivation lifts accent, focus and hi and darkens ink and deep so text and scrims stay legible on any base.',
    },
    {
      code: {
        label: 'Custom palette',
        code: `// Derive everything from one colour
wf.setTheme('#00a86b');

// Start from a preset and replace one token
wf.setTheme({ name: 'orange', accent: '#ffd166' });

// Fully explicit
wf.setTheme({ base: '#0a84ff', accent: '#ffd166', ink: '#04122b', focus: '#fffdf4' });`,
      },
    },

    { h2: 'Theme tokens', id: 'tokens' },
    {
      p: 'The root and each pool receive the resolved tokens as custom properties. Pools without their own override inherit the root\'s values; <code>destroy()</code> removes the inline variables it wrote.',
    },
    {
      table: {
        label: 'Theme token variables',
        head: ['Token', 'Role'],
        rows: [
          ['<code>--wf-w-base</code>, <code>--wf-w-mid</code>, <code>--wf-w-deep</code>', 'Body of the water and its depth.'],
          ['<code>--wf-w-light</code>, <code>--wf-w-hi</code>', 'Caustics, crest highlights and the meniscus rim.'],
          ['<code>--wf-w-accent</code>', 'The bright accent — focus halos, selected lenses, the site link colour.'],
          ['<code>--wf-w-ink</code>', 'Deep ink mixed into scrims and shadows.'],
          ['<code>--wf-w-focus</code>', 'Focus ring colour.'],
        ],
      },
    },

    { h2: 'Contrast and focus', id: 'contrast' },
    {
      list: [
        'Every preset is measured against WCAG AA over its own pool: labels keep 4.5:1 for body text and 3:1 for large text or non-text marks, in both the WebGL2 and CSS renderers.',
        'Focus rings use <code>--wf-w-focus</code> and stay at least 3:1 against both the surface and the water.',
        'The open <code>&lt;select&gt;</code> option list is a water pool too: its light option text on the dark tinted panel, and white text on the active ink pill, stay readable in every theme in both renderers.',
        'The fallback element styles use the same eight tokens, so a page can style its own chrome (like this site\'s shell) to follow the active water theme.',
      ],
    },
  ],
};
