/**
 * The landing page (/): the launch screen plays on every visit and drains
 * into this gallery of five live pools (button, slider, switch, field, date
 * picker), with Documentation as the clear primary action and the full
 * grouped component index in the page body.
 *
 * The visual system matches the launch overlay: dark water/ink with cream
 * type and a serif display face (Instrument Serif) over Instrument Sans UI.
 */

import { COMPONENT_GROUPS, COMPONENT_PAGES, SITE } from '../manifest.mjs';
import { themeDock, esc } from './shell.mjs';
import { BRAND_MARK } from './demo-parts.mjs';

const GALLERY_IDS = ['button', 'slider', 'switch', 'field', 'date-picker'];

function groupItems(group) {
  return COMPONENT_PAGES.filter((c) => group.slugs.includes(c.slug));
}

function indexGroup(group, i) {
  const items = groupItems(group)
    .map(
      (c) =>
        `          <li><a href="/docs/${c.slug}/"><span class="landing-index__num" aria-hidden="true">${esc(c.num)}</span><span class="landing-index__name">${esc(c.name)}</span></a></li>`
    )
    .join('\n');
  return `      <section class="landing-group" aria-labelledby="landing-group-${i}">
        <h3 class="landing-group__title" id="landing-group-${i}">${esc(group.title)} <span class="landing-group__count">${groupItems(group).length}</span></h3>
        <ul class="landing-group__list">
${items}
        </ul>
      </section>`;
}

