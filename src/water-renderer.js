/**
 * WaterRenderer — ONE WebGL2 context for every water pool on the page.
 *
 * The canvas is a viewport-sized fixed layer (its CSS box is the viewport and
 * its drawing buffer is viewport × DPR).  It owns two programs (pool + spill),
 * one backdrop texture holding a captured viewport-window slice of the page
 * (full DPR instead of a downscaled 10,000 px page) and a small R32F height
 * texture per pool.  Pools are quads positioned in viewport CSS pixels; the
 * fragment shader maps them into the window texture, refracts the captured
 * page behind each pool, tints it by depth, adds caustics and draws the
 * button's success spill.
 */

import { QUAD_VERT, POOL_FRAG, SPILL_FRAG } from './shaders.js';

export const WEBGL_CONTEXT_OPTIONS = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
};

export const SPILL_DURATION = 1.55;
export const SPILL_MARGIN = Object.freeze({ x: 112, top: 146, bottom: 138 });

const POOL_UNIFORMS = [
  'uCanvasSize', 'uCenter', 'uQuadMin', 'uQuadSize', 'uPoolSize', 'uGrid',
  'uKind', 'uTime', 'uFlowPhase', 'uCurrent', 'uFill', 'uEnergy', 'uDpr',
  'uFocus', 'uFocusY', 'uIndeterminate', 'uZone', 'uRange', 'uAlpha', 'uTint', 'uDeep', 'uBase',
  'uMid', 'uHi', 'uHover', 'uBackdrop', 'uHeight', 'uWindowOrigin', 'uWindowSize',
];

const SPILL_UNIFORMS = [
  'uCanvasSize', 'uCenter', 'uQuadMin', 'uQuadSize', 'uPoolSize',
  'uSpillTime', 'uDpr', 'uTint', 'uDeep', 'uHi', 'uBackdrop',
  'uWindowOrigin', 'uWindowSize',
];

// Used only if a pool is drawn before its theme is assigned (should not happen).
const WF_RENDERER_THEME_FALLBACK = Object.freeze({
  base: '#0c8b96',
  mid: '#27b0b3',
  tint: [0.62, 0.91, 0.9],
  deepMix: [0.012, 0.29, 0.36],
  hiMix: [0.6, 1.0, 0.93],
});

const WF_FALLBACK_BASE = Object.freeze([0.047, 0.545, 0.588]);
const WF_FALLBACK_MID = Object.freeze([0.153, 0.69, 0.702]);
const WF_HEX_VEC_CACHE = new Map();

// Resolve a theme hex token (#rgb / #rrggbb) to a 0..1 shader vector.  Base and
// mid come from the same hex tokens the CSS fallback consumes so the WebGL
// fill gradient and the CSS gradient stay aligned across all themes.
function hexVec3(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const key = hex.trim().toLowerCase();
  const cached = WF_HEX_VEC_CACHE.get(key);
  if (cached) return cached;
  const m = /^#(?:([0-9a-f]{3})|([0-9a-f]{6}))$/.exec(key);
  if (!m) return fallback;
  const h = m[1] ? m[1].replace(/./g, (c) => c + c) : m[2];
  const n = parseInt(h, 16);
  const vec = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  WF_HEX_VEC_CACHE.set(key, vec);
  return vec;
}

const KIND_INDEX = Object.freeze({
  button: 0,
  slider: 1,
  switch: 2,
  tabs: 3,
  progress: 4,
  toast: 5,
  field: 6,
  disclosure: 7,
  radios: 8,
  meter: 9,
  checkbox: 10,
  select: 11,
  toggle: 12,
  selectmenu: 13,
  textarea: 14,
  menu: 15,
  dialog: 16,
  tooltip: 17,
  badge: 18,
  card: 19,
  table: 20,
  combobox: 21,
  number: 22,
  code: 23,
  search: 24,
  date: 25,
  time: 26,
  color: 27,
  filedrop: 28,
  range: 29,
  rating: 30,
  tag: 31,
  password: 32,
  calendar: 33,
  breadcrumb: 34,
  pagination: 35,
  stepper: 36,
  tree: 37,
  bottomtabs: 38,
  commandpalette: 39,
  toc: 40,
  notifications: 41,
  drawer: 42,
  popover: 43,
  alert: 44,
  skeleton: 45,
  spinner: 46,
  empty: 47,
  avatar: 48,
  progressring: 49,
  datagrid: 50,
  accordion: 51,
  list: 52,
  timeline: 53,
  stat: 54,
  sparkline: 55,
  codeblock: 56,
  carousel: 57,
  imagezoom: 58,
  divider: 59,
  scrollarea: 60,
  split: 61,
  backtotop: 62,
  sticky: 63,
  wave: 64,
  gauge: 65,
  bubbles: 66,
  driptooltip: 67,
  fountainmenu: 68,
  streamlist: 69,
  puddledialog: 70,
  frozen: 71,
  rain: 72,
  tidechart: 73,
});

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to allocate shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return shader;
}

