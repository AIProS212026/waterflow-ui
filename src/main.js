/**
 * Waterflow UI prototype 001 — button + slider.
 *
 * One shared WebGL2 canvas (WaterRenderer) renders two water pools whose
 * backdrops are a captured snapshot of this page.  Each pool owns a small
 * WaveSim height field.  All accessibility and state live in real DOM
 * controls underneath/over the canvas: a <button> and <input type="range">.
 */

import { WaveSim } from './wave-sim.js';
import { captureBackdrop } from './capture.js';
import { WaterRenderer, WEBGL_CONTEXT_OPTIONS, SPILL_DURATION } from './water-renderer.js';

const LOAD_MS = 1850;
const SUCCESS_MS = 2300;
const DPR_CAP = 2;
const THUMB_PX = 42;

const MOODS = [
  { max: 25, label: 'SLACK', word: 'slack' },
  { max: 55, label: 'DRIFT', word: 'gentle drift' },
  { max: 80, label: 'FLOW', word: 'steady flow' },
  { max: 100, label: 'RIP', word: 'strong rip' },
];

const $ = (id) => document.getElementById(id);

const pageEl = $('page');
let canvas = $('wf-canvas');
const buttonPoolEl = $('button-pool');
const sliderPoolEl = $('slider-pool');
const buttonEl = $('dive-button');
const labelEl = $('dive-label');
const sliderEl = $('current-range');
const valueEl = $('current-value');
const moodEl = $('current-mood');
const statusPillEl = $('wf-status');
const statusTextEl = $('wf-status-text');
const announcerEl = $('wf-announcer');

const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function moodFor(value) {
  for (const m of MOODS) if (value <= m.max) return m;
  return MOODS[MOODS.length - 1];
}

/* --------------------------------------------------------------------------
   State
   -------------------------------------------------------------------------- */

const state = {
  mode: 'css',
  reason: 'booting',
  lastFailure: null,
  lastWidth: 0,
  lastDpr: 0,
  reducedMotion: mqReduce.matches,
  loop: { rafId: 0, running: false, lastNow: 0, inFrame: false },
  fps: { lastNow: 0, ema: 0 },
  renderer: null,
  snapshot: null,
  needsRender: false,
  needFreshCanvas: false,
  bootToken: 0,
  resizeTimer: 0,
  buttonPresses: 0,
  successes: 0,
  button: {
    state: 'idle', // idle | loading | success
    loadStart: 0,
    successStart: 0,
    progress: 0,
    labelText: '',
    nextSlosh: 0,
    sloshToggle: 0,
  },
  slider: {
    value: 36,
    dir: 1,
    current: 0,
  },
  pools: {
    button: {
      name: 'button',
      el: buttonPoolEl,
      kind: 'button',
      sim: new WaveSim({ cols: 96, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 }),
      time: 0,
      flowPhase: 0,
      current: 0,
      fill: 0,
      spillTime: -1,
      energy: 0,
      animating: false,
      pointer: null,
    },
    slider: {
      name: 'slider',
      el: sliderPoolEl,
      kind: 'slider',
      sim: new WaveSim({ cols: 128, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 }),
      time: 0,
      flowPhase: 0,
      current: 0,
      fill: 0,
      spillTime: -1,
      energy: 0,
      animating: false,
      pointer: null,
    },
  },
};

/* --------------------------------------------------------------------------
   Layout / mode
   -------------------------------------------------------------------------- */

function fitPage() {
  const rect = pageEl.getBoundingClientRect();
  const width = rect.width;
  if (width > 0) {
    pageEl.style.setProperty('--u', `${(width / 100).toFixed(5)}px`);
  }
  state.lastWidth = width;
  state.lastDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
}

function setMode(mode, reason) {
  state.mode = mode;
  state.reason = reason;
  const root = document.documentElement;
  root.dataset.water = mode;
  root.dataset.waterReason = reason;
  statusPillEl.dataset.mode = mode;
  statusPillEl.dataset.reason = reason;

  if (mode === 'webgl') {
    statusTextEl.textContent = 'LIVE WATER';
    statusPillEl.title = 'WebGL2 water renderer active — one shared canvas over a captured page';
  } else if (reason === 'booting') {
    statusTextEl.textContent = 'WAKING WATER';
  } else {
    statusTextEl.textContent = 'STILL WATER · CSS';
    const why = {
      'reduced-motion': 'reduced motion is on',
      'webgl2-unavailable': 'WebGL2 is not available',
      'capture-failed': 'the page snapshot could not be captured',
      'shader-failed': 'the WebGL2 renderer could not start',
      'context-lost': 'the WebGL2 context was lost',
    }[reason] || reason;
    statusPillEl.title = `Plain CSS still-water fallback — ${why}`;
  }
}

