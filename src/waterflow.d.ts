/**
 * TypeScript declarations for waterflow-ui.
 */

export type WaterControlKind =
  | 'button'
  | 'slider'
  | 'switch'
  | 'tabs'
  | 'progress'
  | 'toast'
  | 'field'
  | 'radios'
  | 'disclosure'
  | 'meter'
  | 'checkbox'
  | 'select'
  | 'toggle'
  | 'textarea'
  | 'menu'
  | 'dialog'
  | 'tooltip'
  | 'badge'
  | 'card'
  | 'table'
  | 'combobox'
  | 'number'
  | 'code'
  | 'search'
  | 'date'
  | 'time'
  | 'color'
  | 'filedrop'
  | 'range'
  | 'rating'
  | 'tag'
  | 'password'
  | 'calendar'
  | 'breadcrumb'
  | 'pagination'
  | 'stepper'
  | 'tree'
  | 'bottomtabs'
  | 'commandpalette'
  | 'toc'
  | 'notifications'
  | 'drawer'
  | 'popover'
  | 'alert'
  | 'skeleton'
  | 'spinner'
  | 'empty'
  | 'avatar'
  | 'progressring'
  | 'datagrid'
  | 'accordion'
  | 'list'
  | 'timeline'
  | 'stat'
  | 'sparkline'
  | 'codeblock'
  | 'carousel'
  | 'imagezoom'
  | 'divider'
  | 'scrollarea'
  | 'split'
  | 'backtotop'
  | 'sticky'
  | 'wave'
  | 'gauge'
  | 'bubbles'
  | 'driptooltip'
  | 'fountainmenu'
  | 'streamlist'
  | 'puddledialog'
  | 'frozen'
  | 'rain'
  | 'tidechart';
export type WaterButtonState = 'idle' | 'loading' | 'success';
export type WaterToastState = 'shown' | 'hidden';
export type WaterDisclosureState = 'open' | 'closed';
export type WaterMeterZone = 'optimum' | 'suboptimum' | 'poor';
export type WaterFieldState = 'empty' | 'filled' | 'invalid';
export type WaterCheckboxState = 'off' | 'mixed' | 'on';
export type WaterToggleState = 'on' | 'off';
export type WaterBadgeLevel = 'low' | 'mid' | 'high';
export type WaterMenuState = 'open' | 'closed';
export type WaterTooltipState = 'shown' | 'hidden';
export type WaterSortDirection = 'ascending' | 'descending';
export type WaterNumberState = 'empty' | 'filled' | 'invalid';
export type WaterCodeState = 'empty' | 'filled' | 'complete' | 'invalid';
export type WaterSearchState = 'empty' | 'filled' | 'invalid';
export type WaterDateState = 'empty' | 'filled' | 'invalid';
/** Time picker. The native value, events and API stay 24-hour HH:MM[:SS]; add `data-water-format="12h"` to the input for a 12-hour AM/PM panel (aliases: 12, 12hr, 12-hour, h12, ampm, am/pm, am-pm, 12-hour-format). */
export type WaterTimeState = 'empty' | 'filled' | 'invalid';
export type WaterColorState = 'filled' | 'invalid';
export type WaterFileDropState = 'empty' | 'filled' | 'over' | 'invalid';
export type WaterRangeState = 'ready';
export type WaterRatingState = 'empty' | 'selected' | 'invalid';
export type WaterTagState = 'empty' | 'filled' | 'invalid';
export type WaterPasswordStrength = 'empty' | 'weak' | 'fair' | 'strong';
export type WaterPasswordState = WaterPasswordStrength | 'invalid';
export type WaterCalendarState = 'empty' | 'selected';
export type WaterPaginationState = 'ready';
export type WaterStepperState = 'ready';
export type WaterTreeState = 'ready';
export type WaterBottomTabsState = 'selected';
export type WaterCommandPaletteState = 'open' | 'closed';
export type WaterTocState = 'active';
export type WaterNotificationsState = 'open' | 'closed';
export type WaterDrawerState = 'open' | 'closed';
export type WaterPopoverState = 'open' | 'closed';
export type WaterAlertLevel = 'info' | 'success' | 'warning' | 'error';
export type WaterAlertState = WaterAlertLevel | 'dismissed';
export type WaterSkeletonState = 'loading' | 'ready';
export type WaterSpinnerState = 'spinning';
export type WaterAvatarLevel = 'online' | 'away' | 'offline';
export type WaterStatLevel = 'positive' | 'negative' | 'neutral';
export type WaterImageZoomState = 'open' | 'closed';
export type WaterBackToTopState = 'shown' | 'hidden';
export type WaterSplitState = 'ready' | 'resized';
export type WaterStickyState = 'expanded' | 'condensed';
export type WaterGaugeZone = 'low' | 'normal' | 'high';
export type WaterFrozenState = 'frozen' | 'active';
export type WaterRainState = 'falling' | 'paused';
export type WaterMode = 'webgl' | 'css';
export type WaterThemePreset = 'water' | 'orange' | 'grape' | 'apple' | 'berry' | 'matcha' | 'rose' | 'midnight';
/** A preset name, a hex colour ("#ff7a00"), or a token object. */
export type WaterThemeInput = WaterThemePreset | string | WaterThemeTokens | null;

