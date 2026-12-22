/**
 * Guide page template: /docs/ (Getting started), /docs/themes/, /docs/api/,
 * /docs/browser-support/. Renders a block list from docs/pages/<slug>.mjs.
 */

import { sidebarNav, docsNav, docFooter, docCrumb, codeBlock, esc } from './shell.mjs';
import { SIDEBAR } from '../manifest.mjs';

const slugToUrl = (slug) => (slug === 'getting-started' ? '/docs/' : `/docs/${slug}/`);

function tocFor(blocks) {
  return blocks.filter((b) => b.h2 && b.id).map((b) => ({ id: b.id, label: b.h2 }));
}

function renderTable(block) {
  const { label, head, rows } = block.table;
  const th = head.map((h) => `<th scope="col">${h}</th>`).join('');
  const tr = rows
    .map((row) => `            <tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`)).join('')}</tr>`)
    .join('\n');
  return `      <div class="table-scroll" role="region" aria-label="${esc(label || 'Table')}" tabindex="0">
        <table class="doc-table">
          <thead>
            <tr>${th}</tr>
          </thead>
          <tbody>
${tr}
          </tbody>
        </table>
      </div>`;
}

function renderBlock(block) {
  if (block.h2) {
    return `      <h2 id="${esc(block.id)}">${esc(block.h2)}</h2>`;
  }
  if (block.h3) {
    const id = block.id ? ` id="${esc(block.id)}"` : '';
    return `      <h3${id}>${esc(block.h3)}</h3>`;
  }
  if (block.p) {
    return `      <p>${block.p}</p>`;
  }
  if (block.code) {
    return codeBlock(block.code);
  }
  if (block.list) {
    const tag = block.ordered ? 'ol' : 'ul';
    const items = block.list.map((item) => `        <li>${item}</li>`).join('\n');
    return `      <${tag} class="doc-list">\n${items}\n      </${tag}>`;
  }
  if (block.table) {
    return renderTable(block);
  }
  if (block.dl) {
    const rows = block.dl
      .map(
        ([term, html]) =>
          `        <div class="doc-dl__row">\n          <dt>${term}</dt>\n          <dd>${html}</dd>\n        </div>`
      )
      .join('\n');
    return `      <dl class="doc-dl">\n${rows}\n      </dl>`;
  }
  if (block.links) {
    const cards = block.links
      .map(
        (l) =>
          `        <a class="doc-card" href="${l.href}"><span class="doc-card__title">${esc(l.label)}</span><span class="doc-card__note">${esc(l.text)}</span></a>`
      )
      .join('\n');
    return `      <div class="doc-cards">\n${cards}\n      </div>`;
  }
  if (block.callout) {
    return `      <aside class="doc-callout">${block.callout}</aside>`;
  }
  if (block.componentsIndex) {
    const groups = SIDEBAR.slice(1, -1)
      .map((group) => {
        const items = group.items
          .map((item) => `            <li><a href="${item.href}"><span class="doc-index__num" aria-hidden="true">${esc(item.num)}</span> ${esc(item.label)}</a></li>`)
          .join('\n');
        return `        <section class="doc-index__group" aria-labelledby="index-${group.title.toLowerCase()}">
          <h3 id="index-${group.title.toLowerCase()}">${esc(group.title)} <span class="doc-index__count">${group.items.length}</span></h3>
          <ul class="doc-index__list">
${items}
          </ul>
        </section>`;
      })
      .join('\n');
    return `      <div class="doc-index">
${groups}
      </div>`;
  }
  throw new Error(`guide: unknown block ${JSON.stringify(Object.keys(block))}`);
}

export function renderGuide({ page, mod }) {
  const isStart = page.slug === 'getting-started';
  const toc = tocFor(mod.blocks);
  const tocLinks = toc
    .map((item) => `        <li><a class="toc__link" href="#${item.id}">${esc(item.label)}</a></li>`)
    .join('\n');
  const body = mod.blocks.map(renderBlock).join('\n');
  const crumbItems = isStart
    ? [{ label: 'Introduction' }]
    : [{ label: 'Docs', href: '/docs/' }, { label: page.name }];

  return `<main class="doc-main" id="doc-main" tabindex="-1">
  <div class="doc-layout">
    ${sidebarNav(slugToUrl(page.slug))}
    <article class="doc-article doc-article--guide">
      ${docCrumb(crumbItems)}

      <header class="doc-header">
        <p class="doc-kicker">${isStart ? 'Get started' : 'Guide'}</p>
        <h1 class="doc-title" id="doc-title">${esc(page.name)}</h1>
        <p class="doc-lede">${esc(mod.lede)}</p>
      </header>

      <div class="doc-prose">
${body}
      </div>
    </article>
    <aside class="doc-toc" aria-label="On this page">
      <p class="doc-toc__title">On this page</p>
      <ul class="doc-toc__list">
${tocLinks}
      </ul>
    </aside>
  </div>
  ${docsNav(slugToUrl(page.slug))}
  ${docFooter()}
</main>`;
}

export function guideMeta(page, mod) {
  const text = mod.lede.replace(/\s+/g, ' ').trim();
  const description = text.length > 220 ? `${text.slice(0, 217).replace(/\s+\S*$/, '')}…` : text;
  return {
    title: `${page.name} — Waterflow UI`,
    description,
  };
}