function stopWater(reason, detail) {
  state.lastFailure = detail ? `${reason}: ${detail.message || detail}` : reason;
  cancelLoop();
  state.needsRender = false;
  setMode('css', reason);

  if (reason === 'context-lost') {
    state.needFreshCanvas = true;
    if (state.renderer) {
      try {
        state.renderer.dispose();
      } catch {
        /* context is already gone */
      }
      state.renderer = null;
    }
  }
  if (state.button.state !== 'idle') ensureLoop();
}

function acquireContext() {
  if (state.needFreshCanvas) {
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas = fresh;
    state.needFreshCanvas = false;
  }
  try {
    return canvas.getContext('webgl2', WEBGL_CONTEXT_OPTIONS);
  } catch {
    return null;
  }
}

function registerPools() {
  if (!state.renderer) return;
  for (const pool of Object.values(state.pools)) {
    if (!state.renderer.pools.has(pool.name)) state.renderer.addPool(pool);
  }
}

async function tryStartWater(trigger = 'boot') {
  const token = ++state.bootToken;
  if (mqReduce.matches) {
    state.reducedMotion = true;
    cancelLoop();
    setMode('css', 'reduced-motion');
    if (state.button.state !== 'idle') ensureLoop();
    return;
  }
  state.reducedMotion = false;

  const gl = acquireContext();
  if (!gl) {
    stopWater('webgl2-unavailable');
    return;
  }
  // A lost context cannot be revived on the same canvas.
  if (gl.isContextLost && gl.isContextLost()) {
    state.needFreshCanvas = true;
    const freshGl = acquireContext();
    if (!freshGl) {
      stopWater('webgl2-unavailable');
      return;
    }
  }

  try {
    const activeGl = canvas.getContext('webgl2');
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const maxSide = activeGl.getParameter(activeGl.MAX_TEXTURE_SIZE) || 4096;
    const snapshot = await captureBackdrop(pageEl, { scale: dpr, maxTextureSide: maxSide });
    if (token !== state.bootToken || mqReduce.matches) return;

    if (!state.renderer) {
      const renderer = new WaterRenderer(canvas, pageEl, activeGl);
      renderer.onContextLost = () => stopWater('context-lost');
      renderer.init();
      state.renderer = renderer;
    }
    registerPools();
    state.renderer.setBackdrop(snapshot, dpr);
    state.snapshot = snapshot;
    state.lastFailure = null;
    setMode('webgl', 'ready');

    const now = performance.now();
    const animating = syncRendererUniforms(now, 0, false);
    state.renderer.render();
    state.needsRender = false;
    if (animating || state.button.state !== 'idle') ensureLoop();
    void trigger;
  } catch (err) {
    const message = String((err && err.message) || err || '');
    const reason = /snapshot|snapshot image|timed out|tainted|measurable layout/i.test(message)
      ? 'capture-failed'
      : 'shader-failed';
    stopWater(reason, err);
  }
}

function onReducedMotionChange() {
  state.reducedMotion = mqReduce.matches;
  if (state.reducedMotion) {
    cancelLoop();
    setMode('css', 'reduced-motion');
    if (state.button.state !== 'idle') ensureLoop();
  } else if (state.reason === 'reduced-motion') {
    void tryStartWater('resume');
  }
}

function onResize() {
  window.clearTimeout(state.resizeTimer);
  state.resizeTimer = window.setTimeout(handleResize, 140);
}

async function handleResize() {
  const prevWidth = state.lastWidth;
  const prevDpr = state.lastDpr;
  fitPage();
  const widthChanged = Math.abs(state.lastWidth - prevWidth) >= 0.5;
  const dprChanged = Math.abs(state.lastDpr - prevDpr) >= 0.01;
  if (!widthChanged && !dprChanged) return;
  if (state.mode !== 'webgl') return;
  await tryStartWater('resize');
}

/* --------------------------------------------------------------------------
   Button state machine + labels
   -------------------------------------------------------------------------- */

function setButtonLabel(text) {
  if (state.button.labelText === text) return;
  state.button.labelText = text;
  labelEl.textContent = text;
}

