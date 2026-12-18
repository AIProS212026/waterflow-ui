/**
 * Copy-link handle shared by the demo page's component headings.
 *
 * The anchor is a real in-page link to the demo band (#pool-<slug>, #current,
 * #launch, ...) so it works without JavaScript; demo.js intercepts clicks to
 * copy the full shareable URL to the clipboard and announce the result.
 */

export const LINK_ICON = `<svg class="kit-anchor__icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10.6 13.4a4 4 0 0 0 5.66 0l2.83-2.83a4 4 0 0 0-5.66-5.66l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13.4 10.6a4 4 0 0 0-5.66 0L4.91 13.43a4 4 0 0 0 5.66 5.66l1.1-1.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

export function anchorHandle(targetId, label, extraClass) {
  const cls = extraClass ? `kit-anchor ${extraClass}` : 'kit-anchor';
  return `<a class="${cls}" href="#${targetId}" data-copy-link aria-label="Copy link to ${label} demo" title="Copy link">${LINK_ICON}</a>`;
}