export interface WaterThemeTokens {
  /** Base colour; every omitted token is derived from it. Required for a custom object theme. */
  base?: string;
  mid?: string;
  deep?: string;
  light?: string;
  hi?: string;
  accent?: string;
  ink?: string;
  focus?: string;
  /** Shader depth multiply tint (linear RGB 0..1). */
  tint?: [number, number, number];
  /** Shader deep-water mix colour (linear RGB 0..1). */
  deepMix?: [number, number, number];
  /** Shader highlight/caustic/rim colour (linear RGB 0..1). */
  hiMix?: [number, number, number];
  name?: string;
}

export interface WaterThemePalette {
  name: string;
  label: string;
  base: string;
  mid: string;
  deep: string;
  light: string;
  hi: string;
  accent: string;
  ink: string;
  focus: string;
  tint: [number, number, number];
  deepMix: [number, number, number];
  hiMix: [number, number, number];
}

export interface WaterflowThemeEventDetail {
  theme: string;
  palette: WaterThemePalette;
  scope: 'instance' | 'control';
  control?: Element;
  instance: WaterflowInstance;
}
export type WaterReason =
  | 'booting'
  | 'ready'
  | 'reduced-motion'
  | 'webgl2-unavailable'
  | 'capture-failed'
  | 'shader-failed'
  | 'context-lost'
  | 'no-controls'
  | 'destroyed';

export interface WaterflowLabels {
  /** Loading label template; `{percent}` is replaced with 0–100. Default `"Filling {percent}%"`. */
  loading?: string;
  /** Success label. Default `"Spilled!"`. */
  success?: string;
}

export interface WaterflowAnnouncements {
  /** Polite live-region text when a button starts filling. */
  loading?: string;
  /** Polite live-region text when a button completes. */
  success?: string;
}

export interface WaterflowModeState {
  mode: WaterMode;
  reason: WaterReason;
  instance: WaterflowInstance;
}

export interface WaterToastOptions {
  /** Drops in this toast's arrival — 1 gives a single centred drop. Rounded and clamped to 1–12. Overrides `data-water-drops` on the toast and `toastDrops` on the instance. */
  drops?: number;
  /** Arrival speed multiplier (higher is faster): 2 plays the 500 ms arrival in 250 ms, 0.5 in 1000 ms. Clamped to 0.25–3. Overrides `data-water-speed` on the toast and `toastSpeed` on the instance. */
  speed?: number;
  /** How long the toast stays shown before hiding, in milliseconds. `0` keeps it until dismissed. Overrides `data-water-duration` on the toast and `toastMs` on the instance. */
  duration?: number;
}

export interface WaterflowOptions {
  /** Element or CSS selector to snapshot and overlay. Default: `<body>`. */
  root?: Element | string;
  /** Selector for controls inside the root. Default: `"[data-water]"`. */
  selector?: string;
  labels?: WaterflowLabels;
  announcements?: WaterflowAnnouncements;
  /** Duration of the automatic fill in milliseconds. Default: 1850. */
  loadingMs?: number;
  /** Duration of the automatic spill/drain in milliseconds. Default: 2300. */
  successMs?: number;
  /** How long a toast stays shown before hiding. `0` keeps it until hidden. Default: 3200. */
  toastMs?: number;
  /** Number of water drops in a toast's arrival. Rounded and clamped to 1–12 (`1` gives a single drop). Default: 5. A `data-water-drops` attribute on the toast or `drops` in `showToast` options takes precedence. */
  toastDrops?: number;
  /** Toast arrival speed multiplier, clamped to 0.25–3 (higher is faster; `1` is the default 500 ms timeline). Default: 1. A `data-water-speed` attribute on the toast or `speed` in `showToast` options takes precedence. */
  toastSpeed?: number;
  /** Cap on devicePixelRatio used for capture and canvas size. Default: 2. */
  maxDpr?: number;
  /** Re-capture automatically on resize, scroll, DOM changes. Default: true. */
  observe?: boolean;
  /** Water theme: "water" | "orange" | "grape" | "apple" | "berry" | "matcha" | "rose" | "midnight" | "#hex" | { base, ... }. A data-water-theme attribute on the root takes precedence. Default: "water". */
  theme?: WaterThemeInput;
  onModeChange?: (state: WaterflowModeState) => void;
}