function setButtonDomState(next) {
  buttonEl.dataset.state = next;
  if (next === 'idle') {
    buttonEl.setAttribute('aria-busy', 'false');
    buttonEl.removeAttribute('aria-disabled');
  } else if (next === 'loading') {
    buttonEl.setAttribute('aria-busy', 'true');
    buttonEl.setAttribute('aria-disabled', 'true');
  } else {
    buttonEl.setAttribute('aria-busy', 'false');
    buttonEl.setAttribute('aria-disabled', 'true');
  }
}

function announce(message) {
  if (!announcerEl) return;
  announcerEl.textContent = '';
  window.setTimeout(() => {
    announcerEl.textContent = message;
  }, 30);
}

function enterLoading(now, viaKeyboard) {
  const b = state.button;
  b.state = 'loading';
  b.loadStart = now;
  b.progress = 0;
  b.nextSlosh = now + 130;
  b.sloshToggle = 0;
  state.buttonPresses += 1;
  setButtonDomState('loading');
  setButtonLabel('Filling 0%');
  announce('Filling the water button.');

  const pool = state.pools.button;
  pool.fill = 0;
  pool.spillTime = -1;
  if (viaKeyboard && state.mode === 'webgl') {
    const rect = pool.el.getBoundingClientRect();
    if (rect.width > 10) {
      pool.sim.splash(0.5, 0.5, { poolW: rect.width, poolH: rect.height });
      state.needsRender = true;
    }
  }
  ensureLoop();
}

function enterSuccess(now) {
  const b = state.button;
  b.state = 'success';
  b.successStart = now;
  b.progress = 1;
  state.successes += 1;
  setButtonDomState('success');
  setButtonLabel('Spilled!');
  announce('Done — the water spilled over.');

  const pool = state.pools.button;
  pool.spillTime = 0;
  pool.fill = 1;
  if (state.mode === 'webgl') {
    const rect = pool.el.getBoundingClientRect();
    if (rect.width > 10) {
      pool.sim.splash(0.3, 0.42, { amp: -0.85, sigmaPx: 11, ring: 0.3, ringRadiusPx: 21, poolW: rect.width, poolH: rect.height });
      pool.sim.splash(0.7, 0.58, { amp: -0.8, sigmaPx: 11, ring: 0.3, ringRadiusPx: 21, poolW: rect.width, poolH: rect.height });
      pool.sim.stamp(0.5, 0.22, { amp: 0.55, sigmaPx: 15, ring: 0.14, prevFactor: 0.75, poolW: rect.width, poolH: rect.height });
    }
    state.needsRender = true;
  }
  ensureLoop();
}

function enterIdle() {
  const b = state.button;
  b.state = 'idle';
  b.progress = 0;
  setButtonDomState('idle');
  setButtonLabel('Dive in');
  const pool = state.pools.button;
  pool.spillTime = -1;
  pool.fill = 0;
  if (state.mode === 'webgl') {
    state.needsRender = true;
    ensureLoop();
  }
}

function onButtonClick(event) {
  if (state.button.state !== 'idle') return;
  const viaKeyboard = event.detail === 0;
  enterLoading(performance.now(), viaKeyboard);
}

/* --------------------------------------------------------------------------
   Slider
   -------------------------------------------------------------------------- */

function setSliderVisual(value) {
  const p = value / 100;
  sliderPoolEl.style.setProperty('--p', p.toFixed(4));
  valueEl.textContent = String(value);
  const mood = moodFor(value);
  moodEl.textContent = mood.label;
  sliderEl.setAttribute('aria-valuetext', `${value} percent, ${mood.word}`);
}

function onSliderInput() {
  const prev = state.slider.value;
  const next = clamp(Math.round(Number(sliderEl.value) || 0), 0, 100);
  const dp = (next - prev) / 100;
  state.slider.value = next;
  setSliderVisual(next);
  if (dp === 0) return;

  const dir = dp > 0 ? 1 : -1;
  state.slider.dir = dir;
  state.slider.current = clamp(state.slider.current + Math.abs(dp) * 9.5 + 0.12, 0, 1);

  const pool = state.pools.slider;
  pool.current = state.slider.current;
  pool.flowPhase += dp * 14.0;

  if (state.mode === 'webgl') {
    const rect = pool.el.getBoundingClientRect();
    if (rect.width > THUMB_PX + 8) {
      const thumbCenterU = (THUMB_PX / 2 + (next / 100) * (rect.width - THUMB_PX)) / rect.width;
      const strength = clamp(Math.abs(dp) * 22 + 0.24, 0.24, 1.2);
      pool.sim.pushObstacle(thumbCenterU, dir, strength, {
        poolW: rect.width,
        poolH: rect.height,
        aheadPx: 28,
        behindPx: 20,
      });
      state.needsRender = true;
      ensureLoop();
    }
  }
}