export function renderLaunchPage() {
  const groups = COMPONENT_GROUPS.map(indexGroup).join('\n');
  const gallery = [
    {
      slug: 'button',
      num: '01',
      name: 'Button',
      live: `<button type="button" class="wf-button landing-button" id="gallery-button" data-water aria-describedby="gallery-button-hint">
            <span class="wf-button__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false"><path d="M12 2.6C8.5 8.1 5.4 12.2 5.4 15.7a6.6 6.6 0 0 0 13.2 0C18.6 12.2 15.5 8.1 12 2.6Z" fill="currentColor" /></svg>
            </span>
            <span class="wf-button__label" data-water-label>Spill the pool</span>
          </button>
          <output class="landing-readout" id="gallery-button-readout" data-water-ui>READY · PRESS TO FILL</output>
          <p class="landing-hint" id="gallery-button-hint" data-water-ui>CLICK, ENTER OR SPACE</p>`,
    },
    {
      slug: 'slider',
      num: '02',
      name: 'Slider',
      live: `<input class="wf-range landing-range" id="current-range" type="range" min="0" max="100" step="1" value="36" data-water aria-label="Tide current strength" aria-describedby="slider-hint" />
          <div class="landing-slider-readout" data-water-ui>
            <span class="landing-readout-label">TIDAL PULL</span>
            <output class="landing-readout-value" id="current-value" for="current-range">36</output>
            <span class="landing-readout-mood" id="current-mood">DRIFT</span>
          </div>
          <p class="landing-hint" id="slider-hint" data-water-ui>DRAG THE THUMB · TAP THE CHANNEL</p>`,
    },
    {
      slug: 'switch',
      num: '03',
      name: 'Switch',
      live: `<label class="landing-switch" for="mode-switch">
            <input class="wf-switch" id="mode-switch" type="checkbox" data-water aria-label="Night tide" />
            <span class="landing-switch__text">Night tide</span>
          </label>
          <output class="landing-readout" id="mode-status" data-water-ui>OFF · channel closed</output>
          <p class="landing-hint" data-water-ui>REAL CHECKBOX · SPACE TOGGLES</p>`,
    },
    {
      slug: 'field',
      num: '07',
      name: 'Field',
      live: `<input class="wf-input landing-field" id="log-field" type="text" data-water placeholder="Log a sighting…" aria-label="Log a sighting" autocomplete="off" />
          <output class="landing-readout" id="field-readout" data-water-ui>EMPTY · 0 CHARS</output>
          <p class="landing-hint" data-water-ui>TYPE — THE POOL RISES WITH THE TEXT</p>`,
    },
    {
      slug: 'date-picker',
      num: '25',
      name: 'Date picker',
      live: `<input class="landing-date" id="tide-date" type="date" value="2026-12-22" data-water="date" aria-label="Tide date" />
          <output class="landing-readout" id="date-readout" data-water-ui>2026-12-22 · 86%</output>
          <p class="landing-hint" data-water-ui>CLICK TO OPEN THE WATER CALENDAR</p>`,
    },
  ]
    .map(
      (g) => `        <article class="landing-tile landing-tile--${g.slug}" aria-labelledby="landing-tile-${g.slug}">
          <p class="landing-tile__label" id="landing-tile-${g.slug}"><span class="landing-tile__num">${g.num}</span> ${esc(g.name)}</p>
          <div class="landing-tile__live">
          ${g.live}
          </div>
          <a class="landing-tile__link" href="/docs/${g.slug}/">${esc(g.name)} page <span aria-hidden="true">→</span></a>
        </article>`
    )
    .join('\n');

  return `<main class="landing" id="page" tabindex="-1" data-water-root>
  <header class="landing-top" data-water-ui>
    <a class="landing-brand brand-lockup" href="/" aria-label="Waterflow UI home">
      ${BRAND_MARK}
      <span class="brand">WATERFLOW<sup>°</sup></span>
    </a>
    <nav class="landing-top__nav" aria-label="Primary">
      <a class="landing-top__link landing-top__link--strong" href="/docs/">Documentation</a>
      <a class="landing-top__link" href="/examples/plain.html">Plain example</a>
    </nav>
  </header>

  <section class="landing-hero" aria-labelledby="hero-title">
    <div class="landing-hero__glow" aria-hidden="true"></div>
    <p class="landing-kicker">WATER AS INTERFACE MATERIAL <span aria-hidden="true">·</span> 73 CONTROLS + LAUNCH</p>
    <h1 class="landing-title" id="hero-title" aria-label="Water that flows.">
      <span class="landing-title__line landing-title__line--ink" aria-hidden="true">WATER</span>
      <span class="landing-title__line landing-title__line--accent" aria-hidden="true">THAT <em>flows.</em></span>
    </h1>
    <p class="landing-lede">A zero-dependency component library where every control sits in a shallow pool of water that bends the page behind it. Seventy-three real, accessible HTML controls and a launch screen — the five pools below are live.</p>
    <div class="landing-actions">
      <a class="landing-primary" href="/docs/">Documentation <span aria-hidden="true">→</span></a>
      <a class="landing-secondary" href="#index">Browse the full index</a>
    </div>
    <p class="landing-hero__meta" data-water-ui>EIGHT THEMES · ONE SHARED WEBGL2 CANVAS · CSS STILL-WATER FALLBACK</p>
  </section>

  <section class="landing-gallery" aria-label="Five live samples">
    <div class="landing-gallery__inner">
${gallery}
    </div>
  </section>

  <section class="landing-index" id="index" aria-labelledby="index-title">
    <div class="landing-index__inner">
      <div class="landing-section-head">
        <p class="landing-kicker">THE FULL INVENTORY</p>
        <h2 class="landing-section-title" id="index-title">Seventy-four pages, five families.</h2>
        <p class="landing-section-lede">Every control has its own page with a live sample, markup, options, API and accessibility notes. Open the grouped index in the docs as well: <a href="/docs/#components">all pages →</a></p>
      </div>
      <div class="landing-groups">
${groups}
      </div>
    </div>
  </section>

  <footer class="landing-footer">
    <div class="landing-footer__inner">
      <div class="landing-footer__about">
        <p class="landing-footer__brand">Waterflow<sup>°</sup></p>
        <p class="landing-footer__meta">Version ${esc(SITE.version)} · ${esc(SITE.license)} license · 73 controls + launch screen</p>
        <p class="landing-footer__credit">With thanks to <a href="${SITE.credit.href}" target="_blank" rel="noopener noreferrer">${esc(SITE.credit.label)}</a> — an early reference for material-led interface components. Here the material is water.</p>
        <p class="landing-footer__links"><a href="/docs/">Documentation</a> <span aria-hidden="true">·</span> <a href="/examples/plain.html">Plain example</a></p>
      </div>
      <nav class="landing-footer__nav" aria-label="Footer">
        <div>
          <p class="landing-footer__head">Start</p>
          <ul>
            <li><a href="/docs/">Introduction</a></li>
            <li><a href="/docs/#components">All 74 pages <span aria-hidden="true">→</span></a></li>
            <li><a href="/examples/plain.html">Plain example</a></li>
          </ul>
        </div>
        <div>
          <p class="landing-footer__head">Live samples</p>
          <ul>
            <li><a href="/docs/button/">Button</a></li>
            <li><a href="/docs/slider/">Slider</a></li>
            <li><a href="/docs/switch/">Switch</a></li>
            <li><a href="/docs/field/">Field</a></li>
            <li><a href="/docs/date-picker/">Date picker</a></li>
          </ul>
        </div>
        <div>
          <p class="landing-footer__head">Project</p>
          <ul>
            <li><a href="https://github.com/AIProS212026/waterflow-ui" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a></li>
            <li><a href="https://github.com/AIProS212026" target="_blank" rel="noopener noreferrer">Author <span aria-hidden="true">↗</span></a></li>
          </ul>
        </div>
      </nav>
    </div>
  </footer>

  ${themeDock()}
</main>`;
}

export { GALLERY_IDS };