export interface WaterflowPoolDebug {
  name: string;
  kind: WaterControlKind;
  energy: number;
  still: boolean;
  fill: number;
  spillTime: number;
  current: number;
  flowPhase: number;
  time: number;
  focus: number;
  /** Vertical focus position in pool uv, 0..1 (0.5 for centred pools). */
  focusY: number;
  /** Button hover lens strength, 0..1 (0 for other kinds). */
  hover: number;
  /** Button hover pointer position in pool uv, 0..1. */
  hoverU: number;
  hoverV: number;
  alpha: number;
  indeterminate: boolean;
  /** Meter zone index: 0 optimum, 1 suboptimum, 2 poor. */
  zone: number;
  /** Active theme for this pool (preset name or "custom"). */
  theme: string;
  themeBase: string | null;
  grid: [number, number];
  steps: number;
  /** False while the pool wrapper is outside the viewport (its WaveSim is paused). */
  inView: boolean;
}

export interface WaterflowControlDebug {
  id: string;
  name: string;
  kind: WaterControlKind;
  state:
    | WaterButtonState
    | 'on'
    | 'off'
    | 'mixed'
    | 'selected'
    | 'filling'
    | 'full'
    | 'indeterminate'
    | WaterToastState
    | WaterFieldState
    | WaterDisclosureState
    | WaterMeterZone
    | WaterMenuState
    | WaterTooltipState
    | WaterBadgeLevel
    | 'ready'
    | 'sorted'
    | WaterNumberState
    | WaterCodeState
    | WaterSearchState
    | WaterDateState
    | WaterTimeState
    | WaterColorState
    | WaterFileDropState
    | WaterRangeState
    | WaterRatingState
    | WaterTagState
    | WaterPasswordState
    | WaterCalendarState
    | WaterPaginationState
    | WaterStepperState
    | WaterTreeState
    | WaterBottomTabsState
    | WaterCommandPaletteState
    | WaterTocState
    | WaterNotificationsState
    | WaterDrawerState
    | WaterPopoverState
    | WaterAlertState
    | WaterSkeletonState
    | WaterSpinnerState
    | WaterAvatarLevel
    | WaterStatLevel
    | WaterImageZoomState
    | WaterBackToTopState
    | WaterSplitState
    | WaterStickyState
    | WaterGaugeZone
    | WaterFrozenState
    | WaterRainState
    | 'loading'
    | 'revealed'
    | 'searched'
    | 'cleared'
    | null;
  /** button */
  progress?: number;
  /** switch */
  checked?: boolean;
  /** tabs */
  selectedIndex?: number;
  selectedId?: string | null;
  tabs?: number;
  /** tabs, radios, field */
  selectedValue?: string | null;
  /** radios */
  options?: number;
  /** progress, field, meter */
  indeterminate?: boolean;
  value?: number | string;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
  /** percent fill 0..1; range reports the two thumb fractions as [min, max] */
  percent?: number | number[];
  /** field, number, code, search, date, time, textarea, combobox, range */
  length?: number;
  focused?: boolean;
  /** disclosure (boolean); tree (count of expanded parents) */
  expanded?: boolean | number;
  panelId?: string | null;
  panels?: number;
  /** meter */
  zone?: WaterMeterZone;
  /** toast */
  message?: string;
  /** select */
  label?: string | null;
  /** toggle group */
  pressed?: string[];
  count?: number;
  /** menu, dialog, tooltip, combobox, date, time, colour picker */
  open?: boolean;
  /** menu, combobox */
  activeIndex?: number;
  /** menu */
  items?: number;
  /** dialog */
  dialogId?: string | null;
  /** tooltip */
  source?: string | null;
  bubbleId?: string | null;
  /** badge, avatar, stat tile: level name */
  level?: WaterBadgeLevel | WaterAvatarLevel | WaterStatLevel;
  /** textarea, combobox */
  invalid?: boolean;
  /** textarea */
  lines?: number;
  wrappedLines?: number;
  visibleRows?: number;
  caretX?: number;
  caretY?: number;
  /** table */
  rows?: number;
  headers?: number;
  activeRow?: number;
  sortColumn?: string | null;
  sortDirection?: WaterSortDirection | null;
  /** combobox: options currently shown, total options available */
  total?: number;
  /** number stepper (number); stepper (step value string) */
  step?: number | string | null;
  /** one-time code */
  filled?: number;
  complete?: boolean;
  /** search */
  results?: number | null;
  /** date, time, colour picker */
  active?: string | number | null;
  activeSegment?: number;
  hasSeconds?: boolean;
  stepSeconds?: number;
  hour?: number | null;
  minute?: number | null;
  second?: number | null;
  /** colour picker */
  hex?: string;
  hexInvalid?: boolean;
  /** file drop */
  size?: number;
  names?: string[];
  maxFiles?: number;
  maxSize?: number;
  over?: boolean;
  dragging?: boolean;
  /** dual-thumb range */
  values?: [number, number];
  gap?: number;
  span?: number;
  /** rating: hover-preview value */
  hover?: number;
  /** tag input: current tags and caret fraction */
  tags?: string[];
  caret?: number;
  /** password: strength band, score and drop count — never the value */
  strength?: WaterPasswordStrength;
  score?: number;
  drops?: number;
  /** calendar: viewed year/month, live title, active day and today ISO */
  year?: number;
  month?: number;
  title?: string;
  today?: string;
  /** breadcrumb, pagination, tree, bottomtabs */
  focus?: number;
  focusY?: number;
  /** breadcrumb */
  currentIndex?: number;
  /** pagination */
  current?: number;
  pages?: number[];
  ellipsis?: number;
  /** stepper */
  completed?: number;
  /** tree */
  selected?: string | null;
  selectedLabel?: string | null;
  visible?: number;
  /** bottom tab bar */
  href?: string | null;
  /** command palette */
  query?: string;
  activeId?: string | null;
  activeLabel?: string | null;
  /** notification centre */
  unread?: number;
  /** drawer */
  side?: 'left' | 'right' | 'bottom';
  /** alert banner */
  dismissed?: boolean;
  /** skeleton */
  busy?: boolean;
  /** spinner */
  spinning?: boolean;
  /** data grid: active cell column, edit state and selected row indices */
  activeCol?: number;
  editing?: boolean;
  selectedRows?: number[];
  /** timeline: revealed event count */
  revealed?: number;
}