function createProgram(gl, vertexSource, fragmentSource) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to allocate WebGL program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) || 'unknown program link error';
    gl.deleteProgram(program);
    throw new Error(`Program link failed: ${log}`);
  }
  return program;
}

function uniformMap(gl, program, names) {
  const map = {};
  for (const name of names) map[name] = gl.getUniformLocation(program, name);
  return map;
}

export class WaterRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} rootEl  The capture root, used to position pools in page space.
   * @param {WebGL2RenderingContext} gl
   */
  constructor(canvas, rootEl, gl) {
    this.canvas = canvas;
    this.rootEl = rootEl;
    this.gl = gl;
    this.snapshot = null;
    this.dpr = 1;
    this.viewport = null;
    this.pools = new Map();
    this.lost = false;
    this.onContextLost = null;
    this.stats = { frames: 0, lastRenderMs: 0 };
    this._handleLost = (event) => {
      event.preventDefault();
      this.lost = true;
      if (typeof this.onContextLost === 'function') this.onContextLost();
    };
  }

  init() {
    const { gl } = this;
    this.maxTextureSide = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    this.poolProgram = createProgram(gl, QUAD_VERT, POOL_FRAG);
    this.spillProgram = createProgram(gl, QUAD_VERT, SPILL_FRAG);
    this.poolLoc = uniformMap(gl, this.poolProgram, POOL_UNIFORMS);
    this.spillLoc = uniformMap(gl, this.spillProgram, SPILL_UNIFORMS);

    // One full-screen-ish quad, reused for every pool and spill.
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.backdropTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

    this.canvas.addEventListener('webglcontextlost', this._handleLost, false);

    const err = gl.getError();
    if (err !== gl.NO_ERROR) throw new Error(`WebGL setup error 0x${err.toString(16)}`);
    return this;
  }

  /**
   * Register a pool object owned by the app:
   * { name, el, kind, sim, time, flowPhase, current, fill, spillTime, energy }.
   */
  addPool(pool) {
    const { gl } = this;
    const { sim } = pool;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, sim.cols, sim.rows, 0, gl.RED, gl.FLOAT, sim.cur);

    pool.heightTex = tex;
    sim.textureDirty = true;
    this.pools.set(pool.name, pool);
    return pool;
  }

  removePool(name) {
    const pool = this.pools.get(name);
    if (!pool) return;
    if (pool.heightTex) this.gl.deleteTexture(pool.heightTex);
    this.pools.delete(name);
  }

  setBackdrop(snapshot, dpr, viewport) {
    const { gl } = this;
    this.snapshot = snapshot;
    this.dpr = Math.max(1, Math.min(dpr || 1, 2.5));
    // The canvas is fixed to the viewport: viewport CSS px × DPR, not the
    // full page height.  The snapshot texture is a window slice of the page.
    if (viewport && viewport.width > 0 && viewport.height > 0) {
      this.viewport = {
        width: Math.round(viewport.width * 100) / 100,
        height: Math.round(viewport.height * 100) / 100,
      };
    } else if (snapshot.window && snapshot.window.width > 0) {
      this.viewport = { width: snapshot.window.width, height: snapshot.window.height };
    } else {
      this.viewport = { width: snapshot.width, height: snapshot.height };
    }
    this.canvas.width = Math.max(1, Math.round(this.viewport.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.viewport.height * this.dpr));
    if (gl.drawingBufferWidth < 1 || gl.drawingBufferHeight < 1) {
      throw new Error('Backdrop snapshot upload failed: empty drawing buffer');
    }

    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // Drain stale errors, then verify the upload.  A snapshot taller than the
    // device's MAX_TEXTURE_SIZE fails here with INVALID_VALUE; without this check
    // the texture stays incomplete and every pool samples black.
    while (gl.getError() !== gl.NO_ERROR) {
      /* clear previous errors */
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snapshot.canvas);
    const uploadError = gl.getError();
    if (uploadError !== gl.NO_ERROR) {
      throw new Error(`Backdrop snapshot upload failed: WebGL error 0x${uploadError.toString(16)}`);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /**
   * Resize the fixed canvas to a new viewport box without re-uploading the
   * backdrop texture (height-only viewport changes such as a mobile URL bar).
   */
  resizeViewport(viewport, dpr) {
    if (this.lost || !this.gl) return;
    if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) return;
    this.viewport = {
      width: Math.round(viewport.width * 100) / 100,
      height: Math.round(viewport.height * 100) / 100,
    };
    if (dpr && dpr > 0) this.dpr = Math.max(1, Math.min(dpr, 2.5));
    this.canvas.width = Math.max(1, Math.round(this.viewport.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.viewport.height * this.dpr));
  }

  #uploadHeight(pool) {
    const { gl } = this;
    const { sim } = pool;
    gl.bindTexture(gl.TEXTURE_2D, pool.heightTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sim.cols, sim.rows, gl.RED, gl.FLOAT, sim.cur);
    sim.textureDirty = false;
  }

  #drawPool(pool, cx, cy, w, h, win) {
    const { gl } = this;
    const L = this.poolLoc;
    gl.useProgram(this.poolProgram);
    gl.uniform2f(L.uCanvasSize, this.viewport.width, this.viewport.height);
    gl.uniform2f(L.uCenter, cx, cy);
    gl.uniform2f(L.uQuadMin, -w / 2, -h / 2);
    gl.uniform2f(L.uQuadSize, w, h);
    gl.uniform2f(L.uPoolSize, w, h);
    gl.uniform2f(L.uWindowOrigin, win.originX, win.originY);
    gl.uniform2f(L.uWindowSize, win.width, win.height);
    gl.uniform2f(L.uGrid, pool.sim.cols, pool.sim.rows);
    gl.uniform1i(L.uKind, KIND_INDEX[pool.kind] || 0);
    gl.uniform1f(L.uTime, pool.time);
    gl.uniform1f(L.uFlowPhase, pool.flowPhase);
    gl.uniform1f(L.uCurrent, pool.current);
    gl.uniform1f(L.uFill, pool.fill);
    gl.uniform1f(L.uEnergy, pool.energy);
    gl.uniform1f(L.uDpr, this.dpr);
    gl.uniform1f(L.uFocus, pool.focus || 0);
    gl.uniform1f(L.uFocusY, pool.focusY === undefined ? 0.5 : pool.focusY);
    gl.uniform1f(L.uIndeterminate, pool.indeterminate ? 1 : 0);
    gl.uniform1f(L.uZone, pool.zone || 0);
    gl.uniform2f(L.uRange, pool.rangeStart || 0, pool.rangeEnd === undefined ? 1 : pool.rangeEnd);
    gl.uniform1f(L.uAlpha, pool.alpha === undefined ? 1 : pool.alpha);
    const theme = pool.theme || WF_RENDERER_THEME_FALLBACK;
    const baseVec = hexVec3(theme.base, WF_FALLBACK_BASE);
    const midVec = hexVec3(theme.mid, WF_FALLBACK_MID);
    gl.uniform3f(L.uTint, theme.tint[0], theme.tint[1], theme.tint[2]);
    gl.uniform3f(L.uDeep, theme.deepMix[0], theme.deepMix[1], theme.deepMix[2]);
    gl.uniform3f(L.uBase, baseVec[0], baseVec[1], baseVec[2]);
    gl.uniform3f(L.uMid, midVec[0], midVec[1], midVec[2]);
    gl.uniform3f(L.uHi, theme.hiMix[0], theme.hiMix[1], theme.hiMix[2]);
    gl.uniform3f(
      L.uHover,
      pool.hoverU === undefined ? 0.5 : pool.hoverU,
      pool.hoverV === undefined ? 0.5 : pool.hoverV,
      pool.hover || 0
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.uniform1i(L.uBackdrop, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, pool.heightTex);
    gl.uniform1i(L.uHeight, 1);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  #drawSpill(pool, cx, cy, w, h, win) {
    const { gl } = this;
    const L = this.spillLoc;
    const M = SPILL_MARGIN;
    gl.useProgram(this.spillProgram);
    gl.uniform2f(L.uCanvasSize, this.viewport.width, this.viewport.height);
    gl.uniform2f(L.uCenter, cx, cy);
    gl.uniform2f(L.uWindowOrigin, win.originX, win.originY);
    gl.uniform2f(L.uWindowSize, win.width, win.height);
    gl.uniform2f(L.uQuadMin, -w / 2 - M.x, -h / 2 - M.top);
    gl.uniform2f(L.uQuadSize, w + 2 * M.x, h + M.top + M.bottom);
    gl.uniform2f(L.uPoolSize, w, h);
    gl.uniform1f(L.uSpillTime, pool.spillTime);
    gl.uniform1f(L.uDpr, this.dpr);
    const theme = pool.theme || WF_RENDERER_THEME_FALLBACK;
    gl.uniform3f(L.uTint, theme.tint[0], theme.tint[1], theme.tint[2]);
    gl.uniform3f(L.uDeep, theme.deepMix[0], theme.deepMix[1], theme.deepMix[2]);
    gl.uniform3f(L.uHi, theme.hiMix[0], theme.hiMix[1], theme.hiMix[2]);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.uniform1i(L.uBackdrop, 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  render() {
    if (this.lost || !this.snapshot) return;
    const { gl } = this;
    // The browser may clamp a drawing buffer that exceeds the device's texture,
    // renderbuffer or area limits (a tall full-page canvas on a phone).  Resizing
    // the canvas does not reset the GL viewport, and filling the requested
    // attribute size would stretch and offset every pool when the buffer is
    // smaller.  Fill the buffer that actually exists: the shader maps page CSS
    // into clip space and the compositor scales that buffer to the canvas CSS box,
    // so the page mapping stays exact at whatever clamped size the device allows.
    const bufferW = gl.drawingBufferWidth;
    const bufferH = gl.drawingBufferHeight;
    if (bufferW < 1 || bufferH < 1) return;
    const t0 = performance.now();

    gl.viewport(0, 0, bufferW, bufferH);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // The canvas is fixed to the viewport, so pool rects are already in canvas
    // CSS pixels; the backdrop window is mapped from root coordinates through
    // the root's current viewport offset.
    const rootRect = this.rootEl.getBoundingClientRect();
    const slice = this.snapshot.window || { x: 0, y: 0, width: this.snapshot.width, height: this.snapshot.height };
    const win = {
      originX: rootRect.left + slice.x,
      originY: rootRect.top + slice.y,
      width: slice.width || this.snapshot.width,
      height: slice.height || this.snapshot.height,
    };
    const vw = this.viewport ? this.viewport.width : this.snapshot.width;
    const vh = this.viewport ? this.viewport.height : this.snapshot.height;
    gl.bindVertexArray(this.vao);

    for (const pool of this.pools.values()) {
      if (pool.sim.textureDirty) this.#uploadHeight(pool);
      if (pool.alpha !== undefined && pool.alpha <= 0.002) continue;
      const rect = pool.el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      const margin = pool.kind === 'button' ? 190 : 32;
      if (rect.right + margin < 0 || rect.left - margin > vw || rect.bottom + margin < 0 || rect.top - margin > vh) {
        continue;
      }
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      this.#drawPool(pool, cx, cy, rect.width, rect.height, win);

      if (pool.kind === 'button' && pool.spillTime >= 0 && pool.spillTime < SPILL_DURATION) {
        this.#drawSpill(pool, cx, cy, rect.width, rect.height, win);
      }
    }

    gl.bindVertexArray(null);
    this.stats.lastRenderMs = performance.now() - t0;
    this.stats.frames += 1;
  }

  dispose() {
    if (!this.gl) return;
    const { gl } = this;
    this.canvas.removeEventListener('webglcontextlost', this._handleLost, false);
    for (const pool of this.pools.values()) {
      if (pool.heightTex) gl.deleteTexture(pool.heightTex);
    }
    this.pools.clear();
    if (this.backdropTexture) gl.deleteTexture(this.backdropTexture);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.poolProgram) gl.deleteProgram(this.poolProgram);
    if (this.spillProgram) gl.deleteProgram(this.spillProgram);
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch {
      /* the context is already gone */
    }
    this.snapshot = null;
    this.lost = true;
    this.gl = null;
  }
}