/* --------------------------------------------------------------------------
   Pointer water interaction (wake + press ripple) and slider tracking
   -------------------------------------------------------------------------- */

function localUV(el, clientX, clientY, clampInside) {
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  let u = (clientX - rect.left) / rect.width;
  let v = (clientY - rect.top) / rect.height;
  if (clampInside) {
    u = clamp(u, 0.03, 0.97);
    v = clamp(v, 0.08, 0.92);
  } else if (u < 0 || u > 1 || v < 0 || v > 1) {
    return null;
  }
  return { u, v, rect };
}

function attachPoolPointer(pool) {
  const pointer = { activeId: null, lastActive: null, lastHover: null };
  pool.pointer = pointer;

  pool.el.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (pool.name === 'button' && state.button.state !== 'idle') return;

    pointer.activeId = event.pointerId;
    pointer.lastHover = null;
    const loc = localUV(pool.el, event.clientX, event.clientY, true);
    pointer.lastActive = loc ? { u: loc.u, v: loc.v } : null;

    if (loc && state.mode === 'webgl') {
      // Press drops a ripple right under the pointer / finger.
      pool.sim.splash(loc.u, loc.v, { poolW: loc.rect.width, poolH: loc.rect.height });
      state.needsRender = true;
      ensureLoop();
    }
  });

  window.addEventListener('pointermove', (event) => {
    if (pointer.activeId === event.pointerId) {
      const loc = localUV(pool.el, event.clientX, event.clientY, true);
      if (loc) {
        const last = pointer.lastActive;
        if (last && (Math.abs(loc.u - last.u) > 0.0012 || Math.abs(loc.v - last.v) > 0.0012) && state.mode === 'webgl') {
          pool.sim.wakeSegment(last.u, last.v, loc.u, loc.v, {
            poolW: loc.rect.width,
            poolH: loc.rect.height,
            amp: -0.17,
            sigmaPx: 9.5,
            ring: 0.07,
            ringRadiusPx: 15,
          });
          state.needsRender = true;
          ensureLoop();
        }
        pointer.lastActive = { u: loc.u, v: loc.v };
      }
      return;
    }

    // Mouse hover (no button pressed): leave a wake as the pointer crosses.
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      const loc = localUV(pool.el, event.clientX, event.clientY, false);
      if (!loc) {
        pointer.lastHover = null;
        return;
      }
      const last = pointer.lastHover;
      if (!last) {
        pointer.lastHover = { u: loc.u, v: loc.v };
        return;
      }
      const dx = (loc.u - last.u) * loc.rect.width;
      const dy = (loc.v - last.v) * loc.rect.height;
      if (Math.hypot(dx, dy) < 2.5) return;

      if (state.mode === 'webgl') {
        pool.sim.wakeSegment(last.u, last.v, loc.u, loc.v, {
          poolW: loc.rect.width,
          poolH: loc.rect.height,
          amp: -0.105,
          sigmaPx: 9,
          ring: 0.06,
          ringRadiusPx: 14,
        });
        state.needsRender = true;
        ensureLoop();
      }
      if (pool.name === 'slider') {
        state.slider.dir = loc.u >= last.u ? 1 : -1;
        state.slider.current = clamp(state.slider.current + 0.055, 0, 1);
        pool.current = state.slider.current;
      }
      pointer.lastHover = { u: loc.u, v: loc.v };
    }
  }, { passive: true });

  const endPointer = (event) => {
    if (pointer.activeId === event.pointerId) {
      pointer.activeId = null;
      pointer.lastActive = null;
    }
  };
  window.addEventListener('pointerup', endPointer, { passive: true });
  window.addEventListener('pointercancel', endPointer, { passive: true });
  pool.el.addEventListener('pointerleave', () => {
    if (pointer.activeId === null) pointer.lastHover = null;
  });
}

/* --------------------------------------------------------------------------
   Render loop (single rAF, stops completely when the water is still)
   -------------------------------------------------------------------------- */