export interface WaterflowDebug {
  id: number;
  mode: WaterMode;
  reason: WaterReason;
  lastFailure: string | null;
  destroyed: boolean;
  reducedMotion: boolean;
  theme: {
    name: string;
    base: string | null;
    deep: string | null;
    accent: string | null;
    ink: string | null;
    focus: string | null;
  };
  running: boolean;
  buttonState: WaterButtonState;
  buttonProgress: number;
  buttonLabel: string;
  sliderValue: number;
  current: number;
  fps: number;
  pools: Record<string, WaterflowPoolDebug>;
  controls: WaterflowControlDebug[];
  renderer: {
    frames: number;
    lastRenderMs: number;
    canvas: [number, number];
    /** Actual GL drawing-buffer size; differs from `canvas` when the browser clamps it. */
    drawingBuffer: [number, number] | null;
    maxTextureSide: number;
    /** CSS size of the fixed viewport canvas the renderer maps pools onto. */
    viewport: { width: number; height: number } | null;
  } | null;
  snapshot: {
    width: number;
    height: number;
    pixelWidth: number;
    pixelHeight: number;
    /** Captured vertical slice of the root (root CSS px); the texture holds only this window. */
    window: { x: number; y: number; width: number; height: number } | null;
    /** Full root layout size in CSS px. */
    page: { width: number; height: number } | null;
  } | null;
  dpr: number;
  counters: { presses: number; successes: number };
  captures: number;
  listeners: number;
  observers: number;
  elements: number;
}

