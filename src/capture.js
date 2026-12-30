/**
 * Backdrop capture.
 *
 * Waterflow does not redraw the page inside WebGL.  It takes a snapshot of
 * the real page DOM inside a capture root (default: <body>), with the water
 * UI removed, serialises that clone as an SVG <foreignObject> and draws the
 * image into a 2D canvas.  The canvas becomes the backdrop texture sampled by
 * the water shader, so the pixels bending inside a pool are the page's own
 * content.
 *
 * Only HTML and CSS are captured: <canvas>, WebGL, video, iframes and
 * external resources referenced by URL do not appear in the snapshot.
 * Same-origin @font-face files are inlined as data: URIs so the snapshot lays
 * text out with the live page's fonts instead of fallback metrics.
 * Current form state — text input, textarea, checkbox/radio, select,
 * progress and meter values — is copied from the live DOM into the clone
 * before serialising, so a typed value or a ticked box is part of the
 * backdrop; password, file and hidden input values are never copied.
 * Cross-origin stylesheets are skipped because their cssRules are
 * unreadable.  If a browser refuses the snapshot (load error, timeout or
 * tainted canvas) the caller falls back to the plain CSS still-water look.
 */

const XHTML_NS = 'http://www.w3.org/1999/xhtml';
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_CAPTURE_SIDE = 4096;
const MAX_CAPTURE_PIXELS = 4.6e6;
const EXCLUDE_SELECTOR = '[data-water-ui], [data-water-no-capture], .wf-canvas, .wf-pool';

// One offscreen 2D canvas is reused across captures.  Allocating a fresh
// canvas per recapture reallocated its backing store (up to 40 MB at the
// desktop DPR2 window budget) every time; resizing only when the pixel size
// actually changes also lets the browser keep the same drawing buffer.
let captureCanvas2d = null;
let captureCtx2d = null;

export function collectDocumentCss() {
  let css = '';
  for (const sheet of Array.from(document.styleSheets)) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!rules) continue;
    for (const rule of Array.from(rules)) {
      css += `${rule.cssText}\n`;
    }
  }
  return css;
}

// The snapshot is rasterised from an SVG <img>, which cannot fetch external
// subresources.  A webfont declared as url("/fonts/x.ttf") silently fails
// inside the snapshot, so the clone lays text out with fallback metrics and
// the page drifts by tens of px — headings above a pool then bleed into its
// top-rim refraction.  Inline same-origin @font-face files as data: URIs
// (fetched once per URL and cached in memory) before the CSS is absolutised.
const fontDataUriCache = new Map();