function syncRendererUniforms(now, dt, advanceTime) {
  const b = state.button;
  const sl = state.slider;
  const buttonPool = state.pools.button;
  const sliderPool = state.pools.slider;

  if (b.state === 'loading') {
    buttonPool.fill = clamp(b.progress, 0, 1);
    buttonPool.spillTime = -1;
  } else if (b.state === 'success') {
    const sec = Math.max(0, (now - b.successStart) / 1000);
    buttonPool.spillTime = sec < SPILL_DURATION ? sec : -1;
    const drain = clamp(sec / (SUCCESS_MS / 1000), 0, 1);
    buttonPool.fill = Math.max(0, 1 - drain * 1.05);
  } else {
    buttonPool.fill = 0;
    buttonPool.spillTime = -1;
  }

  sliderPool.current = sl.current;

  buttonPool.animating = b.state !== 'idle' || !buttonPool.sim.still || buttonPool.spillTime >= 0;
  sliderPool.animating = !sliderPool.sim.still || sl.current > 0;

  let anyAnimating = false;
  for (const pool of [buttonPool, sliderPool]) {
    if (pool.animating) anyAnimating = true;
    if (advanceTime && dt > 0 && pool.animating) pool.time += dt;
    pool.energy = Math.min(1, Math.sqrt(Math.max(0, pool.sim.energy)) * 5.0 + (pool.animating ? 0.12 : 0));
  }
  return anyAnimating;
}

function ensureLoop() {
  // Called from inside frame() (for example when loading turns into success):
  // that frame is already active and will schedule the next one itself.
  if (state.loop.rafId || state.loop.inFrame) return;
  state.loop.lastNow = 0;
  state.fps.lastNow = 0;
  state.fps.ema = 0;
  state.loop.rafId = requestAnimationFrame(frame);
}

function cancelLoop() {
  if (state.loop.rafId) cancelAnimationFrame(state.loop.rafId);
  state.loop.rafId = 0;
  state.loop.running = false;
  state.loop.lastNow = 0;
  state.fps.lastNow = 0;
}

function frame(now) {
  state.loop.rafId = 0;
  state.loop.inFrame = true;
  const last = state.loop.lastNow || now;
  let dt = (now - last) / 1000;
  if (!(dt > 0)) dt = 0;
  dt = Math.min(dt, 0.05);
  state.loop.lastNow = now;
  state.loop.running = true;

  let active = false;
  const b = state.button;
  const sl = state.slider;

  // --- button vessel: loading → success → idle ---------------------------
  if (b.state === 'loading') {
    active = true;
    const elapsed = now - b.loadStart;
    const p = clamp(elapsed / LOAD_MS, 0, 1);
    b.progress = p;
    setButtonLabel(`Filling ${Math.round(p * 100)}%`);

    if (state.mode === 'webgl') {
      const pool = state.pools.button;
      pool.fill = p;
      if (now >= b.nextSlosh) {
        b.sloshToggle = 1 - b.sloshToggle;
        const rect = pool.el.getBoundingClientRect();
        if (rect.width > 10) {
          pool.sim.stamp(b.sloshToggle ? 0.3 : 0.7, 0.76, {
            amp: -0.34,
            sigmaPx: 10.5,
            ring: 0.2,
            ringRadiusPx: 17,
            prevFactor: 0.6,
            poolW: rect.width,
            poolH: rect.height,
          });
          state.needsRender = true;
        }
        b.nextSlosh = now + 235;
      }
    }

    if (p >= 1) enterSuccess(now);
  } else if (b.state === 'success') {
    active = true;
    const elapsedMs = now - b.successStart;
    if (state.mode === 'webgl') {
      const pool = state.pools.button;
      const sec = Math.max(0, elapsedMs / 1000);
      pool.spillTime = sec < SPILL_DURATION ? sec : -1;
      pool.fill = Math.max(0, 1 - clamp(sec / (SUCCESS_MS / 1000), 0, 1) * 1.05);
      state.needsRender = true;
    }
    if (elapsedMs >= SUCCESS_MS) enterIdle();
  }

  // --- slider current: flows while recently disturbed, then rests --------
  const sliderPool = state.pools.slider;
  if (state.mode === 'webgl') {
    if (sl.current > 0.012) {
      sliderPool.flowPhase += sl.dir * (1.8 + 3.2 * sl.current) * dt;
      sl.current *= Math.exp(-dt * 1.75);
      if (sl.current < 0.012) sl.current = 0;
      active = true;
      state.needsRender = true;
    }
    sliderPool.current = sl.current;
  }

  // --- wave fields -------------------------------------------------------
  if (state.mode === 'webgl') {
    for (const pool of Object.values(state.pools)) {
      if (!pool.sim.still) {
        active = true;
        pool.sim.tick(dt);
        state.needsRender = true;
      }
    }
  }

  // --- draw --------------------------------------------------------------
  if (state.mode === 'webgl' && (active || state.needsRender)) {
    syncRendererUniforms(now, dt, true);
    state.renderer.render();
    state.needsRender = false;
  }

  if (active) {
    const interval = now - (state.fps.lastNow || now);
    if (interval > 0 && state.fps.lastNow && interval < 250) {
      const inst = 1000 / interval;
      state.fps.ema = state.fps.ema ? state.fps.ema * 0.9 + inst * 0.1 : inst;
    }
    state.fps.lastNow = now;
    state.loop.rafId = requestAnimationFrame(frame);
  } else {
    state.loop.running = false;
    state.loop.lastNow = 0;
    state.fps.lastNow = 0;
    state.needsRender = false;
  }
  state.loop.inFrame = false;
}