export interface WaterflowStateEventDetail {
  state:
    | WaterButtonState
    | 'selected'
    | 'on'
    | 'off'
    | 'mixed'
    | WaterToastState
    | WaterDisclosureState
    | WaterMenuState
    | WaterTooltipState
    | WaterBadgeLevel
    | WaterFieldState
    | WaterNumberState
    | WaterCodeState
    | WaterSearchState
    | WaterDateState
    | WaterTimeState
    | WaterColorState
    | WaterFileDropState
    | WaterRangeState
    | WaterPasswordState
    | 'added'
    | 'removed'
    | 'updated'
    | 'expanded'
    | 'collapsed'
    | WaterCommandPaletteState
    | WaterTocState
    | WaterNotificationsState
    | WaterDrawerState
    | WaterPopoverState
    | WaterAlertState
    | WaterSkeletonState
    | WaterSpinnerState
    | WaterAvatarLevel
    | WaterStatLevel
    | WaterImageZoomState
    | WaterBackToTopState
    | WaterSplitState
    | WaterStickyState
    | WaterGaugeZone
    | WaterFrozenState
    | WaterRainState
    | 'revealed'
    | 'read'
    | 'dismissed'
    | 'searched'
    | 'cleared';
  progress?: number;
  index?: number;
  /** rating, calendar, pagination, stepper, tree, bottomtabs, tag input */
  max?: number;
  current?: number;
  page?: number;
  /** tag input */
  tags?: string[];
  tag?: string | null;
  /** password: strength band and score only */
  strength?: WaterPasswordStrength;
  score?: number;
  /** calendar: viewed month (1–12) and year */
  month?: number;
  year?: number;
  /** pagination, stepper, tree: visible count; back to top: button shown */
  visible?: number | boolean;
  /** stepper */
  step?: string;
  completed?: number;
  /** tree */
  id?: string | null;
  /** bottom tab bar */
  href?: string | null;
  /** menu, dialog, tooltip */
  open?: boolean;
  /** menu, dialog, tooltip: trigger | api | escape | backdrop | close-button | native | resize | outside | blur | pointer */
  source?: string;
  /** badge */
  level?: WaterBadgeLevel;
  percent?: number | number[];
  tabId?: string | null;
  panelId?: string | null;
  checked?: boolean;
  message?: string;
  /** radios, number, code, search, date, time, colour, range */
  value?: string | number | null;
  optionId?: string | null;
  name?: string | null;
  /** disclosure */
  expanded?: boolean;
  /** checkbox */
  indeterminate?: boolean;
  /** select */
  label?: string | null;
  /** toggle group */
  active?: boolean | string;
  pressed?: string[];
  count?: number;
  /** one-time code */
  length?: number;
  filled?: number;
  total?: number;
  /** search */
  results?: number | null;
  /** colour picker */
  hex?: string;
  /** file drop */
  size?: number;
  over?: boolean;
  /** file drop: entry removed by its per-file remove button (also fires native input/change) */
  removed?: { name: string; size: number; type: string };
  /** dual-thumb range */
  values?: [number, number];
  min?: number;
  max?: number;
  span?: number;
  which?: string;
  /** time picker */
  hour?: number | null;
  minute?: number | null;
  second?: number | null;
  /** list: previous selected index */
  previous?: number;
  /** list: row now selected */
  selected?: boolean;
  /** timeline: revealed event count */
  revealedCount?: number;
  /** carousel: slide label */
  slideLabel?: string;
  /** split panels: left panel ratio 0..1 */
  ratio?: number;
  /** split panels: left panel percent 0..100 */
  size?: number;
  /** back to top: scroll progress 0..1 */
  progress?: number;
}

export interface WaterflowCopyEventDetail {
  /** Copied code text (lines joined by newlines). */
  text: string;
  /** Number of lines in the copied code. */
  lines: number;
  percent: number;
  source: string;
}

export interface WaterflowSortEventDetail {
  column: string;
  index: number;
  direction: WaterSortDirection;
  rows: number;
}

export interface WaterflowSelectionEventDetail {
  /** Selected row indices in current display order. */
  selected: number[];
  count: number;
  all: boolean;
  some: boolean;
  source: string;
}

export interface WaterflowEditEventDetail {
  row: number;
  rowIndex: number;
  column: string;
  columnLabel: string;
  colIndex: number;
  value: string;
  value_previous: string;
  source: string;
}

