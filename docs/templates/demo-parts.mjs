/**
 * Demo art and brand mark for the single-column live demo.
 *
 * BRAND_MARK is shared verbatim with the docs topbar and the 404 page.
 * HERO_FRAME_INNER and CURRENT_FRAME_INNER now carry only the live UI and
 * copy for their bands: the old poster art and fixed aspect-ratio frames are
 * gone, so the hero button and the slider sit in normal flow, stacked under
 * the text that introduces them. The button's parent stays .hero-frame and
 * the slider's parent stays .current-frame (the library restores controls to
 * these parents on destroy).
 */

import { anchorHandle } from './anchor.mjs';

export const BRAND_MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" class="brand-mark" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="wf-c1-hm-tile">
              <rect x="2" y="2" width="60" height="60" rx="16"/>
            </clipPath>
            <clipPath id="wf-c1-hm-wave">
              <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30 L 64 64 L 0 64 Z"/>
            </clipPath>
            <clipPath id="wf-c1-hm-above">
              <path d="M 0 0 L 64 0 L 64 30 C 52 38, 42 38, 32 31 C 22 24, 12 24, 0 32 Z"/>
            </clipPath>
            <linearGradient id="wf-c1-hm-bg" x1="0" y1="2" x2="0" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#0a353e"/>
              <stop offset="100%" stop-color="#041c22"/>
            </linearGradient>
            <linearGradient id="wf-c1-hm-water" x1="0" y1="24" x2="0" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" style="stop-color:var(--wf-w-accent,#5ee6d8)" stop-color="#5ee6d8" stop-opacity="0.92"/>
              <stop offset="36%" style="stop-color:var(--wf-w-mid,#27b0b3)" stop-color="#27b0b3" stop-opacity="0.92"/>
              <stop offset="72%" style="stop-color:var(--wf-w-base,#0c8b96)" stop-color="#0c8b96" stop-opacity="0.95"/>
              <stop offset="100%" style="stop-color:var(--wf-w-deep,#04505f)" stop-color="#04505f" stop-opacity="0.98"/>
            </linearGradient>
            <linearGradient id="wf-c1-hm-caustic" x1="0" y1="24" x2="0" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" style="stop-color:var(--wf-w-hi,#b8fff4)" stop-color="#b8fff4" stop-opacity="0.58"/>
              <stop offset="100%" style="stop-color:var(--wf-w-light,#9ef2e8)" stop-color="#9ef2e8" stop-opacity="0.18"/>
            </linearGradient>
          </defs>
          <g clip-path="url(#wf-c1-hm-tile)">
            <rect x="2" y="2" width="60" height="60" fill="url(#wf-c1-hm-bg)"/>
            <!-- Unbent cream stripes above water, clipped at the waterline -->
            <g fill="#f4ead7" clip-path="url(#wf-c1-hm-above)">
              <path d="M 15.8 2 L 23.8 2 L 12.4 40 L 4.4 40 Z"/>
              <path d="M 32.8 2 L 40.8 2 L 29.4 40 L 21.4 40 Z"/>
              <path d="M 49.8 2 L 57.8 2 L 46.4 40 L 38.4 40 Z"/>
            </g>
            <!-- Water pool & refracted submerged stripes -->
            <g clip-path="url(#wf-c1-hm-wave)">
              <rect x="2" y="24" width="60" height="38" fill="url(#wf-c1-hm-water)"/>
              <g fill="url(#wf-c1-hm-caustic)">
                <path d="M 7.69 20 L 15.69 20 L 20.49 68 L 12.49 68 Z"/>
                <path d="M 23.72 20 L 31.72 20 L 36.52 68 L 28.52 68 Z"/>
                <path d="M 38.17 20 L 46.17 20 L 50.97 68 L 42.97 68 Z"/>
              </g>
            </g>
            <!-- Meniscus shadow and luminous crest -->
            <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30" transform="translate(0, 2)" fill="none" stroke="#041c22" stroke-opacity="0.32" stroke-width="3"/>
            <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30" fill="none" stroke="#b8fff4" style="stroke:var(--wf-w-hi,#b8fff4)" stroke-width="2.4" stroke-linecap="round"/>
          </g>
          <!-- Subtle inner rim -->
          <rect x="2.625" y="2.625" width="58.75" height="58.75" rx="15.375" fill="none" stroke="#b8fff4" style="stroke:var(--wf-w-hi,#b8fff4)" stroke-opacity="0.22" stroke-width="1.25"/>
        </svg>`;

export const HERO_FRAME_INNER = `    <header class="masthead" data-water-ui>
      <span class="brand-lockup">
        ${BRAND_MARK}
        <span class="brand">WATERFLOW<sup>°</sup></span>
      </span>
      <span class="status-pill" id="wf-status" data-mode="booting" title="Renderer status">
        <span class="status-dot" aria-hidden="true"></span>
        <span id="wf-status-text">WAKING WATER</span>
      </span>
      <a class="docs-nav__toggle" id="docs-nav-toggle" href="#site-index" aria-label="Jump to the site index">
        <span class="docs-nav__toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </a>
    </header>

    <div class="hero-paper" aria-hidden="true"></div>

    <p class="hero-eyebrow" aria-hidden="true">A WATER-SURFACE STUDY <span>·</span> Nº 001</p>

    <h1 class="hero-title" id="hero-title" aria-label="Water that flows.">
      <span class="hero-title__line hero-title__line--ink" aria-hidden="true">WATER</span>
      <span class="hero-title__line hero-title__line--blue" aria-hidden="true">THAT<span class="hero-title__dot">.</span></span>
      ${anchorHandle('pool-button', 'Button', 'kit-anchor--headline')}
    </h1>

    <p class="hero-script" aria-hidden="true">flows.</p>

    <p class="hero-copy">Water is the material. Each control is a shallow pool, and the page behind bends wherever the surface moves.</p>
    <p class="hero-fact">THIRTY-EIGHT LIVE CONTROLS <span>·</span> EIGHT THEMES <span>·</span> ONE WEBGL2 CANVAS</p>
    <p class="hero-docs"><a class="hero-docs__link" href="/docs/button/">Button page →</a></p>

    <div class="hero-band" aria-hidden="true"></div>
    <button type="button" class="wf-button" id="dive-button" data-water aria-describedby="button-hint">
      <span class="wf-button__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M12 2.6C8.5 8.1 5.4 12.2 5.4 15.7a6.6 6.6 0 0 0 13.2 0C18.6 12.2 15.5 8.1 12 2.6Z" fill="currentColor" />
          <path class="wf-button__icon-shine" d="M8.6 15.8c.2 1.6 1.3 2.7 2.9 2.9" fill="none" stroke="rgba(4,54,67,.55)" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </span>
      <span class="wf-button__label" id="dive-label" data-water-label>Dive in</span>
    </button>
    <p class="hint hint--button" id="button-hint" data-water-ui>PRESS TO FILL <span>·</span> SWIPE FOR A WAKE</p>

    <p class="hero-links"><a class="hero-links__link" href="https://github.com/AIProS212026/waterflow-ui" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a><span class="hero-links__dot" aria-hidden="true">·</span><a class="hero-links__link" href="https://github.com/AIProS212026" target="_blank" rel="noopener noreferrer">Author <span aria-hidden="true">↗</span></a><span class="hero-links__dot" aria-hidden="true">·</span><a class="hero-links__link" href="mailto:Maplemule10001@gmail.com">Email</a></p>

    <div class="tide-band" aria-hidden="true"></div>
`;

export const CURRENT_FRAME_INNER = `    <!-- Live UI (excluded from the page snapshot) -->
    <input class="wf-range" id="current-range" type="range" min="0" max="100" step="1" value="36" data-water aria-label="Tide current strength" aria-describedby="slider-hint" />

    <div class="slider-readout" data-water-ui aria-hidden="true">
      <span class="readout-label">TIDAL PULL</span>
      <output class="readout-value" id="current-value" for="current-range">36</output>
      <span class="readout-mood" id="current-mood">DRIFT</span>
    </div>
    <p class="hint hint--slider" id="slider-hint" data-water-ui>DRAG THE THUMB <span>·</span> TAP THE CHANNEL <span>·</span> SWIPE FOR WAKE</p>
`;