/* --------------------------------------------------------------------------
   Wiring + boot
   -------------------------------------------------------------------------- */

function wireUi() {
  buttonEl.addEventListener('click', onButtonClick);
  sliderEl.addEventListener('input', onSliderInput);
  attachPoolPointer(state.pools.button);
  attachPoolPointer(state.pools.slider);

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });

  if (typeof mqReduce.addEventListener === 'function') {
    mqReduce.addEventListener('change', onReducedMotionChange);
  } else if (typeof mqReduce.addListener === 'function') {
    mqReduce.addListener(onReducedMotionChange);
  }
}

function initialiseUi() {
  // Reflect the real input's initial value in the custom thumb + readout.
  state.slider.value = clamp(Math.round(Number(sliderEl.value) || 36), 0, 100);
  setSliderVisual(state.slider.value);
  setButtonLabel(labelEl.textContent.trim() || 'Dive in');
  setButtonDomState('idle');
}

function boot() {
  fitPage();
  initialiseUi();
  wireUi();
  void tryStartWater('boot');
}

boot();

/* Debug / verification surface (read-only; no app logic depends on it). */
window.Waterflow = {
  version: '0.1.1',
  debug() {
    const b = state.button;
    const sl = state.slider;
    const bp = state.pools.button;
    const sp = state.pools.slider;
    return {
      mode: state.mode,
      reason: state.reason,
      lastFailure: state.lastFailure,
      running: !!state.loop.rafId,
      buttonState: b.state,
      buttonProgress: Number(b.progress.toFixed(3)),
      buttonLabel: b.labelText,
      sliderValue: sl.value,
      current: Number(sl.current.toFixed(3)),
      fps: Math.round(state.fps.ema || 0),
      pools: {
        button: {
          energy: Number(bp.sim.energy.toExponential(3)),
          still: bp.sim.still,
          fill: Number(bp.fill.toFixed(3)),
          spillTime: bp.spillTime < 0 ? -1 : Number(bp.spillTime.toFixed(3)),
          time: Number(bp.time.toFixed(2)),
          grid: [bp.sim.cols, bp.sim.rows],
          steps: bp.sim.stepCount,
        },
        slider: {
          energy: Number(sp.sim.energy.toExponential(3)),
          still: sp.sim.still,
          current: Number(sp.current.toFixed(3)),
          flowPhase: Number(sp.flowPhase.toFixed(2)),
          time: Number(sp.time.toFixed(2)),
          grid: [sp.sim.cols, sp.sim.rows],
          steps: sp.sim.stepCount,
        },
      },
      renderer: state.renderer
        ? {
            frames: state.renderer.stats.frames,
            lastRenderMs: Number(state.renderer.stats.lastRenderMs.toFixed(2)),
            canvas: [canvas.width, canvas.height],
            maxTextureSide: state.renderer.maxTextureSide,
          }
        : null,
      snapshot: state.snapshot
        ? {
            width: state.snapshot.width,
            height: state.snapshot.height,
            pixelWidth: state.snapshot.pixelWidth,
            pixelHeight: state.snapshot.pixelHeight,
          }
        : null,
      dpr: Math.min(window.devicePixelRatio || 1, DPR_CAP),
      counters: { presses: state.buttonPresses, successes: state.successes },
    };
  },
  snapshotDataUrl() {
    return state.snapshot ? state.snapshot.canvas.toDataURL('image/png') : null;
  },
};