export interface WaterflowInputEventDetail {
  value?: number | string | null;
  /** fill fraction 0..1; dual-thumb range reports [minFraction, maxFraction] */
  percent?: number | number[];
  /** field, one-time code, search, date, time */
  length?: number;
  /** number stepper */
  number?: number | null;
  min?: number;
  max?: number;
  step?: number;
  /** one-time code */
  filled?: number;
  total?: number;
  activeIndex?: number;
  /** search, file drop */
  results?: number | null;
  /** colour picker */
  hex?: string;
  name?: string | null;
  /** time picker */
  hour?: number;
  minute?: number;
  second?: number;
  /** file drop */
  files?: Array<{ name: string; size: number; type: string }>;
  count?: number;
  size?: number;
  over?: boolean;
  /** file drop: entry removed by its per-file remove button */
  removed?: { name: string; size: number; type: string };
  /** dual-thumb range */
  values?: [number, number];
  which?: 'min' | 'max';
  /** dual-thumb range, rating, tag, password, calendar, tree: pointer | keyboard | user | api */
  source?: string;
  span?: number;
  /** rating */
  index?: number;
  /** tag input */
  tags?: string[];
  tag?: string | null;
  /** password: strength band and score only — never the value */
  strength?: WaterPasswordStrength;
  score?: number;
  /** tree view */
  id?: string | null;
  label?: string | null;
}

export interface WaterflowCompleteEventDetail {
  value: string;
  length: number;
}

export interface WaterflowProgressEventDetail {
  value: number;
  min: number;
  max: number;
  percent: number;
  indeterminate: boolean;
  /** meter only */
  zone?: WaterMeterZone;
  low?: number;
  high?: number;
  optimum?: number;
}

export type WaterStateValue =
  | WaterButtonState
  | boolean
  | number
  | string
  | Element
  | Array<string | number | Element>
  | { frozen: boolean }
  | null;