async function fetchFontDataUri(url) {
  if (fontDataUriCache.has(url)) return fontDataUriCache.get(url);
  const pending = (async () => {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`font request failed: ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    const type = res.headers.get('content-type') || 'font/woff2';
    return `data:${type};base64,${btoa(binary)}`;
  })();
  fontDataUriCache.set(url, pending);
  try {
    return await pending;
  } catch (err) {
    fontDataUriCache.delete(url);
    throw err;
  }
}

function resolveSameOriginUrl(raw) {
  try {
    const resolved = new URL(raw, document.baseURI);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      if (resolved.origin === window.location.origin) return resolved.href;
    }
  } catch {
    /* not a fetchable URL */
  }
  return null;
}

/**
 * Rewrite url(...) references inside same-origin @font-face rules to data:
 * URIs so the snapshot SVG lays text out with the live page's fonts.  Any URL
 * that is cross-origin, already a data: URI or fails to load is left as-is.
 */
export async function inlineSameOriginFontFaces(css) {
  if (!css || css.indexOf('@font-face') === -1) return css;
  const blockRe = /@font-face\s*\{[^}]*\}/g;
  const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
  const blocks = css.match(blockRe);
  if (!blocks || !blocks.length) return css;
  const urls = new Set();
  for (const block of blocks) {
    urlRe.lastIndex = 0;
    let m;
    while ((m = urlRe.exec(block))) {
      const raw = m[2].trim();
      if (!raw || raw.startsWith('data:')) continue;
      const href = resolveSameOriginUrl(raw);
      if (href) urls.add(href);
    }
  }
  if (!urls.size) return css;
  const dataUris = new Map();
  await Promise.all(
    Array.from(urls).map(async (href) => {
      try {
        dataUris.set(href, await fetchFontDataUri(href));
      } catch {
        /* leave the original URL: the fallback is the pre-existing behaviour */
      }
    })
  );
  if (!dataUris.size) return css;
  return css.replace(blockRe, (block) =>
    block.replace(urlRe, (match, quote, raw) => {
      const trimmed = String(raw).trim();
      if (!trimmed || trimmed.startsWith('data:')) return match;
      const href = resolveSameOriginUrl(trimmed);
      const data = href ? dataUris.get(href) : null;
      return data ? `url("${data}")` : match;
    })
  );
}

const VIEWPORT_UNIT_RE =
  /(^|[^A-Za-z0-9_.-])(-?(?:\d+\.?\d*|\.\d+))(svw|lvw|dvw|vw|svh|lvh|dvh|vh|svmin|lvmin|dvmin|vmin|svmax|lvmax|dvmax|vmax)(?![A-Za-z0-9_-])/gi;

function replaceViewportUnits(chunk, vw, vh) {
  const vmin = Math.min(vw, vh);
  const vmax = Math.max(vw, vh);
  return chunk.replace(VIEWPORT_UNIT_RE, (match, lead, num, unit) => {
    const u = unit.toLowerCase();
    const basis = u.endsWith('vw') ? vw : u.endsWith('vh') ? vh : u.endsWith('vmin') ? vmin : vmax;
    const px = Math.round(((parseFloat(num) * basis) / 100) * 1000) / 1000;
    return `${lead}${px}px`;
  });
}

/**
 * Firefox resolves vw/vh inside the snapshot SVG against the raster target
 * (pixelW × pixelH) instead of the page's CSS viewport.  A downscaled
 * snapshot then lays out at the wrong scale — e.g. --u: min(1vw, 3.9px)
 * collapses to 1.5px on a 151×4096 capture, and pool pixels refract the
 * wrong region of the page.  Rewrite every viewport-unit token outside
 * strings and comments to px computed from the live viewport so all engines
 * lay the snapshot out exactly as the page was laid out when captured.
 */
export function absolutizeViewportUnits(text, vw, vh) {
  if (!text) return text;
  const width = Number.isFinite(vw) && vw > 0 ? vw : 0;
  const height = Number.isFinite(vh) && vh > 0 ? vh : 0;
  if (!width || !height) return text;
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? text.length : end + 2;
      out += text.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== ch) {
        if (text[j] === '\\') j += 1;
        j += 1;
      }
      const stop = Math.min(text.length, j + 1);
      out += text.slice(i, stop);
      i = stop;
      continue;
    }
    let j = i;
    while (j < text.length && text[j] !== '"' && text[j] !== "'" && !(text[j] === '/' && text[j + 1] === '*')) j += 1;
    out += replaceViewportUnits(text.slice(i, j), width, height);
    i = j;
  }
  return out;
}

/**
 * Ask the engine for the px value of 100vw and 100vh on the live page.  This
 * honours the browser's own viewport semantics (classic scrollbars, mobile
 * large/small viewport choice) better than innerWidth/innerHeight.  The probe
 * is marked data-water-ui and lives outside the capture root, so the library's
 * mutation observer ignores it and captureBackdrop removes it before cloning.
 */
function liveViewportUnits() {
  const docEl = document.documentElement;
  let width = window.innerWidth || (docEl && docEl.clientWidth) || 0;
  let height = window.innerHeight || (docEl && docEl.clientHeight) || 0;
  try {
    const probe = document.createElement('div');
    probe.setAttribute('data-water-ui', '');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed!important;left:-9999px!important;top:0!important;' +
      'width:100vw!important;height:100vh!important;visibility:hidden!important;' +
      'pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;';
    (docEl || document.body).appendChild(probe);
    const rect = probe.getBoundingClientRect();
    if (rect.width > 0) width = rect.width;
    if (rect.height > 0) height = rect.height;
    probe.remove();
  } catch {
    /* fall back to innerWidth / innerHeight */
  }
  return { width, height };
}

function effectiveBackground(root) {
  let el = root;
  while (el && el.nodeType === 1) {
    const bg = window.getComputedStyle(el).backgroundColor;
    if (bg && bg !== 'transparent' && !/^rgba\(0,\s*0,\s*0,\s*0\)$/.test(bg)) return bg;
    el = el.parentElement;
  }
  return '#ffffff';
}

function copyAttr(source, target, name) {
  if (source && source.hasAttribute(name)) target.setAttribute(name, source.getAttribute(name));
}

/**
 * Copy every data-* attribute from a live element onto its snapshot twin.
 * Site styles commonly scope themselves to data attributes on <html> or
 * <body> (for example body[data-page="demo"] or html[data-water-theme]).
 * Without these attributes the cloned page inside the snapshot loses that
 * scoped CSS and lays out differently from the live page, so the captured
 * backdrop no longer lines up with the pools that refract it.
 */
function copyDataAttrs(source, target) {
  if (!source || !source.attributes || !target || !target.setAttribute) return;
  for (const attr of Array.from(source.attributes)) {
    if (attr.name && attr.name.slice(0, 5).toLowerCase() === 'data-') {
      target.setAttribute(attr.name, attr.value);
    }
  }
}

function resetCloneBox(clone, width) {
  clone.style.width = `${width}px`;
  clone.style.maxWidth = 'none';
  clone.style.minWidth = '0';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';
  clone.style.boxSizing = 'border-box';
}

/**
 * Water UI elements are painted live over the canvas, so they must not appear
 * in the snapshot.  Removing them outright would collapse their layout box
 * (shifting everything after an in-flow button or slider), so each one is
 * swapped for an invisible placeholder of the same size and position.
 */
function blankWaterUi(root, clone) {
  const liveUi = Array.from(root.querySelectorAll(EXCLUDE_SELECTOR));
  const cloneUi = Array.from(clone.querySelectorAll(EXCLUDE_SELECTOR));
  for (let i = 0; i < cloneUi.length && i < liveUi.length; i += 1) {
    const cloneEl = cloneUi[i];
    if (!cloneEl.parentNode) continue;
    const liveEl = liveUi[i];
    const rect = liveEl.getBoundingClientRect();
    // Match the live element's own box model: a content-box placeholder for a
    // bordered/padded control grows past the measured border-box rect and
    // pushes the layout below it down by the border+padding; an inline control
    // turned into a block placeholder breaks the surrounding text line.
    const liveDisplay = getComputedStyle(liveEl).display || 'block';
    const placeholder = document.createElementNS(XHTML_NS, 'div');
    const cls = cloneEl.getAttribute('class');
    if (cls) placeholder.setAttribute('class', cls);
    const style = cloneEl.getAttribute('style') || '';
    const w = Math.round(rect.width * 100) / 100;
    const h = Math.round(rect.height * 100) / 100;
    placeholder.setAttribute(
      'style',
      `${style};box-sizing:border-box;display:${liveDisplay};width:${w}px;height:${h}px;min-width:0;max-width:none;visibility:hidden;overflow:hidden;`
    );
    placeholder.setAttribute('aria-hidden', 'true');
    cloneEl.replaceWith(placeholder);
  }
}

const FORM_STATE_SELECTOR = 'input, textarea, select, progress, meter';

/** Input types whose current value must never be copied into the snapshot. */
const PRIVATE_INPUT_TYPES = new Set(['password', 'file', 'hidden']);

function syncSelectState(live, clone) {
  const liveOptions = live.options;
  const cloneOptions = clone.options;
  if (!liveOptions || !cloneOptions || liveOptions.length !== cloneOptions.length) return;
  for (let i = 0; i < liveOptions.length; i += 1) {
    if (liveOptions[i].selected) cloneOptions[i].setAttribute('selected', '');
    else cloneOptions[i].removeAttribute('selected');
  }
}

/**
 * Copy the live form state into the cloned subtree. cloneNode(true) copies
 * attributes but not properties, so without this a typed value, a checked
 * box, a chosen option or a moved range thumb would revert to its default
 * markup in the snapshot. Password, file and hidden inputs are skipped.
 */
function syncFormState(root, clone) {
  const liveControls = Array.from(root.querySelectorAll(FORM_STATE_SELECTOR));
  const cloneControls = Array.from(clone.querySelectorAll(FORM_STATE_SELECTOR));
  if (liveControls.length !== cloneControls.length) return;
  for (let i = 0; i < liveControls.length; i += 1) {
    const live = liveControls[i];
    const copy = cloneControls[i];
    if (live.tagName !== copy.tagName) continue;
    if (live.tagName === 'INPUT') {
      const type = (live.getAttribute('type') || 'text').toLowerCase();
      if (PRIVATE_INPUT_TYPES.has(type)) continue;
      if (type === 'checkbox' || type === 'radio') {
        if (live.checked) copy.setAttribute('checked', '');
        else copy.removeAttribute('checked');
        continue;
      }
      const value = String(live.value ?? '');
      const attr = live.getAttribute('value');
      if (attr === null ? value !== '' : attr !== value) copy.setAttribute('value', value);
    } else if (live.tagName === 'TEXTAREA') {
      const value = String(live.value ?? '');
      if (copy.textContent !== value) copy.textContent = value;
    } else if (live.tagName === 'SELECT') {
      syncSelectState(live, copy);
    } else if (live.tagName === 'PROGRESS' || live.tagName === 'METER') {
      const valueAttr = live.getAttribute('value');
      if (valueAttr === null) copy.removeAttribute('value');
      else if (copy.getAttribute('value') !== valueAttr) copy.setAttribute('value', valueAttr);
    }
  }
}

function buildSnapshotSvg(root, css, width, height, pixelW, pixelH, background, viewport, windowTop, windowHeight, preparedCss) {
  const isBody = root === document.body;
  const viewportW = viewport && viewport.width > 0 ? viewport.width : width;
  const viewportH = viewport && viewport.height > 0 ? viewport.height : height;
  const clipTop = Number.isFinite(windowTop) ? windowTop : 0;
  const clipHeight = Number.isFinite(windowHeight) && windowHeight > 0 ? windowHeight : height;
  const snapshotCss = typeof preparedCss === 'string'
    ? preparedCss
    : absolutizeViewportUnits(css, viewportW, viewportH);
  const clone = root.cloneNode(true);
  syncFormState(root, clone);
  blankWaterUi(root, clone);
  clone.querySelectorAll('script, noscript, template').forEach((node) => node.remove());
  clone.querySelectorAll('[style]').forEach((node) => {
    const raw = node.getAttribute('style');
    if (!raw) return;
    const fixed = absolutizeViewportUnits(raw, viewportW, viewportH);
    if (fixed !== raw) node.setAttribute('style', fixed);
  });

  const html = document.createElementNS(XHTML_NS, 'html');
  const docEl = document.documentElement;
  for (const attr of ['lang', 'dir', 'class']) copyAttr(docEl, html, attr);
  copyDataAttrs(docEl, html);
  const docStyle = docEl.getAttribute('style') || '';
  html.setAttribute('style', `margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;${docStyle}`);

  const head = document.createElementNS(XHTML_NS, 'head');
  const styleEl = document.createElementNS(XHTML_NS, 'style');
  styleEl.setAttribute('type', 'text/css');
  styleEl.textContent = snapshotCss;
  head.appendChild(styleEl);
  html.appendChild(head);

  let body;
  if (isBody) {
    resetCloneBox(clone, width);
    copyDataAttrs(document.body, clone);
    body = clone;
  } else {
    body = document.createElementNS(XHTML_NS, 'body');
    copyAttr(document.body, body, 'class');
    copyDataAttrs(document.body, body);
    const bodyStyle = document.body.getAttribute('style') || '';
    body.setAttribute('style', `${bodyStyle};margin:0;padding:0;`);

    const wrapper = document.createElementNS(XHTML_NS, 'div');
    wrapper.setAttribute(
      'style',
      `margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:${background};`
    );
    resetCloneBox(clone, width);
    wrapper.appendChild(clone);
    body.appendChild(wrapper);
  }
  html.appendChild(body);

  // The SVG viewport is the captured window's CSS size (not the pixel size)
  // so media queries resolve at the page's width; viewport units were already
  // rewritten to px above because Firefox ignores this viewport for vw/vh.
  // The foreignObject lays the whole page out at width × height inside a
  // clipping box and shifts it up by clipTop, so the window slice
  // [clipTop, clipTop + clipHeight] rasterises crisp at pixelW × pixelH.
  // (An outer SVG viewBox crop is ignored by WebKit for foreignObject content,
  // hence the DOM-level translate + overflow:hidden clip.)
  const xhtml = new XMLSerializer().serializeToString(html);
  return (
    `<svg xmlns="${SVG_NS}" width="${width}" height="${clipHeight}" viewBox="0 0 ${width} ${clipHeight}">` +
    `<foreignObject x="0" y="0" width="${width}" height="${clipHeight}">` +
    `<div xmlns="${XHTML_NS}" style="position:relative;width:${width}px;height:${clipHeight}px;overflow:hidden;">` +
    `<div style="position:absolute;left:0;top:${-clipTop}px;width:${width}px;height:${height}px;">` +
    `${xhtml}</div></div>` +
    `</foreignObject>` +
    `</svg>`
  );
}

function loadImage(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Backdrop snapshot timed out'));
    }, timeoutMs);

    img.decoding = 'sync';
    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error('Backdrop snapshot image failed to load'));
    };
    img.src = url;
  });
}

/** Thrown when a capture is superseded before it could finish (e.g. a newer
 *  theme click arrived while this theme snapshot was still loading). */
function captureSupersededError() {
  const err = new Error('capture-superseded');
  err.waterflowSuperseded = true;
  return err;
}

/**
 * @param {HTMLElement} rootEl  The capture root (its rect defines the snapshot).
 * @param {{ scale?: number, maxTextureSide?: number, maxPixels?: number, window?: { top?: number, height?: number } | null, cssCache?: { key?: string, css?: string } | null, refreshCss?: boolean, signal?: AbortSignal | null }} options
 *   `window` optionally captures only a horizontal slice of the root, measured
 *   in root CSS pixels from the top. When omitted the whole root is captured
 *   (the historical behaviour). The renderer maps that slice through
 *   `snapshot.window`; `snapshot.page` records the full root size.
 *   `cssCache` lets a caller reuse the absolutized document CSS across
 *   recaptures at the same viewport size (scroll windows); pass
 *   `refreshCss: true` whenever stylesheets or root classes may have changed.
 * @returns {Promise<{ canvas: HTMLCanvasElement, width: number, height: number, pixelWidth: number, pixelHeight: number, background: string, window: { x: number, y: number, width: number, height: number }, page: { width: number, height: number } }>}
 */
export async function captureBackdrop(rootEl, { scale = 2, maxTextureSide = MAX_CAPTURE_SIDE, maxPixels = MAX_CAPTURE_PIXELS, window: windowOption = null, cssCache = null, refreshCss = false, signal = null } = {}) {
  if (signal && signal.aborted) throw captureSupersededError();
  // Make sure document fonts are ready before cloning.
  try {
    await document.fonts.ready;
  } catch {
    /* fonts API optional */
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (signal && signal.aborted) throw captureSupersededError();

  const rect = rootEl.getBoundingClientRect();
  const width = Math.round(rect.width * 100) / 100;
  const height = Math.round(rect.height * 100) / 100;
  if (width < 20 || height < 20) {
    throw new Error('Page has no measurable layout');
  }

  // Optional viewport-window slice (root CSS px).  Capturing only the slice in
  // view keeps the texture at full DPR instead of scaling a 10,000 px page down
  // to one capped texture.
  let winTop = 0;
  let winHeight = height;
  if (windowOption && Number.isFinite(windowOption.height) && windowOption.height > 0) {
    winHeight = Math.max(32, Math.min(height, Number(windowOption.height)));
    const rawTop = Number.isFinite(windowOption.top) ? Number(windowOption.top) : 0;
    winTop = Math.max(0, Math.min(height - winHeight, rawTop));
    winTop = Math.round(winTop * 100) / 100;
    winHeight = Math.round(winHeight * 100) / 100;
  }

  // The snapshot is uploaded as ONE texture, so its long side must fit the
  // device's MAX_TEXTURE_SIZE (or the capture cap, whichever is smaller).  Do not
  // floor the scale: a floor such as 0.5 can push pixelHeight past a 4096 px
  // mobile limit, texImage2D then fails with INVALID_VALUE, and every pool ends
  // up sampling an incomplete (black) backdrop with no error reported.
  const textureSide = Number.isFinite(maxTextureSide) && maxTextureSide > 0 ? maxTextureSide : MAX_CAPTURE_SIDE;
  const limit = Math.max(64, Math.min(textureSide, MAX_CAPTURE_SIDE));
  const sideScale = limit / Math.max(width, winHeight);
  const pixelScale = Math.sqrt(Math.max(1, maxPixels) / (width * winHeight));
  const captureScale = Math.max(0.01, Math.min(scale, sideScale, pixelScale));

  const pixelW = Math.min(limit, Math.max(1, Math.round(width * captureScale)));
  const pixelH = Math.min(limit, Math.max(1, Math.round(winHeight * captureScale)));

  const background = effectiveBackground(rootEl);
  const viewport = liveViewportUnits();
  const cssKey = `${Math.round(viewport.width * 100) / 100}x${Math.round(viewport.height * 100) / 100}`;
  let snapshotCss = null;
  if (cssCache && !refreshCss && cssCache.key === cssKey && typeof cssCache.css === 'string') {
    snapshotCss = cssCache.css;
  } else {
    let documentCss = collectDocumentCss();
    try {
      documentCss = await inlineSameOriginFontFaces(documentCss);
    } catch {
      /* fall back to the raw CSS (fonts fail inside the SVG <img>) */
    }
    snapshotCss = absolutizeViewportUnits(documentCss, viewport.width, viewport.height);
    if (cssCache) {
      cssCache.key = cssKey;
      cssCache.css = snapshotCss;
    }
  }
  if (signal && signal.aborted) throw captureSupersededError();
  const svg = buildSnapshotSvg(rootEl, '', width, height, pixelW, pixelH, background, viewport, winTop, winHeight, snapshotCss);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  let img;
  if (signal) {
    img = await new Promise((resolve, reject) => {
      let settled = false;
      const onAbort = () => {
        if (settled) return;
        settled = true;
        reject(captureSupersededError());
      };
      signal.addEventListener('abort', onAbort, { once: true });
      loadImage(url).then(
        (im) => {
          if (settled) return;
          settled = true;
          signal.removeEventListener('abort', onAbort);
          resolve(im);
        },
        (err) => {
          if (settled) return;
          settled = true;
          signal.removeEventListener('abort', onAbort);
          reject(err);
        }
      );
    });
  } else {
    img = await loadImage(url);
  }
  if (signal && signal.aborted) throw captureSupersededError();

  let canvas = captureCanvas2d;
  if (!canvas) {
    canvas = document.createElement('canvas');
    captureCanvas2d = canvas;
    captureCtx2d = null;
  }
  const resized = canvas.width !== pixelW || canvas.height !== pixelH;
  if (resized) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  if (!captureCtx2d) {
    captureCtx2d = canvas.getContext('2d', { alpha: false });
    if (!captureCtx2d) throw new Error('2D snapshot canvas unavailable');
  }
  const ctx = captureCtx2d;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, pixelW, pixelH);
  ctx.drawImage(img, 0, 0, pixelW, pixelH);

  // Reading a pixel forces the rasterisation/readback and a taint check.  Do it
  // only when the canvas was (re)allocated: a repeat capture at the same pixel
  // size reuses an origin-clean buffer, and the GL upload still rejects a
  // tainted canvas with a SecurityError (caught by the caller as a capture
  // failure).
  if (resized) ctx.getImageData(0, 0, 1, 1);

  return {
    canvas,
    width,
    height: winHeight,
    pixelWidth: pixelW,
    pixelHeight: pixelH,
    background,
    window: { x: 0, y: winTop, width, height: winHeight },
    page: { width, height },
  };
}
