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

import { QUAD_VERT, poolFragForAllKinds, poolFragForKind, poolKindUniforms, SPILL_FRAG } from './shaders.js';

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
  'uKind', 'uShapeMode', 'uShapeRadius', 'uDeepMin', 'uTextQuiet', 'uSpecMul',
  'uTime', 'uFlowPhase', 'uCurrent', 'uFill', 'uEnergy', 'uDpr',
  'uFocus', 'uFocusY', 'uIndeterminate', 'uZone', 'uRange', 'uAlpha', 'uTint', 'uDeep', 'uBase',
  'uMid', 'uHi', 'uHover', 'uWave', 'uBackdrop', 'uHeight', 'uWindowOrigin', 'uWindowSize',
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

// Queue a shader compile without checking its status: with
// KHR_parallel_shader_compile the status check is deferred until the linked
// program reports completion, so neither the GLSL translation nor the driver
// compile blocks the main thread.
function queueShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to allocate shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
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
    // Damage tracking: pools whose uniforms, geometry or wave texture did not
    // change since the last frame keep their pixels on the shared canvas.  A
    // full redraw happens whenever the backdrop window, viewport, pool set or
    // any overlapping pool changes, so partial frames are pixel-identical to a
    // full repaint.
    this._forceFull = true;
    this._lastDrawn = new Map();
    this._lastWin = null;
    this._lastBufferW = 0;
    this._lastBufferH = 0;
    // Pixel size of the currently allocated backdrop texture (0 until upload).
    this._backdropW = 0;
    this._backdropH = 0;
    // One compiled pool program per control kind in use (see poolFragForKind).
    this.poolPrograms = new Map();
    this._pendingPrograms = new Map();
    this._failedPrograms = new Set();
    this._paramEntry = null;
    this._parallelExt = null;
    this._programTimer = 0;
    this.onProgramReady = null;
    this._handleLost = (event) => {
      event.preventDefault();
      this.lost = true;
      if (typeof this.onContextLost === 'function') this.onContextLost();
    };
  }

  init() {
    const { gl } = this;
    this.maxTextureSide = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    this._parallelExt = gl.getExtension('KHR_parallel_shader_compile') || null;
    this.spillProgram = createProgram(gl, QUAD_VERT, SPILL_FRAG);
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
    this._forceFull = true;
    // Start compiling this kind off the main thread when parallel compilation
    // is available.  boot waits for every kind present via prewarmPrograms();
    // a pool added later (a portal opened on demand) queues its kind here and
    // is drawn as soon as the program reports completion.
    if (!this.lost && this._parallelExt) this.#submitProgram(KIND_INDEX[pool.kind] || 0);
    return pool;
  }

  removePool(name) {
    const pool = this.pools.get(name);
    if (!pool) return;
    if (pool.heightTex) this.gl.deleteTexture(pool.heightTex);
    this.pools.delete(name);
    this._forceFull = true;
  }

  /** Mark the whole canvas dirty so the next render repaints every pool. */
  invalidateFull() {
    this._forceFull = true;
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
    // Reassigning width/height resets the drawing buffer even when the value
    // is unchanged, so only resize when the CSS box or DPR actually moved.
    const canvasW = Math.max(1, Math.round(this.viewport.width * this.dpr));
    const canvasH = Math.max(1, Math.round(this.viewport.height * this.dpr));
    if (this.canvas.width !== canvasW) this.canvas.width = canvasW;
    if (this.canvas.height !== canvasH) this.canvas.height = canvasH;
    this._forceFull = true;
    if (gl.drawingBufferWidth < 1 || gl.drawingBufferHeight < 1) {
      throw new Error('Backdrop snapshot upload failed: empty drawing buffer');
    }

    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const pixelW = snapshot.canvas.width;
    const pixelH = snapshot.canvas.height;
    const sameSize = pixelW === this._backdropW && pixelH === this._backdropH;
    try {
      if (sameSize) {
        // Same texture size: overwrite the pixels in place instead of
        // reallocating up to 40 MB of VRAM, and skip the synchronous error
        // flushes — a same-size texSubImage2D cannot fail the MAX_TEXTURE_SIZE
        // check and a tainted source still throws SecurityError.
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, snapshot.canvas);
      } else {
        // Drain stale errors, then verify the upload.  A snapshot taller than
        // the device's MAX_TEXTURE_SIZE fails here with INVALID_VALUE; without
        // this check the texture stays incomplete and every pool samples black.
        while (gl.getError() !== gl.NO_ERROR) {
          /* clear previous errors */
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snapshot.canvas);
        const uploadError = gl.getError();
        if (uploadError !== gl.NO_ERROR) {
          throw new Error(`Backdrop snapshot upload failed: WebGL error 0x${uploadError.toString(16)}`);
        }
        this._backdropW = pixelW;
        this._backdropH = pixelH;
      }
    } catch (err) {
      this._backdropW = 0;
      this._backdropH = 0;
      if (err && /^Backdrop snapshot/.test(String(err.message || ''))) throw err;
      throw new Error(`Backdrop snapshot upload failed: ${(err && err.message) || err}`);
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
    const canvasW = Math.max(1, Math.round(this.viewport.width * this.dpr));
    const canvasH = Math.max(1, Math.round(this.viewport.height * this.dpr));
    if (this.canvas.width !== canvasW) this.canvas.width = canvasW;
    if (this.canvas.height !== canvasH) this.canvas.height = canvasH;
    this._forceFull = true;
  }

  #uploadHeight(pool) {
    const { gl } = this;
    const { sim } = pool;
    gl.bindTexture(gl.TEXTURE_2D, pool.heightTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sim.cols, sim.rows, gl.RED, gl.FLOAT, sim.cur);
    sim.textureDirty = false;
  }

  #submitProgram(kindIndex) {
    const cached = this.poolPrograms.get(kindIndex);
    if (cached) return null;
    const existing = this._pendingPrograms.get(kindIndex);
    if (existing) return existing;
    if (this._failedPrograms.has(kindIndex)) return null;
    if (!this._parallelExt || this.lost || !this.gl) return null;
    const { gl } = this;
    const vs = queueShader(gl, gl.VERTEX_SHADER, QUAD_VERT);
    let fs;
    try {
      fs = queueShader(gl, gl.FRAGMENT_SHADER, poolFragForKind(kindIndex));
    } catch (err) {
      gl.deleteShader(vs);
      throw err;
    }
    let program;
    try {
      program = gl.createProgram();
      if (!program) throw new Error('Unable to allocate WebGL program');
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
    } catch (err) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      throw err;
    }
    const job = { kind: kindIndex, program, vs, fs, promise: null, resolve: null };
    job.promise = new Promise((resolve) => { job.resolve = resolve; });
    this._pendingPrograms.set(kindIndex, job);
    this.#scheduleProgramPoll();
    return job;
  }

  #scheduleProgramPoll() {
    if (this._programTimer || this.lost || !this._pendingPrograms.size) return;
    this._programTimer = setTimeout(() => {
      this._programTimer = 0;
      this.#pollPrograms();
    }, 4);
  }

  #finishProgram(kindIndex, job) {
    const { gl } = this;
    let error = null;
    try {
      if (!gl.getShaderParameter(job.vs, gl.COMPILE_STATUS)) {
        error = new Error(`Shader compile failed: ${gl.getShaderInfoLog(job.vs) || 'unknown shader compile error'}`);
      } else if (!gl.getShaderParameter(job.fs, gl.COMPILE_STATUS)) {
        error = new Error(`Shader compile failed: ${gl.getShaderInfoLog(job.fs) || 'unknown shader compile error'}`);
      } else if (!gl.getProgramParameter(job.program, gl.LINK_STATUS)) {
        error = new Error(`Program link failed: ${gl.getProgramInfoLog(job.program) || 'unknown program link error'}`);
      }
    } catch (err) {
      error = err instanceof Error ? err : new Error(String(err));
    }
    try { gl.deleteShader(job.vs); } catch { /* context lost */ }
    try { gl.deleteShader(job.fs); } catch { /* context lost */ }
    if (error) {
      try { gl.deleteProgram(job.program); } catch { /* context lost */ }
      this._failedPrograms.add(kindIndex);
      return { ok: false, error };
    }
    this.poolPrograms.set(kindIndex, { program: job.program, loc: null });
    return { ok: true };
  }

  #pollPrograms() {
    if (this.lost || !this.gl || !this._parallelExt) return;
    const { gl } = this;
    const ext = this._parallelExt;
    let anyReady = false;
    for (const [kindIndex, job] of Array.from(this._pendingPrograms.entries())) {
      let complete = false;
      try {
        complete = !!gl.getProgramParameter(job.program, ext.COMPLETION_STATUS_KHR);
      } catch {
        complete = true;
      }
      if (!complete) continue;
      this._pendingPrograms.delete(kindIndex);
      const result = this.#finishProgram(kindIndex, job);
      if (result.ok) anyReady = true;
      job.resolve(result);
    }
    if (this._pendingPrograms.size) this.#scheduleProgramPoll();
    if (anyReady && typeof this.onProgramReady === 'function') {
      try {
        this.onProgramReady();
      } catch {
        /* a renderer listener error must not stop the poll loop */
      }
    }
  }

  /**
   * Compile every pool-kind program currently registered.  With
   * KHR_parallel_shader_compile all kinds link concurrently in the GPU process
   * while this promise polls without blocking the main thread; without the
   * extension they are compiled up front synchronously so scrolling still
   * never pays a first-use compile.
   */
  async prewarmPrograms() {
    const kinds = [];
    const seen = new Set();
    for (const pool of this.pools.values()) {
      const kind = KIND_INDEX[pool.kind] || 0;
      if (!seen.has(kind)) {
        seen.add(kind);
        kinds.push(kind);
      }
    }
    // Select/combobox option lists are portals created on first open; warm
    // their kind up front when such a control is present.
    if (seen.has(KIND_INDEX.select) || seen.has(KIND_INDEX.combobox)) {
      const menuKind = KIND_INDEX.selectmenu;
      if (!seen.has(menuKind)) {
        seen.add(menuKind);
        kinds.push(menuKind);
      }
    }
    if (!this._parallelExt) {
      // No KHR_parallel_shader_compile (Firefox): compile the single
      // parameterized program once and give every kind an entry on it, so
      // scrolling never pays a first-use compile.
      if (!this._paramEntry) {
        const { gl } = this;
        const program = createProgram(gl, QUAD_VERT, poolFragForAllKinds());
        this._paramEntry = { program, loc: uniformMap(gl, program, POOL_UNIFORMS), universal: true };
      }
      for (const kind of kinds) this.poolPrograms.set(kind, this._paramEntry);
      return;
    }
    const waits = [];
    for (const kind of kinds) {
      if (this.poolPrograms.has(kind)) continue;
      const job = this._pendingPrograms.get(kind) || this.#submitProgram(kind);
      if (job) waits.push(job.promise);
    }
    if (!waits.length) return;
    const results = await Promise.all(waits);
    if (this.lost) return;
    for (const result of results) {
      if (result && !result.ok) throw result.error;
    }
  }

  #poolProgram(kindIndex) {
    const cached = this.poolPrograms.get(kindIndex);
    if (cached) {
      // Uniform locations are resolved lazily on first draw so the completion
      // poll only moves finished programs into the ready map.
      if (!cached.loc) cached.loc = uniformMap(this.gl, cached.program, POOL_UNIFORMS);
      return cached;
    }
    if (this._failedPrograms.has(kindIndex)) return null;
    if (!this._parallelExt) {
      // Without the parallel-compile extension every kind is drawn with the
      // shared parameterized program built in prewarmPrograms().
      const entry = this._paramEntry;
      if (!entry) return null;
      this.poolPrograms.set(kindIndex, entry);
      return entry;
    }
    if (!this._pendingPrograms.has(kindIndex)) this.#submitProgram(kindIndex);
    return null;
  }

  #drawPool(pool, cx, cy, w, h, win) {
    const { gl } = this;
    const kindIndex = KIND_INDEX[pool.kind] || 0;
    const entry = this.#poolProgram(kindIndex);
    if (!entry) return false;
    const { program, loc: L } = entry;
    gl.useProgram(program);
    if (entry.universal) {
      const params = poolKindUniforms(kindIndex);
      gl.uniform1i(L.uKind, kindIndex);
      gl.uniform1i(L.uShapeMode, params.shapeMode);
      gl.uniform1f(L.uShapeRadius, params.shapeRadius);
      gl.uniform1f(L.uDeepMin, params.deepMin);
      gl.uniform1f(L.uTextQuiet, params.textQuiet);
      gl.uniform1f(L.uSpecMul, params.specMul);
    }
    gl.uniform2f(L.uCanvasSize, this.viewport.width, this.viewport.height);
    gl.uniform2f(L.uCenter, cx, cy);
    gl.uniform2f(L.uQuadMin, -w / 2, -h / 2);
    gl.uniform2f(L.uQuadSize, w, h);
    gl.uniform2f(L.uPoolSize, w, h);
    gl.uniform2f(L.uWindowOrigin, win.originX, win.originY);
    gl.uniform2f(L.uWindowSize, win.width, win.height);
    gl.uniform2f(L.uGrid, pool.sim.cols, pool.sim.rows);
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
    // A rested wave field is all zeros: skip its 20 height texel fetches.
    gl.uniform1f(L.uWave, pool.sim.still ? 0 : 1);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTexture);
    gl.uniform1i(L.uBackdrop, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, pool.heightTex);
    gl.uniform1i(L.uHeight, 1);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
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

  #poolSignature(pool, alpha, textureDirty) {
    const theme = pool.theme || WF_RENDERER_THEME_FALLBACK;
    const sim = pool.sim;
    return [
      pool.kind,
      pool.time,
      pool.flowPhase,
      pool.current,
      pool.fill,
      pool.energy,
      pool.focus || 0,
      pool.focusY === undefined ? 0.5 : pool.focusY,
      pool.indeterminate ? 1 : 0,
      pool.zone || 0,
      pool.rangeStart || 0,
      pool.rangeEnd === undefined ? 1 : pool.rangeEnd,
      alpha,
      pool.hoverU === undefined ? 0.5 : pool.hoverU,
      pool.hoverV === undefined ? 0.5 : pool.hoverV,
      pool.hover || 0,
      pool.spillTime === undefined ? -1 : pool.spillTime,
      theme.base,
      theme.mid,
      theme.tint[0],
      theme.tint[1],
      theme.tint[2],
      theme.deepMix[0],
      theme.deepMix[1],
      theme.deepMix[2],
      theme.hiMix[0],
      theme.hiMix[1],
      theme.hiMix[2],
      sim.stepCount,
      sim.still ? 1 : 0,
      textureDirty ? 1 : 0,
    ];
  }

  #pxRect(rect, vw, vh, bufferW, bufferH) {
    const sx = bufferW / vw;
    const sy = bufferH / vh;
    const x0 = Math.max(0, Math.min(bufferW, Math.floor(rect[0] * sx) - 1));
    const x1 = Math.max(0, Math.min(bufferW, Math.ceil(rect[2] * sx) + 1));
    // GL window origin is bottom-left: CSS bottom maps to the lower GL edge.
    const y0 = Math.max(0, Math.min(bufferH, Math.floor((vh - rect[3]) * sy) - 1));
    const y1 = Math.max(0, Math.min(bufferH, Math.ceil((vh - rect[1]) * sy) + 1));
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
  }

  #rectsHit(a, b) {
    return (
      a.w > 0 && a.h > 0 && b.w > 0 && b.h > 0 &&
      a.x < b.x + b.w && b.x < a.x + a.w &&
      a.y < b.y + b.h && b.y < a.y + a.h
    );
  }

  #sameSignature(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  #sameRect(a, b) {
    return (
      !!a && !!b &&
      Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01 &&
      Math.abs(a[2] - b[2]) < 0.01 && Math.abs(a[3] - b[3]) < 0.01
    );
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

    const lastWin = this._lastWin;
    const winChanged =
      !lastWin ||
      lastWin.originX !== win.originX || lastWin.originY !== win.originY ||
      lastWin.width !== win.width || lastWin.height !== win.height;
    const bufferChanged = this._lastBufferW !== bufferW || this._lastBufferH !== bufferH;
    const forceFull = this._forceFull || winChanged || bufferChanged;
    const lastDrawn = this._lastDrawn;

    const entries = [];
    const clearedOld = []; // previous draw rects that must be erased (pool gone/culled)
    const seen = new Set();
    const dirtyNames = new Set();
    let dirtyCount = 0;

    for (const pool of this.pools.values()) {
      seen.add(pool.name);
      const alpha = pool.alpha === undefined ? 1 : pool.alpha;
      const rect = pool.el.getBoundingClientRect();
      const margin = pool.kind === 'button' ? 190 : 32;
      const visible =
        alpha > 0.002 && rect.width >= 2 && rect.height >= 2 &&
        !(rect.right + margin < 0 || rect.left - margin > vw || rect.bottom + margin < 0 || rect.top - margin > vh);
      if (!visible) {
        const prev = lastDrawn.get(pool.name);
        if (prev) clearedOld.push({ name: pool.name, rect: prev.rect });
        continue;
      }
      // Upload a dirty height field only for pools that will actually be drawn:
      // an off-screen or hidden pool keeps textureDirty until it scrolls back in.
      const textureDirty = !!pool.sim.textureDirty;
      if (textureDirty) this.#uploadHeight(pool);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const spill = pool.kind === 'button' && pool.spillTime >= 0 && pool.spillTime < SPILL_DURATION;
      const M = SPILL_MARGIN;
      const drawRect = spill
        ? [rect.left - M.x, rect.top - M.top, rect.right + M.x, rect.bottom + M.bottom]
        : [rect.left, rect.top, rect.right, rect.bottom];
      const sig = this.#poolSignature(pool, alpha, textureDirty);
      const prev = lastDrawn.get(pool.name);
      const dirty = !prev || !this.#sameSignature(sig, prev.sig) || !this.#sameRect(drawRect, prev.rect);
      if (dirty) {
        dirtyCount += 1;
        dirtyNames.add(pool.name);
      }
      entries.push({
        pool, name: pool.name, cx, cy, w: rect.width, h: rect.height, spill,
        drawRect, sig, prev: dirty ? prev : null, dirty, px: null,
      });
    }
    // A pool removed from the map without removePool() (defensive): erase it.
    for (const [name, prev] of lastDrawn) {
      if (!seen.has(name)) clearedOld.push({ name, rect: prev.rect });
    }

    const bpx = (rect) => this.#pxRect(rect, vw, vh, bufferW, bufferH);
    const clears = [];
    for (const e of entries) {
      e.px = bpx(e.drawRect);
      if (!e.dirty) continue;
      let css = e.drawRect;
      if (e.prev) {
        const p = e.prev.rect;
        css = [
          Math.min(css[0], p[0]), Math.min(css[1], p[1]),
          Math.max(css[2], p[2]), Math.max(css[3], p[3]),
        ];
      }
      clears.push({ name: e.name, px: bpx(css) });
    }
    for (const c of clearedOld) clears.push({ name: c.name, px: bpx(c.rect) });

    let full = forceFull;
    if (!full) {
      if (clears.length === 0) {
        // Nothing changed: keep the existing canvas content untouched.
        this.stats.lastRenderMs = performance.now() - t0;
        this.stats.frames += 1;
        return;
      }
      // Large changes are cheaper as one full repaint.
      if (dirtyCount > 24) {
        full = true;
      } else {
        let clearArea = 0;
        for (const c of clears) clearArea += c.px.w * c.px.h;
        if (clearArea > bufferW * bufferH * 0.5) full = true;
      }
      // Partial repaint is only pixel-identical when no dirty rectangle touches
      // a pool that is staying untouched on screen (blend order and erased
      // pixels would differ).  Any overlap falls back to a full clear+draw.
      if (!full) {
        outer: for (const c of clears) {
          for (const e of entries) {
            if (e.name === c.name) continue;
            if (dirtyNames.has(e.name)) continue;
            if (this.#rectsHit(c.px, e.px)) {
              full = true;
              break outer;
            }
          }
        }
      }
    }

    let unpainted = false;
    if (full) {
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(this.vao);
      const next = new Map();
      for (const e of entries) {
        // A pool whose kind program is still compiling asynchronously is
        // skipped for now; the completion callback triggers a full repaint.
        if (!this.#drawPool(e.pool, e.cx, e.cy, e.w, e.h, win)) {
          unpainted = true;
          continue;
        }
        if (e.spill) this.#drawSpill(e.pool, e.cx, e.cy, e.w, e.h, win);
        next.set(e.name, { sig: e.sig, rect: e.drawRect, px: e.px });
      }
      gl.bindVertexArray(null);
      this._lastDrawn = next;
      this._forceFull = unpainted;
    } else {
      if (clears.length) {
        gl.enable(gl.SCISSOR_TEST);
        for (const c of clears) {
          if (c.px.w <= 0 || c.px.h <= 0) continue;
          gl.scissor(c.px.x, c.px.y, c.px.w, c.px.h);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.disable(gl.SCISSOR_TEST);
      }
      const next = new Map();
      if (dirtyCount) {
        gl.bindVertexArray(this.vao);
        for (const e of entries) {
          if (!e.dirty) {
            next.set(e.name, lastDrawn.get(e.name));
            continue;
          }
          if (!this.#drawPool(e.pool, e.cx, e.cy, e.w, e.h, win)) {
            unpainted = true;
            continue;
          }
          if (e.spill) this.#drawSpill(e.pool, e.cx, e.cy, e.w, e.h, win);
          next.set(e.name, { sig: e.sig, rect: e.drawRect, px: e.px });
        }
        gl.bindVertexArray(null);
      } else {
        for (const e of entries) next.set(e.name, lastDrawn.get(e.name));
      }
      this._lastDrawn = next;
      if (unpainted) this._forceFull = true;
    }
    this._lastWin = { originX: win.originX, originY: win.originY, width: win.width, height: win.height };
    this._lastBufferW = bufferW;
    this._lastBufferH = bufferH;
    this.stats.lastRenderMs = performance.now() - t0;
    this.stats.frames += 1;
  }

  dispose() {
    if (!this.gl) return;
    const { gl } = this;
    this.canvas.removeEventListener('webglcontextlost', this._handleLost, false);
    if (this._programTimer) {
      clearTimeout(this._programTimer);
      this._programTimer = 0;
    }
    for (const job of this._pendingPrograms.values()) {
      try { gl.deleteShader(job.vs); } catch { /* context lost */ }
      try { gl.deleteShader(job.fs); } catch { /* context lost */ }
      try { gl.deleteProgram(job.program); } catch { /* context lost */ }
      try { job.resolve({ ok: false, error: new Error('Renderer disposed') }); } catch { /* already resolved */ }
    }
    this._pendingPrograms.clear();
    this._failedPrograms.clear();
    for (const pool of this.pools.values()) {
      if (pool.heightTex) gl.deleteTexture(pool.heightTex);
    }
    this.pools.clear();
    if (this.backdropTexture) gl.deleteTexture(this.backdropTexture);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    const programs = new Set();
    for (const entry of this.poolPrograms.values()) programs.add(entry.program);
    if (this._paramEntry) programs.add(this._paramEntry.program);
    for (const program of programs) gl.deleteProgram(program);
    this.poolPrograms.clear();
    this._paramEntry = null;
    if (this.spillProgram) gl.deleteProgram(this.spillProgram);
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch {
      /* the context is already gone */
    }
    this.snapshot = null;
    this.lost = true;
    this.onProgramReady = null;
    this._parallelExt = null;
    this.gl = null;
  }
}