export interface WaterflowInstance {
  readonly id: number;
  readonly root: Element;
  /** The real control elements currently managed by this instance. */
  readonly elements: Element[];
  /** Re-scan for unclaimed controls, re-capture the snapshot and redraw. */
  refresh(): Promise<boolean>;
  /**
   * Change the water theme at runtime. A preset name or hex string writes
   * data-water-theme on the root; an object applies a custom palette directly;
   * null resets to "water". Recolours shader uniforms, CSS fallback, focus
   * rings and water-coloured accents, and re-captures the page snapshot in
   * WebGL mode. Emits waterflow:theme on the root.
   */
  setTheme(theme: WaterThemeInput): WaterflowInstance;
  /** Current resolved theme palette. */
  getTheme(): WaterThemePalette;
  /**
   * Drive a control yourself (sticky until changed):
   * button `'idle' | 'loading' | 'success'`; switch `boolean`; tabs index/id/element;
   * progress number or `null` (indeterminate); toast `'shown' | 'hidden'`;
   * field string; radios index/value/id/element; disclosure boolean or `'open' | 'closed'`;
   * meter number; checkbox boolean or `'mixed'`; select index/value/label/id/element;
   * toggle group array of values, boolean (all / none), or one value/index/id/button;
   * textarea string; menu and dialog boolean or `'open' | 'closed'`; tooltip boolean or
   * `'shown' | 'hidden'`; badge `'low' | 'mid' | 'high'`; combobox string;
   * number finite number (or null / "" to clear); one-time code string; search string;
   * date ISO date string or ""; time HH:MM / HH:MM:SS string or ""; colour hex string;
   * dual-thumb range `[lo, hi]` or `{ min, max }`; rating value/index/id/element or null;
   * tag input string or string[] or null; password string (writes the native value);
   * calendar ISO date string or ""; pagination page number or digit string; stepper
   * 1-based number/string, value, id, panel id, label or element; tree value/id/label/
   * index/element or null; bottom tab bar zero-based index, id, label, href or element;
   * command palette, drawer and popover boolean or `'open' | 'closed'`; table of
   * contents section index, link element, target element or id; notification centre
   * boolean or `'open' | 'closed'`; alert banner `'info' | 'success' | 'warning' |
   * 'error' | 'dismissed'`; skeleton `'loading' | 'ready'`; spinner throws (always
   * spinning); avatar `'online' | 'away' | 'offline'`; progress ring number or
   * `null` (indeterminate); data grid array of row indices / row elements or
   * `'none'`; accordion boolean or `'open' | 'closed'`; list row index, value, label,
   * href, element or null; timeline revealed count, `'all'` or `'none'`; stat tile
   * `'positive' | 'negative' | 'neutral'`; carousel slide index, digit, label, slide
   * id or element; image zoom boolean or `'open' | 'closed'`; split panels left
   * percent 0–100.
   * sticky header boolean or `'expanded' | 'condensed'`; water-level gauge number
   * (clamped to its min/max); drip tooltip boolean or `'shown' | 'hidden'`;
   * fountain menu and puddle dialog boolean or `'open' | 'closed'`; stream list
   * row index/value/label/href/element or null; frozen state boolean or `'frozen' |
   * 'thawed' | 'active'`; any control accepts `{ frozen: boolean }` to freeze or
   * thaw it.
   * Card, table, file drop, breadcrumb, empty state, sparkline, code block, divider,
   * wave divider, bubble loader, scroll area, back to top, rain layer and tide chart
   * have no settable state and throw.
   */
  setState(target: Element | string, state: WaterStateValue): WaterflowInstance;
  /** Read a control's state: button/string, switch boolean, tabs index, progress value/null, toast string, field string, radios value/null, disclosure boolean, meter number, checkbox boolean or 'mixed', select value/null, toggle group array of pressed values, textarea string, menu boolean, dialog boolean, tooltip 'shown' | 'hidden', badge level, combobox string, number number/null, one-time code string, search string, date string, time string, colour lowercase hex string, file drop array of file names, dual-thumb range `[lo, hi]`, rating value/null, tag input string[], password native value string, calendar ISO date string or "", pagination page number, stepper 1-based step number, tree selected value/null, bottom tab bar zero-based index, command palette/drawer/popover/notification centre boolean open state, table of contents active index, alert banner level, skeleton `'loading' | 'ready'`, avatar presence level, progress ring value/null, data grid selected row indices, accordion boolean, list selected row index (-1 none), timeline revealed count, stat tile level, carousel slide index, image zoom boolean, split left percent, sticky header `'expanded' | 'condensed'`, water-level gauge number, frozen state boolean. Drip tooltip and fountain menu / puddle dialog behave like tooltip/menu/dialog; stream list returns the selected row index like list. Spinner, card, table, breadcrumb, empty state, sparkline, code block, divider, wave divider, bubble loader, scroll area, back to top, rain layer and tide chart throw. */
  getState(target: Element | string): WaterButtonState | WaterToastState | boolean | number | string | string[] | number[] | null;
  /**
   * Freeze or thaw any control. A frozen control blocks activation (click,
   * pointer, touch, keyboard activation and input events) while staying
   * focusable; Tab, Shift and Escape remain available. Emits
   * `waterflow:state` when the state changes.
   */
  setFrozen(target: Element | string, frozen: boolean): WaterflowInstance;
  /**
   * Show a toast with a message (announced by its live region). Optional
   * `options` override the element's `data-water-drops` / `data-water-speed` /
   * `data-water-duration` attributes and the instance's `toastDrops` /
   * `toastSpeed` / `toastMs` for this show only. Omitting `options` keeps the
   * default five-drop 500 ms arrival and the configured timings.
   */
  showToast(target: Element | string, message: string, options?: WaterToastOptions): WaterflowInstance;
  /** Remove canvas, wrappers, listeners, observers and timers. */
  destroy(): void;
  /** Read-only diagnostics for tests and debugging. */
  debug(): WaterflowDebug;
  /** PNG data URL of the current page snapshot, or null. */
  snapshotDataUrl(): string | null;
}

export type WaterLaunchState = 'ready' | 'filling' | 'draining' | 'done' | 'skipped' | 'destroyed';
export type WaterLaunchMode = 'webgl' | 'css' | 'none';
export type WaterLaunchFinishReason = 'done' | 'skipped' | 'reduced-motion' | 'once';

