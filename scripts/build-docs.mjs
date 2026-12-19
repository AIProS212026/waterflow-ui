#!/usr/bin/env node
/**
 * Waterflow UI documentation site generator.
 *
 * Zero dependencies, Node >= 18. Reads the content model in docs/ and writes
 * the complete static site to site/:
 *
 *   /                      live demo (all components, no code blocks)
 *   /docs/                 Getting started
 *   /docs/<slug>/          38 component pages + /docs/launch/
 *   /docs/getting-started/ 301 redirect to /docs/ (page + meta refresh fallback)
 *   /docs/themes/ /docs/api/ /docs/browser-support/
 *   404.html  sitemap.xml  robots.txt  _headers  _redirects
 *
 * Static assets are copied verbatim: dist/, brand/, styles.css, demo/demo.js
 * and examples/plain.html.
 *
 * Usage:
 *   node scripts/build-docs.mjs           build into site/
 *   node scripts/build-docs.mjs --check   verify site/ matches the sources (no writes)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { SITE, ALL_PAGES, COMPONENT_PAGES } from '../docs/manifest.mjs';
import { renderShell, themeDock, docFooter, esc, stripTags } from '../docs/templates/shell.mjs';
import { renderDemo } from '../docs/templates/demo.mjs';
import { renderComponent, componentMeta } from '../docs/templates/component.mjs';
import { renderGuide, guideMeta } from '../docs/templates/guide.mjs';
import { BRAND_MARK } from '../docs/templates/demo-parts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SITE_DIR = path.join(ROOT, 'site');
const PAGES_DIR = path.join(ROOT, 'docs', 'pages');
const CHECK = process.argv.includes('--check');

const DEMO_DESCRIPTION =
  'Waterflow UI live demo: thirty-eight real, accessible HTML controls whose pools bend a live snapshot of the page behind them, plus a full-viewport water launch screen, eight theme presets and a CSS still-water fallback. With thanks to LiquidGlass. Each component title links to its page for options, code and API.';

/** Copy a directory tree into the output file map (posix relative paths). */
function addTree(files, absDir, relDir) {
  const entries = fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(absDir, entry.name);
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) addTree(files, abs, rel);
    else if (entry.isFile()) files.set(rel, fs.readFileSync(abs));
  }
}

function addStatic(files) {
  addTree(files, path.join(ROOT, 'dist'), 'dist');
  addTree(files, path.join(ROOT, 'brand'), 'brand');
  addTree(files, path.join(ROOT, 'examples'), 'examples');
  files.set('styles.css', fs.readFileSync(path.join(ROOT, 'styles.css')));
  files.set('demo/demo.css', fs.readFileSync(path.join(ROOT, 'demo', 'demo.css')));
  files.set('demo/demo.js', fs.readFileSync(path.join(ROOT, 'demo', 'demo.js')));
}

async function loadPageModule(slug) {
  const url = pathToFileURL(path.join(PAGES_DIR, `${slug}.mjs`)).href;
  const mod = await import(url);
  return mod.default;
}

function render404() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#072a31" />
  <meta name="robots" content="noindex" />
  <title>Page not found — ${esc(SITE.name)}</title>
  <link rel="icon" type="image/svg+xml" href="/brand/favicon.svg" />
  <link rel="stylesheet" href="/dist/waterflow.min.css" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body class="doc-body" data-page="docs" data-doc="404">
<a class="skip-link" href="#doc-main">Skip to content</a>
<header class="doc-topbar">
  <div class="doc-topbar__inner">
    <a class="doc-brand brand-lockup" href="/" aria-label="Waterflow UI home">
      ${BRAND_MARK}
      <span class="brand">WATERFLOW<sup>°</sup></span>
    </a>
  </div>
</header>
<main class="doc-main doc-main--404" id="doc-main" tabindex="-1">
  <div class="doc-404">
    <p class="doc-kicker">404</p>
    <h1 class="doc-title">This page slipped under the tide.</h1>
    <p class="doc-lede">The address you opened is not part of the Waterflow UI documentation. Try the live demo, the guide, or one of the component pages.</p>
    <div class="doc-cards">
      <a class="doc-card" href="/"><span class="doc-card__kicker">Start here</span><span class="doc-card__title">Live demo</span></a>
      <a class="doc-card" href="/docs/"><span class="doc-card__kicker">Documentation</span><span class="doc-card__title">Getting started</span></a>
      <a class="doc-card" href="/docs/button/"><span class="doc-card__kicker">Component 01</span><span class="doc-card__title">Button</span></a>
    </div>
  </div>
