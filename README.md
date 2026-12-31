<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="brand/lockup-light.svg">
  <img src="brand/lockup-light.svg" alt="Waterflow UI" width="360" height="72">
</picture>

# waterflow-ui

Waterflow UI is a zero-dependency UI library where water is the interface material: real, accessible HTML controls sitting in shallow pools that bend a live snapshot of the page behind them, ripple on interaction, show a water lens under the pointer on hover and settle when left alone. The pools render with WebGL2 and fall back to CSS still water when WebGL2 is unavailable, reduced motion is preferred, the page snapshot fails or the GL context is lost, so every control keeps working in all of those modes.

It ships 73 controls in eight themes (water, orange, grape, apple, berry, matcha, rose, midnight) plus an optional full-viewport launch screen, `Waterflow.launch()`. Controls are native elements — buttons, inputs, selects, textareas, dialogs and ARIA widgets — marked up with `data-water`, so keyboard, form and screen-reader behaviour stay intact.

**Full component list, live examples and documentation: <https://waterflow-ui.pages.dev/>**

![Waterflow UI live board: eight components with moving water](https://raw.githubusercontent.com/AIProS212026/waterflow-ui/main/docs/showcase.gif)

## Install

```sh
npm install waterflow-ui
```

## Usage

Add `data-water` to real controls and load the library; each control is mounted in a pool automatically. With a bundler:

```js
import Waterflow from 'waterflow-ui';
import 'waterflow-ui/waterflow.css';

Waterflow.init({ theme: 'water' });
```

```html
<button type="button" data-water>Dive in</button>
<input type="range" data-water min="0" max="100" value="40" aria-label="Strength" />
```

Without a bundler, load `dist/waterflow.css` and `dist/waterflow.js` with a `<link>` and a `<script type="module">`, or use the UMD build `dist/waterflow.global.js` (global, CommonJS or AMD). Both builds auto-mount every `[data-water]` control on load.

## Links

- [Documentation and live examples](https://waterflow-ui.pages.dev/)
- [GitHub repository](https://github.com/AIProS212026/waterflow-ui)
- [Author](https://github.com/AIProS212026)

Inspired by LiquidGlass, an early reference for material-led interface components.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Waterflow UI contributors.
