/**
 * Component page template: /docs/<slug>/ for the forty-six controls and the
 * launch screen (page 47). Order: breadcrumb → kicker + h1 + lede → live
 * sample (also the page's Waterflow capture root, #page) → what it does →
 * use it for / not for → options → markup & examples → API → accessibility →
 * related → previous/next pager, with an "On this page" rail on desktop.
 */

import { COMPONENT_PAGES, componentHref } from '../manifest.mjs';
import { docsNav, docFooter, codeBlock, esc, stripTags } from './shell.mjs';

const CSS_KINDS = {
  'toggle-group': 'toggle',
  'one-time-code': 'code',
  'date-picker': 'date',
  'time-picker': 'time',
  'colour-picker': 'color',
  'file-drop': 'filedrop',
  'dual-range': 'range',
  'tag-input': 'tag',
  'password-field': 'password',
  'tree-view': 'tree',
  'bottom-tab-bar': 'bottomtabs',
  'command-palette': 'commandpalette',
  'table-of-contents': 'toc',
  'notification-centre': 'notifications',
  'alert-banner': 'alert',
};
const cssKind = (slug) => CSS_KINDS[slug] || slug;

/** Remove the kit-card title heading from a component's live markup. */
function stripTitle(live, slug) {
  const re = /<h3 class="kit-card__title" id="[^"]+">[^<]+<\/h3>\n?/;
  if (!re.test(live)) throw new Error(`component "${slug}": live markup has no kit-card__title heading`);
  return live.replace(re, '');
}

function indent(text, spaces) {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() ? pad + line : line))
    .join('\n');
}

export function componentToc(mod) {
  return [
    { id: 'what-it-does', label: 'What it does' },
    { id: 'use-it-for', label: 'Use it for / Not for' },
    { id: 'options', label: 'Options' },
    { id: 'markup-examples', label: 'Markup & examples' },
    { id: 'api', label: 'API' },
    { id: 'accessibility', label: 'Accessibility' },
    { id: 'related', label: 'Related' },
  ];
}

function tocHtml(items) {
  const links = items
    .map((item) => `        <li><a class="toc__link" href="#${item.id}">${esc(item.label)}</a></li>`)
    .join('\n');
  return `<aside class="doc-toc" aria-label="On this page">
      <p class="doc-toc__title">On this page</p>
      <ul class="doc-toc__list">
${links}
      </ul>
    </aside>`;
}

