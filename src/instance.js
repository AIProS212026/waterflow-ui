/**
 * WaterflowInstance — mounts the shared WebGL2 canvas for one capture root,
 * wraps every [data-water] control in a water pool and runs their state.
 *
 * All accessibility and interaction live in the real DOM controls: <button>
 * and <input type="range"> stay in place (inside a thin .wf-pool wrapper) and
 * remain keyboard and screen-reader reachable.  Each pool owns a WaveSim
 * height field; one requestAnimationFrame loop drives simulation, button
 * state and rendering, and stops completely when nothing is moving.  In CSS
 * mode (no WebGL2 or reduced motion) no frame loop runs: a lightweight timer
 * clock advances button progress/labels and stops as soon as the button is
 * idle.
 */

import { WaveSim } from './wave-sim.js';
import { captureBackdrop } from './capture.js';
import { WaterRenderer, WEBGL_CONTEXT_OPTIONS, SPILL_DURATION } from './water-renderer.js';
import {
  WF_THEME_CSS_VARS,
  wfThemeCssVars,
  wfThemeName,
  wfResolveTheme,
  wfThemeSignature,
  wfCloneTheme,
} from './theme.js';

const WF_DPR_CAP_DEFAULT = 2;
const WF_THUMB_PX = 42;
const WF_REFRESH_DEBOUNCE_MS = 180;
const WF_BUTTON_CLOCK_MS = 50;
// Windowed backdrop capture budget.  A viewport-sized slice of the page is
// captured at full DPR (up to MAX_TEXTURE_SIZE), so the texture stays crisp
// instead of downscaling a 10,000 px page into one capped texture.
const WF_WINDOW_MAX_PIXELS = 10e6;
const WF_BUTTON_SIM = { cols: 96, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SLIDER_SIM = { cols: 128, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SWITCH_SIM = { cols: 72, rows: 36, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TABS_SIM = { cols: 128, rows: 22, damping: 0.9918, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_PROGRESS_SIM = { cols: 128, rows: 20, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TOAST_SIM = { cols: 96, rows: 30, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_FIELD_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DISCLOSURE_SIM = { cols: 112, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_RADIOS_SIM = { cols: 120, rows: 24, damping: 0.9917, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_METER_SIM = { cols: 128, rows: 20, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CHECKBOX_SIM = { cols: 56, rows: 56, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SELECT_SIM = { cols: 128, rows: 22, damping: 0.9918, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SELECTMENU_SIM = { cols: 72, rows: 96, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TOGGLE_SIM = { cols: 120, rows: 24, damping: 0.9917, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TEXTAREA_SIM = { cols: 104, rows: 44, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_MENU_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DIALOG_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TOOLTIP_SIM = { cols: 104, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_BADGE_SIM = { cols: 80, rows: 22, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CARD_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TABLE_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_COMBOBOX_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_POOL_SIMS = {
  button: WF_BUTTON_SIM,
  slider: WF_SLIDER_SIM,
  switch: WF_SWITCH_SIM,
  tabs: WF_TABS_SIM,
  progress: WF_PROGRESS_SIM,
  toast: WF_TOAST_SIM,
  field: WF_FIELD_SIM,
  disclosure: WF_DISCLOSURE_SIM,
  radios: WF_RADIOS_SIM,
  meter: WF_METER_SIM,
  checkbox: WF_CHECKBOX_SIM,
  select: WF_SELECT_SIM,
  selectmenu: WF_SELECTMENU_SIM,
  toggle: WF_TOGGLE_SIM,
  textarea: WF_TEXTAREA_SIM,
  menu: WF_MENU_SIM,
  dialog: WF_DIALOG_SIM,
  tooltip: WF_TOOLTIP_SIM,
  badge: WF_BADGE_SIM,
  card: WF_CARD_SIM,
  table: WF_TABLE_SIM,
  combobox: WF_COMBOBOX_SIM,
};
const WF_KIND_INDEX = {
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
};
const WF_SWITCH_FILL = { off: 0.2, on: 0.94 };
const WF_DISCLOSURE_FILL = { closed: 0.3, open: 0.96 };
const WF_RADIOS_FILL = 0.62;
const WF_CHECKBOX_FILL = { off: 0.2, mixed: 0.5, on: 0.94 };
const WF_SELECT_FILL = { base: 0.28, span: 0.62 };
const WF_SELECTMENU_FILL = { base: 0.26, span: 0.68 };
const WF_TOGGLE_FILL = { base: 0.26, span: 0.68 };
const WF_FIELD_FILL = { empty: 0.24, minLen: 0, fullLen: 24, span: 0.72 };
const WF_TEXTAREA_FILL = { empty: 0.20, span: 0.72 };
const WF_BADGE_FILL = { low: 0.32, mid: 0.56, high: 0.84 };
const WF_CARD_FILL = 0.44;
const WF_TABLE_FILL = 0.34;
const WF_MENU_FILL = { closed: 0.34, open: 0.88 };
const WF_DIALOG_FILL = { closed: 0.42, open: 0.90 };
const WF_TOOLTIP_FILL = { trigger: 0.48, bubble: 0.62 };
const WF_COMBOBOX_FILL = { empty: 0.24, minLen: 0, fullLen: 24, span: 0.72 };
const WF_FIELD_TYPES = new Set(['text', 'search', 'email', 'password', 'tel', 'url', 'number']);
const WF_METER_ZONE_INDEX = { optimum: 0, suboptimum: 1, poor: 2 };
const WF_TOAST_MS_DEFAULT = 3200;
// Toast arrival: several separate water drops fall from the top of the
// viewport, run together and merge into one pool, and that pool opens into
// the message.  One 500 ms timeline at the default speed (1): every drop has
// landed by ~280 ms and the message is fully opaque by 70 % (350 ms), about
// the same legibility time as the old 400 ms single-drop fade (328 ms).
// Drop count (1–12, default 5) and speed (0.25–3, default 1) are configurable
// per instance, per element and per showToast call; speed scales the whole
// arrival (500 ms ÷ speed).  Reduced motion skips all of it.
const WF_TOAST_ARRIVE_MS = 500;
const WF_TOAST_DROP_COUNT = 5;
const WF_TOAST_DROPS_MIN = 1;
const WF_TOAST_DROPS_MAX = 12;
const WF_TOAST_SPEED_DEFAULT = 1;
const WF_TOAST_SPEED_MIN = 0.25;
const WF_TOAST_SPEED_MAX = 3;
const WF_TOAST_DROP_WIDTHS = [13, 17, 11, 15, 10];
const WF_TOAST_DROP_LANES = [-0.92, -0.42, 0.04, 0.5, 0.9];
const WF_TOAST_DROP_MERGE = [-6, 4, 0, 7, -4];
const WF_TOAST_DROP_DELAYS = [0, 12, 24, 30, 44];
const WF_TOAST_DROP_DURS = [240, 228, 236, 222, 232];
const WF_TOAST_DROP_MERGE_CYCLE = [-6, 4, 0, 7, -4, 5, -7, 2, 6, -3, 3, -5];
const WF_TOAST_DROP_START_Y = -26;

function wfClamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wfRound(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Parse a number or numeric string and clamp it to [lo, hi]; anything
 *  non-numeric or non-finite falls back unchanged. */
function wfNumberInRange(raw, fallback, lo, hi) {
  let n;
  if (typeof raw === 'number') n = raw;
  else if (typeof raw === 'string' && raw.trim() !== '') n = Number(raw.trim());
  else return fallback;
  if (!Number.isFinite(n)) return fallback;
  return wfClamp(n, lo, hi);
}

/** Whole-number toast drop count in [1, 12]; non-numeric → fallback, out of
 *  range clamps, fractions round to the nearest drop. */
function wfToastDropCount(raw, fallback) {
  const n = wfNumberInRange(raw, NaN, WF_TOAST_DROPS_MIN, WF_TOAST_DROPS_MAX);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

/** Drop geometry and base timing for N drops.  N = 5 returns the original
 *  hand-tuned table so the default feel stays exact; N = 1 is one centred
 *  drop; other counts spread lanes evenly, stagger delays, and cycle
 *  sizes, merge offsets and durations. */
function wfToastDropTable(count) {
  if (count === WF_TOAST_DROP_COUNT) {
    return {
      widths: WF_TOAST_DROP_WIDTHS,
      lanes: WF_TOAST_DROP_LANES,
      merge: WF_TOAST_DROP_MERGE,
      delays: WF_TOAST_DROP_DELAYS,
      durs: WF_TOAST_DROP_DURS,
    };
  }
  if (count === 1) {
    return { widths: [16], lanes: [0], merge: [0], delays: [0], durs: [236] };
  }
  const widths = [];
  const lanes = [];
  const merge = [];
  const delays = [];
  const durs = [];
  const lane0 = WF_TOAST_DROP_LANES[0];
  const lane1 = WF_TOAST_DROP_LANES[WF_TOAST_DROP_LANES.length - 1];
  for (let i = 0; i < count; i++) {
    widths.push(WF_TOAST_DROP_WIDTHS[i % WF_TOAST_DROP_WIDTHS.length]);
    lanes.push(wfRound(lane0 + ((lane1 - lane0) * i) / (count - 1), 3));
    merge.push(WF_TOAST_DROP_MERGE_CYCLE[i % WF_TOAST_DROP_MERGE_CYCLE.length]);
    delays.push(Math.round((44 * i) / (count - 1)));
    durs.push(232 + ((i * 7) % 17) - 8);
  }
  return { widths, lanes, merge, delays, durs };
}

function wfApproach(current, target, rate, dt) {
  if (dt <= 0) return current;
  const next = target + (current - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < 0.0015 ? target : next;
}

/** Attributes the library writes on each control kind (captured before edit). */
const WF_CONTROL_ATTRS = {
  button: ['data-water-state', 'aria-busy', 'aria-disabled'],
  slider: [],
  switch: ['role', 'data-water-state'],
  tabs: [],
  progress: ['data-water-state', 'value', 'max', 'aria-valuenow'],
  toast: ['role', 'aria-live', 'aria-atomic', 'data-water-state'],
  field: ['data-water-state'],
  disclosure: ['data-water-state', 'aria-expanded'],
  radios: [],
  meter: ['data-water-state', 'value'],
  checkbox: ['data-water-state'],
  select: ['data-water-state', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'aria-haspopup'],
  toggle: ['data-water-state'],
  textarea: ['data-water-state'],
  menu: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'],
  dialog: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls'],
  tooltip: ['data-water-state', 'aria-describedby', 'title'],
  badge: ['data-water-state', 'data-water-level'],
  card: ['data-water-state'],
  table: ['data-water-state'],
  combobox: [
    'data-water-state',
    'role',
    'list',
    'aria-expanded',
    'aria-controls',
    'aria-activedescendant',
    'aria-haspopup',
    'aria-autocomplete',
  ],
};

function wfApplyAttrs(el, attrs) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) el.removeAttribute(name);
    else el.setAttribute(name, String(value));
  }
}

function wfResolveElement(target, base) {
  if (!target) return null;
  if (typeof target === 'string') return (base || document).querySelector(target);
  return target && target.nodeType === 1 ? target : null;
}

/** Returns the component kind for supported [data-water] elements, else null. */
function isWaterControl(el) {
  if (!el || el.nodeType !== 1) return null;
  const tag = el.tagName;
  const role = (el.getAttribute('role') || '').toLowerCase();
  const live = (el.getAttribute('aria-live') || '').toLowerCase();
  const explicit = (el.getAttribute('data-water') || '').trim().toLowerCase();
  const liveRegion = role === 'status' || role === 'alert' || live === 'polite' || live === 'assertive';
  if (explicit === 'textarea' && tag === 'TEXTAREA') return 'textarea';
  if (explicit === 'menu' && tag === 'BUTTON') return 'menu';
  if (explicit === 'dialog' && tag === 'BUTTON') return 'dialog';
  if (explicit === 'tooltip' && (tag === 'BUTTON' || tag === 'A')) return 'tooltip';
  if (explicit === 'badge') return 'badge';
  if (explicit === 'card') return 'card';
  if (explicit === 'table' && tag === 'TABLE') return 'table';
  if (explicit === 'combobox' && tag === 'INPUT') return 'combobox';
  if (tag === 'BUTTON') return el.hasAttribute('aria-expanded') ? 'disclosure' : 'button';
  if (tag === 'INPUT') {
    const type = String(el.type || '').toLowerCase();
    if (type === 'range') return 'slider';
    if (type === 'checkbox') {
      return explicit === 'checkbox' ? 'checkbox' : 'switch';
    }
    if (WF_FIELD_TYPES.has(type)) return 'field';
  }
  if (tag === 'TEXTAREA') return 'field';
  if (tag === 'SELECT') {
    if (el.multiple) return null;
    const size = parseInt(el.getAttribute('size') || '0', 10);
    if (Number.isFinite(size) && size > 1) return null;
    return 'select';
  }
  if (tag === 'METER') return 'meter';
  if (tag === 'PROGRESS' || role === 'progressbar') return 'progress';
  if (role === 'radiogroup') return 'radios';
  if (role === 'tablist') return 'tabs';
  if (role === 'group') return el.querySelector('button[aria-pressed]') ? 'toggle' : null;
  // <output> is a status region by spec, but a plain readout often carries
  // data-water by mistake: require explicit live-region semantics or an
  // explicit data-water="toast" before it becomes a Toast pool.
  if (tag === 'OUTPUT') return explicit === 'toast' || liveRegion ? 'toast' : null;
  if (liveRegion || explicit === 'toast') return 'toast';
  return null;
}

function normalizeWaterflowOptions(options = {}) {
  const labels = options.labels || {};
  const announcements = options.announcements || {};
  const loadingMs = Number.isFinite(options.loadingMs) && options.loadingMs > 0 ? options.loadingMs : 1850;
  const successMs = Number.isFinite(options.successMs) && options.successMs > 0 ? options.successMs : 2300;
  const maxDpr = Number.isFinite(options.maxDpr) && options.maxDpr > 0 ? options.maxDpr : WF_DPR_CAP_DEFAULT;
  return {
    root: options.root || (typeof document !== 'undefined' ? document.body : null),
    selector: typeof options.selector === 'string' && options.selector.trim() ? options.selector : '[data-water]',
    labels: {
      loading: typeof labels.loading === 'string' ? labels.loading : 'Filling {percent}%',
      success: typeof labels.success === 'string' ? labels.success : 'Spilled!',
    },
    announcements: {
      loading: typeof announcements.loading === 'string' ? announcements.loading : 'Filling the water button.',
      success: typeof announcements.success === 'string' ? announcements.success : 'Done — the water spilled over.',
    },
    loadingMs,
    successMs,
    maxDpr,
    observe: options.observe !== false,
    toastMs: Number.isFinite(options.toastMs) && options.toastMs >= 0 ? options.toastMs : WF_TOAST_MS_DEFAULT,
    toastDrops: wfToastDropCount(options.toastDrops, WF_TOAST_DROP_COUNT),
    toastSpeed: wfNumberInRange(options.toastSpeed, WF_TOAST_SPEED_DEFAULT, WF_TOAST_SPEED_MIN, WF_TOAST_SPEED_MAX),
    theme: options.theme === undefined ? 'water' : options.theme,
    onModeChange: typeof options.onModeChange === 'function' ? options.onModeChange : null,
  };
}

function formatWaterLabel(template, percent) {
  return String(template).replace(/\{percent\}/g, String(percent));
}

function captureAttrs(el, names) {
  return names.map((name) => [name, el.hasAttribute(name) ? el.getAttribute(name) : null]);
}

function restoreAttrs(el, saved) {
  for (const [name, value] of saved) {
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  }
}

function dispatchWaterEvent(target, type, detail) {
  try {
    target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
  } catch {
    /* CustomEvent is unavailable in very old engines: events are optional */
  }
}

function waterflowSignatureDiffers(a, b) {
  if (!a || !b) return true;
  return (
    Math.abs(a.x - b.x) >= 0.5 ||
    Math.abs(a.y - b.y) >= 0.5 ||
    Math.abs(a.w - b.w) >= 0.5 ||
    Math.abs(a.h - b.h) >= 0.5
  );
}

export class WaterflowInstance {
  constructor(options = {}) {
    this.options = normalizeWaterflowOptions(options);
    this.root = wfResolveElement(this.options.root);
    if (!this.root) throw new Error('Waterflow: capture root not found');
    this.id = ++WaterflowInstance._seq;
    this.abort = new AbortController();
    this.controls = [];
    this.counters = { presses: 0, successes: 0 };
    this._extraObservers = [];
    this._quietTargets = new WeakSet();
    this.canvas = null;
    this.announcerEl = null;
    this._announceTimer = 0;
    this._refreshTimer = 0;
    this._pendingMutation = false;
    this._pendingGeometry = false;
    this._bootInFlight = false;
    this._cancelContextRestore = null;
    this._legacyMq = false;
    this._mutationObserver = null;
    this._resizeObserver = null;
    this._themeObserver = null;
    this._poolObserver = null;
    this._scrollDir = 0;
    this._lastScrollY = window.scrollY || 0;
    this._themeOption = this.options.theme;
    this._themeSignature = '';
    this._rootThemeStyle = null;
    this._rootThemeHadStyle = false;
    this._lastThemeStyleWrite = null;

    this.state = {
      mode: 'css',
      reason: 'booting',
      lastFailure: null,
      reducedMotion: false,
      renderer: null,
      snapshot: null,
      needsRender: false,
      needFreshCanvas: false,
      theme: null,
      bootToken: 0,
      captures: 0,
      destroyed: false,
      listeners: 0,
      observers: 0,
      lastSignature: null,
      lastDpr: 0,
      lastViewport: null,
      windowToken: 0,
      windowInFlight: false,
      loop: { rafId: 0, running: false, lastNow: 0, inFrame: false },
      clock: { timer: 0, running: false },
      fps: { lastNow: 0, ema: 0 },
    };

    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.state.reducedMotion = this.mq.matches;
    this._frameBound = (now) => this._frame(now);
    this._onResize = () => {
      this._closeAllSelectMenus();
      this._closeAllNewOverlays();
      for (const control of this.controls) {
      }
      this._scheduleRefresh('resize');
    };
    this._onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (y > this._lastScrollY + 0.5) this._scrollDir = 1;
      else if (y < this._lastScrollY - 0.5) this._scrollDir = -1;
      this._lastScrollY = y;
      // The canvas is fixed to the viewport, so scrolling does not move it:
      // redraw in the next frame with the pools' new viewport rects.
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
      this._scheduleRefresh('scroll');
    };
    this._onVisibility = () => this._handleVisibilityChange();
    this._onReducedMotionChange = () => this._handleReducedMotionChange();

    this._initTheme();
    this._createCanvas();
    this._createAnnouncer();
    this._mountControls();
    this._wireEnvironment();

    if (this.controls.length === 0) {
      this._setMode('css', 'no-controls');
    } else {
      this._setMode('css', 'booting');
      void this._tryStartWater('boot');
    }
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */

  get elements() {
    return this.controls.map((control) => control.el);
  }

  /** Re-scan for unclaimed controls, re-capture the page snapshot and redraw. */
  async refresh() {
    if (this.state.destroyed) return false;
    this._mountControls();
    if (this.controls.length === 0) return false;
    return this._tryStartWater('refresh');
  }

  /**
   * Drive a control yourself (sticky until changed):
   *  - button:     'idle' | 'loading' | 'success'
   *  - switch:     true | false
   *  - tabs:       zero-based index, tab element, or tab id
   *  - progress:   number in the element's own units, or null for indeterminate
   *  - toast:      'shown' | 'hidden'
   *  - field:      string value
   *  - radios:     zero-based index, radio value, radio id, or radio element
   *  - disclosure: true | false | 'open' | 'closed'
   *  - meter:      number in the element's own units
   *  - checkbox:   true | false | 'mixed' (aliases 'on' | 'off' | 'indeterminate')
   *  - select:     zero-based index, option value, option label, option id, or option element
   *  - toggle:     array of values (exact set), boolean (all / none), or one value/index/id/button
   */
  setState(target, state) {
    if (this.state.destroyed) throw new Error('Waterflow: instance has been destroyed');
    const control = this._resolveControl(target);
    if (!control) throw new Error('Waterflow.setState: control not found in this instance');
    if (control.kind === 'button') {
      if (state !== 'idle' && state !== 'loading' && state !== 'success') {
        throw new Error(`Waterflow.setState: unknown state "${String(state)}"`);
      }
      this._setButtonState(control, state, { manual: true });
      return this;
    }
    if (control.kind === 'switch') {
      if (typeof state !== 'boolean') throw new Error('Waterflow.setState: switch state must be true or false');
      this._setSwitchChecked(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'tabs') {
      this._selectTabByApi(control, state);
      return this;
    }
    if (control.kind === 'progress') {
      if (state !== null && !Number.isFinite(state)) {
        throw new Error('Waterflow.setState: progress state must be a number or null');
      }
      this._setProgressValue(control, state);
      return this;
    }
    if (control.kind === 'toast') {
      if (state === 'shown') this._showToast(control, control.message || control.el.textContent.trim());
      else if (state === 'hidden') this._hideToast(control);
      else throw new Error(`Waterflow.setState: unknown toast state "${String(state)}"`);
      return this;
    }
    if (control.kind === 'field') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: field state must be a string');
      this._setFieldValue(control, state);
      return this;
    }
    if (control.kind === 'radios') {
      this._selectRadioByApi(control, state);
      return this;
    }
    if (control.kind === 'disclosure') {
      let next = null;
      if (typeof state === 'boolean') next = state;
      else if (state === 'open') next = true;
      else if (state === 'closed') next = false;
      if (next === null) {
        throw new Error('Waterflow.setState: disclosure state must be true, false, "open" or "closed"');
      }
      this._setDisclosureExpanded(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'meter') {
      if (!Number.isFinite(state)) throw new Error('Waterflow.setState: meter state must be a number');
      this._setMeterValue(control, state);
      return this;
    }
    if (control.kind === 'checkbox') {
      this._setCheckboxState(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'select') {
      this._selectOptionByApi(control, state);
      return this;
    }
    if (control.kind === 'toggle') {
      this._setToggleByApi(control, state);
      return this;
    }
    if (control.kind === 'textarea') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: textarea state must be a string');
      this._setTextareaValue(control, state);
      return this;
    }
    if (control.kind === 'menu') {
      const next = this._parseOpenState(state, 'menu');
      this._setMenuOpen(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'dialog') {
      const next = this._parseOpenState(state, 'dialog');
      this._setDialogOpen(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'tooltip') {
      let next = null;
      if (typeof state === 'boolean') next = state;
      else if (state === 'shown') next = true;
      else if (state === 'hidden') next = false;
      if (next === null) {
        throw new Error('Waterflow.setState: tooltip state must be true, false, "shown" or "hidden"');
      }
      this._setTooltipShown(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'badge') {
      if (state !== 'low' && state !== 'mid' && state !== 'high') {
        throw new Error(`Waterflow.setState: unknown badge level "${String(state)}"`);
      }
      this._setBadgeLevel(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'card') {
      throw new Error('Waterflow.setState: card has no state — it is display-only');
    }
    if (control.kind === 'table') {
      throw new Error('Waterflow.setState: table has no state — sort with its header buttons');
    }
    if (control.kind === 'combobox') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: combobox state must be a string');
      this._setComboboxValue(control, state);
      return this;
    }
    throw new Error('Waterflow.setState: slider has no state — read or write its value natively');
  }

  _parseOpenState(state, name) {
    if (typeof state === 'boolean') return state;
    if (state === 'open') return true;
    if (state === 'closed') return false;
    throw new Error(`Waterflow.setState: ${name} state must be true, false, "open" or "closed"`);
  }

  /** Read the current state of a control (kind-specific, see setState). */
  getState(target) {
    const control = this._resolveControl(target);
    if (!control) throw new Error('Waterflow.getState: control not found in this instance');
    if (control.kind === 'button') return control.state;
    if (control.kind === 'switch') return !!control.el.checked;
    if (control.kind === 'tabs') return control.activeIndex;
    if (control.kind === 'progress') {
      return control.progressState.indeterminate ? null : control.progressState.value;
    }
    if (control.kind === 'toast') return control.toastState;
    if (control.kind === 'field') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'radios') {
      const active = control.activeRadio >= 0 ? control.radioList[control.activeRadio] : null;
      return active ? active.el.value : null;
    }
    if (control.kind === 'disclosure') return !!control.expanded;
    if (control.kind === 'meter') return control.meterState.value;
    if (control.kind === 'checkbox') {
      return control.el.indeterminate ? 'mixed' : !!control.el.checked;
    }
    if (control.kind === 'select') {
      return control.el.selectedIndex >= 0 ? String(control.el.value) : null;
    }
    if (control.kind === 'toggle') {
      return control.toggleList
        .filter((item) => item.el.getAttribute('aria-pressed') === 'true')
        .map((item) => item.value);
    }
    if (control.kind === 'textarea') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'menu') return !!control.menu.open;
    if (control.kind === 'dialog') return !!control.dialog.open;
    if (control.kind === 'tooltip') return control.tooltip.shown ? 'shown' : 'hidden';
    if (control.kind === 'badge') return control.badge.level;
    if (control.kind === 'card') {
      throw new Error('Waterflow.getState: card has no state — it is display-only');
    }
    if (control.kind === 'table') {
      throw new Error('Waterflow.getState: table has no state — read its aria-sort and rows');
    }
    if (control.kind === 'combobox') return String(control.el.value == null ? '' : control.el.value);
    throw new Error('Waterflow.getState: slider has no state — read its value natively');
  }

  /** Show a toast with a message (the message is announced by its live region).
   *  options: { drops?, speed?, duration? } override the element's
   *  data-water-drops / data-water-speed / data-water-duration and the instance
   *  toastDrops / toastSpeed / toastMs for this show only.  A number as the
   *  third argument is shorthand for { duration }. */
  showToast(target, message, options) {
    if (this.state.destroyed) throw new Error('Waterflow: instance has been destroyed');
    const control = this._resolveControl(target);
    if (!control) throw new Error('Waterflow.showToast: control not found in this instance');
    if (control.kind !== 'toast') throw new Error('Waterflow.showToast: target is not a toast control');
    let opts = options;
    if (typeof opts === 'number') opts = { duration: opts };
    if (!opts || typeof opts !== 'object') opts = null;
    const showOpts = opts ? { drops: opts.drops, speed: opts.speed, duration: opts.duration } : undefined;
    this._showToast(control, String(message === undefined || message === null ? '' : message).trim(), showOpts);
    return this;
  }

  /** Remove the canvas, pool wrappers, listeners, observers and timers. */
  destroy() {
    if (this.state.destroyed) return;
    this.state.destroyed = true;
    this.state.bootToken += 1;
    this.state.windowToken += 1;
    this.state.windowInFlight = false;
    this._cancelLoop();
    window.clearTimeout(this._refreshTimer);
    window.clearTimeout(this._announceTimer);
    this._refreshTimer = 0;
    this._announceTimer = 0;

    for (const observer of this._extraObservers) {
      observer.disconnect();
      this.state.observers = Math.max(0, this.state.observers - 1);
    }
    this._extraObservers = [];
    for (const control of this.controls) {
      if (control.kind === 'toast') {
        if (control.toastTimer) {
          window.clearTimeout(control.toastTimer);
          control.toastTimer = 0;
        }
        if (control.toastArriveTimer) {
          window.clearTimeout(control.toastArriveTimer);
          control.toastArriveTimer = 0;
        }
        this._removeToastDrops(control);
      }
      if (control.kind === 'select' && control.selectMenu && control.selectMenu.blurTimer) {
        window.clearTimeout(control.selectMenu.blurTimer);
        control.selectMenu.blurTimer = 0;
      }
    }

    if (this._themeObserver) {
      this._themeObserver.disconnect();
      this._themeObserver = null;
      this.state.observers = Math.max(0, this.state.observers - 1);
    }
    if (this._mutationObserver) {
      this._mutationObserver.disconnect();
      this._mutationObserver = null;
      this.state.observers = Math.max(0, this.state.observers - 1);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
      this.state.observers = Math.max(0, this.state.observers - 1);
    }
    if (this._poolObserver) {
      this._poolObserver.disconnect();
      this._poolObserver = null;
      this.state.observers = Math.max(0, this.state.observers - 1);
    }
    if (this._legacyMq && typeof this.mq.removeListener === 'function') {
      this.mq.removeListener(this._onReducedMotionChange);
    }
    this.abort.abort();
    this.state.listeners = 0;
    if (this._cancelContextRestore) {
      this._cancelContextRestore();
      this._cancelContextRestore = null;
    }

    if (this.state.renderer) {
      try {
        this.state.renderer.dispose();
      } catch {
        /* resources are released by the browser when the canvas is removed */
      }
      this.state.renderer = null;
    }
    if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    if (this.announcerEl && this.announcerEl.parentNode) this.announcerEl.parentNode.removeChild(this.announcerEl);
    this.canvas = null;
    this.announcerEl = null;

    for (const control of this.controls) {
      this._restoreControl(control);
    }
    this.controls = [];
    this.state.snapshot = null;
    this._restoreRootThemeStyle();
    this.state.needsRender = false;
    this.state.mode = 'css';
    this.state.reason = 'destroyed';
    if (typeof waterflowUnregisterInstance === 'function') waterflowUnregisterInstance(this);
  }

  /** Read-only diagnostics used by tests and the demo status pill. */
  debug() {
    const firstButton = this.controls.find((c) => c.kind === 'button') || null;
    const firstSlider = this.controls.find((c) => c.kind === 'slider') || null;
    const pools = {};
    for (const control of this.controls) {
      pools[control.pool.name] = this._poolDebug(control);
    }
    const renderer = this.state.renderer;
    const snapshot = this.state.snapshot;
    return {
      id: this.id,
      mode: this.state.mode,
      reason: this.state.reason,
      lastFailure: this.state.lastFailure,
      destroyed: this.state.destroyed,
      reducedMotion: this.state.reducedMotion,
      theme: {
        name: wfThemeName(this.state.theme),
        base: this.state.theme ? this.state.theme.base : null,
        deep: this.state.theme ? this.state.theme.deep : null,
        accent: this.state.theme ? this.state.theme.accent : null,
        ink: this.state.theme ? this.state.theme.ink : null,
        focus: this.state.theme ? this.state.theme.focus : null,
      },
      running: !!this.state.loop.rafId,
      buttonClock: !!this.state.clock.timer,
      buttonState: firstButton ? firstButton.state : 'idle',
      buttonProgress: firstButton ? wfRound(firstButton.progress, 3) : 0,
      buttonLabel: firstButton ? firstButton.labelText : '',
      sliderValue: firstSlider ? firstSlider.slider.value : 0,
      current: firstSlider ? wfRound(firstSlider.slider.current, 3) : 0,
      fps: Math.round(this.state.fps.ema || 0),
      pools,
      controls: this.controls.map((c) => {
        const entry = { id: c.id, name: c.pool.name, kind: c.kind, state: null };
        if (c.kind === 'button') {
          entry.state = c.state;
          entry.progress = wfRound(c.progress, 3);
        } else if (c.kind === 'switch') {
          entry.checked = !!c.el.checked;
          entry.state = c.el.checked ? 'on' : 'off';
        } else if (c.kind === 'tabs') {
          entry.selectedIndex = c.activeIndex;
          const active = c.tabs[c.activeIndex];
          entry.selectedId = active && active.el.id ? active.el.id : null;
          entry.tabs = c.tabs.length;
        } else if (c.kind === 'progress') {
          const ps = c.progressState;
          entry.indeterminate = !!ps.indeterminate;
          entry.value = ps.value;
          entry.max = ps.max;
          entry.percent = wfRound(ps.percent, 3);
          entry.state = ps.indeterminate ? 'indeterminate' : ps.percent >= 1 ? 'full' : 'filling';
        } else if (c.kind === 'toast') {
          entry.state = c.toastState;
          entry.message = c.message;
        } else if (c.kind === 'field') {
          const f = c.fieldState;
          entry.state = f.invalid ? 'invalid' : f.length > 0 ? 'filled' : 'empty';
          entry.value = String(c.el.value == null ? '' : c.el.value);
          entry.length = f.length;
          entry.percent = wfRound(f.percent, 3);
          entry.focused = f.focused;
        } else if (c.kind === 'radios') {
          const active = c.activeRadio >= 0 ? c.radioList[c.activeRadio] : null;
          entry.selectedIndex = c.activeRadio;
          entry.selectedValue = active ? active.el.value : null;
          entry.selectedId = active && active.el.id ? active.el.id : null;
          entry.options = c.radioList.length;
        } else if (c.kind === 'disclosure') {
          entry.state = c.expanded ? 'open' : 'closed';
          entry.expanded = !!c.expanded;
          entry.panelId = c.disclosurePanels[0] && c.disclosurePanels[0].el ? c.disclosurePanels[0].el.id || null : null;
          entry.panels = c.disclosurePanels.length;
        } else if (c.kind === 'meter') {
          const ms = c.meterState;
          entry.state = ms.zone;
          entry.zone = ms.zone;
          entry.value = ms.value;
          entry.min = ms.min;
          entry.max = ms.max;
          entry.low = ms.low;
          entry.high = ms.high;
          entry.optimum = ms.optimum;
          entry.percent = wfRound(ms.percent, 3);
        } else if (c.kind === 'checkbox') {
          const mixed = !!c.el.indeterminate;
          entry.state = mixed ? 'mixed' : c.el.checked ? 'on' : 'off';
          entry.checked = !!c.el.checked;
          entry.indeterminate = mixed;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'select') {
          const idx = c.el.selectedIndex;
          const opt = idx >= 0 ? c.el.options[idx] : null;
          entry.state = 'selected';
          entry.selectedIndex = idx;
          entry.selectedValue = opt ? opt.value : null;
          entry.value = opt ? opt.value : null;
          entry.label = opt ? String(opt.textContent || '').trim() : null;
          entry.selectedId = opt && opt.id ? opt.id : null;
          entry.options = c.el.options.length;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'toggle') {
          const pressed = c.toggleList.filter((item) => item.el.getAttribute('aria-pressed') === 'true');
          entry.state = pressed.length ? 'on' : 'off';
          entry.count = pressed.length;
          entry.pressed = pressed.map((item) => item.value);
          entry.options = c.toggleList.length;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'textarea') {
          const t = c.textareaState;
          entry.state = t.invalid ? 'invalid' : t.length > 0 ? 'filled' : 'empty';
          entry.value = String(c.el.value == null ? '' : c.el.value);
          entry.length = t.length;
          entry.lines = t.lines;
          entry.wrappedLines = t.wrappedLines;
          entry.visibleRows = t.visibleRows;
          entry.percent = wfRound(t.percent, 3);
          entry.focused = t.focused;
          entry.invalid = t.invalid;
          entry.caretX = wfRound(t.caretX, 3);
          entry.caretY = wfRound(t.caretY, 3);
        } else if (c.kind === 'menu') {
          entry.state = c.menu.open ? 'open' : 'closed';
          entry.open = !!c.menu.open;
          entry.items = c.menu.items.length;
          entry.activeIndex = c.menu.activeIndex;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'dialog') {
          entry.state = c.dialog.open ? 'open' : 'closed';
          entry.open = !!c.dialog.open;
          entry.dialogId = c.dialog.el ? c.dialog.el.id || null : null;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'tooltip') {
          const tp = c.tooltip;
          entry.state = tp.shown ? 'shown' : 'hidden';
          entry.open = !!tp.shown;
          entry.source = tp.sourceId || (tp.fromTitle ? 'title' : null);
          entry.bubbleId = tp.el ? tp.id : null;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'badge') {
          const b = c.badge;
          entry.state = b.level;
          entry.level = b.level;
          entry.percent = wfRound(b.percent, 3);
        } else if (c.kind === 'card') {
          entry.state = 'ready';
          entry.percent = WF_CARD_FILL;
        } else if (c.kind === 'table') {
          const tb = c.table;
          entry.state = tb.sortDirection ? 'sorted' : 'ready';
          entry.rows = tb.rows.length;
          entry.headers = tb.headers.length;
          entry.activeRow = tb.activeRow;
          entry.sortColumn = tb.sortColumn;
          entry.sortDirection = tb.sortDirection;
          entry.percent = WF_TABLE_FILL;
        } else if (c.kind === 'combobox') {
          const cb = c.combobox;
          const s = c.comboboxState;
          entry.state = s.invalid ? 'invalid' : s.length > 0 ? 'filled' : 'empty';
          entry.value = String(c.el.value == null ? '' : c.el.value);
          entry.length = s.length;
          entry.percent = wfRound(s.percent, 3);
          entry.focused = s.focused;
          entry.invalid = s.invalid;
          entry.open = !!cb.open;
          entry.activeIndex = cb.activeIndex;
          entry.options = cb.open ? cb.optionEls.length : cb.options.length;
          entry.total = cb.options.length;
        }
        return entry;
      }),
      renderer: renderer
        ? {
            frames: renderer.stats.frames,
            lastRenderMs: wfRound(renderer.stats.lastRenderMs, 2),
            canvas: [this.canvas.width, this.canvas.height],
            drawingBuffer: renderer.gl
              ? [renderer.gl.drawingBufferWidth, renderer.gl.drawingBufferHeight]
              : null,
            maxTextureSide: renderer.maxTextureSide,
            viewport: renderer.viewport
              ? { width: wfRound(renderer.viewport.width, 1), height: wfRound(renderer.viewport.height, 1) }
              : null,
          }
        : null,
      snapshot: snapshot
        ? {
            width: snapshot.width,
            height: snapshot.height,
            pixelWidth: snapshot.pixelWidth,
            pixelHeight: snapshot.pixelHeight,
            window: snapshot.window
              ? {
                  x: wfRound(snapshot.window.x, 1),
                  y: wfRound(snapshot.window.y, 1),
                  width: wfRound(snapshot.window.width, 1),
                  height: wfRound(snapshot.window.height, 1),
                }
              : null,
            page: snapshot.page
              ? { width: wfRound(snapshot.page.width, 1), height: wfRound(snapshot.page.height, 1) }
              : null,
          }
        : null,
      dpr: Math.min(window.devicePixelRatio || 1, this.options.maxDpr),
      counters: { presses: this.counters.presses, successes: this.counters.successes },
      captures: this.state.captures,
      listeners: this.state.listeners,
      observers: this.state.observers,
      elements: this.controls.length,
    };
  }

  snapshotDataUrl() {
    return this.state.snapshot ? this.state.snapshot.canvas.toDataURL('image/png') : null;
  }

  /* ------------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------------ */

  /**
   * Change the water theme at runtime.
   *  - Preset name ("water" | "orange" | "grape" | "apple" | "berry" |
   *    "matcha" | "rose" | "midnight") or hex colour: writes
   *    data-water-theme on the root so the attribute stays the source of truth.
   *  - Object { base, ... } applies a custom palette directly (the root
   *    attribute is cleared so it cannot shadow the object).
   *  - null / undefined resets to the default "water" theme.
   */
  setTheme(theme) {
    if (this.state.destroyed) throw new Error('Waterflow: instance has been destroyed');
    if (theme === null || theme === undefined) {
      wfResolveTheme('water');
      this._themeOption = 'water';
      const hadAttr = this.root.hasAttribute('data-water-theme');
      if (hadAttr) this.root.removeAttribute('data-water-theme');
      if (!hadAttr && this.state.theme && this.state.theme.name === 'water') return this;
      this._themeSignature = '';
      this._refreshTheme('api', { recapture: true });
      return this;
    }
    if (typeof theme === 'string') {
      const resolved = wfResolveTheme(theme);
      const attrValue = resolved.name !== 'custom' ? resolved.name : resolved.base;
      const prev = this.root.getAttribute('data-water-theme');
      this._themeOption = 'water';
      if (prev !== attrValue) {
        this.root.setAttribute('data-water-theme', attrValue);
        this._lastThemeStyleWrite = null;
      } else if (wfThemeSignature(resolved) === this._themeSignature) {
        return this;
      }
      this._themeSignature = '';
      this._refreshTheme('api', { recapture: true });
      return this;
    }
    if (typeof theme === 'object' && !Array.isArray(theme)) {
      const resolved = wfResolveTheme(theme);
      const hadAttr = this.root.hasAttribute('data-water-theme');
      if (hadAttr) this.root.removeAttribute('data-water-theme');
      this._themeOption = theme;
      if (!hadAttr && wfThemeSignature(resolved) === this._themeSignature) return this;
      this._themeSignature = '';
      this._refreshTheme('api', { recapture: true });
      return this;
    }
    throw new Error('Waterflow.setTheme: theme must be a preset name, a hex colour or a theme object');
  }

  /** Current resolved theme palette (name, eight CSS tokens, three shader colours). */
  getTheme() {
    return wfCloneTheme(this.state.theme || wfResolveTheme('water'));
  }

  _initTheme() {
    const optionTheme = wfResolveTheme(this._themeOption);
    this.state.theme = this._themeFromRootAttribute() || optionTheme;
    this._themeSignature = wfThemeSignature(this.state.theme);
    this._applyRootTheme(this.state.theme);
  }

  _themeFromRootAttribute() {
    if (!this.root || !this.root.getAttribute) return null;
    const raw = this.root.getAttribute('data-water-theme');
    if (!raw || !raw.trim()) return null;
    try {
      return wfResolveTheme(raw);
    } catch {
      return null;
    }
  }

  _applyRootTheme(theme) {
    const style = this.root && this.root.style;
    if (!style) return;
    if (!this._rootThemeStyle) {
      this._rootThemeHadStyle = this.root.hasAttribute ? this.root.hasAttribute('style') : true;
      this._rootThemeStyle = WF_THEME_CSS_VARS.map((prop) => [
        prop,
        style.getPropertyValue(prop),
        style.getPropertyPriority(prop),
      ]);
    }
    const vars = wfThemeCssVars(theme);
    for (const prop of WF_THEME_CSS_VARS) style.setProperty(prop, vars[prop]);
    this._lastThemeStyleWrite = this.root.getAttribute('style') || '';
  }

  _restoreRootThemeStyle() {
    if (!this._rootThemeStyle || !this.root || !this.root.style) return;
    const style = this.root.style;
    for (const [prop, value, priority] of this._rootThemeStyle) {
      if (value) style.setProperty(prop, value, priority);
      else style.removeProperty(prop);
    }
    this._rootThemeStyle = null;
    if (!this._rootThemeHadStyle && style.length === 0 && this.root.removeAttribute) {
      this.root.removeAttribute('style');
    }
    this._lastThemeStyleWrite = this.root.getAttribute('style') || '';
  }

  _applyControlTheme(control) {
    let theme = null;
    const raw = control.el && control.el.getAttribute ? control.el.getAttribute('data-water-theme') : null;
    if (raw && raw.trim()) {
      try {
        theme = wfResolveTheme(raw);
      } catch {
        theme = null;
      }
    }
    const own = !!theme;
    if (!own) theme = this.state.theme || wfResolveTheme('water');
    control.themeOwn = own;
    control.pool.theme = theme;
    if (own) {
      const vars = wfThemeCssVars(theme);
      for (const prop of WF_THEME_CSS_VARS) control.poolEl.style.setProperty(prop, vars[prop]);
    } else if (control.themeOwnApplied) {
      for (const prop of WF_THEME_CSS_VARS) control.poolEl.style.removeProperty(prop);
    }
    control.themeOwnApplied = own;
    if (control.kind === 'toast' && control.toastDropsEl) {
      const vars = wfThemeCssVars(theme);
      for (const prop of WF_THEME_CSS_VARS) control.toastDropsEl.style.setProperty(prop, vars[prop]);
    }
    if (control.kind === 'select') this._applySelectMenuTheme(control, theme);
    if (control.kind === 'dialog') this._applyDialogTheme(control);
    const active = control.pool.theme || theme || this.state.theme;
    for (const popup of this._controlPopups(control)) {
      if (popup.pool && popup.pool.name !== `${control.pool.name}:menu`) {
        this._themePortal(popup.el, popup.pool, active);
      }
    }
  }

  /** The option list is portalled to <body>, outside the themed root: copy the
   *  active theme tokens onto it so its CSS fallback surface follows the theme. */
  _applySelectMenuTheme(control, theme) {
    const menu = control.selectMenu;
    if (!menu) return;
    const activeTheme = theme || control.pool.theme || this.state.theme || wfResolveTheme('water');
    if (menu.pool) menu.pool.theme = activeTheme;
    if (!menu.el) return;
    const vars = wfThemeCssVars(activeTheme);
    for (const prop of WF_THEME_CSS_VARS) menu.el.style.setProperty(prop, vars[prop]);
  }

  _refreshTheme(reason, opts = {}) {
    if (this.state.destroyed) return;
    let next;
    try {
      next = this._themeFromRootAttribute() || wfResolveTheme(this._themeOption);
    } catch {
      next = wfResolveTheme('water');
    }
    const prevSig = this._themeSignature;
    const sig = wfThemeSignature(next);
    this.state.theme = next;
    this._themeSignature = sig;
    this._applyRootTheme(next);
    for (const control of this.controls) this._applyControlTheme(control);
    if (sig === prevSig && reason !== 'api') return;
    if (opts.emit !== false) this._emitTheme(this.root, null);
    if (this.state.mode !== 'webgl') return;
    this._renderThemeNow();
    if (opts.recapture) void this._tryStartWater('theme');
  }

  _renderThemeNow() {
    if (this.state.destroyed || this.state.mode !== 'webgl' || !this.state.renderer) return;
    try {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      this._syncRendererUniforms(now, 0, false);
      this.state.renderer.render();
      this.state.needsRender = false;
    } catch {
      this.state.needsRender = true;
    }
  }

  _emitTheme(target, control) {
    const theme = control && control.pool.theme ? control.pool.theme : this.state.theme;
    const detail = {
      theme: wfThemeName(theme),
      palette: wfCloneTheme(theme),
      scope: control ? 'control' : 'instance',
      instance: this,
    };
    if (control) detail.control = control.el;
    dispatchWaterEvent(target || this.root, 'waterflow:theme', detail);
  }

  /* ------------------------------------------------------------------------
     Mounting
     ------------------------------------------------------------------------ */

  _createCanvas() {
    const canvas = document.createElement('canvas');
    canvas.className = 'wf-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('data-water-ui', '');
    canvas.dataset.mode = 'css';
    this.canvas = canvas;
    this.root.appendChild(canvas);
    this._positionCanvas();
  }

  _positionCanvas() {
    const canvas = this.canvas;
    if (!canvas || !this.root.isConnected) return;
    // The canvas is a fixed layer covering exactly the viewport (CSS px); the
    // renderer's drawing buffer is viewport × DPR and pools are placed in
    // viewport coordinates, so it no longer follows the page's scroll height.
    const renderer = this.state.renderer;
    const vp = renderer && renderer.viewport ? renderer.viewport : this._viewportSize();
    canvas.style.left = '0px';
    canvas.style.top = '0px';
    canvas.style.width = `${vp.width}px`;
    canvas.style.height = `${vp.height}px`;
  }

  _viewportSize() {
    const de = document.documentElement;
    const width = (de && de.clientWidth) || window.innerWidth || 1;
    const height = (de && de.clientHeight) || window.innerHeight || 1;
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }

  _createAnnouncer() {
    const el = document.createElement('div');
    el.className = 'wf-announcer wf-sr-only';
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.setAttribute('data-water-ui', '');
    this.root.appendChild(el);
    this.announcerEl = el;
  }

  _nextPoolName(kind) {
    const count = this.controls.filter((c) => c.kind === kind).length;
    return count === 0 ? kind : `${kind}:${count + 1}`;
  }

  _mountControls() {
    const added = [];
    if (!this.root || !this.root.querySelectorAll) return added;
    const nodes = Array.from(this.root.querySelectorAll(this.options.selector));
    for (const el of nodes) {
      const kind = isWaterControl(el);
      if (!kind) continue;
      if (el.closest('[data-water-pool], .wf-pool')) continue;
      const control = this._wrapControl(el, kind);
      if (this._poolObserver && control.poolEl) this._poolObserver.observe(control.poolEl);
      added.push(control);
    }
    return added;
  }

  _wrapControl(el, kind) {
    const parent = el.parentNode;
    const poolEl = document.createElement('div');
    poolEl.className = `wf-pool wf-pool--${kind}`;
    poolEl.setAttribute('data-water-pool', '');
    poolEl.setAttribute('data-water-ui', '');
    poolEl.setAttribute('data-water-kind', kind);
    poolEl.setAttribute('data-water-mode', this.state.mode === 'webgl' ? 'webgl' : 'css');

    const surfaceEl = document.createElement('span');
    surfaceEl.className = `wf-css-surface wf-css-surface--${kind}`;
    surfaceEl.setAttribute('aria-hidden', 'true');
    poolEl.appendChild(surfaceEl);

    let fillEl = null;
    if (
      kind === 'switch' ||
      kind === 'tabs' ||
      kind === 'progress' ||
      kind === 'toast' ||
      kind === 'field' ||
      kind === 'disclosure' ||
      kind === 'radios' ||
      kind === 'meter' ||
      kind === 'checkbox' ||
      kind === 'select' ||
      kind === 'toggle' ||
      kind === 'textarea' ||
      kind === 'menu' ||
      kind === 'dialog' ||
      kind === 'tooltip' ||
      kind === 'badge' ||
      kind === 'card' ||
      kind === 'table' ||
      kind === 'combobox'
    ) {
      fillEl = document.createElement('span');
      fillEl.className = 'wf-css-fill';
      fillEl.setAttribute('aria-hidden', 'true');
      surfaceEl.appendChild(fillEl);
    }

    let thumbEl = null;
    let indicatorEl = null;
    let markEl = null;
    if (kind === 'checkbox') {
      markEl = document.createElement('span');
      markEl.className = 'wf-check__mark';
      markEl.setAttribute('aria-hidden', 'true');
      poolEl.appendChild(markEl);
    }
    if (kind === 'slider' || kind === 'switch') {
      thumbEl = document.createElement('span');
      thumbEl.className = kind === 'switch' ? 'wf-switch__thumb' : 'wf-thumb';
      thumbEl.setAttribute('aria-hidden', 'true');
      poolEl.appendChild(thumbEl);
    } else if (kind === 'tabs' || kind === 'radios') {
      indicatorEl = document.createElement('span');
      indicatorEl.className = kind === 'radios' ? 'wf-radio-indicator' : 'wf-tab-indicator';
      indicatorEl.setAttribute('aria-hidden', 'true');
      poolEl.appendChild(indicatorEl);
    }

    parent.insertBefore(poolEl, el);
    poolEl.appendChild(el);

    const control = {
      id: `${kind}-${this.controls.length + 1}`,
      kind,
      el,
      parent,
      poolEl,
      surfaceEl,
      fillEl,
      thumbEl,
      indicatorEl,
      markEl,
      pointer: { activeId: null, lastActive: null, lastHover: null },
      hover: 0,
      hoverTarget: 0,
      hoverU: 0.5,
      hoverV: 0.5,
      state: 'idle',
      manual: false,
      progress: 0,
      loadStart: 0,
      successStart: 0,
      labelText: '',
      labelEl: null,
      generatedLabel: false,
      originalLabelHtml: '',
      originalLabelText: '',
      themeOwn: false,
      themeOwnApplied: false,
      originalAttrs: captureAttrs(el, WF_CONTROL_ATTRS[kind] || []),
      originalStyle: el.getAttribute('style'),
      originalText: kind === 'toast' ? el.textContent : '',
      nextSlosh: 0,
      sloshToggle: 0,
      slider: { min: 0, max: 100, value: 0, percent: 0, current: 0, dir: 1 },
      checked: false,
      fillDisplay: 0,
      fillTarget: 0,
      presenceDisplay: 1,
      presenceTarget: 1,
      current: 0,
      surgeDir: 1,
      tabs: [],
      activeIndex: -1,
      tabX: 0,
      tabW: 0,
      focus: 0,
      panelRestore: [],
      progressState: { indeterminate: false, value: 0, min: 0, max: 100, percent: 0 },
      toastState: 'hidden',
      toastTimer: 0,
      toastArriveTimer: 0,
      toastDropsEl: null,
      message: '',
      fieldState: { length: 0, focused: false, caret: 0.5, invalid: false, percent: 0 },
      disclosurePanels: [],
      expanded: false,
      radioList: [],
      activeRadio: -1,
      radioX: 0,
      radioW: 0,
      meterState: { value: 0, min: 0, max: 1, low: 0, high: 1, optimum: 0.5, percent: 0, zone: 'optimum' },
      checkState: null,
      checkboxOriginal: null,
      selectOptions: [],
      selectedIndex: -1,
      selectOriginalIndex: 0,
      selectMenu: {
        id: '',
        el: null,
        listEl: null,
        pool: null,
        open: false,
        activeIndex: -1,
        optionEls: [],
        lastPointerAt: -1e9,
        menuPointerAt: -1e9,
        blurTimer: 0,
        typeahead: '',
        typeaheadAt: 0,
        focusDisplay: 0.5,
        focusTarget: 0.5,
        fillDisplay: WF_SELECTMENU_FILL.base,
        fillTarget: WF_SELECTMENU_FILL.base,
        current: 0,
        surgeDir: 1,
      },
      toggleList: [],
      toggleIndex: 0,
      toggleFocus: 0.5,
      textareaState: {
        value: '',
        length: 0,
        lines: 0,
        wrappedLines: 0,
        visibleRows: 4,
        focused: false,
        caretX: 0.5,
        caretY: 0.5,
        invalid: false,
        percent: WF_TEXTAREA_FILL.empty,
      },
      menu: {
        id: '',
        el: null,
        listEl: null,
        pool: null,
        sourceEl: null,
        sourceOriginalId: null,
        sourceId: '',
        sourceHidden: null,
        open: false,
        items: [],
        optionEls: [],
        activeIndex: -1,
        typeahead: '',
        typeaheadAt: 0,
        keyboardIntent: 0,
        focusDisplay: 0.5,
        focusTarget: 0.5,
        fillDisplay: WF_MENU_FILL.closed,
        fillTarget: WF_MENU_FILL.closed,
        current: 0,
        surgeDir: 1,
      },
      dialog: {
        el: null,
        open: false,
        wasOpen: false,
        generatedId: false,
        originalId: null,
        originalStyle: null,
        originalMarker: null,
        pendingSource: '',
        escapeRequested: false,
      },
      tooltip: {
        id: '',
        el: null,
        textEl: null,
        pool: null,
        sourceEl: null,
        sourceId: null,
        sourceHidden: null,
        fromTitle: false,
        shown: false,
        focusDisplay: 0.5,
        fillDisplay: WF_TOOLTIP_FILL.bubble,
        fillTarget: WF_TOOLTIP_FILL.bubble,
        presenceDisplay: 0,
        presenceTarget: 0,
        current: 0,
      },
      badge: { level: 'mid', percent: WF_BADGE_FILL.mid },
      table: {
        scrollerEl: null,
        tbodyEl: null,
        rows: [],
        rowOriginalOrder: [],
        headers: [],
        sortColumn: null,
        sortDirection: null,
        sortIndex: -1,
        activeRow: -1,
        focusDisplay: 0.5,
        focusTarget: 0.5,
      },
      combobox: {
        id: '',
        el: null,
        listEl: null,
        pool: null,
        options: [],
        optionEls: [],
        query: '',
        open: false,
        activeIndex: -1,
        focusDisplay: 0.5,
        focusTarget: 0.5,
        fillDisplay: WF_COMBOBOX_FILL.empty,
        fillTarget: WF_COMBOBOX_FILL.empty,
        current: 0,
        surgeDir: 1,
      },
      comboboxState: {
        value: '',
        length: 0,
        focused: false,
        caret: 0.5,
        invalid: false,
        percent: WF_COMBOBOX_FILL.empty,
      },
      pool: {
        name: this._nextPoolName(kind),
        el: poolEl,
        kind,
        sim: new WaveSim({ ...WF_POOL_SIMS[kind] }),
        time: 0,
        flowPhase: 0,
        current: 0,
        fill: 0,
        spillTime: -1,
        energy: 0,
        animating: false,
        focus: 0,
        focusY: 0.5,
        indeterminate: false,
        alpha: 1,
        zone: 0,
        hover: 0,
        hoverU: 0.5,
        hoverV: 0.5,
        theme: null,
      },
    };
    this.controls.push(control);
    this._applyControlTheme(control);

    if (kind === 'button') this._setupButton(control);
    else if (kind === 'slider') this._setupSlider(control);
    else if (kind === 'switch') this._setupSwitch(control);
    else if (kind === 'tabs') this._setupTabs(control);
    else if (kind === 'progress') this._setupProgress(control);
    else if (kind === 'toast') this._setupToast(control);
    else if (kind === 'field') this._setupField(control);
    else if (kind === 'disclosure') this._setupDisclosure(control);
    else if (kind === 'radios') this._setupRadios(control);
    else if (kind === 'meter') this._setupMeter(control);
    else if (kind === 'checkbox') this._setupCheckbox(control);
    else if (kind === 'select') this._setupSelect(control);
    else if (kind === 'toggle') this._setupToggle(control);
    else if (kind === 'textarea') this._setupTextarea(control);
    else if (kind === 'menu') this._setupMenu(control);
    else if (kind === 'dialog') this._setupDialog(control);
    else if (kind === 'tooltip') this._setupTooltip(control);
    else if (kind === 'badge') this._setupBadge(control);
    else if (kind === 'card') this._setupCard(control);
    else if (kind === 'table') this._setupTable(control);
    else if (kind === 'combobox') this._setupCombobox(control);
    if (kind !== 'badge') this._attachPointer(control);
    return control;
  }

  _setupButton(control) {
    const el = control.el;
    let labelEl = el.querySelector('[data-water-label]');
    let generatedLabel = false;
    if (!labelEl) {
      labelEl = document.createElement('span');
      labelEl.className = 'wf-button__label';
      labelEl.setAttribute('data-water-label', '');
      while (el.firstChild) labelEl.appendChild(el.firstChild);
      el.appendChild(labelEl);
      generatedLabel = true;
    }
    control.labelEl = labelEl;
    control.generatedLabel = generatedLabel;
    control.originalLabelHtml = labelEl.innerHTML;
    control.originalLabelText = labelEl.textContent.trim();
    control.labelText = control.originalLabelText;
    control.state = 'idle';
    this._setButtonDomState(control, 'idle');
    this._reserveButtonWidth(control);
    this._on(el, 'click', (event) => this._onButtonClick(control, event));
  }

  /**
   * Reserve room for the widest label (idle / loading / success) so a
   * generic, content-sized button does not change width or shift layout while
   * its label counts up.  Buttons whose author already sizes them (position
   * absolute/fixed) are left alone.
   */
  _reserveButtonWidth(control) {
    try {
      const el = control.el;
      const computed = window.getComputedStyle(el);
      if (computed.position === 'absolute' || computed.position === 'fixed') return;
      const probe = document.createElement('div');
      probe.className = 'wf-pool wf-pool--button';
      probe.setAttribute('data-water-ui', '');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText =
        'position:absolute;left:-9999px;top:0;width:auto;visibility:hidden;pointer-events:none;';
      const clone = el.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.minWidth = '';
      const cloneLabel = clone.querySelector('[data-water-label]');
      if (!cloneLabel) return;
      probe.appendChild(clone);
      this.root.appendChild(probe);
      const texts = [
        control.originalLabelText,
        formatWaterLabel(this.options.labels.loading, 0),
        formatWaterLabel(this.options.labels.loading, 100),
        this.options.labels.success,
      ];
      let maxWidth = 0;
      for (const text of texts) {
        cloneLabel.textContent = text;
        const width = clone.getBoundingClientRect().width;
        if (width > maxWidth) maxWidth = width;
      }
      probe.remove();
      if (maxWidth >= 1) el.style.minWidth = `${Math.ceil(maxWidth)}px`;
    } catch {
      /* width reservation is a best-effort polish */
    }
  }

  _setupSlider(control) {
    const el = control.el;
    let min = parseFloat(el.min);
    if (!Number.isFinite(min)) min = 0;
    let max = parseFloat(el.max);
    if (!Number.isFinite(max)) max = 100;
    if (max <= min) max = min + 100;
    let value = parseFloat(el.value);
    if (!Number.isFinite(value)) value = min;
    const percent = wfClamp((value - min) / (max - min), 0, 1);
    control.slider = { min, max, value, percent, current: 0, dir: 1 };
    control.poolEl.style.setProperty('--p', percent.toFixed(4));
    this._on(el, 'input', () => this._onSliderInput(control));
  }

  /* ------------------------------------------------------------------------
     Switch — a real <input type="checkbox" role="switch"> in a water channel
     ------------------------------------------------------------------------ */

  _setupSwitch(control) {
    const el = control.el;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'switch');
    control.checked = !!el.checked;
    control.fillTarget = control.checked ? WF_SWITCH_FILL.on : WF_SWITCH_FILL.off;
    control.fillDisplay = control.fillTarget;
    control.pool.fill = control.fillTarget;
    this._applySwitchVisual(control);
    this._on(el, 'change', () => this._setSwitchChecked(control, !!el.checked, { source: 'native' }));
  }

  _applySwitchVisual(control) {
    const checked = !!control.checked;
    const state = checked ? 'on' : 'off';
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('data-water-state', state);
    control.poolEl.style.setProperty('--wf-on', checked ? '1' : '0');
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(3));
  }

  _setSwitchChecked(control, next, opts = {}) {
    const checked = !!next;
    const changed = checked !== !!control.checked;
    if (control.el.checked !== checked) control.el.checked = checked;
    control.checked = checked;
    control.fillTarget = checked ? WF_SWITCH_FILL.on : WF_SWITCH_FILL.off;
    this._applySwitchVisual(control);
    if (!changed) return;
    const pool = control.pool;
    control.surgeDir = checked ? 1 : -1;
    control.current = 1;
    pool.flowPhase += control.surgeDir * 1.4;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        const u = checked ? 0.7 : 0.3;
        pool.sim.stamp(u, 0.5, {
          amp: checked ? -0.85 : 0.7,
          sigmaPx: 8.5,
          ring: 0.36,
          ringRadiusPx: 14,
          prevFactor: 0.55,
          poolW: rect.width,
          poolH: rect.height,
        });
        pool.sim.wakeSegment(checked ? 0.3 : 0.7, 0.5, u, 0.5, {
          poolW: rect.width,
          poolH: rect.height,
          amp: checked ? -0.24 : 0.2,
          sigmaPx: 8,
          ring: 0.1,
          ringRadiusPx: 12,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.fillDisplay = control.fillTarget;
      pool.fill = control.fillTarget;
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: checked ? 'on' : 'off', checked });
    void opts;
  }

  /* ------------------------------------------------------------------------
     Tabs — a real role="tablist" of <button role="tab"> elements
     ------------------------------------------------------------------------ */

  _setupTabs(control) {
    const list = control.el;
    const tabs = Array.from(list.querySelectorAll('[role="tab"]')).filter(
      (tab) => tab.closest('[role="tablist"]') === list
    );
    control.tabs = tabs.map((tabEl) => ({
      el: tabEl,
      originalAttrs: captureAttrs(tabEl, ['aria-selected', 'tabindex']),
      panel: null,
    }));
    const seenPanels = new Set();
    for (const item of control.tabs) {
      const panelId = item.el.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      item.panel = panel;
      if (panel && !seenPanels.has(panel)) {
        seenPanels.add(panel);
        control.panelRestore.push({
          el: panel,
          hidden: panel.hasAttribute('hidden') ? panel.getAttribute('hidden') : null,
        });
      }
    }
    if (control.tabs.length === 0) {
      control.activeIndex = -1;
      return;
    }
    let initial = control.tabs.findIndex((item) => item.el.getAttribute('aria-selected') === 'true');
    if (initial < 0) initial = 0;
    this._applyTabsSelection(control, initial);
    control.activeIndex = initial;
    if (control.indicatorEl) control.indicatorEl.style.transition = 'none';
    this._syncTabsGeometry(control);
    if (control.indicatorEl) {
      void control.indicatorEl.offsetWidth;
      control.indicatorEl.style.transition = '';
    }
    this._on(list, 'click', (event) => this._onTabsClick(control, event));
    this._on(list, 'keydown', (event) => this._onTabsKeyDown(control, event));
  }

  _applyTabsSelection(control, index) {
    for (let i = 0; i < control.tabs.length; i += 1) {
      const item = control.tabs[i];
      const active = i === index;
      item.el.setAttribute('aria-selected', active ? 'true' : 'false');
      item.el.setAttribute('tabindex', active ? '0' : '-1');
      if (item.panel) {
        if (active) item.panel.removeAttribute('hidden');
        else item.panel.setAttribute('hidden', '');
      }
    }
  }

  _syncTabsGeometry(control) {
    if (!control.indicatorEl || control.activeIndex < 0) return;
    const active = control.tabs[control.activeIndex];
    if (!active) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const tabRect = active.el.getBoundingClientRect();
    if (poolRect.width < 2 || tabRect.width < 1) return;
    const x = tabRect.left - poolRect.left;
    const w = tabRect.width;
    control.tabX = x;
    control.tabW = w;
    control.poolEl.style.setProperty('--wf-tab-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-tab-w', `${wfRound(w, 1)}px`);
    control.focus = wfClamp((x + w / 2) / poolRect.width, 0, 1);
    control.pool.focus = control.focus;
  }

  _syncTabGeometryAll() {
    for (const control of this.controls) {
      if (control.kind === 'tabs') this._syncTabsGeometry(control);
      else if (control.kind === 'radios') this._syncRadiosGeometry(control);
      else if (control.kind === 'toggle') this._syncToggleGeometry(control, control.toggleIndex);
    }
  }

  _selectTab(control, index, opts = {}) {
    if (index < 0 || index >= control.tabs.length) return false;
    if (index === control.activeIndex) return false;
    const prev = control.activeIndex;
    const prevRect = prev >= 0 && control.tabs[prev] ? control.tabs[prev].el.getBoundingClientRect() : null;
    const poolRect = control.poolEl.getBoundingClientRect();
    this._applyTabsSelection(control, index);
    control.activeIndex = index;
    this._syncTabsGeometry(control);
    const pool = control.pool;
    control.surgeDir = index > prev ? 1 : -1;
    pool.flowPhase += control.surgeDir * 1.8;
    if (this.state.mode === 'webgl') {
      control.current = 1;
      if (poolRect.width > 10) {
        const u = control.focus;
        pool.sim.splash(u, 0.5, {
          amp: -0.9,
          sigmaPx: 9.5,
          ring: 0.32,
          ringRadiusPx: 16,
          poolW: poolRect.width,
          poolH: poolRect.height,
        });
        if (prevRect && prevRect.width > 1) {
          const u0 = wfClamp((prevRect.left + prevRect.width / 2 - poolRect.left) / poolRect.width, 0.03, 0.97);
          pool.sim.wakeSegment(u0, 0.5, u, 0.5, {
            poolW: poolRect.width,
            poolH: poolRect.height,
            amp: -0.2,
            sigmaPx: 8.5,
            ring: 0.08,
            ringRadiusPx: 13,
          });
        }
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.current = 0;
    }
    const item = control.tabs[index];
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'selected',
      index,
      tabId: item.el.id || null,
      panelId: item.panel && item.panel.id ? item.panel.id : null,
    });
    void opts;
    return true;
  }

  _selectTabByApi(control, state) {
    if (!control.tabs.length) throw new Error('Waterflow.setState: tablist has no role="tab" buttons');
    let index = -1;
    if (typeof state === 'number' && Number.isInteger(state)) {
      index = state;
    } else if (typeof state === 'string') {
      const wanted = state.charAt(0) === '#' ? state.slice(1) : state;
      index = control.tabs.findIndex((item) => item.el.id === wanted);
      if (index < 0 && /^\d+$/.test(wanted)) index = Number(wanted);
    } else if (state && state.nodeType === 1) {
      index = control.tabs.findIndex((item) => item.el === state);
    }
    if (!(index >= 0 && index < control.tabs.length)) {
      throw new Error(`Waterflow.setState: unknown tab "${String(state)}"`);
    }
    this._selectTab(control, index, { source: 'api' });
  }

  _onTabsClick(control, event) {
    const target = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
    if (!target) return;
    const index = control.tabs.findIndex((item) => item.el === target);
    if (index >= 0) this._selectTab(control, index, { source: 'click' });
  }

  _onTabsKeyDown(control, event) {
    const target = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
    if (!target) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const count = control.tabs.length;
    if (!count) return;
    const index = control.tabs.findIndex((item) => item.el === target);
    if (index < 0) return;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % count;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next < 0) return;
    event.preventDefault();
    control.tabs[next].el.focus();
    this._selectTab(control, next, { source: 'keyboard' });
  }

  /* ------------------------------------------------------------------------
     Progress — a real <progress> or role="progressbar" vessel
     ------------------------------------------------------------------------ */

  _setupProgress(control) {
    this._syncProgressFromElement(control, { initial: true });
    const observer = new MutationObserver(() => {
      if (!this.state.destroyed) this._syncProgressFromElement(control, { external: true });
    });
    observer.observe(control.el, {
      attributes: true,
      attributeFilter: ['value', 'max', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax'],
    });
    this._extraObservers.push(observer);
    this.state.observers += 1;
  }

  _readProgress(el) {
    if (el.tagName === 'PROGRESS') {
      let max = parseFloat(el.getAttribute('max'));
      if (!Number.isFinite(max) || max <= 0) max = 1;
      const rawValue = el.getAttribute('value');
      const hasValue = rawValue !== null && Number.isFinite(parseFloat(rawValue));
      const value = hasValue ? wfClamp(parseFloat(rawValue), 0, max) : 0;
      return {
        indeterminate: !hasValue,
        value,
        min: 0,
        max,
        percent: hasValue ? wfClamp(value / max, 0, 1) : 0,
      };
    }
    let min = parseFloat(el.getAttribute('aria-valuemin'));
    if (!Number.isFinite(min)) min = 0;
    let max = parseFloat(el.getAttribute('aria-valuemax'));
    if (!Number.isFinite(max)) max = 100;
    if (max <= min) max = min + 100;
    const raw = el.getAttribute('aria-valuenow');
    const now = raw === null ? NaN : parseFloat(raw);
    const indeterminate = !Number.isFinite(now);
    const value = indeterminate ? min : wfClamp(now, min, max);
    return {
      indeterminate,
      value,
      min,
      max,
      percent: indeterminate ? 0 : wfClamp((value - min) / (max - min), 0, 1),
    };
  }

  _syncProgressFromElement(control, opts = {}) {
    const next = this._readProgress(control.el);
    const prev = control.progressState;
    const changed =
      !!opts.initial ||
      next.indeterminate !== prev.indeterminate ||
      Math.abs(next.value - prev.value) > 1e-6 ||
      Math.abs(next.max - prev.max) > 1e-6 ||
      Math.abs(next.percent - prev.percent) > 1e-6;
    control.progressState = next;
    const stateName = next.indeterminate ? 'indeterminate' : next.percent >= 1 ? 'full' : 'filling';
    control.poolEl.setAttribute('data-water-state', stateName);
    control.el.setAttribute('data-water-state', stateName);
    const pool = control.pool;
    pool.indeterminate = next.indeterminate;
    if (next.indeterminate) {
      control.fillTarget = 1;
      if (opts.initial || this.state.mode !== 'webgl') {
        control.fillDisplay = 1;
        pool.fill = 1;
      }
      control.poolEl.style.setProperty('--wf-fill', '1');
    } else {
      control.fillTarget = next.percent;
      control.poolEl.style.setProperty('--wf-fill', next.percent.toFixed(4));
      if (opts.initial || this.state.mode !== 'webgl') {
        control.fillDisplay = next.percent;
        pool.fill = next.percent;
      }
    }
    if (opts.initial) return;
    if (!changed) return;
    if (this.state.mode === 'webgl') {
      if (!next.indeterminate) {
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width > 10) {
          // The progress bar fills left -> right, so the slosh is stamped at the
          // leading front (x = percent) on the bar's centreline.
          const u = wfClamp(next.percent, 0.04, 0.96);
          const v = 0.5;
          const growing = !prev || next.percent >= prev.percent;
          pool.sim.stamp(u, v, {
            amp: growing ? -0.62 : 0.55,
            sigmaPx: 9,
            ring: 0.2,
            ringRadiusPx: 13,
            prevFactor: 0.7,
            poolW: rect.width,
            poolH: rect.height,
          });
          this.state.needsRender = true;
        }
        control.nextSlosh = performance.now() + 120;
      }
      this._ensureLoop();
    }
    dispatchWaterEvent(control.el, 'waterflow:progress', {
      value: next.value,
      min: next.min,
      max: next.max,
      percent: next.percent,
      indeterminate: next.indeterminate,
    });
  }

  _setProgressValue(control, value) {
    const el = control.el;
    if (el.tagName === 'PROGRESS') {
      if (value === null) el.removeAttribute('value');
      else el.value = String(value);
    } else if (value === null) {
      el.removeAttribute('aria-valuenow');
    } else {
      el.setAttribute('aria-valuenow', String(value));
    }
    this._syncProgressFromElement(control, { external: true });
  }

  /* ------------------------------------------------------------------------
     Toast — a real polite live region (role="status" / output) as a water drop
     ------------------------------------------------------------------------ */

  _setupToast(control) {
    const el = control.el;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'status');
    if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
    if (!el.hasAttribute('aria-atomic')) el.setAttribute('aria-atomic', 'true');
    control.toastState = 'hidden';
    control.toastArriveTimer = 0;
    this._removeToastDrops(control);
    control.message = '';
    control.presenceDisplay = 0;
    control.presenceTarget = 0;
    control.fillDisplay = 0;
    control.fillTarget = 0;
    control.pool.alpha = 0;
    control.pool.fill = 0;
    control.poolEl.setAttribute('data-water-state', 'hidden');
    el.setAttribute('data-water-state', 'hidden');
    control.poolEl.style.setProperty('--wf-fill', '0');
    const observer = new MutationObserver(() => {
      if (!this.state.destroyed) this._onToastTextMutation(control);
    });
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    this._extraObservers.push(observer);
    this.state.observers += 1;
    this._on(el, 'click', () => {
      if (control.toastState === 'shown') this._hideToast(control);
    });
    const initialText = el.textContent.trim();
    if (initialText) this._showToast(control, initialText, { initial: true });
  }

  /** Effective auto-hide for this show: per-call override > element
   *  data-water-duration > instance toastMs.  Anything non-numeric or negative
   *  falls through to the next level; 0 keeps the toast open. */
  _toastDurationMs(control, override) {
    let raw = override;
    if (raw === undefined || raw === null || raw === '') raw = control.el.getAttribute('data-water-duration');
    if (raw !== undefined && raw !== null && raw !== '') {
      const parsed = typeof raw === 'number' ? raw : parseFloat(raw);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
    return this.options.toastMs;
  }

  /** Effective drop count: per-call drops > element data-water-drops >
   *  instance toastDrops.  Non-numeric falls through, out of range clamps. */
  _toastDropsFor(control, override) {
    let value = this.options.toastDrops;
    const attr = control.el.getAttribute('data-water-drops');
    if (attr !== null && attr.trim() !== '') value = wfToastDropCount(attr, value);
    if (override !== undefined && override !== null) value = wfToastDropCount(override, value);
    return value;
  }

  /** Effective speed multiplier: per-call speed > element data-water-speed >
   *  instance toastSpeed.  Non-numeric falls through, out of range clamps. */
  _toastSpeedFor(control, override) {
    let value = this.options.toastSpeed;
    const attr = control.el.getAttribute('data-water-speed');
    if (attr !== null && attr.trim() !== '') value = wfNumberInRange(attr, value, WF_TOAST_SPEED_MIN, WF_TOAST_SPEED_MAX);
    if (override !== undefined && override !== null) value = wfNumberInRange(override, value, WF_TOAST_SPEED_MIN, WF_TOAST_SPEED_MAX);
    return value;
  }

  _showToast(control, message, opts = {}) {
    if (this.state.destroyed) return;
    const text = String(message === undefined || message === null ? '' : message).trim();
    if (!text) return;
    const el = control.el;
    const wasShown = control.toastState === 'shown';
    this._clearToastArrival(control);
    control.message = text;
    if (el.textContent !== text) el.textContent = text;
    control.toastState = 'shown';
    control.poolEl.setAttribute('data-water-state', 'shown');
    el.setAttribute('data-water-state', 'shown');
    control.poolEl.style.setProperty('--wf-fill', '1');
    // Arrival: water drops fall from the top of the viewport, run together and
    // merge into one pool, and that pool opens into the message (CSS keyframes
    // over a timeline of 500 ms ÷ speed; skipped for reduced motion, where the
    // message appears in place straight away).
    const reduceMotion = !!this.state.reducedMotion || !!(this.mq && this.mq.matches);
    const dropsCount = this._toastDropsFor(control, opts.drops);
    const speed = this._toastSpeedFor(control, opts.speed);
    const arriveMs = Math.max(60, Math.round(WF_TOAST_ARRIVE_MS / speed));
    // Measure the settled slot before the opening animation starts scaling
    // the pool: state "shown" has no transform and the text is already set.
    const slotRect = control.poolEl.getBoundingClientRect();
    if (!reduceMotion) {
      control.poolEl.style.setProperty('--wf-toast-arrive-ms', `${arriveMs}ms`);
      control.poolEl.setAttribute('data-water-arrive', '');
      if (slotRect.width > 10) this._spawnToastDrops(control, slotRect, dropsCount, speed);
      control.toastArriveTimer = window.setTimeout(() => {
        control.toastArriveTimer = 0;
        if (this.state.destroyed) return;
        control.poolEl.removeAttribute('data-water-arrive');
        control.poolEl.style.removeProperty('--wf-toast-arrive-ms');
        this._removeToastDrops(control);
      }, arriveMs + 20);
    }
    if (control.toastTimer) {
      window.clearTimeout(control.toastTimer);
      control.toastTimer = 0;
    }
    const duration = this._toastDurationMs(control, opts.duration);
    if (duration > 0) {
      control.toastTimer = window.setTimeout(() => {
        control.toastTimer = 0;
        if (!this.state.destroyed) this._hideToast(control);
      }, duration);
    }
    const pool = control.pool;
    control.presenceTarget = 1;
    control.fillTarget = 1;
    control.current = 1;
    control.nextSlosh = performance.now() + 170;
    if (this.state.mode === 'webgl') {
      if (!wasShown || opts.initial) {
        pool.flowPhase = 0;
        pool.time = 0;
        if (slotRect.width > 10) {
          pool.sim.stamp(0.5, 0.3, {
            amp: -1.15,
            sigmaPx: 10,
            ring: 0.42,
            ringRadiusPx: 18,
            prevFactor: 0.5,
            poolW: slotRect.width,
            poolH: slotRect.height,
          });
          pool.sim.stamp(0.32, 0.4, {
            amp: 0.36,
            sigmaPx: 7,
            ring: 0.1,
            ringRadiusPx: 12,
            prevFactor: 0.8,
            poolW: slotRect.width,
            poolH: slotRect.height,
          });
        }
      }
      this.state.needsRender = true;
      this._ensureLoop();
    } else {
      control.presenceDisplay = 1;
      control.fillDisplay = 1;
      pool.alpha = 1;
      pool.fill = 1;
    }
    dispatchWaterEvent(el, 'waterflow:state', { state: 'shown', message: text });
  }

  /** Build the falling-drops overlay for one toast show.  The layer lives on
   *  <body> (outside the capture root), is aria-hidden and pointer-transparent,
   *  and carries the active theme tokens; each drop gets its lane, merge point,
   *  size and timing as CSS custom properties.  `count` drops are spawned and
   *  their delays/durations are divided by `speed` so the whole arrival scales. */
  _spawnToastDrops(control, rect, count, speed) {
    this._removeToastDrops(control);
    if (!document.body || !rect) return;
    const n = wfToastDropCount(count, WF_TOAST_DROP_COUNT);
    const divisor = speed > 0 ? speed : WF_TOAST_SPEED_DEFAULT;
    const table = wfToastDropTable(n);
    const vw = window.innerWidth || document.documentElement.clientWidth || rect.width;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.5;
    // The lane is centred on the toast slot, no wider than the toast itself.
    const spread = Math.max(36, Math.min(rect.width * 0.4, 150));
    const layer = document.createElement('div');
    layer.className = 'wf-toast-drops';
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('data-water-ui', '');
    const activeTheme = control.pool.theme || this.state.theme || wfResolveTheme('water');
    const vars = wfThemeCssVars(activeTheme);
    for (const prop of WF_THEME_CSS_VARS) layer.style.setProperty(prop, vars[prop]);
    // The layer lives on <body>, which may sit outside the scope where
    // --wf-z-pool is defined, so copy the pool's resolved z-index onto it and
    // keep the drops at calc(--wf-z-pool - 1): above the canvas, under pools.
    const poolZ = parseFloat(window.getComputedStyle(control.poolEl).zIndex);
    if (Number.isFinite(poolZ)) layer.style.setProperty('--wf-z-pool', String(poolZ));
    for (let i = 0; i < n; i++) {
      const drop = document.createElement('span');
      drop.className = 'wf-toast-drop';
      const w = table.widths[i];
      const h = Math.round(w * 1.45);
      const x0 = wfClamp(cx + table.lanes[i] * spread, 10, Math.max(10, vw - 10));
      const x1 = cx + table.merge[i];
      const y0 = WF_TOAST_DROP_START_Y - (i % 3) * 8;
      const y1 = cy + (i % 2 ? 2 : 0);
      drop.style.setProperty('--wf-drop-w', `${w}px`);
      drop.style.setProperty('--wf-drop-h', `${h}px`);
      drop.style.setProperty('--wf-drop-x0', `${wfRound(x0, 1)}px`);
      drop.style.setProperty('--wf-drop-x1', `${wfRound(x1, 1)}px`);
      drop.style.setProperty('--wf-drop-y0', `${wfRound(y0, 1)}px`);
      drop.style.setProperty('--wf-drop-y1', `${wfRound(y1, 1)}px`);
      drop.style.setProperty('--wf-drop-delay', `${Math.max(0, Math.round(table.delays[i] / divisor))}ms`);
      drop.style.setProperty('--wf-drop-dur', `${Math.max(24, Math.round(table.durs[i] / divisor))}ms`);
      layer.appendChild(drop);
    }
    document.body.appendChild(layer);
    control.toastDropsEl = layer;
  }

  _removeToastDrops(control) {
    const layer = control.toastDropsEl;
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    control.toastDropsEl = null;
  }

  _clearToastArrival(control) {
    if (control.toastArriveTimer) {
      window.clearTimeout(control.toastArriveTimer);
      control.toastArriveTimer = 0;
    }
    control.poolEl.removeAttribute('data-water-arrive');
    control.poolEl.style.removeProperty('--wf-toast-arrive-ms');
    this._removeToastDrops(control);
  }

  _hideToast(control) {
    if (control.toastTimer) {
      window.clearTimeout(control.toastTimer);
      control.toastTimer = 0;
    }
    this._clearToastArrival(control);
    if (control.toastState === 'hidden') return;
    control.toastState = 'hidden';
    control.message = '';
    control.poolEl.setAttribute('data-water-state', 'hidden');
    control.el.setAttribute('data-water-state', 'hidden');
    control.poolEl.style.setProperty('--wf-fill', '0');
    control.presenceTarget = 0;
    control.fillTarget = 0;
    control.current = 0.6;
    const pool = control.pool;
    pool.sim.clear();
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    } else {
      control.presenceDisplay = 0;
      control.fillDisplay = 0;
      pool.alpha = 0;
      pool.fill = 0;
    }
    if (control.el.textContent !== '') control.el.textContent = '';
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'hidden', message: '' });
  }

  _onToastTextMutation(control) {
    const text = control.el.textContent.trim();
    if (control.toastState === 'hidden') {
      if (text) this._showToast(control, text);
      return;
    }
    if (!text) {
      this._hideToast(control);
      return;
    }
    if (control.message && text !== control.message) this._showToast(control, text);
  }

  /* ------------------------------------------------------------------------
     Field — a real text input / textarea whose water rises with its content
     ------------------------------------------------------------------------ */

  _fieldFillForLength(length) {
    const span = wfClamp(length / WF_FIELD_FILL.fullLen, 0, 1);
    return WF_FIELD_FILL.empty + WF_FIELD_FILL.span * span;
  }

  /** Canvas 2D context with the field's font applied, or null when unavailable. */
  _fieldMeasureContext(el) {
    let ctx = this._measureCtx;
    if (!ctx) {
      try {
        ctx = document.createElement('canvas').getContext('2d');
        this._measureCtx = ctx;
      } catch {
        ctx = null;
      }
    }
    if (!ctx) return null;
    let cs;
    try {
      cs = window.getComputedStyle(el);
    } catch {
      cs = null;
    }
    if (!cs) return null;
    ctx.font = `${cs.fontStyle || 'normal'} ${cs.fontWeight || '400'} ${cs.fontSize || '16px'} ${cs.fontFamily || 'sans-serif'}`;
    return { ctx, cs };
  }

  /**
   * Field fill follows how much of the text area the content occupies: the
   * widest line (textarea: every line) measured with canvas measureText
   * against the content box width. Falls back to the length heuristic when
   * the engine has no canvas 2D or the field has no measurable width.
   */
  _fieldFillForValue(el, value) {
    if (!value) return WF_FIELD_FILL.empty;
    const measured = this._fieldMeasureContext(el);
    if (measured) {
      const { ctx, cs } = measured;
      const contentWidth = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (contentWidth > 1) {
        let widest = 0;
        const lines = el.tagName === 'TEXTAREA' ? String(value).split(/\r?\n|\r/) : [String(value)];
        try {
          for (const line of lines) {
            const w = ctx.measureText(line).width;
            if (w > widest) widest = w;
          }
        } catch {
          widest = 0;
        }
        if (widest > 0) {
          const ratio = wfClamp(widest / contentWidth, 0, 1);
          return WF_FIELD_FILL.empty + WF_FIELD_FILL.span * ratio;
        }
      }
    }
    return this._fieldFillForLength(value.length);
  }

  _fieldInvalid(el) {
    return el.getAttribute('aria-invalid') === 'true' || el.getAttribute('data-water-invalid') === 'true';
  }

  _setupField(control) {
    const el = control.el;
    control.fieldState = { value: '', length: 0, focused: false, caret: 0.5, invalid: false, percent: 0 };
    this._syncFieldFromValue(control, { initial: true });
    control.fieldState.caret = this._fieldCaretFraction(control);
    control.pool.focus = control.fieldState.caret;
    this._on(el, 'input', () => this._onFieldInput(control));
    this._on(el, 'focus', () => this._onFieldFocus(control));
    this._on(el, 'blur', () => {
      control.fieldState.focused = false;
    });
    const observer = new MutationObserver(() => {
      if (!this.state.destroyed) this._syncFieldFromValue(control, { external: true });
    });
    observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
    this._extraObservers.push(observer);
    this.state.observers += 1;
  }

  _syncFieldFromValue(control, opts = {}) {
    const el = control.el;
    const value = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const invalid = this._fieldInvalid(el);
    const percent = this._fieldFillForValue(el, value);
    const prev = control.fieldState || { value: '', length: 0, focused: false, caret: 0.5, invalid: false, percent: 0 };
    control.fieldState = {
      value,
      length: value.length,
      focused: opts.focused !== undefined ? opts.focused : prev.focused,
      caret: opts.caret !== undefined ? opts.caret : prev.caret,
      invalid,
      percent,
    };
    const state = invalid ? 'invalid' : value.length > 0 ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    return state;
  }

  _fieldCaretFraction(control) {
    const el = control.el;
    const rect = control.poolEl.getBoundingClientRect();
    if (rect.width < 2) return 0.5;
    const elRect = el.getBoundingClientRect();
    const offsetLeft = elRect.width >= 2 ? elRect.left - rect.left : 0;
    const value = String(el.value == null ? '' : el.value);
    let pos = value.length;
    try {
      if (typeof el.selectionStart === 'number') pos = el.selectionStart;
    } catch {
      /* number inputs do not expose selectionStart */
    }
    const cs = window.getComputedStyle(el);
    const padL = parseFloat(cs.paddingLeft) || 0;
    if (!value.length) return wfClamp((offsetLeft + padL) / rect.width, 0.03, 0.12);
    const before = value.slice(0, wfClamp(pos, 0, value.length));
    /* A textarea caret lives on its current line; measuring earlier lines
       would push the lens to the right edge. Single-line inputs measure the
       whole prefix (and clamp at the right edge when it overflows). */
    const text = el.tagName === 'TEXTAREA' ? before.slice(before.lastIndexOf('\n') + 1) : before;
    const measured = this._fieldMeasureContext(el);
    if (!measured) return 0.5;
    let width = 0;
    try {
      width = measured.ctx.measureText(text).width;
    } catch {
      width = 0;
    }
    return wfClamp((offsetLeft + padL + width) / rect.width, 0.04, 0.96);
  }

  _onFieldInput(control, opts = {}) {
    const el = control.el;
    const value = String(el.value == null ? '' : el.value);
    const prev = control.fieldState || { value: '', length: 0 };
    const prevLength = prev.length;
    const prevValue = prev.value;
    const prevInvalid = !!prev.invalid;
    this._syncFieldFromValue(control, { value, external: !!opts.external });
    const changed = value !== prevValue || prevInvalid !== control.fieldState.invalid;
    if (!changed && !opts.force) return;
    const caret = this._fieldCaretFraction(control);
    control.fieldState.caret = caret;
    control.pool.focus = caret;
    const growing = value.length >= prevLength;
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    const pool = control.pool;
    pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.stamp(caret, 0.54, {
          amp: growing ? -0.58 : 0.46,
          sigmaPx: 9,
          ring: 0.24,
          ringRadiusPx: 14,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.fillDisplay = control.fillTarget;
      pool.fill = control.fillTarget;
      control.current = 0;
    }
    dispatchWaterEvent(el, 'waterflow:input', {
      value,
      length: value.length,
      percent: control.fieldState.percent,
    });
  }

  _onFieldFocus(control) {
    control.fieldState.focused = true;
    const caret = this._fieldCaretFraction(control);
    control.fieldState.caret = caret;
    control.pool.focus = caret;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      const pool = control.pool;
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.splash(caret, 0.52, {
          amp: -0.72,
          sigmaPx: 9.5,
          ring: 0.28,
          ringRadiusPx: 15,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    }
  }

  _setFieldValue(control, value) {
    control.el.value = value;
    this._onFieldInput(control, { force: true, external: true });
  }

  /* ------------------------------------------------------------------------
     Radios — a real role="radiogroup" of native radio inputs
     ------------------------------------------------------------------------ */

  _setupRadios(control) {
    const group = control.el;
    const inputs = Array.from(group.querySelectorAll('input[type="radio"]')).filter(
      (radio) => radio.closest('[role="radiogroup"]') === group
    );
    control.radioList = inputs.map((radio) => ({
      el: radio,
      optionEl: radio.closest('label') || radio.parentElement || radio,
      originalAttrs: captureAttrs(radio, ['tabindex']),
    }));
    control.fillTarget = WF_RADIOS_FILL;
    control.fillDisplay = WF_RADIOS_FILL;
    control.pool.fill = WF_RADIOS_FILL;
    control.poolEl.style.setProperty('--wf-fill', WF_RADIOS_FILL.toFixed(3));
    control.activeRadio = control.radioList.findIndex((item) => item.el.checked);
    if (control.indicatorEl) control.indicatorEl.style.transition = 'none';
    this._syncRadiosGeometry(control);
    if (control.indicatorEl) {
      void control.indicatorEl.offsetWidth;
      control.indicatorEl.style.transition = '';
    }
    this._on(group, 'change', (event) => this._onRadiosChange(control, event));
  }

  _syncRadiosGeometry(control) {
    if (!control.indicatorEl) return;
    if (control.activeRadio < 0) {
      control.poolEl.style.setProperty('--wf-radio-x', '0px');
      control.poolEl.style.setProperty('--wf-radio-w', '0px');
      control.poolEl.style.setProperty('--wf-radio-o', '0');
      return;
    }
    const active = control.radioList[control.activeRadio];
    if (!active) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const optionRect = active.optionEl.getBoundingClientRect();
    if (poolRect.width < 2 || optionRect.width < 1) return;
    const x = optionRect.left - poolRect.left;
    const w = optionRect.width;
    control.radioX = x;
    control.radioW = w;
    control.poolEl.style.setProperty('--wf-radio-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-radio-w', `${wfRound(w, 1)}px`);
    control.poolEl.style.setProperty('--wf-radio-o', '1');
    control.focus = wfClamp((x + w / 2) / poolRect.width, 0, 1);
    control.pool.focus = control.focus;
  }

  _onRadiosChange(control, event) {
    const raw = event.target;
    const target = raw && raw.closest ? raw.closest('input[type="radio"]') : raw;
    if (!target || !target.checked) return;
    const index = control.radioList.findIndex((item) => item.el === target);
    if (index < 0) return;
    this._selectRadio(control, index, { source: 'native' });
  }

  _selectRadio(control, index, opts = {}) {
    if (!(index >= 0 && index < control.radioList.length)) return false;
    const item = control.radioList[index];
    const already = control.activeRadio === index && item.el.checked;
    if (already) return false;
    const prev = control.activeRadio;
    const prevRect =
      prev >= 0 && control.radioList[prev] ? control.radioList[prev].optionEl.getBoundingClientRect() : null;
    const poolRect = control.poolEl.getBoundingClientRect();
    for (let i = 0; i < control.radioList.length; i += 1) {
      const entry = control.radioList[i];
      if (i === index) {
        if (!entry.el.checked) entry.el.checked = true;
      } else if (entry.el.checked) {
        entry.el.checked = false;
      }
    }
    control.activeRadio = index;
    this._syncRadiosGeometry(control);
    const pool = control.pool;
    control.surgeDir = prev < 0 || index > prev ? 1 : -1;
    pool.flowPhase += control.surgeDir * 1.7;
    if (this.state.mode === 'webgl') {
      control.current = 1;
      if (poolRect.width > 10) {
        const u = control.focus;
        pool.sim.splash(u, 0.5, {
          amp: -0.88,
          sigmaPx: 9.5,
          ring: 0.32,
          ringRadiusPx: 16,
          poolW: poolRect.width,
          poolH: poolRect.height,
        });
        if (prevRect && prevRect.width > 1) {
          const u0 = wfClamp((prevRect.left + prevRect.width / 2 - poolRect.left) / poolRect.width, 0.03, 0.97);
          pool.sim.wakeSegment(u0, 0.5, u, 0.5, {
            amp: -0.2,
            sigmaPx: 8.5,
            ring: 0.08,
            ringRadiusPx: 13,
            poolW: poolRect.width,
            poolH: poolRect.height,
          });
        }
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.current = 0;
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'selected',
      index,
      value: item.el.value,
      optionId: item.el.id || null,
      name: item.el.name || null,
    });
    void opts;
    return true;
  }

  _selectRadioByApi(control, state) {
    if (!control.radioList.length) throw new Error('Waterflow.setState: radiogroup has no radio inputs');
    let index = -1;
    if (typeof state === 'number' && Number.isInteger(state)) {
      index = state;
    } else if (typeof state === 'string') {
      index = control.radioList.findIndex((item) => item.el.value === state);
      if (index < 0) {
        const wanted = state.charAt(0) === '#' ? state.slice(1) : state;
        index = control.radioList.findIndex((item) => item.el.id === wanted);
        if (index < 0 && /^\d+$/.test(wanted)) index = Number(wanted);
      }
    } else if (state && state.nodeType === 1) {
      index = control.radioList.findIndex((item) => item.el === state);
    }
    if (!(index >= 0 && index < control.radioList.length)) {
      throw new Error(`Waterflow.setState: unknown radio "${String(state)}"`);
    }
    this._selectRadio(control, index, { source: 'api' });
  }

  /* ------------------------------------------------------------------------
     Disclosure — a real <button aria-expanded aria-controls="…"> and panel
     ------------------------------------------------------------------------ */

  _setupDisclosure(control) {
    const el = control.el;
    const expanded = el.getAttribute('aria-expanded') === 'true';
    control.disclosurePanels = [];
    this._syncDisclosurePanels(control);
    this._applyDisclosureState(control, expanded, { initial: true });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      this._setDisclosureExpanded(control, !control.expanded, { source: 'click' });
    });
    const observer = new MutationObserver(() => {
      if (this.state.destroyed) return;
      const added = this._syncDisclosurePanels(control);
      const next = el.getAttribute('aria-expanded') === 'true';
      if (next !== control.expanded) {
        this._setDisclosureExpanded(control, next, { source: 'attribute' });
        return;
      }
      // aria-controls may have been re-pointed without changing the state:
      // bring only the newly resolved panels in line with the current state.
      for (const entry of added) {
        if (!entry.el) continue;
        if (control.expanded) entry.el.removeAttribute('hidden');
        else entry.el.setAttribute('hidden', '');
      }
    });
    observer.observe(el, { attributes: true, attributeFilter: ['aria-expanded', 'aria-controls'] });
    this._extraObservers.push(observer);
    this.state.observers += 1;
  }

  /**
   * Resolve aria-controls to panel elements, keeping the original hidden
   * attribute recorded the first time each panel is seen (for destroy()).
   * Returns the entries whose panel is newly referenced.
   */
  _syncDisclosurePanels(control) {
    const el = control.el;
    const ids = String(el.getAttribute('aria-controls') || '')
      .split(/\s+/)
      .filter(Boolean);
    const prev = control.disclosurePanels || [];
    const prevByEl = new Map(prev.map((entry) => [entry.el, entry]));
    const next = [];
    const added = [];
    const seen = new Set();
    for (const id of ids) {
      const panel = document.getElementById(id);
      if (!panel || seen.has(panel)) continue;
      seen.add(panel);
      const known = prevByEl.get(panel);
      if (known) {
        next.push(known);
      } else {
        const entry = { el: panel, hidden: panel.hasAttribute('hidden') ? panel.getAttribute('hidden') : null };
        next.push(entry);
        added.push(entry);
      }
    }
    control.disclosurePanels = next;
    return added;
  }

  _applyDisclosureState(control, expanded, opts = {}) {
    const el = control.el;
    control.expanded = !!expanded;
    const state = expanded ? 'open' : 'closed';
    el.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    for (const entry of control.disclosurePanels) {
      if (!entry.el) continue;
      if (expanded) entry.el.removeAttribute('hidden');
      else entry.el.setAttribute('hidden', '');
    }
    control.fillTarget = expanded ? WF_DISCLOSURE_FILL.open : WF_DISCLOSURE_FILL.closed;
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
  }

  _setDisclosureExpanded(control, next, opts = {}) {
    const expanded = !!next;
    if (expanded === control.expanded) return false;
    this._syncDisclosurePanels(control);
    this._applyDisclosureState(control, expanded, {});
    const pool = control.pool;
    control.surgeDir = expanded ? 1 : -1;
    control.current = 1;
    pool.flowPhase += control.surgeDir * 1.5;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.stamp(0.5, 0.46, {
          amp: expanded ? -0.98 : 0.78,
          sigmaPx: 10.5,
          ring: 0.36,
          ringRadiusPx: 18,
          prevFactor: 0.55,
          poolW: rect.width,
          poolH: rect.height,
        });
        pool.sim.wakeSegment(0.5, 0.26, 0.5, 0.74, {
          amp: expanded ? -0.22 : 0.16,
          sigmaPx: 9,
          ring: 0.1,
          ringRadiusPx: 13,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.fillDisplay = control.fillTarget;
      pool.fill = control.fillTarget;
      control.current = 0;
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: expanded ? 'open' : 'closed', expanded });
    void opts;
    return true;
  }

  /* ------------------------------------------------------------------------
     Meter — a real <meter> with optimum / suboptimum / poor gauge zones
     ------------------------------------------------------------------------ */

  _setupMeter(control) {
    this._syncMeterFromElement(control, { initial: true });
    const observer = new MutationObserver(() => {
      if (!this.state.destroyed) this._syncMeterFromElement(control, { external: true });
    });
    observer.observe(control.el, {
      attributes: true,
      attributeFilter: ['value', 'min', 'max', 'low', 'high', 'optimum'],
    });
    this._extraObservers.push(observer);
    this.state.observers += 1;
  }

  _readMeter(el) {
    const numAttr = (name, fallback) => {
      const raw = el.getAttribute(name);
      const n = raw === null || raw === '' ? NaN : parseFloat(raw);
      return Number.isFinite(n) ? n : fallback;
    };
    let min = numAttr('min', 0);
    let max = numAttr('max', 1);
    if (max <= min) max = min + 1;
    let low = wfClamp(numAttr('low', min), min, max);
    let high = wfClamp(numAttr('high', max), min, max);
    if (high < low) high = low;
    const optimum = wfClamp(numAttr('optimum', (min + max) / 2), min, max);
    let value = min;
    const rawValue = el.getAttribute('value');
    if (rawValue !== null && rawValue !== '' && Number.isFinite(parseFloat(rawValue))) {
      value = parseFloat(rawValue);
    } else if (Number.isFinite(el.value)) {
      value = el.value;
    }
    value = wfClamp(value, min, max);
    let zone = 'optimum';
    if (optimum < low) {
      if (value <= low) zone = 'optimum';
      else if (value <= high) zone = 'suboptimum';
      else zone = 'poor';
    } else if (optimum > high) {
      if (value >= high) zone = 'optimum';
      else if (value >= low) zone = 'suboptimum';
      else zone = 'poor';
    } else {
      zone = value >= low && value <= high ? 'optimum' : 'suboptimum';
    }
    return { value, min, max, low, high, optimum, zone, percent: wfClamp((value - min) / (max - min), 0, 1) };
  }

  _syncMeterFromElement(control, opts = {}) {
    const next = this._readMeter(control.el);
    const prev = control.meterState;
    const changed =
      !!opts.initial ||
      Math.abs(next.value - prev.value) > 1e-6 ||
      Math.abs(next.min - prev.min) > 1e-6 ||
      Math.abs(next.max - prev.max) > 1e-6 ||
      Math.abs(next.low - prev.low) > 1e-6 ||
      Math.abs(next.high - prev.high) > 1e-6 ||
      Math.abs(next.optimum - prev.optimum) > 1e-6 ||
      Math.abs(next.percent - prev.percent) > 1e-6 ||
      next.zone !== prev.zone;
    control.meterState = next;
    control.poolEl.setAttribute('data-water-state', next.zone);
    control.el.setAttribute('data-water-state', next.zone);
    control.fillTarget = next.percent;
    control.poolEl.style.setProperty('--wf-fill', next.percent.toFixed(4));
    const pool = control.pool;
    pool.indeterminate = false;
    pool.zone = WF_METER_ZONE_INDEX[next.zone] || 0;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = next.percent;
      pool.fill = next.percent;
    }
    if (opts.initial) return;
    if (!changed) return;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        const u = wfClamp(next.percent, 0.04, 0.96);
        const v = wfClamp(1 - 0.94 * next.percent, 0.14, 0.86);
        const growing = next.percent >= prev.percent;
        pool.sim.stamp(u, v, {
          amp: growing ? -0.6 : 0.54,
          sigmaPx: 9,
          ring: 0.2,
          ringRadiusPx: 13,
          prevFactor: 0.7,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      control.nextSlosh = performance.now() + 120;
      this._ensureLoop();
    }
    dispatchWaterEvent(control.el, 'waterflow:progress', {
      value: next.value,
      min: next.min,
      max: next.max,
      percent: next.percent,
      indeterminate: false,
      zone: next.zone,
      low: next.low,
      high: next.high,
      optimum: next.optimum,
    });
  }

  _setMeterValue(control, value) {
    control.el.value = String(value);
    this._syncMeterFromElement(control, { external: true });
  }

  /* ------------------------------------------------------------------------
     Checkbox — a real <input type="checkbox" data-water="checkbox"> with a tick
     ------------------------------------------------------------------------ */

  _setupCheckbox(control) {
    const el = control.el;
    control.checkboxOriginal = { checked: !!el.checked, indeterminate: !!el.indeterminate };
    if (String(el.getAttribute('data-water-indeterminate') || '').toLowerCase() === 'true') {
      el.indeterminate = true;
    }
    this._syncCheckboxState(control, { initial: true });
    this._on(el, 'change', () => {
      if (this.state.destroyed) return;
      this._setCheckboxState(control, el.indeterminate ? 'mixed' : !!el.checked, { source: 'native' });
    });
  }

  _syncCheckboxState(control, opts = {}) {
    const el = control.el;
    const mixed = !!el.indeterminate;
    const checked = !!el.checked;
    const state = mixed ? 'mixed' : checked ? 'on' : 'off';
    const prev = control.checkState;
    control.checkState = state;
    control.fillTarget = WF_CHECKBOX_FILL[state];
    control.poolEl.setAttribute('data-water-state', state);
    el.setAttribute('data-water-state', state);
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    control.poolEl.style.setProperty('--wf-check', checked && !mixed ? '1' : '0');
    control.poolEl.style.setProperty('--wf-mixed', mixed ? '1' : '0');
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
    if (opts.initial) return false;
    if (state === prev) return false;
    const pool = control.pool;
    control.current = 1;
    control.surgeDir = state === 'off' ? -1 : 1;
    pool.flowPhase += control.surgeDir * 1.4;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.splash(0.5, 0.5, {
          amp: state === 'on' ? -0.9 : state === 'mixed' ? -0.45 : 0.72,
          sigmaPx: 9.5,
          ring: 0.34,
          ringRadiusPx: 16,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.current = 0;
    }
    return true;
  }

  _setCheckboxState(control, next, opts = {}) {
    const el = control.el;
    let target;
    if (next === 'mixed' || next === 'indeterminate') target = 'mixed';
    else if (next === true || next === 'on' || next === 'checked') target = 'on';
    else if (next === false || next === 'off' || next === 'unchecked') target = 'off';
    else throw new Error('Waterflow.setState: checkbox state must be true, false or "mixed"');
    const nextMixed = target === 'mixed';
    const nextChecked = target === 'on';
    if (el.indeterminate !== nextMixed) el.indeterminate = nextMixed;
    if (el.checked !== nextChecked) el.checked = nextChecked;
    const changed = this._syncCheckboxState(control, {});
    if (!changed) return;
    dispatchWaterEvent(el, 'waterflow:state', {
      state: target,
      checked: nextChecked,
      indeterminate: nextMixed,
    });
    void opts;
  }

  /* ------------------------------------------------------------------------
     Select — a real single-select <select data-water>
     ------------------------------------------------------------------------ */

  _setupSelect(control) {
    const el = control.el;
    control.selectOptions = Array.from(el.options || []).map((opt) => ({
      el: opt,
      value: opt.value,
      label: String(opt.textContent || '').trim(),
      id: opt.id || null,
    }));
    control.selectOriginalIndex = el.selectedIndex;
    control.selectedIndex = el.selectedIndex;
    control.focus = 0.86;
    control.pool.focus = 0.86;
    this._syncSelectState(control, { initial: true });
    this._on(el, 'change', () => {
      if (this.state.destroyed) return;
      this._syncSelectState(control, { source: 'native' });
    });

    // The real <select> stays the focusable combobox, but its OS-drawn popup
    // is replaced by a library-owned water listbox (created lazily on first
    // open and portalled to <body> so overflow-hidden stages cannot clip it).
    el.setAttribute('aria-haspopup', 'listbox');
    el.setAttribute('aria-expanded', 'false');
    this._on(el, 'mousedown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      control.selectMenu.lastPointerAt = Date.now();
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
      if (control.selectMenu.open) this._closeSelectMenu(control);
      else this._openSelectMenu(control);
    });
    this._on(
      el,
      'touchstart',
      (event) => {
        if (event.touches && event.touches.length > 1) return;
        // Stop the platform picker/wheel and drive the water list instead.
        event.preventDefault();
        control.selectMenu.lastPointerAt = Date.now();
        try {
          el.focus({ preventScroll: true });
        } catch {
          el.focus();
        }
        if (control.selectMenu.open) this._closeSelectMenu(control);
        else this._openSelectMenu(control);
      },
      { passive: false }
    );
    this._on(el, 'click', (event) => {
      if (this.state.destroyed) return;
      const menu = control.selectMenu;
      // Pointer clicks were already handled on mousedown/touchstart; only
      // synthetic clicks (assistive tech, element.click()) reach here.
      if (Date.now() - menu.lastPointerAt < 700) return;
      event.preventDefault();
      if (menu.open) this._closeSelectMenu(control);
      else this._openSelectMenu(control);
    });
    this._on(el, 'keydown', (event) => this._onSelectKeyDown(control, event));
    this._on(el, 'blur', () => this._onSelectBlur(control));
  }

  _selectFillForIndex(control, index) {
    if (index < 0) return WF_SELECT_FILL.base;
    const count = control.selectOptions.length;
    if (count <= 1) return 0.55;
    return WF_SELECT_FILL.base + WF_SELECT_FILL.span * wfClamp(index / (count - 1), 0, 1);
  }

  _syncSelectState(control, opts = {}) {
    const el = control.el;
    const index = el.selectedIndex;
    const prev = control.selectedIndex;
    const changed = !opts.initial && index !== prev;
    if (changed && control.selectMenu && control.selectMenu.open) this._closeSelectMenu(control);
    control.selectedIndex = index;
    const opt = index >= 0 && el.options ? el.options[index] : null;
    control.poolEl.setAttribute('data-water-state', 'selected');
    el.setAttribute('data-water-state', 'selected');
    control.fillTarget = this._selectFillForIndex(control, index);
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    control.focus = 0.86;
    control.pool.focus = 0.86;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
    if (opts.initial) return false;
    if (!changed) return false;
    const pool = control.pool;
    control.surgeDir = prev < 0 || index > prev ? 1 : -1;
    control.current = 1;
    pool.flowPhase += control.surgeDir * 1.6;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.stamp(0.86, 0.5, {
          amp: -0.85,
          sigmaPx: 9.5,
          ring: 0.3,
          ringRadiusPx: 15,
          prevFactor: 0.6,
          poolW: rect.width,
          poolH: rect.height,
        });
        pool.sim.wakeSegment(0.2, 0.5, 0.86, 0.5, {
          amp: -0.18,
          sigmaPx: 8.5,
          ring: 0.08,
          ringRadiusPx: 13,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.current = 0;
    }
    dispatchWaterEvent(el, 'waterflow:state', {
      state: 'selected',
      index,
      value: opt ? opt.value : null,
      optionId: opt && opt.id ? opt.id : null,
      label: opt ? String(opt.textContent || '').trim() : null,
    });
    void opts;
    return true;
  }

  _selectOptionByApi(control, state) {
    const list = control.selectOptions;
    if (!list.length) throw new Error('Waterflow.setState: select has no options');
    let index = -1;
    if (typeof state === 'number' && Number.isInteger(state)) {
      index = state;
    } else if (typeof state === 'string') {
      index = list.findIndex((item) => item.value === state);
      if (index < 0) index = list.findIndex((item) => item.label.toLowerCase() === state.trim().toLowerCase());
      if (index < 0) {
        const wanted = state.charAt(0) === '#' ? state.slice(1) : state;
        index = list.findIndex((item) => item.el.id === wanted);
        if (index < 0 && /^\d+$/.test(wanted)) index = Number(wanted);
      }
    } else if (state && state.nodeType === 1) {
      index = list.findIndex((item) => item.el === state);
    }
    if (!(index >= 0 && index < list.length)) {
      throw new Error(`Waterflow.setState: unknown select option "${String(state)}"`);
    }
    if (control.el.selectedIndex !== index) control.el.selectedIndex = index;
    this._syncSelectState(control, { source: 'api' });
  }

  /* ---- Select options menu — a water listbox over the real <select> ---- */

  _selectMenuFillForIndex(control, index) {
    if (index < 0) return WF_SELECTMENU_FILL.base;
    const count = control.selectOptions.length;
    if (count <= 1) return 0.55;
    return WF_SELECTMENU_FILL.base + WF_SELECTMENU_FILL.span * wfClamp(index / (count - 1), 0, 1);
  }

  _selectMenuLabel(control) {
    const el = control.el;
    let label = (el.getAttribute('aria-label') || '').trim();
    if (!label) {
      const ids = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      const parts = [];
      for (const id of ids) {
        const node = document.getElementById(id);
        const text = node ? String(node.textContent || '').trim() : '';
        if (text) parts.push(text);
      }
      if (parts.length) label = parts.join(' ');
    }
    if (!label && el.labels && el.labels.length) {
      const parts = [];
      for (const node of el.labels) {
        const text = String(node.textContent || '').trim();
        if (text) parts.push(text);
      }
      if (parts.length) label = parts.join(' ');
    }
    if (!label) label = String(el.getAttribute('name') || el.id || 'Options').trim() || 'Options';
    return label;
  }

  _ensureSelectMenu(control) {
    const menu = control.selectMenu;
    if (menu.el) return menu;
    const el = control.el;
    const host = document.body || document.documentElement;
    const menuEl = document.createElement('div');
    const menuId = `wf-selectmenu-${this.id}-${control.id}`;
    menuEl.className = 'wf-pool wf-pool--selectmenu';
    menuEl.id = menuId;
    menuEl.setAttribute('data-water-pool', '');
    menuEl.setAttribute('data-water-ui', '');
    menuEl.setAttribute('data-water-kind', 'selectmenu');
    menuEl.setAttribute('data-water-mode', this.state.mode === 'webgl' ? 'webgl' : 'css');
    menuEl.setAttribute('role', 'listbox');
    menuEl.setAttribute('aria-label', this._selectMenuLabel(control));

    const surfaceEl = document.createElement('span');
    surfaceEl.className = 'wf-css-surface wf-css-surface--selectmenu';
    surfaceEl.setAttribute('aria-hidden', 'true');
    const fillEl = document.createElement('span');
    fillEl.className = 'wf-css-fill';
    fillEl.setAttribute('aria-hidden', 'true');
    surfaceEl.appendChild(fillEl);
    const listEl = document.createElement('div');
    listEl.className = 'wf-selectmenu__list';
    listEl.setAttribute('role', 'presentation');
    menuEl.appendChild(surfaceEl);
    menuEl.appendChild(listEl);
    host.appendChild(menuEl);
    this._syncPortalZ(menuEl, control.poolEl);

    menu.id = menuId;
    menu.el = menuEl;
    menu.listEl = listEl;
    menu.optionEls = [];
    menu.pool = {
      name: `${control.pool.name}:menu`,
      el: menuEl,
      kind: 'selectmenu',
      sim: new WaveSim({ ...WF_SELECTMENU_SIM }),
      time: 0,
      flowPhase: 0,
      current: 0,
      fill: WF_SELECTMENU_FILL.base,
      spillTime: -1,
      energy: 0,
      animating: false,
      focus: 0.5,
      indeterminate: false,
      alpha: 0,
      zone: 0,
      hover: 0,
      hoverU: 0.5,
      hoverV: 0.5,
      theme: control.pool.theme || null,
    };
    this._applySelectMenuTheme(control);
    if (this.state.renderer && !this.state.renderer.pools.has(menu.pool.name)) {
      this.state.renderer.addPool(menu.pool);
    }

    this._on(menuEl, 'mousedown', (event) => {
      menu.menuPointerAt = Date.now();
      menu.lastPointerAt = Date.now();
      // Keep focus on the real <select> (the combobox) while the pointer works
      // inside the portalled listbox.
      event.preventDefault();
    });
    this._on(menuEl, 'pointermove', (event) => {
      if (this.state.destroyed || !menu.open || event.pointerType !== 'mouse') return;
      const optionEl = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!optionEl || !menuEl.contains(optionEl)) return;
      if (optionEl.getAttribute('aria-disabled') === 'true') return;
      const index = Number(optionEl.getAttribute('data-index'));
      if (!Number.isInteger(index) || index === menu.activeIndex) return;
      this._setSelectMenuActive(control, index, { scroll: false, fromPointer: true });
    });
    this._on(menuEl, 'click', (event) => {
      if (this.state.destroyed || !menu.open) return;
      const optionEl = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!optionEl || !menuEl.contains(optionEl)) return;
      if (optionEl.getAttribute('aria-disabled') === 'true') return;
      const index = Number(optionEl.getAttribute('data-index'));
      if (!Number.isInteger(index)) return;
      event.preventDefault();
      this._commitSelectMenuOption(control, index);
    });
    this._on(
      listEl,
      'scroll',
      () => {
        if (this.state.destroyed || !menu.open) return;
        this._syncSelectMenuGeometry(control);
      },
      { passive: true }
    );
    this._on(
      window,
      'pointerdown',
      (event) => {
        if (this.state.destroyed || !menu.open) return;
        const target = event.target;
        if (target && (menuEl.contains(target) || target === el || (el.contains && el.contains(target)))) return;
        this._closeSelectMenu(control);
      },
      { capture: true }
    );
    this._on(
      window,
      'scroll',
      (event) => {
        if (this.state.destroyed || !menu.open) return;
        if (event.target && menuEl.contains(event.target)) return;
        this._closeSelectMenu(control);
      },
      { capture: true, passive: true }
    );
    return menu;
  }

  _populateSelectMenu(control) {
    const menu = control.selectMenu;
    const listEl = menu.listEl;
    if (!listEl) return;
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    menu.optionEls = [];
    const selectedIndex = control.el.selectedIndex;
    const options = control.selectOptions;
    let groupEl = null;
    let groupSource = null;
    for (let i = 0; i < options.length; i += 1) {
      const item = options[i];
      const opt = item.el;
      if (opt.hidden) continue;
      const parent = opt.parentElement;
      const inGroup = !!(parent && parent.tagName === 'OPTGROUP');
      if (inGroup) {
        if (parent !== groupSource) {
          groupSource = parent;
          const label = String(parent.label || parent.getAttribute('label') || '').trim();
          if (label) {
            groupEl = document.createElement('div');
            groupEl.className = 'wf-selectmenu__group';
            groupEl.setAttribute('role', 'group');
            groupEl.setAttribute('aria-label', label);
            const heading = document.createElement('div');
            heading.className = 'wf-selectmenu__group-label';
            heading.setAttribute('aria-hidden', 'true');
            heading.textContent = label;
            groupEl.appendChild(heading);
            listEl.appendChild(groupEl);
          } else {
            groupEl = null;
          }
        }
      } else {
        groupSource = null;
        groupEl = null;
      }
      const optionEl = document.createElement('div');
      optionEl.className = 'wf-selectmenu__option';
      optionEl.id = `${menu.id}-opt-${i}`;
      optionEl.setAttribute('role', 'option');
      optionEl.setAttribute('data-index', String(i));
      optionEl.setAttribute('data-value', item.value);
      if (item.el.id) optionEl.setAttribute('data-option-id', item.el.id);
      optionEl.setAttribute('aria-selected', i === selectedIndex ? 'true' : 'false');
      const disabled = !!opt.disabled || (inGroup && parent.disabled);
      if (disabled) optionEl.setAttribute('aria-disabled', 'true');
      optionEl.textContent = item.label || item.value;
      (groupEl || listEl).appendChild(optionEl);
      menu.optionEls.push({ el: optionEl, index: i, option: item, disabled });
    }
  }

  _renderSelectMenuActiveDom(control) {
    const menu = control.selectMenu;
    const el = control.el;
    const selectedIndex = el.selectedIndex;
    let activeEl = null;
    for (const item of menu.optionEls) {
      if (item.index === menu.activeIndex) {
        item.el.setAttribute('data-active', '');
        activeEl = item.el;
      } else {
        item.el.removeAttribute('data-active');
      }
      item.el.setAttribute('aria-selected', item.index === selectedIndex ? 'true' : 'false');
    }
    if (activeEl && activeEl.id) el.setAttribute('aria-activedescendant', activeEl.id);
    else el.removeAttribute('aria-activedescendant');
  }

  _scrollSelectMenuActiveIntoView(control) {
    const menu = control.selectMenu;
    if (!menu.listEl) return;
    const entry = menu.optionEls.find((item) => item.index === menu.activeIndex);
    if (!entry) return;
    const listEl = menu.listEl;
    const listRect = listEl.getBoundingClientRect();
    const rowRect = entry.el.getBoundingClientRect();
    if (rowRect.height < 1 || listRect.height < 1) return;
    const pad = 6;
    if (rowRect.top < listRect.top + pad) {
      listEl.scrollTop -= listRect.top + pad - rowRect.top;
    } else if (rowRect.bottom > listRect.bottom - pad) {
      listEl.scrollTop += rowRect.bottom - (listRect.bottom - pad);
    }
  }

  _positionSelectMenu(control) {
    const menu = control.selectMenu;
    const menuEl = menu.el;
    const listEl = menu.listEl;
    if (!menuEl || !listEl) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 8;
    const gap = 8;
    const pad = 12; // .wf-pool--selectmenu padding: 6px top + 6px bottom
    const width = Math.max(140, Math.min(poolRect.width || 220, vw - margin * 2));
    const left = wfClamp(poolRect.left, margin, Math.max(margin, vw - margin - width));
    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = '0px';
    menuEl.style.width = `${Math.round(width)}px`;
    menuEl.style.maxHeight = 'none';
    listEl.style.maxHeight = 'none';
    const natural = listEl.scrollHeight + pad;
    const availBelow = vh - poolRect.bottom - gap - margin;
    const availAbove = poolRect.top - gap - margin;
    let placeBelow;
    let avail;
    if (natural <= availBelow) {
      placeBelow = true;
      avail = availBelow;
    } else if (natural <= availAbove) {
      placeBelow = false;
      avail = availAbove;
    } else {
      placeBelow = availBelow >= availAbove;
      avail = Math.max(availBelow, availAbove);
    }
    const maxTotal = Math.max(72, avail);
    listEl.style.maxHeight = `${Math.max(48, Math.floor(maxTotal - pad))}px`;
    this._scrollSelectMenuActiveIntoView(control);
    const height = menuEl.getBoundingClientRect().height;
    let top = placeBelow ? poolRect.bottom + gap : poolRect.top - gap - height;
    if (top < margin) top = margin;
    if (top + height > vh - margin) top = Math.max(margin, vh - margin - height);
    menuEl.style.top = `${Math.round(top)}px`;
  }

  _syncSelectMenuGeometry(control, opts = {}) {
    const menu = control.selectMenu;
    if (!menu.open || !menu.el || !menu.listEl) return;
    const menuRect = menu.el.getBoundingClientRect();
    const listRect = menu.listEl.getBoundingClientRect();
    const entry = menu.optionEls.find((item) => item.index === menu.activeIndex);
    let frac = 0.5;
    if (entry && menuRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      const top = Math.max(rowRect.top, listRect.top);
      const bottom = Math.min(rowRect.bottom, listRect.bottom);
      const center = bottom > top ? (top + bottom) / 2 : rowRect.top + rowRect.height / 2;
      frac = wfClamp((center - menuRect.top) / menuRect.height, 0.05, 0.95);
    }
    menu.focusTarget = frac;
    menu.fillTarget = this._selectMenuFillForIndex(control, menu.activeIndex);
    menu.el.style.setProperty('--wf-fill', menu.fillTarget.toFixed(4));
    menu.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      menu.focusDisplay = frac;
      menu.fillDisplay = menu.fillTarget;
      if (menu.pool) {
        menu.pool.focus = frac;
        menu.pool.fill = menu.fillTarget;
      }
    }
  }

  _openSelectMenu(control) {
    if (this.state.destroyed) return;
    const menu = control.selectMenu;
    if (menu.open) return;
    const el = control.el;
    this._ensureSelectMenu(control);
    this._populateSelectMenu(control);
    menu.open = true;
    menu.typeahead = '';
    menu.typeaheadAt = 0;
    el.setAttribute('aria-controls', menu.id);
    el.setAttribute('aria-expanded', 'true');
    control.poolEl.setAttribute('data-water-open', '');
    if (menu.el) menu.el.setAttribute('data-water-open', '');
    const entries = menu.optionEls;
    const selected = entries.find((entry) => entry.index === el.selectedIndex && !entry.disabled);
    const firstEnabled = entries.find((entry) => !entry.disabled);
    const start = selected || firstEnabled || null;
    menu.activeIndex = start ? start.index : -1;
    this._renderSelectMenuActiveDom(control);
    this._positionSelectMenu(control);
    this._syncSelectMenuGeometry(control, { initial: true });
    const pool = menu.pool;
    menu.current = 1;
    menu.surgeDir = 1;
    if (!pool) return;
    pool.alpha = 1;
    pool.current = 1;
    pool.focus = menu.focusTarget;
    pool.fill = menu.fillTarget;
    pool.flowPhase += 1.3;
    if (this.state.mode === 'webgl' && menu.el) {
      const rect = menu.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.splash(0.5, menu.focusTarget, {
          amp: -0.78,
          sigmaPx: 11,
          ring: 0.26,
          ringRadiusPx: 18,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _closeSelectMenu(control) {
    const menu = control.selectMenu;
    if (!menu) return;
    if (menu.blurTimer) {
      window.clearTimeout(menu.blurTimer);
      menu.blurTimer = 0;
    }
    if (!menu.open) return;
    menu.open = false;
    control.poolEl.removeAttribute('data-water-open');
    if (menu.el) {
      menu.el.removeAttribute('data-water-open');
      for (const item of menu.optionEls) item.el.removeAttribute('data-active');
    }
    menu.activeIndex = -1;
    menu.typeahead = '';
    menu.current = 0;
    if (menu.pool) {
      menu.pool.alpha = 0;
      menu.pool.current = 0;
      menu.pool.animating = false;
    }
    if (control.el) {
      control.el.setAttribute('aria-expanded', 'false');
      control.el.removeAttribute('aria-activedescendant');
    }
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _closeAllSelectMenus() {
    for (const control of this.controls) {
      if (control.kind === 'select' && control.selectMenu && control.selectMenu.open) {
        this._closeSelectMenu(control);
      }
    }
  }

  _setSelectMenuActive(control, index, opts = {}) {
    const menu = control.selectMenu;
    if (!menu.open) return;
    const entry = menu.optionEls.find((item) => item.index === index);
    if (!entry || entry.disabled) return;
    const prev = menu.activeIndex;
    if (index === prev && !opts.force) return;
    menu.activeIndex = index;
    this._renderSelectMenuActiveDom(control);
    menu.surgeDir = prev < 0 || index > prev ? 1 : -1;
    if (opts.scroll !== false) this._scrollSelectMenuActiveIntoView(control);
    this._syncSelectMenuGeometry(control);
    menu.current = Math.max(menu.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = menu.pool;
    if (!pool) return;
    pool.current = menu.current;
    pool.alpha = 1;
    pool.flowPhase += menu.surgeDir * (opts.fromPointer ? 0.45 : 1.0);
    if (this.state.mode === 'webgl') {
      const rect = menu.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, menu.focusTarget, {
          amp: opts.fromPointer ? -0.34 : -0.6,
          sigmaPx: opts.fromPointer ? 9 : 10.5,
          ring: opts.fromPointer ? 0.12 : 0.2,
          ringRadiusPx: 15,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _moveSelectMenuActive(control, delta) {
    const menu = control.selectMenu;
    const entries = menu.optionEls;
    if (!entries.length) return;
    let pos = entries.findIndex((item) => item.index === menu.activeIndex);
    if (pos < 0) pos = delta > 0 ? -1 : entries.length;
    for (let next = pos + delta; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled) {
        this._setSelectMenuActive(control, entries[next].index);
        return;
      }
    }
    const wrapStart = delta > 0 ? 0 : entries.length - 1;
    for (let next = wrapStart; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled && entries[next].index !== menu.activeIndex) {
        this._setSelectMenuActive(control, entries[next].index);
        return;
      }
    }
  }

  _selectMenuEdge(control, dir) {
    const menu = control.selectMenu;
    const entries = menu.optionEls;
    if (!entries.length) return;
    for (let next = dir > 0 ? 0 : entries.length - 1; next >= 0 && next < entries.length; next += dir) {
      if (!entries[next].disabled) {
        this._setSelectMenuActive(control, entries[next].index);
        return;
      }
    }
  }

  _typeaheadSelectMenu(control, ch) {
    const menu = control.selectMenu;
    const entries = menu.optionEls;
    if (!entries.length) return;
    const now = Date.now();
    if (now - menu.typeaheadAt > 600) menu.typeahead = '';
    menu.typeaheadAt = now;
    menu.typeahead += String(ch).toLowerCase();
    const needle = menu.typeahead;
    const start = Math.max(0, entries.findIndex((item) => item.index === menu.activeIndex));
    const matches = (entry, text) => !entry.disabled && entry.option.label.toLowerCase().startsWith(text);
    let found = -1;
    for (let step = 1; step <= entries.length; step += 1) {
      const pos = (start + step) % entries.length;
      if (matches(entries[pos], needle)) {
        found = pos;
        break;
      }
    }
    if (found < 0 && needle.length > 1) {
      for (let step = 1; step <= entries.length; step += 1) {
        const pos = (start + step) % entries.length;
        if (matches(entries[pos], needle.charAt(0))) {
          found = pos;
          break;
        }
      }
    }
    if (found >= 0) this._setSelectMenuActive(control, entries[found].index);
  }

  _commitSelectMenuOption(control, index) {
    const el = control.el;
    const option = el.options && el.options[index];
    if (!option || option.disabled) return;
    if (el.selectedIndex !== index) {
      el.selectedIndex = index;
      this._closeSelectMenu(control);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      this._closeSelectMenu(control);
    }
  }

  _commitSelectMenuActive(control) {
    const menu = control.selectMenu;
    if (!menu.open) return;
    if (menu.activeIndex >= 0) this._commitSelectMenuOption(control, menu.activeIndex);
    else this._closeSelectMenu(control);
  }

  _onSelectKeyDown(control, event) {
    if (this.state.destroyed) return;
    const menu = control.selectMenu;
    const key = event.key;
    const alt = event.altKey;
    const mod = event.ctrlKey || event.metaKey || alt;
    const isSpace = key === ' ' || key === 'Spacebar';
    if (!menu.open) {
      if (alt && key === 'ArrowDown') {
        event.preventDefault();
        this._openSelectMenu(control);
        return;
      }
      if (!mod && (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || isSpace)) {
        event.preventDefault();
        this._openSelectMenu(control);
        return;
      }
      if (!mod && key.length === 1 && !isSpace) {
        event.preventDefault();
        this._openSelectMenu(control);
        this._typeaheadSelectMenu(control, key);
      }
      return;
    }
    if (alt && key === 'ArrowUp') {
      event.preventDefault();
      this._closeSelectMenu(control);
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this._moveSelectMenuActive(control, 1);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this._moveSelectMenuActive(control, -1);
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this._selectMenuEdge(control, 1);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this._selectMenuEdge(control, -1);
      return;
    }
    if (key === 'Enter' || isSpace) {
      event.preventDefault();
      this._commitSelectMenuActive(control);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeSelectMenu(control);
      return;
    }
    if (key === 'Tab') {
      this._closeSelectMenu(control);
      return;
    }
    if (!mod && key.length === 1) {
      event.preventDefault();
      this._typeaheadSelectMenu(control, key);
    }
  }

  _onSelectBlur(control) {
    const menu = control.selectMenu;
    if (!menu.open) return;
    window.clearTimeout(menu.blurTimer);
    menu.blurTimer = window.setTimeout(() => {
      menu.blurTimer = 0;
      if (this.state.destroyed || !menu.open) return;
      if (document.activeElement === control.el) return;
      if (Date.now() - menu.menuPointerAt < 400) {
        this._onSelectBlur(control);
        return;
      }
      this._closeSelectMenu(control);
    }, 140);
  }

  /* ------------------------------------------------------------------------
     Toggle group — a real role="group" of <button aria-pressed> children
     ------------------------------------------------------------------------ */

  _setupToggle(control) {
    const group = control.el;
    const buttons = Array.from(group.querySelectorAll('button[aria-pressed]')).filter(
      (btn) => btn.closest('[role="group"]') === group
    );
    control.toggleList = buttons.map((btn) => ({
      el: btn,
      value: btn.getAttribute('data-value') || btn.value || btn.id || btn.textContent.trim(),
      originalAttrs: captureAttrs(btn, ['aria-pressed']),
    }));
    const states = control.toggleList.map((item) => item.el.getAttribute('aria-pressed') === 'true');
    this._setToggleStates(control, states, { initial: true });
    let initialIndex = states.findIndex(Boolean);
    if (initialIndex < 0) initialIndex = 0;
    control.toggleIndex = initialIndex;
    this._syncToggleGeometry(control, initialIndex);
    this._on(group, 'click', (event) => this._onToggleClick(control, event));
  }

  _syncToggleGeometry(control, index) {
    const list = control.toggleList;
    if (!list.length) {
      control.toggleFocus = 0.5;
      control.focus = 0.5;
      control.pool.focus = 0.5;
      return;
    }
    const idx = wfClamp(index >= 0 ? index : 0, 0, list.length - 1);
    control.toggleIndex = idx;
    const item = list[idx];
    const poolRect = control.poolEl.getBoundingClientRect();
    const btnRect = item.el.getBoundingClientRect();
    let u;
    if (poolRect.width < 2 || btnRect.width < 1) {
      u = wfClamp((idx + 0.5) / list.length, 0, 1);
    } else {
      u = wfClamp((btnRect.left - poolRect.left + btnRect.width / 2) / poolRect.width, 0, 1);
    }
    control.toggleFocus = u;
    control.focus = u;
    control.pool.focus = u;
  }

  _setToggleStates(control, nextStates, opts = {}) {
    const list = control.toggleList;
    let changed = false;
    let changedIndex = -1;
    let changedPressed = false;
    let count = 0;
    const pressed = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      const next = !!nextStates[i];
      const was = item.el.getAttribute('aria-pressed') === 'true';
      if (was !== next || opts.initial) {
        item.el.setAttribute('aria-pressed', next ? 'true' : 'false');
      }
      if (was !== next) {
        changed = true;
        changedIndex = i;
        changedPressed = next;
      }
      if (next) {
        count += 1;
        pressed.push(item.value);
      }
    }
    const fill = WF_TOGGLE_FILL.base + WF_TOGGLE_FILL.span * (list.length ? count / list.length : 0);
    const state = count > 0 ? 'on' : 'off';
    control.fillTarget = fill;
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.poolEl.style.setProperty('--wf-fill', fill.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = fill;
      control.pool.fill = fill;
    }
    const result = { changed: false, count, pressed, changedIndex: -1, changedPressed: false, state };
    if (opts.initial || !changed) return result;
    const focusIndex = changedIndex >= 0 ? changedIndex : 0;
    this._syncToggleGeometry(control, focusIndex);
    const pool = control.pool;
    control.current = 1;
    control.surgeDir = changedPressed ? 1 : -1;
    pool.flowPhase += control.surgeDir * 1.6;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.splash(wfClamp(control.focus, 0.06, 0.94), 0.5, {
          amp: changedPressed ? -0.88 : 0.72,
          sigmaPx: 9.5,
          ring: 0.32,
          ringRadiusPx: 16,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.current = 0;
    }
    return { changed: true, count, pressed, changedIndex, changedPressed, state };
  }

  _commitToggleStates(control, nextStates) {
    const res = this._setToggleStates(control, nextStates, {});
    if (!res.changed) return false;
    const last = res.changedIndex >= 0 ? control.toggleList[res.changedIndex] : null;
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: res.count > 0 ? 'on' : 'off',
      index: res.changedIndex,
      active: res.changedPressed,
      value: last ? last.value : null,
      pressed: res.pressed,
      count: res.count,
    });
    return true;
  }

  _onToggleClick(control, event) {
    const raw = event.target;
    const btn = raw && raw.closest ? raw.closest('button[aria-pressed]') : null;
    if (!btn || btn.closest('[role="group"]') !== control.el) return;
    const index = control.toggleList.findIndex((item) => item.el === btn);
    if (index < 0) return;
    const nextStates = control.toggleList.map((item) => item.el.getAttribute('aria-pressed') === 'true');
    nextStates[index] = !nextStates[index];
    this._commitToggleStates(control, nextStates);
  }

  _setToggleByApi(control, state) {
    const list = control.toggleList;
    if (!list.length) throw new Error('Waterflow.setState: toggle group has no button[aria-pressed] children');
    const lookup = (entry) => {
      if (typeof entry === 'number' && Number.isInteger(entry)) {
        return entry >= 0 && entry < list.length ? entry : -1;
      }
      if (typeof entry === 'string') {
        let idx = list.findIndex((item) => item.value === entry);
        if (idx < 0) {
          const wanted = entry.charAt(0) === '#' ? entry.slice(1) : entry;
          idx = list.findIndex((item) => item.el.id === wanted);
        }
        if (idx < 0) {
          idx = list.findIndex((item) => item.value.trim().toLowerCase() === entry.trim().toLowerCase());
        }
        if (idx < 0) {
          const wanted = entry.charAt(0) === '#' ? entry.slice(1) : entry;
          if (/^\d+$/.test(wanted)) {
            const n = Number(wanted);
            if (n >= 0 && n < list.length) idx = n;
          }
        }
        return idx;
      }
      if (entry && entry.nodeType === 1) return list.findIndex((item) => item.el === entry);
      return -1;
    };
    let nextStates;
    if (Array.isArray(state)) {
      nextStates = list.map(() => false);
      for (const entry of state) {
        const idx = lookup(entry);
        if (idx < 0) throw new Error(`Waterflow.setState: unknown toggle "${String(entry)}"`);
        nextStates[idx] = true;
      }
    } else if (typeof state === 'boolean') {
      nextStates = list.map(() => state);
    } else {
      const idx = lookup(state);
      if (idx < 0) throw new Error(`Waterflow.setState: unknown toggle "${String(state)}"`);
      nextStates = list.map((_, i) => i === idx);
    }
    this._commitToggleStates(control, nextStates);
  }

  /* ------------------------------------------------------------------------
     Batch 1 shared helpers, Textarea and Menu
     ------------------------------------------------------------------------ */

  _triggerLabel(el, fallback = 'Options') {
    let label = (el.getAttribute('aria-label') || '').trim();
    if (!label) {
      const ids = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      const parts = [];
      for (const id of ids) {
        const node = document.getElementById(id);
        const text = node ? String(node.textContent || '').trim() : '';
        if (text) parts.push(text);
      }
      if (parts.length) label = parts.join(' ');
    }
    if (!label && el.labels && el.labels.length) {
      const parts = [];
      for (const node of el.labels) {
        const text = String(node.textContent || '').trim();
        if (text) parts.push(text);
      }
      if (parts.length) label = parts.join(' ');
    }
    if (!label) {
      const tag = el.tagName;
      const isField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isField) label = String(el.getAttribute('placeholder') || el.getAttribute('name') || el.id || fallback).trim();
      else label = String(el.textContent || '').trim();
    }
    return label || fallback;
  }

  _createPortalBase(control, key, prefix, opts = {}) {
    const host = document.body || document.documentElement;
    const el = document.createElement('div');
    const id = opts.id || `wf-${prefix}-${this.id}-${control.id}`;
    el.id = id;
    el.className = `wf-pool wf-pool--selectmenu${opts.className ? ` ${opts.className}` : ''}`;
    el.setAttribute('data-water-pool', '');
    el.setAttribute('data-water-ui', '');
    el.setAttribute('data-water-kind', 'selectmenu');
    el.setAttribute('data-water-mode', this.state.mode === 'webgl' ? 'webgl' : 'css');
    if (opts.role) el.setAttribute('role', opts.role);
    if (opts.label) el.setAttribute('aria-label', opts.label);
    const surfaceEl = document.createElement('span');
    surfaceEl.className = 'wf-css-surface wf-css-surface--selectmenu';
    surfaceEl.setAttribute('aria-hidden', 'true');
    const fillEl = document.createElement('span');
    fillEl.className = 'wf-css-fill';
    fillEl.setAttribute('aria-hidden', 'true');
    surfaceEl.appendChild(fillEl);
    el.appendChild(surfaceEl);
    host.appendChild(el);
    this._syncPortalZ(el, control.poolEl);
    const pool = {
      name: `${control.pool.name}:${key}`,
      el,
      kind: 'selectmenu',
      sim: new WaveSim({ ...WF_SELECTMENU_SIM }),
      time: 0,
      flowPhase: 0,
      current: 0,
      fill: WF_SELECTMENU_FILL.base,
      spillTime: -1,
      energy: 0,
      animating: false,
      focus: 0.5,
      focusY: 0.5,
      indeterminate: false,
      alpha: 0,
      zone: 0,
      hover: 0,
      hoverU: 0.5,
      hoverV: 0.5,
      theme: control.pool.theme || this.state.theme || null,
    };
    this._themePortal(el, pool, control.pool.theme || this.state.theme);
    if (this.state.renderer && !this.state.renderer.pools.has(pool.name)) {
      this.state.renderer.addPool(pool);
    }
    return { id, el, surfaceEl, fillEl, pool };
  }

  _themePortal(el, pool, theme) {
    const active = theme || this.state.theme || wfResolveTheme('water');
    if (pool) pool.theme = active;
    if (!el) return;
    const vars = wfThemeCssVars(active);
    for (const prop of WF_THEME_CSS_VARS) el.style.setProperty(prop, vars[prop]);
  }

  /** Portals live on <body>, outside the root where --wf-z-pool is defined;
   *  copy the owning pool's resolved z-index so the portal sits at pool z + 2. */
  _syncPortalZ(el, poolEl) {
    if (!el || !el.style || !poolEl) return;
    const z = parseFloat(window.getComputedStyle(poolEl).zIndex);
    if (Number.isFinite(z)) el.style.setProperty('--wf-z-pool', String(z));
  }

  _controlPopups(control) {
    const list = [];
    if (control.selectMenu && control.selectMenu.el) list.push(control.selectMenu);
    if (control.menu && control.menu.el) list.push(control.menu);
    if (control.tooltip && control.tooltip.el) list.push(control.tooltip);
    if (control.combobox && control.combobox.el) list.push(control.combobox);
    return list;
  }

  _closeAllNewOverlays() {
    for (const control of this.controls) {
      if (control.kind === 'menu' && control.menu.open) this._closeMenu(control, { source: 'resize' });
      else if (control.kind === 'combobox' && control.combobox.open) this._closeCombobox(control);
      else if (control.kind === 'tooltip' && control.tooltip.shown) this._setTooltipShown(control, false, { source: 'resize' });
    }
  }

  _scrollListPanelActive(control, popup) {
    if (!popup.listEl) return;
    const entry = (popup.optionEls || []).find((item) => {
      const idx = item.index !== undefined ? item.index : item.full;
      return idx === popup.activeIndex;
    });
    if (!entry) return;
    const listEl = popup.listEl;
    const listRect = listEl.getBoundingClientRect();
    const rowRect = entry.el.getBoundingClientRect();
    if (rowRect.height < 1 || listRect.height < 1) return;
    const pad = 6;
    if (rowRect.top < listRect.top + pad) listEl.scrollTop -= listRect.top + pad - rowRect.top;
    else if (rowRect.bottom > listRect.bottom - pad) listEl.scrollTop += rowRect.bottom - (listRect.bottom - pad);
  }

  _positionListPanel(control, popup, minWidth = 140) {
    const el = popup.el;
    const listEl = popup.listEl;
    if (!el || !listEl) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 8;
    const gap = 8;
    const pad = 12;
    const width = Math.max(minWidth, Math.min(poolRect.width || 220, vw - margin * 2));
    const left = wfClamp(poolRect.left, margin, Math.max(margin, vw - margin - width));
    el.style.left = `${Math.round(left)}px`;
    el.style.top = '0px';
    el.style.width = `${Math.round(width)}px`;
    el.style.maxHeight = 'none';
    listEl.style.maxHeight = 'none';
    const natural = listEl.scrollHeight + pad;
    const availBelow = vh - poolRect.bottom - gap - margin;
    const availAbove = poolRect.top - gap - margin;
    let placeBelow;
    let avail;
    if (natural <= availBelow) {
      placeBelow = true;
      avail = availBelow;
    } else if (natural <= availAbove) {
      placeBelow = false;
      avail = availAbove;
    } else {
      placeBelow = availBelow >= availAbove;
      avail = Math.max(availBelow, availAbove);
    }
    const maxTotal = Math.max(72, avail);
    listEl.style.maxHeight = `${Math.max(48, Math.floor(maxTotal - pad))}px`;
    this._scrollListPanelActive(control, popup);
    const height = el.getBoundingClientRect().height;
    let top = placeBelow ? poolRect.bottom + gap : poolRect.top - gap - height;
    if (top < margin) top = margin;
    if (top + height > vh - margin) top = Math.max(margin, vh - margin - height);
    el.style.top = `${Math.round(top)}px`;
  }

  _attachPortalOutsideClose(control, popup, triggerEl, onClose) {
    this._on(
      window,
      'pointerdown',
      (event) => {
        if (this.state.destroyed) return;
        const target = event.target;
        if (!target) return;
        if (popup.el && popup.el.contains(target)) return;
        if (target === triggerEl || (triggerEl.contains && triggerEl.contains(target))) return;
        onClose();
      },
      { capture: true }
    );
    this._on(
      window,
      'scroll',
      (event) => {
        if (this.state.destroyed) return;
        const target = event.target;
        if (popup.el && target && (target === popup.el || popup.el.contains(target))) return;
        onClose();
      },
      { capture: true, passive: true }
    );
  }

  /* ---- Textarea — a taller opt-in water vessel with wrapped-line fill ---- */

  _textareaLogicalLines(value) {
    const text = String(value == null ? '' : value);
    return text === '' ? 0 : text.split(/\r?\n|\r/).length;
  }

  _textareaLayout(control, value, caretPos) {
    const el = control.el;
    const text = String(value == null ? '' : value);
    const visibleRows = Math.max(1, parseInt(el.getAttribute('rows') || '4', 10) || 4);
    const measured = this._fieldMeasureContext(el);
    let cs = measured ? measured.cs : null;
    let ctx = measured ? measured.ctx : null;
    try {
      cs = cs || window.getComputedStyle(el);
    } catch {
      cs = null;
    }
    const padL = cs ? parseFloat(cs.paddingLeft) || 0 : 20;
    const padR = cs ? parseFloat(cs.paddingRight) || 0 : 20;
    const padT = cs ? parseFloat(cs.paddingTop) || 0 : 15;
    const fontSize = cs ? parseFloat(cs.fontSize) || 16 : 16;
    const lineHeight = cs ? parseFloat(cs.lineHeight) || fontSize * 1.45 : fontSize * 1.45;
    let contentWidth = el.clientWidth ? el.clientWidth - padL - padR : 0;
    if (!(contentWidth > 1)) contentWidth = Math.max(120, (el.getAttribute('cols') ? parseInt(el.getAttribute('cols'), 10) * 8 : 320));
    const advance = (s) => {
      if (!ctx) return s.length * 8;
      try {
        return ctx.measureText(s).width;
      } catch {
        return s.length * 8;
      }
    };
    const wrapCount = (line) => {
      if (!line) return { count: 1, lastWidth: 0 };
      let count = 1;
      let width = 0;
      for (let i = 0; i < line.length; i += 1) {
        const w = advance(line[i]);
        if (width + w > contentWidth && width > 0) {
          count += 1;
          width = w;
        } else {
          width += w;
        }
      }
      return { count, lastWidth: width };
    };
    const logical = text === '' ? [] : text.split(/\r?\n|\r/);
    const lines = logical.length;
    let wrappedLines = 0;
    for (const line of logical) wrappedLines += wrapCount(line).count;
    const poolRect = control.poolEl.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const offsetLeft = elRect.width >= 2 && poolRect.width >= 2 ? elRect.left - poolRect.left : 0;
    const offsetTop = elRect.height >= 2 && poolRect.height >= 2 ? elRect.top - poolRect.top : 0;
    let pos = caretPos;
    if (pos === undefined || pos === null || !Number.isFinite(pos)) {
      pos = text.length;
      try {
        if (typeof el.selectionStart === 'number') pos = el.selectionStart;
      } catch {
        /* ignore */
      }
    }
    pos = wfClamp(pos, 0, text.length);
    const before = text.slice(0, pos);
    const beforeLines = before.split(/\r?\n|\r/);
    let priorVisual = 0;
    for (let i = 0; i < beforeLines.length - 1; i += 1) priorVisual += wrapCount(beforeLines[i]).count;
    const currentWrap = wrapCount(beforeLines[beforeLines.length - 1]);
    const visualLine = priorVisual + currentWrap.count - 1;
    let caretX = 0.5;
    let caretY = 0.5;
    if (poolRect.width >= 2) {
      caretX = wfClamp((offsetLeft + padL + currentWrap.lastWidth) / poolRect.width, 0.03, 0.96);
    }
    if (poolRect.height >= 2) {
      const scrollTop = el.scrollTop || 0;
      const y = offsetTop + padT + (visualLine + 0.5) * lineHeight - scrollTop;
      caretY = wfClamp(y / poolRect.height, 0.06, 0.94);
    }
    return { lines, wrappedLines, visibleRows, caretX, caretY };
  }

  _setupTextarea(control) {
    const el = control.el;
    control.textareaState = {
      value: '',
      length: 0,
      lines: 0,
      wrappedLines: 0,
      visibleRows: Math.max(1, parseInt(el.getAttribute('rows') || '4', 10) || 4),
      focused: false,
      caretX: 0.5,
      caretY: 0.5,
      invalid: false,
      percent: WF_TEXTAREA_FILL.empty,
    };
    this._syncTextareaFromValue(control, { initial: true });
    control.pool.focus = control.textareaState.caretX;
    control.pool.focusY = control.textareaState.caretY;
    this._on(el, 'input', () => this._onTextareaInput(control));
    this._on(el, 'focus', () => this._onTextareaFocus(control));
    this._on(el, 'blur', () => {
      control.textareaState.focused = false;
    });
    this._on(el, 'keyup', () => this._updateTextareaCaret(control));
    this._on(el, 'click', () => this._updateTextareaCaret(control));
    this._on(document, 'selectionchange', () => {
      if (this.state.destroyed) return;
      if (document.activeElement === el) this._updateTextareaCaret(control);
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncTextareaFromValue(control, { external: true });
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid', 'rows'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _textareaPercent(layout) {
    const ratio = layout.visibleRows > 0 ? wfClamp(layout.wrappedLines / layout.visibleRows, 0, 1) : 0;
    return WF_TEXTAREA_FILL.empty + WF_TEXTAREA_FILL.span * ratio;
  }

  _syncTextareaFromValue(control, opts = {}) {
    const el = control.el;
    const value = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const invalid = this._fieldInvalid(el);
    let caretPos;
    try {
      if (typeof el.selectionStart === 'number') caretPos = el.selectionStart;
    } catch {
      caretPos = undefined;
    }
    const layout = this._textareaLayout(control, value, opts.caret !== undefined ? opts.caret : caretPos);
    const percent = this._textareaPercent(layout);
    const prev = control.textareaState || { focused: false };
    control.textareaState = {
      value,
      length: value.length,
      lines: layout.lines,
      wrappedLines: layout.wrappedLines,
      visibleRows: layout.visibleRows,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      caretX: layout.caretX,
      caretY: layout.caretY,
      invalid,
      percent,
    };
    const state = invalid ? 'invalid' : value.length > 0 ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = layout.caretX;
    control.pool.focusY = layout.caretY;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    return state;
  }

  _updateTextareaCaret(control) {
    const state = control.textareaState;
    if (!state) return;
    let caretPos;
    try {
      if (typeof control.el.selectionStart === 'number') caretPos = control.el.selectionStart;
    } catch {
      caretPos = undefined;
    }
    const layout = this._textareaLayout(control, control.el.value, caretPos);
    const moved =
      Math.abs(layout.caretX - state.caretX) > 0.002 || Math.abs(layout.caretY - state.caretY) > 0.002;
    state.caretX = layout.caretX;
    state.caretY = layout.caretY;
    control.pool.focus = layout.caretX;
    control.pool.focusY = layout.caretY;
    if (moved && this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onTextareaInput(control, opts = {}) {
    const el = control.el;
    const value = String(el.value == null ? '' : el.value);
    const prev = control.textareaState || { value: '', length: 0, invalid: false };
    const prevValue = prev.value;
    const prevInvalid = !!prev.invalid;
    this._syncTextareaFromValue(control, { value, external: !!opts.external });
    const state = control.textareaState;
    const changed = value !== prevValue || state.invalid !== prevInvalid;
    if (!changed && !opts.force) return;
    const growing = value.length >= (prev.length || 0);
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    const pool = control.pool;
    pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.stamp(state.caretX, state.caretY, {
          amp: growing ? -0.58 : 0.46,
          sigmaPx: 9,
          ring: 0.24,
          ringRadiusPx: 14,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.fillDisplay = control.fillTarget;
      pool.fill = control.fillTarget;
      control.current = 0;
    }
    dispatchWaterEvent(el, 'waterflow:input', {
      value,
      length: state.length,
      percent: state.percent,
      lines: state.lines,
    });
  }

  _onTextareaFocus(control) {
    control.textareaState.focused = true;
    const state = control.textareaState;
    control.pool.focus = state.caretX;
    control.pool.focusY = state.caretY;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.splash(state.caretX, state.caretY, {
          amp: -0.72,
          sigmaPx: 9.5,
          ring: 0.28,
          ringRadiusPx: 15,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    }
  }

  _setTextareaValue(control, value) {
    control.el.value = value;
    this._onTextareaInput(control, { force: true, external: true });
  }

  /* ---- Menu — a real trigger button + real role="menu" source list ---- */

  _setupMenu(control) {
    const el = control.el;
    const menu = control.menu;
    el.setAttribute('aria-haspopup', 'menu');
    el.setAttribute('aria-expanded', 'false');
    let source = null;
    const controlsId = (el.getAttribute('aria-controls') || '').trim();
    if (controlsId) source = document.getElementById(controlsId);
    if (!source) {
      let sib = el.nextElementSibling;
      while (sib && !source) {
        if (sib.matches && (sib.matches('[role="menu"]') || sib.tagName === 'MENU' || sib.tagName === 'UL')) source = sib;
        sib = sib.nextElementSibling;
      }
    }
    menu.sourceEl = source;
    if (source) {
      menu.sourceOriginalId = source.hasAttribute('id') ? source.getAttribute('id') : null;
      if (!menu.sourceOriginalId) {
        source.id = `wf-menu-src-${this.id}-${control.id}`;
      }
      menu.sourceId = source.id;
      menu.sourceHidden = source.hasAttribute('hidden') ? source.getAttribute('hidden') : null;
      source.setAttribute('hidden', '');
      this._quietTargets.add(source);
      el.setAttribute('aria-controls', source.id);
      const nodes = Array.from(source.querySelectorAll('a, button, [role="menuitem"]'));
      const seen = new Set();
      for (const node of nodes) {
        if (seen.has(node)) continue;
        seen.add(node);
        const link = node.tagName === 'A';
        const disabled = !!node.disabled || node.getAttribute('aria-disabled') === 'true';
        const label = String(node.textContent || '').trim() || node.getAttribute('aria-label') || node.getAttribute('title') || '';
        menu.items.push({
          sourceEl: node,
          tag: node.tagName,
          href: link ? node.getAttribute('href') || '' : '',
          target: link ? node.getAttribute('target') : null,
          rel: link ? node.getAttribute('rel') : null,
          download: link ? node.getAttribute('download') : null,
          disabled,
          label: label || 'Item',
        });
      }
      if (menu.sourceOriginalId === null && !menu.sourceHidden) {
        // id was generated: remember to remove it on destroy
      }
    }
    this._syncMenuState(control, { initial: true });
    this._on(el, 'click', (event) => {
      if (this.state.destroyed) return;
      if (event && event.defaultPrevented) return;
      if (menu.open) this._closeMenu(control, { source: 'trigger' });
      else {
        const intent = menu.keyboardIntent;
        menu.keyboardIntent = 0;
        if (document.activeElement !== el && typeof el.focus === 'function') {
          // WebKit does not focus a button on pointer click; keep focus on the
          // trigger so keyboard navigation reaches the open menu.
          try {
            el.focus({ preventScroll: true });
          } catch {
            try {
              el.focus();
            } catch {
              /* focus optional */
            }
          }
        }
        this._openMenu(control, { start: intent < 0 ? 'last' : intent > 0 ? 'first' : 'none' });
      }
    });
    this._on(el, 'keydown', (event) => this._onMenuKeyDown(control, event));
  }

  _syncMenuState(control, opts = {}) {
    const menu = control.menu;
    const open = !!menu.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('aria-expanded', open ? 'true' : 'false');
    control.fillTarget = open ? WF_MENU_FILL.open : WF_MENU_FILL.closed;
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
  }

  _ensureMenuPanel(control) {
    const menu = control.menu;
    if (menu.el) return menu;
    const label = this._triggerLabel(control.el, 'Menu');
    const base = this._createPortalBase(control, 'panel', 'menu', {
      role: 'menu',
      label,
      className: 'wf-menu',
    });
    const listEl = document.createElement('div');
    listEl.className = 'wf-selectmenu__list';
    listEl.setAttribute('role', 'presentation');
    base.el.appendChild(listEl);
    menu.id = base.id;
    menu.el = base.el;
    menu.listEl = listEl;
    menu.pool = base.pool;
    menu.optionEls = [];
    this._populateMenuPanel(control);
    this._on(menu.el, 'mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    this._on(menu.el, 'pointermove', (event) => {
      if (this.state.destroyed || !menu.open || event.pointerType !== 'mouse') return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!row || !menu.el.contains(row)) return;
      if (row.getAttribute('aria-disabled') === 'true') return;
      const index = Number(row.getAttribute('data-index'));
      if (Number.isInteger(index) && index !== menu.activeIndex) {
        this._setMenuActive(control, index, { scroll: false, fromPointer: true });
      }
    });
    this._on(menu.el, 'click', (event) => {
      if (this.state.destroyed || !menu.open) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!row || !menu.el.contains(row)) return;
      const index = Number(row.getAttribute('data-index'));
      const entry = menu.optionEls.find((item) => item.index === index);
      if (!entry) return;
      if (entry.disabled) {
        event.preventDefault();
        return;
      }
      if (entry.item.tag === 'A') {
        this._closeMenu(control, { source: 'item', returnFocus: false });
        return; // let the real link navigate
      }
      event.preventDefault();
      this._closeMenu(control, { source: 'item' });
      try {
        entry.item.sourceEl.click();
      } catch {
        /* authored button click handler may throw */
      }
    });
    this._on(
      listEl,
      'scroll',
      () => {
        if (this.state.destroyed || !menu.open) return;
        this._syncMenuGeometry(control);
      },
      { passive: true }
    );
    this._attachPortalOutsideClose(control, menu, control.el, () => {
      if (menu.open) this._closeMenu(control, { source: 'outside' });
    });
    return menu;
  }

  _populateMenuPanel(control) {
    const menu = control.menu;
    if (!menu.listEl) return;
    while (menu.listEl.firstChild) menu.listEl.removeChild(menu.listEl.firstChild);
    menu.optionEls = [];
    for (let i = 0; i < menu.items.length; i += 1) {
      const item = menu.items[i];
      const row = item.tag === 'A' ? document.createElement('a') : document.createElement('button');
      row.className = 'wf-selectmenu__option';
      row.id = `${menu.id}-item-${i}`;
      row.setAttribute('role', 'menuitem');
      row.setAttribute('tabindex', '-1');
      row.setAttribute('data-index', String(i));
      if (item.tag === 'A') {
        if (item.href) row.setAttribute('href', item.href);
        if (item.target) row.setAttribute('target', item.target);
        if (item.rel) row.setAttribute('rel', item.rel);
        if (item.download !== null) row.setAttribute('download', item.download);
      } else {
        row.setAttribute('type', 'button');
      }
      if (item.disabled) {
        row.setAttribute('aria-disabled', 'true');
        if (item.tag !== 'A') row.disabled = true;
      }
      row.textContent = item.label;
      menu.listEl.appendChild(row);
      menu.optionEls.push({ el: row, index: i, item, disabled: item.disabled });
    }
  }

  _renderMenuActive(control) {
    const menu = control.menu;
    let activeRow = null;
    for (const entry of menu.optionEls) {
      if (entry.index === menu.activeIndex) {
        entry.el.setAttribute('data-active', '');
        activeRow = entry.el;
      } else {
        entry.el.removeAttribute('data-active');
      }
    }
    if (activeRow && activeRow.id) control.el.setAttribute('aria-activedescendant', activeRow.id);
    else control.el.removeAttribute('aria-activedescendant');
  }

  _syncMenuGeometry(control, opts = {}) {
    const menu = control.menu;
    if (!menu.open || !menu.el || !menu.listEl) return;
    const menuRect = menu.el.getBoundingClientRect();
    const listRect = menu.listEl.getBoundingClientRect();
    const entry = menu.optionEls.find((item) => item.index === menu.activeIndex);
    let frac = 0.5;
    if (entry && menuRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      const top = Math.max(rowRect.top, listRect.top);
      const bottom = Math.min(rowRect.bottom, listRect.bottom);
      const center = bottom > top ? (top + bottom) / 2 : rowRect.top + rowRect.height / 2;
      frac = wfClamp((center - menuRect.top) / menuRect.height, 0.05, 0.95);
    }
    menu.focusTarget = frac;
    const count = menu.optionEls.length;
    if (menu.activeIndex >= 0 && count > 0) {
      if (count <= 1) menu.fillTarget = 0.55;
      else {
        const pos = menu.optionEls.findIndex((item) => item.index === menu.activeIndex);
        menu.fillTarget = WF_SELECTMENU_FILL.base + WF_SELECTMENU_FILL.span * wfClamp(pos / (count - 1), 0, 1);
      }
    } else {
      menu.fillTarget = WF_SELECTMENU_FILL.base;
    }
    menu.el.style.setProperty('--wf-fill', menu.fillTarget.toFixed(4));
    menu.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      menu.focusDisplay = frac;
      menu.fillDisplay = menu.fillTarget;
      if (menu.pool) {
        menu.pool.focus = frac;
        menu.pool.focusY = frac;
        menu.pool.fill = menu.fillTarget;
      }
    }
  }

  _openMenu(control, opts = {}) {
    if (this.state.destroyed) return;
    const menu = control.menu;
    if (menu.open) return;
    this._ensureMenuPanel(control);
    menu.open = true;
    menu.typeahead = '';
    menu.typeaheadAt = 0;
    control.el.setAttribute('aria-controls', menu.id);
    control.poolEl.setAttribute('data-water-open', '');
    if (menu.el) menu.el.setAttribute('data-water-open', '');
    const enabled = menu.optionEls.filter((entry) => !entry.disabled);
    let start = null;
    if (opts.start === 'last') start = enabled.length ? enabled[enabled.length - 1] : null;
    else if (opts.start === 'first') start = enabled.length ? enabled[0] : null;
    menu.activeIndex = start ? start.index : -1;
    this._renderMenuActive(control);
    this._syncMenuState(control);
    this._positionListPanel(control, menu, 180);
    this._syncMenuGeometry(control, { initial: true });
    menu.current = 1;
    menu.surgeDir = 1;
    control.current = 1;
    control.surgeDir = 1;
    control.pool.flowPhase += 1.2;
    const pool = menu.pool;
    if (pool && menu.el) {
      pool.alpha = 1;
      pool.current = 1;
      pool.focus = menu.focusTarget;
      pool.focusY = menu.focusTarget;
      pool.fill = menu.fillTarget;
      pool.flowPhase += 1.3;
      if (this.state.mode === 'webgl') {
        const rect = menu.el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pool.sim.splash(0.5, menu.focusTarget, {
            amp: -0.78,
            sigmaPx: 11,
            ring: 0.26,
            ringRadiusPx: 18,
            poolW: rect.width,
            poolH: rect.height,
          });
        }
      }
    }
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.68, 10);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'open', open: true, source: opts.source || 'trigger' });
    void opts;
  }

  _closeMenu(control, opts = {}) {
    const menu = control.menu;
    if (!menu || !menu.open) return;
    menu.open = false;
    control.poolEl.removeAttribute('data-water-open');
    if (menu.el) {
      menu.el.removeAttribute('data-water-open');
      for (const entry of menu.optionEls) entry.el.removeAttribute('data-active');
    }
    menu.activeIndex = -1;
    menu.typeahead = '';
    menu.current = 0;
    if (menu.pool) {
      menu.pool.alpha = 0;
      menu.pool.current = 0;
      menu.pool.animating = false;
    }
    control.el.removeAttribute('aria-activedescendant');
    control.el.setAttribute('aria-controls', menu.sourceId || menu.id);
    this._syncMenuState(control);
    control.current = 1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.48, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    if (opts.returnFocus !== false) {
      try {
        control.el.focus({ preventScroll: true });
      } catch {
        /* focus optional */
      }
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'closed', open: false, source: opts.source || 'api' });
  }

  _setMenuOpen(control, next, opts = {}) {
    if (next) this._openMenu(control, { source: opts.source || 'api', start: opts.start || 'none' });
    else this._closeMenu(control, { source: opts.source || 'api', returnFocus: opts.returnFocus !== false });
  }

  _setMenuActive(control, index, opts = {}) {
    const menu = control.menu;
    if (!menu.open) return;
    const entry = menu.optionEls.find((item) => item.index === index);
    if (!entry || entry.disabled) return;
    const prev = menu.activeIndex;
    if (index === prev && !opts.force) return;
    menu.activeIndex = index;
    this._renderMenuActive(control);
    menu.surgeDir = prev < 0 || index > prev ? 1 : -1;
    if (opts.scroll !== false) this._scrollListPanelActive(control, menu);
    this._syncMenuGeometry(control);
    menu.current = Math.max(menu.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = menu.pool;
    if (!pool) return;
    pool.current = menu.current;
    pool.alpha = 1;
    pool.flowPhase += menu.surgeDir * (opts.fromPointer ? 0.45 : 1.0);
    if (this.state.mode === 'webgl') {
      const rect = menu.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, menu.focusTarget, {
          amp: opts.fromPointer ? -0.34 : -0.6,
          sigmaPx: opts.fromPointer ? 9 : 10.5,
          ring: opts.fromPointer ? 0.12 : 0.2,
          ringRadiusPx: 15,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _moveMenuActive(control, delta) {
    const menu = control.menu;
    const entries = menu.optionEls;
    if (!entries.length) return;
    let pos = entries.findIndex((item) => item.index === menu.activeIndex);
    if (pos < 0) pos = delta > 0 ? -1 : entries.length;
    for (let next = pos + delta; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled) {
        this._setMenuActive(control, entries[next].index);
        return;
      }
    }
    const wrapStart = delta > 0 ? 0 : entries.length - 1;
    for (let next = wrapStart; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled && entries[next].index !== menu.activeIndex) {
        this._setMenuActive(control, entries[next].index);
        return;
      }
    }
  }

  _menuEdge(control, dir) {
    const menu = control.menu;
    const entries = menu.optionEls;
    for (let next = dir > 0 ? 0 : entries.length - 1; next >= 0 && next < entries.length; next += dir) {
      if (!entries[next].disabled) {
        this._setMenuActive(control, entries[next].index);
        return;
      }
    }
  }

  _typeaheadMenu(control, ch) {
    const menu = control.menu;
    const entries = menu.optionEls;
    if (!entries.length) return;
    const now = Date.now();
    if (now - menu.typeaheadAt > 600) menu.typeahead = '';
    menu.typeaheadAt = now;
    menu.typeahead += String(ch).toLowerCase();
    const needle = menu.typeahead;
    const start = Math.max(0, entries.findIndex((item) => item.index === menu.activeIndex));
    const match = (entry, text) => !entry.disabled && entry.item.label.toLowerCase().startsWith(text);
    let found = -1;
    for (let step = 1; step <= entries.length; step += 1) {
      const pos = (start + step) % entries.length;
      if (match(entries[pos], needle)) {
        found = pos;
        break;
      }
    }
    if (found < 0 && needle.length > 1) {
      for (let step = 1; step <= entries.length; step += 1) {
        const pos = (start + step) % entries.length;
        if (match(entries[pos], needle.charAt(0))) {
          found = pos;
          break;
        }
      }
    }
    if (found >= 0) this._setMenuActive(control, entries[found].index);
  }

  _activateMenuActive(control) {
    const menu = control.menu;
    if (!menu.open) return;
    const entry = menu.optionEls.find((item) => item.index === menu.activeIndex);
    if (!entry || entry.disabled) return;
    if (entry.item.tag === 'A') {
      this._closeMenu(control, { source: 'item', returnFocus: false });
      try {
        entry.el.click();
      } catch {
        /* navigation may be blocked by the environment */
      }
      return;
    }
    this._closeMenu(control, { source: 'item' });
    try {
      entry.item.sourceEl.click();
    } catch {
      /* authored click handler may throw */
    }
  }

  _onMenuKeyDown(control, event) {
    if (this.state.destroyed) return;
    const menu = control.menu;
    const el = control.el;
    const key = event.key;
    const alt = event.altKey;
    const mod = event.ctrlKey || event.metaKey || alt;
    const isSpace = key === ' ' || key === 'Spacebar';
    if (!menu.open) {
      if (alt && key === 'ArrowDown') {
        event.preventDefault();
        this._openMenu(control, { start: 'first', source: 'keyboard' });
        return;
      }
      if (key === 'ArrowDown') {
        event.preventDefault();
        this._openMenu(control, { start: 'first', source: 'keyboard' });
        return;
      }
      if (key === 'ArrowUp') {
        event.preventDefault();
        this._openMenu(control, { start: 'last', source: 'keyboard' });
        return;
      }
      if (key === 'Enter' || isSpace) {
        menu.keyboardIntent = 1;
        return; // native button click opens
      }
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this._moveMenuActive(control, 1);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this._moveMenuActive(control, -1);
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this._menuEdge(control, 1);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this._menuEdge(control, -1);
      return;
    }
    if (key === 'Enter' || isSpace) {
      event.preventDefault();
      this._activateMenuActive(control);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeMenu(control, { source: 'escape', returnFocus: true });
      return;
    }
    if (key === 'Tab') {
      this._closeMenu(control, { source: 'tab', returnFocus: false });
      return;
    }
    if (!mod && key.length === 1 && !isSpace) {
      event.preventDefault();
      this._typeaheadMenu(control, key);
    }
  }

  _stampControlCenter(control, amp = -0.5, sigmaPx = 9) {
    if (this.state.mode !== 'webgl') return;
    const rect = control.poolEl.getBoundingClientRect();
    if (!(rect.width > 10 && rect.height > 10)) return;
    control.pool.sim.stamp(0.5, 0.5, {
      amp,
      sigmaPx,
      ring: 0.24,
      ringRadiusPx: 14,
      prevFactor: 0.62,
      poolW: rect.width,
      poolH: rect.height,
    });
  }

  /* ---- Dialog — native modal <dialog> with a CSS-water panel ---- */

  _setupDialog(control) {
    const el = control.el;
    const d = control.dialog;
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    let dlg = null;
    const id = (el.getAttribute('aria-controls') || '').trim();
    if (id) dlg = document.getElementById(id);
    if (!dlg) {
      let sib = el.nextElementSibling;
      while (sib && !dlg) {
        if (sib.tagName === 'DIALOG') dlg = sib;
        sib = sib.nextElementSibling;
      }
    }
    d.el = dlg;
    if (dlg) {
      d.originalId = dlg.hasAttribute('id') ? dlg.getAttribute('id') : null;
      if (!d.originalId) {
        dlg.id = `wf-dialog-${this.id}-${control.id}`;
        d.generatedId = true;
      }
      d.originalMarker = dlg.hasAttribute('data-water-dialog') ? dlg.getAttribute('data-water-dialog') : null;
      d.originalStyle = dlg.getAttribute('style');
      d.wasOpen = dlg.hasAttribute('open') || dlg.open === true;
      dlg.setAttribute('data-water-dialog', '');
      el.setAttribute('aria-controls', dlg.id);
      this._applyDialogTheme(control);
      this._syncDialogState(control, { initial: true });
      this._on(el, 'click', () => {
        if (this.state.destroyed) return;
        if (d.open) this._setDialogOpen(control, false, { source: 'trigger' });
        else this._setDialogOpen(control, true, { source: 'trigger' });
      });
      this._on(dlg, 'cancel', () => {
        d.escapeRequested = true;
      });
      this._on(dlg, 'close', () => {
        if (this.state.destroyed) return;
        if (!d.open) return;
        const source = d.escapeRequested ? 'escape' : 'native';
        d.escapeRequested = false;
        this._syncDialogClosed(control, source);
      });
      this._on(dlg, 'click', (event) => {
        if (this.state.destroyed || !d.open) return;
        if (event.target === dlg) {
          this._setDialogOpen(control, false, { source: 'backdrop' });
          return;
        }
        const closer = event.target && event.target.closest ? event.target.closest('[data-dialog-close]') : null;
        if (closer && dlg.contains(closer)) {
          this._setDialogOpen(control, false, { source: 'close-button' });
        }
      });
    } else {
      this._syncDialogState(control, { initial: true });
    }
  }

  _applyDialogTheme(control) {
    const d = control.dialog;
    if (!d || !d.el) return;
    const theme = control.pool.theme || this.state.theme || wfResolveTheme('water');
    const vars = wfThemeCssVars(theme);
    for (const prop of WF_THEME_CSS_VARS) d.el.style.setProperty(prop, vars[prop]);
  }

  _syncDialogState(control, opts = {}) {
    const d = control.dialog;
    const open = !!d.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (d.el) control.el.setAttribute('aria-controls', d.el.id);
    control.fillTarget = open ? WF_DIALOG_FILL.open : WF_DIALOG_FILL.closed;
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
  }

  _syncDialogClosed(control, source) {
    const d = control.dialog;
    d.open = false;
    this._syncDialogState(control);
    control.current = 1;
    control.surgeDir = -1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.46, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    try {
      if (control.el && control.el.isConnected) control.el.focus({ preventScroll: true });
    } catch {
      /* focus optional */
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'closed', open: false, source });
  }

  _setDialogOpen(control, next, opts = {}) {
    if (this.state.destroyed) return;
    const d = control.dialog;
    if (!d.el) {
      if (next) throw new Error('Waterflow: dialog element not found');
      return;
    }
    const source = opts.source || 'api';
    if (next) {
      if (d.open) return;
      d.escapeRequested = false;
      try {
        if (typeof d.el.showModal === 'function') d.el.showModal();
        else d.el.setAttribute('open', '');
      } catch {
        d.el.setAttribute('open', '');
      }
      d.open = true;
      this._syncDialogState(control);
      control.current = 1;
      control.surgeDir = 1;
      control.pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.68, 10);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', { state: 'open', open: true, source });
      return;
    }
    if (!d.open) {
      if (d.el.open) {
        try {
          d.el.close();
        } catch {
          d.el.removeAttribute('open');
        }
      }
      return;
    }
    const wasEscape = d.escapeRequested;
    d.pendingSource = source;
    try {
      if (typeof d.el.close === 'function' && d.el.open) d.el.close();
      else d.el.removeAttribute('open');
    } catch {
      /* fall through to the state sync below */
    }
    d.escapeRequested = false;
    this._syncDialogClosed(control, wasEscape ? 'escape' : source);
  }

  /* ---- Tooltip — focusable trigger + portalled water bubble ---- */

  _setupTooltip(control) {
    const el = control.el;
    const tp = control.tooltip;
    el.setAttribute('data-water-state', 'hidden');
    control.poolEl.setAttribute('data-water-state', 'hidden');
    control.fillTarget = WF_TOOLTIP_FILL.trigger;
    control.fillDisplay = WF_TOOLTIP_FILL.trigger;
    control.poolEl.style.setProperty('--wf-fill', WF_TOOLTIP_FILL.trigger.toFixed(4));
    control.pool.fill = WF_TOOLTIP_FILL.trigger;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    tp.originalDescribedBy = el.hasAttribute('aria-describedby') ? el.getAttribute('aria-describedby') : null;
    let sourceText = '';
    const described = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    for (const id of described) {
      const node = document.getElementById(id);
      if (node && (node.getAttribute('role') === 'tooltip' || !tp.sourceEl)) {
        tp.sourceEl = node;
        tp.sourceId = id;
        const text = String(node.textContent || '').trim();
        if (text) sourceText = text;
        break;
      }
    }
    if (tp.sourceEl) {
      tp.sourceHidden = tp.sourceEl.hasAttribute('hidden') ? tp.sourceEl.getAttribute('hidden') : null;
      tp.sourceEl.setAttribute('hidden', '');
      this._quietTargets.add(tp.sourceEl);
    } else {
      const title = el.getAttribute('title');
      if (title && title.trim()) {
        tp.fromTitle = true;
        sourceText = title.trim();
        el.removeAttribute('title');
      }
    }
    tp.sourceText = sourceText;
    control.poolEl.setAttribute('data-water-state', 'hidden');
    this._on(el, 'pointerenter', (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      this._setTooltipShown(control, true, { source: 'pointer' });
    });
    this._on(el, 'pointerleave', (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (document.activeElement === el) return;
      this._setTooltipShown(control, false, { source: 'pointerleave' });
    });
    this._on(el, 'focus', () => this._setTooltipShown(control, true, { source: 'focus' }));
    this._on(el, 'blur', () => this._setTooltipShown(control, false, { source: 'blur' }));
    this._on(el, 'click', () => {
      if (!tp.shown) this._setTooltipShown(control, true, { source: 'click' });
    });
    this._on(el, 'keydown', (event) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        if (tp.shown) {
          event.preventDefault();
          this._setTooltipShown(control, false, { source: 'escape' });
        }
      }
    });
    this._on(
      window,
      'pointerdown',
      (event) => {
        if (this.state.destroyed || !tp.shown) return;
        const target = event.target;
        if (!target) return;
        if (target === el || (el.contains && el.contains(target))) return;
        if (tp.el && tp.el.contains(target)) return;
        this._setTooltipShown(control, false, { source: 'outside' });
      },
      { capture: true }
    );
    this._on(
      window,
      'scroll',
      () => {
        if (this.state.destroyed || !tp.shown) return;
        this._setTooltipShown(control, false, { source: 'scroll' });
      },
      { capture: true, passive: true }
    );
  }

  _ensureTooltipBubble(control) {
    const tp = control.tooltip;
    if (tp.el) return tp;
    const base = this._createPortalBase(control, 'bubble', 'tip', {
      role: 'tooltip',
      className: 'wf-tooltip',
    });
    const textEl = document.createElement('span');
    textEl.className = 'wf-tooltip__text';
    textEl.textContent = tp.sourceText;
    base.el.appendChild(textEl);
    tp.id = base.id;
    tp.el = base.el;
    tp.textEl = textEl;
    tp.pool = base.pool;
    tp.fillTarget = WF_TOOLTIP_FILL.bubble;
    tp.fillDisplay = WF_TOOLTIP_FILL.bubble;
    return tp;
  }

  _positionTooltip(control) {
    const tp = control.tooltip;
    if (!tp.el) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const triggerRect = control.poolEl.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    tp.el.style.maxWidth = `${Math.min(280, vw - margin * 2)}px`;
    tp.el.style.left = '0px';
    tp.el.style.top = '0px';
    const rect = tp.el.getBoundingClientRect();
    const width = rect.width || Math.min(220, vw - margin * 2);
    const height = rect.height || 36;
    let top = triggerRect.top - gap - height;
    if (top < margin) {
      top = triggerRect.bottom + gap;
      if (top + height > vh - margin) top = Math.max(margin, triggerRect.top - gap - height);
    }
    top = wfClamp(top, margin, Math.max(margin, vh - margin - height));
    let left = triggerRect.left + triggerRect.width / 2 - width / 2;
    left = wfClamp(left, margin, Math.max(margin, vw - margin - width));
    tp.el.style.left = `${Math.round(left)}px`;
    tp.el.style.top = `${Math.round(top)}px`;
  }

  _setTooltipShown(control, next, opts = {}) {
    const tp = control.tooltip;
    if (next === tp.shown) return;
    const source = tp.sourceId || (tp.fromTitle ? 'title' : null);
    if (next) {
      if (!tp.sourceText) return;
      this._ensureTooltipBubble(control);
      tp.shown = true;
      tp.el.setAttribute('data-water-open', '');
      control.el.setAttribute('data-water-state', 'shown');
      control.poolEl.setAttribute('data-water-state', 'shown');
      control.el.setAttribute('aria-describedby', tp.id);
      tp.presenceTarget = 1;
      tp.el.style.setProperty('--wf-fill', WF_TOOLTIP_FILL.bubble.toFixed(4));
      this._positionTooltip(control);
      tp.focusTarget = 0.5;
      tp.focusDisplay = 0.5;
      tp.current = 1;
      if (tp.pool) {
        tp.presenceDisplay = Math.min(tp.presenceDisplay || 0, 0.04);
        tp.pool.alpha = tp.presenceDisplay;
        tp.pool.current = 1;
        tp.pool.fill = WF_TOOLTIP_FILL.bubble;
        tp.pool.focus = 0.5;
        tp.pool.focusY = 0.5;
        tp.pool.flowPhase += 1.1;
        if (this.state.mode === 'webgl') {
          const rect = tp.el.getBoundingClientRect();
          if (rect.width > 10 && rect.height > 10) {
            tp.pool.sim.splash(0.5, 0.5, {
              amp: -0.68,
              sigmaPx: 10,
              ring: 0.22,
              ringRadiusPx: 15,
              poolW: rect.width,
              poolH: rect.height,
            });
          }
        }
      }
      control.current = 1;
      control.pool.flowPhase += 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.5, 9);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', { state: 'shown', open: true, source });
      void opts;
      return;
    }
    tp.shown = false;
    tp.presenceTarget = 0;
    if (tp.el) tp.el.removeAttribute('data-water-open');
    control.el.setAttribute('data-water-state', 'hidden');
    control.poolEl.setAttribute('data-water-state', 'hidden');
    if (tp.originalDescribedBy === null) control.el.removeAttribute('aria-describedby');
    else control.el.setAttribute('aria-describedby', tp.originalDescribedBy);
    tp.current = 0;
    if (tp.pool) {
      tp.pool.current = 0;
      if (this.state.mode !== 'webgl') tp.pool.alpha = 0;
    }
    control.current = 1;
    control.pool.flowPhase += 0.6;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.32, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'hidden', open: false, source });
  }

  /* ---- Badge — a small level-driven water pill ---- */

  _normalizeBadgeLevel(raw) {
    const value = String(raw == null ? '' : raw).trim().toLowerCase();
    return value === 'low' || value === 'high' ? value : 'mid';
  }

  _applyBadgeLevel(control, level, opts = {}) {
    const prev = control.badge ? control.badge.level : null;
    const percent = WF_BADGE_FILL[level] || WF_BADGE_FILL.mid;
    control.badge = { level, percent };
    control.el.setAttribute('data-water-state', level);
    control.poolEl.setAttribute('data-water-state', level);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (!opts.initial && prev !== level) {
      control.current = 1;
      control.surgeDir = prev && WF_BADGE_FILL[level] > WF_BADGE_FILL[prev] ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.46, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: level,
        level,
        percent,
      });
    }
  }

  _setupBadge(control) {
    const level = this._normalizeBadgeLevel(control.el.getAttribute('data-water-level'));
    control.badge = { level: null, percent: 0 };
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyBadgeLevel(control, level, { initial: true });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (this.state.destroyed) return;
        const next = this._normalizeBadgeLevel(control.el.getAttribute('data-water-level'));
        this._applyBadgeLevel(control, next, { source: 'attribute' });
      });
      observer.observe(control.el, { attributes: true, attributeFilter: ['data-water-level'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _setBadgeLevel(control, level, opts = {}) {
    if (control.el.getAttribute('data-water-level') !== level) {
      control.el.setAttribute('data-water-level', level);
    }
    this._applyBadgeLevel(control, level, opts);
  }

  /* ---- Card — a display-only rounded reading pool ---- */

  _setupCard(control) {
    control.fillTarget = WF_CARD_FILL;
    control.fillDisplay = WF_CARD_FILL;
    control.poolEl.style.setProperty('--wf-fill', WF_CARD_FILL.toFixed(4));
    control.el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.fill = WF_CARD_FILL;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
  }

  /* ---- Table — real table, row lens and accessible header sorting ---- */

  _setupTable(control) {
    const table = control.el;
    const tb = control.table;
    const label =
      (table.querySelector('caption') && String(table.querySelector('caption').textContent || '').trim()) ||
      (table.getAttribute('aria-label') || '').trim() ||
      'Data table';
    const scroller = document.createElement('div');
    scroller.className = 'wf-table__scroller';
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('tabindex', '0');
    scroller.setAttribute('aria-label', label);
    control.poolEl.appendChild(scroller);
    scroller.appendChild(table);
    tb.scrollerEl = scroller;
    tb.tbodyEl = table.tBodies && table.tBodies.length ? table.tBodies[0] : table.querySelector('tbody');
    tb.rows = tb.tbodyEl ? Array.from(tb.tbodyEl.rows || tb.tbodyEl.querySelectorAll('tr')) : [];
    tb.rowOriginalOrder = tb.rows.slice();
    tb.headers = Array.from(table.querySelectorAll('thead th'));
    tb.activeRow = -1;
    tb.focusTarget = 0.5;
    tb.focusDisplay = 0.5;
    control.fillTarget = WF_TABLE_FILL;
    control.fillDisplay = WF_TABLE_FILL;
    control.poolEl.style.setProperty('--wf-fill', WF_TABLE_FILL.toFixed(4));
    control.el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.fill = WF_TABLE_FILL;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    for (const th of tb.headers) {
      const btn = th.querySelector('button[data-water-sort], button[type="button"], button');
      const sortable = !!(btn && (btn.hasAttribute('data-water-sort') || th.hasAttribute('data-water-sort')));
      th._wfSort = sortable ? btn : null;
      th._wfSortOriginal = captureAttrs(th, ['aria-sort']);
      if (sortable && !th.hasAttribute('aria-sort')) th.setAttribute('aria-sort', 'none');
    }
    this._on(table, 'pointerover', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('tr') : null;
      if (!row || !tb.tbodyEl || !tb.tbodyEl.contains(row)) return;
      if (tb.rows.indexOf(row) < 0) return;
      this._setTableActiveRow(control, row);
    });
    this._on(table, 'focusin', (event) => {
      if (this.state.destroyed) return;
      const target = event.target;
      if (target && target.closest) {
        const btn = target.closest('button[data-water-sort], button[type="button"], button');
        if (btn && table.contains(btn) && btn.closest('thead')) {
          this._stampTableSortButton(control, btn, 0.7);
          return;
        }
        const row = target.closest('tr');
        if (row && tb.tbodyEl && tb.tbodyEl.contains(row) && tb.rows.indexOf(row) >= 0) {
          this._setTableActiveRow(control, row);
        }
      }
    });
    this._on(table, 'click', (event) => {
      if (this.state.destroyed) return;
      const btn = event.target && event.target.closest ? event.target.closest('button[data-water-sort], thead button[type="button"]') : null;
      if (!btn || !table.contains(btn)) return;
      this._toggleTableSort(control, btn);
    });
  }

  _setTableActiveRow(control, row) {
    const tb = control.table;
    const tbody = tb.tbodyEl;
    if (!tbody) return;
    const rows = Array.from(tbody.rows || tbody.querySelectorAll('tr'));
    const index = rows.indexOf(row);
    if (index < 0) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (poolRect.height >= 2) {
      const frac = wfClamp((rowRect.top + rowRect.height / 2 - poolRect.top) / poolRect.height, 0.05, 0.95);
      tb.focusTarget = frac;
      if (this.state.mode !== 'webgl') {
        tb.focusDisplay = frac;
        control.pool.focusY = frac;
      }
    }
    const changed = tb.activeRow !== index;
    tb.activeRow = index;
    if (changed) {
      control.current = Math.max(control.current, 0.42);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    }
  }

  _stampTableSortButton(control, btn, strength = 0.9) {
    const poolRect = control.poolEl.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (!(poolRect.width > 10 && poolRect.height > 10)) return;
    const u = wfClamp((btnRect.left + btnRect.width / 2 - poolRect.left) / poolRect.width, 0.05, 0.95);
    const v = wfClamp((btnRect.top + btnRect.height / 2 - poolRect.top) / poolRect.height, 0.05, 0.95);
    control.current = Math.max(control.current, strength);
    control.pool.flowPhase += 0.8;
    if (this.state.mode === 'webgl') {
      control.pool.sim.stamp(u, v, {
        amp: -0.55,
        sigmaPx: 9,
        ring: 0.2,
        ringRadiusPx: 14,
        prevFactor: 0.62,
        poolW: poolRect.width,
        poolH: poolRect.height,
      });
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _tableSortKey(row, colIndex, type) {
    const cell = row.cells ? row.cells[colIndex] : null;
    const text = cell ? String(cell.textContent || '').trim() : '';
    if (type === 'number') {
      const clean = text.replace(/,/g, '').replace(/[^0-9+\-.,eE]/g, '');
      const num = parseFloat(clean.replace(/,/g, ''));
      return Number.isFinite(num) ? num : NaN;
    }
    if (type === 'date') {
      const ts = Date.parse(text);
      return Number.isFinite(ts) ? ts : NaN;
    }
    return text;
  }

  _toggleTableSort(control, btn) {
    const tb = control.table;
    const table = control.el;
    const th = btn.closest('th');
    if (!th) return;
    const ths = tb.headers;
    const colIndex = ths.indexOf(th);
    if (colIndex < 0) return;
    const type = (btn.getAttribute('data-water-sort') || th.getAttribute('data-water-sort') || 'text').toLowerCase();
    const prev = th.getAttribute('aria-sort');
    const next = prev === 'ascending' ? 'descending' : 'ascending';
    for (const other of ths) {
      if (!other._wfSort) continue;
      other.setAttribute('aria-sort', other === th ? next : 'none');
    }
    const rows = tb.rows.slice();
    const origIndex = new Map(tb.rowOriginalOrder.map((row, i) => [row, i]));
    const keys = new Map();
    for (const row of rows) keys.set(row, this._tableSortKey(row, colIndex, type));
    const sorted = rows.slice().sort((a, b) => {
      const av = keys.get(a);
      const bv = keys.get(b);
      let cmp = 0;
      if (type === 'number' || type === 'date') {
        const aOk = Number.isFinite(av);
        const bOk = Number.isFinite(bv);
        if (aOk && bOk) cmp = av - bv;
        else if (aOk !== bOk) cmp = aOk ? -1 : 1;
        else cmp = String(av).localeCompare(String(bv));
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
      }
      if (cmp === 0) return origIndex.get(a) - origIndex.get(b);
      return next === 'descending' ? -cmp : cmp;
    });
    if (tb.tbodyEl) {
      for (const row of sorted) tb.tbodyEl.appendChild(row);
    }
    const label = String(btn.textContent || th.textContent || '').trim() || `Column ${colIndex + 1}`;
    tb.sortColumn = label;
    tb.sortDirection = next;
    tb.sortIndex = colIndex;
    table.setAttribute('data-water-state', 'sorted');
    control.poolEl.setAttribute('data-water-state', 'sorted');
    this._announce(`Sorted by ${label}, ${next}.`);
    this._stampTableSortButton(control, btn, 0.95);
    dispatchWaterEvent(table, 'waterflow:sort', {
      column: label,
      index: colIndex,
      direction: next,
      rows: sorted.length,
    });
  }

  /* ---- Combobox — editable input + datalist + water listbox portal ---- */

  _setupCombobox(control) {
    const el = control.el;
    const cb = control.combobox;
    cb.id = `wf-combobox-${this.id}-${control.id}`;
    const listId = el.getAttribute('list');
    if (listId) {
      const dl = document.getElementById(listId);
      if (dl) {
        const opts = Array.from(dl.querySelectorAll('option'));
        for (let i = 0; i < opts.length; i += 1) {
          const opt = opts[i];
          const value = String(opt.value !== undefined && opt.value !== null ? opt.value : opt.getAttribute('value') || '').trim();
          if (!value && !String(opt.textContent || '').trim()) continue;
          const label = String(opt.label || opt.textContent || '').trim() || value;
          cb.options.push({
            value,
            label,
            disabled: opt.hasAttribute('disabled') || opt.getAttribute('aria-disabled') === 'true',
            index: i,
          });
        }
      }
    }
    el.removeAttribute('list');
    el.setAttribute('role', 'combobox');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-controls', cb.id);
    el.setAttribute('aria-autocomplete', 'list');
    el.setAttribute('aria-haspopup', 'listbox');
    el.removeAttribute('aria-activedescendant');
    this._syncComboboxFromValue(control, { initial: true });
    this._on(el, 'input', () => this._onComboboxInput(control));
    this._on(el, 'focus', () => this._onComboboxFocus(control));
    this._on(el, 'blur', () => {
      control.comboboxState.focused = false;
    });
    this._on(el, 'keyup', () => {
      if (!this.state.destroyed) this._updateComboboxCaret(control);
    });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      if (!cb.open) this._openCombobox(control, { start: 'none' });
    });
    this._on(el, 'keydown', (event) => this._onComboboxKeyDown(control, event));
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncComboboxFromValue(control, { external: true });
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _comboboxPercent(control, value) {
    const el = control.el;
    if (!value) return WF_COMBOBOX_FILL.empty;
    const measured = this._fieldMeasureContext(el);
    if (measured) {
      const { ctx, cs } = measured;
      const contentWidth = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (contentWidth > 1) {
        try {
          const widest = ctx.measureText(String(value)).width;
          if (widest > 0) {
            return WF_COMBOBOX_FILL.empty + WF_COMBOBOX_FILL.span * wfClamp(widest / contentWidth, 0, 1);
          }
        } catch {
          /* fall back to length */
        }
      }
    }
    return WF_COMBOBOX_FILL.empty + WF_COMBOBOX_FILL.span * wfClamp(value.length / WF_COMBOBOX_FILL.fullLen, 0, 1);
  }

  _syncComboboxFromValue(control, opts = {}) {
    const el = control.el;
    const value = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const invalid = this._fieldInvalid(el);
    const percent = this._comboboxPercent(control, value);
    const caret = this._fieldCaretFraction(control);
    const prev = control.comboboxState || { focused: false };
    control.comboboxState = {
      value,
      length: value.length,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      caret,
      invalid,
      percent,
    };
    const state = invalid ? 'invalid' : value.length > 0 ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.combobox.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = caret;
    control.pool.focusY = 0.5;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    return state;
  }

  _updateComboboxCaret(control) {
    const s = control.comboboxState;
    if (!s) return;
    const caret = this._fieldCaretFraction(control);
    const moved = Math.abs(caret - s.caret) > 0.002;
    s.caret = caret;
    control.pool.focus = caret;
    control.combobox.focusDisplay = caret;
    if (moved && this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onComboboxFocus(control) {
    control.comboboxState.focused = true;
    const caret = this._fieldCaretFraction(control);
    control.comboboxState.caret = caret;
    control.pool.focus = caret;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onComboboxInput(control, opts = {}) {
    const el = control.el;
    const value = String(el.value == null ? '' : el.value);
    const prev = control.comboboxState || { value: '', length: 0, invalid: false };
    const prevValue = prev.value;
    const prevInvalid = !!prev.invalid;
    this._syncComboboxFromValue(control, { value, external: !!opts.external });
    const state = control.comboboxState;
    const changed = value !== prevValue || state.invalid !== prevInvalid;
    const cb = control.combobox;
    if (cb.open) {
      this._populateCombobox(control, value);
      if (!cb.optionEls.length) {
        this._closeCombobox(control);
      } else {
        this._renderComboboxActive(control);
        this._positionListPanel(control, cb, 140);
        this._syncComboboxGeometry(control, { initial: true });
      }
    }
    if (!changed && !opts.force) return;
    const growing = value.length >= (prev.length || 0);
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(state.caret, 0.5, {
          amp: growing ? -0.58 : 0.46,
          sigmaPx: 9,
          ring: 0.24,
          ringRadiusPx: 14,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    } else {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
      control.current = 0;
    }
    dispatchWaterEvent(el, 'waterflow:input', {
      value,
      length: state.length,
      percent: state.percent,
    });
  }

  _ensureComboboxPanel(control) {
    const cb = control.combobox;
    if (cb.el) return cb;
    const label = this._triggerLabel(control.el, 'Options');
    const base = this._createPortalBase(control, 'listbox', 'combobox', {
      id: cb.id,
      role: 'listbox',
      label,
      className: 'wf-combobox',
    });
    const listEl = document.createElement('div');
    listEl.className = 'wf-selectmenu__list';
    listEl.setAttribute('role', 'presentation');
    base.el.appendChild(listEl);
    cb.el = base.el;
    cb.listEl = listEl;
    cb.pool = base.pool;
    this._on(cb.el, 'mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    this._on(cb.el, 'pointermove', (event) => {
      if (this.state.destroyed || !cb.open || event.pointerType !== 'mouse') return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!row || !cb.el.contains(row)) return;
      if (row.getAttribute('aria-disabled') === 'true') return;
      const full = Number(row.getAttribute('data-index'));
      if (Number.isInteger(full) && full !== cb.activeIndex) {
        this._setComboboxActive(control, full, { scroll: false, fromPointer: true });
      }
    });
    this._on(cb.el, 'click', (event) => {
      if (this.state.destroyed || !cb.open) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-selectmenu__option') : null;
      if (!row || !cb.el.contains(row)) return;
      if (row.getAttribute('aria-disabled') === 'true') {
        event.preventDefault();
        return;
      }
      const full = Number(row.getAttribute('data-index'));
      if (Number.isInteger(full)) {
        event.preventDefault();
        this._commitComboboxOption(control, full);
      }
    });
    this._on(
      listEl,
      'scroll',
      () => {
        if (this.state.destroyed || !cb.open) return;
        this._syncComboboxGeometry(control);
      },
      { passive: true }
    );
    this._attachPortalOutsideClose(control, cb, control.el, () => {
      if (cb.open) this._closeCombobox(control);
    });
    return cb;
  }

  _comboboxMatches(control, query) {
    const q = String(query || '').trim().toLowerCase();
    const opts = control.combobox.options;
    if (!q) return opts.slice();
    return opts.filter((opt) => opt.value.toLowerCase().includes(q) || opt.label.toLowerCase().includes(q));
  }

  _populateCombobox(control, query) {
    const cb = control.combobox;
    if (!cb.listEl) return;
    const filtered = this._comboboxMatches(control, query);
    cb.query = String(query || '');
    while (cb.listEl.firstChild) cb.listEl.removeChild(cb.listEl.firstChild);
    cb.optionEls = [];
    for (let f = 0; f < filtered.length; f += 1) {
      const opt = filtered[f];
      const row = document.createElement('div');
      row.className = 'wf-selectmenu__option';
      row.id = `${cb.id}-opt-${opt.index}`;
      row.setAttribute('role', 'option');
      row.setAttribute('data-index', String(opt.index));
      row.setAttribute('data-value', opt.value);
      row.setAttribute('aria-selected', 'false');
      if (opt.disabled) row.setAttribute('aria-disabled', 'true');
      row.textContent = opt.label;
      cb.listEl.appendChild(row);
      cb.optionEls.push({ el: row, full: opt.index, entry: opt, disabled: opt.disabled, position: f });
    }
    const valid = cb.optionEls.some((item) => item.full === cb.activeIndex && !item.disabled);
    if (!valid) cb.activeIndex = -1;
  }

  _renderComboboxActive(control) {
    const cb = control.combobox;
    let activeRow = null;
    for (const item of cb.optionEls) {
      const active = item.full === cb.activeIndex;
      if (active) {
        item.el.setAttribute('data-active', '');
        activeRow = item.el;
      } else {
        item.el.removeAttribute('data-active');
      }
      item.el.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (activeRow && activeRow.id) control.el.setAttribute('aria-activedescendant', activeRow.id);
    else control.el.removeAttribute('aria-activedescendant');
  }

  _syncComboboxGeometry(control, opts = {}) {
    const cb = control.combobox;
    if (!cb.open || !cb.el || !cb.listEl) return;
    const menuRect = cb.el.getBoundingClientRect();
    const listRect = cb.listEl.getBoundingClientRect();
    const entry = cb.optionEls.find((item) => item.full === cb.activeIndex);
    let frac = 0.5;
    if (entry && menuRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      const top = Math.max(rowRect.top, listRect.top);
      const bottom = Math.min(rowRect.bottom, listRect.bottom);
      const center = bottom > top ? (top + bottom) / 2 : rowRect.top + rowRect.height / 2;
      frac = wfClamp((center - menuRect.top) / menuRect.height, 0.05, 0.95);
    }
    cb.focusTarget = frac;
    const count = cb.optionEls.length;
    if (entry && count > 0) {
      if (count <= 1) cb.fillTarget = 0.55;
      else cb.fillTarget = WF_SELECTMENU_FILL.base + WF_SELECTMENU_FILL.span * wfClamp(entry.position / (count - 1), 0, 1);
    } else {
      cb.fillTarget = WF_SELECTMENU_FILL.base;
    }
    cb.el.style.setProperty('--wf-fill', cb.fillTarget.toFixed(4));
    cb.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      cb.focusDisplay = frac;
      cb.fillDisplay = cb.fillTarget;
      if (cb.pool) {
        cb.pool.focus = frac;
        cb.pool.focusY = frac;
        cb.pool.fill = cb.fillTarget;
      }
    }
  }

  _openCombobox(control, opts = {}) {
    if (this.state.destroyed) return;
    const cb = control.combobox;
    if (cb.open) return;
    this._ensureComboboxPanel(control);
    cb.activeIndex = -1;
    const query = opts.query !== undefined ? opts.query : '';
    this._populateCombobox(control, query);
    if (!cb.optionEls.length) {
      control.el.setAttribute('aria-expanded', 'false');
      return;
    }
    const enabled = cb.optionEls.filter((item) => !item.disabled);
    let start = null;
    if (opts.start === 'first') start = enabled.length ? enabled[0] : null;
    else if (opts.start === 'last') start = enabled.length ? enabled[enabled.length - 1] : null;
    cb.activeIndex = start ? start.full : -1;
    cb.open = true;
    control.el.setAttribute('aria-expanded', 'true');
    control.el.setAttribute('aria-controls', cb.id);
    control.poolEl.setAttribute('data-water-open', '');
    if (cb.el) cb.el.setAttribute('data-water-open', '');
    this._renderComboboxActive(control);
    this._positionListPanel(control, cb, 140);
    this._syncComboboxGeometry(control, { initial: true });
    cb.current = 1;
    cb.surgeDir = 1;
    control.current = 1;
    control.surgeDir = 1;
    control.pool.flowPhase += 1.1;
    const pool = cb.pool;
    if (pool && cb.el) {
      pool.alpha = 1;
      pool.current = 1;
      pool.focus = cb.focusTarget;
      pool.fill = cb.fillTarget;
      pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        const rect = cb.el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pool.sim.splash(0.5, cb.focusTarget, {
            amp: -0.72,
            sigmaPx: 10,
            ring: 0.24,
            ringRadiusPx: 16,
            poolW: rect.width,
            poolH: rect.height,
          });
        }
      }
    }
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.46, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    void opts;
  }

  _closeCombobox(control) {
    const cb = control.combobox;
    if (!cb.open) return;
    cb.open = false;
    cb.activeIndex = -1;
    cb.query = '';
    control.poolEl.removeAttribute('data-water-open');
    control.el.setAttribute('aria-expanded', 'false');
    control.el.removeAttribute('aria-activedescendant');
    if (cb.el) {
      cb.el.removeAttribute('data-water-open');
      for (const item of cb.optionEls) {
        item.el.removeAttribute('data-active');
        item.el.setAttribute('aria-selected', 'false');
      }
    }
    cb.current = 0;
    if (cb.pool) {
      cb.pool.alpha = 0;
      cb.pool.current = 0;
      cb.pool.animating = false;
    }
    control.current = 1;
    control.pool.flowPhase += 0.6;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.32, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _setComboboxActive(control, full, opts = {}) {
    const cb = control.combobox;
    if (!cb.open) return;
    const entry = cb.optionEls.find((item) => item.full === full);
    if (!entry || entry.disabled) return;
    const prev = cb.activeIndex;
    if (full === prev && !opts.force) return;
    cb.activeIndex = full;
    this._renderComboboxActive(control);
    cb.surgeDir = prev < 0 || full > prev ? 1 : -1;
    if (opts.scroll !== false) this._scrollListPanelActive(control, cb);
    this._syncComboboxGeometry(control);
    cb.current = Math.max(cb.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = cb.pool;
    if (!pool) return;
    pool.current = cb.current;
    pool.alpha = 1;
    pool.flowPhase += cb.surgeDir * (opts.fromPointer ? 0.45 : 1.0);
    if (this.state.mode === 'webgl') {
      const rect = cb.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, cb.focusTarget, {
          amp: opts.fromPointer ? -0.34 : -0.6,
          sigmaPx: opts.fromPointer ? 9 : 10.5,
          ring: opts.fromPointer ? 0.12 : 0.2,
          ringRadiusPx: 15,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _moveComboboxActive(control, delta) {
    const cb = control.combobox;
    const entries = cb.optionEls;
    if (!entries.length) return;
    let pos = entries.findIndex((item) => item.full === cb.activeIndex);
    if (pos < 0) pos = delta > 0 ? -1 : entries.length;
    for (let next = pos + delta; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled) {
        this._setComboboxActive(control, entries[next].full);
        return;
      }
    }
    const wrapStart = delta > 0 ? 0 : entries.length - 1;
    for (let next = wrapStart; next >= 0 && next < entries.length; next += delta) {
      if (!entries[next].disabled && entries[next].full !== cb.activeIndex) {
        this._setComboboxActive(control, entries[next].full);
        return;
      }
    }
  }

  _comboboxEdge(control, dir) {
    const cb = control.combobox;
    const entries = cb.optionEls;
    for (let next = dir > 0 ? 0 : entries.length - 1; next >= 0 && next < entries.length; next += dir) {
      if (!entries[next].disabled) {
        this._setComboboxActive(control, entries[next].full);
        return;
      }
    }
  }

  _commitComboboxOption(control, full) {
    const cb = control.combobox;
    const entry = cb.options.find((opt) => opt.index === full);
    if (!entry || entry.disabled) return;
    const el = control.el;
    this._closeCombobox(control);
    el.value = entry.value;
    this._syncComboboxFromValue(control, { value: entry.value });
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch {
      /* events are best effort in old engines */
    }
    dispatchWaterEvent(el, 'waterflow:state', {
      state: 'selected',
      index: full,
      value: entry.value,
      label: entry.label,
    });
  }

  _commitComboboxActive(control) {
    const cb = control.combobox;
    if (!cb.open) return;
    if (cb.activeIndex >= 0) this._commitComboboxOption(control, cb.activeIndex);
    else this._closeCombobox(control);
  }

  _setComboboxValue(control, value) {
    this._closeCombobox(control);
    control.el.value = value;
    this._onComboboxInput(control, { force: true, external: true });
  }

  _onComboboxKeyDown(control, event) {
    if (this.state.destroyed) return;
    const cb = control.combobox;
    const key = event.key;
    const alt = event.altKey;
    const mod = event.ctrlKey || event.metaKey || alt;
    if (!cb.open) {
      if (key === 'ArrowDown') {
        event.preventDefault();
        this._openCombobox(control, { start: 'first' });
        return;
      }
      if (key === 'ArrowUp') {
        event.preventDefault();
        this._openCombobox(control, { start: 'last' });
        return;
      }
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this._moveComboboxActive(control, 1);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this._moveComboboxActive(control, -1);
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this._comboboxEdge(control, 1);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this._comboboxEdge(control, -1);
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      this._commitComboboxActive(control);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeCombobox(control);
      return;
    }
    if (key === 'Tab') {
      this._closeCombobox(control);
      return;
    }
    void mod;
  }

  _restoreControl(control) {
    const { el, parent, poolEl, labelEl } = control;
    if (control.kind === 'button') {
      if (labelEl) {
        labelEl.innerHTML = control.originalLabelHtml;
        if (control.generatedLabel) {
          while (labelEl.firstChild) el.insertBefore(labelEl.firstChild, labelEl);
          if (labelEl.parentNode) labelEl.parentNode.removeChild(labelEl);
        }
      }
    } else if (control.kind === 'toast') {
      if (control.toastTimer) window.clearTimeout(control.toastTimer);
      control.toastTimer = 0;
      this._clearToastArrival(control);
      el.textContent = control.originalText;
    } else if (control.kind === 'tabs') {
      for (const item of control.tabs) {
        if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
      }
      for (const entry of control.panelRestore) {
        if (!entry.el) continue;
        if (entry.hidden === null) entry.el.removeAttribute('hidden');
        else entry.el.setAttribute('hidden', entry.hidden);
      }
    } else if (control.kind === 'radios') {
      for (const item of control.radioList) {
        if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
      }
    } else if (control.kind === 'disclosure') {
      for (const entry of control.disclosurePanels) {
        if (!entry.el) continue;
        if (entry.hidden === null) entry.el.removeAttribute('hidden');
        else entry.el.setAttribute('hidden', entry.hidden);
      }
    } else if (control.kind === 'checkbox') {
      if (control.checkboxOriginal) {
        el.checked = !!control.checkboxOriginal.checked;
        el.indeterminate = !!control.checkboxOriginal.indeterminate;
      }
    } else if (control.kind === 'select') {
      const menu = control.selectMenu;
      if (menu) {
        if (menu.blurTimer) {
          window.clearTimeout(menu.blurTimer);
          menu.blurTimer = 0;
        }
        menu.open = false;
        if (menu.el && menu.el.parentNode) menu.el.parentNode.removeChild(menu.el);
        if (this.state.renderer && menu.pool) {
          try {
            this.state.renderer.removePool(menu.pool.name);
          } catch {
            /* the renderer may already be gone */
          }
        }
        menu.el = null;
        menu.listEl = null;
        menu.pool = null;
        menu.optionEls = [];
      }
      if (Number.isInteger(control.selectOriginalIndex)) el.selectedIndex = control.selectOriginalIndex;
    } else if (control.kind === 'toggle') {
      for (const item of control.toggleList) {
        if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
      }
    } else if (control.kind === 'menu') {
      const menu = control.menu;
      menu.open = false;
      if (menu.el && menu.el.parentNode) menu.el.parentNode.removeChild(menu.el);
      if (this.state.renderer && menu.pool) {
        try {
          this.state.renderer.removePool(menu.pool.name);
        } catch {
          /* renderer may already be gone */
        }
      }
      if (menu.sourceEl) {
        if (menu.sourceHidden === null) menu.sourceEl.removeAttribute('hidden');
        else menu.sourceEl.setAttribute('hidden', menu.sourceHidden);
        if (menu.sourceOriginalId === null && menu.sourceEl.hasAttribute('id')) {
          menu.sourceEl.removeAttribute('id');
        } else if (menu.sourceOriginalId !== null) {
          menu.sourceEl.setAttribute('id', menu.sourceOriginalId);
        }
      }
      menu.el = null;
      menu.listEl = null;
      menu.pool = null;
      menu.optionEls = [];
    } else if (control.kind === 'dialog') {
      const d = control.dialog;
      if (d.el) {
        if (d.el.open) {
          try {
            d.el.close();
          } catch {
            d.el.removeAttribute('open');
          }
        }
        if (d.wasOpen) d.el.setAttribute('open', '');
        else d.el.removeAttribute('open');
        if (d.generatedId) {
          if (d.originalId === null) d.el.removeAttribute('id');
          else d.el.setAttribute('id', d.originalId);
        } else if (d.originalId !== null) {
          d.el.setAttribute('id', d.originalId);
        }
        if (d.originalMarker === null) d.el.removeAttribute('data-water-dialog');
        else d.el.setAttribute('data-water-dialog', d.originalMarker);
        if (d.originalStyle === null) d.el.removeAttribute('style');
        else d.el.setAttribute('style', d.originalStyle);
      }
      d.open = false;
    } else if (control.kind === 'tooltip') {
      const tp = control.tooltip;
      tp.shown = false;
      if (tp.el && tp.el.parentNode) tp.el.parentNode.removeChild(tp.el);
      if (this.state.renderer && tp.pool) {
        try {
          this.state.renderer.removePool(tp.pool.name);
        } catch {
          /* renderer may already be gone */
        }
      }
      if (tp.sourceEl) {
        if (tp.sourceHidden === null) tp.sourceEl.removeAttribute('hidden');
        else tp.sourceEl.setAttribute('hidden', tp.sourceHidden);
      }
      tp.el = null;
      tp.textEl = null;
      tp.pool = null;
    } else if (control.kind === 'table') {
      const tb = control.table;
      if (tb.tbodyEl) {
        for (const row of tb.rowOriginalOrder) {
          try {
            tb.tbodyEl.appendChild(row);
          } catch {
            /* row may have been removed by page code */
          }
        }
      }
      for (const th of tb.headers) {
        if (th._wfSortOriginal) restoreAttrs(th, th._wfSortOriginal);
        try {
          delete th._wfSort;
          delete th._wfSortOriginal;
        } catch {
          /* ignore */
        }
      }
    } else if (control.kind === 'combobox') {
      const cb = control.combobox;
      cb.open = false;
      if (cb.el && cb.el.parentNode) cb.el.parentNode.removeChild(cb.el);
      if (this.state.renderer && cb.pool) {
        try {
          this.state.renderer.removePool(cb.pool.name);
        } catch {
          /* renderer may already be gone */
        }
      }
      cb.el = null;
      cb.listEl = null;
      cb.pool = null;
      cb.optionEls = [];
    }
    restoreAttrs(el, control.originalAttrs);
    if (control.originalStyle === null) el.removeAttribute('style');
    else el.setAttribute('style', control.originalStyle);
    if (poolEl.parentNode) {
      if (parent) parent.insertBefore(el, poolEl);
      poolEl.parentNode.removeChild(poolEl);
    }
  }

  _resolveControl(target) {
    let el = target;
    if (typeof target === 'string') el = this.root.querySelector(target);
    return this.controls.find((control) => control.el === el) || null;
  }

  _on(target, type, handler, opts) {
    const options = Object.assign({}, opts, { signal: this.abort.signal });
    target.addEventListener(type, handler, options);
    this.state.listeners += 1;
  }

  _wireEnvironment() {
    if (typeof MutationObserver === 'function') {
      this._themeObserver = new MutationObserver((records) => {
        if (this.state.destroyed) return;
        let rootChanged = false;
        const targets = new Set();
        for (const record of records) {
          if (record.attributeName !== 'data-water-theme') continue;
          if (record.target === this.root) rootChanged = true;
          else if (record.target && record.target.nodeType === 1) targets.add(record.target);
        }
        if (rootChanged) {
          this._refreshTheme('attribute', { recapture: true });
          return;
        }
        if (!targets.size) return;
        let any = false;
        for (const el of targets) {
          const control = this.controls.find((c) => c.el === el);
          if (!control) continue;
          const before = control.pool.theme ? wfThemeSignature(control.pool.theme) : '';
          this._applyControlTheme(control);
          const after = control.pool.theme ? wfThemeSignature(control.pool.theme) : '';
          if (after !== before) {
            any = true;
            this._emitTheme(control.el, control);
          }
        }
        if (any) this._renderThemeNow();
      });
      this._themeObserver.observe(this.root, {
        attributes: true,
        attributeFilter: ['data-water-theme'],
        subtree: true,
      });
      this.state.observers += 1;
    }
    if (typeof this.mq.addEventListener === 'function') {
      this.mq.addEventListener('change', this._onReducedMotionChange, { signal: this.abort.signal });
      this.state.listeners += 1;
    } else if (typeof this.mq.addListener === 'function') {
      this.mq.addListener(this._onReducedMotionChange);
      this._legacyMq = true;
    }
    this._on(document, 'visibilitychange', this._onVisibility);
    if (!this.options.observe) return;

    this._on(window, 'resize', this._onResize, { passive: true });
    this._on(window, 'orientationchange', this._onResize, { passive: true });
    this._on(window, 'scroll', this._onScroll, { passive: true, capture: true });

    if (typeof IntersectionObserver === 'function') {
      this._poolObserver = new IntersectionObserver(
        (entries) => this._handlePoolIntersections(entries),
        { rootMargin: '96px 0px' }
      );
      for (const control of this.controls) {
        if (control.poolEl) this._poolObserver.observe(control.poolEl);
      }
      this.state.observers += 1;
    }

    if (typeof ResizeObserver === 'function') {
      this._resizeObserver = new ResizeObserver(() => this._scheduleRefresh('resize'));
      this._resizeObserver.observe(this.root);
      this.state.observers += 1;
    }
    if (typeof MutationObserver === 'function') {
      this._mutationObserver = new MutationObserver((records) => {
        if (this.state.destroyed) return;
        for (const record of records) {
          if (record.type === 'attributes' && record.attributeName === 'data-water-theme') continue;
          if (
            record.type === 'attributes' &&
            record.attributeName === 'style' &&
            record.target === this.root &&
            (record.target.getAttribute('style') || '') === this._lastThemeStyleWrite
          ) {
            continue;
          }
          if (this._isRelevantMutation(record)) {
            this._scheduleRefresh('mutation');
            return;
          }
        }
      });
      this._mutationObserver.observe(this.root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
      });
      this.state.observers += 1;
    }
  }

  _isRelevantMutation(record) {
    if (this._isOwnUiNode(record.target)) return false;
    if (this._quietTargets && record.target && this._quietTargets.has(record.target)) return false;
    if (record.type === 'childList') {
      const nodes = [];
      for (const n of record.addedNodes) nodes.push(n);
      for (const n of record.removedNodes) nodes.push(n);
      if (nodes.length === 0) return false;
      return nodes.some((node) => {
        if (node.nodeType !== 1) return true;
        if (this._isOwnUiNode(node)) return false;
        if (node.closest && (node.closest('.wf-pool') || node.closest('[data-water-ui]'))) return false;
        return true;
      });
    }
    return true;
  }

  _isOwnUiNode(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || !el.closest) return false;
    return !!el.closest('[data-water-ui], .wf-canvas, .wf-pool');
  }

  /* ------------------------------------------------------------------------
     Layout / mode
     ------------------------------------------------------------------------ */

  _layoutSignature() {
    const r = this.root.getBoundingClientRect();
    return {
      x: wfRound(r.left + window.scrollX, 1),
      y: wfRound(r.top + window.scrollY, 1),
      w: wfRound(r.width, 1),
      h: wfRound(r.height, 1),
    };
  }

  _setMode(mode, reason) {
    this.state.mode = mode;
    this.state.reason = reason;
    if (mode === 'webgl') this._cancelButtonClock();
    if (this.canvas) this.canvas.dataset.mode = mode;
    for (const control of this.controls) {
      control.poolEl.setAttribute('data-water-mode', mode);
      for (const popup of this._controlPopups(control)) {
        popup.el.setAttribute('data-water-mode', mode);
      }
    }
    if (typeof this.options.onModeChange === 'function') {
      try {
        this.options.onModeChange({ mode, reason, instance: this });
      } catch (err) {
        window.setTimeout(() => {
          throw err;
        }, 0);
      }
    }
    dispatchWaterEvent(this.root, 'waterflow:mode', { mode, reason, instance: this });
  }

  _stopWater(reason, detail) {
    if (reason !== 'context-lost' && this._cancelContextRestore) {
      this._cancelContextRestore();
      this._cancelContextRestore = null;
    }
    this.state.lastFailure = detail ? `${reason}: ${detail.message || detail}` : reason;
    this.state.windowToken += 1;
    this.state.windowInFlight = false;
    this._cancelLoop();
    this.state.needsRender = false;
    this._setMode('css', reason);
    if (reason === 'context-lost') {
      this.state.needFreshCanvas = true;
      if (this.state.renderer) {
        try {
          this.state.renderer.dispose();
        } catch {
          /* context is already gone */
        }
        this.state.renderer = null;
      }
      // A lost context can come back (WEBGL_lose_context.restoreContext, GPU
      // reset): re-arm the water on the same canvas, then boot on a fresh one.
      const lostCanvas = this.canvas;
      if (lostCanvas && typeof lostCanvas.addEventListener === 'function') {
        if (this._cancelContextRestore) this._cancelContextRestore();
        const onRestored = () => {
          if (this._cancelContextRestore === cancel) this._cancelContextRestore = null;
          if (this.state.destroyed || this.state.mode === 'webgl') return;
          if (this.state.reason !== 'context-lost') return;
          void this._tryStartWater('context-restored');
        };
        const cancel = () => lostCanvas.removeEventListener('webglcontextrestored', onRestored, false);
        this._cancelContextRestore = cancel;
        lostCanvas.addEventListener('webglcontextrestored', onRestored, false);
      }
    }
    if (this._anyButtonBusy()) this._ensureLoop();
  }

  _acquireContext() {
    if (this.state.needFreshCanvas && this.canvas) {
      const fresh = this.canvas.cloneNode(false);
      this.canvas.replaceWith(fresh);
      fresh.dataset.mode = this.state.mode;
      this.canvas = fresh;
      this.state.needFreshCanvas = false;
    }
    if (!this.canvas) return null;
    try {
      return this.canvas.getContext('webgl2', WEBGL_CONTEXT_OPTIONS);
    } catch {
      return null;
    }
  }

  _registerPools() {
    if (!this.state.renderer) return;
    for (const control of this.controls) {
      if (!this.state.renderer.pools.has(control.pool.name)) this.state.renderer.addPool(control.pool);
      const popups = this._controlPopups(control);
      for (const popup of popups) {
        if (popup && popup.pool && !this.state.renderer.pools.has(popup.pool.name)) {
          this.state.renderer.addPool(popup.pool);
        }
      }
    }
  }

  async _tryStartWater(trigger = 'boot') {
    if (this.state.destroyed) return false;
    if (this._cancelContextRestore) {
      this._cancelContextRestore();
      this._cancelContextRestore = null;
    }
    const token = ++this.state.bootToken;
    this.state.windowToken += 1;
    this.state.windowInFlight = false;
    if (this.controls.length === 0) {
      this._setMode('css', 'no-controls');
      return false;
    }
    if (this.mq.matches) {
      this.state.reducedMotion = true;
      this._cancelLoop();
      this._setMode('css', 'reduced-motion');
      if (this._anyButtonBusy()) this._ensureLoop();
      return false;
    }
    this.state.reducedMotion = false;

    const gl = this._acquireContext();
    if (!gl) {
      this._stopWater('webgl2-unavailable');
      return false;
    }
    if (gl.isContextLost && gl.isContextLost()) {
      this.state.needFreshCanvas = true;
      const freshGl = this._acquireContext();
      if (!freshGl) {
        this._stopWater('webgl2-unavailable');
        return false;
      }
    }

    this._bootInFlight = true;
    try {
      const activeGl = this.canvas.getContext('webgl2');
      const dpr = Math.min(window.devicePixelRatio || 1, this.options.maxDpr);
      const maxSide = activeGl.getParameter(activeGl.MAX_TEXTURE_SIZE) || 4096;
      const viewport = this._viewportSize();
      const rootRect = this.root.getBoundingClientRect();
      const win = this._computeBackdropWindow(rootRect, rootRect.height, viewport, dpr, maxSide, 0) || {
        top: 0,
        height: Math.max(32, viewport.height),
      };
      const snapshot = await captureBackdrop(this.root, {
        scale: dpr,
        maxTextureSide: maxSide,
        maxPixels: WF_WINDOW_MAX_PIXELS,
        window: win,
      });
      if (token !== this.state.bootToken || this.state.destroyed) return false;
      if (this.mq.matches) {
        this.state.reducedMotion = true;
        this._cancelLoop();
        this._setMode('css', 'reduced-motion');
        if (this._anyButtonBusy()) this._ensureLoop();
        return false;
      }

      if (!this.state.renderer) {
        const renderer = new WaterRenderer(this.canvas, this.root, activeGl);
        renderer.onContextLost = () => this._stopWater('context-lost');
        renderer.init();
        this.state.renderer = renderer;
      }
      this._registerPools();
      this.state.renderer.setBackdrop(snapshot, dpr, viewport);
      this.state.snapshot = snapshot;
      this.state.lastViewport = { width: viewport.width, height: viewport.height };
      this.state.captures += 1;
      this.state.lastDpr = dpr;
      this.state.lastSignature = this._layoutSignature();
      this._positionCanvas();
      this._syncTabGeometryAll();
      this.state.lastFailure = null;
      this._setMode('webgl', 'ready');

      const now = performance.now();
      const animating = this._syncRendererUniforms(now, 0, false);
      this.state.renderer.render();
      this.state.needsRender = false;
      if (animating || this._anyButtonBusy()) this._ensureLoop();
      void trigger;
      return true;
    } catch (err) {
      if (this.state.destroyed) return false;
      // A superseded attempt that fails late must not tear down the state of
      // the newer attempt that replaced it.
      if (token !== this.state.bootToken) return false;
      const message = String((err && err.message) || err || '');
      const reason = /snapshot|timed out|tainted|measurable layout/i.test(message)
        ? 'capture-failed'
        : 'shader-failed';
      this._stopWater(reason, err);
      return false;
    } finally {
      if (token === this.state.bootToken) this._bootInFlight = false;
    }
  }

  /**
   * Pick the vertical slice of the root (root CSS px) to capture: always
   * covers the visible part of the root plus scroll head-room, sized so the
   * capture stays at the requested DPR within the texture limits.  `dir` > 0
   * biases the slice toward the scroll direction (down), < 0 toward up.
   */
  _computeBackdropWindow(rootRect, rootHeight, viewport, dpr, maxSide, dir) {
    const vh = viewport.height;
    const visibleTop = Math.max(0, -rootRect.top);
    const visibleBottom = Math.min(rootHeight, vh - rootRect.top);
    if (!(visibleBottom > visibleTop + 0.5)) return null;
    const visibleH = visibleBottom - visibleTop;
    const width = Math.max(1, rootRect.width);
    const scale = Math.max(1, dpr || 1);
    const margin = Math.max(140, Math.min(vh * 0.75, 640));
    const limit = Math.max(64, Math.min(maxSide || 4096, 4096));
    const budgetH = Math.min(limit / scale, WF_WINDOW_MAX_PIXELS / Math.max(1, width * scale * scale));
    const cap = Math.min(rootHeight, vh * 2.6, Math.max(visibleH, budgetH));
    const wanted = Math.max(visibleH + 2 * margin, vh * 1.5);
    const span = Math.max(visibleH, Math.min(wanted, cap));
    let top;
    if (span <= visibleH + 0.5) {
      top = visibleTop;
    } else if (dir > 0 || dir < 0) {
      const lead = Math.max(24, Math.min(vh * 0.2, (span - visibleH) * 0.3));
      top = dir > 0 ? visibleTop - lead : visibleBottom + lead - span;
    } else {
      top = (visibleTop + visibleBottom) / 2 - span / 2;
    }
    top = Math.max(0, Math.min(rootHeight - span, top));
    return { top: Math.round(top * 100) / 100, height: Math.round(span * 100) / 100 };
  }

  /** Recapture the backdrop window when the viewport approaches its edge. */
  _checkBackdropWindow() {
    if (this.state.destroyed || this.state.mode !== 'webgl' || this.state.windowInFlight) return;
    if (this.state.reducedMotion || this.mq.matches) return;
    const renderer = this.state.renderer;
    const snapshot = this.state.snapshot;
    if (!renderer || !snapshot || !snapshot.window) return;
    const vp = renderer.viewport || this._viewportSize();
    const rootRect = this.root.getBoundingClientRect();
    if (rootRect.bottom <= -40 || rootRect.top >= vp.height + 40) return;
    const rootH = rootRect.height;
    const visibleTop = Math.max(0, -rootRect.top);
    const visibleBottom = Math.min(rootH, vp.height - rootRect.top);
    if (!(visibleBottom > visibleTop + 0.5)) return;
    const winTop = snapshot.window.y;
    const winBottom = winTop + snapshot.window.height;
    const guard = Math.max(60, Math.min(120, vp.height * 0.14));
    // Proactive recapture only while the window can still grow; a window
    // already at the texture budget cap recaptures only once the visible band
    // actually leaves it.
    const rootW = Math.max(1, rootRect.width);
    const dprNow = Math.max(1, renderer.dpr || 1);
    const limit = Math.max(64, Math.min(renderer.maxTextureSide || 4096, 4096));
    const budgetH = Math.min(limit / dprNow, WF_WINDOW_MAX_PIXELS / Math.max(1, rootW * dprNow * dprNow));
    const visibleH = visibleBottom - visibleTop;
    const cap = Math.min(rootH, Math.min(vp.height * 2.6, Math.max(visibleH, budgetH)));
    const atCap = snapshot.window.height >= cap - 1.5;
    const above = visibleTop < winTop - 0.5 || (!atCap && winTop > 1 && visibleTop < winTop + guard);
    const below =
      visibleBottom > winBottom + 0.5 || (!atCap && winBottom < rootH - 1 && visibleBottom > winBottom - guard);
    if (above || below) void this._recaptureWindow('scroll');
  }

  /** Re-capture a fresh viewport-window slice and swap it into the renderer. */
  async _recaptureWindow(trigger) {
    if (this.state.destroyed || this.state.mode !== 'webgl' || this.state.windowInFlight) return false;
    if (this.state.reducedMotion || this.mq.matches) return false;
    const renderer = this.state.renderer;
    if (!renderer || !renderer.gl || !this.canvas) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, this.options.maxDpr);
    const rootRect = this.root.getBoundingClientRect();
    const rootHeight = rootRect.height;
    if (rootRect.width < 20 || rootHeight < 20) return false;
    const viewport = renderer.viewport || this._viewportSize();
    const liveVp = this._viewportSize();
    if (
      Math.abs(viewport.width - liveVp.width) > 0.5 ||
      Math.abs(viewport.height - liveVp.height) > 0.5
    ) {
      // The viewport changed since the last capture: let the layout refresh run.
      this._scheduleRefresh('resize');
      return false;
    }
    const maxSide = renderer.maxTextureSide || renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE) || 4096;
    const win = this._computeBackdropWindow(rootRect, rootHeight, viewport, dpr, maxSide, this._scrollDir);
    if (!win) return false;
    const token = ++this.state.windowToken;
    this.state.windowInFlight = true;
    let applied = false;
    try {
      const snapshot = await captureBackdrop(this.root, {
        scale: dpr,
        maxTextureSide: maxSide,
        maxPixels: WF_WINDOW_MAX_PIXELS,
        window: win,
      });
      if (
        token !== this.state.windowToken ||
        this.state.destroyed ||
        this.state.mode !== 'webgl' ||
        this.state.renderer !== renderer
      ) {
        return false;
      }
      renderer.setBackdrop(snapshot, dpr, viewport);
      this.state.snapshot = snapshot;
      this.state.lastViewport = { width: viewport.width, height: viewport.height };
      this.state.captures += 1;
      this.state.lastDpr = dpr;
      this.state.lastSignature = this._layoutSignature();
      this._positionCanvas();
      this._syncTabGeometryAll();
      this.state.needsRender = true;
      if (!document.hidden) this._ensureLoop();
      applied = true;
      void trigger;
      return true;
    } catch {
      // Keep the previous snapshot; the next scroll or refresh retries.
      return false;
    } finally {
      if (token === this.state.windowToken) this.state.windowInFlight = false;
      if (applied && !this.state.destroyed) {
        // If the page moved while the capture was in flight, the fresh window
        // may still need another slice.
        window.setTimeout(() => this._checkBackdropWindow(), 0);
      }
    }
  }

  _handlePoolIntersections(entries) {
    if (this.state.destroyed) return;
    let woke = false;
    for (const entry of entries) {
      const control = this.controls.find((c) => c.poolEl === entry.target);
      if (!control) continue;
      const was = control.inView !== false;
      const now = !!entry.isIntersecting;
      control.inView = now;
      if (now && !was) woke = true;
    }
    if (woke && this.state.mode === 'webgl' && !document.hidden) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _handleVisibilityChange() {
    if (this.state.destroyed) return;
    if (document.hidden) {
      // Pause the render loop and CSS button clock while the tab is hidden.
      this._cancelLoop();
      return;
    }
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this.state.loop.lastNow = 0;
      this._ensureLoop();
    } else if (this._anyButtonBusy()) {
      this._ensureLoop();
    }
  }

  _handleReducedMotionChange() {
    if (this.state.destroyed) return;
    this.state.reducedMotion = this.mq.matches;
    if (this.state.reducedMotion) {
      this._cancelLoop();
      this._setMode('css', 'reduced-motion');
      if (this._anyButtonBusy()) this._ensureLoop();
    } else if (this.state.reason === 'reduced-motion') {
      void this._tryStartWater('resume');
    }
  }

  _scheduleRefresh(reason) {
    if (this.state.destroyed || !this.options.observe) return;
    if (reason === 'mutation') this._pendingMutation = true;
    else this._pendingGeometry = true;
    window.clearTimeout(this._refreshTimer);
    this._refreshTimer = window.setTimeout(() => this._flushRefresh(), WF_REFRESH_DEBOUNCE_MS);
  }

  _flushRefresh() {
    this._refreshTimer = 0;
    if (this.state.destroyed) return;
    const hadMutation = this._pendingMutation || this._pendingGeometry;
    const mutation = this._pendingMutation;
    this._pendingMutation = false;
    this._pendingGeometry = false;

    const added = this._mountControls();
    this._syncTabGeometryAll();
    if (this.state.mode !== 'webgl') {
      if (added.length && this.controls.length > 0 && this.state.reason === 'no-controls') {
        this._setMode('css', 'booting');
        void this._tryStartWater('controls-added');
      } else if (added.length) {
        for (const control of added) control.poolEl.setAttribute('data-water-mode', this.state.mode);
      }
      return;
    }
    if (mutation || added.length) {
      void this._tryStartWater('dom-change');
      return;
    }
    if (!hadMutation || this._bootInFlight) return;
    const sig = this._layoutSignature();
    const dpr = Math.min(window.devicePixelRatio || 1, this.options.maxDpr);
    const changed =
      waterflowSignatureDiffers(sig, this.state.lastSignature) || Math.abs(dpr - this.state.lastDpr) >= 0.01;
    if (changed) {
      void this._tryStartWater('layout');
      return;
    }
    // Same root layout and DPR, but the viewport box itself may have changed
    // (mobile URL bar, height-only resize).  Resize the fixed canvas buffer in
    // place; the backdrop only recaptures if its slice no longer covers the
    // new viewport.
    const renderer = this.state.renderer;
    if (renderer && renderer.viewport) {
      const vp = this._viewportSize();
      if (
        Math.abs(vp.width - renderer.viewport.width) > 0.5 ||
        Math.abs(vp.height - renderer.viewport.height) > 0.5
      ) {
        renderer.resizeViewport(vp, dpr);
        this.state.lastDpr = dpr;
        this.state.lastViewport = { width: vp.width, height: vp.height };
        this._positionCanvas();
        this._syncTabGeometryAll();
        this.state.needsRender = true;
        if (!document.hidden) this._ensureLoop();
        this._checkBackdropWindow();
      }
    }
  }

  /* ------------------------------------------------------------------------
     Button state machine + labels
     ------------------------------------------------------------------------ */

  _setButtonLabel(control, text) {
    if (control.labelText === text) return;
    control.labelText = text;
    if (control.labelEl) control.labelEl.textContent = text;
  }

  _restoreIdleLabel(control) {
    if (control.labelEl) control.labelEl.innerHTML = control.originalLabelHtml;
    control.labelText = control.originalLabelText;
  }

  _setButtonDomState(control, next) {
    control.el.setAttribute('data-water-state', next);
    control.poolEl.setAttribute('data-water-state', next);
    if (next === 'idle') {
      control.el.setAttribute('aria-busy', 'false');
      control.el.removeAttribute('aria-disabled');
    } else if (next === 'loading') {
      control.el.setAttribute('aria-busy', 'true');
      control.el.setAttribute('aria-disabled', 'true');
    } else {
      control.el.setAttribute('aria-busy', 'false');
      control.el.setAttribute('aria-disabled', 'true');
    }
  }

  _announce(message) {
    if (!this.announcerEl) return;
    window.clearTimeout(this._announceTimer);
    this.announcerEl.textContent = '';
    this._announceTimer = window.setTimeout(() => {
      this._announceTimer = 0;
      if (!this.state.destroyed && this.announcerEl) this.announcerEl.textContent = message;
    }, 30);
  }

  _emitButtonState(control) {
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: control.state,
      progress: control.progress,
    });
  }

  _anyButtonBusy() {
    return this.controls.some((c) => c.kind === 'button' && c.state !== 'idle');
  }

  _onButtonClick(control, event) {
    if (control.state !== 'idle') return;
    const viaKeyboard = event.detail === 0;
    this._setButtonState(control, 'loading', { manual: false, viaKeyboard });
  }

  _setButtonState(control, next, opts = {}) {
    const now = performance.now();
    const pool = control.pool;
    if (next === 'loading') {
      control.state = 'loading';
      control.manual = !!opts.manual;
      control.loadStart = now;
      control.progress = 0;
      control.nextSlosh = now + 130;
      control.sloshToggle = 0;
      this.counters.presses += 1;
      this._setButtonDomState(control, 'loading');
      this._setButtonLabel(control, formatWaterLabel(this.options.labels.loading, 0));
      this._announce(this.options.announcements.loading);
      pool.fill = 0;
      pool.spillTime = -1;
      if (opts.viaKeyboard && this.state.mode === 'webgl') {
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width > 10) {
          pool.sim.splash(0.5, 0.5, { poolW: rect.width, poolH: rect.height });
          this.state.needsRender = true;
        }
      }
      this._ensureLoop();
      this._emitButtonState(control);
    } else if (next === 'success') {
      control.state = 'success';
      control.manual = !!opts.manual;
      control.successStart = now;
      control.progress = 1;
      this.counters.successes += 1;
      this._setButtonDomState(control, 'success');
      this._setButtonLabel(control, this.options.labels.success);
      this._announce(this.options.announcements.success);
      pool.spillTime = 0;
      pool.fill = 1;
      if (this.state.mode === 'webgl') {
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width > 10) {
          pool.sim.splash(0.3, 0.42, { amp: -0.85, sigmaPx: 11, ring: 0.3, ringRadiusPx: 21, poolW: rect.width, poolH: rect.height });
          pool.sim.splash(0.7, 0.58, { amp: -0.8, sigmaPx: 11, ring: 0.3, ringRadiusPx: 21, poolW: rect.width, poolH: rect.height });
          pool.sim.stamp(0.5, 0.22, { amp: 0.55, sigmaPx: 15, ring: 0.14, prevFactor: 0.75, poolW: rect.width, poolH: rect.height });
        }
        this.state.needsRender = true;
      }
      this._ensureLoop();
      this._emitButtonState(control);
    } else if (next === 'idle') {
      control.state = 'idle';
      control.manual = false;
      control.progress = 0;
      this._setButtonDomState(control, 'idle');
      this._restoreIdleLabel(control);
      pool.spillTime = -1;
      pool.fill = 0;
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
      this._emitButtonState(control);
    }
  }

  /* ------------------------------------------------------------------------
     Slider
     ------------------------------------------------------------------------ */

  _onSliderInput(control) {
    const el = control.el;
    const sl = control.slider;
    const next = parseFloat(el.value);
    if (!Number.isFinite(next)) return;
    const nextPercent = wfClamp((next - sl.min) / (sl.max - sl.min), 0, 1);
    const prevPercent = sl.percent;
    const dp = nextPercent - prevPercent;
    const prevValue = sl.value;
    sl.value = next;
    sl.percent = nextPercent;
    control.poolEl.style.setProperty('--p', nextPercent.toFixed(4));
    if (next !== prevValue) {
      dispatchWaterEvent(el, 'waterflow:input', { value: next, percent: nextPercent });
    }
    if (dp === 0) return;

    const dir = dp > 0 ? 1 : -1;
    sl.dir = dir;
    sl.current = wfClamp(sl.current + Math.abs(dp) * 9.5 + 0.12, 0, 1);

    const pool = control.pool;
    pool.current = sl.current;
    pool.flowPhase += dp * 14.0;

    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > WF_THUMB_PX + 8) {
        const thumbCenterU = (WF_THUMB_PX / 2 + nextPercent * (rect.width - WF_THUMB_PX)) / rect.width;
        const strength = wfClamp(Math.abs(dp) * 22 + 0.24, 0.24, 1.2);
        pool.sim.pushObstacle(thumbCenterU, dir, strength, {
          poolW: rect.width,
          poolH: rect.height,
          aheadPx: 28,
          behindPx: 20,
        });
        this.state.needsRender = true;
        this._ensureLoop();
      }
    }
  }

  /* ------------------------------------------------------------------------
     Pointer water interaction (wake + press ripple)
     ------------------------------------------------------------------------ */

  _localUV(el, clientX, clientY, clampInside) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    let u = (clientX - rect.left) / rect.width;
    let v = (clientY - rect.top) / rect.height;
    if (clampInside) {
      u = wfClamp(u, 0.03, 0.97);
      v = wfClamp(v, 0.08, 0.92);
    } else if (u < 0 || u > 1 || v < 0 || v > 1) {
      return null;
    }
    return { u, v, rect };
  }

  _attachPointer(control) {
    const pool = control.pool;
    const pointer = control.pointer;
    const poolEl = control.poolEl;

    this._on(poolEl, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (control.kind === 'button' && control.state !== 'idle') return;

      pointer.activeId = event.pointerId;
      pointer.lastHover = null;
      const loc = this._localUV(poolEl, event.clientX, event.clientY, true);
      pointer.lastActive = loc ? { u: loc.u, v: loc.v } : null;

      if (loc && this.state.mode === 'webgl') {
        pool.sim.splash(loc.u, loc.v, { poolW: loc.rect.width, poolH: loc.rect.height });
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });

    this._on(
      window,
      'pointermove',
      (event) => {
        if (pointer.activeId === event.pointerId) {
          const loc = this._localUV(poolEl, event.clientX, event.clientY, true);
          if (loc) {
            const last = pointer.lastActive;
            if (
              last &&
              (Math.abs(loc.u - last.u) > 0.0012 || Math.abs(loc.v - last.v) > 0.0012) &&
              this.state.mode === 'webgl'
            ) {
              pool.sim.wakeSegment(last.u, last.v, loc.u, loc.v, {
                poolW: loc.rect.width,
                poolH: loc.rect.height,
                amp: -0.17,
                sigmaPx: 9.5,
                ring: 0.07,
                ringRadiusPx: 15,
              });
              this.state.needsRender = true;
              this._ensureLoop();
            }
            pointer.lastActive = { u: loc.u, v: loc.v };
          }
          return;
        }

        // Mouse hover (no button pressed): leave a wake as the pointer crosses.
        if (event.pointerType === 'mouse' && event.buttons === 0) {
          const loc = this._localUV(poolEl, event.clientX, event.clientY, false);
          if (!loc) {
            pointer.lastHover = null;
            if (control.kind === 'button' && control.hoverTarget !== 0) {
              control.hoverTarget = 0;
              if (this.state.mode === 'webgl') this._ensureLoop();
            }
            return;
          }
          const isButton = control.kind === 'button';
          if (isButton) {
            // The button's water lens follows the pointer while it is inside.
            control.hoverTarget = 1;
            control.hoverU = loc.u;
            control.hoverV = loc.v;
            pool.hoverU = loc.u;
            pool.hoverV = loc.v;
            if (this.state.mode === 'webgl') {
              this.state.needsRender = true;
              this._ensureLoop();
            }
          }
          const last = pointer.lastHover;
          if (!last) {
            pointer.lastHover = { u: loc.u, v: loc.v };
            return;
          }
          const dx = (loc.u - last.u) * loc.rect.width;
          const dy = (loc.v - last.v) * loc.rect.height;
          if (Math.hypot(dx, dy) < 2.5) return;

          if (this.state.mode === 'webgl') {
            pool.sim.wakeSegment(
              last.u,
              last.v,
              loc.u,
              loc.v,
              isButton
                ? {
                    poolW: loc.rect.width,
                    poolH: loc.rect.height,
                    amp: -0.2,
                    sigmaPx: 10.5,
                    ring: 0.14,
                    ringRadiusPx: 18,
                  }
                : {
                    poolW: loc.rect.width,
                    poolH: loc.rect.height,
                    amp: -0.105,
                    sigmaPx: 9,
                    ring: 0.06,
                    ringRadiusPx: 14,
                  }
            );
            this.state.needsRender = true;
            this._ensureLoop();
          }
          if (control.kind === 'slider') {
            const sl = control.slider;
            sl.dir = loc.u >= last.u ? 1 : -1;
            sl.current = wfClamp(sl.current + 0.055, 0, 1);
            pool.current = sl.current;
          }
          pointer.lastHover = { u: loc.u, v: loc.v };
        }
      },
      { passive: true }
    );

    const endPointer = (event) => {
      if (pointer.activeId === event.pointerId) {
        pointer.activeId = null;
        pointer.lastActive = null;
      }
    };
    this._on(window, 'pointerup', endPointer, { passive: true });
    this._on(window, 'pointercancel', endPointer, { passive: true });
    if (control.kind === 'button') {
      this._on(poolEl, 'pointerenter', (event) => {
        if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
        const loc = this._localUV(poolEl, event.clientX, event.clientY, true);
        control.hoverTarget = 1;
        if (loc) {
          control.hoverU = loc.u;
          control.hoverV = loc.v;
          pool.hoverU = loc.u;
          pool.hoverV = loc.v;
          if (this.state.mode === 'webgl') {
            // Landing meniscus: a domed ring under the pointer plus a softer
            // trailing swell, so entering the button reads as water parting.
            pool.sim.stamp(loc.u, loc.v, {
              amp: -0.5,
              sigmaPx: 11,
              ring: 0.24,
              ringRadiusPx: 17,
              prevFactor: 0.6,
              poolW: loc.rect.width,
              poolH: loc.rect.height,
            });
            pool.sim.stamp(
              wfClamp(loc.u * 0.86 + 0.07, 0.08, 0.92),
              wfClamp(loc.v + 0.12, 0.12, 0.88),
              {
                amp: 0.18,
                sigmaPx: 8,
                ring: 0.08,
                ringRadiusPx: 12,
                prevFactor: 0.8,
                poolW: loc.rect.width,
                poolH: loc.rect.height,
              }
            );
          }
        }
        if (this.state.mode === 'webgl') {
          this.state.needsRender = true;
          this._ensureLoop();
        }
      });
    }
    this._on(poolEl, 'pointerleave', () => {
      if (pointer.activeId === null) pointer.lastHover = null;
      if (control.kind === 'button' && control.hoverTarget !== 0) {
        control.hoverTarget = 0;
        if (this.state.mode === 'webgl') this._ensureLoop();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Render loop (single rAF, stops completely when the water is still)
     ------------------------------------------------------------------------ */

  _syncRendererUniforms(now, dt, advanceTime) {
    let anyAnimating = false;
    const successMs = this.options.successMs;
    for (const control of this.controls) {
      const pool = control.pool;
      if (control.kind === 'button') {
        if (advanceTime && dt > 0) {
          control.hover = wfApproach(control.hover, control.hoverTarget, 9, dt);
          if (Math.abs(control.hover - control.hoverTarget) < 0.004) control.hover = control.hoverTarget;
        }
        const hoverBusy = Math.abs(control.hover - control.hoverTarget) > 0.002;
        pool.hover = control.hover;
        pool.hoverU = control.hoverU;
        pool.hoverV = control.hoverV;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = 1;
        if (control.state === 'loading') {
          pool.fill = wfClamp(control.progress, 0, 1);
          pool.spillTime = -1;
          pool.animating = !control.manual || control.progress < 1 || !pool.sim.still || hoverBusy;
        } else if (control.state === 'success') {
          const sec = Math.max(0, (now - control.successStart) / 1000);
          pool.spillTime = sec < SPILL_DURATION ? sec : -1;
          const drain = wfClamp(sec / (successMs / 1000), 0, 1);
          pool.fill = Math.max(0, 1 - drain * 1.05);
          pool.animating =
            !control.manual ||
            now - control.successStart < successMs ||
            pool.spillTime >= 0 ||
            !pool.sim.still ||
            hoverBusy;
        } else {
          pool.fill = 0;
          pool.spillTime = -1;
          pool.animating = !pool.sim.still || hoverBusy;
        }
      } else if (control.kind === 'slider') {
        pool.current = control.slider.current;
        pool.fill = 0;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.animating = !pool.sim.still || control.slider.current > 0;
      } else if (control.kind === 'switch') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 11, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'tabs') {
        if (advanceTime && dt > 0) {
          control.current *= Math.exp(-dt * 2.2);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = 0;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.animating = !pool.sim.still || control.current > 0.012;
      } else if (control.kind === 'progress') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 6.5, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = 0;
        pool.focus = 0;
        pool.alpha = 1;
        pool.indeterminate = !!control.progressState.indeterminate;
        pool.animating =
          !pool.sim.still ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          !!control.progressState.indeterminate;
      } else if (control.kind === 'toast') {
        if (advanceTime && dt > 0) {
          control.presenceDisplay = wfApproach(control.presenceDisplay, control.presenceTarget, 14, dt);
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 12, dt);
          control.current *= Math.exp(-dt * 2.6);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = control.presenceDisplay;
        const gone =
          control.presenceTarget <= 0.001 &&
          control.presenceDisplay <= 0.002 &&
          Math.abs(control.fillDisplay - control.fillTarget) <= 0.002;
        pool.animating = gone
          ? false
          : !pool.sim.still ||
            control.current > 0.012 ||
            Math.abs(control.presenceDisplay - control.presenceTarget) > 0.002 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'field') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.fieldState.caret;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'disclosure') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 10, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'radios') {
        if (advanceTime && dt > 0) {
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012;
      } else if (control.kind === 'meter') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 6.5, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = 0;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = WF_METER_ZONE_INDEX[control.meterState.zone] || 0;
        pool.animating =
          !pool.sim.still || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'checkbox') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 10, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'select') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 7.5, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
        const menu = control.selectMenu;
        if (menu && menu.pool) {
          const mp = menu.pool;
          if (menu.open) {
            if (advanceTime && dt > 0) {
              menu.focusDisplay = wfApproach(menu.focusDisplay, menu.focusTarget, 15, dt);
              menu.fillDisplay = wfApproach(menu.fillDisplay, menu.fillTarget, 9, dt);
              menu.current *= Math.exp(-dt * 2.3);
              if (menu.current < 0.012) menu.current = 0;
            }
            mp.focus = menu.focusDisplay;
            mp.fill = menu.fillDisplay;
            mp.current = menu.current;
            mp.alpha = 1;
            mp.indeterminate = false;
            mp.zone = 0;
            mp.animating =
              !mp.sim.still ||
              menu.current > 0.012 ||
              Math.abs(menu.focusDisplay - menu.focusTarget) > 0.002 ||
              Math.abs(menu.fillDisplay - menu.fillTarget) > 0.002;
          } else {
            mp.focus = menu.focusDisplay;
            mp.fill = menu.fillDisplay;
            mp.current = 0;
            mp.alpha = 0;
            mp.animating = false;
            mp.energy = 0;
          }
          if (mp.animating) anyAnimating = true;
          if (advanceTime && dt > 0 && mp.animating) mp.time += dt;
          mp.energy = Math.min(1, Math.sqrt(Math.max(0, mp.sim.energy)) * 5.0 + (mp.animating ? 0.12 : 0));
        }
      } else if (control.kind === 'toggle') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'textarea') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.textareaState.caretX;
        pool.focusY = control.textareaState.caretY;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'menu') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'dialog') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'tooltip') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'badge') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 10, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'card') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.2);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'table') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
          control.table.focusDisplay = wfApproach(control.table.focusDisplay, control.table.focusTarget, 11, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = control.table.focusDisplay;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          Math.abs(control.table.focusDisplay - control.table.focusTarget) > 0.002;
      } else if (control.kind === 'combobox') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.comboboxState.caret;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      }
      if (control.kind === 'menu' && control.menu.pool) {
        if (this._syncPortalPool(control, control.menu, 'menu', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'tooltip' && control.tooltip.pool) {
        if (this._syncPortalPool(control, control.tooltip, 'tooltip', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'combobox' && control.combobox.pool) {
        if (this._syncPortalPool(control, control.combobox, 'combobox', dt, advanceTime)) anyAnimating = true;
      }
      if (pool.animating) anyAnimating = true;
      if (advanceTime && dt > 0 && pool.animating) pool.time += dt;
      pool.energy = Math.min(1, Math.sqrt(Math.max(0, pool.sim.energy)) * 5.0 + (pool.animating ? 0.12 : 0));
    }
    return anyAnimating;
  }

  _syncPortalPool(control, popup, type, dt, advanceTime) {
    const mp = popup.pool;
    if (!mp) return false;
    const visible = type === 'tooltip' ? !!popup.shown : !!popup.open;
    let anim = false;
    if (visible) {
      if (advanceTime && dt > 0) {
        popup.focusDisplay = wfApproach(popup.focusDisplay, popup.focusTarget, 15, dt);
        popup.fillDisplay = wfApproach(popup.fillDisplay, popup.fillTarget, 9, dt);
        popup.current *= Math.exp(-dt * 2.3);
        if (popup.current < 0.012) popup.current = 0;
        if (type === 'tooltip') {
          popup.presenceDisplay = wfApproach(popup.presenceDisplay, 1, 12, dt);
        }
      }
      mp.focus = popup.focusDisplay;
      mp.focusY = popup.focusDisplay;
      mp.fill = popup.fillDisplay;
      mp.current = popup.current;
      mp.alpha = type === 'tooltip' ? popup.presenceDisplay : 1;
      mp.indeterminate = false;
      mp.zone = 0;
      anim =
        !mp.sim.still ||
        popup.current > 0.012 ||
        Math.abs(popup.focusDisplay - popup.focusTarget) > 0.002 ||
        Math.abs(popup.fillDisplay - popup.fillTarget) > 0.002 ||
        (type === 'tooltip' && popup.presenceDisplay < 0.998);
    } else {
      mp.focus = popup.focusDisplay;
      mp.focusY = popup.focusDisplay;
      mp.fill = popup.fillDisplay;
      mp.current = 0;
      mp.indeterminate = false;
      mp.zone = 0;
      if (type === 'tooltip') {
        if (advanceTime && dt > 0) {
          popup.presenceDisplay = wfApproach(popup.presenceDisplay, 0, 12, dt);
        }
        mp.alpha = popup.presenceDisplay;
        anim = popup.presenceDisplay > 0.002;
      } else {
        mp.alpha = 0;
        anim = false;
      }
    }
    mp.animating = anim;
    if (anim && advanceTime && dt > 0) mp.time += dt;
    mp.energy = Math.min(1, Math.sqrt(Math.max(0, mp.sim.energy)) * 5.0 + (anim ? 0.12 : 0));
    return anim;
  }

  _ensureLoop() {
    if (this.state.destroyed || document.hidden) return;
    if (this.state.mode !== 'webgl') {
      if (this._anyButtonBusy()) this._ensureButtonClock();
      return;
    }
    if (this.state.loop.rafId || this.state.loop.inFrame) return;
    this.state.loop.lastNow = 0;
    this.state.fps.lastNow = 0;
    this.state.fps.ema = 0;
    this.state.loop.rafId = requestAnimationFrame(this._frameBound);
  }

  _cancelLoop() {
    if (this.state.loop.rafId) cancelAnimationFrame(this.state.loop.rafId);
    this.state.loop.rafId = 0;
    this.state.loop.running = false;
    this.state.loop.lastNow = 0;
    this.state.fps.lastNow = 0;
    this._cancelButtonClock();
  }

  _ensureButtonClock() {
    const clock = this.state.clock;
    if (clock.timer || clock.running || this.state.destroyed) return;
    clock.running = true;
    clock.timer = window.setTimeout(() => this._clockTick(), WF_BUTTON_CLOCK_MS);
  }

  _cancelButtonClock() {
    const clock = this.state.clock;
    if (clock.timer) window.clearTimeout(clock.timer);
    clock.timer = 0;
    clock.running = false;
  }

  _clockTick() {
    const clock = this.state.clock;
    clock.timer = 0;
    if (this.state.destroyed || this.state.mode === 'webgl' || document.hidden) {
      clock.running = false;
      return;
    }
    const active = this._stepCssButtons(performance.now());
    if (active && this.state.mode !== 'webgl' && !this.state.destroyed) {
      clock.timer = window.setTimeout(() => this._clockTick(), WF_BUTTON_CLOCK_MS);
    } else {
      clock.running = false;
    }
  }

  _stepCssButtons(now) {
    const labels = this.options.labels;
    const successMs = this.options.successMs;
    let active = false;
    for (const control of this.controls) {
      if (control.kind !== 'button') continue;
      if (control.state === 'loading') {
        const elapsed = now - control.loadStart;
        const p = wfClamp(elapsed / this.options.loadingMs, 0, 1);
        control.progress = p;
        this._setButtonLabel(control, formatWaterLabel(labels.loading, Math.round(p * 100)));
        if (!control.manual || p < 1) active = true;
        if (!control.manual && p >= 1) {
          this._setButtonState(control, 'success', { manual: false, insideFrame: true });
          active = true;
        }
      } else if (control.state === 'success') {
        if (!control.manual) {
          if (now - control.successStart >= successMs) {
            this._setButtonState(control, 'idle', { manual: false, insideFrame: true });
          } else {
            active = true;
          }
        }
      }
    }
    return active;
  }

  _frame(now) {
    this.state.loop.rafId = 0;
    if (document.hidden) {
      // A frame landed just as the tab was hidden: stop cold and keep the
      // dirty flag so the next visible frame redraws.
      this.state.loop.running = false;
      this.state.loop.inFrame = false;
      this.state.loop.lastNow = 0;
      this.state.fps.lastNow = 0;
      this.state.needsRender = true;
      return;
    }
    this.state.loop.inFrame = true;
    const last = this.state.loop.lastNow || now;
    let dt = (now - last) / 1000;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.05);
    this.state.loop.lastNow = now;
    this.state.loop.running = true;

    let active = false;
    const modeWebgl = this.state.mode === 'webgl';
    const labels = this.options.labels;
    const successMs = this.options.successMs;

    for (const control of this.controls) {
      const pool = control.pool;
      const visible = control.inView !== false;
      if (control.kind === 'button') {
        if (control.state === 'loading') {
          const elapsed = now - control.loadStart;
          const p = wfClamp(elapsed / this.options.loadingMs, 0, 1);
          control.progress = p;
          this._setButtonLabel(control, formatWaterLabel(labels.loading, Math.round(p * 100)));
          if (!control.manual || p < 1) active = true;

          if (modeWebgl) {
            pool.fill = p;
            if (visible && now >= control.nextSlosh) {
              control.nextSlosh = now + 235;
              if (!control.manual || p < 1) {
                control.sloshToggle = 1 - control.sloshToggle;
                const rect = control.poolEl.getBoundingClientRect();
                if (rect.width > 10) {
                  pool.sim.stamp(control.sloshToggle ? 0.3 : 0.7, 0.76, {
                    amp: -0.34,
                    sigmaPx: 10.5,
                    ring: 0.2,
                    ringRadiusPx: 17,
                    prevFactor: 0.6,
                    poolW: rect.width,
                    poolH: rect.height,
                  });
                  this.state.needsRender = true;
                }
              }
            }
          }

          if (!control.manual && p >= 1) {
            this._setButtonState(control, 'success', { manual: false, insideFrame: true });
            active = true;
          }
        } else if (control.state === 'success') {
          const elapsedMs = now - control.successStart;
          if (control.manual) {
            if (elapsedMs < successMs || pool.spillTime >= 0 || (visible && !pool.sim.still)) active = true;
          } else {
            active = true;
          }
          if (modeWebgl && visible) {
            const sec = Math.max(0, elapsedMs / 1000);
            pool.spillTime = sec < SPILL_DURATION ? sec : -1;
            pool.fill = Math.max(0, 1 - wfClamp(sec / (successMs / 1000), 0, 1) * 1.05);
            this.state.needsRender = true;
          }
          if (!control.manual && elapsedMs >= successMs) {
            this._setButtonState(control, 'idle', { manual: false, insideFrame: true });
          }
        }
        if (modeWebgl && visible && Math.abs(control.hover - control.hoverTarget) > 0.002) {
          active = true;
          this.state.needsRender = true;
        }
      } else if (modeWebgl && !visible) {
        // Offscreen pools freeze: no wave steps, no decay, no redraw until
        // IntersectionObserver reports them back in view. State-driven fill
        // still snaps to its target so debug() reports the real level and the
        // first visible frame already shows it; nothing is simulated or drawn.
        if (typeof control.fillTarget === 'number' && typeof control.fillDisplay === 'number') {
          control.fillDisplay = control.fillTarget;
          pool.fill = control.fillTarget;
        }
        if (typeof control.presenceTarget === 'number' && typeof control.presenceDisplay === 'number') {
          control.presenceDisplay = control.presenceTarget;
          pool.alpha = control.presenceTarget;
        }
        control.current = 0;
        pool.current = 0;
        continue;
      } else if (control.kind === 'slider') {
        const sl = control.slider;
        if (modeWebgl) {
          if (sl.current > 0.012) {
            pool.flowPhase += sl.dir * (1.8 + 3.2 * sl.current) * dt;
            sl.current *= Math.exp(-dt * 1.75);
            if (sl.current < 0.012) sl.current = 0;
            active = true;
            this.state.needsRender = true;
          }
          pool.current = sl.current;
        }
      } else if (modeWebgl) {
        if (control.kind === 'switch') {
          if (control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002) {
            if (control.current > 0.012) pool.flowPhase += control.surgeDir * (1.6 + 2.6 * control.current) * dt;
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'tabs') {
          if (control.current > 0.012) {
            pool.flowPhase += control.surgeDir * (1.4 + 2.4 * control.current) * dt;
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'progress') {
          const ps = control.progressState;
          if (ps.indeterminate) {
            pool.flowPhase += dt * 2.0;
            if (now >= control.nextSlosh) {
              control.nextSlosh = now + 520;
              control.sloshToggle = 1 - control.sloshToggle;
              const rect = control.poolEl.getBoundingClientRect();
              if (rect.width > 10) {
                pool.sim.stamp(control.sloshToggle ? 0.3 : 0.7, 0.5, {
                  amp: -0.22,
                  sigmaPx: 9,
                  ring: 0.14,
                  ringRadiusPx: 14,
                  prevFactor: 0.7,
                  poolW: rect.width,
                  poolH: rect.height,
                });
                this.state.needsRender = true;
              }
            }
            active = true;
            this.state.needsRender = true;
          } else if (
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
            control.current > 0.012
          ) {
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'toast') {
          const settling =
            control.presenceTarget > 0.5 ||
            control.presenceDisplay > 0.002 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
          if (
            settling &&
            (control.current > 0.012 ||
              Math.abs(control.presenceDisplay - control.presenceTarget) > 0.002 ||
              Math.abs(control.fillDisplay - control.fillTarget) > 0.002)
          ) {
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'field') {
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (0.9 + 1.7 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'disclosure') {
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (1.4 + 2.2 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'radios') {
          if (control.current > 0.012) {
            pool.flowPhase += control.surgeDir * (1.4 + 2.3 * control.current) * dt;
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'meter') {
          if (
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
            control.current > 0.012
          ) {
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'checkbox') {
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (1.0 + 1.8 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
        } else if (control.kind === 'select') {
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (1.4 + 2.2 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
          const menu = control.selectMenu;
          if (menu && menu.open && menu.pool) {
            const mp = menu.pool;
            if (
              mp.current > 0.012 ||
              Math.abs(menu.focusDisplay - menu.focusTarget) > 0.002 ||
              Math.abs(menu.fillDisplay - menu.fillTarget) > 0.002 ||
              !mp.sim.still
            ) {
              if (mp.current > 0.012) {
                mp.flowPhase += menu.surgeDir * (1.2 + 1.8 * mp.current) * dt;
              }
              active = true;
              this.state.needsRender = true;
            }
          }
        } else if (control.kind === 'toggle') {
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (1.4 + 2.3 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
        } else if (
          control.kind === 'textarea' ||
          control.kind === 'menu' ||
          control.kind === 'dialog' ||
          control.kind === 'tooltip' ||
          control.kind === 'badge' ||
          control.kind === 'card' ||
          control.kind === 'table' ||
          control.kind === 'combobox'
        ) {
          let settling = false;
          if (control.kind === 'table') {
            settling = Math.abs(control.table.focusDisplay - control.table.focusTarget) > 0.002;
          }
          if (control.kind === 'menu' && control.menu.open && control.menu.pool) {
            const p = control.menu;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'combobox' && control.combobox.open && control.combobox.pool) {
            const p = control.combobox;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'tooltip' && control.tooltip.pool) {
            const p = control.tooltip;
            settling = settling ||
              (p.shown && (p.presenceDisplay < 0.998 || p.current > 0.012 || !p.pool.sim.still)) ||
              (!p.shown && (p.presenceDisplay > 0.002 || p.pool.alpha > 0.002));
          }
          if (
            control.current > 0.012 ||
            Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
            settling
          ) {
            if (control.current > 0.012) {
              pool.flowPhase += control.surgeDir * (1.1 + 1.9 * control.current) * dt;
            }
            active = true;
            this.state.needsRender = true;
          }
        }
      }
    }

    if (modeWebgl) {
      this._checkBackdropWindow();
      for (const control of this.controls) {
        const pool = control.pool;
        const visible = control.inView !== false;
        if (visible && !pool.sim.still) {
          active = true;
          pool.sim.tick(dt);
          this.state.needsRender = true;
        }
        const menu = control.kind === 'select' ? control.selectMenu : null;
        if (visible && menu && menu.open && menu.pool && !menu.pool.sim.still) {
          active = true;
          menu.pool.sim.tick(dt);
          this.state.needsRender = true;
        }
        if (visible && control.kind === 'menu' && control.menu.open && control.menu.pool && !control.menu.pool.sim.still) {
          active = true;
          control.menu.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'combobox' && control.combobox.open && control.combobox.pool && !control.combobox.pool.sim.still) {
          active = true;
          control.combobox.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (
          visible &&
          control.kind === 'tooltip' &&
          control.tooltip.pool &&
          (control.tooltip.shown || control.tooltip.pool.alpha > 0.002) &&
          !control.tooltip.pool.sim.still
        ) {
          active = true;
          control.tooltip.pool.sim.tick(dt);
          this.state.needsRender = true;
        }
      }
    }

    if (modeWebgl && (active || this.state.needsRender)) {
      this._syncRendererUniforms(now, dt, true);
      this.state.renderer.render();
      this.state.needsRender = false;
    }

    if (active) {
      const interval = now - (this.state.fps.lastNow || now);
      if (interval > 0 && this.state.fps.lastNow && interval < 250) {
        const inst = 1000 / interval;
        this.state.fps.ema = this.state.fps.ema ? this.state.fps.ema * 0.9 + inst * 0.1 : inst;
      }
      this.state.fps.lastNow = now;
      this.state.loop.rafId = requestAnimationFrame(this._frameBound);
    } else {
      this.state.loop.running = false;
      this.state.loop.lastNow = 0;
      this.state.fps.lastNow = 0;
      this.state.needsRender = false;
    }
    this.state.loop.inFrame = false;
  }

  _poolDebug(control) {
    const pool = control.pool;
    const out = {
      name: pool.name,
      kind: pool.kind,
      energy: Number(pool.sim.energy.toExponential(3)),
      still: pool.sim.still,
      fill: wfRound(pool.fill, 3),
      spillTime: pool.spillTime < 0 ? -1 : wfRound(pool.spillTime, 3),
      current: wfRound(pool.current, 3),
      flowPhase: wfRound(pool.flowPhase, 2),
      time: wfRound(pool.time, 2),
      focus: wfRound(pool.focus || 0, 3),
      focusY: wfRound(pool.focusY === undefined ? 0.5 : pool.focusY, 3),
      hover: wfRound(control.hover || 0, 3),
      hoverU: wfRound(control.hoverU === undefined ? 0.5 : control.hoverU, 3),
      hoverV: wfRound(control.hoverV === undefined ? 0.5 : control.hoverV, 3),
      alpha: wfRound(pool.alpha === undefined ? 1 : pool.alpha, 3),
      indeterminate: !!pool.indeterminate,
      zone: pool.zone === undefined ? 0 : pool.zone,
      theme: pool.theme ? wfThemeName(pool.theme) : wfThemeName(this.state.theme),
      themeBase: pool.theme ? pool.theme.base : this.state.theme ? this.state.theme.base : null,
      grid: [pool.sim.cols, pool.sim.rows],
      steps: pool.sim.stepCount,
      inView: control.inView !== false,
    };
    return out;
  }
}

WaterflowInstance._seq = 0;
