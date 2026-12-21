/**
 * The launch page (/): the hero and the colophon, nothing else.
 *
 * The visitor meets the library's launch screen (auto-played by demo.js),
 * then this hero. Every way forward — the overlay's "Tap to launch" button,
 * the hero "Dive in" button, the Documentation link and the masthead toggle —
 * leads to the docs Introduction at /docs/. No live demo sits behind it.
 */

import { themeDock } from './shell.mjs';
import { HERO_FRAME_INNER } from './demo-parts.mjs';

export function renderLaunchPage() {
  return `<main class="page" id="page" tabindex="-1" data-water-root>
  <section class="stage stage--hero" id="pool-button" aria-labelledby="hero-title">
    <div class="hero-frame">
${HERO_FRAME_INNER}    </div>
  </section>

  <footer class="colophon">
    <div class="colophon__brand">Waterflow<sup>°</sup></div>
    <p class="colophon__links colophon__links--project"><a class="colophon__link" href="https://github.com/AIProS212026/waterflow-ui" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="https://github.com/AIProS212026" target="_blank" rel="noopener noreferrer">Author <span aria-hidden="true">↗</span></a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="mailto:Maplemule10001@gmail.com">Email</a></p>
    <p class="colophon__copy">Water is the material: the waterflow-ui library mounts one WebGL2 canvas over a snapshot of this page, a small height-field simulation moves each pool's surface, and plain CSS still water takes over when WebGL2 or motion is unavailable. The button on this page is live — press it, or the launch screen, to open the documentation: seventy-three real, accessible HTML controls and the launch screen itself, each on its own page with a live sample, options, code, API and accessibility notes. ONE pool on this page — one canvas, one launch.</p>
    <div class="colophon__meta">Waterflow UI<br />waterflow-ui<br />Button · Slider · Switch<br />Tabs · Progress · Toast<br />Field · Radios<br />Disclosure · Meter<br />Checkbox · Select<br />Toggle group · Textarea<br />Menu · Dialog · Tooltip<br />Badge · Card · Table<br />Combobox · Number stepper<br />One-time code · Search<br />Date picker · Time picker<br />Colour picker · File drop<br />Dual-thumb range · Rating<br />Tag input · Password field<br />Calendar · Breadcrumb<br />Pagination · Stepper<br />Tree view · Bottom tab bar<br />Command palette · Table of contents<br />Notification centre · Drawer<br />Popover · Alert banner<br />Skeleton loader · Spinner<br />Empty state · Avatar · Progress ring<br />Data grid · Accordion · List<br />Timeline · Stat tile<br />Sparkline · Code block<br />Carousel · Image with zoom<br />Divider · Scroll area<br />Resizable split panels · Back to top<br />Sticky header · Wave divider<br />Water-level gauge<br />Bubble loader · Drip tooltip<br />Fountain menu · Stream list<br />Puddle dialog · Frozen state<br />Rain layer · Tide chart<br />Launch</div>
    <p class="colophon__links colophon__links--site"><a class="colophon__link" href="/docs/">Documentation</a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="/examples/plain.html">Plain example</a></p>
  </footer>

  ${themeDock()}
</main>`;
}