export interface WaterLaunchOptions {
  /** Title text. Default `"Waterflow UI"`. */
  title?: string;
  /** Optional accented part appended to the title (e.g. `"flow"` for Water + flow). */
  accent?: string;
  /** Small line above the title. Default `"WATER AS INTERFACE MATERIAL"`; empty string hides it. */
  eyebrow?: string;
  /** Copy under the title. Empty string hides it. */
  text?: string;
  /** Idle label of the library Button component used as the launch control. Default `"Tap to launch"`. */
  buttonLabel?: string;
  /** Small line under the button. Empty string hides it. */
  hint?: string;
  /** Small footnote under the hint. Empty string hides it. */
  note?: string;
  /** Water theme: preset name, "#rrggbb" or a token object. Default `"water"`. */
  theme?: WaterThemeInput;
  /** Drain duration in milliseconds after the short fill. Default 3300; every per-column delay, rivulet/drop timing and the in-place melt scale with it, and the button host's spill hold shrinks on short durations so hold + melt finish inside the drain. */
  duration?: number;
  /** `true` shows the launch once per browser (localStorage) and skips later visits. Default `false`: every visit and reload. */
  once?: boolean;
  /** `true` skips the launch entirely (no overlay). Default `false`. */
  skip?: boolean;
  /** Element or selector focused after the launch finishes or is skipped. Defaults to the previous focus, else `main` / `[role="main"]`. */
  focusTarget?: Element | string;
  /** Called once when the launch finishes or is skipped. */
  onFinish?: (detail: WaterLaunchFinishDetail) => void;
}

export interface WaterLaunchFinishDetail {
  reason: WaterLaunchFinishReason;
  theme: string;
  duration: number;
  mode: WaterLaunchMode;
}

export interface WaterLaunchColumnDebug {
  left: number;
  width: number;
  delay: number;
  dur: number;
  finish: number;
  widthNorm: number;
}

export interface WaterLaunchButtonPoolDebug {
  fill: number;
  spillTime: number;
  energy: number;
  still: boolean;
  theme: string;
  themeBase: string | null;
}

export interface WaterLaunchButtonDebug {
  /** Always `true`: the launch control is the library's Button component. */
  library: true;
  kind: 'button';
  instanceId: number;
  mode: 'webgl' | 'css';
  modeReason: string | null;
  state: 'idle' | 'loading' | 'success';
  label: string;
  progress: number;
  focused: boolean;
  canvas: [number, number] | null;
  pool: WaterLaunchButtonPoolDebug | null;
}

export interface WaterLaunchDebug {
  state: WaterLaunchState;
  finishReason: WaterLaunchFinishReason | null;
  mode: WaterLaunchMode;
  modeReason: 'webgl2-unavailable' | 'shader-failed' | 'context-lost' | null;
  destroyed: boolean;
  running: boolean;
  steps: number;
  time: number;
  drainProgress: number;
  duration: number;
  fillMs: number;
  /** Milliseconds the button host stays intact while the Button's spill is visible before its melt begins. Default 500, scaled down on short durations. */
  spillHoldMs: number;
  theme: string;
  themeBase: string;
  columns: WaterLaunchColumnDebug[];
  columnCount: number;
  clearedColumns: number;
  remainingColumns: number;
  rivulets: number;
  drops: number;
  wakes: number;
  energy: number;
  still: boolean;
  width: number;
  height: number;
  dpr: number;
  canvasSize: [number, number] | null;
  /** Live diagnostics of the private WaterflowInstance behind the launch Button, or null once destroyed. */
  button: WaterLaunchButtonDebug | null;
  /** Error message if the Button component could not be mounted; null normally. */
  buttonInstanceError: string | null;
  buttonFocused: boolean;
  htmlOpen: boolean;
}

export interface WaterflowLaunch {
  /** The overlay element while the launch is on screen, otherwise null. */
  readonly element: Element | null;
  /** End the launch immediately with reason "skipped". */
  skip(): void;
  /** Remove the overlay and listeners without firing onFinish. */
  destroy(): void;
  /** Read-only diagnostics for tests and debugging. */
  debug(): WaterLaunchDebug;
}

/** Initialise Waterflow on a capture root (idempotent per root). */
export function init(options?: WaterflowOptions | string | Element): WaterflowInstance;

/** All live instances, in creation order. */
export function getInstances(): WaterflowInstance[];

/** Show the full-viewport water launch screen. Self-contained: it does not need init(), and its start control is the library's Button component. */
export function launch(options?: WaterLaunchOptions): WaterflowLaunch;

export const version: string;

declare const Waterflow: {
  init: typeof init;
  getInstances: typeof getInstances;
  launch: typeof launch;
  version: string;
};

export default Waterflow;

declare global {
  interface Window {
    /** Global exposed by dist/waterflow.global.js (plain `<script>` build). */
    Waterflow: {
      init: typeof init;
      getInstances: typeof getInstances;
      launch: typeof launch;
      version: string;
    };
  }
}