</main>
${docFooter()}
${themeDock()}
<script type="module" src="/demo/demo.js"></script>
</body>
</html>
`;
}

function renderGettingStartedRedirect() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex" />
  <meta http-equiv="refresh" content="0; url=/docs/" />
  <link rel="canonical" href="${SITE.url}/docs/" />
  <title>Getting started — ${esc(SITE.name)}</title>
  <script>location.replace('/docs/' + location.hash);</script>
</head>
<body>
  <p>Getting started lives at <a href="/docs/">/docs/</a>.</p>
</body>
</html>
`;
}

const REDIRECTS = `/docs/getting-started/ /docs/ 301
/docs/getting-started /docs/ 301
`;

function sitemapXml(pages) {
  const urls = pages
    .map((p) => `  <url>\n    <loc>${esc(SITE.url + p.url)}</loc>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

const ROBOTS = `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`;

const HEADERS = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/*.html
  Cache-Control: public, max-age=0, must-revalidate

/docs/*
  Cache-Control: public, max-age=0, must-revalidate

/dist/*
  Cache-Control: public, max-age=3600

/brand/*
  Cache-Control: public, max-age=86400
`;

async function buildFiles() {
  const files = new Map();
  addStatic(files);

  for (const entry of ALL_PAGES) {
    if (entry.kind === 'demo') {
      const page = {
        kind: 'demo',
        slug: 'demo',
        url: '/',
        title: 'Waterflow UI — live water components demo',
        description: DEMO_DESCRIPTION,
      };
      files.set(entry.out, Buffer.from(renderShell({ page, body: renderDemo() }), 'utf8'));
      continue;
    }
    const mod = await loadPageModule(entry.slug);
    if (entry.kind === 'component') {
      const meta = componentMeta(entry);
      const page = { ...entry, ...meta };
      const body = renderComponent({ page, mod });
      const showStatus = entry.slug !== 'launch';
      files.set(entry.out, Buffer.from(renderShell({ page, body, showStatus }), 'utf8'));
    } else if (entry.kind === 'guide') {
      const meta = guideMeta(entry, mod);
      const page = { ...entry, ...meta };
      const body = renderGuide({ page, mod });
      files.set(entry.out, Buffer.from(renderShell({ page, body }), 'utf8'));
    } else {
      throw new Error(`build-docs: unknown page kind ${entry.kind}`);
    }
  }

  files.set('404.html', Buffer.from(render404(), 'utf8'));
  files.set('docs/getting-started/index.html', Buffer.from(renderGettingStartedRedirect(), 'utf8'));
  files.set('sitemap.xml', Buffer.from(sitemapXml(ALL_PAGES), 'utf8'));
  files.set('robots.txt', Buffer.from(ROBOTS, 'utf8'));
  files.set('_headers', Buffer.from(HEADERS, 'utf8'));
  files.set('_redirects', Buffer.from(REDIRECTS, 'utf8'));
  return files;
}

function walkDiskFiles(dir, rel = '') {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkDiskFiles(abs, r));
    else if (entry.isFile()) out.push(r);
  }
  return out;
}

async function main() {
  const files = await buildFiles();
  const sorted = [...files.keys()].sort();

  if (CHECK) {
    const problems = [];
    for (const rel of sorted) {
      const abs = path.join(SITE_DIR, ...rel.split('/'));
      if (!fs.existsSync(abs)) {
        problems.push(`missing  ${rel}`);
        continue;
      }
      const disk = fs.readFileSync(abs);
      if (!disk.equals(files.get(rel))) problems.push(`differs  ${rel}`);
    }
    for (const rel of walkDiskFiles(SITE_DIR)) {
      if (!files.has(rel)) problems.push(`stale    ${rel}`);
    }
    if (problems.length) {
      console.error(`site/ is out of date (${problems.length}):`);
      for (const p of problems) console.error(`  ${p}`);
      console.error('Run: node scripts/build-docs.mjs');
      process.exit(1);
    }
    console.log(`site/ is up to date — ${sorted.length} files checked.`);
    return;
  }

  fs.rmSync(SITE_DIR, { recursive: true, force: true });
  let bytes = 0;
  for (const rel of sorted) {
    const abs = path.join(SITE_DIR, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const buf = files.get(rel);
    fs.writeFileSync(abs, buf);
    bytes += buf.length;
  }
  const htmlCount = sorted.filter((r) => r.endsWith('.html')).length;
  console.log(`Built site/ — ${sorted.length} files (${htmlCount} pages, ${(bytes / 1024).toFixed(1)} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
