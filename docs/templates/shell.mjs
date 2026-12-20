/**
 * Shared page shell for the generated Waterflow UI docs site.
 *
 * One <head>, the skip link and sticky top bar (docs pages), the shared
 * component-built site index (live Waterflow Tabs + Select on the demo,
 * the same structure in the docs drawer/sidebar), the fixed eight-theme dock
 * and the single shared script.
 */

import { SITE, SIDEBAR } from '../manifest.mjs';
import { BRAND_MARK } from './demo-parts.mjs';

export const THEMES = [
  { id: 'water', label: 'Water' },
  { id: 'orange', label: 'Orange' },
  { id: 'grape', label: 'Grape' },
  { id: 'apple', label: 'Apple' },
  { id: 'berry', label: 'Berry' },
  { id: 'matcha', label: 'Matcha' },
  { id: 'rose', label: 'Rose' },
  { id: 'midnight', label: 'Midnight' },
];

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function stripTags(html) {
  return String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The eight-theme bar on every page: a fixed bottom bar on phones and
 * tablets, a right-edge vertical rail with a reserved gutter from 1000 px
 * (layout in styles.css). */
export function themeDock() {
  const buttons = THEMES.map(
    (t) =>
      `<button type="button" class="theme-dock__btn" data-theme="${t.id}" aria-pressed="${t.id === 'water' ? 'true' : 'false'}"><span class="theme-dock__swatch theme-dock__swatch--${t.id}" aria-hidden="true"></span><span class="theme-dock__label">${t.label}</span></button>`
  ).join('\n    ');
  return `<div class="theme-dock" id="theme-dock" role="group" aria-label="Water colour theme" data-water-ui>
    ${buttons}
  </div>`;
}

/**
 * The site index — the navigation used in the docs phone drawer (and on the
 * kept demo template). It is built from the library's own patterns:
 *
 *   - a Waterflow Select ("Jump to a page") with every destination grouped by
 *     section (Get started, Components, Resources); on a live page it is
 *     [data-water] and mounted by the instance, in the docs drawer it carries
 *     the same look and is wired to location.href by demo.js;
 *   - a Waterflow Tabs tablist ("Get started" / "Components" / "Resources")
 *     whose panels hold real <a href> links. The docs drawer gets click and
 *     arrow-key behaviour from demo.js.
 *
 * Every destination is a real anchor, so the links work without JavaScript
 * (a <noscript> style in the shell reveals all panels and hides the dead tab
 * and select controls) and search engines can follow them.
 */
export function siteIndex({ prefix, currentHref, live = false, context = 'nav' }) {
  const groups = SIDEBAR; // Get started, Components, Resources
  const slugs = ['guides', 'components', 'resources'];
  let activeGroup = 1;
  for (let i = 0; i < groups.length; i += 1) {
    if (groups[i].items.some((item) => item.href === currentHref)) {
      activeGroup = i;
      break;
    }
  }
  const water = live ? ' data-water' : '';

  const options = SIDEBAR.map((group) => {
    const items = group.items
      .map((item) => {
        const selected = item.href === currentHref ? ' selected' : '';
        return `<option value="${item.href}"${selected}>${esc(item.label)}</option>`;
      })
      .join('\n            ');
    return `          <optgroup label="${esc(group.title)}">
${items}
          </optgroup>`;
  }).join('\n');

  const tabs = groups
    .map((group, i) => {
      const selected = i === activeGroup;
      return `<button type="button" role="tab" id="${prefix}-tab-${slugs[i]}" aria-controls="${prefix}-panel-${slugs[i]}" aria-selected="${selected ? 'true' : 'false'}" tabindex="${selected ? '0' : '-1'}">${esc(group.title)}</button>`;
    })
    .join('\n          ');

  const panels = groups
    .map((group, i) => {
      const active = i === activeGroup;
      const links = group.items
        .map((item) => {
          const current = item.href === currentHref ? ' aria-current="page"' : '';
          const ext = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<li><a class="site-index__link" href="${item.href}"${current}${ext}><span class="site-index__name">${esc(item.label)}</span><span class="site-index__arrow" aria-hidden="true">→</span></a></li>`;
        })
        .join('\n            ');
      return `        <div class="site-index__panel" role="tabpanel" id="${prefix}-panel-${slugs[i]}" aria-labelledby="${prefix}-tab-${slugs[i]}"${active ? '' : ' hidden'}>
          <p class="site-index__panel-title">${esc(group.title)}</p>
          <ul class="site-index__links site-index__links--${slugs[i]}">
${links}
          </ul>
        </div>`;
    })
    .join('\n');

  const homeCurrent = currentHref === '/' ? ' aria-current="page"' : '';
  const mode = live ? 'water' : 'static';

  return `<div class="site-index site-index--${context}${live ? '' : ' site-index--static'}" data-site-index="${mode}">
        <div class="site-index__jump">
          <div class="site-index__jump-head">
            <label class="site-index__jump-label" for="${prefix}-jump">Jump to a page</label>
            <a class="site-index__home" href="/"${homeCurrent}><span class="site-index__name">Home</span><span class="site-index__arrow" aria-hidden="true">→</span></a>
          </div>
          <div class="site-index__select-wrap">
            <select class="site-index__select" id="${prefix}-jump" data-site-jump${water}>
${options}
            </select>
          </div>
        </div>
        <div class="site-index__tabs" role="tablist" aria-label="Page groups" id="${prefix}-tabs"${water}>
          ${tabs}
        </div>
        <div class="site-index__panels">
${panels}
        </div>
      </div>`;
}

/**
 * Persistent grouped sidebar for docs pages at >= 1280 px: Get started,
 * Components and Resources, with the current page marked aria-current.
 * Below 1280 px it is hidden and the topbar toggle opens the drawer instead.
 */
export function sidebarNav(currentHref) {
  const groups = SIDEBAR.map((group) => {
    const items = group.items
      .map((item) => {
        const current = item.href === currentHref ? ' aria-current="page"' : '';
        const ext = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        const arrow = item.external ? '<span class="doc-sidebar__arrow" aria-hidden="true">↗</span>' : '';
        return `          <li><a class="doc-sidebar__link" href="${item.href}"${current}${ext}>${esc(item.label)}${arrow}</a></li>`;
      })
      .join('\n');
    return `    <div class="doc-sidebar__group">
      <p class="doc-sidebar__title">${esc(group.title)}</p>
      <ul class="doc-sidebar__list">
${items}
      </ul>
    </div>`;
  }).join('\n');
  return `<nav class="doc-sidebar" aria-label="Documentation">
${groups}
  </nav>`;
}

/** The contents drawer opened by the topbar toggle at every width. */
export function docsNav(currentHref) {
  return `<nav class="docs-nav" id="docs-nav" aria-label="Site index" data-open="false" data-water-ui>
    <div class="docs-nav__scrim" id="docs-nav-scrim" aria-hidden="true"></div>
    <div class="docs-nav__panel">
      <div class="docs-nav__head">
        <p class="docs-nav__title">Site index</p>
        <button type="button" class="docs-nav__close" id="docs-nav-close" aria-label="Close site index">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      ${siteIndex({ prefix: 'docs-nav', currentHref, live: false, context: 'nav' })}
    </div>
  </nav>`;
}

/** Sticky top bar for docs pages. */
export function docTopbar({ showStatus }) {
  const status = showStatus
    ? `<span class="status-pill" id="wf-status" data-mode="booting" title="Renderer status">
        <span class="status-dot" aria-hidden="true"></span>
        <span id="wf-status-text">WAKING WATER</span>
      </span>`
    : '';
  return `<header class="doc-topbar">
  <div class="doc-topbar__inner">
    <a class="doc-brand brand-lockup" href="/" aria-label="Waterflow UI home">
      ${BRAND_MARK}
      <span class="brand">WATERFLOW<sup>°</sup></span>
    </a>
    <div class="doc-topbar__actions">
      ${status}
      <button type="button" class="docs-nav__toggle" id="docs-nav-toggle" aria-controls="docs-nav" aria-expanded="false" aria-label="Open site index">
        <span class="docs-nav__toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
  </div>
</header>`;
}

/** Footer sitemap for docs pages. */
export function docFooter() {
  const guides = SIDEBAR[0].items
    .map((item) => `<li><a href="${item.href}">${esc(item.label)}</a></li>`)
    .join('\n          ');
  const components = SIDEBAR[1].items
    .map((item) => `<li><a href="${item.href}">${esc(item.label)}</a></li>`)
    .join('\n          ');
  return `<footer class="doc-footer">
    <div class="doc-footer__inner">
      <div class="doc-footer__about">
        <p class="doc-footer__brand">Waterflow<sup>°</sup></p>
        <p class="doc-footer__meta">Version ${esc(SITE.version)} · ${esc(SITE.license)} license</p>
        <p class="doc-footer__credit">With thanks to <a href="${SITE.credit.href}" target="_blank" rel="noopener noreferrer">${esc(SITE.credit.label)}</a> — an early reference for material-led interface components. Here the material is water.</p>
        <p class="doc-footer__links"><a href="/docs/">Documentation</a> <span aria-hidden="true">·</span> <a href="/examples/plain.html">Plain example</a></p>
        <p class="doc-footer__links doc-footer__links--project"><a href="https://github.com/AIProS212026/waterflow-ui" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a> <span aria-hidden="true">·</span> <a href="https://github.com/AIProS212026" target="_blank" rel="noopener noreferrer">Author <span aria-hidden="true">↗</span></a> <span aria-hidden="true">·</span> <a href="mailto:Maplemule10001@gmail.com">Email</a></p>
      </div>
      <nav class="doc-footer__nav" aria-label="Site map">
        <div>
          <p class="doc-footer__head">Get started</p>
          <ul>
          ${guides}
          </ul>
        </div>
        <div>
          <p class="doc-footer__head">Components</p>
          <ul>
          ${components}
          </ul>
        </div>
      </nav>
    </div>
  </footer>`;
}

/**
 * No-JavaScript fallback: reveal every link panel, hide controls that need
 * script (the tablist and the jump select) and make the docs drawer/sidebar a
 * plain in-flow index. The anchors themselves are ordinary links.
 */
export const NO_SCRIPT_NAV_CSS = `
.site-index [role="tablist"],
.site-index__jump-label,
.site-index__select { display: none !important; }
.site-index__select-wrap::after { content: none !important; display: none !important; }
.site-index [role="tabpanel"][hidden] { display: block !important; }
.site-index__panel-title { display: block !important; }
.site-index [role="tabpanel"] + [role="tabpanel"] { margin-top: 18px; }
body[data-page="docs"] .docs-nav {
  position: static !important;
  inset: auto !important;
  z-index: auto !important;
  width: auto !important;
  height: auto !important;
  margin: 0 0 24px !important;
  transform: none !important;
  pointer-events: auto !important;
  overflow: visible !important;
}
body[data-page="docs"] .docs-nav__scrim,
body[data-page="docs"] .docs-nav__close,
body[data-page="docs"] .docs-nav__toggle { display: none !important; }
body[data-page="docs"] .docs-nav__panel {
  position: static !important;
  width: auto !important;
  max-width: none !important;
  max-height: none !important;
  padding: 0 !important;
  transform: none !important;
  visibility: visible !important;
  pointer-events: auto !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  overflow: visible !important;
}
body[data-page="docs"] .docs-nav__head { display: none !important; }
body[data-page="docs"] .doc-layout > .docs-nav { top: 0 !important; }
/* Without JavaScript the grouped sidebar is a plain in-flow list at every
   width, so every page stays reachable. */
body[data-page="docs"] .doc-sidebar {
  display: block !important;
  position: static !important;
  max-height: none !important;
  overflow: visible !important;
  padding: 16px 0 0 !important;
}
`;

/**
 * Full HTML document.
 * page: { kind, slug, url, title, description }
 */
export function renderShell({ page, body, showStatus = false }) {
  const canonical = `${SITE.url}${page.url}`;
  const launch = page.kind === 'launch';
  const demo = launch || page.kind === 'demo';
  const demoCss = demo ? '  <link rel="stylesheet" href="/demo/demo.css" />\n' : '';
  const noScript = launch ? '' : `  <noscript><style>${NO_SCRIPT_NAV_CSS}</style></noscript>\n`;
  const head = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#072a31" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(SITE.name)}" />
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.description)}" />
  <meta property="og:url" content="${canonical}" />
  <link rel="icon" type="image/svg+xml" href="/brand/favicon.svg" />
  <link rel="stylesheet" href="/dist/waterflow.min.css" />
  <link rel="stylesheet" href="/styles.css" />
${demoCss}${noScript}</head>`;

  if (launch) {
    return `${head}
<body data-page="launch" data-doc="home">
<a class="skip-link" href="#page">Skip to content</a>
${body}
<script type="module" src="/demo/demo.js"></script>
</body>
</html>
`;
  }

  if (demo) {
    return `${head}
<body data-page="demo" data-doc="demo">
<a class="skip-link" href="#page">Skip to content</a>
${body}
<script type="module" src="/demo/demo.js"></script>
</body>
</html>
`;
  }

  return `${head}
<body class="doc-body" data-page="docs" data-doc="${esc(page.slug)}">
<a class="skip-link" href="#doc-main">Skip to content</a>
${docTopbar({ showStatus })}
${body}
${themeDock()}
<script type="module" src="/demo/demo.js"></script>
</body>
</html>
`;
}

/** Shared code-block renderer with a copy button (docs pages). */
export function codeBlock({ label, code }, index = 0) {
  const lang = /^(html|markup)/i.test(label || '') ? 'html' : 'js';
  return `<figure class="doc-code">
  <figcaption class="doc-code__head">
    <span class="doc-code__label">${esc(label || 'Example')}</span>
    <button type="button" class="doc-code__copy" data-copy-code aria-label="Copy code: ${esc(label || 'Example')}">
      <svg class="doc-code__icon doc-code__icon--copy" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
      <svg class="doc-code__icon doc-code__icon--done" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="doc-code__copy-text">Copy</span>
    </button>
  </figcaption>
  <pre class="doc-code__pre" tabindex="0" role="region" aria-label="${esc(label || 'Code example')}" data-lang="${lang}"><code>${esc(code)}</code></pre>
</figure>`;
}