export function renderComponent({ page, mod }) {
  const { slug, num, name } = page;
  const idx = COMPONENT_PAGES.findIndex((c) => c.slug === slug);
  const prev = idx > 0 ? COMPONENT_PAGES[idx - 1] : null;
  const next = idx < COMPONENT_PAGES.length - 1 ? COMPONENT_PAGES[idx + 1] : null;

  const sampleBody = stripTitle(mod.live, slug);
  const toastDock =
    slug === 'toast'
      ? `\n        <div class="toast-dock toast-dock--inline" data-water-ui>
          <output id="demo-toast" data-water aria-live="polite" aria-atomic="true"></output>
        </div>`
      : '';

  const useItems = (mod.useFor || []).map((item) => `          <li>${item}</li>`).join('\n');
  const notItems = (mod.notFor || []).map((item) => `          <li>${item}</li>`).join('\n');
  const optionRows = (mod.options || [])
    .map(
      (row) =>
        `          <div class="doc-dl__row">\n            <dt>${row.term}</dt>\n            <dd>${row.html}</dd>\n          </div>`
    )
    .join('\n');
  const codeBlocks = (mod.code || []).map((block, i) => codeBlock(block, i)).join('\n');
  const apiRows = (mod.api || [])
    .map(([member, desc]) => `            <tr><th scope="row"><code>${esc(member)}</code></th><td>${desc}</td></tr>`)
    .join('\n');
  const a11yItems = (mod.a11y || []).map((item) => `          <li>${item}</li>`).join('\n');

  const related = [];
  if (prev) related.push({ href: componentHref(prev.slug), num: prev.num, name: prev.name, note: 'Previous component' });
  if (next) related.push({ href: componentHref(next.slug), num: next.num, name: next.name, note: 'Next component' });
  related.push({ href: '/docs/api/', num: 'API', name: 'API reference', note: 'Every option, member, event and styling hook' });
  const relatedCards = related
    .map(
      (r) =>
        `        <a class="doc-card" href="${r.href}"><span class="doc-card__kicker">${esc(r.note)}</span><span class="doc-card__title">${r.num && r.num !== 'API' ? `<span class="doc-card__num">${esc(r.num)}</span> ` : ''}${esc(r.name)}</span></a>`
    )
    .join('\n');

  const pagerPrev = prev
    ? `<a class="doc-pager__link doc-pager__link--prev" href="${componentHref(prev.slug)}" rel="prev"><span class="doc-pager__dir">← Previous</span><span class="doc-pager__name"><span class="doc-pager__num">${esc(prev.num)}</span> ${esc(prev.name)}</span></a>`
    : `<span class="doc-pager__link doc-pager__link--empty"><span class="doc-pager__dir">← Previous</span><span class="doc-pager__name">Start of components</span></span>`;
  const pagerNext = next
    ? `<a class="doc-pager__link doc-pager__link--next" href="${componentHref(next.slug)}" rel="next"><span class="doc-pager__dir">Next →</span><span class="doc-pager__name"><span class="doc-pager__num">${esc(next.num)}</span> ${esc(next.name)}</span></a>`
    : `<span class="doc-pager__link doc-pager__link--empty"><span class="doc-pager__dir">Next →</span><span class="doc-pager__name">End of components</span></span>`;

  const toc = tocHtml(componentToc(mod));

  return `<main class="doc-main" id="doc-main" tabindex="-1">
  <div class="doc-layout">
    ${docsNav(componentHref(slug))}
    <article class="doc-article">
      <nav class="doc-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Demo</a></li>
          <li><a href="/docs/">Docs</a></li>
          <li><span aria-current="page">${esc(name)}</span></li>
        </ol>
      </nav>

      <header class="doc-header">
        <p class="doc-kicker">Component ${esc(num)}</p>
        <h1 class="doc-title" id="doc-title">${esc(name)}</h1>
        <p class="doc-lede">${esc(page.summary)}</p>
      </header>

      <section class="kit-card kit-card--${cssKind(slug)} doc-sample" id="page" aria-label="Live sample: ${esc(name)}">
        <div class="kit-live">
${indent(sampleBody, 10)}
        </div>${toastDock}
      </section>

      <section class="doc-section" aria-labelledby="what-it-does">
        <h2 id="what-it-does">What it does</h2>
        ${mod.what}
      </section>

      <section class="doc-section" aria-labelledby="use-it-for">
        <h2 id="use-it-for">Use it for / Not for</h2>
        <div class="doc-use-grid">
          <div class="doc-use doc-use--yes">
            <h3 id="use-it-for-heading">Use it for</h3>
            <ul class="doc-list">
${useItems}
            </ul>
          </div>
          <div class="doc-use doc-use--no">
            <h3 id="not-for-heading">Not for</h3>
            <ul class="doc-list">
${notItems}
            </ul>
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="options">
        <h2 id="options">Options</h2>
        <dl class="doc-dl">
${optionRows}
        </dl>
      </section>

      <section class="doc-section" aria-labelledby="markup-examples">
        <h2 id="markup-examples">Markup &amp; examples</h2>
${codeBlocks}
      </section>

      <section class="doc-section" aria-labelledby="api">
        <h2 id="api">API</h2>
        <div class="table-scroll" role="region" aria-label="API reference table" tabindex="0">
          <table class="doc-table">
            <thead>
              <tr><th scope="col">Member</th><th scope="col">Description</th></tr>
            </thead>
            <tbody>
${apiRows}
            </tbody>
          </table>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="accessibility">
        <h2 id="accessibility">Accessibility</h2>
        <ul class="doc-list">
${a11yItems}
        </ul>
      </section>

      <section class="doc-section" aria-labelledby="related">
        <h2 id="related">Related</h2>
        <div class="doc-cards">
${relatedCards}
        </div>
      </section>

      <nav class="doc-pager" aria-label="Component pages">
        ${pagerPrev}
        ${pagerNext}
      </nav>
    </article>
    ${toc}
  </div>
  ${docFooter()}
</main>`;
}

export function componentMeta(page) {
  return {
    title: `${page.name} — Waterflow UI`,
    description: page.summary,
  };
}
