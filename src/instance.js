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
const WF_SCROLL_IDLE_MS = 140;
const WF_THEME_RECAPTURE_MS = 180;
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
const WF_NUMBER_SIM = { cols: 104, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CODE_SIM = { cols: 128, rows: 24, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SEARCH_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DATE_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TIME_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_COLOR_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_FILEDROP_SIM = { cols: 120, rows: 34, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_RANGE_SIM = { cols: 128, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_RATING_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TAG_SIM = { cols: 120, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_PASSWORD_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CALENDAR_SIM = { cols: 128, rows: 44, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_BREADCRUMB_SIM = { cols: 128, rows: 22, damping: 0.9918, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_PAGINATION_SIM = { cols: 128, rows: 22, damping: 0.9918, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_STEPPER_SIM = { cols: 128, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TREE_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_BOTTOMTABS_SIM = { cols: 128, rows: 24, damping: 0.9918, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_COMMANDPALETTE_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TOC_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_NOTIFICATIONS_SIM = { cols: 104, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DRAWER_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_POPOVER_SIM = { cols: 112, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_ALERT_SIM = { cols: 128, rows: 30, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SKELETON_SIM = { cols: 128, rows: 34, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SPINNER_SIM = { cols: 56, rows: 56, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_EMPTY_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_AVATAR_SIM = { cols: 56, rows: 56, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_PROGRESSRING_SIM = { cols: 56, rows: 56, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DATAGRID_SIM = { cols: 128, rows: 44, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_ACCORDION_SIM = { cols: 112, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_LIST_SIM = { cols: 112, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TIMELINE_SIM = { cols: 112, rows: 48, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_STAT_SIM = { cols: 112, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SPARKLINE_SIM = { cols: 128, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CODEBLOCK_SIM = { cols: 112, rows: 48, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_CAROUSEL_SIM = { cols: 128, rows: 64, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_IMAGEZOOM_SIM = { cols: 96, rows: 64, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DIVIDER_SIM = { cols: 128, rows: 16, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SCROLLAREA_SIM = { cols: 112, rows: 56, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_SPLIT_SIM = { cols: 128, rows: 48, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_BACKTOTOP_SIM = { cols: 56, rows: 56, damping: 0.991, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_STICKY_SIM = { cols: 128, rows: 24, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_WAVE_SIM = { cols: 128, rows: 22, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_GAUGE_SIM = { cols: 72, rows: 72, damping: 0.9912, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_BUBBLES_SIM = { cols: 64, rows: 64, damping: 0.9912, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_DRIPTOOLTIP_SIM = { cols: 104, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_FOUNTAINMENU_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_STREAMLIST_SIM = { cols: 112, rows: 40, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_PUDDLEDIALOG_SIM = { cols: 112, rows: 26, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_FROZEN_SIM = { cols: 96, rows: 28, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_RAIN_SIM = { cols: 112, rows: 64, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
const WF_TIDECHART_SIM = { cols: 128, rows: 48, damping: 0.9915, waveSpeed: 0.112, threshold: 2.0e-4 };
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
  number: WF_NUMBER_SIM,
  code: WF_CODE_SIM,
  search: WF_SEARCH_SIM,
  date: WF_DATE_SIM,
  time: WF_TIME_SIM,
  color: WF_COLOR_SIM,
  filedrop: WF_FILEDROP_SIM,
  range: WF_RANGE_SIM,
  rating: WF_RATING_SIM,
  tag: WF_TAG_SIM,
  password: WF_PASSWORD_SIM,
  calendar: WF_CALENDAR_SIM,
  breadcrumb: WF_BREADCRUMB_SIM,
  pagination: WF_PAGINATION_SIM,
  stepper: WF_STEPPER_SIM,
  tree: WF_TREE_SIM,
  bottomtabs: WF_BOTTOMTABS_SIM,
  commandpalette: WF_COMMANDPALETTE_SIM,
  toc: WF_TOC_SIM,
  notifications: WF_NOTIFICATIONS_SIM,
  drawer: WF_DRAWER_SIM,
  popover: WF_POPOVER_SIM,
  alert: WF_ALERT_SIM,
  skeleton: WF_SKELETON_SIM,
  spinner: WF_SPINNER_SIM,
  empty: WF_EMPTY_SIM,
  avatar: WF_AVATAR_SIM,
  progressring: WF_PROGRESSRING_SIM,
  datagrid: WF_DATAGRID_SIM,
  accordion: WF_ACCORDION_SIM,
  list: WF_LIST_SIM,
  timeline: WF_TIMELINE_SIM,
  stat: WF_STAT_SIM,
  sparkline: WF_SPARKLINE_SIM,
  codeblock: WF_CODEBLOCK_SIM,
  carousel: WF_CAROUSEL_SIM,
  imagezoom: WF_IMAGEZOOM_SIM,
  divider: WF_DIVIDER_SIM,
  scrollarea: WF_SCROLLAREA_SIM,
  split: WF_SPLIT_SIM,
  backtotop: WF_BACKTOTOP_SIM,
  sticky: WF_STICKY_SIM,
  wave: WF_WAVE_SIM,
  gauge: WF_GAUGE_SIM,
  bubbles: WF_BUBBLES_SIM,
  driptooltip: WF_DRIPTOOLTIP_SIM,
  fountainmenu: WF_FOUNTAINMENU_SIM,
  streamlist: WF_STREAMLIST_SIM,
  puddledialog: WF_PUDDLEDIALOG_SIM,
  frozen: WF_FROZEN_SIM,
  rain: WF_RAIN_SIM,
  tidechart: WF_TIDECHART_SIM,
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
const WF_NUMBER_FILL = { base: 0.16, span: 0.76 };
const WF_CODE_FILL = { base: 0.22, span: 0.70 };
const WF_SEARCH_FILL = { empty: 0.24, minLen: 0, fullLen: 24, span: 0.72 };
const WF_DATE_FILL = { empty: 0.24, span: 0.62 };
const WF_TIME_FILL = { empty: 0.24, span: 0.62 };
const WF_COLOR_FILL = 0.56;
const WF_FILEDROP_FILL = { base: 0.18, span: 0.74 };
const WF_RANGE_FILL = { min: 0.0, max: 1.0 };
const WF_RATING_FILL = { empty: 0.16, span: 0.78 };
const WF_TAG_FILL = { base: 0.18, span: 0.74, fullCount: 5 };
const WF_PASSWORD_FILL = { empty: 0.16, weak: 0.36, fair: 0.64, strong: 0.92 };
const WF_CALENDAR_FILL = { empty: 0.30, selected: 0.78 };
const WF_BREADCRUMB_FILL = 0.44;
const WF_PAGINATION_FILL = { base: 0.18, span: 0.74 };
const WF_STEPPER_FILL = { base: 0.20, span: 0.70 };
const WF_TREE_FILL = 0.42;
const WF_BOTTOMTABS_FILL = 0.0;
const WF_COMMANDPALETTE_FILL = { closed: 0.40, open: 0.88 };
const WF_TOC_FILL = { base: 0.24, span: 0.60 };
const WF_NOTIFICATIONS_FILL = { closed: 0.30, open: 0.84 };
const WF_DRAWER_FILL = { closed: 0.42, open: 0.90 };
const WF_POPOVER_FILL = { closed: 0.38, open: 0.86, panel: 0.66 };
const WF_ALERT_FILL = { info: 0.46, success: 0.54, warning: 0.60, error: 0.68 };
const WF_SKELETON_FILL = 0.40;
const WF_SPINNER_FILL = 0.56;
const WF_ALERT_ZONE = { info: 0, success: 1, warning: 2, error: 3 };
const WF_EMPTY_FILL = 0.24;
const WF_AVATAR_FILL = { online: 0.70, away: 0.48, offline: 0.28 };
const WF_AVATAR_ZONE = { offline: 0, away: 1, online: 2 };
const WF_PROGRESSRING_FILL = { min: 0.0, max: 1.0 };
const WF_DATAGRID_FILL = 0.38;
const WF_ACCORDION_FILL = { closed: 0.30, open: 0.96 };
const WF_LIST_FILL = 0.44;
const WF_TIMELINE_FILL = { base: 0.26, span: 0.62 };
const WF_STAT_FILL = { neutral: 0.54, positive: 0.60, negative: 0.58 };
const WF_STAT_ZONE = { neutral: 0, positive: 1, negative: 2 };
const WF_SPARKLINE_FILL = 0.46;
const WF_CODEBLOCK_FILL = 0.46;
const WF_CAROUSEL_FILL = { base: 0.26, span: 0.62 };
const WF_IMAGEZOOM_FILL = { closed: 0.42, open: 0.88 };
const WF_DIVIDER_FILL = 0.56;
const WF_SCROLLAREA_FILL = 0.34;
const WF_SPLIT_FILL = 0.30;
const WF_BACKTOTOP_FILL = { base: 0.12, span: 0.88 };
const WF_STICKY_FILL = { expanded: 0.22, condensed: 0.86 };
const WF_WAVE_FILL = 0.52;
const WF_GAUGE_FILL = { min: 0.0, max: 1.0 };
const WF_BUBBLES_FILL = 0.58;
const WF_DRIPTOOLTIP_FILL = { trigger: 0.44, bubble: 0.66 };
const WF_FOUNTAINMENU_FILL = { closed: 0.30, open: 0.92 };
const WF_STREAMLIST_FILL = 0.42;
const WF_PUDDLEDIALOG_FILL = { closed: 0.38, open: 0.92 };
const WF_FROZEN_FILL = { frozen: 0.18, active: 0.62 };
const WF_RAIN_FILL = 0.50;
const WF_TIDECHART_FILL = 0.44;
function wfListFill(kind) {
  return kind === 'streamlist' ? WF_STREAMLIST_FILL : WF_LIST_FILL;
}
// Pointer hover lens. Every pool with something a pointer can rest on gets
// the same hover response Button has (a dome, meniscus ring, glint and wake
// under the cursor — WebGL uHover + the CSS :hover surface). Display-only
// pools have no hoverable part of their own and stay still: the progress bar
// and meter gauge show a value, the toast is a polite live region, the badge
// is a static label, the skeleton/spinner are loading indicators, the avatar
// shows presence, the progress ring shows a value, the stat tile is a
// display-only reading, the sparkline is a static chart, the divider is a
// static rule, the wave divider / water-level gauge / bubble loader / rain
// layer / tide chart are display-only, and the frozen state shows a locked
// (disabled) control that does not respond to hover.
const WF_NO_HOVER_KINDS = new Set([
  'progress',
  'meter',
  'toast',
  'badge',
  'skeleton',
  'spinner',
  'avatar',
  'progressring',
  'stat',
  'sparkline',
  'divider',
  'wave',
  'gauge',
  'bubbles',
  'tidechart',
  'rain',
  'frozen',
]);
function wfHoverable(kind) {
  return !WF_NO_HOVER_KINDS.has(kind);
}
// WaveSim averages energy over the whole grid, so the same pixel-sized stamp
// reads weaker on a big pool. Scale hover stamps with sqrt(area) (energy scales
// with amp²/area) so a wide select, table or list keeps the button's wake.
function wfHoverWakeWeight(kind, w, h) {
  if (kind === 'button') return 1;
  return wfClamp(0.55 * Math.sqrt((w * h) / 16000), 0.55, 1.6);
}
const WF_RANGE_INSET_PX = 21;
const WF_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WF_COLOR_SWATCHES = [
  ['Lagoon', '#0c8b96'],
  ['Orange', '#f08a24'],
  ['Grape', '#8d46d8'],
  ['Apple', '#4fae2f'],
  ['Berry', '#2f6fd0'],
  ['Matcha', '#7d9a2e'],
  ['Rose', '#e0568a'],
  ['Midnight', '#233f9e'],
  ['Coral', '#ff6238'],
  ['Sun', '#ffd166'],
  ['Ink', '#072a31'],
  ['Paper', '#fffdf4'],
];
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

/** Normalize "#abc", "abc", "#aabbcc" or "AABBCC" to "#aabbcc"; else null. */
function wfParseHexColor(raw) {
  if (typeof raw !== 'string') return null;
  let s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.charAt(0) !== '#') {
    if (/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) s = `#${s}`;
    else return null;
  }
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return `#${h}`;
}

function wfFormatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${Math.max(0, Math.round(n))} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = n / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const text = value >= 10 ? value.toFixed(0) : value.toFixed(1);
  return `${text} ${units[unit]}`;
}

function wfPad2(n) {
  return String(Math.max(0, Math.trunc(n))).padStart(2, '0');
}

/** Parse a valid ISO calendar date (YYYY-MM-DD) into UTC parts, else null. */
function wfParseIsoDate(raw) {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo || dt.getUTCDate() !== d) return null;
  return { y, m: mo, d, ms };
}

function wfIsoFromUtcMs(ms) {
  const dt = new Date(ms);
  return `${String(dt.getUTCFullYear()).padStart(4, '0')}-${wfPad2(dt.getUTCMonth() + 1)}-${wfPad2(dt.getUTCDate())}`;
}

function wfTodayIso() {
  const now = new Date();
  return `${String(now.getFullYear()).padStart(4, '0')}-${wfPad2(now.getMonth() + 1)}-${wfPad2(now.getDate())}`;
}

/** Normalize one tag token: collapse whitespace, trim ends. */
function wfTagNormalize(raw) {
  return String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
}

/** Split a tag entry string on commas, semicolons or newlines. */
function wfTagParse(raw) {
  return String(raw == null ? '' : raw)
    .split(/[,;\n]/)
    .map(wfTagNormalize)
    .filter(Boolean);
}

/** Read the documented time-format attribute: "12h" (and its aliases) picks
 *  the am/pm picker display; anything else keeps the 24-hour default. */
function wfTimeTwelveHour(raw) {
  const value = String(raw == null ? '' : raw).trim().toLowerCase();
  return (
    value === '12h' ||
    value === '12' ||
    value === '12hr' ||
    value === '12-hour' ||
    value === 'h12' ||
    value === 'ampm' ||
    value === 'am/pm' ||
    value === 'am-pm' ||
    value === '12-hour-format'
  );
}

/** Parse "HH:MM" or "HH:MM:SS" into integer parts, else null. */
function wfParseTimeValue(raw) {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  const second = m[3] === undefined ? 0 : Number(m[3]);
  if (hour > 23 || minute > 59 || second > 59) return null;
  return { hour, minute, second, hasSeconds: m[3] !== undefined };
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

function wfEscapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
  number: ['data-water-state'],
  code: ['data-water-state', 'data-water-complete'],
  search: ['data-water-state'],
  date: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'],
  time: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'],
  color: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'],
  filedrop: ['data-water-state'],
  range: ['data-water-state'],
  rating: ['data-water-state'],
  tag: ['data-water-state'],
  password: ['data-water-state', 'aria-describedby'],
  calendar: ['data-water-state'],
  breadcrumb: ['data-water-state'],
  pagination: ['data-water-state'],
  stepper: ['data-water-state'],
  tree: ['data-water-state'],
  bottomtabs: ['data-water-state', 'aria-orientation'],
  commandpalette: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls'],
  toc: ['data-water-state'],
  notifications: ['data-water-state', 'aria-expanded', 'aria-controls'],
  drawer: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls'],
  popover: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls'],
  alert: ['data-water-state', 'data-water-level', 'hidden'],
  skeleton: ['data-water-state', 'aria-busy'],
  spinner: ['data-water-state'],
  empty: ['data-water-state'],
  avatar: ['data-water-state', 'data-water-level'],
  progressring: [
    'data-water-state',
    'role',
    'aria-valuetext',
    'aria-valuenow',
    'aria-valuemin',
    'aria-valuemax',
    'value',
  ],
  datagrid: [
    'data-water-state',
    'role',
    'aria-multiselectable',
    'aria-rowcount',
    'aria-colcount',
    'aria-label',
  ],
  accordion: ['data-water-state', 'aria-expanded'],
  list: ['data-water-state'],
  timeline: ['data-water-state'],
  stat: ['data-water-state', 'data-water-level'],
  sparkline: ['data-water-state'],
  codeblock: ['data-water-state', 'data-water-copied'],
  carousel: ['data-water-state', 'role', 'aria-roledescription', 'aria-label'],
  imagezoom: ['data-water-state'],
  divider: ['data-water-state'],
  scrollarea: ['data-water-state', 'tabindex', 'role', 'aria-label', 'data-water-at-top', 'data-water-at-bottom'],
  split: ['data-water-state'],
  backtotop: ['data-water-state'],
  sticky: ['data-water-state', 'data-water-condensed'],
  wave: ['data-water-state'],
  gauge: [
    'data-water-state',
    'data-water-level',
    'role',
    'aria-valuemin',
    'aria-valuemax',
    'aria-valuenow',
    'aria-valuetext',
    'aria-label',
  ],
  bubbles: ['data-water-state', 'role', 'aria-label'],
  driptooltip: ['data-water-state', 'aria-describedby', 'title'],
  fountainmenu: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'],
  streamlist: ['data-water-state'],
  puddledialog: ['data-water-state', 'aria-haspopup', 'aria-expanded', 'aria-controls'],
  frozen: ['data-water-state', 'aria-busy', 'aria-disabled', 'data-water-frozen'],
  rain: ['data-water-state', 'data-water-paused'],
  tidechart: ['data-water-state'],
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
  if (explicit === 'number' && tag === 'INPUT') return 'number';
  if (explicit === 'code' && tag !== 'INPUT') return 'code';
  if (explicit === 'search' && tag === 'INPUT') return 'search';
  if (explicit === 'date' && tag === 'INPUT') return 'date';
  if (explicit === 'time' && tag === 'INPUT') return 'time';
  if (explicit === 'color' && tag === 'INPUT') return 'color';
  if (explicit === 'filedrop' && tag === 'INPUT') return 'filedrop';
  if (explicit === 'range' && tag !== 'INPUT') return 'range';
  if (explicit === 'rating') return 'rating';
  if (explicit === 'tag') return 'tag';
  if (explicit === 'password' && tag === 'INPUT') return 'password';
  if (explicit === 'calendar') return 'calendar';
  if (explicit === 'breadcrumb') return 'breadcrumb';
  if (explicit === 'pagination') return 'pagination';
  if (explicit === 'stepper') return 'stepper';
  if (explicit === 'tree') return 'tree';
  if (explicit === 'bottomtabs') return 'bottomtabs';
  if (explicit === 'commandpalette' && tag === 'BUTTON') return 'commandpalette';
  if (explicit === 'toc' && tag === 'NAV') return 'toc';
  if (explicit === 'notifications') return 'notifications';
  if (explicit === 'drawer' && tag === 'BUTTON') return 'drawer';
  if (explicit === 'popover' && tag === 'BUTTON') return 'popover';
  if (explicit === 'alert') return 'alert';
  if (explicit === 'skeleton') return 'skeleton';
  if (explicit === 'spinner') return 'spinner';
  if (explicit === 'empty') return 'empty';
  if (explicit === 'avatar') return 'avatar';
  if (explicit === 'progressring' && (tag === 'PROGRESS' || role === 'progressbar' || tag === 'DIV')) {
    return 'progressring';
  }
  if (explicit === 'datagrid' && tag === 'TABLE') return 'datagrid';
  if (explicit === 'accordion' && tag === 'BUTTON') return 'accordion';
  if (explicit === 'list') return 'list';
  if (explicit === 'timeline' && (tag === 'OL' || tag === 'UL')) return 'timeline';
  if (explicit === 'stat') return 'stat';
  if (explicit === 'sparkline') return 'sparkline';
  if (explicit === 'codeblock') return 'codeblock';
  if (explicit === 'carousel') return 'carousel';
  if (explicit === 'imagezoom') return 'imagezoom';
  if (explicit === 'divider') return 'divider';
  if (explicit === 'scrollarea') return 'scrollarea';
  if (explicit === 'split') return 'split';
  if (explicit === 'backtotop' && tag === 'BUTTON') return 'backtotop';
  if (explicit === 'sticky' && (tag === 'HEADER' || tag === 'NAV' || tag === 'DIV')) return 'sticky';
  if (explicit === 'wave' && tag !== 'INPUT') return 'wave';
  if (explicit === 'gauge' && tag !== 'INPUT') return 'gauge';
  if (explicit === 'bubbles') return 'bubbles';
  if (explicit === 'driptooltip' && (tag === 'BUTTON' || tag === 'A')) return 'driptooltip';
  if (explicit === 'fountainmenu' && tag === 'BUTTON') return 'fountainmenu';
  if (explicit === 'streamlist') return 'streamlist';
  if (explicit === 'puddledialog' && tag === 'BUTTON') return 'puddledialog';
  if (explicit === 'frozen' && tag === 'BUTTON') return 'frozen';
  if (explicit === 'rain') return 'rain';
  if (explicit === 'tidechart') return 'tidechart';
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
    this._scrollIdleTimer = 0;
    this._scrollActive = false;
    this._themeRecaptureTimer = 0;
    this._themeRecaptureInFlight = false;
    this._themeRecaptureQueued = false;
    this._themeCaptureAbort = null;
    this._themeEpoch = 0;
    this._snapshotCssCache = { key: '', css: '' };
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
      // Mid-scroll frames only redraw the pools at their new viewport rects.
      // A backdrop recapture (a synchronous DOM snapshot) waits until scrolling
      // settles, so it never blocks a scroll frame.
      this._scrollActive = true;
      if (this._scrollIdleTimer) window.clearTimeout(this._scrollIdleTimer);
      this._scrollIdleTimer = window.setTimeout(() => {
        this._scrollIdleTimer = 0;
        this._scrollActive = false;
        if (this.state.destroyed) return;
        this._checkBackdropWindow();
      }, WF_SCROLL_IDLE_MS);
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
    if (state && typeof state === 'object' && typeof state.frozen === 'boolean') {
      this.setFrozen(control.el, state.frozen, { source: 'api' });
      return this;
    }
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
    if (control.kind === 'menu' || control.kind === 'fountainmenu') {
      const next = this._parseOpenState(state, control.kind === 'fountainmenu' ? 'fountain menu' : 'menu');
      this._setMenuOpen(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'dialog' || control.kind === 'puddledialog') {
      const next = this._parseOpenState(state, control.kind === 'puddledialog' ? 'puddle dialog' : 'dialog');
      this._setDialogOpen(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'tooltip' || control.kind === 'driptooltip') {
      let next = null;
      if (typeof state === 'boolean') next = state;
      else if (state === 'shown') next = true;
      else if (state === 'hidden') next = false;
      if (next === null) {
        throw new Error(
          control.kind === 'driptooltip'
            ? 'Waterflow.setState: drip tooltip state must be true, false, "shown" or "hidden"'
            : 'Waterflow.setState: tooltip state must be true, false, "shown" or "hidden"'
        );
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
    if (control.kind === 'number') {
      if (state === null || state === '') {
        this._setNumberValue(control, null);
        return this;
      }
      const n =
        typeof state === 'number'
          ? state
          : typeof state === 'string' && state.trim() !== ''
            ? Number(state.trim())
            : NaN;
      if (!Number.isFinite(n)) throw new Error('Waterflow.setState: number state must be a finite number');
      this._setNumberValue(control, n);
      return this;
    }
    if (control.kind === 'code') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: code state must be a string');
      this._setCodeValue(control, state);
      return this;
    }
    if (control.kind === 'search') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: search state must be a string');
      this._setSearchValue(control, state);
      return this;
    }
    if (control.kind === 'date') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: date state must be an ISO date string or ""');
      this._setDateValue(control, state);
      return this;
    }
    if (control.kind === 'time') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: time state must be an HH:MM string or ""');
      this._setTimeValue(control, state);
      return this;
    }
    if (control.kind === 'color') {
      const hex = wfParseHexColor(state);
      if (!hex) throw new Error('Waterflow.setState: color state must be a hex colour like "#0c8b96"');
      this._setColorValue(control, hex);
      return this;
    }
    if (control.kind === 'filedrop') {
      throw new Error('Waterflow.setState: filedrop has no state — files are owned by the native input');
    }
    if (control.kind === 'range') {
      this._setRangeValue(control, state);
      return this;
    }
    if (control.kind === 'rating') {
      this._setRatingByApi(control, state);
      return this;
    }
    if (control.kind === 'tag') {
      this._setTagByApi(control, state);
      return this;
    }
    if (control.kind === 'password') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: password state must be a string');
      this._setPasswordValue(control, state);
      return this;
    }
    if (control.kind === 'calendar') {
      if (typeof state !== 'string') throw new Error('Waterflow.setState: calendar state must be an ISO date string or ""');
      this._setCalendarValue(control, state);
      return this;
    }
    if (control.kind === 'breadcrumb') {
      throw new Error('Waterflow.setState: breadcrumb has no state — follow its links');
    }
    if (control.kind === 'pagination') {
      this._setPaginationByApi(control, state);
      return this;
    }
    if (control.kind === 'stepper') {
      this._setStepperByApi(control, state);
      return this;
    }
    if (control.kind === 'tree') {
      this._setTreeByApi(control, state);
      return this;
    }
    if (control.kind === 'bottomtabs') {
      this._setBottomtabsByApi(control, state);
      return this;
    }
    if (control.kind === 'commandpalette') {
      this._setCommandpaletteOpen(control, this._parseOpenState(state, 'commandpalette'));
      return this;
    }
    if (control.kind === 'toc') {
      this._setTocByApi(control, state);
      return this;
    }
    if (control.kind === 'notifications') {
      this._setNotificationsOpen(control, this._parseOpenState(state, 'notifications'));
      return this;
    }
    if (control.kind === 'drawer') {
      this._setDrawerOpen(control, this._parseOpenState(state, 'drawer'));
      return this;
    }
    if (control.kind === 'popover') {
      this._setPopoverOpen(control, this._parseOpenState(state, 'popover'));
      return this;
    }
    if (control.kind === 'alert') {
      this._setAlertByApi(control, state);
      return this;
    }
    if (control.kind === 'skeleton') {
      this._setSkeletonState(control, state);
      return this;
    }
    if (control.kind === 'spinner') {
      throw new Error('Waterflow.setState: spinner has no state — it spins until removed');
    }
    if (control.kind === 'empty') {
      throw new Error('Waterflow.setState: empty state has no state — use its action');
    }
    if (control.kind === 'avatar') {
      if (state !== 'online' && state !== 'away' && state !== 'offline') {
        throw new Error(`Waterflow.setState: unknown avatar presence "${String(state)}"`);
      }
      this._setAvatarLevel(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'progressring') {
      if (state !== null && !Number.isFinite(state)) {
        throw new Error('Waterflow.setState: progress ring state must be a number or null');
      }
      this._setProgressRingValue(control, state);
      return this;
    }
    if (control.kind === 'datagrid') {
      this._setDatagridSelectionByApi(control, state);
      return this;
    }
    if (control.kind === 'accordion') {
      this._setAccordionExpanded(control, this._parseOpenState(state, 'accordion'), { source: 'api' });
      return this;
    }
    if (control.kind === 'list' || control.kind === 'streamlist') {
      this._setListByApi(control, state);
      return this;
    }
    if (control.kind === 'timeline') {
      this._setTimelineByApi(control, state);
      return this;
    }
    if (control.kind === 'stat') {
      if (state !== 'positive' && state !== 'negative' && state !== 'neutral') {
        throw new Error(`Waterflow.setState: unknown stat level "${String(state)}"`);
      }
      this._setStatLevel(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'sparkline') {
      throw new Error('Waterflow.setState: sparkline has no state — it is display-only');
    }
    if (control.kind === 'codeblock') {
      throw new Error('Waterflow.setState: code block has no state — use its copy button');
    }
    if (control.kind === 'carousel') {
      this._setCarouselByApi(control, state);
      return this;
    }
    if (control.kind === 'imagezoom') {
      this._setImagezoomOpen(control, this._parseOpenState(state, 'image zoom'), { source: 'api' });
      return this;
    }
    if (control.kind === 'divider') {
      throw new Error('Waterflow.setState: divider has no state — it is display-only');
    }
    if (control.kind === 'scrollarea') {
      throw new Error('Waterflow.setState: scroll area has no state — scroll it natively');
    }
    if (control.kind === 'split') {
      this._setSplitByApi(control, state);
      return this;
    }
    if (control.kind === 'backtotop') {
      throw new Error('Waterflow.setState: back to top has no state — it follows scroll');
    }
    if (control.kind === 'sticky') {
      let next = null;
      if (typeof state === 'boolean') next = state;
      else if (state === 'condensed') next = true;
      else if (state === 'expanded') next = false;
      if (next === null) {
        throw new Error('Waterflow.setState: sticky header state must be true, false, "expanded" or "condensed"');
      }
      this._setStickyState(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'wave') {
      throw new Error('Waterflow.setState: wave divider has no state — it is display-only');
    }
    if (control.kind === 'gauge') {
      if (!Number.isFinite(state)) throw new Error('Waterflow.setState: water-level gauge state must be a number');
      this._setGaugeValue(control, state, { source: 'api' });
      return this;
    }
    if (control.kind === 'bubbles') {
      throw new Error('Waterflow.setState: bubble loader has no state — it is display-only');
    }
    if (control.kind === 'frozen') {
      let next = null;
      if (state === true || state === 'frozen') next = true;
      else if (state === false || state === 'thawed' || state === 'active') next = false;
      if (next === null) {
        throw new Error('Waterflow.setState: frozen state must be true, false, "frozen" or "thawed"');
      }
      this._applyFrozen(control, next, { source: 'api' });
      return this;
    }
    if (control.kind === 'rain') {
      throw new Error('Waterflow.setState: rain layer has no state — it is display-only');
    }
    if (control.kind === 'tidechart') {
      throw new Error('Waterflow.setState: tide chart has no state — it is display-only');
    }
    throw new Error('Waterflow.setState: slider has no state — read or write its value natively');
  }

  /** Freeze or thaw any control. A frozen control blocks activation events
   *  (pointer, click, keyboard activation, input) while remaining focusable so
   *  keyboard users can still Tab past it; Tab, Shift and Escape are allowed. */
  setFrozen(target, frozen, opts = {}) {
    if (this.state.destroyed) throw new Error('Waterflow: instance has been destroyed');
    if (typeof frozen !== 'boolean') throw new Error('Waterflow.setFrozen: frozen must be true or false');
    const control = this._resolveControl(target);
    if (!control) throw new Error('Waterflow.setFrozen: control not found in this instance');
    this._applyFrozen(control, frozen, { source: (opts && opts.source) || 'api' });
    return this;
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
    if (control.kind === 'menu' || control.kind === 'fountainmenu') return !!control.menu.open;
    if (control.kind === 'dialog' || control.kind === 'puddledialog') return !!control.dialog.open;
    if (control.kind === 'tooltip' || control.kind === 'driptooltip') return control.tooltip.shown ? 'shown' : 'hidden';
    if (control.kind === 'badge') return control.badge.level;
    if (control.kind === 'card') {
      throw new Error('Waterflow.getState: card has no state — it is display-only');
    }
    if (control.kind === 'table') {
      throw new Error('Waterflow.getState: table has no state — read its aria-sort and rows');
    }
    if (control.kind === 'combobox') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'number') {
      const raw = String(control.el.value == null ? '' : control.el.value).trim();
      if (raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    }
    if (control.kind === 'code') {
      return control.code ? control.code.cells.map((item) => String(item.el.value || '')).join('') : '';
    }
    if (control.kind === 'search') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'date') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'time') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'color') return String(control.el.value || '').toLowerCase();
    if (control.kind === 'filedrop') {
      return control.filedrop ? control.filedrop.files.map((file) => file.name) : [];
    }
    if (control.kind === 'range') return [control.rangeState.lo, control.rangeState.hi];
    if (control.kind === 'rating') {
      return control.rating && control.rating.value != null ? control.rating.value : null;
    }
    if (control.kind === 'tag') return control.tag ? control.tag.tags.slice() : [];
    if (control.kind === 'password') return String(control.el.value == null ? '' : control.el.value);
    if (control.kind === 'calendar') return control.calendar ? control.calendar.selected : '';
    if (control.kind === 'breadcrumb') {
      throw new Error('Waterflow.getState: breadcrumb has no state — follow its links');
    }
    if (control.kind === 'pagination') return control.pagination ? control.pagination.current : 1;
    if (control.kind === 'stepper') return control.stepper ? control.stepper.current + 1 : 1;
    if (control.kind === 'tree') {
      const tr = control.tree;
      if (!tr || tr.selected < 0 || !tr.items[tr.selected]) return null;
      return tr.items[tr.selected].value;
    }
    if (control.kind === 'bottomtabs') return control.bottomtabs ? control.bottomtabs.index : 0;
    if (control.kind === 'commandpalette') return !!(control.palette && control.palette.open);
    if (control.kind === 'toc') return control.toc ? control.toc.active : 0;
    if (control.kind === 'notifications') return !!(control.notifs && control.notifs.open);
    if (control.kind === 'drawer') return !!(control.drawer && control.drawer.open);
    if (control.kind === 'popover') return !!(control.popover && control.popover.open);
    if (control.kind === 'alert') return control.alert ? control.alert.level : 'info';
    if (control.kind === 'skeleton') return control.skeleton ? control.skeleton.state : 'loading';
    if (control.kind === 'spinner') {
      throw new Error('Waterflow.getState: spinner has no state — it spins until removed');
    }
    if (control.kind === 'empty') {
      throw new Error('Waterflow.getState: empty state has no state — use its action');
    }
    if (control.kind === 'avatar') return control.avatar ? control.avatar.level : 'offline';
    if (control.kind === 'progressring') {
      return control.progressState.indeterminate ? null : control.progressState.value;
    }
    if (control.kind === 'datagrid') {
      return control.datagrid ? control.datagrid.selected.slice() : [];
    }
    if (control.kind === 'accordion') return !!control.expanded;
    if (control.kind === 'list' || control.kind === 'streamlist') return control.list ? control.list.selected : -1;
    if (control.kind === 'timeline') return control.timeline ? control.timeline.revealedCount : 0;
    if (control.kind === 'stat') return control.stat ? control.stat.level : 'neutral';
    if (control.kind === 'sparkline') {
      throw new Error('Waterflow.getState: sparkline has no state — it is display-only');
    }
    if (control.kind === 'codeblock') {
      throw new Error('Waterflow.getState: code block has no state — use its copy button');
    }
    if (control.kind === 'carousel') return control.carousel ? control.carousel.index : 0;
    if (control.kind === 'imagezoom') return !!(control.imagezoom && control.imagezoom.open);
    if (control.kind === 'divider') {
      throw new Error('Waterflow.getState: divider has no state — it is display-only');
    }
    if (control.kind === 'scrollarea') {
      throw new Error('Waterflow.getState: scroll area has no state — scroll it natively');
    }
    if (control.kind === 'split') return control.split ? Math.round(control.split.ratio * 100) : 50;
    if (control.kind === 'backtotop') {
      throw new Error('Waterflow.getState: back to top has no state — it follows scroll');
    }
    if (control.kind === 'sticky') return control.sticky ? control.sticky.state : 'expanded';
    if (control.kind === 'wave') {
      throw new Error('Waterflow.getState: wave divider has no state — it is display-only');
    }
    if (control.kind === 'gauge') return control.gauge ? control.gauge.value : 0;
    if (control.kind === 'bubbles') {
      throw new Error('Waterflow.getState: bubble loader has no state — it is display-only');
    }
    if (control.kind === 'frozen') return !!control.frozen;
    if (control.kind === 'rain') {
      throw new Error('Waterflow.getState: rain layer has no state — it is display-only');
    }
    if (control.kind === 'tidechart') {
      throw new Error('Waterflow.getState: tide chart has no state — it is display-only');
    }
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
    window.clearTimeout(this._scrollIdleTimer);
    window.clearTimeout(this._themeRecaptureTimer);
    this._refreshTimer = 0;
    this._announceTimer = 0;
    this._scrollIdleTimer = 0;
    this._scrollActive = false;
    this._themeRecaptureTimer = 0;
    this._themeRecaptureInFlight = false;
    this._themeRecaptureQueued = false;
    if (this._themeCaptureAbort) this._themeCaptureAbort.abort();
    this._themeCaptureAbort = null;
    this._themeEpoch += 1;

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
      if (control.kind === 'number' && control.number) this._stopNumberHold(control);
    }
    if (this._overlayArrivals) {
      for (const el of Array.from(this._overlayArrivals.keys())) this._clearOverlayArrival(el);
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
    // Portal pools (select option list, menu, pickers, notification centre,
    // popover, tooltip) are not part of `pools`; surface their hover state
    // separately so tests can read it without changing the pool count.
    const portalPools = {};
    for (const control of this.controls) {
      for (const popup of this._controlPopups(control)) {
        const pp = popup.pool;
        if (!pp) continue;
        portalPools[pp.name] = {
          kind: pp.kind,
          hover: wfRound(pp.hover || 0, 3),
          hoverTarget: wfRound(pp.hoverTarget || 0, 3),
          hoverU: wfRound(pp.hoverU === undefined ? 0.5 : pp.hoverU, 3),
          hoverV: wfRound(pp.hoverV === undefined ? 0.5 : pp.hoverV, 3),
          alpha: wfRound(pp.alpha === undefined ? 1 : pp.alpha, 3),
          animating: !!pp.animating,
        };
      }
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
      portalPools,
      controls: this.controls.map((c) => {
        const entry = { id: c.id, name: c.pool.name, kind: c.kind, state: null, frozen: !!c.frozen };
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
        } else if (c.kind === 'menu' || c.kind === 'fountainmenu') {
          entry.state = c.menu.open ? 'open' : 'closed';
          entry.open = !!c.menu.open;
          entry.items = c.menu.items.length;
          entry.activeIndex = c.menu.activeIndex;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'dialog' || c.kind === 'puddledialog') {
          entry.state = c.dialog.open ? 'open' : 'closed';
          entry.open = !!c.dialog.open;
          entry.dialogId = c.dialog.el ? c.dialog.el.id || null : null;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'tooltip' || c.kind === 'driptooltip') {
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
        } else if (c.kind === 'number') {
          const ns = c.numberState;
          entry.state = ns.invalid ? 'invalid' : ns.value === null ? 'empty' : 'filled';
          entry.value = ns.value;
          entry.min = c.number ? c.number.min : null;
          entry.max = c.number ? c.number.max : null;
          entry.step = c.number ? c.number.step : null;
          entry.percent = wfRound(ns.percent, 3);
          entry.focused = !!ns.focused;
          entry.invalid = !!ns.invalid;
        } else if (c.kind === 'code') {
          const cs = c.codeState;
          const full = cs.total > 0 && cs.filled === cs.total;
          entry.state = cs.invalid ? 'invalid' : full ? 'complete' : cs.filled > 0 ? 'filled' : 'empty';
          entry.length = cs.length;
          entry.filled = cs.filled;
          entry.total = cs.total;
          entry.complete = full;
          entry.percent = wfRound(cs.percent, 3);
          entry.focused = !!cs.focused;
          entry.activeIndex = cs.activeIndex;
        } else if (c.kind === 'search') {
          const ss = c.searchState;
          entry.state = ss.invalid ? 'invalid' : ss.length > 0 ? 'filled' : 'empty';
          entry.value = ss.value;
          entry.length = ss.length;
          entry.percent = wfRound(ss.percent, 3);
          entry.focused = !!ss.focused;
          entry.invalid = !!ss.invalid;
          entry.results = ss.results;
          entry.total = ss.total;
        } else if (c.kind === 'date') {
          const ds = c.dateState;
          entry.state = ds.invalid ? 'invalid' : ds.value ? 'filled' : 'empty';
          entry.value = ds.value;
          entry.percent = wfRound(ds.percent, 3);
          entry.focused = !!ds.focused;
          entry.invalid = !!ds.invalid;
          entry.open = !!(c.date && c.date.open);
          entry.active = c.date ? c.date.active : null;
        } else if (c.kind === 'time') {
          const ts = c.timeState;
          entry.state = ts.invalid ? 'invalid' : ts.value ? 'filled' : 'empty';
          entry.value = ts.value;
          const parsedTime = wfParseTimeValue(ts.value);
          entry.hour = parsedTime ? parsedTime.hour : null;
          entry.minute = parsedTime ? parsedTime.minute : null;
          entry.second = parsedTime ? parsedTime.second : null;
          entry.percent = wfRound(ts.percent, 3);
          entry.focused = !!ts.focused;
          entry.invalid = !!ts.invalid;
          entry.open = !!(c.time && c.time.open);
          entry.activeSegment = c.time ? c.time.activeSegment : 0;
          entry.hasSeconds = !!(c.time && c.time.hasSeconds);
          entry.stepSeconds = c.time ? c.time.stepSeconds : 60;
        } else if (c.kind === 'color') {
          const col = c.colorState;
          entry.state = col.invalid || col.hexInvalid ? 'invalid' : 'selected';
          entry.value = String(c.el.value || '').toLowerCase();
          entry.hex = c.color && c.color.hexEl ? c.color.hexEl.value : entry.value;
          entry.hexInvalid = !!col.hexInvalid;
          entry.percent = wfRound(col.percent, 3);
          entry.focused = !!col.focused;
          entry.open = !!(c.color && c.color.open);
          entry.activeIndex = c.color ? c.color.activeIndex : 0;
        } else if (c.kind === 'filedrop') {
          const fs = c.filedropState;
          entry.state = fs.invalid ? 'invalid' : fs.over ? 'over' : fs.count > 0 ? 'filled' : 'empty';
          entry.count = fs.count;
          entry.size = fs.size;
          entry.percent = wfRound(fs.percent, 3);
          entry.names = c.filedrop ? c.filedrop.files.map((file) => file.name) : [];
          entry.maxFiles = c.filedrop ? c.filedrop.maxFiles : 0;
          entry.maxSize = c.filedrop ? c.filedrop.maxSize : 0;
          entry.over = !!fs.over;
          entry.dragging = !!fs.dragging;
          entry.focused = !!fs.focused;
        } else if (c.kind === 'range') {
          const rs = c.rangeState;
          entry.state = 'ready';
          entry.values = [rs.lo, rs.hi];
          entry.min = rs.min;
          entry.max = rs.max;
          entry.gap = rs.gap;
          const rangeSpan = rs.max - rs.min || 1;
          entry.percent = [
            wfRound((rs.lo - rs.min) / rangeSpan, 3),
            wfRound((rs.hi - rs.min) / rangeSpan, 3),
          ];
          entry.span = wfRound((rs.hi - rs.lo) / rangeSpan, 3);
          entry.active = rs.active;
          entry.dragging = !!rs.dragging;
          entry.focused = !!(c.range && c.range.focused);
        } else if (c.kind === 'rating') {
          const r = c.rating;
          entry.state = r ? r.state : 'empty';
          entry.value = r && r.value != null ? r.value : null;
          entry.index = r ? r.index : -1;
          entry.max = r ? r.max : 0;
          entry.percent = wfRound(r ? r.percent : WF_RATING_FILL.empty, 3);
          entry.hover = r ? r.hover : 0;
          entry.focused = !!(r && r.focused);
        } else if (c.kind === 'tag') {
          const tg = c.tag;
          entry.state = tg ? tg.state : 'empty';
          entry.tags = tg ? tg.tags.slice() : [];
          entry.count = tg ? tg.tags.length : 0;
          entry.max = tg ? tg.max : 0;
          entry.percent = wfRound(tg ? tg.percent : WF_TAG_FILL.base, 3);
          entry.focused = !!(tg && tg.focused);
          entry.caret = wfRound(tg ? tg.caret : 0.5, 3);
        } else if (c.kind === 'password') {
          const pw = c.password;
          entry.state = pw ? pw.state : 'empty';
          entry.strength = pw ? pw.strength : 'empty';
          entry.score = pw ? pw.score : 0;
          entry.drops = pw ? pw.dropEls.length : 0;
          entry.percent = wfRound(pw ? pw.percent : WF_PASSWORD_FILL.empty, 3);
          entry.focused = !!(pw && pw.focused);
          entry.invalid = !!(pw && pw.invalid);
        } else if (c.kind === 'calendar') {
          const cal = c.calendar;
          entry.state = cal && cal.selected ? 'selected' : 'empty';
          entry.value = cal ? cal.selected : '';
          entry.year = cal ? cal.viewY : 0;
          entry.month = cal ? cal.viewM + 1 : 0;
          entry.title = cal && cal.titleEl ? cal.titleEl.textContent : '';
          entry.active = cal ? cal.active : '';
          entry.today = cal ? cal.today : '';
          entry.percent = wfRound(cal ? cal.percent : WF_CALENDAR_FILL.empty, 3);
          entry.focused = !!(cal && cal.focused);
        } else if (c.kind === 'breadcrumb') {
          const bc = c.breadcrumb;
          entry.state = 'ready';
          entry.items = bc ? bc.items.length : 0;
          entry.currentIndex = bc ? bc.currentIndex : -1;
          entry.percent = wfRound(WF_BREADCRUMB_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'pagination') {
          const pg = c.pagination;
          entry.state = 'ready';
          entry.current = pg ? pg.current : 1;
          entry.total = pg ? pg.total : 0;
          entry.pages = pg ? pg.visible.slice() : [];
          entry.ellipsis = pg ? pg.ellipsisCount : 0;
          entry.percent = wfRound(pg ? pg.percent : WF_PAGINATION_FILL.base, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'stepper') {
          const st = c.stepper;
          entry.state = 'ready';
          entry.current = st ? st.current + 1 : 1;
          entry.index = st ? st.current : 0;
          const cur = st && st.steps[st.current] ? st.steps[st.current] : null;
          entry.step = cur ? cur.value : '';
          entry.label = cur ? cur.label : '';
          entry.completed = st ? st.current : 0;
          entry.total = st ? st.steps.length : 0;
          entry.percent = wfRound(st ? st.percent : WF_STEPPER_FILL.base, 3);
        } else if (c.kind === 'tree') {
          const tr = c.tree;
          const sel = tr && tr.selected >= 0 && tr.items[tr.selected] ? tr.items[tr.selected] : null;
          entry.state = 'ready';
          entry.selected = sel ? sel.value : null;
          entry.selectedId = sel ? sel.el.id || null : null;
          entry.selectedLabel = sel ? sel.label : null;
          entry.selectedIndex = tr ? tr.selected : -1;
          entry.visible = tr ? tr.visibleCount : 0;
          entry.total = tr ? tr.items.length : 0;
          entry.expanded = tr ? tr.items.filter((it) => it.expanded === true).length : 0;
          entry.percent = wfRound(WF_TREE_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
          entry.focusY = wfRound(c.pool.focusY === undefined ? 0.5 : c.pool.focusY, 3);
        } else if (c.kind === 'bottomtabs') {
          const bt = c.bottomtabs;
          const act = bt && bt.tabs[bt.index] ? bt.tabs[bt.index] : null;
          entry.state = 'selected';
          entry.selectedIndex = bt ? bt.index : 0;
          entry.selectedId = act ? act.el.getAttribute('data-water-tab') || act.el.id || null : null;
          entry.href = act ? act.el.getAttribute('href') : null;
          entry.tabs = bt ? bt.tabs.length : 0;
          entry.percent = 0;
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'commandpalette') {
          const pal = c.palette;
          entry.state = pal && pal.open ? 'open' : 'closed';
          entry.open = !!(pal && pal.open);
          entry.query = pal ? pal.query : '';
          entry.results = pal ? pal.results : 0;
          entry.total = pal ? pal.items.length : 0;
          entry.active = pal ? pal.active : -1;
          entry.percent = wfRound(pal ? pal.percent : WF_COMMANDPALETTE_FILL.closed, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'toc') {
          const toc = c.toc;
          const cur = toc && toc.links[toc.active] ? toc.links[toc.active] : null;
          entry.state = 'active';
          entry.active = toc ? toc.active : 0;
          entry.total = toc ? toc.links.length : 0;
          entry.activeId = cur ? cur.id : '';
          entry.activeLabel = cur ? cur.label : '';
          entry.percent = wfRound(toc ? toc.percent : WF_TOC_FILL.base, 3);
          entry.focus = wfRound(c.focus || 0, 3);
          entry.focusY = wfRound(c.pool.focusY === undefined ? 0.5 : c.pool.focusY, 3);
        } else if (c.kind === 'notifications') {
          const nf = c.notifs;
          entry.state = nf && nf.open ? 'open' : 'closed';
          entry.open = !!(nf && nf.open);
          entry.unread = nf ? nf.items.filter((it) => it.unread).length : 0;
          entry.total = nf ? nf.items.length : 0;
          entry.percent = wfRound(nf ? nf.percent : WF_NOTIFICATIONS_FILL.closed, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'drawer') {
          const dr = c.drawer;
          entry.state = dr && dr.open ? 'open' : 'closed';
          entry.open = !!(dr && dr.open);
          entry.side = dr ? dr.side : 'right';
          entry.percent = wfRound(dr ? dr.percent : WF_DRAWER_FILL.closed, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'popover') {
          const po = c.popover;
          entry.state = po && po.open ? 'open' : 'closed';
          entry.open = !!(po && po.open);
          entry.percent = wfRound(po ? po.percent : WF_POPOVER_FILL.closed, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'alert') {
          const al = c.alert;
          entry.state = al && al.dismissed ? 'dismissed' : al ? al.level : 'info';
          entry.level = al ? al.level : 'info';
          entry.dismissed = !!(al && al.dismissed);
          entry.percent = wfRound(al ? al.percent : WF_ALERT_FILL.info, 3);
          entry.zone = c.pool.zone || 0;
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'skeleton') {
          const sk = c.skeleton;
          entry.state = sk ? sk.state : 'loading';
          entry.busy = !!(sk && sk.state === 'loading');
          entry.lines = sk ? sk.lines : 0;
          entry.percent = wfRound(WF_SKELETON_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'spinner') {
          entry.state = 'spinning';
          entry.spinning = true;
          entry.percent = wfRound(WF_SPINNER_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'empty') {
          entry.state = 'ready';
          entry.percent = wfRound(WF_EMPTY_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'avatar') {
          const av = c.avatar;
          entry.state = av ? av.level : 'offline';
          entry.level = av ? av.level : 'offline';
          entry.percent = wfRound(av ? av.percent : WF_AVATAR_FILL.offline, 3);
          entry.zone = c.pool.zone || 0;
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'progressring') {
          const ps = c.progressState;
          entry.indeterminate = !!ps.indeterminate;
          entry.value = ps.value;
          entry.min = ps.min;
          entry.max = ps.max;
          entry.percent = wfRound(ps.percent, 3);
          entry.state = ps.indeterminate ? 'indeterminate' : ps.percent >= 1 ? 'full' : 'filling';
        } else if (c.kind === 'datagrid') {
          const dg = c.datagrid;
          entry.state = dg && dg.sortDirection ? 'sorted' : dg && dg.selected.length ? 'selected' : 'ready';
          entry.rows = dg ? dg.rows.length : 0;
          entry.headers = dg ? dg.headers.length : 0;
          entry.selectedRows = dg ? dg.selected.slice() : [];
          entry.count = dg ? dg.selected.length : 0;
          entry.activeRow = dg ? dg.activeRow : -1;
          entry.activeCol = dg ? dg.activeCol : -1;
          entry.editing = !!(dg && dg.editing);
          entry.sortColumn = dg ? dg.sortColumn : null;
          entry.sortDirection = dg ? dg.sortDirection : null;
          entry.percent = wfRound(WF_DATAGRID_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
          entry.focusY = wfRound(c.pool.focusY === undefined ? 0.5 : c.pool.focusY, 3);
        } else if (c.kind === 'accordion') {
          entry.state = c.expanded ? 'open' : 'closed';
          entry.expanded = !!c.expanded;
          entry.panelId = c.disclosurePanels[0] && c.disclosurePanels[0].el ? c.disclosurePanels[0].el.id || null : null;
          entry.panels = c.disclosurePanels.length;
          entry.percent = wfRound(c.fillTarget, 3);
        } else if (c.kind === 'list' || c.kind === 'streamlist') {
          const li = c.list;
          const cur = li && li.selected >= 0 && li.rows[li.selected] ? li.rows[li.selected] : null;
          entry.state = cur ? 'selected' : 'ready';
          entry.selectedIndex = li ? li.selected : -1;
          entry.selectedLabel = cur ? cur.label : null;
          entry.href = cur ? cur.href : null;
          entry.rows = li ? li.rows.length : 0;
          entry.activeRow = li ? li.activeRow : -1;
          entry.percent = wfRound(wfListFill(c.kind), 3);
          entry.focus = wfRound(c.focus || 0, 3);
          entry.focusY = wfRound(c.pool.focusY === undefined ? 0.5 : c.pool.focusY, 3);
        } else if (c.kind === 'timeline') {
          const tl = c.timeline;
          entry.state = tl && tl.revealedCount > 0 ? 'revealed' : 'ready';
          entry.revealed = tl ? tl.revealedCount : 0;
          entry.total = tl ? tl.rows.length : 0;
          entry.activeRow = tl ? tl.activeRow : -1;
          entry.percent = wfRound(tl ? tl.percent : WF_TIMELINE_FILL.base, 3);
          entry.focus = wfRound(c.focus || 0, 3);
          entry.focusY = wfRound(c.pool.focusY === undefined ? 0.5 : c.pool.focusY, 3);
        } else if (c.kind === 'stat') {
          const st = c.stat;
          entry.state = st ? st.level : 'neutral';
          entry.level = st ? st.level : 'neutral';
          entry.percent = wfRound(st ? st.percent : WF_STAT_FILL.neutral, 3);
          entry.zone = c.pool.zone || 0;
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'sparkline') {
          const sp = c.sparkline;
          entry.state = 'ready';
          entry.points = sp ? sp.points : 0;
          entry.percent = wfRound(sp ? sp.percent : WF_SPARKLINE_FILL, 3);
        } else if (c.kind === 'codeblock') {
          const cb = c.codeblock;
          entry.state = 'ready';
          entry.copied = !!(cb && cb.copied);
          entry.lines = cb ? cb.lines : 0;
          entry.percent = wfRound(cb ? cb.percent : WF_CODEBLOCK_FILL, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'carousel') {
          const ca = c.carousel;
          entry.state = 'ready';
          entry.index = ca ? ca.index : 0;
          entry.total = ca ? ca.slides.length : 0;
          entry.label = ca ? ca.label : '';
          entry.percent = wfRound(ca ? ca.percent : WF_CAROUSEL_FILL.base, 3);
          entry.focus = wfRound(c.pool.focus === undefined ? 0.5 : c.pool.focus, 3);
        } else if (c.kind === 'imagezoom') {
          const iz = c.imagezoom;
          entry.open = !!(iz && iz.open);
          entry.state = entry.open ? 'open' : 'closed';
          entry.percent = wfRound(iz ? iz.percent : WF_IMAGEZOOM_FILL.closed, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'divider') {
          const dv = c.divider;
          entry.state = 'ready';
          entry.label = dv ? dv.label : '';
          entry.percent = wfRound(dv ? dv.percent : WF_DIVIDER_FILL, 3);
        } else if (c.kind === 'scrollarea') {
          const sa = c.scrollarea;
          entry.state = 'ready';
          entry.percent = wfRound(sa ? sa.percent : WF_SCROLLAREA_FILL, 3);
          entry.atTop = !!(sa && sa.atTop);
          entry.atBottom = !!(sa && sa.atBottom);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'split') {
          const sp = c.split;
          entry.state = sp ? sp.state : 'ready';
          entry.ratio = wfRound(sp ? sp.ratio : 0.5, 3);
          entry.value = sp ? Math.round(sp.ratio * 100) : 50;
          entry.min = sp ? sp.minPx : 120;
          entry.percent = wfRound(WF_SPLIT_FILL, 3);
        } else if (c.kind === 'backtotop') {
          const bt = c.backtotop;
          entry.visible = !!(bt && bt.visible);
          entry.state = entry.visible ? 'shown' : 'hidden';
          entry.progress = wfRound(bt ? bt.progress : 0, 3);
          entry.percent = wfRound(bt ? bt.percent : 0, 3);
        } else if (c.kind === 'sticky') {
          const s = c.sticky;
          entry.state = s ? s.state : 'expanded';
          entry.condensed = !!(s && s.condensed);
          entry.threshold = s ? s.threshold : 24;
          entry.top = wfRound(s ? s.top : 0, 1);
          entry.percent = wfRound(s ? s.percent : WF_STICKY_FILL.expanded, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'wave') {
          const w = c.wave;
          entry.state = 'ready';
          entry.layers = w ? w.layers : 3;
          entry.percent = wfRound(w ? w.percent : WF_WAVE_FILL, 3);
        } else if (c.kind === 'gauge') {
          const g = c.gauge;
          entry.state = g ? g.zone : 'normal';
          entry.zone = g ? g.zone : 'normal';
          entry.value = g ? g.value : 0;
          entry.min = g ? g.min : 0;
          entry.max = g ? g.max : 100;
          entry.low = g ? g.low : 25;
          entry.high = g ? g.high : 75;
          entry.percent = wfRound(g ? g.percent : 0, 3);
        } else if (c.kind === 'bubbles') {
          const b = c.bubbles;
          entry.state = 'loading';
          entry.bubbles = b ? b.count : 0;
          entry.count = b ? b.count : 0;
          entry.percent = wfRound(b ? b.percent : WF_BUBBLES_FILL, 3);
        } else if (c.kind === 'frozen') {
          entry.state = c.frozen ? 'frozen' : 'active';
          entry.percent = wfRound(c.frozen ? WF_FROZEN_FILL.frozen : WF_FROZEN_FILL.active, 3);
          entry.focus = wfRound(c.focus || 0, 3);
        } else if (c.kind === 'rain') {
          const r = c.rain;
          entry.state = r && r.paused ? 'paused' : 'falling';
          entry.paused = !!(r && r.paused);
          entry.drops = r ? r.count : 0;
          entry.percent = wfRound(r ? r.percent : WF_RAIN_FILL, 3);
        } else if (c.kind === 'tidechart') {
          const tc = c.tidechart;
          entry.state = 'ready';
          entry.points = tc ? tc.points : 0;
          entry.highs = tc ? tc.highs : 0;
          entry.lows = tc ? tc.lows : 0;
          entry.percent = wfRound(tc ? tc.percent : WF_TIDECHART_FILL, 3);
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
    if (control.kind === 'dialog' || control.kind === 'puddledialog') this._applyDialogTheme(control);
    if (control.kind === 'commandpalette') this._applyCommandpaletteTheme(control);
    if (control.kind === 'drawer') this._applyDrawerTheme(control);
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
    if (sig !== prevSig || reason === 'api') {
      this._themeEpoch += 1;
      // A theme capture still loading the previous theme is now stale: abort
      // it so the debounced recapture for the latest theme is not blocked
      // behind it.
      if (this._themeCaptureAbort) this._themeCaptureAbort.abort();
    }
    if (opts.emit !== false) this._emitTheme(this.root, null);
    if (this.state.mode !== 'webgl') return;
    this._renderThemeNow();
    if (opts.recapture) this._scheduleThemeRecapture();
  }

  /**
   * Coalesce the backdrop recapture after a theme change.  The shader recolour
   * and CSS tokens apply synchronously in _refreshTheme; the page snapshot only
   * needs to catch up once the user stops cycling themes, so a rapid run of
   * theme clicks costs one recapture instead of one blocking capture per click.
   * Only one theme capture runs at a time: a click that lands while a capture
   * is in flight marks the pending capture dirty (and bumps _themeEpoch so the
   * stale snapshot is discarded) and a single coalesced follow-up runs as soon
   * as the in-flight capture ends.
   */
  _scheduleThemeRecapture() {
    if (this.state.destroyed) return;
    window.clearTimeout(this._themeRecaptureTimer);
    this._themeRecaptureTimer = window.setTimeout(() => {
      this._themeRecaptureTimer = 0;
      this._runThemeRecapture();
    }, WF_THEME_RECAPTURE_MS);
  }

  _runThemeRecapture() {
    if (this.state.destroyed || this.state.mode !== 'webgl') return;
    if (this._themeRecaptureInFlight || this._bootInFlight || this.state.windowInFlight) {
      this._themeRecaptureQueued = true;
      return;
    }
    if (this._themeRecaptureTimer) {
      window.clearTimeout(this._themeRecaptureTimer);
      this._themeRecaptureTimer = 0;
    }
    const epoch = this._themeEpoch;
    this._themeRecaptureQueued = false;
    this._themeRecaptureInFlight = true;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    this._themeCaptureAbort = controller;
    this._tryStartWater('theme')
      .catch(() => false)
      .then(() => {
        if (this._themeCaptureAbort === controller) this._themeCaptureAbort = null;
        this._themeRecaptureInFlight = false;
        if (this.state.destroyed || this.state.mode !== 'webgl') {
          this._themeRecaptureQueued = false;
          return;
        }
        if (!this._themeRecaptureQueued && epoch === this._themeEpoch) return;
        this._themeRecaptureQueued = false;
        // A click during this capture already scheduled a debounced recapture:
        // let that timer fire instead of restarting the capture immediately.
        if (this._themeRecaptureTimer) return;
        this._runThemeRecapture();
      });
  }

  /** Run a theme capture queued while another capture was in flight. */
  _flushThemeRecaptureQueue() {
    if (!this._themeRecaptureQueued || this._themeRecaptureInFlight) return;
    if (this.state.destroyed || this.state.mode !== 'webgl') return;
    if (this._bootInFlight || this.state.windowInFlight) return;
    this._themeRecaptureQueued = false;
    this._runThemeRecapture();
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
      kind === 'combobox' ||
      kind === 'number' ||
      kind === 'code' ||
      kind === 'search' ||
      kind === 'date' ||
      kind === 'time' ||
      kind === 'color' ||
      kind === 'filedrop' ||
      kind === 'range' ||
      kind === 'rating' ||
      kind === 'tag' ||
      kind === 'password' ||
      kind === 'calendar' ||
      kind === 'breadcrumb' ||
      kind === 'pagination' ||
      kind === 'stepper' ||
      kind === 'tree' ||
      kind === 'bottomtabs' ||
      kind === 'commandpalette' ||
      kind === 'toc' ||
      kind === 'notifications' ||
      kind === 'drawer' ||
      kind === 'popover' ||
      kind === 'alert' ||
      kind === 'skeleton' ||
      kind === 'spinner' ||
      kind === 'empty' ||
      kind === 'avatar' ||
      kind === 'progressring' ||
      kind === 'datagrid' ||
      kind === 'accordion' ||
      kind === 'list' ||
      kind === 'timeline' ||
      kind === 'stat' ||
      kind === 'sparkline' ||
      kind === 'codeblock' ||
      kind === 'carousel' ||
      kind === 'imagezoom' ||
      kind === 'divider' ||
      kind === 'scrollarea' ||
      kind === 'split' ||
      kind === 'backtotop' ||
      kind === 'sticky' ||
      kind === 'wave' ||
      kind === 'gauge' ||
      kind === 'bubbles' ||
      kind === 'driptooltip' ||
      kind === 'fountainmenu' ||
      kind === 'streamlist' ||
      kind === 'puddledialog' ||
      kind === 'frozen' ||
      kind === 'rain' ||
      kind === 'tidechart'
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
      frozen: false,
      frozenGuard: null,
      frozenOriginals: null,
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
        pointerHandled: false,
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
        fills: WF_TOOLTIP_FILL,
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
      number: null,
      numberState: { value: null, percent: WF_NUMBER_FILL.base, focused: false, invalid: false },
      code: null,
      codeState: { length: 0, filled: 0, total: 0, complete: false, percent: WF_CODE_FILL.base, focused: false, activeIndex: 0, invalid: false },
      search: null,
      searchState: { value: '', length: 0, focused: false, caret: 0.5, invalid: false, percent: WF_SEARCH_FILL.empty, results: null, total: 0 },
      date: null,
      dateState: { value: '', focused: false, invalid: false, percent: WF_DATE_FILL.empty },
      time: null,
      timeState: { value: '', focused: false, invalid: false, percent: WF_TIME_FILL.empty },
      color: null,
      colorState: { value: '#000000', percent: WF_COLOR_FILL, focused: false, invalid: false, hexInvalid: false },
      filedrop: null,
      filedropState: { count: 0, size: 0, percent: WF_FILEDROP_FILL.base, over: false, dragging: false, focused: false },
      range: null,
      rangeState: { min: 0, max: 100, gap: 0, lo: 0, hi: 100, active: 'max', dragging: false },
      rating: null,
      tag: null,
      password: null,
      calendar: null,
      breadcrumb: null,
      pagination: null,
      stepper: null,
      tree: null,
      bottomtabs: null,
      palette: null,
      toc: null,
      notifs: null,
      drawer: null,
      popover: null,
      alert: null,
      skeleton: null,
      spinner: null,
      empty: null,
      avatar: null,
      progressring: null,
      datagrid: null,
      list: null,
      timeline: null,
      stat: null,
      sparkline: null,
      codeblock: null,
      carousel: null,
      imagezoom: null,
      divider: null,
      scrollarea: null,
      split: null,
      backtotop: null,
      sticky: null,
      wave: null,
      gauge: null,
      bubbles: null,
      frozen: null,
      rain: null,
      tidechart: null,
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
        rangeStart: 0,
        rangeEnd: 1,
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
    else if (kind === 'number') this._setupNumber(control);
    else if (kind === 'code') this._setupCode(control);
    else if (kind === 'search') this._setupSearch(control);
    else if (kind === 'date') this._setupDate(control);
    else if (kind === 'time') this._setupTime(control);
    else if (kind === 'color') this._setupColor(control);
    else if (kind === 'filedrop') this._setupFiledrop(control);
    else if (kind === 'range') this._setupRange(control);
    else if (kind === 'rating') this._setupRating(control);
    else if (kind === 'tag') this._setupTag(control);
    else if (kind === 'password') this._setupPassword(control);
    else if (kind === 'calendar') this._setupCalendar(control);
    else if (kind === 'breadcrumb') this._setupBreadcrumb(control);
    else if (kind === 'pagination') this._setupPagination(control);
    else if (kind === 'stepper') this._setupStepper(control);
    else if (kind === 'tree') this._setupTree(control);
    else if (kind === 'bottomtabs') this._setupBottomtabs(control);
    else if (kind === 'commandpalette') this._setupCommandpalette(control);
    else if (kind === 'toc') this._setupToc(control);
    else if (kind === 'notifications') this._setupNotifications(control);
    else if (kind === 'drawer') this._setupDrawer(control);
    else if (kind === 'popover') this._setupPopover(control);
    else if (kind === 'alert') this._setupAlert(control);
    else if (kind === 'skeleton') this._setupSkeleton(control);
    else if (kind === 'spinner') this._setupSpinner(control);
    else if (kind === 'empty') this._setupEmpty(control);
    else if (kind === 'avatar') this._setupAvatar(control);
    else if (kind === 'progressring') this._setupProgressring(control);
    else if (kind === 'datagrid') this._setupDatagrid(control);
    else if (kind === 'accordion') this._setupAccordion(control);
    else if (kind === 'list') this._setupList(control);
    else if (kind === 'timeline') this._setupTimeline(control);
    else if (kind === 'stat') this._setupStat(control);
    else if (kind === 'sparkline') this._setupSparkline(control);
    else if (kind === 'codeblock') this._setupCodeblock(control);
    else if (kind === 'carousel') this._setupCarousel(control);
    else if (kind === 'imagezoom') this._setupImagezoom(control);
    else if (kind === 'divider') this._setupDivider(control);
    else if (kind === 'scrollarea') this._setupScrollarea(control);
    else if (kind === 'split') this._setupSplit(control);
    else if (kind === 'backtotop') this._setupBacktotop(control);
    else if (kind === 'sticky') this._setupSticky(control);
    else if (kind === 'wave') this._setupWave(control);
    else if (kind === 'gauge') this._setupGauge(control);
    else if (kind === 'bubbles') this._setupBubbles(control);
    else if (kind === 'driptooltip') this._setupDriptooltip(control);
    else if (kind === 'fountainmenu') this._setupFountainmenu(control);
    else if (kind === 'streamlist') this._setupStreamlist(control);
    else if (kind === 'puddledialog') this._setupPuddledialog(control);
    else if (kind === 'frozen') this._setupFrozen(control);
    else if (kind === 'rain') this._setupRain(control);
    else if (kind === 'tidechart') this._setupTidechart(control);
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
      else if (control.kind === 'code') this._syncCodeGeometry(control);
      else if (control.kind === 'breadcrumb') this._syncBreadcrumbGeometry(control);
      else if (control.kind === 'pagination') this._syncPaginationGeometry(control);
      else if (control.kind === 'stepper') this._syncStepperGeometry(control);
      else if (control.kind === 'tree') this._syncTreeGeometry(control);
      else if (control.kind === 'bottomtabs') this._syncBottomtabsGeometry(control);
      else if (control.kind === 'toc') this._syncTocGeometry(control);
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

  /** Overlay arrival — the same falling-drops + pool-open motion the Toast
   *  uses, shared by every popup and dialog (portals, native dialogs, drawers,
   *  palettes, tooltips and popovers). Reduced motion and the still-water CSS
   *  fallback skip the motion entirely; the overlay appears in place. */
  _startOverlayArrival(control, el) {
    if (!el || this.state.destroyed) return;
    const reduceMotion = !!this.state.reducedMotion || !!(this.mq && this.mq.matches);
    if (reduceMotion || this.state.mode !== 'webgl') return;
    this._clearOverlayArrival(el);
    // Drop the finished animation before re-adding the marker so a quick
    // reopen restarts the opening instead of keeping it at its end state.
    void el.offsetWidth;
    const rect = el.getBoundingClientRect();
    if (!(rect.width > 10 && rect.height > 10)) return;
    const arriveMs = WF_TOAST_ARRIVE_MS;
    el.style.setProperty('--wf-arrive-ms', `${arriveMs}ms`);
    el.setAttribute('data-water-arrive', '');
    const layer = this._spawnArrivalDrops(control, el, rect, WF_TOAST_DROP_COUNT);
    if (!this._overlayArrivals) this._overlayArrivals = new Map();
    const entry = { timer: 0, layer };
    entry.timer = window.setTimeout(() => {
      if (this._overlayArrivals && this._overlayArrivals.get(el) === entry) this._clearOverlayArrival(el);
      else {
        el.removeAttribute('data-water-arrive');
        el.style.removeProperty('--wf-arrive-ms');
        if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
      }
    }, arriveMs + 20);
    this._overlayArrivals.set(el, entry);
  }

  /** Falling-drops overlay for one overlay opening. Same geometry, theme and
   *  timing as the toast arrival; the layer is portalled to <body> (above the
   *  canvas, under the popup) and raised to the top layer with the Popover API
   *  when the overlay is a modal <dialog> so the drops fall over its backdrop. */
  _spawnArrivalDrops(control, targetEl, rect, count) {
    if (!document.body || !rect) return null;
    const n = wfToastDropCount(count, WF_TOAST_DROP_COUNT);
    const table = wfToastDropTable(n);
    const vw = window.innerWidth || document.documentElement.clientWidth || rect.width;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.5;
    const spread = Math.max(36, Math.min(rect.width * 0.4, 150));
    const layer = document.createElement('div');
    layer.className = 'wf-water-drops';
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('data-water-ui', '');
    const activeTheme = control.pool.theme || this.state.theme || wfResolveTheme('water');
    const vars = wfThemeCssVars(activeTheme);
    for (const prop of WF_THEME_CSS_VARS) layer.style.setProperty(prop, vars[prop]);
    const targetZ = parseFloat(window.getComputedStyle(targetEl).zIndex);
    if (Number.isFinite(targetZ)) layer.style.setProperty('--wf-z-pool', String(targetZ));
    for (let i = 0; i < n; i++) {
      const drop = document.createElement('span');
      drop.className = 'wf-water-drop';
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
      drop.style.setProperty('--wf-drop-delay', `${table.delays[i]}ms`);
      drop.style.setProperty('--wf-drop-dur', `${table.durs[i]}ms`);
      layer.appendChild(drop);
    }
    document.body.appendChild(layer);
    if (targetEl.tagName === 'DIALOG' && typeof layer.showPopover === 'function') {
      layer.setAttribute('popover', 'manual');
      try {
        layer.showPopover();
      } catch {
        layer.removeAttribute('popover');
      }
    }
    return layer;
  }

  _clearOverlayArrival(el) {
    if (!el) return;
    const entry = this._overlayArrivals && this._overlayArrivals.get(el);
    if (entry) {
      if (entry.timer) window.clearTimeout(entry.timer);
      const layer = entry.layer;
      if (layer) {
        try {
          if (typeof layer.hidePopover === 'function' && layer.matches(':popover-open')) layer.hidePopover();
        } catch {
          /* popover cleanup is best effort */
        }
        if (layer.parentNode) layer.parentNode.removeChild(layer);
      }
      this._overlayArrivals.delete(el);
    }
    if (el.style) el.style.removeProperty('--wf-arrive-ms');
    el.removeAttribute('data-water-arrive');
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

  _fieldFillForLength(length, conf = WF_FIELD_FILL) {
    const span = wfClamp(length / conf.fullLen, 0, 1);
    return conf.empty + conf.span * span;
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
  _fieldFillForValue(el, value, conf = WF_FIELD_FILL) {
    if (!value) return conf.empty;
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
          return conf.empty + conf.span * ratio;
        }
      }
    }
    return this._fieldFillForLength(value.length, conf);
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
      control.selectMenu.pointerHandled = true;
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
        control.selectMenu.pointerHandled = true;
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
      // synthetic clicks (assistive tech, element.click()) reach here. The flag
      // (not a time window) marks the click that completes a pointer press, so
      // a slow first open never lets its own trailing click toggle the list shut.
      if (menu.pointerHandled) {
        menu.pointerHandled = false;
        return;
      }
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
      hoverTarget: 0,
      hoverU: 0.5,
      hoverV: 0.5,
      theme: control.pool.theme || null,
    };
    this._attachPortalHover(menu.pool, menuEl);
    this._applySelectMenuTheme(control);
    if (this.state.renderer && !this.state.renderer.pools.has(menu.pool.name)) {
      this.state.renderer.addPool(menu.pool);
    }

    this._on(menuEl, 'mousedown', (event) => {
      menu.menuPointerAt = Date.now();
      menu.pointerHandled = true;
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
    // Pages with a fixed bottom dock publish its reserved strip as
    // --wf-bottom-inset; keep the portal above it instead of the viewport edge.
    const liftRaw = getComputedStyle(document.documentElement).getPropertyValue('--wf-bottom-inset');
    const bottomLimit = vh - margin - Math.max(0, parseFloat(liftRaw) || 0);
    const width = Math.max(140, Math.min(poolRect.width || 220, vw - margin * 2));
    const left = wfClamp(poolRect.left, margin, Math.max(margin, vw - margin - width));
    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = '0px';
    menuEl.style.width = `${Math.round(width)}px`;
    menuEl.style.maxHeight = 'none';
    listEl.style.maxHeight = 'none';
    const natural = listEl.scrollHeight + pad;
    const availBelow = bottomLimit - poolRect.bottom - gap;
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
    if (top + height > bottomLimit) top = Math.max(margin, bottomLimit - height);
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
    this._startOverlayArrival(control, menu.el);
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
    this._clearOverlayArrival(menu.el);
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
      hoverTarget: 0,
      hoverU: 0.5,
      hoverV: 0.5,
      theme: control.pool.theme || this.state.theme || null,
    };
    this._attachPortalHover(pool, el);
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
    if (control.date && control.date.el) list.push(control.date);
    if (control.time && control.time.el) list.push(control.time);
    if (control.color && control.color.el) list.push(control.color);
    if (control.notifs && control.notifs.el) list.push(control.notifs);
    if (control.popover && control.popover.el) list.push(control.popover);
    return list;
  }

  _closeAllNewOverlays() {
    for (const control of this.controls) {
      if ((control.kind === 'menu' || control.kind === 'fountainmenu') && control.menu.open) {
        this._closeMenu(control, { source: 'resize' });
      } else if (control.kind === 'combobox' && control.combobox.open) this._closeCombobox(control);
      else if ((control.kind === 'tooltip' || control.kind === 'driptooltip') && control.tooltip.shown) {
        this._setTooltipShown(control, false, { source: 'resize' });
      }
      else if (control.kind === 'date' && control.date && control.date.open) this._closeDate(control);
      else if (control.kind === 'time' && control.time && control.time.open) this._closeTime(control);
      else if (control.kind === 'color' && control.color && control.color.open) this._closeColor(control);
      else if (control.kind === 'notifications' && control.notifs && control.notifs.open) {
        this._setNotificationsOpen(control, false, { source: 'resize', returnFocus: false });
      } else if (control.kind === 'popover' && control.popover && control.popover.open) {
        this._setPopoverOpen(control, false, { source: 'resize', returnFocus: false });
      }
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

  _positionListPanel(control, popup, minWidth = 140, maxWidth = 0) {
    const el = popup.el;
    const listEl = popup.listEl;
    if (!el || !listEl) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 8;
    const gap = 8;
    const pad = 12;
    // Pages with a fixed bottom dock publish its reserved strip as
    // --wf-bottom-inset; keep the portal above it instead of the viewport edge.
    const liftRaw = getComputedStyle(document.documentElement).getPropertyValue('--wf-bottom-inset');
    const bottomLimit = vh - margin - Math.max(0, parseFloat(liftRaw) || 0);
    let width = Math.max(minWidth, Math.min(poolRect.width || 220, vw - margin * 2));
    if (maxWidth > 0) width = Math.min(width, maxWidth);
    width = Math.min(width, Math.max(minWidth, vw - margin * 2));
    const left = wfClamp(poolRect.left, margin, Math.max(margin, vw - margin - width));
    el.style.left = `${Math.round(left)}px`;
    el.style.top = '0px';
    el.style.width = `${Math.round(width)}px`;
    el.style.maxHeight = 'none';
    listEl.style.maxHeight = 'none';
    const natural = listEl.scrollHeight + pad;
    const availBelow = bottomLimit - poolRect.bottom - gap;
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
    if (top + height > bottomLimit) top = Math.max(margin, bottomLimit - height);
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
    const fill = (menu.fills = control.kind === 'fountainmenu' ? WF_FOUNTAINMENU_FILL : WF_MENU_FILL);
    control.fillTarget = open ? fill.open : fill.closed;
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
      className: control.kind === 'fountainmenu' ? 'wf-menu wf-fountainmenu' : 'wf-menu',
    });
    if (control.kind === 'fountainmenu') {
      for (let i = 0; i < 3; i += 1) {
        const jet = document.createElement('span');
        jet.className = 'wf-fountainmenu__jet';
        jet.setAttribute('aria-hidden', 'true');
        base.el.appendChild(jet);
      }
    }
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
    if (menu.el) this._startOverlayArrival(control, menu.el);
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'open', open: true, source: opts.source || 'trigger' });
    void opts;
  }

  _closeMenu(control, opts = {}) {
    const menu = control.menu;
    if (!menu || !menu.open) return;
    menu.open = false;
    this._clearOverlayArrival(menu.el);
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
      dlg.setAttribute('data-water-dialog', control.kind === 'puddledialog' ? 'puddle' : '');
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
        // A close() from the previous open queues its native `close` event; if
        // the dialog was reopened before that event ran, ignore the stale one.
        if (dlg.open) return;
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
    const fill = control.kind === 'puddledialog' ? WF_PUDDLEDIALOG_FILL : WF_DIALOG_FILL;
    control.fillTarget = open ? fill.open : fill.closed;
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
  }

  _syncDialogClosed(control, source) {
    const d = control.dialog;
    d.open = false;
    this._clearOverlayArrival(d.el);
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
      this._startOverlayArrival(control, d.el);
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
    const fills = (tp.fills = control.kind === 'driptooltip' ? WF_DRIPTOOLTIP_FILL : WF_TOOLTIP_FILL);
    el.setAttribute('data-water-state', 'hidden');
    control.poolEl.setAttribute('data-water-state', 'hidden');
    control.fillTarget = fills.trigger;
    control.fillDisplay = fills.trigger;
    control.poolEl.style.setProperty('--wf-fill', fills.trigger.toFixed(4));
    control.pool.fill = fills.trigger;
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
    const fills = tp.fills || (tp.fills = control.kind === 'driptooltip' ? WF_DRIPTOOLTIP_FILL : WF_TOOLTIP_FILL);
    const base = this._createPortalBase(control, 'bubble', 'tip', {
      role: 'tooltip',
      className: control.kind === 'driptooltip' ? 'wf-tooltip wf-tooltip--drip' : 'wf-tooltip',
    });
    if (control.kind === 'driptooltip') {
      const dropEl = document.createElement('span');
      dropEl.className = 'wf-tooltip__drop';
      dropEl.setAttribute('aria-hidden', 'true');
      base.el.appendChild(dropEl);
    }
    const textEl = document.createElement('span');
    textEl.className = 'wf-tooltip__text';
    textEl.textContent = tp.sourceText;
    base.el.appendChild(textEl);
    tp.id = base.id;
    tp.el = base.el;
    tp.textEl = textEl;
    tp.pool = base.pool;
    tp.fillTarget = fills.bubble;
    tp.fillDisplay = fills.bubble;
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
      const fills = tp.fills || (tp.fills = control.kind === 'driptooltip' ? WF_DRIPTOOLTIP_FILL : WF_TOOLTIP_FILL);
      tp.el.style.setProperty('--wf-fill', fills.bubble.toFixed(4));
      this._positionTooltip(control);
      this._startOverlayArrival(control, tp.el);
      tp.focusTarget = 0.5;
      tp.focusDisplay = 0.5;
      tp.current = 1;
      if (tp.pool) {
        tp.presenceDisplay = Math.min(tp.presenceDisplay || 0, 0.04);
        tp.pool.alpha = tp.presenceDisplay;
        tp.pool.current = 1;
        tp.pool.fill = fills.bubble;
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
    this._clearOverlayArrival(tp.el);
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
    this._startOverlayArrival(control, cb.el);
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
    this._clearOverlayArrival(cb.el);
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

  /* ---- Number stepper — real <input type="number"> between two water buttons ---- */

  _setupNumber(control) {
    const el = control.el;
    const min = Number.isFinite(parseFloat(el.min)) ? parseFloat(el.min) : 0;
    let max = Number.isFinite(parseFloat(el.max)) ? parseFloat(el.max) : 100;
    if (!(max > min)) max = min + 100;
    let step = parseFloat(el.step);
    if (!Number.isFinite(step) || step <= 0) step = 1;
    const label = this._triggerLabel(el, 'Number');
    const mkBtn = (dir) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wf-number__btn wf-number__btn--${dir > 0 ? 'inc' : 'dec'}`;
      btn.setAttribute('data-water-ui', '');
      btn.setAttribute('data-water-step', String(dir));
      btn.setAttribute('aria-label', `${label} ${dir > 0 ? 'increase' : 'decrease'}`);
      btn.textContent = dir > 0 ? '+' : '\u2212';
      return btn;
    };
    const dec = mkBtn(-1);
    const inc = mkBtn(1);
    control.poolEl.insertBefore(dec, el);
    control.poolEl.insertBefore(inc, el.nextSibling);
    control.number = {
      min,
      max,
      step,
      decBtn: dec,
      incBtn: inc,
      holdTimer: 0,
      holdInterval: 0,
      holdAt: -1e9,
      internal: false,
    };
    const startHold = (dir, btn) => {
      if (btn.disabled) return;
      control.number.holdAt = Date.now();
      this._numberStep(control, dir, 'button');
      this._stopNumberHold(control);
      control.number.holdTimer = window.setTimeout(() => {
        control.number.holdTimer = 0;
        control.number.holdInterval = window.setInterval(() => {
          if (btn.disabled) {
            this._stopNumberHold(control);
            return;
          }
          this._numberStep(control, dir, 'hold');
        }, 110);
      }, 420);
    };
    for (const pair of [[dec, -1], [inc, 1]]) {
      const btn = pair[0];
      const dir = pair[1];
      this._on(btn, 'pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();
        startHold(dir, btn);
      });
      this._on(btn, 'pointerup', () => this._stopNumberHold(control));
      this._on(btn, 'pointercancel', () => this._stopNumberHold(control));
      this._on(btn, 'pointerleave', () => this._stopNumberHold(control));
      this._on(btn, 'click', (event) => {
        if (this.state.destroyed) return;
        if (Date.now() - control.number.holdAt < 900) return;
        event.preventDefault();
        this._numberStep(control, dir, 'click');
      });
    }
    this._on(window, 'pointerup', () => this._stopNumberHold(control));
    this._on(window, 'pointercancel', () => this._stopNumberHold(control));
    this._on(window, 'blur', () => this._stopNumberHold(control));
    this._syncNumberFromValue(control, { initial: true });
    this._on(el, 'input', () => {
      if (!control.number.internal) this._onNumberInput(control);
    });
    this._on(el, 'change', () => {
      if (!control.number.internal) this._onNumberChange(control);
    });
    this._on(el, 'focus', () => this._onNumberFocus(control));
    this._on(el, 'blur', () => {
      control.numberState.focused = false;
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncNumberFromValue(control);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _stopNumberHold(control) {
    const num = control.number;
    if (!num) return;
    if (num.holdTimer) {
      window.clearTimeout(num.holdTimer);
      num.holdTimer = 0;
    }
    if (num.holdInterval) {
      window.clearInterval(num.holdInterval);
      num.holdInterval = 0;
    }
  }

  _numberRead(control) {
    const el = control.el;
    const num = control.number;
    const min = num ? num.min : 0;
    const max = num ? num.max : 100;
    const raw = String(el.value == null ? '' : el.value).trim();
    let badInput = false;
    try {
      badInput = !!(el.validity && el.validity.badInput);
    } catch {
      badInput = false;
    }
    if (raw === '' && !badInput) return { value: null, empty: true, invalid: false };
    if (badInput || raw === '') return { value: null, empty: false, invalid: true };
    const n = Number(raw);
    if (!Number.isFinite(n)) return { value: null, empty: false, invalid: true };
    let rangeBad = false;
    try {
      rangeBad = !!(el.validity && (el.validity.rangeOverflow || el.validity.rangeUnderflow));
    } catch {
      rangeBad = false;
    }
    if (n < min || n > max) rangeBad = true;
    return { value: n, empty: false, invalid: rangeBad };
  }

  _numberSnap(min, max, step, value) {
    const decimals = (String(step).split('.')[1] || '').length;
    const clamped = wfClamp(value, min, max);
    const snapped = min + Math.round((clamped - min) / step) * step;
    return wfRound(wfClamp(snapped, min, max), Math.min(6, Math.max(0, decimals)));
  }

  _syncNumberFromValue(control, opts = {}) {
    const el = control.el;
    const num = control.number;
    const read = this._numberRead(control);
    const invalid = read.invalid || this._fieldInvalid(el);
    const prev = control.numberState || { value: null, percent: WF_NUMBER_FILL.base, focused: false, invalid: false };
    const min = num ? num.min : 0;
    const max = num ? num.max : 100;
    const t = read.value === null ? 0 : wfClamp((read.value - min) / (max - min || 1), 0, 1);
    const percent = WF_NUMBER_FILL.base + WF_NUMBER_FILL.span * t;
    control.numberState = {
      value: read.value,
      percent,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      invalid,
    };
    const state = invalid ? 'invalid' : read.value === null ? (read.empty ? 'empty' : 'invalid') : 'filled';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (num) {
      const v = read.value;
      num.decBtn.disabled = v !== null && v <= min;
      num.incBtn.disabled = v !== null && v >= max;
    }
    return state;
  }

  _numberBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(0.5, 0.54, {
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
  }

  _onNumberInput(control) {
    const el = control.el;
    const prev = control.numberState ? { ...control.numberState } : { value: null, invalid: false };
    this._syncNumberFromValue(control);
    const ns = control.numberState;
    const changed = ns.value !== prev.value || ns.invalid !== prev.invalid;
    if (!changed) return;
    const prevN = prev.value === null ? -Infinity : prev.value;
    const nextN = ns.value === null ? -Infinity : ns.value;
    this._numberBurst(control, nextN >= prevN);
    const num = control.number;
    dispatchWaterEvent(el, 'waterflow:input', {
      value: ns.value,
      number: ns.value,
      min: num.min,
      max: num.max,
      step: num.step,
      percent: ns.percent,
    });
  }

  _onNumberChange(control) {
    const state = this._syncNumberFromValue(control);
    const ns = control.numberState;
    dispatchWaterEvent(control.el, 'waterflow:state', { state, value: ns.value, percent: ns.percent });
  }

  _onNumberFocus(control) {
    control.numberState.focused = true;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _numberStep(control, dir, source) {
    const el = control.el;
    const num = control.number;
    if (!num) return;
    const read = this._numberRead(control);
    const current = read.invalid && !read.empty ? null : read.value;
    let next;
    if (current === null) {
      next = this._numberSnap(num.min, num.max, num.step, dir > 0 ? num.min : num.max);
    } else {
      const base = this._numberSnap(num.min, num.max, num.step, current);
      next = this._numberSnap(num.min, num.max, num.step, base + dir * num.step);
    }
    const prev = control.numberState.value;
    const str = String(next);
    if (el.value !== str) el.value = str;
    const state = this._syncNumberFromValue(control);
    const ns = control.numberState;
    if (ns.value === prev && state !== 'invalid' && !read.invalid) return;
    this._numberBurst(control, prev === null || next >= prev);
    num.internal = true;
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch {
      /* events are best effort */
    } finally {
      num.internal = false;
    }
    dispatchWaterEvent(el, 'waterflow:input', {
      value: ns.value,
      number: ns.value,
      min: num.min,
      max: num.max,
      step: num.step,
      percent: ns.percent,
    });
    dispatchWaterEvent(el, 'waterflow:state', { state, value: ns.value, percent: ns.percent });
    void source;
  }

  _setNumberValue(control, value) {
    const num = control.number;
    if (!num) return;
    const next = value === null ? null : this._numberSnap(num.min, num.max, num.step, value);
    const prev = control.numberState.value;
    const str = next === null ? '' : String(next);
    if (control.el.value !== str) control.el.value = str;
    const state = this._syncNumberFromValue(control);
    const ns = control.numberState;
    if (ns.value !== prev || state === 'invalid') {
      this._numberBurst(control, next !== null && (prev === null || next >= prev));
    }
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: ns.value,
      number: ns.value,
      min: num.min,
      max: num.max,
      step: num.step,
      percent: ns.percent,
    });
    dispatchWaterEvent(control.el, 'waterflow:state', { state, value: ns.value, percent: ns.percent });
  }

  /* ---- One-time code — real single-character inputs in one water channel ---- */

  _setupCode(control) {
    const group = control.el;
    const cellEls = Array.from(group.querySelectorAll('input'));
    const cells = cellEls.map((cell) => ({ el: cell, originalAttrs: captureAttrs(cell, ['inputmode', 'autocomplete', 'maxlength', 'aria-label', 'data-water-state', 'tabindex']) }));
    const numeric =
      String(group.getAttribute('data-water-pattern') || '').toLowerCase() === 'numeric' ||
      cells.some((item) => String(item.el.getAttribute('inputmode') || '').toLowerCase() === 'numeric');
    const total = cells.length;
    control.code = {
      cells,
      numeric,
      activeIndex: 0,
      focused: false,
      wasComplete: false,
      internal: false,
    };
    for (let i = 0; i < cells.length; i += 1) {
      const cell = cells[i].el;
      cell.setAttribute('inputmode', numeric ? 'numeric' : 'text');
      cell.setAttribute('autocomplete', i === 0 ? 'one-time-code' : 'off');
      cell.setAttribute('maxlength', '1');
      if (!cell.hasAttribute('aria-label')) cell.setAttribute('aria-label', `Code character ${i + 1} of ${total}`);
      const idx = i;
      this._on(cell, 'input', () => this._onCodeCellInput(control, idx));
      this._on(cell, 'keydown', (event) => this._onCodeCellKeyDown(control, idx, event));
      this._on(cell, 'paste', (event) => this._onCodePaste(control, idx, event));
      this._on(cell, 'focus', () => this._onCodeFocus(control, idx));
      this._on(cell, 'blur', () => {
        if (this.state.destroyed) return;
        if (!group.contains(document.activeElement)) {
          control.code.focused = false;
          control.codeState.focused = false;
        }
      });
    }
    this._syncCodeFromValue(control, { initial: true });
  }

  _codeSanitize(control, raw) {
    const text = String(raw == null ? '' : raw);
    const pattern = control.code && control.code.numeric ? /[^0-9]/g : /[^0-9A-Za-z]/g;
    return text.replace(pattern, '');
  }

  _syncCodeGeometry(control) {
    const code = control.code;
    if (!code || !code.cells.length) return;
    const total = code.cells.length;
    const active = code.cells[wfClamp(code.activeIndex, 0, total - 1)];
    let frac = (wfClamp(code.activeIndex, 0, total - 1) + 0.5) / total;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width >= 2 && active) {
      const rect = active.el.getBoundingClientRect();
      if (rect.width >= 1) {
        const x = rect.left - poolRect.left + rect.width / 2;
        frac = wfClamp(x / poolRect.width, 0.04, 0.96);
      }
    }
    control.codeState.focus = frac;
    control.pool.focus = frac;
    return frac;
  }

  _syncCodeFromValue(control, opts = {}) {
    const group = control.el;
    const code = control.code;
    if (!code) return 'empty';
    const total = code.cells.length;
    let value = '';
    let filled = 0;
    for (const item of code.cells) {
      const clean = this._codeSanitize(control, item.el.value).slice(0, 1);
      if (item.el.value !== clean) item.el.value = clean;
      value += clean;
      if (clean) filled += 1;
    }
    const length = value.length;
    const complete = total > 0 && filled === total;
    const invalid =
      this._fieldInvalid(group) || code.cells.some((item) => item.el.getAttribute('aria-invalid') === 'true');
    const percent = WF_CODE_FILL.base + WF_CODE_FILL.span * (total > 0 ? filled / total : 0);
    const prev = control.codeState || { focused: false, activeIndex: 0 };
    control.codeState = {
      length,
      filled,
      total,
      complete,
      percent,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      activeIndex: code.activeIndex,
      invalid,
      focus: prev.focus === undefined ? 0.5 : prev.focus,
    };
    const state = invalid ? 'invalid' : complete ? 'complete' : filled > 0 ? 'filled' : 'empty';
    group.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    if (complete) {
      group.setAttribute('data-water-complete', 'true');
      control.poolEl.setAttribute('data-water-complete', 'true');
    } else {
      group.removeAttribute('data-water-complete');
      control.poolEl.removeAttribute('data-water-complete');
    }
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    this._syncCodeGeometry(control);
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (!opts.silent) {
      const wasComplete = code.wasComplete;
      if (complete && !wasComplete) {
        dispatchWaterEvent(group, 'waterflow:complete', { value, length });
      }
      code.wasComplete = complete;
    } else {
      code.wasComplete = complete;
    }
    return state;
  }

  _codeBurst(control, cellIndex, growing) {
    const code = control.code;
    if (!code) return;
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    const frac = code.cells.length ? (wfClamp(cellIndex, 0, code.cells.length - 1) + 0.5) / code.cells.length : 0.5;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(frac, 0.5, {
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
  }

  _codeEmit(control, prevValue, prevFilled, cellIndex, state) {
    const code = control.code;
    const cs = control.codeState;
    const value = code.cells.map((item) => item.el.value || '').join('');
    if (value !== prevValue || cs.filled !== prevFilled) {
      this._codeBurst(control, cellIndex, cs.filled >= prevFilled);
    }
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value,
      length: cs.length,
      filled: cs.filled,
      total: cs.total,
      percent: cs.percent,
      activeIndex: cs.activeIndex,
    });
    void state;
  }

  _onCodeFocus(control, idx) {
    const code = control.code;
    if (!code) return;
    code.activeIndex = idx;
    code.focused = true;
    control.codeState.focused = true;
    control.codeState.activeIndex = idx;
    this._syncCodeGeometry(control);
    control.current = Math.max(control.current, 0.7);
    if (this.state.mode === 'webgl') {
      this._codeBurst(control, idx, true);
    }
  }

  _codeFocusCell(control, idx) {
    const code = control.code;
    if (!code || !code.cells.length) return;
    const next = wfClamp(idx, 0, code.cells.length - 1);
    const cell = code.cells[next].el;
    try {
      cell.focus({ preventScroll: true });
    } catch {
      cell.focus();
    }
    try {
      cell.select();
    } catch {
      /* ignore */
    }
    code.activeIndex = next;
    control.codeState.activeIndex = next;
    this._syncCodeGeometry(control);
  }

  _onCodeCellInput(control, idx) {
    const code = control.code;
    if (!code || code.internal) return;
    const cell = code.cells[idx].el;
    const prevValue = code.cells.map((item) => item.el.value || '').join('');
    const prevFilled = control.codeState ? control.codeState.filled : 0;
    let clean = this._codeSanitize(control, cell.value);
    if (clean.length > 1) {
      this._codeDistribute(control, clean, idx);
      return;
    }
    if (cell.value !== clean) cell.value = clean;
    const state = this._syncCodeFromValue(control);
    if (clean && idx < code.cells.length - 1) this._codeFocusCell(control, idx + 1);
    else this._syncCodeGeometry(control);
    void state;
    this._codeEmit(control, prevValue, prevFilled, idx, state);
  }

  _codeDistribute(control, text, startIdx) {
    const code = control.code;
    if (!code) return;
    const chars = this._codeSanitize(control, text).slice(0, code.cells.length - startIdx).split('');
    if (!chars.length) return;
    code.internal = true;
    try {
      let pos = startIdx;
      for (const ch of chars) {
        if (pos >= code.cells.length) break;
        code.cells[pos].el.value = ch;
        pos += 1;
      }
      for (let i = pos; i < code.cells.length; i += 1) {
        if (i >= startIdx + chars.length) code.cells[i].el.value = '';
      }
      const state = this._syncCodeFromValue(control);
      const cs = control.codeState;
      const value = code.cells.map((item) => item.el.value || '').join('');
      this._codeBurst(control, Math.min(pos, code.cells.length - 1), true);
      dispatchWaterEvent(control.el, 'waterflow:input', {
        value,
        length: cs.length,
        filled: cs.filled,
        total: cs.total,
        percent: cs.percent,
        activeIndex: cs.activeIndex,
      });
      void state;
    } finally {
      code.internal = false;
    }
    const nextIdx = Math.min(startIdx + chars.length, code.cells.length - 1);
    this._codeFocusCell(control, nextIdx);
  }

  _onCodeCellKeyDown(control, idx, event) {
    if (this.state.destroyed) return;
    const code = control.code;
    if (!code) return;
    const cell = code.cells[idx].el;
    const key = event.key;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === 'Backspace') {
      if (cell.value) {
        return; // native Backspace clears the character; input event syncs
      }
      if (idx > 0) {
        event.preventDefault();
        code.cells[idx - 1].el.value = '';
        const state = this._syncCodeFromValue(control);
        this._codeEmit(control, '', 1, idx - 1, state);
        this._codeFocusCell(control, idx - 1);
      }
      return;
    }
    if (key === 'Delete') {
      if (!cell.value && idx < code.cells.length - 1) {
        event.preventDefault();
        code.cells[idx + 1].el.value = '';
        const state = this._syncCodeFromValue(control);
        this._codeEmit(control, '', 1, idx + 1, state);
      }
      return;
    }
    if (key === 'ArrowLeft') {
      event.preventDefault();
      this._codeFocusCell(control, idx - 1);
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      this._codeFocusCell(control, idx + 1);
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this._codeFocusCell(control, 0);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this._codeFocusCell(control, code.cells.length - 1);
      return;
    }
    if (key.length === 1) {
      const clean = this._codeSanitize(control, key);
      if (!clean) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      const before = control.codeState ? control.codeState.filled : 0;
      code.internal = true;
      try {
        cell.value = clean;
        const state = this._syncCodeFromValue(control);
        this._codeEmit(control, '', before, idx, state);
      } finally {
        code.internal = false;
      }
      if (idx < code.cells.length - 1) this._codeFocusCell(control, idx + 1);
      return;
    }
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
    }
  }

  _onCodePaste(control, idx, event) {
    const code = control.code;
    if (!code) return;
    event.preventDefault();
    let text = '';
    try {
      const data = event.clipboardData || window.clipboardData;
      text = data ? data.getData('text') || data.getData('text/plain') || '' : '';
    } catch {
      text = '';
    }
    if (!text) return;
    this._codeDistribute(control, text, idx);
  }

  _setCodeValue(control, value) {
    const code = control.code;
    if (!code) return;
    const chars = this._codeSanitize(control, value).slice(0, code.cells.length);
    code.internal = true;
    try {
      for (let i = 0; i < code.cells.length; i += 1) {
        code.cells[i].el.value = chars.charAt(i) || '';
      }
      const before = control.codeState ? control.codeState.filled : 0;
      const state = this._syncCodeFromValue(control);
      const cs = control.codeState;
      const joined = code.cells.map((item) => item.el.value || '').join('');
      this._codeBurst(control, Math.max(0, chars.length - 1), cs.filled >= before);
      dispatchWaterEvent(control.el, 'waterflow:input', {
        value: joined,
        length: cs.length,
        filled: cs.filled,
        total: cs.total,
        percent: cs.percent,
        activeIndex: cs.activeIndex,
      });
      void state;
    } finally {
      code.internal = false;
    }
  }

  /* ---- Search — real <input type="search"> with a clear pill and results count ---- */

  _setupSearch(control) {
    const el = control.el;
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'wf-search__clear';
    clearBtn.setAttribute('data-water-ui', '');
    clearBtn.setAttribute('aria-label', 'Clear search');
    clearBtn.innerHTML = '<span aria-hidden="true">\u00d7</span>';
    clearBtn.hidden = true;
    const metaEl = document.createElement('span');
    metaEl.className = 'wf-search__meta';
    metaEl.setAttribute('data-water-ui', '');
    metaEl.setAttribute('role', 'status');
    metaEl.setAttribute('aria-live', 'polite');
    control.poolEl.appendChild(clearBtn);
    control.poolEl.appendChild(metaEl);
    const resultsSel = (el.getAttribute('data-water-results') || '').trim();
    let resultsEl = null;
    if (resultsSel) {
      try {
        resultsEl = document.querySelector(resultsSel);
      } catch {
        resultsEl = null;
      }
    }
    if (!resultsEl) {
      const ctl = (el.getAttribute('aria-controls') || '').trim();
      if (ctl) resultsEl = document.getElementById(ctl);
    }
    const items = [];
    if (resultsEl) {
      let list = Array.from(resultsEl.querySelectorAll('[data-water-result]'));
      if (!list.length) list = Array.from(resultsEl.children).filter((node) => node.nodeType === 1);
      for (const item of list) {
        items.push({
          el: item,
          hidden: item.hasAttribute('hidden') ? item.getAttribute('hidden') : null,
          text: String(item.textContent || '').toLowerCase(),
        });
      }
    }
    control.search = { clearBtn, metaEl, resultsEl, items, internal: false };
    this._syncSearchFromValue(control, { initial: true });
    this._on(el, 'input', () => {
      if (!control.search.internal) this._onSearchInput(control);
    });
    this._on(el, 'search', () => {
      if (!control.search.internal) this._onSearchNative(control);
    });
    this._on(el, 'focus', () => this._onSearchFocus(control));
    this._on(el, 'blur', () => {
      control.searchState.focused = false;
    });
    this._on(el, 'keyup', () => {
      if (!this.state.destroyed) this._updateSearchCaret(control);
    });
    this._on(el, 'click', () => {
      if (!this.state.destroyed) this._updateSearchCaret(control);
    });
    this._on(el, 'keydown', (event) => this._onSearchKeyDown(control, event));
    this._on(clearBtn, 'click', (event) => {
      event.preventDefault();
      this._applySearchValue(control, '', { source: 'clear', focus: true });
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncSearchFromValue(control);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncSearchFromValue(control, opts = {}) {
    const el = control.el;
    const s = control.search;
    if (!s) return 'empty';
    const value = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const invalid = this._fieldInvalid(el);
    const percent = this._fieldFillForValue(el, value, WF_SEARCH_FILL);
    const caret = this._fieldCaretFraction(control);
    const prev = control.searchState || { focused: false };
    const q = value.trim().toLowerCase();
    let matched = null;
    if (s.resultsEl) {
      if (!q) {
        for (const item of s.items) {
          if (item.hidden === null) item.el.removeAttribute('hidden');
          else item.el.setAttribute('hidden', item.hidden);
        }
      } else {
        matched = 0;
        for (const item of s.items) {
          const hit = item.text.includes(q);
          if (hit) {
            matched += 1;
            item.el.removeAttribute('hidden');
          } else {
            item.el.setAttribute('hidden', '');
          }
        }
      }
    }
    control.searchState = {
      value,
      length: value.length,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      caret,
      invalid,
      percent,
      results: matched,
      total: s.items.length,
    };
    const state = invalid ? 'invalid' : value.length > 0 ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = caret;
    control.pool.focusY = 0.5;
    s.clearBtn.hidden = value.length === 0;
    if (q && s.resultsEl) {
      s.metaEl.textContent = matched > 0 ? `${matched} ${matched === 1 ? 'RESULT' : 'RESULTS'}` : 'NO MATCHES';
      control.poolEl.setAttribute('data-water-has-results', matched > 0 ? 'true' : 'false');
    } else {
      s.metaEl.textContent = '';
      control.poolEl.removeAttribute('data-water-has-results');
    }
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    return state;
  }

  _updateSearchCaret(control) {
    const s = control.searchState;
    if (!s) return;
    const caret = this._fieldCaretFraction(control);
    const moved = Math.abs(caret - s.caret) > 0.002;
    s.caret = caret;
    control.pool.focus = caret;
    if (moved && this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _searchBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    const caret = control.searchState.caret;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(caret, 0.52, {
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
  }

  _onSearchFocus(control) {
    control.searchState.focused = true;
    const caret = this._fieldCaretFraction(control);
    control.searchState.caret = caret;
    control.pool.focus = caret;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onSearchInput(control) {
    const el = control.el;
    const prev = control.searchState ? { value: control.searchState.value, invalid: control.searchState.invalid } : { value: '', invalid: false };
    this._syncSearchFromValue(control);
    const ss = control.searchState;
    const changed = ss.value !== prev.value || ss.invalid !== prev.invalid;
    if (!changed) return;
    this._searchBurst(control, ss.value.length >= prev.value.length);
    dispatchWaterEvent(el, 'waterflow:input', {
      value: ss.value,
      length: ss.length,
      percent: ss.percent,
      results: ss.results,
    });
  }

  _onSearchNative(control) {
    const state = this._syncSearchFromValue(control);
    const ss = control.searchState;
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: ss.value.trim() ? 'searched' : 'cleared',
      value: ss.value,
      results: ss.results,
      length: ss.length,
    });
    void state;
  }

  _applySearchValue(control, value, opts = {}) {
    const el = control.el;
    const s = control.search;
    if (!s) return;
    const prev = control.searchState.value;
    const str = String(value == null ? '' : value);
    s.internal = true;
    let state;
    try {
      if (el.value !== str) el.value = str;
      state = this._syncSearchFromValue(control);
      const ss = control.searchState;
      if (ss.value !== prev) this._searchBurst(control, ss.value.length >= prev.length);
      if (opts.native !== false) {
        try {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          if (opts.search !== false) el.dispatchEvent(new Event('search', { bubbles: true }));
        } catch {
          /* events are best effort */
        }
      }
      if (opts.focus) {
        try {
          el.focus({ preventScroll: true });
        } catch {
          el.focus();
        }
      }
      dispatchWaterEvent(el, 'waterflow:input', {
        value: ss.value,
        length: ss.length,
        percent: ss.percent,
        results: ss.results,
      });
      dispatchWaterEvent(el, 'waterflow:state', {
        state: ss.value.trim() ? 'searched' : 'cleared',
        value: ss.value,
        results: ss.results,
        length: ss.length,
      });
    } finally {
      s.internal = false;
    }
    void state;
  }

  _setSearchValue(control, value) {
    this._applySearchValue(control, value, { source: 'api', native: false });
  }

  _onSearchKeyDown(control, event) {
    if (this.state.destroyed) return;
    if (event.key === 'Escape' || event.key === 'Esc') {
      const el = control.el;
      if (String(el.value || '').length > 0) {
        event.preventDefault();
        this._applySearchValue(control, '', { source: 'escape', focus: true });
      }
    }
  }

  /* ---- Date picker — real <input type="date"> + portalled water calendar ---- */

  _setupDate(control) {
    const el = control.el;
    const dp = {
      id: `wf-date-${this.id}-${control.id}`,
      el: null,
      listEl: null,
      pool: null,
      titleEl: null,
      prevBtn: null,
      nextBtn: null,
      dayEls: [],
      optionEls: [],
      open: false,
      viewY: 0,
      viewM: 0,
      active: '',
      selected: '',
      activeIndex: -1,
      focusDisplay: 0.5,
      focusTarget: 0.5,
      fillDisplay: WF_DATE_FILL.empty,
      fillTarget: WF_DATE_FILL.empty,
      current: 0,
      surgeDir: 1,
      pointerHandled: false,
      internal: false,
      min: wfParseIsoDate(el.min),
      max: wfParseIsoDate(el.max),
    };
    if (dp.min) dp.min.iso = wfIsoFromUtcMs(dp.min.ms);
    if (dp.max) dp.max.iso = wfIsoFromUtcMs(dp.max.ms);
    control.date = dp;
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-controls', dp.id);
    el.removeAttribute('aria-activedescendant');
    this._syncDateFromValue(control, { initial: true });
    this._on(el, 'input', () => {
      if (!dp.internal) this._onDateNative(control);
    });
    this._on(el, 'change', () => {
      if (!dp.internal) this._onDateNative(control);
    });
    this._on(el, 'focus', () => this._onDateFocus(control));
    this._on(el, 'blur', () => {
      control.dateState.focused = false;
    });
    this._on(el, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      dp.pointerHandled = true;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
      if (dp.open) this._closeDate(control, { source: 'trigger' });
      else this._openDate(control);
    });
    this._on(el, 'click', (event) => {
      event.preventDefault();
      if (dp.pointerHandled) {
        dp.pointerHandled = false;
        return;
      }
      if (dp.open) this._closeDate(control, { source: 'trigger' });
      else this._openDate(control);
    });
    this._on(el, 'keydown', (event) => this._onDateKeyDown(control, event));
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncDateFromValue(control);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncDateFromValue(control, opts = {}) {
    const el = control.el;
    const dp = control.date;
    const raw = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const parsed = wfParseIsoDate(raw);
    const value = parsed ? raw : '';
    const invalid = this._fieldInvalid(el) || (raw !== '' && !parsed);
    const percent = value ? WF_DATE_FILL.empty + WF_DATE_FILL.span : WF_DATE_FILL.empty;
    const prev = control.dateState || { focused: false };
    control.dateState = {
      value,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      invalid,
      percent,
    };
    const state = invalid ? 'invalid' : value ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (dp) {
      dp.selected = value;
      if (dp.open) this._renderDatePanel(control);
    }
    return state;
  }

  _dateBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(0.5, 0.5, {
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
  }

  _onDateFocus(control) {
    control.dateState.focused = true;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onDateNative(control) {
    const dp = control.date;
    const prev = control.dateState.value;
    const state = this._syncDateFromValue(control);
    const ds = control.dateState;
    if (ds.value !== prev) this._dateBurst(control, true);
    if (dp && dp.open) this._renderDatePanel(control);
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: ds.value,
      length: ds.value.length,
      percent: ds.percent,
    });
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: ds.value ? 'selected' : 'cleared',
      value: ds.value,
      percent: ds.percent,
    });
    void state;
  }

  _ensureDatePanel(control) {
    const dp = control.date;
    if (dp.el) return dp;
    const label = `${this._triggerLabel(control.el, 'Date')} calendar`;
    const base = this._createPortalBase(control, 'datepicker', 'date', {
      id: dp.id,
      role: 'dialog',
      label,
      className: 'wf-datepicker',
    });
    const head = document.createElement('div');
    head.className = 'wf-datepicker__head';
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'wf-datepicker__nav wf-datepicker__nav--prev';
    prev.setAttribute('aria-label', 'Previous month');
    prev.textContent = '\u2039';
    const title = document.createElement('span');
    title.className = 'wf-datepicker__title';
    title.id = `${dp.id}-title`;
    title.setAttribute('aria-live', 'polite');
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'wf-datepicker__nav wf-datepicker__nav--next';
    next.setAttribute('aria-label', 'Next month');
    next.textContent = '\u203a';
    head.appendChild(prev);
    head.appendChild(title);
    head.appendChild(next);
    const week = document.createElement('div');
    week.className = 'wf-datepicker__weekdays';
    week.setAttribute('aria-hidden', 'true');
    for (const wd of ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']) {
      const cell = document.createElement('span');
      cell.textContent = wd;
      week.appendChild(cell);
    }
    const grid = document.createElement('div');
    grid.className = 'wf-selectmenu__list wf-datepicker__grid';
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-labelledby', title.id);
    const dayEls = [];
    const optionEls = [];
    for (let row = 0; row < 6; row += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wf-datepicker__row';
      rowEl.setAttribute('role', 'row');
      for (let col = 0; col < 7; col += 1) {
        const index = row * 7 + col;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wf-datepicker__day';
        btn.setAttribute('role', 'gridcell');
        btn.setAttribute('tabindex', '-1');
        btn.id = `${dp.id}-d-${index}`;
        btn.setAttribute('data-index', String(index));
        rowEl.appendChild(btn);
        dayEls.push(btn);
        optionEls.push({ el: btn, full: index });
      }
      grid.appendChild(rowEl);
    }
    base.el.appendChild(head);
    base.el.appendChild(week);
    base.el.appendChild(grid);
    dp.el = base.el;
    dp.listEl = grid;
    dp.pool = base.pool;
    dp.titleEl = title;
    dp.prevBtn = prev;
    dp.nextBtn = next;
    dp.dayEls = dayEls;
    dp.optionEls = optionEls;
    this._on(base.el, 'mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    this._on(base.el, 'pointermove', (event) => {
      if (this.state.destroyed || !dp.open || event.pointerType !== 'mouse') return;
      const btn = event.target && event.target.closest ? event.target.closest('.wf-datepicker__day') : null;
      if (!btn || !base.el.contains(btn)) return;
      if (btn.getAttribute('aria-disabled') === 'true') return;
      const iso = btn.getAttribute('data-iso');
      if (iso && iso !== dp.active) this._setDateActive(control, iso, { fromPointer: true });
    });
    this._on(base.el, 'click', (event) => {
      if (this.state.destroyed || !dp.open) return;
      const nav = event.target && event.target.closest ? event.target.closest('.wf-datepicker__nav') : null;
      if (nav && base.el.contains(nav)) {
        event.preventDefault();
        if (nav.disabled) return;
        this._shiftDateMonth(control, nav === prev ? -1 : 1);
        return;
      }
      const btn = event.target && event.target.closest ? event.target.closest('.wf-datepicker__day') : null;
      if (!btn || !base.el.contains(btn)) return;
      event.preventDefault();
      if (btn.getAttribute('aria-disabled') === 'true') return;
      const iso = btn.getAttribute('data-iso');
      if (iso) this._commitDate(control, iso);
    });
    this._attachPortalOutsideClose(control, dp, control.el, () => {
      if (dp.open) this._closeDate(control);
    });
    return dp;
  }

  _renderDatePanel(control) {
    const dp = control.date;
    if (!dp || !dp.el) return;
    const y = dp.viewY;
    const m = dp.viewM;
    dp.titleEl.textContent = `${WF_MONTHS[m]} ${y}`;
    const viewIdx = y * 12 + m;
    const minIdx = dp.min ? dp.min.y * 12 + dp.min.m : -Infinity;
    const maxIdx = dp.max ? dp.max.y * 12 + dp.max.m : Infinity;
    dp.prevBtn.disabled = viewIdx <= minIdx;
    dp.nextBtn.disabled = viewIdx >= maxIdx;
    const todayIso = wfTodayIso();
    const minIso = dp.min ? dp.min.iso : null;
    const maxIso = dp.max ? dp.max.iso : null;
    const firstMs = Date.UTC(y, m, 1);
    const dow = new Date(firstMs).getUTCDay();
    const offset = (dow + 6) % 7;
    const startMs = firstMs - offset * 86400000;
    let activeIndex = -1;
    for (let i = 0; i < 42; i += 1) {
      const ms = startMs + i * 86400000;
      const iso = wfIsoFromUtcMs(ms);
      const dt = new Date(ms);
      const cy = dt.getUTCFullYear();
      const cm = dt.getUTCMonth();
      const cd = dt.getUTCDate();
      const btn = dp.dayEls[i];
      btn.textContent = String(cd);
      btn.setAttribute('data-iso', iso);
      if (cm !== m || cy !== y) btn.setAttribute('data-outside', '');
      else btn.removeAttribute('data-outside');
      const disabled = !!((minIso && iso < minIso) || (maxIso && iso > maxIso));
      if (disabled) {
        btn.setAttribute('aria-disabled', 'true');
        btn.disabled = true;
      } else {
        btn.removeAttribute('aria-disabled');
        btn.disabled = false;
      }
      btn.removeAttribute('data-active');
      btn.setAttribute('aria-selected', iso === dp.selected ? 'true' : 'false');
      if (iso === todayIso) btn.setAttribute('aria-current', 'date');
      else btn.removeAttribute('aria-current');
      btn.setAttribute('aria-label', `${WF_MONTHS[cm]} ${cd}, ${cy}`);
      if (iso === dp.active) activeIndex = i;
    }
    if (activeIndex < 0) {
      for (let i = 0; i < 42; i += 1) {
        if (!dp.dayEls[i].disabled && dp.dayEls[i].getAttribute('data-outside') === null) {
          activeIndex = i;
          dp.active = dp.dayEls[i].getAttribute('data-iso');
          break;
        }
      }
    }
    if (activeIndex < 0) {
      for (let i = 0; i < 42; i += 1) {
        if (!dp.dayEls[i].disabled) {
          activeIndex = i;
          dp.active = dp.dayEls[i].getAttribute('data-iso');
          break;
        }
      }
    }
    dp.activeIndex = activeIndex;
    if (activeIndex >= 0) {
      dp.dayEls[activeIndex].setAttribute('data-active', '');
      control.el.setAttribute('aria-activedescendant', dp.dayEls[activeIndex].id);
    } else {
      control.el.removeAttribute('aria-activedescendant');
    }
  }

  _syncDateGeometry(control, opts = {}) {
    const dp = control.date;
    if (!dp || !dp.open || !dp.el) return;
    const menuRect = dp.el.getBoundingClientRect();
    let frac = 0.5;
    const entry = dp.activeIndex >= 0 ? dp.optionEls[dp.activeIndex] : null;
    if (entry && menuRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      if (rowRect.height >= 1) {
        frac = wfClamp((rowRect.top + rowRect.height / 2 - menuRect.top) / menuRect.height, 0.05, 0.95);
      }
    }
    dp.focusTarget = frac;
    const t = dp.activeIndex >= 0 ? wfClamp(dp.activeIndex / 41, 0, 1) : 0;
    dp.fillTarget = WF_SELECTMENU_FILL.base + WF_SELECTMENU_FILL.span * t;
    dp.el.style.setProperty('--wf-fill', dp.fillTarget.toFixed(4));
    dp.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      dp.focusDisplay = frac;
      dp.fillDisplay = dp.fillTarget;
      if (dp.pool) {
        dp.pool.focus = frac;
        dp.pool.focusY = frac;
        dp.pool.fill = dp.fillTarget;
      }
    }
  }

  _openDate(control, opts = {}) {
    if (this.state.destroyed) return;
    const dp = control.date;
    if (!dp || dp.open) return;
    this._ensureDatePanel(control);
    const today = wfTodayIso();
    const parsed = wfParseIsoDate(String(control.el.value || ''));
    let startIso = parsed ? String(control.el.value) : today;
    if (!parsed) {
      if (dp.min && startIso < dp.min.iso) startIso = dp.min.iso;
      if (dp.max && startIso > dp.max.iso) startIso = dp.max.iso;
    }
    if (dp.min && startIso < dp.min.iso) startIso = dp.min.iso;
    if (dp.max && startIso > dp.max.iso) startIso = dp.max.iso;
    const p = wfParseIsoDate(startIso);
    dp.viewY = p.y;
    dp.viewM = p.m;
    dp.selected = parsed ? String(control.el.value) : '';
    dp.active = startIso;
    dp.open = true;
    control.el.setAttribute('aria-expanded', 'true');
    control.el.setAttribute('aria-controls', dp.id);
    control.poolEl.setAttribute('data-water-open', '');
    dp.el.setAttribute('data-water-open', '');
    this._renderDatePanel(control);
    this._positionListPanel(control, dp, 332, 360);
    this._syncDateGeometry(control, { initial: true });
    this._startOverlayArrival(control, dp.el);
    dp.current = 1;
    dp.surgeDir = 1;
    control.current = 1;
    control.surgeDir = 1;
    control.pool.flowPhase += 1.1;
    const pool = dp.pool;
    if (pool && dp.el) {
      pool.alpha = 1;
      pool.current = 1;
      pool.focus = dp.focusTarget;
      pool.fill = dp.fillTarget;
      pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        const rect = dp.el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pool.sim.splash(0.5, dp.focusTarget, {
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

  _closeDate(control, opts = {}) {
    const dp = control.date;
    if (!dp || !dp.open) return;
    dp.open = false;
    dp.activeIndex = -1;
    this._clearOverlayArrival(dp.el);
    control.poolEl.removeAttribute('data-water-open');
    if (dp.el) dp.el.removeAttribute('data-water-open');
    control.el.setAttribute('aria-expanded', 'false');
    control.el.removeAttribute('aria-activedescendant');
    if (dp.dayEls) {
      for (const btn of dp.dayEls) btn.removeAttribute('data-active');
    }
    dp.current = 0;
    if (dp.pool) {
      dp.pool.alpha = 0;
      dp.pool.current = 0;
      dp.pool.animating = false;
    }
    control.current = 1;
    control.pool.flowPhase += 0.6;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.32, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    void opts;
  }

  _setDateActive(control, iso, opts = {}) {
    const dp = control.date;
    if (!dp || !dp.open) return;
    let next = iso;
    if (dp.min && next < dp.min.iso) next = dp.min.iso;
    if (dp.max && next > dp.max.iso) next = dp.max.iso;
    const p = wfParseIsoDate(next);
    if (!p) return;
    if (next === dp.active && p.y === dp.viewY && p.m === dp.viewM && !opts.force) return;
    const prevIdx = dp.activeIndex;
    dp.active = next;
    dp.viewY = p.y;
    dp.viewM = p.m;
    this._renderDatePanel(control);
    dp.surgeDir = prevIdx < 0 || dp.activeIndex > prevIdx ? 1 : -1;
    this._syncDateGeometry(control);
    dp.current = Math.max(dp.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = dp.pool;
    if (!pool) return;
    pool.current = dp.current;
    pool.alpha = 1;
    pool.flowPhase += dp.surgeDir * (opts.fromPointer ? 0.45 : 1.0);
    if (this.state.mode === 'webgl') {
      const rect = dp.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, dp.focusTarget, {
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

  _moveDateActive(control, days) {
    const dp = control.date;
    if (!dp) return;
    const base = wfParseIsoDate(dp.active) || wfParseIsoDate(wfTodayIso());
    if (!base) return;
    this._setDateActive(control, wfIsoFromUtcMs(base.ms + days * 86400000));
  }

  _shiftDateMonth(control, delta) {
    const dp = control.date;
    if (!dp) return;
    let idx = dp.viewY * 12 + dp.viewM + delta;
    if (dp.min) idx = Math.max(idx, dp.min.y * 12 + dp.min.m);
    if (dp.max) idx = Math.min(idx, dp.max.y * 12 + dp.max.m);
    const y = Math.floor(idx / 12);
    const m = idx % 12;
    const cur = wfParseIsoDate(dp.active);
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const day = Math.min(cur ? cur.d : 1, daysInMonth);
    let iso = wfIsoFromUtcMs(Date.UTC(y, m, day));
    if (dp.min && iso < dp.min.iso) iso = dp.min.iso;
    if (dp.max && iso > dp.max.iso) iso = dp.max.iso;
    this._setDateActive(control, iso, { force: true });
  }

  _commitDate(control, iso) {
    const dp = control.date;
    const parsed = wfParseIsoDate(iso);
    if (!parsed) return;
    if (dp && ((dp.min && iso < dp.min.iso) || (dp.max && iso > dp.max.iso))) return;
    const el = control.el;
    this._closeDate(control, { source: 'commit' });
    el.value = iso;
    this._syncDateFromValue(control, { value: iso });
    if (dp) dp.internal = true;
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch {
      /* events are best effort */
    } finally {
      if (dp) dp.internal = false;
    }
    this._dateBurst(control, true);
    const ds = control.dateState;
    dispatchWaterEvent(el, 'waterflow:input', { value: iso, length: iso.length, percent: ds.percent });
    dispatchWaterEvent(el, 'waterflow:state', { state: 'selected', value: iso, percent: ds.percent });
  }

  _onDateKeyDown(control, event) {
    if (this.state.destroyed) return;
    const dp = control.date;
    if (!dp) return;
    const key = event.key;
    if (!dp.open) {
      if (key === 'ArrowDown' || key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        this._openDate(control);
      }
      return;
    }
    if (key === 'ArrowLeft') {
      event.preventDefault();
      this._moveDateActive(control, -1);
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      this._moveDateActive(control, 1);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this._moveDateActive(control, -7);
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this._moveDateActive(control, 7);
      return;
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      const p = wfParseIsoDate(dp.active);
      if (!p) return;
      const dow = (new Date(p.ms).getUTCDay() + 6) % 7;
      const delta = key === 'Home' ? -dow : 6 - dow;
      this._setDateActive(control, wfIsoFromUtcMs(p.ms + delta * 86400000));
      return;
    }
    if (key === 'PageUp') {
      event.preventDefault();
      this._shiftDateMonth(control, event.shiftKey ? -12 : -1);
      return;
    }
    if (key === 'PageDown') {
      event.preventDefault();
      this._shiftDateMonth(control, event.shiftKey ? 12 : 1);
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (dp.active) this._commitDate(control, dp.active);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeDate(control);
      return;
    }
    if (key === 'Tab') {
      this._closeDate(control);
      return;
    }
  }

  _setDateValue(control, value) {
    const el = control.el;
    const dp = control.date;
    let iso = '';
    if (value !== '') {
      const parsed = wfParseIsoDate(value);
      if (!parsed) throw new Error('Waterflow.setState: date state must be an ISO date (YYYY-MM-DD) or ""');
      iso = value.trim();
    }
    el.value = iso;
    this._syncDateFromValue(control, { value: iso });
    if (dp && dp.open) {
      if (iso) {
        const p = wfParseIsoDate(iso);
        dp.viewY = p.y;
        dp.viewM = p.m;
        dp.active = iso;
      }
      this._renderDatePanel(control);
      this._positionListPanel(control, dp, 332, 360);
      this._syncDateGeometry(control, { initial: true });
    }
    this._dateBurst(control, iso !== '');
    const ds = control.dateState;
    dispatchWaterEvent(el, 'waterflow:input', { value: iso, length: iso.length, percent: ds.percent });
    dispatchWaterEvent(el, 'waterflow:state', { state: iso ? 'selected' : 'cleared', value: iso, percent: ds.percent });
  }

  /* ---- Time picker — real <input type="time"> + portalled water time columns ---- */

  _timeFormat(parts, withSeconds) {
    return `${wfPad2(parts.hour)}:${wfPad2(parts.minute)}${withSeconds ? `:${wfPad2(parts.second)}` : ''}`;
  }

  _timePart(tm, col) {
    if (tm.twelveHour) {
      if (col === 0) {
        const h = tm.pending.hour % 12;
        return h === 0 ? 12 : h;
      }
      if (col === tm.periodCol) return tm.pending.hour >= 12 ? 1 : 0;
      if (col === 1) return tm.pending.minute;
      return tm.pending.second;
    }
    return col === 0 ? tm.pending.hour : col === 1 ? tm.pending.minute : tm.pending.second;
  }

  /** Panel text: 24-hour HH:MM[:SS] by default, 12-hour h:MM[:SS] AM/PM when the
   *  page author asked for data-water-format="12h". The native value stays 24h. */
  _timeDisplayFormat(tm) {
    const p = tm.pending;
    if (!tm.twelveHour) return this._timeFormat(p, tm.hasSeconds);
    const hour = p.hour % 12 === 0 ? 12 : p.hour % 12;
    return `${hour}:${wfPad2(p.minute)}${tm.hasSeconds ? `:${wfPad2(p.second)}` : ''} ${p.hour >= 12 ? 'PM' : 'AM'}`;
  }

  /** Panel width bounds for the visible columns (hour, minute, optional second,
   *  optional AM/PM period). */
  _timePanelSize(tm) {
    const cols = 2 + (tm.hasSeconds ? 1 : 0) + (tm.twelveHour ? 1 : 0);
    if (cols >= 4) return [312, 368];
    if (cols === 3) return [264, 316];
    return [220, 270];
  }

  _timeSnapPending(control) {
    const tm = control.time;
    if (!tm) return;
    const p = tm.pending;
    p.hour = ((Math.round(p.hour) % 24) + 24) % 24;
    let mi = Math.round(p.minute / tm.minuteStep) * tm.minuteStep;
    if (mi > 59) mi = 0;
    if (mi < 0) mi = 0;
    p.minute = mi;
    if (tm.hasSeconds) {
      let se = Math.round(p.second / tm.secondStep) * tm.secondStep;
      if (se > 59) se = 0;
      if (se < 0) se = 0;
      p.second = se;
    } else {
      p.second = 0;
    }
  }

  _setupTime(control) {
    const el = control.el;
    const stepRaw = parseFloat(el.step);
    const stepSeconds = Number.isFinite(stepRaw) && stepRaw > 0 ? stepRaw : 60;
    const initial = wfParseTimeValue(String(el.value == null ? '' : el.value));
    const hasSeconds = stepSeconds < 60 || (initial ? initial.hasSeconds : false);
    const twelveHour = wfTimeTwelveHour(el.getAttribute('data-water-format'));
    const tm = {
      id: `wf-time-${this.id}-${control.id}`,
      el: null,
      listEl: null,
      pool: null,
      displayEl: null,
      doneBtn: null,
      colEls: [],
      optionEls: [],
      open: false,
      activeSegment: 0,
      segmentCount: (hasSeconds ? 3 : 2) + (twelveHour ? 1 : 0),
      pending: {
        hour: initial ? initial.hour : 0,
        minute: initial ? initial.minute : 0,
        second: initial ? initial.second : 0,
      },
      activeIndex: -1,
      focusDisplay: 0.5,
      focusTarget: 0.5,
      fillDisplay: WF_TIME_FILL.empty,
      fillTarget: WF_TIME_FILL.empty,
      current: 0,
      surgeDir: 1,
      hasSeconds,
      twelveHour,
      periodCol: twelveHour ? (hasSeconds ? 3 : 2) : -1,
      stepSeconds,
      minuteStep: stepSeconds >= 60 ? Math.max(1, Math.round(stepSeconds / 60)) : 1,
      secondStep: stepSeconds < 60 ? Math.max(1, Math.round(stepSeconds)) : 1,
      pointerHandled: false,
      internal: false,
    };
    control.time = tm;
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-controls', tm.id);
    this._syncTimeFromValue(control, { initial: true });
    this._on(el, 'input', () => {
      if (!tm.internal) this._onTimeNative(control);
    });
    this._on(el, 'change', () => {
      if (!tm.internal) this._onTimeNative(control);
    });
    this._on(el, 'focus', () => this._onTimeFocus(control));
    this._on(el, 'blur', () => {
      control.timeState.focused = false;
    });
    this._on(el, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      tm.pointerHandled = true;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
      if (tm.open) this._closeTime(control, { source: 'trigger' });
      else this._openTime(control);
    });
    this._on(el, 'click', (event) => {
      event.preventDefault();
      if (tm.pointerHandled) {
        tm.pointerHandled = false;
        return;
      }
      if (tm.open) this._closeTime(control, { source: 'trigger' });
      else this._openTime(control);
    });
    this._on(el, 'keydown', (event) => this._onTimeKeyDown(control, event));
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncTimeFromValue(control);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncTimeFromValue(control, opts = {}) {
    const el = control.el;
    const tm = control.time;
    const raw = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const parsed = wfParseTimeValue(raw);
    const withSeconds = tm ? tm.hasSeconds : parsed ? parsed.hasSeconds : false;
    const value = parsed ? this._timeFormat(parsed, withSeconds) : '';
    const invalid = this._fieldInvalid(el) || (raw !== '' && !parsed);
    const percent = parsed ? WF_TIME_FILL.empty + WF_TIME_FILL.span : WF_TIME_FILL.empty;
    const prev = control.timeState || { focused: false };
    control.timeState = {
      value,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      invalid,
      percent,
      hour: parsed ? parsed.hour : null,
      minute: parsed ? parsed.minute : null,
      second: parsed ? parsed.second : 0,
      hasSeconds: withSeconds,
    };
    const state = invalid ? 'invalid' : parsed ? 'filled' : 'empty';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (tm && (!tm.open || opts.initial || opts.value !== undefined)) {
      tm.pending = {
        hour: parsed ? parsed.hour : 0,
        minute: parsed ? parsed.minute : 0,
        second: parsed ? parsed.second : 0,
      };
      this._timeSnapPending(control);
      if (tm.open) this._renderTimeActive(control, { silent: true });
    }
    return state;
  }

  _timeBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(0.5, 0.5, {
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
  }

  _onTimeFocus(control) {
    control.timeState.focused = true;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onTimeNative(control) {
    const prev = control.timeState.value;
    const state = this._syncTimeFromValue(control);
    const ts = control.timeState;
    if (ts.value !== prev) this._timeBurst(control, ts.value !== '');
    const tm = control.time;
    if (tm && tm.open) {
      this._renderTimeActive(control, { silent: true });
      this._syncTimeGeometry(control, { initial: true });
    }
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: ts.value,
      length: ts.value.length,
      percent: ts.percent,
      hour: ts.hour,
      minute: ts.minute,
      second: ts.second,
    });
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: ts.value ? 'selected' : 'cleared',
      value: ts.value,
      percent: ts.percent,
      hour: ts.hour,
      minute: ts.minute,
      second: ts.second,
    });
    void state;
  }

  _ensureTimePanel(control) {
    const tm = control.time;
    if (tm.el) return tm;
    const label = `${this._triggerLabel(control.el, 'Time')} time picker${tm.twelveHour ? ' (12-hour)' : ''}`;
    const base = this._createPortalBase(control, 'timepicker', 'time', {
      id: tm.id,
      role: 'dialog',
      label,
      className: 'wf-timepicker',
    });
    const display = document.createElement('div');
    display.className = 'wf-timepicker__display';
    display.setAttribute('aria-live', 'polite');
    const cols = document.createElement('div');
    cols.className = 'wf-selectmenu__list wf-timepicker__cols';
    cols.setAttribute('role', 'presentation');
    const defs = [
      {
        key: 'hour',
        label: 'Hour',
        values: tm.twelveHour ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i),
      },
      { key: 'minute', label: 'Minute', values: [] },
    ];
    if (tm.hasSeconds) defs.push({ key: 'second', label: 'Second', values: [] });
    if (tm.twelveHour) defs.push({ key: 'period', label: 'Period', values: [0, 1], format: (v) => (v ? 'PM' : 'AM') });
    for (let m = 0; m < 60; m += tm.minuteStep) defs[1].values.push(m);
    if (tm.hasSeconds) {
      for (let s = 0; s < 60; s += tm.secondStep) defs[2].values.push(s);
    }
    const visibleDefs = defs;
    const optionEls = [];
    for (let c = 0; c < visibleDefs.length; c += 1) {
      const def = visibleDefs[c];
      const col = document.createElement('div');
      col.className = 'wf-timepicker__col';
      col.setAttribute('data-col', def.key);
      const colLabel = document.createElement('span');
      colLabel.className = 'wf-timepicker__col-label';
      colLabel.id = `${tm.id}-l-${c}`;
      colLabel.textContent = def.label;
      const list = document.createElement('div');
      list.className = 'wf-timepicker__list';
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-labelledby', colLabel.id);
      const options = [];
      for (const v of def.values) {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'wf-selectmenu__option wf-timepicker__option';
        opt.setAttribute('role', 'option');
        opt.setAttribute('tabindex', '-1');
        opt.setAttribute('data-col', String(c));
        opt.setAttribute('data-value', String(v));
        opt.id = `${tm.id}-o-${c}-${v}`;
        opt.textContent = def.format ? def.format(v) : wfPad2(v);
        const index = optionEls.length;
        opt.setAttribute('data-index', String(index));
        list.appendChild(opt);
        options.push({ el: opt, value: v, index });
        optionEls.push({ el: opt, index, col: c, value: v });
      }
      col.appendChild(colLabel);
      col.appendChild(list);
      cols.appendChild(col);
      tm.colEls[c] = { el: col, listEl: list, options };
    }
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'wf-timepicker__done';
    done.textContent = 'Done';
    base.el.setAttribute('data-water-format', tm.twelveHour ? '12h' : '24h');
    base.el.appendChild(display);
    base.el.appendChild(cols);
    base.el.appendChild(done);
    tm.el = base.el;
    tm.listEl = cols;
    tm.pool = base.pool;
    tm.displayEl = display;
    tm.doneBtn = done;
    tm.colEls.length = visibleDefs.length;
    tm.optionEls = optionEls;
    this._on(base.el, 'mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    this._on(base.el, 'pointermove', (event) => {
      if (this.state.destroyed || !tm.open || event.pointerType !== 'mouse') return;
      const btn = event.target && event.target.closest ? event.target.closest('.wf-timepicker__option') : null;
      if (!btn || !base.el.contains(btn)) return;
      const col = Number(btn.getAttribute('data-col'));
      const value = Number(btn.getAttribute('data-value'));
      if (!Number.isFinite(col) || !Number.isFinite(value)) return;
      if (this._timePart(tm, col) === value) return;
      this._timeSetPart(control, col, value, { fromPointer: true });
    });
    this._on(base.el, 'click', (event) => {
      if (this.state.destroyed || !tm.open) return;
      const doneHit = event.target && event.target.closest ? event.target.closest('.wf-timepicker__done') : null;
      if (doneHit && base.el.contains(doneHit)) {
        event.preventDefault();
        this._commitTime(control);
        return;
      }
      const btn = event.target && event.target.closest ? event.target.closest('.wf-timepicker__option') : null;
      if (!btn || !base.el.contains(btn)) return;
      event.preventDefault();
      const col = Number(btn.getAttribute('data-col'));
      const value = Number(btn.getAttribute('data-value'));
      if (!Number.isFinite(col) || !Number.isFinite(value)) return;
      this._timeSetPart(control, col, value, { fromPointer: true });
      if (col === tm.segmentCount - 1) {
        this._commitTime(control);
      } else {
        this._timeSetSegment(control, Math.min(tm.segmentCount - 1, col + 1));
      }
    });
    this._attachPortalOutsideClose(control, tm, control.el, () => {
      if (tm.open) this._closeTime(control);
    });
    return tm;
  }

  _timeSetPart(control, col, value, opts = {}) {
    const tm = control.time;
    if (!tm) return;
    if (this._timePart(tm, col) === value) return;
    if (tm.twelveHour && col === 0) {
      const pm = tm.pending.hour >= 12;
      tm.pending.hour = (value % 12) + (pm ? 12 : 0);
    } else if (tm.twelveHour && col === tm.periodCol) {
      tm.pending.hour = (tm.pending.hour % 12) + (value ? 12 : 0);
    } else if (col === 0) {
      tm.pending.hour = value;
    } else if (col === 1) {
      tm.pending.minute = value;
    } else {
      tm.pending.second = value;
    }
    tm.activeSegment = wfClamp(col, 0, tm.segmentCount - 1);
    this._timeSnapPending(control);
    this._renderTimeActive(control);
    tm.surgeDir = 1;
    tm.current = Math.max(tm.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = tm.pool;
    if (!pool || !tm.el) return;
    pool.current = tm.current;
    pool.alpha = 1;
    pool.flowPhase += 0.5;
    if (this.state.mode === 'webgl') {
      const rect = tm.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, tm.focusTarget, {
          amp: opts.fromPointer ? -0.3 : -0.55,
          sigmaPx: 10,
          ring: 0.16,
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

  _timeSetSegment(control, seg, opts = {}) {
    const tm = control.time;
    if (!tm) return;
    const next = wfClamp(seg, 0, tm.segmentCount - 1);
    if (next === tm.activeSegment && opts.quiet) return;
    tm.activeSegment = next;
    this._renderTimeActive(control);
    if (!opts.quiet) {
      tm.current = Math.max(tm.current, 0.6);
      if (tm.pool) tm.pool.current = tm.current;
      if (this.state.mode === 'webgl') this.state.needsRender = true;
    }
  }

  _timeAdjust(control, delta) {
    const tm = control.time;
    if (!tm) return;
    const col = tm.colEls[tm.activeSegment];
    if (!col || !col.options.length) return;
    const cur = this._timePart(tm, tm.activeSegment);
    let idx = col.options.findIndex((opt) => opt.value === cur);
    if (idx < 0) idx = 0;
    const len = col.options.length;
    const next = col.options[(((idx + delta) % len) + len) % len];
    this._timeSetPart(control, tm.activeSegment, next.value, {});
    tm.surgeDir = delta >= 0 ? 1 : -1;
  }

  _renderTimeActive(control, opts = {}) {
    const tm = control.time;
    if (!tm || !tm.el) return;
    const p = tm.pending;
    let activeEntry = null;
    for (let c = 0; c < tm.colEls.length; c += 1) {
      const col = tm.colEls[c];
      if (!col) continue;
      let best = col.options[0];
      let bestScore = Infinity;
      const want = this._timePart(tm, c);
      for (const opt of col.options) {
        const on = opt.value === want;
        opt.el.setAttribute('aria-selected', on ? 'true' : 'false');
        opt.el.removeAttribute('data-active');
        if (on) { best = opt; bestScore = -1; }
        if (bestScore !== -1) {
          const diff = Math.abs(opt.value - want);
          if (diff < bestScore) {
            bestScore = diff;
            best = opt;
          }
        }
      }
      if (c === tm.activeSegment && best) {
        best.el.setAttribute('data-active', '');
        activeEntry = best;
      }
    }
    tm.activeIndex = activeEntry ? activeEntry.index : -1;
    if (activeEntry) control.el.setAttribute('aria-activedescendant', activeEntry.el.id);
    else control.el.removeAttribute('aria-activedescendant');
    if (tm.displayEl) tm.displayEl.textContent = this._timeDisplayFormat(tm);
    if (tm.open && !opts.silent) this._scrollTimeActive(control);
    if (!opts.silent) this._syncTimeGeometry(control);
  }

  _scrollTimeActive(control) {
    const tm = control.time;
    if (!tm || !tm.open) return;
    const col = tm.colEls[tm.activeSegment];
    if (!col || !col.listEl) return;
    const entry = col.options.find((opt) => opt.value === this._timePart(tm, tm.activeSegment));
    if (!entry) return;
    const listEl = col.listEl;
    const listRect = listEl.getBoundingClientRect();
    const rowRect = entry.el.getBoundingClientRect();
    if (rowRect.height < 1 || listRect.height < 1) return;
    listEl.scrollTop += rowRect.top + rowRect.height / 2 - (listRect.top + listRect.height / 2);
  }

  _syncTimeGeometry(control, opts = {}) {
    const tm = control.time;
    if (!tm || !tm.open || !tm.el) return;
    const panelRect = tm.el.getBoundingClientRect();
    let frac = 0.5;
    const entry = tm.activeIndex >= 0 ? tm.optionEls[tm.activeIndex] : null;
    if (entry && panelRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      if (rowRect.height >= 1) {
        frac = wfClamp((rowRect.top + rowRect.height / 2 - panelRect.top) / panelRect.height, 0.05, 0.95);
      }
    }
    tm.focusTarget = frac;
    const secs = tm.pending.hour * 3600 + tm.pending.minute * 60 + tm.pending.second;
    const t = wfClamp(secs / 86399, 0, 1);
    tm.fillTarget = WF_SELECTMENU_FILL.base + WF_SELECTMENU_FILL.span * t;
    tm.el.style.setProperty('--wf-fill', tm.fillTarget.toFixed(4));
    tm.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      tm.focusDisplay = frac;
      tm.fillDisplay = tm.fillTarget;
      if (tm.pool) {
        tm.pool.focus = frac;
        tm.pool.focusY = frac;
        tm.pool.fill = tm.fillTarget;
      }
    }
  }

  _openTime(control) {
    if (this.state.destroyed) return;
    const tm = control.time;
    if (!tm || tm.open) return;
    this._ensureTimePanel(control);
    const parsed = wfParseTimeValue(String(control.el.value == null ? '' : control.el.value));
    tm.pending = {
      hour: parsed ? parsed.hour : 0,
      minute: parsed ? parsed.minute : 0,
      second: parsed ? parsed.second : 0,
    };
    this._timeSnapPending(control);
    tm.activeSegment = 0;
    tm.open = true;
    control.el.setAttribute('aria-expanded', 'true');
    control.el.setAttribute('aria-controls', tm.id);
    control.poolEl.setAttribute('data-water-open', '');
    tm.el.setAttribute('data-water-open', '');
    this._renderTimeActive(control, { silent: true });
    const size = this._timePanelSize(tm);
    this._positionListPanel(control, tm, size[0], size[1]);
    this._scrollTimeActive(control);
    this._syncTimeGeometry(control, { initial: true });
    this._startOverlayArrival(control, tm.el);
    tm.current = 1;
    tm.surgeDir = 1;
    control.current = 1;
    control.surgeDir = 1;
    control.pool.flowPhase += 1.1;
    const pool = tm.pool;
    if (pool && tm.el) {
      pool.alpha = 1;
      pool.current = 1;
      pool.focus = tm.focusTarget;
      pool.fill = tm.fillTarget;
      pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        const rect = tm.el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pool.sim.splash(0.5, tm.focusTarget, {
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
  }

  _closeTime(control, opts = {}) {
    const tm = control.time;
    if (!tm || !tm.open) return;
    tm.open = false;
    tm.activeIndex = -1;
    this._clearOverlayArrival(tm.el);
    control.poolEl.removeAttribute('data-water-open');
    if (tm.el) tm.el.removeAttribute('data-water-open');
    control.el.setAttribute('aria-expanded', 'false');
    control.el.removeAttribute('aria-activedescendant');
    if (tm.optionEls) {
      for (const item of tm.optionEls) item.el.removeAttribute('data-active');
    }
    tm.current = 0;
    if (tm.pool) {
      tm.pool.alpha = 0;
      tm.pool.current = 0;
      tm.pool.animating = false;
    }
    control.current = 1;
    control.pool.flowPhase += 0.6;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.32, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    void opts;
  }

  _commitTime(control) {
    const tm = control.time;
    if (!tm || !tm.open) return;
    this._timeSnapPending(control);
    const value = this._timeFormat(tm.pending, tm.hasSeconds);
    const parts = { hour: tm.pending.hour, minute: tm.pending.minute, second: tm.pending.second };
    this._closeTime(control, { source: 'commit' });
    tm.internal = true;
    try {
      control.el.value = value;
      this._syncTimeFromValue(control, { value });
      this._timeBurst(control, true);
      const ts = control.timeState;
      try {
        control.el.dispatchEvent(new Event('input', { bubbles: true }));
        control.el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch {
        /* events are best effort */
      }
      dispatchWaterEvent(control.el, 'waterflow:input', {
        value: ts.value,
        length: ts.value.length,
        percent: ts.percent,
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
      });
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'selected',
        value: ts.value,
        percent: ts.percent,
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
      });
    } finally {
      tm.internal = false;
    }
  }

  _onTimeKeyDown(control, event) {
    if (this.state.destroyed) return;
    const tm = control.time;
    if (!tm) return;
    const key = event.key;
    if (!tm.open) {
      if (key === 'ArrowDown' || key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        this._openTime(control);
      }
      return;
    }
    const segCount = tm.segmentCount;
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      this._timeAdjust(control, key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      const delta = key === 'ArrowRight' ? 1 : -1;
      this._timeSetSegment(control, (tm.activeSegment + delta + segCount) % segCount);
      return;
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      const col = tm.colEls[tm.activeSegment];
      if (!col || !col.options.length) return;
      const opt = key === 'Home' ? col.options[0] : col.options[col.options.length - 1];
      this._timeSetPart(control, tm.activeSegment, opt.value, {});
      return;
    }
    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault();
      this._timeAdjust(control, key === 'PageDown' ? 5 : -5);
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      this._commitTime(control);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeTime(control, { source: 'escape' });
      return;
    }
    if (key === 'Tab') {
      this._closeTime(control, { source: 'tab' });
      return;
    }
    if (key === ' ' || key === 'Spacebar') event.preventDefault();
  }

  _setTimeValue(control, value) {
    const el = control.el;
    const tm = control.time;
    let out = '';
    if (value !== '') {
      const parsed = wfParseTimeValue(value);
      if (!parsed) throw new Error('Waterflow.setState: time state must be an HH:MM or HH:MM:SS string or ""');
      out = this._timeFormat(parsed, tm ? tm.hasSeconds : parsed.hasSeconds);
    }
    if (tm) tm.internal = true;
    try {
      el.value = out;
      this._syncTimeFromValue(control, { value: out });
      if (tm && tm.open) {
        this._renderTimeActive(control, { silent: true });
        const size = this._timePanelSize(tm);
        this._positionListPanel(control, tm, size[0], size[1]);
        this._scrollTimeActive(control);
        this._syncTimeGeometry(control, { initial: true });
      }
      this._timeBurst(control, out !== '');
      const ts = control.timeState;
      dispatchWaterEvent(el, 'waterflow:input', {
        value: ts.value,
        length: ts.value.length,
        percent: ts.percent,
        hour: ts.hour,
        minute: ts.minute,
        second: ts.second,
      });
      dispatchWaterEvent(el, 'waterflow:state', {
        state: out ? 'selected' : 'cleared',
        value: ts.value,
        percent: ts.percent,
        hour: ts.hour,
        minute: ts.minute,
        second: ts.second,
      });
    } finally {
      if (tm) tm.internal = false;
    }
  }

  /* ---- Colour picker — native colour swatch + hex field + portalled swatches ---- */

  _colorName(hex) {
    const hit = WF_COLOR_SWATCHES.find((item) => item[1] === hex);
    return hit ? hit[0] : null;
  }

  _setupColor(control) {
    const el = control.el;
    const initial = wfParseHexColor(el.value) || '#000000';
    el.value = initial;
    const label = this._triggerLabel(el, 'Colour');
    const hexEl = document.createElement('input');
    hexEl.type = 'text';
    hexEl.className = 'wf-color__hex';
    hexEl.setAttribute('data-water-ui', '');
    hexEl.setAttribute('data-water-hex', '');
    hexEl.setAttribute('aria-label', `${label} hex colour`);
    hexEl.setAttribute('maxlength', '7');
    hexEl.setAttribute('spellcheck', 'false');
    hexEl.setAttribute('autocomplete', 'off');
    hexEl.setAttribute('autocapitalize', 'off');
    hexEl.setAttribute('inputmode', 'text');
    control.poolEl.appendChild(hexEl);
    const cp = {
      id: `wf-color-${this.id}-${control.id}`,
      el: null,
      listEl: null,
      pool: null,
      optionEls: [],
      open: false,
      activeIndex: -1,
      focusDisplay: 0.5,
      focusTarget: 0.5,
      fillDisplay: WF_COLOR_FILL,
      fillTarget: WF_COLOR_FILL,
      current: 0,
      surgeDir: 1,
      hexEl,
      commitStart: initial,
      pointerHandled: false,
      internal: false,
    };
    control.color = cp;
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-controls', cp.id);
    this._syncColorFromValue(control, { initial: true, value: initial });
    this._on(el, 'input', () => {
      if (!cp.internal) this._onColorNative(control);
    });
    this._on(el, 'change', () => {
      if (!cp.internal) this._onColorNative(control);
    });
    this._on(el, 'focus', () => this._onColorFocus(control));
    this._on(el, 'blur', () => {
      if (document.activeElement !== hexEl) control.colorState.focused = false;
    });
    this._on(el, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      cp.pointerHandled = true;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
      if (cp.open) this._closeColor(control, { source: 'trigger' });
      else this._openColor(control);
    });
    this._on(el, 'click', (event) => {
      event.preventDefault();
      if (cp.pointerHandled) {
        cp.pointerHandled = false;
        return;
      }
      if (cp.open) this._closeColor(control, { source: 'trigger' });
      else this._openColor(control);
    });
    this._on(el, 'keydown', (event) => this._onColorKeyDown(control, event));
    this._on(hexEl, 'focus', () => {
      control.colorState.focused = true;
      cp.commitStart = String(el.value || '').toLowerCase() || '#000000';
      try {
        hexEl.select();
      } catch {
        /* ignore */
      }
    });
    this._on(hexEl, 'input', () => this._onColorHexInput(control));
    this._on(hexEl, 'keydown', (event) => {
      if (this.state.destroyed) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        this._commitColorHex(control, { force: true });
        return;
      }
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault();
        const hex = String(el.value || '#000000').toLowerCase();
        hexEl.value = hex;
        hexEl.removeAttribute('aria-invalid');
        this._syncColorFromValue(control, { value: hex, hexInvalid: false });
      }
    });
    this._on(hexEl, 'change', () => this._commitColorHex(control));
    this._on(hexEl, 'blur', () => {
      this._commitColorHex(control);
      if (document.activeElement !== el) control.colorState.focused = false;
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncColorFromValue(control, { keepHex: true });
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncColorFromValue(control, opts = {}) {
    const el = control.el;
    const cp = control.color;
    const raw = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const hex = wfParseHexColor(raw) || '#000000';
    if (opts.value === undefined && String(el.value || '').toLowerCase() !== hex) {
      try {
        el.value = hex;
      } catch {
        /* ignore */
      }
    }
    const prev = control.colorState || { focused: false, hexInvalid: false };
    const hexInvalid = opts.hexInvalid !== undefined ? opts.hexInvalid : !!prev.hexInvalid;
    const invalid = this._fieldInvalid(el);
    const percent = WF_COLOR_FILL;
    control.colorState = {
      value: hex,
      percent,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      invalid,
      hexInvalid,
    };
    if (cp && opts.keepHex !== true) {
      cp.hexEl.value = hex;
      if (!hexInvalid) cp.hexEl.removeAttribute('aria-invalid');
    }
    const state = invalid || hexInvalid ? 'invalid' : 'filled';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.poolEl.style.setProperty('--wf-color', hex);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (cp && cp.open) this._renderColorActive(control);
    return state;
  }

  _colorBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(0.25, 0.5, {
          amp: growing ? -0.56 : 0.44,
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
  }

  _onColorFocus(control) {
    control.colorState.focused = true;
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.62, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onColorNative(control) {
    const cp = control.color;
    const prev = control.colorState.value;
    const state = this._syncColorFromValue(control, { hexInvalid: false });
    const cs = control.colorState;
    if (cp) cp.commitStart = cs.value;
    if (cs.value !== prev) this._colorBurst(control, true);
    if (cp && cp.open) this._renderColorActive(control);
    const name = this._colorName(cs.value);
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: cs.value,
      hex: cs.value,
      percent: cs.percent,
      name,
    });
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state,
      value: cs.value,
      hex: cs.value,
      name,
      percent: cs.percent,
    });
  }

  _onColorHexInput(control) {
    if (this.state.destroyed) return;
    const cp = control.color;
    const el = control.el;
    if (!cp) return;
    const hexEl = cp.hexEl;
    const raw = String(hexEl.value || '');
    const hex = wfParseHexColor(raw);
    if (!hex) {
      hexEl.setAttribute('aria-invalid', 'true');
      const prevState = control.colorState;
      control.colorState = { ...prevState, hexInvalid: true };
      control.poolEl.setAttribute('data-water-state', 'invalid');
      el.setAttribute('data-water-state', 'invalid');
      return;
    }
    hexEl.removeAttribute('aria-invalid');
    const prev = control.colorState.value;
    cp.internal = true;
    try {
      if (el.value !== hex) el.value = hex;
      const state = this._syncColorFromValue(control, { value: hex, hexInvalid: false, keepHex: true });
      const cs = control.colorState;
      if (cs.value !== prev) this._colorBurst(control, true);
      if (cp.open) this._renderColorActive(control);
      if (hex !== prev) {
        try {
          el.dispatchEvent(new Event('input', { bubbles: true }));
        } catch {
          /* events are best effort */
        }
        const name = this._colorName(hex);
        dispatchWaterEvent(el, 'waterflow:input', { value: hex, hex, percent: cs.percent, name });
        dispatchWaterEvent(el, 'waterflow:state', { state, value: hex, hex, name, percent: cs.percent });
      }
      void state;
    } finally {
      cp.internal = false;
    }
    if (document.activeElement !== hexEl) hexEl.value = hex;
  }

  _commitColorHex(control, opts = {}) {
    const cp = control.color;
    const el = control.el;
    if (!cp) return;
    const hexEl = cp.hexEl;
    const raw = String(hexEl.value || '');
    const hex = wfParseHexColor(raw);
    if (!hex) {
      const current = String(el.value || '#000000').toLowerCase();
      hexEl.value = current;
      hexEl.removeAttribute('aria-invalid');
      this._syncColorFromValue(control, { value: current, hexInvalid: false });
      return;
    }
    hexEl.value = hex;
    hexEl.removeAttribute('aria-invalid');
    const prevNative = String(el.value || '').toLowerCase();
    const changed = hex !== cp.commitStart || hex !== prevNative || !!opts.force;
    cp.internal = true;
    try {
      if (el.value !== hex) el.value = hex;
      const state = this._syncColorFromValue(control, { value: hex, hexInvalid: false });
      const cs = control.colorState;
      if (changed) {
        try {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } catch {
          /* events are best effort */
        }
        const name = this._colorName(hex);
        dispatchWaterEvent(el, 'waterflow:input', { value: hex, hex, percent: cs.percent, name });
        dispatchWaterEvent(el, 'waterflow:state', { state, value: hex, hex, name, percent: cs.percent });
      }
      void state;
      cp.commitStart = hex;
      if (changed) this._colorBurst(control, true);
    } finally {
      cp.internal = false;
    }
  }

  _renderColorActive(control) {
    const cp = control.color;
    if (!cp || !cp.el) return;
    const cur = control.colorState.value;
    let activeEntry = null;
    for (let i = 0; i < cp.optionEls.length; i += 1) {
      const item = cp.optionEls[i];
      item.el.setAttribute('aria-selected', item.hex === cur ? 'true' : 'false');
      if (i === cp.activeIndex) {
        item.el.setAttribute('data-active', '');
        activeEntry = item;
      } else {
        item.el.removeAttribute('data-active');
      }
    }
    if (activeEntry) control.el.setAttribute('aria-activedescendant', activeEntry.el.id);
    else control.el.removeAttribute('aria-activedescendant');
  }

  _syncColorGeometry(control, opts = {}) {
    const cp = control.color;
    if (!cp || !cp.open || !cp.el) return;
    const panelRect = cp.el.getBoundingClientRect();
    let frac = 0.5;
    const entry = cp.activeIndex >= 0 ? cp.optionEls[cp.activeIndex] : null;
    if (entry && panelRect.height >= 1) {
      const rowRect = entry.el.getBoundingClientRect();
      if (rowRect.height >= 1) {
        frac = wfClamp((rowRect.top + rowRect.height / 2 - panelRect.top) / panelRect.height, 0.05, 0.95);
      }
    }
    cp.focusTarget = frac;
    cp.fillTarget = WF_COLOR_FILL;
    cp.el.style.setProperty('--wf-fill', cp.fillTarget.toFixed(4));
    cp.el.style.setProperty('--wf-menu-focus', frac.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      cp.focusDisplay = frac;
      cp.fillDisplay = cp.fillTarget;
      if (cp.pool) {
        cp.pool.focus = frac;
        cp.pool.focusY = frac;
        cp.pool.fill = cp.fillTarget;
      }
    }
  }

  _ensureColorPanel(control) {
    const cp = control.color;
    if (cp.el) return cp;
    const label = `${this._triggerLabel(control.el, 'Colour')} colour picker`;
    const base = this._createPortalBase(control, 'colorpicker', 'color', {
      id: cp.id,
      role: 'dialog',
      label,
      className: 'wf-colourpicker',
    });
    const title = document.createElement('div');
    title.className = 'wf-colourpicker__title';
    title.textContent = 'Choose a colour';
    title.id = `${cp.id}-title`;
    const grid = document.createElement('div');
    grid.className = 'wf-selectmenu__list wf-colourpicker__grid';
    grid.setAttribute('role', 'listbox');
    grid.setAttribute('aria-labelledby', title.id);
    grid.id = `${cp.id}-grid`;
    const optionEls = [];
    for (let i = 0; i < WF_COLOR_SWATCHES.length; i += 1) {
      const [name, hex] = WF_COLOR_SWATCHES[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wf-colourpicker__swatch';
      btn.setAttribute('role', 'option');
      btn.setAttribute('tabindex', '-1');
      btn.setAttribute('data-index', String(i));
      btn.setAttribute('data-hex', hex);
      btn.setAttribute('aria-label', `${name} ${hex}`);
      btn.id = `${cp.id}-s-${i}`;
      btn.style.setProperty('--wf-swatch', hex);
      grid.appendChild(btn);
      optionEls.push({ el: btn, full: i, hex, name });
    }
    base.el.appendChild(title);
    base.el.appendChild(grid);
    cp.el = base.el;
    cp.listEl = grid;
    cp.pool = base.pool;
    cp.optionEls = optionEls;
    this._on(base.el, 'mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    this._on(base.el, 'pointermove', (event) => {
      if (this.state.destroyed || !cp.open || event.pointerType !== 'mouse') return;
      const sw = event.target && event.target.closest ? event.target.closest('.wf-colourpicker__swatch') : null;
      if (!sw || !base.el.contains(sw)) return;
      const idx = Number(sw.getAttribute('data-index'));
      if (!Number.isInteger(idx) || idx === cp.activeIndex) return;
      this._setColorActive(control, idx, { fromPointer: true });
    });
    this._on(base.el, 'click', (event) => {
      if (this.state.destroyed || !cp.open) return;
      const sw = event.target && event.target.closest ? event.target.closest('.wf-colourpicker__swatch') : null;
      if (!sw || !base.el.contains(sw)) return;
      event.preventDefault();
      const idx = Number(sw.getAttribute('data-index'));
      if (Number.isInteger(idx)) this._commitColorIndex(control, idx);
    });
    this._attachPortalOutsideClose(control, cp, control.el, () => {
      if (cp.open) this._closeColor(control);
    });
    return cp;
  }

  _openColor(control) {
    if (this.state.destroyed) return;
    const cp = control.color;
    if (!cp || cp.open) return;
    this._ensureColorPanel(control);
    const cur = control.colorState.value;
    let idx = cp.optionEls.findIndex((item) => item.hex === cur);
    if (idx < 0) idx = 0;
    cp.activeIndex = idx;
    cp.open = true;
    control.el.setAttribute('aria-expanded', 'true');
    control.el.setAttribute('aria-controls', cp.id);
    control.poolEl.setAttribute('data-water-open', '');
    cp.el.setAttribute('data-water-open', '');
    this._renderColorActive(control);
    this._positionListPanel(control, cp, 216, 260);
    this._syncColorGeometry(control, { initial: true });
    this._startOverlayArrival(control, cp.el);
    cp.current = 1;
    cp.surgeDir = 1;
    control.current = 1;
    control.surgeDir = 1;
    control.pool.flowPhase += 1.1;
    const pool = cp.pool;
    if (pool && cp.el) {
      pool.alpha = 1;
      pool.current = 1;
      pool.focus = cp.focusTarget;
      pool.fill = cp.fillTarget;
      pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        const rect = cp.el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pool.sim.splash(0.5, cp.focusTarget, {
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
  }

  _closeColor(control, opts = {}) {
    const cp = control.color;
    if (!cp || !cp.open) return;
    cp.open = false;
    cp.activeIndex = -1;
    this._clearOverlayArrival(cp.el);
    control.poolEl.removeAttribute('data-water-open');
    if (cp.el) cp.el.removeAttribute('data-water-open');
    control.el.setAttribute('aria-expanded', 'false');
    control.el.removeAttribute('aria-activedescendant');
    if (cp.optionEls) {
      for (const item of cp.optionEls) item.el.removeAttribute('data-active');
    }
    cp.current = 0;
    if (cp.pool) {
      cp.pool.alpha = 0;
      cp.pool.current = 0;
      cp.pool.animating = false;
    }
    control.current = 1;
    control.pool.flowPhase += 0.6;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.32, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    void opts;
  }

  _setColorActive(control, idx, opts = {}) {
    const cp = control.color;
    if (!cp || !cp.open) return;
    const count = cp.optionEls.length;
    if (!count) return;
    const next = ((idx % count) + count) % count;
    if (next === cp.activeIndex && !opts.force) return;
    const prevIdx = cp.activeIndex;
    cp.activeIndex = next;
    this._renderColorActive(control);
    cp.surgeDir = next >= prevIdx ? 1 : -1;
    this._syncColorGeometry(control);
    cp.current = Math.max(cp.current, opts.fromPointer ? 0.55 : 0.9);
    const pool = cp.pool;
    if (!pool) return;
    pool.current = cp.current;
    pool.alpha = 1;
    pool.flowPhase += cp.surgeDir * (opts.fromPointer ? 0.45 : 1.0);
    if (this.state.mode === 'webgl') {
      const rect = cp.el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        pool.sim.stamp(0.5, cp.focusTarget, {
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

  _commitColorIndex(control, idx) {
    const cp = control.color;
    const el = control.el;
    if (!cp) return;
    const entry = cp.optionEls[idx];
    if (!entry) return;
    const hex = entry.hex;
    this._closeColor(control, { source: 'commit' });
    cp.internal = true;
    try {
      el.value = hex;
      cp.hexEl.removeAttribute('aria-invalid');
      const state = this._syncColorFromValue(control, { value: hex, hexInvalid: false });
      cp.commitStart = hex;
      this._colorBurst(control, true);
      try {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch {
        /* events are best effort */
      }
      const cs = control.colorState;
      dispatchWaterEvent(el, 'waterflow:input', { value: hex, hex, percent: cs.percent, name: entry.name });
      dispatchWaterEvent(el, 'waterflow:state', {
        state: 'selected',
        value: hex,
        hex,
        percent: cs.percent,
        name: entry.name,
      });
      void state;
    } finally {
      cp.internal = false;
    }
  }

  _onColorKeyDown(control, event) {
    if (this.state.destroyed) return;
    const cp = control.color;
    if (!cp) return;
    const key = event.key;
    const count = cp.optionEls.length;
    if (!cp.open) {
      if (key === 'ArrowDown' || key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        this._openColor(control);
      }
      return;
    }
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      event.preventDefault();
      this._setColorActive(control, cp.activeIndex + (key === 'ArrowRight' ? 1 : -1));
      return;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      this._setColorActive(control, cp.activeIndex + (key === 'ArrowDown' ? 4 : -4));
      return;
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      this._setColorActive(control, key === 'Home' ? 0 : count - 1);
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (cp.activeIndex >= 0) this._commitColorIndex(control, cp.activeIndex);
      return;
    }
    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      this._closeColor(control, { source: 'escape' });
      return;
    }
    if (key === 'Tab') {
      this._closeColor(control, { source: 'tab' });
    }
  }

  _setColorValue(control, hex) {
    const el = control.el;
    const cp = control.color;
    if (!cp) return;
    cp.internal = true;
    try {
      el.value = hex;
      cp.hexEl.removeAttribute('aria-invalid');
      const state = this._syncColorFromValue(control, { value: hex, hexInvalid: false });
      cp.commitStart = hex;
      if (cp.open) {
        let idx = cp.optionEls.findIndex((item) => item.hex === hex);
        if (idx < 0) idx = 0;
        cp.activeIndex = idx;
        this._renderColorActive(control);
        this._positionListPanel(control, cp, 216, 260);
        this._syncColorGeometry(control, { initial: true });
      }
      this._colorBurst(control, true);
      const cs = control.colorState;
      const name = this._colorName(hex);
      dispatchWaterEvent(el, 'waterflow:input', { value: hex, hex, percent: cs.percent, name });
      dispatchWaterEvent(el, 'waterflow:state', { state, value: hex, hex, percent: cs.percent, name });
      void state;
    } finally {
      cp.internal = false;
    }
  }

  /* ---- File drop — drop-zone pool + real <input type="file"> ---- */

  _setupFiledrop(control) {
    const el = control.el;
    const promptText = (el.getAttribute('data-water-prompt') || 'Drop files here or tap to browse').trim();
    const content = document.createElement('div');
    content.className = 'wf-drop__content';
    content.setAttribute('data-water-ui', '');
    const promptEl = document.createElement('span');
    promptEl.className = 'wf-drop__prompt';
    promptEl.textContent = promptText;
    const metaEl = document.createElement('span');
    metaEl.className = 'wf-drop__meta';
    const listEl = document.createElement('ul');
    listEl.className = 'wf-drop__list';
    listEl.setAttribute('role', 'list');
    listEl.setAttribute('aria-label', 'Selected files');
    listEl.hidden = true;
    const statusEl = document.createElement('span');
    statusEl.className = 'wf-drop__status wf-sr-only';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    content.appendChild(promptEl);
    content.appendChild(metaEl);
    content.appendChild(listEl);
    control.poolEl.appendChild(content);
    control.poolEl.appendChild(statusEl);
    const maxFilesRaw = parseInt(el.getAttribute('data-water-max-files'), 10);
    const maxSizeRaw = parseInt(el.getAttribute('data-water-max-size'), 10);
    const fd = {
      contentEl: content,
      promptEl,
      metaEl,
      listEl,
      statusEl,
      files: [],
      maxFiles: Number.isFinite(maxFilesRaw) && maxFilesRaw > 0 ? maxFilesRaw : 4,
      maxSize: Number.isFinite(maxSizeRaw) && maxSizeRaw > 0 ? maxSizeRaw : 5 * 1024 * 1024,
      multi: !!el.multiple,
      dragDepth: 0,
      dragging: false,
      lastStamp: 0,
      internal: false,
    };
    control.filedrop = fd;
    const initialFiles = [];
    try {
      if (el.files && el.files.length) {
        for (const f of el.files) initialFiles.push(f);
      }
    } catch {
      /* ignore */
    }
    this._syncFiledrop(control, { files: initialFiles, initial: true });
    this._on(el, 'change', () => {
      if (!fd.internal) this._onFiledropNative(control);
    });
    this._on(listEl, 'click', (event) => {
      if (this.state.destroyed) return;
      const btn = event.target && event.target.closest ? event.target.closest('.wf-drop__remove') : null;
      if (!btn || !listEl.contains(btn)) return;
      event.preventDefault();
      event.stopPropagation();
      const index = Number(btn.getAttribute('data-index'));
      if (Number.isInteger(index)) this._removeFiledropAt(control, index);
    });
    this._on(el, 'focus', () => {
      control.filedropState.focused = true;
      control.current = Math.max(control.current, 0.7);
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.55, 9);
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(el, 'blur', () => {
      control.filedropState.focused = false;
    });
    this._on(control.poolEl, 'dragenter', (event) => {
      if (this.state.destroyed) return;
      event.preventDefault();
      fd.dragDepth += 1;
      if (!fd.dragging) this._filedropDragStart(control);
      this._filedropDragRipple(control, event);
    });
    this._on(control.poolEl, 'dragover', (event) => {
      if (this.state.destroyed) return;
      event.preventDefault();
      try {
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      } catch {
        /* ignore */
      }
      if (!fd.dragging) {
        fd.dragDepth = 1;
        this._filedropDragStart(control);
      }
      this._filedropDragRipple(control, event);
    });
    this._on(control.poolEl, 'dragleave', (event) => {
      if (this.state.destroyed) return;
      event.preventDefault();
      fd.dragDepth = Math.max(0, fd.dragDepth - 1);
      if (fd.dragDepth === 0) this._filedropDragEnd(control);
    });
    this._on(control.poolEl, 'drop', (event) => {
      if (this.state.destroyed) return;
      event.preventDefault();
      event.stopPropagation();
      fd.dragDepth = 0;
      this._filedropDragEnd(control);
      const dt = event.dataTransfer;
      const files = dt && dt.files ? Array.from(dt.files) : [];
      this._filedropAccept(control, files, { source: 'drop' });
    });
    this._on(window, 'drop', () => {
      if (!fd.dragging && fd.dragDepth === 0) return;
      fd.dragDepth = 0;
      this._filedropDragEnd(control);
    });
    this._on(window, 'dragend', () => {
      if (fd.dragging || fd.dragDepth) {
        fd.dragDepth = 0;
        this._filedropDragEnd(control);
      }
    });
  }

  _filedropDragStart(control) {
    const fd = control.filedrop;
    if (!fd) return;
    fd.dragging = true;
    control.poolEl.setAttribute('data-water-dragover', '');
    control.filedropState.dragging = true;
    control.current = 1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.splash(0.5, 0.5, {
          amp: -0.5,
          sigmaPx: 13,
          ring: 0.22,
          ringRadiusPx: 20,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _filedropDragEnd(control) {
    const fd = control.filedrop;
    if (!fd || !fd.dragging) return;
    fd.dragging = false;
    control.poolEl.removeAttribute('data-water-dragover');
    control.filedropState.dragging = false;
    control.current = Math.max(control.current, 0.55);
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _filedropDragRipple(control, event) {
    const fd = control.filedrop;
    if (!fd) return;
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    if (now - fd.lastStamp < 90) return;
    fd.lastStamp = now;
    control.current = 1;
    if (this.state.mode !== 'webgl') return;
    const loc = this._localUV(control.poolEl, event.clientX, event.clientY, false);
    if (!loc) return;
    const pool = control.pool;
    pool.sim.splash(loc.u, loc.v, {
      amp: -0.4,
      sigmaPx: 11,
      ring: 0.2,
      ringRadiusPx: 16,
      poolW: loc.rect.width,
      poolH: loc.rect.height,
    });
    pool.flowPhase += 0.35;
    this.state.needsRender = true;
    this._ensureLoop();
  }

  _syncFiledrop(control, opts = {}) {
    const el = control.el;
    const fd = control.filedrop;
    if (!fd) return 'empty';
    let files = opts.files !== undefined ? opts.files : fd.files;
    if (!fd.multi) files = files.slice(0, 1);
    fd.files = files;
    const count = files.length;
    let size = 0;
    for (const f of files) size += Number(f && f.size) || 0;
    const over = count > fd.maxFiles || size > fd.maxSize;
    const invalid = this._fieldInvalid(el);
    const capacity = Math.max(count / fd.maxFiles, size / fd.maxSize);
    const percent = WF_FILEDROP_FILL.base + WF_FILEDROP_FILL.span * wfClamp(capacity, 0, 1);
    const prev = control.filedropState || { focused: false };
    const state = invalid ? 'invalid' : over ? 'over' : count > 0 ? 'filled' : 'empty';
    control.filedropState = {
      count,
      size,
      percent,
      over,
      dragging: !!fd.dragging,
      focused: opts.focused !== undefined ? opts.focused : !!prev.focused,
      invalid,
    };
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.fillTarget = percent;
    control.poolEl.style.setProperty('--wf-fill', percent.toFixed(4));
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = percent;
      control.pool.fill = percent;
    }
    if (count === 0) {
      fd.metaEl.textContent = `UP TO ${fd.maxFiles} ${fd.maxFiles === 1 ? 'FILE' : 'FILES'} \u00b7 ${wfFormatBytes(fd.maxSize)} TOTAL`;
    } else {
      fd.metaEl.textContent = `${count} ${count === 1 ? 'FILE' : 'FILES'} \u00b7 ${wfFormatBytes(size)}${over ? ' \u00b7 OVER LIMIT' : ''}`;
    }
    while (fd.listEl.firstChild) fd.listEl.removeChild(fd.listEl.firstChild);
    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const label = String((f && f.name) || 'file');
      const li = document.createElement('li');
      li.className = 'wf-drop__item';
      const nameEl = document.createElement('span');
      nameEl.className = 'wf-drop__name';
      nameEl.textContent = label;
      const sizeEl = document.createElement('span');
      sizeEl.className = 'wf-drop__size';
      sizeEl.textContent = wfFormatBytes(Number(f && f.size) || 0);
      const removeEl = document.createElement('button');
      removeEl.type = 'button';
      removeEl.className = 'wf-drop__remove';
      removeEl.setAttribute('data-index', String(i));
      removeEl.setAttribute('aria-label', `Remove ${label}`);
      const glyph = document.createElement('span');
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = '\u00d7';
      removeEl.appendChild(glyph);
      li.appendChild(nameEl);
      li.appendChild(sizeEl);
      li.appendChild(removeEl);
      fd.listEl.appendChild(li);
    }
    fd.listEl.hidden = count === 0;
    if (opts.announce) {
      let message;
      if (count === 0) message = 'No files selected';
      else if (over) message = `${count} ${count === 1 ? 'file' : 'files'} selected, ${wfFormatBytes(size)}, over the limit`;
      else message = `${count} ${count === 1 ? 'file' : 'files'} selected, ${wfFormatBytes(size)}`;
      if (opts.removed) message = `Removed ${opts.removed}. ${message}`;
      fd.statusEl.textContent = message;
    }
    return state;
  }

  _filedropBurst(control, growing) {
    control.surgeDir = growing ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.0;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.stamp(0.5, 0.5, {
          amp: growing ? -0.55 : 0.45,
          sigmaPx: 11,
          ring: 0.24,
          ringRadiusPx: 18,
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
  }

  _filedropAccept(control, files, opts = {}) {
    const el = control.el;
    const fd = control.filedrop;
    if (!fd) return;
    let list = Array.from(files || []).filter((f) => f && typeof f.name === 'string');
    if (!fd.multi) list = list.slice(0, 1);
    const keyOf = (f) => `${f.name}:${f.size}`;
    const prevKey = fd.files.map(keyOf).join('|');
    const nextKey = list.map(keyOf).join('|');
    try {
      if (typeof DataTransfer === 'function') {
        const dt = new DataTransfer();
        for (const f of list) dt.items.add(f);
        el.files = dt.files;
      }
    } catch {
      /* keep the internal list when assignment is not possible */
    }
    fd.internal = true;
    try {
      const state = this._syncFiledrop(control, { files: list, announce: true });
      const fs = control.filedropState;
      if (nextKey !== prevKey) this._filedropBurst(control, fs.count > 0 && !fs.over);
      if (opts.source === 'drop') {
        try {
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } catch {
          /* events are best effort */
        }
      }
      const detail = {
        files: fs.count ? fd.files.map((f) => ({ name: String(f.name || ''), size: Number(f.size) || 0, type: String(f.type || '') })) : [],
        count: fs.count,
        size: fs.size,
        percent: fs.percent,
        over: fs.over,
      };
      dispatchWaterEvent(el, 'waterflow:input', detail);
      dispatchWaterEvent(el, 'waterflow:state', {
        state,
        count: fs.count,
        size: fs.size,
        percent: fs.percent,
        over: fs.over,
      });
    } finally {
      fd.internal = false;
    }
  }

  /** Remove one file from the file drop's own list and value. The native
   *  input's FileList is rebuilt from the remaining files (when DataTransfer
   *  is available); the list, fill and states resync, the removal is announced
   *  through the polite status region, and waterflow:input / waterflow:state
   *  plus native input/change events carry the new value. Focus moves to the
   *  next remove button, or back to the input when the last file is gone. */
  _removeFiledropAt(control, index) {
    const el = control.el;
    const fd = control.filedrop;
    if (!fd) return;
    const current = fd.files.slice();
    if (index < 0 || index >= current.length) return;
    const removed = current.splice(index, 1)[0];
    const removedName = String((removed && removed.name) || 'file');
    const removedDetail = {
      name: removedName,
      size: Number(removed && removed.size) || 0,
      type: String((removed && removed.type) || ''),
    };
    let applied = false;
    try {
      if (typeof DataTransfer === 'function') {
        const dt = new DataTransfer();
        for (const f of current) dt.items.add(f);
        el.files = dt.files;
        applied = true;
      }
    } catch {
      applied = false;
    }
    if (!applied) {
      try {
        el.value = '';
      } catch {
        /* keep the internal list when assignment is not possible */
      }
    }
    fd.internal = true;
    try {
      const state = this._syncFiledrop(control, { files: current, announce: true, removed: removedName });
      const fs = control.filedropState;
      this._filedropBurst(control, fs.count > 0 && !fs.over);
      try {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch {
        /* events are best effort */
      }
      const detail = {
        files: fd.files.map((f) => ({ name: String(f.name || ''), size: Number(f.size) || 0, type: String(f.type || '') })),
        count: fs.count,
        size: fs.size,
        percent: fs.percent,
        over: fs.over,
        removed: removedDetail,
      };
      dispatchWaterEvent(el, 'waterflow:input', detail);
      dispatchWaterEvent(el, 'waterflow:state', {
        state,
        count: fs.count,
        size: fs.size,
        percent: fs.percent,
        over: fs.over,
        removed: removedDetail,
      });
      const buttons = fd.listEl ? fd.listEl.querySelectorAll('.wf-drop__remove') : [];
      const target = buttons.length ? buttons[Math.min(index, buttons.length - 1)] : el;
      try {
        target.focus({ preventScroll: true });
      } catch {
        /* focus is best effort */
      }
    } finally {
      fd.internal = false;
    }
  }

  _onFiledropNative(control) {
    const el = control.el;
    const fd = control.filedrop;
    if (!fd) return;
    let files = [];
    try {
      files = el.files ? Array.from(el.files) : [];
    } catch {
      files = [];
    }
    const keyOf = (f) => `${f.name}:${f.size}`;
    const prevKey = fd.files.map(keyOf).join('|');
    const nextKey = files.map(keyOf).join('|');
    const state = this._syncFiledrop(control, { files, announce: true });
    const fs = control.filedropState;
    if (nextKey !== prevKey) this._filedropBurst(control, fs.count > 0 && !fs.over);
    const detail = {
      files: fd.files.map((f) => ({ name: String(f.name || ''), size: Number(f.size) || 0, type: String(f.type || '') })),
      count: fs.count,
      size: fs.size,
      percent: fs.percent,
      over: fs.over,
    };
    dispatchWaterEvent(el, 'waterflow:input', detail);
    dispatchWaterEvent(el, 'waterflow:state', {
      state,
      count: fs.count,
      size: fs.size,
      percent: fs.percent,
      over: fs.over,
    });
  }

  /* ---- Dual-thumb range — two native range inputs in one water channel ---- */

  _rangeFraction(r, value) {
    return wfClamp((value - r.min) / (r.max - r.min || 1), 0, 1);
  }

  _rangeSnap(r, value) {
    const decimals = (String(r.step).split('.')[1] || '').length;
    const clamped = wfClamp(value, r.min, r.max);
    const snapped = r.min + Math.round((clamped - r.min) / r.step) * r.step;
    let out = wfRound(wfClamp(snapped, r.min, r.max), Math.min(6, Math.max(0, decimals)));
    if (out > r.max) {
      out = wfRound(r.min + Math.floor((r.max - r.min) / r.step + 1e-9) * r.step, Math.min(6, Math.max(0, decimals)));
    }
    if (out < r.min) out = r.min;
    return out;
  }

  _setupRange(control) {
    const group = control.el;
    const els = Array.from(group.querySelectorAll('input[type="range"]'));
    if (els.length < 2) return;
    const a = els[0];
    const b = els[1];
    const inputs = [
      { el: a, originalAttrs: captureAttrs(a, ['min', 'max', 'step', 'aria-label', 'data-water-state']) },
      { el: b, originalAttrs: captureAttrs(b, ['min', 'max', 'step', 'aria-label', 'data-water-state']) },
    ];
    const min = Number.isFinite(parseFloat(a.min)) ? parseFloat(a.min) : 0;
    let max = Number.isFinite(parseFloat(a.max)) ? parseFloat(a.max) : 100;
    if (!(max > min)) max = min + 100;
    let step = parseFloat(a.step);
    if (!Number.isFinite(step) || step <= 0) step = 1;
    const gapRaw = parseFloat(group.getAttribute('data-water-min-gap'));
    const gap = Number.isFinite(gapRaw) && gapRaw > 0 ? Math.min(gapRaw, max - min) : 0;
    const label = this._triggerLabel(group, 'Range');
    for (const item of inputs) {
      const el = item.el;
      el.min = String(min);
      el.max = String(max);
      el.step = String(step);
      if (!el.hasAttribute('aria-label')) {
        el.setAttribute('aria-label', `${label} ${el === a ? 'minimum' : 'maximum'}`);
      }
    }
    const r = {
      inputs,
      min,
      max,
      step,
      gap,
      lo: min,
      hi: max,
      active: 'max',
      dragging: null,
      pointerId: null,
      focused: false,
      internal: false,
    };
    const loRaw = parseFloat(a.value);
    const hiRaw = parseFloat(b.value);
    let lo = this._rangeSnap(r, Number.isFinite(loRaw) ? loRaw : min);
    let hi = this._rangeSnap(r, Number.isFinite(hiRaw) ? hiRaw : max);
    if (lo > hi) {
      const t = lo;
      lo = hi;
      hi = t;
    }
    if (hi - lo < gap) {
      hi = Math.min(max, wfRound(lo + gap, 6));
      if (hi - lo < gap) lo = Math.max(min, wfRound(hi - gap, 6));
    }
    r.lo = wfRound(wfClamp(lo, min, max), 6);
    r.hi = wfRound(wfClamp(hi, min, max), 6);
    if (r.hi - r.lo < gap) r.hi = Math.min(r.max, r.lo + gap);
    if (r.hi - r.lo < gap) r.lo = Math.max(r.min, r.hi - gap);
    const thumbMin = document.createElement('span');
    thumbMin.className = 'wf-range__thumb wf-range__thumb--min';
    thumbMin.setAttribute('data-water-ui', '');
    thumbMin.setAttribute('aria-hidden', 'true');
    const thumbMax = document.createElement('span');
    thumbMax.className = 'wf-range__thumb wf-range__thumb--max';
    thumbMax.setAttribute('data-water-ui', '');
    thumbMax.setAttribute('aria-hidden', 'true');
    control.poolEl.appendChild(thumbMin);
    control.poolEl.appendChild(thumbMax);
    r.thumbEls = [thumbMin, thumbMax];
    control.range = r;
    this._syncRange(control, { initial: true });
    for (const item of inputs) {
      const el = item.el;
      const which = el === a ? 'min' : 'max';
      this._on(el, 'input', () => {
        if (r.internal) return;
        const raw = parseFloat(el.value);
        if (!Number.isFinite(raw)) return;
        this._rangeSet(control, which, raw, { source: 'keyboard', fromNative: true });
      });
      this._on(el, 'change', () => {
        if (r.internal) return;
        r.active = which;
        this._syncRangeActive(control);
        this._rangeEmitState(control, which);
      });
      this._on(el, 'focus', () => {
        r.focused = true;
        r.active = which;
        this._syncRangeActive(control);
        control.current = Math.max(control.current, 0.7);
        if (this.state.mode === 'webgl') {
          const rect = control.poolEl.getBoundingClientRect();
          const frac = this._rangeFraction(r, which === 'min' ? r.lo : r.hi);
          if (rect.width > 10) {
            control.pool.sim.splash(frac, 0.5, {
              amp: -0.5,
              sigmaPx: 10,
              ring: 0.2,
              ringRadiusPx: 15,
              poolW: rect.width,
              poolH: rect.height,
            });
          }
          this.state.needsRender = true;
          this._ensureLoop();
        }
      });
      this._on(el, 'blur', () => {
        if (this.state.destroyed) return;
        if (!group.contains(document.activeElement)) {
          r.focused = false;
          control.rangeState.focused = false;
        }
      });
    }
    this._on(control.poolEl, 'pointerdown', (event) => {
      if (this.state.destroyed) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width <= WF_RANGE_INSET_PX * 2) return;
      const x = wfClamp(
        (event.clientX - rect.left - WF_RANGE_INSET_PX) / (rect.width - WF_RANGE_INSET_PX * 2),
        0,
        1
      );
      const raw = r.min + x * (r.max - r.min);
      let which;
      if (raw <= r.lo) which = 'min';
      else if (raw >= r.hi) which = 'max';
      else if (r.lo === r.hi) which = raw >= r.hi ? 'max' : 'min';
      else which = raw - r.lo < r.hi - raw ? 'min' : 'max';
      r.active = which;
      r.dragging = which;
      r.pointerId = event.pointerId;
      control.poolEl.setAttribute('data-water-dragging', which);
      control.rangeState.dragging = true;
      const target = which === 'min' ? a : b;
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
      this._rangeSet(control, which, raw, { source: 'pointer' });
    });
    this._on(
      window,
      'pointermove',
      (event) => {
        if (this.state.destroyed || !r.dragging) return;
        if (r.pointerId !== null && event.pointerId !== r.pointerId) return;
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width <= WF_RANGE_INSET_PX * 2) return;
        const x = wfClamp(
          (event.clientX - rect.left - WF_RANGE_INSET_PX) / (rect.width - WF_RANGE_INSET_PX * 2),
          0,
          1
        );
        const raw = r.min + x * (r.max - r.min);
        this._rangeSet(control, r.dragging, raw, { source: 'pointer' });
      },
      { passive: true }
    );
    const endDrag = (event) => {
      if (this.state.destroyed || !r.dragging) return;
      if (event && event.pointerId !== undefined && r.pointerId !== null && event.pointerId !== r.pointerId) return;
      const which = r.dragging;
      r.dragging = null;
      r.pointerId = null;
      control.poolEl.removeAttribute('data-water-dragging');
      control.rangeState.dragging = false;
      const movedEl = which === 'min' ? a : b;
      r.internal = true;
      try {
        try {
          movedEl.dispatchEvent(new Event('change', { bubbles: true }));
        } catch {
          /* events are best effort */
        }
      } finally {
        r.internal = false;
      }
      this._rangeEmitState(control, which);
    };
    this._on(window, 'pointerup', endDrag, { passive: true });
    this._on(window, 'pointercancel', endDrag, { passive: true });
  }

  _syncRange(control, opts = {}) {
    const r = control.range;
    if (!r) return;
    const a = r.inputs[0].el;
    const b = r.inputs[1].el;
    const decimals = Math.min(6, Math.max(0, (String(r.step).split('.')[1] || '').length));
    const fmt = (n) => (decimals ? wfRound(n, decimals).toFixed(decimals) : String(n));
    const loStr = fmt(r.lo);
    const hiStr = fmt(r.hi);
    if (String(a.value) !== loStr) a.value = loStr;
    if (String(b.value) !== hiStr) b.value = hiStr;
    const fa = this._rangeFraction(r, r.lo);
    const fb = this._rangeFraction(r, r.hi);
    const span = Math.max(0, fb - fa);
    control.poolEl.style.setProperty('--wf-range-a', fa.toFixed(4));
    control.poolEl.style.setProperty('--wf-range-b', fb.toFixed(4));
    control.poolEl.style.setProperty('--wf-fill', span.toFixed(4));
    control.poolEl.setAttribute('data-water-active', r.active);
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.el.setAttribute('data-water-state', 'ready');
    a.setAttribute('data-water-state', 'ready');
    b.setAttribute('data-water-state', 'ready');
    control.rangeState = {
      min: r.min,
      max: r.max,
      gap: r.gap,
      lo: r.lo,
      hi: r.hi,
      active: r.active,
      dragging: !!r.dragging,
      focused: !!r.focused,
      percent: [fa, fb],
      span,
    };
    const pool = control.pool;
    pool.rangeStart = fa;
    pool.rangeEnd = fb;
    pool.focus = r.active === 'min' ? fa : fb;
    pool.focusY = 0.5;
    control.fillTarget = span;
    if (opts.initial || opts.snapFill || this.state.mode !== 'webgl') {
      control.fillDisplay = span;
      pool.fill = span;
    }
  }

  _syncRangeActive(control) {
    const r = control.range;
    if (!r) return;
    const fa = this._rangeFraction(r, r.lo);
    const fb = this._rangeFraction(r, r.hi);
    control.poolEl.setAttribute('data-water-active', r.active);
    control.rangeState.active = r.active;
    control.pool.focus = r.active === 'min' ? fa : fb;
    control.pool.focusY = 0.5;
    control.rangeState.percent = [fa, fb];
    control.rangeState.span = Math.max(0, fb - fa);
  }

  _rangeEmitState(control, which) {
    const r = control.range;
    if (!r) return;
    const rs = control.rangeState;
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'ready',
      values: [r.lo, r.hi],
      min: r.min,
      max: r.max,
      percent: [rs.percent[0], rs.percent[1]],
      span: rs.span,
      which: which || r.active,
    });
  }

  _rangeSet(control, which, raw, opts = {}) {
    const r = control.range;
    if (!r) return;
    let next = this._rangeSnap(r, raw);
    if (which === 'min') {
      const maxLo = r.hi - r.gap;
      next = wfRound(Math.min(next, maxLo), 6);
      if (next < r.min) next = r.min;
      next = Math.max(next, r.min);
    } else {
      const minHi = r.lo + r.gap;
      next = wfRound(Math.max(next, minHi), 6);
      if (next > r.max) next = r.max;
    }
    if (!Number.isFinite(next)) return;
    const prevLo = r.lo;
    const prevHi = r.hi;
    const prevValue = which === 'min' ? prevLo : prevHi;
    const changed = Math.abs(next - prevValue) > 1e-9;
    if (which === 'min') r.lo = next;
    else r.hi = next;
    this._syncRange(control);
    if (changed) {
      const span = control.rangeState.span;
      const frac = this._rangeFraction(r, next);
      control.pool.current = 1;
      control.pool.flowPhase += (which === 'min' ? -1 : 1) * 0.9;
      control.surgeDir = next >= prevValue ? 1 : -1;
      if (this.state.mode === 'webgl') {
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width > 10) {
          control.pool.sim.stamp(frac, 0.5, {
            amp: control.surgeDir > 0 ? -0.5 : 0.42,
            sigmaPx: 9,
            ring: 0.2,
            ringRadiusPx: 15,
            prevFactor: 0.62,
            poolW: rect.width,
            poolH: rect.height,
          });
        }
        this.state.needsRender = true;
        this._ensureLoop();
      } else {
        control.fillDisplay = span;
        control.pool.fill = span;
        control.current = 0;
      }
      if (!opts.fromNative) {
        const movedEl = which === 'min' ? r.inputs[0].el : r.inputs[1].el;
        r.internal = true;
        try {
          try {
            movedEl.dispatchEvent(new Event('input', { bubbles: true }));
            if (opts.source !== 'pointer') movedEl.dispatchEvent(new Event('change', { bubbles: true }));
          } catch {
            /* events are best effort */
          }
        } finally {
          r.internal = false;
        }
      }
      const rs = control.rangeState;
      dispatchWaterEvent(control.el, 'waterflow:input', {
        value: which === 'min' ? r.lo : r.hi,
        values: [r.lo, r.hi],
        min: r.min,
        max: r.max,
        percent: [rs.percent[0], rs.percent[1]],
        span,
        which,
        source: opts.source || (opts.fromNative ? 'native' : 'api'),
      });
    }
    if (opts.commit) this._rangeEmitState(control, which);
  }

  _setRangeValue(control, state) {
    let rawLo;
    let rawHi;
    if (
      Array.isArray(state) &&
      state.length === 2 &&
      Number.isFinite(state[0]) &&
      Number.isFinite(state[1])
    ) {
      rawLo = state[0];
      rawHi = state[1];
    } else if (
      state &&
      typeof state === 'object' &&
      Number.isFinite(state.min) &&
      Number.isFinite(state.max)
    ) {
      rawLo = state.min;
      rawHi = state.max;
    } else {
      throw new Error('Waterflow.setState: range state must be [min, max] or { min, max } with finite numbers');
    }
    const r = control.range;
    if (!r) return;
    let lo = this._rangeSnap(r, rawLo);
    let hi = this._rangeSnap(r, rawHi);
    if (lo > hi) {
      const t = lo;
      lo = hi;
      hi = t;
    }
    if (hi - lo < r.gap) {
      hi = Math.min(r.max, wfRound(lo + r.gap, 6));
      if (hi - lo < r.gap) lo = Math.max(r.min, wfRound(hi - r.gap, 6));
    }
    lo = wfClamp(lo, r.min, r.max);
    hi = wfClamp(hi, r.min, r.max);
    if (hi - lo < r.gap) hi = Math.min(r.max, lo + r.gap);
    if (hi - lo < r.gap) lo = Math.max(r.min, hi - r.gap);
    const prevLo = r.lo;
    const prevHi = r.hi;
    r.lo = wfRound(lo, 6);
    r.hi = wfRound(hi, 6);
    this._syncRange(control);
    if (r.lo === prevLo && r.hi === prevHi) return;
    this._syncRangeActive(control);
    const span = control.rangeState.span;
    control.surgeDir = r.hi - r.lo >= prevHi - prevLo ? 1 : -1;
    control.current = 1;
    control.pool.flowPhase += control.surgeDir * 1.0;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        const frac = this._rangeFraction(r, r.active === 'min' ? r.lo : r.hi);
        control.pool.sim.stamp(frac, 0.5, {
          amp: control.surgeDir > 0 ? -0.5 : 0.42,
          sigmaPx: 10,
          ring: 0.22,
          ringRadiusPx: 16,
          prevFactor: 0.62,
          poolW: rect.width,
          poolH: rect.height,
        });
      }
      this.state.needsRender = true;
      this._ensureLoop();
    } else {
      control.fillDisplay = span;
      control.pool.fill = span;
      control.current = 0;
    }
    const rs = control.rangeState;
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: r.active === 'min' ? r.lo : r.hi,
      values: [r.lo, r.hi],
      min: r.min,
      max: r.max,
      percent: [rs.percent[0], rs.percent[1]],
      span,
      which: r.active,
      source: 'api',
    });
    this._rangeEmitState(control, r.active);
  }

  /* ------------------------------------------------------------------------
     Batch 3 shared helpers, Rating, Tag input and Password field
     ------------------------------------------------------------------------ */

  _applyFillTarget(control, percent, opts = {}) {
    const value = wfClamp(Number(percent) || 0, 0, 1);
    control.fillTarget = value;
    control.poolEl.style.setProperty('--wf-fill', value.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = value;
      control.pool.fill = value;
    }
    return value;
  }

  _lensPulse(control, x, y, opts = {}) {
    const dir = opts.dir === undefined ? 1 : opts.dir;
    control.surgeDir = dir >= 0 ? 1 : -1;
    control.current = 1;
    const pool = control.pool;
    pool.flowPhase += control.surgeDir * 1.1;
    const fx = wfClamp(Number.isFinite(x) ? x : 0.5, 0.04, 0.96);
    const fy = wfClamp(Number.isFinite(y) ? y : 0.5, 0.06, 0.94);
    pool.focus = fx;
    pool.focusY = fy;
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        pool.sim.stamp(fx, fy, {
          amp: opts.amp !== undefined ? opts.amp : -0.55,
          sigmaPx: 9.5,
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
    }
  }

  /* ---- Rating ---- */

  _setupRating(control) {
    const group = control.el;
    const radios = Array.from(group.querySelectorAll('input[type="radio"]')).filter(
      (radio) => radio.closest('[role="radiogroup"]') === group
    );
    const items = radios.map((radio) => {
      const itemEl = radio.closest('label') || radio.parentElement || radio;
      let dropEl = itemEl.querySelector('.wf-rating__drop');
      let generatedDrop = false;
      if (!dropEl) {
        dropEl = document.createElement('span');
        dropEl.className = 'wf-rating__drop';
        dropEl.setAttribute('aria-hidden', 'true');
        dropEl.setAttribute('data-water-ui', '');
        itemEl.appendChild(dropEl);
        generatedDrop = true;
      }
      const numeric = parseFloat(radio.value);
      return {
        el: radio,
        itemEl,
        dropEl,
        generatedDrop,
        value: Number.isFinite(numeric) && numeric > 0 ? numeric : 0,
        originalChecked: !!radio.checked,
        originalAttrs: captureAttrs(radio, ['tabindex']),
        originalItemAttrs: captureAttrs(itemEl, ['data-water-on']),
      };
    });
    // value fallback for radios without a numeric value attribute
    for (let i = 0; i < items.length; i += 1) {
      if (!items[i].value) items[i].value = i + 1;
    }
    const max = items.length;
    const r = {
      items,
      max,
      index: -1,
      value: null,
      hover: 0,
      hoverIndex: -1,
      percent: WF_RATING_FILL.empty,
      state: 'empty',
      focused: false,
      focusedItem: -1,
    };
    control.rating = r;
    control.poolEl.setAttribute('data-water-rating', String(max));
    this._paintRating(control, -1, false);
    let initial = -1;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].originalChecked || items[i].el.checked) {
        initial = i;
        break;
      }
    }
    this._selectRating(control, initial, { initial: true, silent: true });
    if (items.length === 0) return;
    this._on(group, 'change', (event) => {
      const radio = event.target && event.target.closest ? event.target.closest('input[type="radio"]') : null;
      const idx = items.findIndex((it) => it.el === radio);
      if (idx < 0) return;
      this._selectRating(control, idx, { source: 'user' });
    });
    this._on(group, 'pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const target = event.target && event.target.closest ? event.target.closest('label, input[type="radio"]') : null;
      if (!target) return;
      const idx = items.findIndex((it) => it.itemEl === target || it.el === target);
      if (idx < 0) return;
      const val = items[idx].value || idx + 1;
      if (r.hover === val && r.hoverIndex === idx) return;
      r.hover = val;
      r.hoverIndex = idx;
      this._paintRating(control, idx, true);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(group, 'pointerleave', () => {
      if (r.hover === 0 && r.hoverIndex < 0) return;
      r.hover = 0;
      r.hoverIndex = -1;
      this._paintRating(control, r.index, false);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(group, 'focusin', (event) => {
      r.focused = true;
      const idx = items.findIndex((it) => it.el === event.target);
      if (idx >= 0) r.focusedItem = idx;
      control.current = Math.max(control.current, 0.6);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(group, 'focusout', (event) => {
      const next = event.relatedTarget;
      if (next && group.contains(next)) return;
      r.focused = false;
      r.focusedItem = -1;
    });
    this._on(group, 'keydown', (event) => {
      if (event.key !== 'Home' && event.key !== 'End') return;
      if (!items.length) return;
      event.preventDefault();
      const idx = event.key === 'Home' ? 0 : items.length - 1;
      this._selectRating(control, idx, { source: 'keyboard' });
      for (let i = 0; i < items.length; i += 1) items[i].el.checked = i === idx;
      try {
        items[idx].el.focus();
      } catch {
        /* focus is best effort */
      }
    });
    this._on(group, 'click', (event) => {
      if (event.detail <= 0) return;
      const target = event.target && event.target.closest ? event.target.closest('label') : null;
      if (!target) return;
      const idx = items.findIndex((it) => it.itemEl === target);
      if (idx < 0 || r.index !== idx) return;
      event.preventDefault();
      this._selectRating(control, -1, { source: 'user' });
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (this.state.destroyed) return;
        const invalid = this._fieldInvalid(group);
        const state = invalid ? 'invalid' : r.index >= 0 ? 'selected' : 'empty';
        if (state !== r.state) {
          r.state = state;
          group.setAttribute('data-water-state', state);
          control.poolEl.setAttribute('data-water-state', state);
        }
      });
      observer.observe(group, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _paintRating(control, activeIndex, preview) {
    const r = control.rating;
    if (!r) return;
    for (let i = 0; i < r.items.length; i += 1) {
      if (i <= activeIndex) r.items[i].itemEl.setAttribute('data-water-on', '');
      else r.items[i].itemEl.removeAttribute('data-water-on');
    }
    void preview;
  }

  _selectRating(control, index, opts = {}) {
    const r = control.rating;
    if (!r) return;
    if (index < -1 || index >= r.items.length) return;
    const prevIndex = r.index;
    const prevValue = r.value;
    if (index < 0) {
      r.index = -1;
      r.value = null;
      for (const item of r.items) item.el.checked = false;
    } else {
      r.index = index;
      for (let i = 0; i < r.items.length; i += 1) r.items[i].el.checked = i === index;
      r.value = r.items[index].value || index + 1;
    }
    const invalid = this._fieldInvalid(control.el);
    r.state = invalid ? 'invalid' : r.index >= 0 ? 'selected' : 'empty';
    control.el.setAttribute('data-water-state', r.state);
    control.poolEl.setAttribute('data-water-state', r.state);
    this._paintRating(control, r.index, false);
    const percent =
      r.value != null
        ? WF_RATING_FILL.empty + WF_RATING_FILL.span * wfClamp(r.value / Math.max(1, r.max), 0, 1)
        : WF_RATING_FILL.empty;
    r.percent = percent;
    this._applyFillTarget(control, percent, { initial: !!opts.initial });
    const focusX =
      r.max > 0
        ? wfClamp(((r.index >= 0 ? r.value : r.max / 2) - 0.5) / r.max, 0.05, 0.95)
        : 0.5;
    if (opts.initial) {
      control.pool.focus = focusX;
      control.pool.focusY = 0.5;
    } else if (!opts.silent) {
      this._lensPulse(control, focusX, 0.5, { dir: r.index >= prevIndex ? 1 : -1 });
    }
    if (opts.initial) return;
    if (opts.silent) return;
    if (prevIndex === r.index && prevValue === r.value && !opts.force) return;
    const detail = { value: r.value, index: r.index, max: r.max, percent };
    dispatchWaterEvent(control.el, 'waterflow:input', detail);
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: r.index >= 0 ? 'selected' : 'cleared',
      value: r.value,
      index: r.index,
      max: r.max,
      percent,
    });
  }

  _setRatingByApi(control, state) {
    const r = control.rating;
    if (!r) return;
    let index = -2;
    if (state === null) {
      index = -1;
    } else if (state && typeof state === 'object' && state.nodeType === 1) {
      const found = r.items.findIndex((it) => it.el === state);
      if (found >= 0) index = found;
    } else if (typeof state === 'number') {
      if (!Number.isFinite(state)) index = -2;
      else if (state === 0) index = -1;
      else {
        const found = r.items.findIndex((it) => it.value === state);
        if (found >= 0) index = found;
        else if (Number.isInteger(state) && state >= 1 && state <= r.max) index = state - 1;
      }
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (!s) index = -1;
      else {
        const found = r.items.findIndex((it) => String(it.value) === s || (it.el.id && it.el.id === s));
        if (found >= 0) index = found;
      }
    }
    if (index < -1) {
      throw new Error('Waterflow.setState: rating state must be null, 0, "", or a rating value/id/element');
    }
    this._selectRating(control, index, { source: 'api', force: true });
  }

  /* ---- Tag input ---- */

  _setupTag(control) {
    const host = control.el;
    const entry = host.querySelector('.wf-tags__entry') || host.querySelector('input[type="text"]');
    if (!entry) return;
    let listEl = host.querySelector('.wf-tags__list') || host.querySelector('ul');
    const originalListChildren = listEl ? Array.from(listEl.childNodes) : [];
    const entryOriginalAttrs = captureAttrs(entry, ['aria-invalid', 'data-water-state']);
    const maxRaw = parseInt(host.getAttribute('data-water-max-tags') || '6', 10);
    const max = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 6;
    const name = host.getAttribute('data-water-name') || 'tags';
    const tg = {
      listEl,
      entry,
      name,
      max,
      tags: [],
      chips: [],
      hiddenInputs: [],
      generatedNodes: [],
      originalListChildren,
      originalEntryValue: entry.value,
      originalEntryAttrs: entryOriginalAttrs,
      statusEl: null,
      focused: false,
      caret: 0.5,
      invalid: false,
      state: 'empty',
      percent: WF_TAG_FILL.base,
      generatedList: false,
    };
    control.tag = tg;
    if (!listEl) {
      listEl = document.createElement('ul');
      listEl.className = 'wf-tags__list';
      listEl.setAttribute('aria-label', 'Selected tags');
      listEl.setAttribute('data-water-ui', '');
      host.insertBefore(listEl, entry);
      tg.listEl = listEl;
      tg.generatedList = true;
      tg.generatedNodes.push(listEl);
    }
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    const statusEl = document.createElement('span');
    statusEl.className = 'wf-tags__status wf-sr-only';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    statusEl.setAttribute('aria-atomic', 'true');
    statusEl.setAttribute('data-water-ui', '');
    host.appendChild(statusEl);
    tg.statusEl = statusEl;
    tg.generatedNodes.push(statusEl);

    const initialRaw = host.getAttribute('data-water-initial') || '';
    const initialTags = this._tagCleanList(control, wfTagParse(initialRaw));
    this._tagCommit(control, initialTags, { initial: true });

    this._on(entry, 'input', () => this._onTagEntryInput(control));
    this._on(entry, 'keydown', (event) => this._onTagEntryKeyDown(control, event));
    this._on(entry, 'focus', () => {
      tg.focused = true;
      tg.caret = this._tagCaretFraction(control);
      control.pool.focus = tg.caret;
      control.current = Math.max(control.current, 0.6);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(entry, 'blur', () => {
      tg.focused = false;
    });
    this._on(entry, 'keyup', () => {
      tg.caret = this._tagCaretFraction(control);
      control.pool.focus = tg.caret;
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(entry, 'click', () => {
      tg.caret = this._tagCaretFraction(control);
      control.pool.focus = tg.caret;
    });
    this._on(host, 'click', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('.wf-tags__remove') : null;
      if (!btn || !listEl.contains(btn)) return;
      event.preventDefault();
      const chip = btn.closest('[data-water-tag]');
      const tag = chip ? chip.getAttribute('data-water-tag') : '';
      const next = tg.tags.filter((t) => t !== tag);
      if (next.length === tg.tags.length) return;
      this._tagCommit(control, next, {
        source: 'pointer',
        forceState: next.length === 0 ? 'cleared' : 'removed',
        removedTag: tag,
      });
      try {
        entry.focus();
      } catch {
        /* focus is best effort */
      }
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._tagSync(control);
      });
      observer.observe(entry, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _tagCleanList(control, list) {
    const tg = control.tag;
    if (!tg) return [];
    const out = [];
    const seen = new Set();
    for (const raw of list) {
      if (out.length >= tg.max) break;
      const t = wfTagNormalize(raw);
      if (!t) continue;
      const key = t.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(t);
    }
    return out;
  }

  _tagRender(control) {
    const tg = control.tag;
    if (!tg) return;
    for (const chip of tg.chips) {
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    }
    for (const input of tg.hiddenInputs) {
      if (input.parentNode) input.parentNode.removeChild(input);
    }
    tg.chips = [];
    tg.hiddenInputs = [];
    for (const tag of tg.tags) {
      const chip = document.createElement('li');
      chip.className = 'wf-tags__chip';
      chip.setAttribute('data-water-ui', '');
      chip.setAttribute('data-water-tag', tag);
      const text = document.createElement('span');
      text.className = 'wf-tags__text';
      text.textContent = tag;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wf-tags__remove';
      remove.setAttribute('aria-label', `Remove ${tag}`);
      const glyph = document.createElement('span');
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = '\u00d7';
      remove.appendChild(glyph);
      chip.appendChild(text);
      chip.appendChild(remove);
      tg.listEl.appendChild(chip);
      tg.chips.push(chip);
      tg.generatedNodes.push(chip);
      const hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.className = 'wf-tags__value';
      hidden.setAttribute('data-water-ui', '');
      hidden.name = tg.name;
      hidden.value = tag;
      control.el.appendChild(hidden);
      tg.hiddenInputs.push(hidden);
      tg.generatedNodes.push(hidden);
    }
    if (tg.statusEl) {
      const n = tg.tags.length;
      tg.statusEl.textContent = n === 0 ? 'No tags selected' : n >= tg.max ? `${n} tags, maximum reached` : `${n} tag${n === 1 ? '' : 's'}`;
    }
  }

  _tagSync(control, opts = {}) {
    const tg = control.tag;
    if (!tg) return;
    tg.invalid = this._fieldInvalid(tg.entry) || this._fieldInvalid(control.el);
    const count = tg.tags.length;
    tg.percent = WF_TAG_FILL.base + WF_TAG_FILL.span * Math.min(count / WF_TAG_FILL.fullCount, 1);
    tg.state = tg.invalid ? 'invalid' : count > 0 ? 'filled' : 'empty';
    control.el.setAttribute('data-water-state', tg.state);
    control.poolEl.setAttribute('data-water-state', tg.state);
    this._applyFillTarget(control, tg.percent, { initial: !!opts.initial });
    tg.caret = this._tagCaretFraction(control);
    control.pool.focus = tg.caret;
  }

  _tagCommit(control, nextTags, opts = {}) {
    const tg = control.tag;
    if (!tg) return;
    const prev = tg.tags.slice();
    tg.tags = nextTags.slice();
    this._tagRender(control);
    this._tagSync(control, { initial: !!opts.initial });
    if (opts.initial) {
      control.pool.focus = tg.caret;
      control.pool.focusY = 0.5;
      return;
    }
    const lowerPrev = prev.map((t) => t.toLowerCase());
    const lowerNext = tg.tags.map((t) => t.toLowerCase());
    const added = tg.tags.find((t) => !lowerPrev.includes(t.toLowerCase())) || opts.addedTag || null;
    const removed = prev.find((t) => !lowerNext.includes(t.toLowerCase())) || opts.removedTag || null;
    let state = 'updated';
    if (opts.forceState) state = opts.forceState;
    else if (tg.tags.length === 0) state = 'cleared';
    else if (added) state = 'added';
    else if (removed) state = 'removed';
    this._lensPulse(control, tg.caret, 0.5, { dir: added ? 1 : -1, amp: added ? -0.5 : 0.42 });
    const detail = { tags: tg.tags.slice(), count: tg.tags.length, percent: tg.percent };
    dispatchWaterEvent(control.el, 'waterflow:input', detail);
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state,
      tags: tg.tags.slice(),
      count: tg.tags.length,
      percent: tg.percent,
      tag: added || removed || null,
      source: opts.source || 'user',
    });
  }

  _tagAddTokens(control, tokens, opts = {}) {
    const tg = control.tag;
    if (!tg) return false;
    const next = tg.tags.slice();
    const seen = new Set(next.map((t) => t.toLowerCase()));
    let addedAny = false;
    for (const raw of tokens) {
      if (next.length >= tg.max) break;
      const t = wfTagNormalize(raw);
      if (!t) continue;
      const key = t.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(t);
      addedAny = true;
    }
    if (!addedAny) return false;
    this._tagCommit(control, next, opts);
    return true;
  }

  _tagCaretFraction(control) {
    const tg = control.tag;
    if (!tg) return 0.5;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width < 2) return 0.5;
    const entry = tg.entry;
    const elRect = entry.getBoundingClientRect();
    const offsetLeft = elRect.width >= 2 ? elRect.left - poolRect.left : 0;
    const ctxInfo = this._fieldMeasureContext(entry);
    const cs = ctxInfo ? ctxInfo.cs : null;
    const padL = cs ? parseFloat(cs.paddingLeft) || 0 : 0;
    const value = String(entry.value == null ? '' : entry.value);
    let pos = value.length;
    try {
      if (typeof entry.selectionStart === 'number') pos = entry.selectionStart;
    } catch {
      /* ignore */
    }
    if (!value.length || !ctxInfo) {
      if (!value.length) return wfClamp((offsetLeft + padL) / poolRect.width, 0.04, 0.2);
      return 0.5;
    }
    let width = 0;
    try {
      width = ctxInfo.ctx.measureText(value.slice(0, wfClamp(pos, 0, value.length))).width;
    } catch {
      width = 0;
    }
    return wfClamp((offsetLeft + padL + width) / poolRect.width, 0.04, 0.96);
  }

  _onTagEntryInput(control) {
    const tg = control.tag;
    if (!tg) return;
    const raw = String(tg.entry.value == null ? '' : tg.entry.value);
    if (/[,;\n]/.test(raw)) {
      const tokens = wfTagParse(raw);
      tg.entry.value = '';
      if (tokens.length) {
        this._tagAddTokens(control, tokens, { source: 'user' });
      } else {
        tg.caret = this._tagCaretFraction(control);
        control.pool.focus = tg.caret;
      }
      return;
    }
    tg.caret = this._tagCaretFraction(control);
    control.pool.focus = tg.caret;
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _onTagEntryKeyDown(control, event) {
    const tg = control.tag;
    if (!tg) return;
    if (event.key === 'Enter' || event.key === ',' || event.key === ';') {
      const tokens = wfTagParse(tg.entry.value);
      if (tokens.length || event.key !== 'Enter') event.preventDefault();
      if (tokens.length) {
        tg.entry.value = '';
        this._tagAddTokens(control, tokens, { source: 'keyboard' });
      } else if (event.key !== 'Enter') {
        tg.entry.value = '';
      }
      return;
    }
    if (event.key === 'Backspace' && String(tg.entry.value || '') === '' && tg.tags.length > 0) {
      event.preventDefault();
      const last = tg.tags[tg.tags.length - 1];
      this._tagCommit(control, tg.tags.slice(0, -1), {
        source: 'keyboard',
        forceState: tg.tags.length - 1 === 0 ? 'cleared' : 'removed',
        removedTag: last,
      });
    }
  }

  _tagSetByApi(control, nextTags) {
    const tg = control.tag;
    if (!tg) return;
    const cleaned = this._tagCleanList(control, nextTags);
    this._tagCommit(control, cleaned, {
      source: 'api',
      forceState: cleaned.length === 0 ? 'cleared' : 'updated',
    });
  }

  _setTagByApi(control, state) {
    const tg = control.tag;
    if (!tg) return;
    if (state === null) {
      this._tagSetByApi(control, []);
      return;
    }
    if (typeof state === 'string') {
      this._tagSetByApi(control, wfTagParse(state));
      return;
    }
    if (Array.isArray(state)) {
      if (!state.every((item) => typeof item === 'string')) {
        throw new Error('Waterflow.setState: tag state array must contain strings');
      }
      this._tagSetByApi(control, state.map(wfTagNormalize));
      return;
    }
    throw new Error('Waterflow.setState: tag state must be a string, an array of strings, or null');
  }

  /* ---- Password field with strength ---- */

  _setupPassword(control) {
    const el = control.el;
    const poolEl = control.poolEl;
    const baseDescribedBy = el.getAttribute('aria-describedby') || '';
    const statusId = `wf-password-status-${String(this.id).replace(/[^A-Za-z0-9_-]/g, '-')}-${control.id}`;
    const dropsEl = document.createElement('div');
    dropsEl.className = 'wf-password__drops';
    dropsEl.setAttribute('aria-hidden', 'true');
    dropsEl.setAttribute('data-water-ui', '');
    const caretEl = document.createElement('span');
    caretEl.className = 'wf-password__caret';
    caretEl.setAttribute('aria-hidden', 'true');
    dropsEl.appendChild(caretEl);
    const meterEl = document.createElement('div');
    meterEl.className = 'wf-password__meter';
    meterEl.setAttribute('aria-hidden', 'true');
    meterEl.setAttribute('data-water-ui', '');
    const segments = [];
    for (let i = 0; i < 3; i += 1) {
      const seg = document.createElement('span');
      seg.className = 'wf-password__segment';
      seg.setAttribute('aria-hidden', 'true');
      meterEl.appendChild(seg);
      segments.push(seg);
    }
    const statusEl = document.createElement('span');
    statusEl.id = statusId;
    statusEl.className = 'wf-password__status wf-sr-only';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    statusEl.setAttribute('aria-atomic', 'true');
    statusEl.setAttribute('data-water-ui', '');
    statusEl.textContent = 'Password strength: empty.';
    poolEl.appendChild(dropsEl);
    poolEl.appendChild(meterEl);
    poolEl.appendChild(statusEl);
    const ids = baseDescribedBy.split(/\s+/).filter(Boolean);
    if (!ids.includes(statusId)) ids.push(statusId);
    el.setAttribute('aria-describedby', ids.join(' '));
    const pw = {
      dropsEl,
      caretEl,
      dropEls: [],
      meterEl,
      segments,
      statusEl,
      statusId,
      baseDescribedBy,
      focused: false,
      caret: 0.5,
      invalid: false,
      strength: 'empty',
      score: 0,
      percent: WF_PASSWORD_FILL.empty,
      state: 'empty',
    };
    control.password = pw;
    this._syncPassword(control, { initial: true });
    this._on(el, 'input', () => this._onPasswordInput(control));
    this._on(el, 'focus', () => this._onPasswordFocus(control));
    this._on(el, 'blur', () => {
      pw.focused = false;
    });
    this._on(el, 'keyup', () => {
      this._syncPasswordCaret(control);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncPassword(control);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['aria-invalid', 'data-water-invalid'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncPassword(control, opts = {}) {
    const el = control.el;
    const pw = control.password;
    if (!pw) return;
    const value = opts.value !== undefined ? String(opts.value) : String(el.value == null ? '' : el.value);
    const chars = Array.from(value);
    const length = chars.length;
    let lower = false;
    let upper = false;
    let digit = false;
    let symbol = false;
    for (const ch of chars) {
      if (/[a-z]/.test(ch)) lower = true;
      else if (/[A-Z]/.test(ch)) upper = true;
      else if (/[0-9]/.test(ch)) digit = true;
      else if (!/\s/.test(ch)) symbol = true;
    }
    let score = 0;
    if (length > 0) {
      score = (length >= 8 ? 1 : 0) + (length >= 12 ? 1 : 0) + (lower && upper ? 1 : 0) + (digit ? 1 : 0) + (symbol ? 1 : 0);
    }
    let strength = 'empty';
    if (length > 0) strength = score <= 1 ? 'weak' : score === 2 ? 'fair' : 'strong';
    const percent = WF_PASSWORD_FILL[strength];
    const invalid = this._fieldInvalid(el);
    pw.strength = strength;
    pw.score = score;
    pw.percent = percent;
    pw.invalid = invalid;
    pw.state = invalid ? 'invalid' : strength;
    el.setAttribute('data-water-state', pw.state);
    control.poolEl.setAttribute('data-water-state', pw.state);
    control.poolEl.setAttribute('data-water-strength', strength);
    while (pw.dropEls.length < length) {
      const drop = document.createElement('span');
      drop.className = 'wf-password__drop';
      drop.setAttribute('aria-hidden', 'true');
      drop.setAttribute('data-water-ui', '');
      pw.dropsEl.insertBefore(drop, pw.caretEl);
      pw.dropEls.push(drop);
    }
    while (pw.dropEls.length > length) {
      const drop = pw.dropEls.pop();
      if (drop && drop.parentNode) drop.parentNode.removeChild(drop);
    }
    const activeSegments = strength === 'weak' ? 1 : strength === 'fair' ? 2 : strength === 'strong' ? 3 : 0;
    for (let i = 0; i < pw.segments.length; i += 1) {
      if (i < activeSegments) pw.segments[i].setAttribute('data-water-on', '');
      else pw.segments[i].removeAttribute('data-water-on');
    }
    const text = `Password strength: ${strength}.`;
    if (pw.statusEl.textContent !== text) pw.statusEl.textContent = text;
    this._applyFillTarget(control, percent, { initial: !!opts.initial });
    this._syncPasswordCaret(control);
  }

  _syncPasswordCaret(control) {
    const pw = control.password;
    if (!pw) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width < 2) {
      pw.caret = 0.5;
      return;
    }
    const last = pw.dropEls.length ? pw.dropEls[pw.dropEls.length - 1] : null;
    let x = 0;
    if (last) {
      const r = last.getBoundingClientRect();
      if (r.width >= 1) x = r.right - poolRect.left + 3;
      else x = (parseFloat(window.getComputedStyle(pw.dropsEl).paddingLeft) || 0) + pw.dropEls.length * 12;
    } else {
      const inRect = control.el.getBoundingClientRect();
      const cs = window.getComputedStyle(control.el);
      const padL = parseFloat(cs.paddingLeft) || 0;
      x = (inRect.width >= 2 ? inRect.left - poolRect.left : 0) + padL;
    }
    pw.caret = wfClamp(x / poolRect.width, 0.04, 0.96);
    control.pool.focus = pw.caret;
    control.pool.focusY = 0.5;
  }

  _onPasswordInput(control, opts = {}) {
    const pw = control.password;
    if (!pw) return;
    const prevStrength = pw.strength;
    const prevScore = pw.score;
    const prevInvalid = pw.invalid;
    const prevDrops = pw.dropEls.length;
    this._syncPassword(control);
    const length = pw.dropEls.length;
    const changed =
      length !== prevDrops ||
      pw.strength !== prevStrength ||
      pw.score !== prevScore ||
      pw.invalid !== prevInvalid ||
      !!opts.force;
    if (!changed && !opts.force) return;
    if (!opts.initial) {
      const growing = length >= prevDrops;
      control.surgeDir = growing ? 1 : -1;
      control.current = 1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        const rect = control.poolEl.getBoundingClientRect();
        if (rect.width > 10) {
          control.pool.sim.stamp(pw.caret, 0.52, {
            amp: growing ? -0.55 : 0.44,
            sigmaPx: 9.5,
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
    }
    dispatchWaterEvent(control.el, 'waterflow:input', {
      length,
      strength: pw.strength,
      score: pw.score,
      percent: pw.percent,
    });
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: pw.state,
      strength: pw.strength,
      score: pw.score,
      percent: pw.percent,
      source: opts.source || 'user',
    });
  }

  _onPasswordFocus(control) {
    const pw = control.password;
    if (!pw) return;
    pw.focused = true;
    this._syncPasswordCaret(control);
    control.current = Math.max(control.current, 0.72);
    if (this.state.mode === 'webgl') {
      const rect = control.poolEl.getBoundingClientRect();
      if (rect.width > 10) {
        control.pool.sim.splash(pw.caret, 0.5, {
          amp: -0.5,
          sigmaPx: 9.5,
          ring: 0.2,
          ringRadiusPx: 15,
          poolW: rect.width,
          poolH: rect.height,
        });
        this.state.needsRender = true;
      }
      this._ensureLoop();
    }
  }

  _setPasswordValue(control, value) {
    control.el.value = value;
    this._onPasswordInput(control, { force: true, source: 'api' });
  }

  /* ---- Calendar ---- */

  _setupCalendar(control) {
    const host = control.el;
    const originalChildren = Array.from(host.childNodes);
    while (host.firstChild) host.removeChild(host.firstChild);
    const panelEl = document.createElement('div');
    panelEl.className = 'wf-calendar__panel';
    panelEl.setAttribute('data-water-ui', '');
    const head = document.createElement('div');
    head.className = 'wf-calendar__head';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'wf-calendar__nav wf-calendar__prev';
    prevBtn.setAttribute('aria-label', 'Previous month');
    prevBtn.textContent = '\u2039';
    const titleId = `wf-calendar-title-${String(this.id).replace(/[^A-Za-z0-9_-]/g, '-')}-${control.id}`;
    const titleEl = document.createElement('div');
    titleEl.className = 'wf-calendar__title';
    titleEl.id = titleId;
    titleEl.setAttribute('aria-live', 'polite');
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'wf-calendar__nav wf-calendar__next';
    nextBtn.setAttribute('aria-label', 'Next month');
    nextBtn.textContent = '\u203a';
    head.appendChild(prevBtn);
    head.appendChild(titleEl);
    head.appendChild(nextBtn);
    const weekdays = document.createElement('div');
    weekdays.className = 'wf-calendar__weekdays';
    weekdays.setAttribute('aria-hidden', 'true');
    for (const wd of ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']) {
      const cell = document.createElement('span');
      cell.textContent = wd;
      weekdays.appendChild(cell);
    }
    const grid = document.createElement('div');
    grid.className = 'wf-calendar__grid';
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-labelledby', titleId);
    const dayEls = [];
    for (let row = 0; row < 6; row += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wf-calendar__row';
      rowEl.setAttribute('role', 'row');
      for (let col = 0; col < 7; col += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wf-calendar__day';
        btn.setAttribute('role', 'gridcell');
        btn.setAttribute('tabindex', '-1');
        rowEl.appendChild(btn);
        dayEls.push(btn);
      }
      grid.appendChild(rowEl);
    }
    panelEl.appendChild(head);
    panelEl.appendChild(weekdays);
    panelEl.appendChild(grid);
    host.appendChild(panelEl);
    const parseAttr = (name) => wfParseIsoDate(host.getAttribute(name) || '');
    const todayP = parseAttr('data-water-today');
    const today = todayP ? wfIsoFromUtcMs(todayP.ms) : wfTodayIso();
    const minP = parseAttr('data-water-min');
    const maxP = parseAttr('data-water-max');
    const min = minP ? { iso: wfIsoFromUtcMs(minP.ms), ms: minP.ms, y: minP.y, m: minP.m } : null;
    const max = maxP ? { iso: wfIsoFromUtcMs(maxP.ms), ms: maxP.ms, y: maxP.y, m: maxP.m } : null;
    let selectedIso = '';
    const selP = parseAttr('data-water-selected');
    if (selP) {
      const iso = wfIsoFromUtcMs(selP.ms);
      if (!((min && iso < min.iso) || (max && iso > max.iso))) selectedIso = iso;
    }
    const baseP = wfParseIsoDate(selectedIso) || wfParseIsoDate(today) || (min ? { y: min.y, m: min.m, d: 1 } : { y: 2026, m: 0, d: 1 });
    const cal = {
      panelEl,
      titleEl,
      prevBtn,
      nextBtn,
      grid,
      dayEls,
      titleId,
      today,
      min,
      max,
      selected: selectedIso,
      viewY: baseP.y,
      viewM: baseP.m,
      active: selectedIso || today,
      focusX: 0.5,
      focusY: 0.5,
      focused: false,
      percent: selectedIso ? WF_CALENDAR_FILL.selected : WF_CALENDAR_FILL.empty,
      originalChildren,
    };
    control.calendar = cal;
    host.setAttribute('data-water-state', selectedIso ? 'selected' : 'empty');
    control.poolEl.setAttribute('data-water-state', selectedIso ? 'selected' : 'empty');
    this._applyFillTarget(control, cal.percent, { initial: true });
    this._renderCalendar(control, { initial: true });
    this._on(prevBtn, 'click', (event) => {
      event.preventDefault();
      if (prevBtn.disabled) return;
      this._calendarShiftView(control, -1);
    });
    this._on(nextBtn, 'click', (event) => {
      event.preventDefault();
      if (nextBtn.disabled) return;
      this._calendarShiftView(control, 1);
    });
    this._on(grid, 'click', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('.wf-calendar__day') : null;
      if (!btn || !grid.contains(btn)) return;
      event.preventDefault();
      if (btn.disabled) return;
      const iso = btn.getAttribute('data-iso');
      if (iso) this._calendarCommit(control, iso, { source: 'pointer' });
    });
    this._on(grid, 'keydown', (event) => this._onCalendarKeyDown(control, event));
    this._on(grid, 'focusin', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('.wf-calendar__day') : null;
      if (!btn || !grid.contains(btn)) return;
      cal.focused = true;
      const iso = btn.getAttribute('data-iso');
      if (iso && iso !== cal.active) {
        cal.active = iso;
        this._renderCalendar(control, { keepFocus: true });
      }
    });
    this._on(grid, 'focusout', (event) => {
      const next = event.relatedTarget;
      if (next && host.contains(next)) return;
      cal.focused = false;
    });
  }

  _calendarDaysInMonth(y, m) {
    return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  }

  _calendarBounds(control) {
    const cal = control.calendar;
    return cal ? cal : null;
  }

  _renderCalendar(control, opts = {}) {
    const cal = control.calendar;
    if (!cal) return;
    const y = cal.viewY;
    const m = cal.viewM;
    cal.titleEl.textContent = `${WF_MONTHS[m]} ${y}`;
    const viewIdx = y * 12 + m;
    cal.prevBtn.disabled = cal.min ? viewIdx <= cal.min.y * 12 + cal.min.m : false;
    cal.nextBtn.disabled = cal.max ? viewIdx >= cal.max.y * 12 + cal.max.m : false;
    const firstMs = Date.UTC(y, m, 1);
    const dow = new Date(firstMs).getUTCDay();
    const offset = (dow + 6) % 7;
    const startMs = firstMs - offset * 86400000;
    for (let i = 0; i < 42; i += 1) {
      const ms = startMs + i * 86400000;
      const iso = wfIsoFromUtcMs(ms);
      const dt = new Date(ms);
      const cy = dt.getUTCFullYear();
      const cm = dt.getUTCMonth();
      const cd = dt.getUTCDate();
      const btn = cal.dayEls[i];
      btn.textContent = String(cd);
      btn.setAttribute('data-iso', iso);
      if (cm !== m || cy !== y) btn.setAttribute('data-outside', '');
      else btn.removeAttribute('data-outside');
      const disabled = !!((cal.min && iso < cal.min.iso) || (cal.max && iso > cal.max.iso));
      if (disabled) {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
      } else {
        btn.disabled = false;
        btn.removeAttribute('aria-disabled');
      }
      btn.setAttribute('aria-selected', iso === cal.selected ? 'true' : 'false');
      if (iso === cal.today) btn.setAttribute('aria-current', 'date');
      else btn.removeAttribute('aria-current');
      btn.setAttribute('aria-label', `${WF_MONTHS[cm]} ${cd}, ${cy}`);
      btn.removeAttribute('data-active');
      btn.setAttribute('tabindex', '-1');
    }
    let activeIdx = -1;
    const findIndexByIso = (iso) => {
      if (!iso) return -1;
      for (let i = 0; i < 42; i += 1) {
        if (cal.dayEls[i].getAttribute('data-iso') === iso && !cal.dayEls[i].disabled) return i;
      }
      return -1;
    };
    activeIdx = findIndexByIso(cal.active);
    const inView = (i) => {
      if (i < 0) return false;
      const iso = cal.dayEls[i].getAttribute('data-iso');
      const p = wfParseIsoDate(iso);
      return !!p && p.y === y && p.m === m;
    };
    if (activeIdx < 0 || !inView(activeIdx)) {
      let pick = findIndexByIso(cal.selected);
      if (pick < 0) pick = findIndexByIso(cal.today);
      if (pick < 0 || !inView(pick)) {
        pick = -1;
        for (let i = 0; i < 42; i += 1) {
          if (!cal.dayEls[i].disabled && inView(i)) {
            pick = i;
            break;
          }
        }
      }
      if (pick < 0) {
        for (let i = 0; i < 42; i += 1) {
          if (!cal.dayEls[i].disabled) {
            pick = i;
            break;
          }
        }
      }
      activeIdx = pick;
      if (activeIdx >= 0) cal.active = cal.dayEls[activeIdx].getAttribute('data-iso');
    }
    if (activeIdx >= 0) {
      cal.dayEls[activeIdx].setAttribute('tabindex', '0');
      cal.dayEls[activeIdx].setAttribute('data-active', '');
    }
    const row = activeIdx >= 0 ? Math.floor(activeIdx / 7) : 2;
    const col = activeIdx >= 0 ? activeIdx % 7 : 3;
    cal.focusX = (col + 0.5) / 7;
    cal.focusY = (row + 0.5) / 6;
    control.pool.focus = cal.focusX;
    control.pool.focusY = cal.focusY;
    if (opts.keepFocus && activeIdx >= 0) {
      try {
        cal.dayEls[activeIdx].focus();
      } catch {
        /* focus is best effort */
      }
    }
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _calendarSyncState(control, opts = {}) {
    const cal = control.calendar;
    if (!cal) return;
    const state = cal.selected ? 'selected' : 'empty';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    cal.percent = cal.selected ? WF_CALENDAR_FILL.selected : WF_CALENDAR_FILL.empty;
    this._applyFillTarget(control, cal.percent, { initial: !!opts.initial });
  }

  _calendarCommit(control, iso, opts = {}) {
    const cal = control.calendar;
    if (!cal) return;
    let next = '';
    if (iso) {
      const p = wfParseIsoDate(iso);
      if (!p) throw new Error('Waterflow.setState: calendar state must be an ISO date string or ""');
      next = wfIsoFromUtcMs(p.ms);
      if ((cal.min && next < cal.min.iso) || (cal.max && next > cal.max.iso)) {
        throw new Error('Waterflow.setState: calendar date is outside data-water-min/data-water-max');
      }
      cal.active = next;
      cal.viewY = p.y;
      cal.viewM = p.m;
    }
    cal.selected = next;
    this._renderCalendar(control);
    this._calendarSyncState(control, { initial: !!opts.initial });
    if (opts.initial) {
      control.pool.focus = cal.focusX;
      control.pool.focusY = cal.focusY;
      return;
    }
    this._lensPulse(control, cal.focusX, cal.focusY, { dir: next ? 1 : -1, amp: next ? -0.55 : 0.42 });
    dispatchWaterEvent(control.el, 'waterflow:input', { value: next, percent: cal.percent });
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: next ? 'selected' : 'cleared',
      value: next,
      month: cal.viewM + 1,
      year: cal.viewY,
      percent: cal.percent,
      source: opts.source || 'user',
    });
  }

  _calendarShiftView(control, delta) {
    const cal = control.calendar;
    if (!cal) return;
    let idx = cal.viewY * 12 + cal.viewM + delta;
    if (cal.min) idx = Math.max(idx, cal.min.y * 12 + cal.min.m);
    if (cal.max) idx = Math.min(idx, cal.max.y * 12 + cal.max.m);
    const y = Math.floor(idx / 12);
    const m = idx % 12;
    if (y === cal.viewY && m === cal.viewM) return;
    const cur = wfParseIsoDate(cal.active);
    const day = cur ? Math.min(cur.d, this._calendarDaysInMonth(y, m)) : 1;
    let iso = wfIsoFromUtcMs(Date.UTC(y, m, day));
    if (cal.min && iso < cal.min.iso) iso = cal.min.iso;
    if (cal.max && iso > cal.max.iso) iso = cal.max.iso;
    cal.viewY = y;
    cal.viewM = m;
    cal.active = iso;
    this._renderCalendar(control);
    control.pool.focus = cal.focusX;
    control.pool.focusY = cal.focusY;
    control.current = Math.max(control.current, 0.55);
    if (this.state.mode === 'webgl') {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _calendarMoveActive(control, iso) {
    const cal = control.calendar;
    if (!cal) return;
    let p = wfParseIsoDate(iso);
    if (!p) return;
    let ms = p.ms;
    if (cal.min && ms < cal.min.ms) ms = cal.min.ms;
    if (cal.max && ms > cal.max.ms) ms = cal.max.ms;
    const nextIso = wfIsoFromUtcMs(ms);
    const np = wfParseIsoDate(nextIso);
    cal.active = nextIso;
    if (np && (np.y !== cal.viewY || np.m !== cal.viewM)) {
      cal.viewY = np.y;
      cal.viewM = np.m;
    }
    this._renderCalendar(control);
    let btn = null;
    for (const el of cal.dayEls) {
      if (el.getAttribute('data-iso') === nextIso) {
        btn = el;
        break;
      }
    }
    if (btn) {
      try {
        btn.focus();
      } catch {
        /* focus is best effort */
      }
    }
    control.pool.focus = cal.focusX;
    control.pool.focusY = cal.focusY;
  }

  _onCalendarKeyDown(control, event) {
    const cal = control.calendar;
    if (!cal) return;
    const btn = event.target && event.target.closest ? event.target.closest('.wf-calendar__day') : null;
    if (!btn || !cal.grid.contains(btn)) return;
    const curIso = btn.getAttribute('data-iso');
    const p = wfParseIsoDate(curIso);
    if (!p) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (!btn.disabled) this._calendarCommit(control, curIso, { source: 'keyboard' });
      return;
    }
    let target = null;
    if (key === 'ArrowLeft') target = p.ms - 86400000;
    else if (key === 'ArrowRight') target = p.ms + 86400000;
    else if (key === 'ArrowUp') target = p.ms - 7 * 86400000;
    else if (key === 'ArrowDown') target = p.ms + 7 * 86400000;
    else if (key === 'Home' || key === 'End') {
      const dow = (new Date(p.ms).getUTCDay() + 6) % 7;
      target = p.ms + (key === 'Home' ? -dow : 6 - dow) * 86400000;
    } else if (key === 'PageUp' || key === 'PageDown') {
      const stepM = key === 'PageUp' ? -1 : 1;
      const jumpY = event.shiftKey ? stepM * 12 : stepM;
      const dt = new Date(Date.UTC(p.y, p.m + jumpY, 1));
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth();
      const day = Math.min(p.d, this._calendarDaysInMonth(y, m));
      target = Date.UTC(y, m, day);
    }
    if (target === null) return;
    event.preventDefault();
    this._calendarMoveActive(control, wfIsoFromUtcMs(target));
  }

  _setCalendarValue(control, value) {
    const raw = String(value);
    if (raw.trim() === '') {
      this._calendarCommit(control, '', { source: 'api' });
      return;
    }
    const p = wfParseIsoDate(raw);
    if (!p) throw new Error('Waterflow.setState: calendar state must be an ISO date string or ""');
    this._calendarCommit(control, wfIsoFromUtcMs(p.ms), { source: 'api' });
  }

  /* ---- Breadcrumb ---- */

  _setupBreadcrumb(control) {
    const nav = control.el;
    const lens = document.createElement('span');
    lens.className = 'wf-breadcrumb__lens';
    lens.setAttribute('aria-hidden', 'true');
    lens.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lens);
    const items = Array.from(nav.querySelectorAll('li'));
    let currentIndex = items.findIndex((li) => li.querySelector('[aria-current="page"]'));
    if (currentIndex < 0) currentIndex = items.length ? items.length - 1 : 0;
    control.breadcrumb = {
      lensEl: lens,
      items,
      currentIndex: Math.max(0, currentIndex),
      percent: WF_BREADCRUMB_FILL,
    };
    control.el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    this._applyFillTarget(control, WF_BREADCRUMB_FILL, { initial: true });
    control.focus = 0.5;
    this._syncBreadcrumbGeometry(control);
    this._on(nav, 'focusin', () => {
      control.current = Math.max(control.current, 0.5);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
  }

  _syncBreadcrumbGeometry(control) {
    const bc = control.breadcrumb;
    if (!bc) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width < 2) return;
    const li = bc.items[bc.currentIndex];
    if (!li) return;
    const target = li.querySelector('[aria-current="page"]') || li;
    const rect = target.getBoundingClientRect();
    if (rect.width < 1) return;
    const x = rect.left - poolRect.left;
    const w = rect.width;
    control.poolEl.style.setProperty('--wf-crumb-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-crumb-w', `${wfRound(w, 1)}px`);
    control.focus = wfClamp((x + w / 2) / poolRect.width, 0.04, 0.96);
    control.pool.focus = control.focus;
  }

  /* ---- Pagination ---- */

  _setupPagination(control) {
    const nav = control.el;
    const pageItems = [];
    for (const li of Array.from(nav.querySelectorAll('li[data-water-page]'))) {
      const raw = (li.getAttribute('data-water-page') || '').trim();
      if (!/^\d+$/.test(raw)) continue;
      const link = li.querySelector('a');
      if (!link) continue;
      pageItems.push({
        number: parseInt(raw, 10),
        li,
        link,
        originalLiAttrs: captureAttrs(li, ['hidden']),
        originalAttrs: captureAttrs(link, ['href', 'aria-current', 'aria-disabled', 'tabindex']),
      });
    }
    pageItems.sort((a, b) => a.number - b.number);
    const arrows = [];
    for (const name of ['prev', 'next']) {
      const el = nav.querySelector(`[data-water-page="${name}"]`);
      if (el) arrows.push({ name, el, originalAttrs: captureAttrs(el, ['href', 'aria-current', 'aria-disabled', 'tabindex', 'rel']) });
    }
    const totalRaw = parseInt(nav.getAttribute('data-water-total') || '', 10);
    const total = Number.isFinite(totalRaw) && totalRaw > 0 ? totalRaw : pageItems.length;
    const currentRaw = parseInt(nav.getAttribute('data-water-current') || '', 10);
    let current = Number.isFinite(currentRaw) ? currentRaw : 1;
    current = wfClamp(Math.round(current), 1, Math.max(1, total));
    const hrefTemplate = nav.getAttribute('data-water-href') || '?page={page}';
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-pagination__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    const pg = {
      nav,
      items: pageItems,
      byPage: new Map(pageItems.map((item) => [item.number, item])),
      arrows,
      total,
      current,
      hrefTemplate,
      visible: [],
      ellipsisCount: 0,
      gaps: [],
      generatedNodes: [],
      lensEl,
      percent: WF_PAGINATION_FILL.base,
    };
    control.pagination = pg;
    nav.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    this._renderPagination(control, { initial: true });
    this._on(nav, 'click', (event) => this._onPaginationClick(control, event));
    this._on(nav, 'keydown', (event) => this._onPaginationKeyDown(control, event));
  }

  _paginationHref(control, page) {
    const pg = control.pagination;
    if (!pg) return '#';
    return pg.hrefTemplate.replace(/\{page\}/g, String(page));
  }

  _renderPagination(control, opts = {}) {
    const pg = control.pagination;
    if (!pg) return;
    const total = pg.total;
    const current = pg.current;
    let visible;
    if (total <= 7) {
      visible = [];
      for (let i = 1; i <= total; i += 1) visible.push(i);
    } else {
      const set = new Set([1, total, current - 1, current, current + 1]);
      visible = Array.from(set)
        .filter((n) => n >= 1 && n <= total)
        .sort((a, b) => a - b);
    }
    pg.visible = visible.slice();
    for (const item of pg.items) {
      const show = visible.includes(item.number);
      if (show) item.li.removeAttribute('hidden');
      else item.li.setAttribute('hidden', '');
      if (item.number === current) item.link.setAttribute('aria-current', 'page');
      else item.link.removeAttribute('aria-current');
      item.link.setAttribute('tabindex', item.number === current ? '0' : '-1');
      item.link.setAttribute('href', this._paginationHref(control, item.number));
    }
    for (const g of pg.gaps) {
      if (g.parentNode) g.parentNode.removeChild(g);
    }
    pg.gaps = [];
    const ul = pg.items.length ? pg.items[0].li.parentNode : null;
    let ellipsisCount = 0;
    if (ul) {
      for (let i = 1; i < visible.length; i += 1) {
        if (visible[i] - visible[i - 1] <= 1) continue;
        const nextItem = pg.byPage.get(visible[i]);
        if (!nextItem || nextItem.li.parentNode !== ul) continue;
        const gap = document.createElement('li');
        gap.className = 'wf-pagination__gap';
        gap.setAttribute('aria-hidden', 'true');
        gap.setAttribute('data-water-ui', '');
        const dots = document.createElement('span');
        dots.className = 'wf-pagination__ellipsis';
        dots.textContent = '\u2026';
        gap.appendChild(dots);
        ul.insertBefore(gap, nextItem.li);
        pg.gaps.push(gap);
        pg.generatedNodes.push(gap);
        ellipsisCount += 1;
      }
    }
    pg.ellipsisCount = ellipsisCount;
    for (const arrow of pg.arrows) {
      const disabled = arrow.name === 'prev' ? current <= 1 : current >= total;
      const target = arrow.name === 'prev' ? Math.max(1, current - 1) : Math.min(total, current + 1);
      arrow.el.setAttribute('href', this._paginationHref(control, target));
      arrow.el.setAttribute('tabindex', disabled ? '-1' : '0');
      if (disabled) arrow.el.setAttribute('aria-disabled', 'true');
      else arrow.el.removeAttribute('aria-disabled');
      if (arrow.name === 'prev') arrow.el.setAttribute('rel', 'prev');
      else arrow.el.setAttribute('rel', 'next');
    }
    const percent =
      total > 1
        ? WF_PAGINATION_FILL.base + WF_PAGINATION_FILL.span * ((current - 1) / (total - 1))
        : WF_PAGINATION_FILL.base;
    pg.percent = percent;
    this._applyFillTarget(control, percent, { initial: !!opts.initial });
    this._syncPaginationGeometry(control);
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _syncPaginationGeometry(control) {
    const pg = control.pagination;
    if (!pg) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width < 2) return;
    const item = pg.byPage.get(pg.current);
    if (!item) return;
    const rect = item.link.getBoundingClientRect();
    if (rect.width < 1) return;
    const x = rect.left - poolRect.left;
    const w = rect.width;
    control.poolEl.style.setProperty('--wf-page-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-page-w', `${wfRound(w, 1)}px`);
    control.focus = wfClamp((x + w / 2) / poolRect.width, 0.04, 0.96);
    control.pool.focus = control.focus;
  }

  _paginationSelect(control, page, opts = {}) {
    const pg = control.pagination;
    if (!pg) return;
    const n = Number(page);
    if (!Number.isInteger(n) || n < 1 || n > pg.total) {
      throw new Error(`Waterflow.setState: pagination page must be an integer from 1 to ${pg.total}`);
    }
    const prev = pg.current;
    if (n === prev && !opts.force) {
      if (opts.focusLink) this._paginationFocusCurrent(control);
      return;
    }
    pg.current = n;
    this._renderPagination(control);
    this._lensPulse(control, control.focus || 0.5, 0.5, {
      dir: n > prev ? 1 : -1,
      amp: n > prev ? -0.5 : 0.42,
    });
    if (opts.focusLink) this._paginationFocusCurrent(control);
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'selected',
      page: n,
      current: pg.current,
      total: pg.total,
      percent: pg.percent,
      source: opts.source || 'user',
    });
  }

  _paginationFocusCurrent(control) {
    const pg = control.pagination;
    if (!pg) return;
    const item = pg.byPage.get(pg.current);
    if (!item) return;
    try {
      item.link.focus();
    } catch {
      /* focus is best effort */
    }
  }

  _onPaginationClick(control, event) {
    const pg = control.pagination;
    if (!pg) return;
    const anchor = event.target && event.target.closest ? event.target.closest('a[data-water-page], a[href]') : null;
    if (!anchor || !pg.nav.contains(anchor)) return;
    if (anchor.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    let target = null;
    const raw = anchor.getAttribute('data-water-page');
    if (raw === 'prev') target = pg.current - 1;
    else if (raw === 'next') target = pg.current + 1;
    else {
      const li = anchor.closest('li[data-water-page]');
      const num = li ? parseInt(li.getAttribute('data-water-page') || '', 10) : NaN;
      if (Number.isFinite(num)) target = num;
    }
    if (target === null || target < 1 || target > pg.total) {
      event.preventDefault();
      return;
    }
    const hrefBefore = anchor.getAttribute('href');
    this._paginationSelect(control, target, { source: 'pointer' });
    if (anchor.isConnected && anchor.getAttribute('href') !== hrefBefore) anchor.setAttribute('href', hrefBefore);
  }

  _onPaginationKeyDown(control, event) {
    const pg = control.pagination;
    if (!pg) return;
    const anchor = event.target && event.target.closest ? event.target.closest('a') : null;
    if (!anchor || !pg.nav.contains(anchor)) return;
    let target = null;
    if (event.key === 'ArrowLeft') target = Math.max(1, pg.current - 1);
    else if (event.key === 'ArrowRight') target = Math.min(pg.total, pg.current + 1);
    else if (event.key === 'Home') target = 1;
    else if (event.key === 'End') target = pg.total;
    else return;
    event.preventDefault();
    this._paginationSelect(control, target, { source: 'keyboard', focusLink: true });
  }

  _setPaginationByApi(control, state) {
    const pg = control.pagination;
    if (!pg) return;
    let n;
    if (typeof state === 'number') n = state;
    else if (typeof state === 'string' && /^\d+$/.test(state.trim())) n = Number(state.trim());
    else n = NaN;
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > pg.total) {
      throw new Error(`Waterflow.setState: pagination page must be an integer from 1 to ${pg.total}`);
    }
    this._paginationSelect(control, n, { source: 'api' });
  }

  /* ---- Stepper ---- */

  _setupStepper(control) {
    const host = control.el;
    const stepEls = Array.from(host.querySelectorAll('[data-water-step]'));
    const steps = stepEls.map((el, index) => {
      const labelEl = el.querySelector('.wf-stepper__label');
      const label = (labelEl ? labelEl.textContent : el.textContent || '').replace(/\s+/g, ' ').trim() || `Step ${index + 1}`;
      const panelId = el.getAttribute('aria-controls') || '';
      const value = el.getAttribute('data-water-step') || el.id || label.toLowerCase().replace(/\s+/g, '-');
      return {
        el,
        label,
        value,
        panelId,
        panel: null,
        originalAttrs: captureAttrs(el, ['disabled', 'aria-current', 'aria-disabled', 'tabindex', 'data-water-state']),
      };
    });
    if (!steps.length) return;
    const panels = [];
    const seen = new Set();
    for (const step of steps) {
      const panel = step.panelId ? document.getElementById(step.panelId) : null;
      step.panel = panel;
      if (panel && !seen.has(panel)) {
        seen.add(panel);
        panels.push({ el: panel, hidden: panel.hasAttribute('hidden') ? panel.getAttribute('hidden') : null });
      }
    }
    let current = -1;
    const attr = parseInt(host.getAttribute('data-water-current') || '', 10);
    if (Number.isFinite(attr)) current = attr - 1;
    if (current < 0 || current >= steps.length) {
      current = steps.findIndex((s) => s.el.getAttribute('aria-current') === 'step');
    }
    if (current < 0 || current >= steps.length) current = 0;
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-stepper__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    const st = {
      steps,
      panels,
      current,
      lensEl,
      percent: WF_STEPPER_FILL.base,
      focusX: 0.5,
      focusY: 0.5,
    };
    control.stepper = st;
    host.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    this._renderStepper(control, { initial: true });
    this._on(host, 'click', (event) => {
      const el = event.target && event.target.closest ? event.target.closest('[data-water-step]') : null;
      if (!el || !host.contains(el)) return;
      const index = steps.findIndex((s) => s.el === el);
      if (index < 0) return;
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') {
        event.preventDefault();
        return;
      }
      if (el.tagName === 'A') event.preventDefault();
      if (index !== st.current) this._stepperGoTo(control, index, { source: 'pointer' });
    });
    this._on(host, 'keydown', (event) => {
      const el = event.target && event.target.closest ? event.target.closest('[data-water-step]') : null;
      if (!el || !host.contains(el)) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'Home') return;
      const index = steps.findIndex((s) => s.el === el);
      if (index < 0) return;
      let target = index;
      if (event.key === 'Home') target = 0;
      else target = Math.max(0, st.current - 1);
      if (target >= st.current) return;
      event.preventDefault();
      this._stepperGoTo(control, target, { source: 'keyboard' });
      try {
        steps[target].el.focus();
      } catch {
        /* focus is best effort */
      }
    });
  }

  _renderStepper(control, opts = {}) {
    const st = control.stepper;
    if (!st) return;
    for (let i = 0; i < st.steps.length; i += 1) {
      const step = st.steps[i];
      const el = step.el;
      const isButton = el.tagName === 'BUTTON';
      const isCurrent = i === st.current;
      const state = i < st.current ? 'completed' : isCurrent ? 'current' : 'upcoming';
      el.setAttribute('data-water-state', state);
      if (isCurrent) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
      if (i > st.current) {
        if (isButton) {
          el.disabled = true;
          el.setAttribute('disabled', '');
          el.removeAttribute('aria-disabled');
        } else {
          el.setAttribute('aria-disabled', 'true');
          el.setAttribute('tabindex', '-1');
        }
      } else {
        if (isButton) {
          el.disabled = false;
          el.removeAttribute('disabled');
          el.removeAttribute('aria-disabled');
        } else {
          el.removeAttribute('aria-disabled');
          el.setAttribute('tabindex', '0');
        }
      }
    }
    const activePanel = st.steps[st.current] ? st.steps[st.current].panel : null;
    for (const panel of st.panels) {
      if (!panel.el) continue;
      if (panel.el === activePanel) panel.el.removeAttribute('hidden');
      else panel.el.setAttribute('hidden', '');
    }
    const n = st.steps.length;
    const percent = n > 1 ? WF_STEPPER_FILL.base + WF_STEPPER_FILL.span * (st.current / (n - 1)) : WF_STEPPER_FILL.base;
    st.percent = percent;
    this._applyFillTarget(control, percent, { initial: !!opts.initial });
    this._syncStepperGeometry(control);
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _syncStepperGeometry(control) {
    const st = control.stepper;
    if (!st) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const step = st.steps[st.current];
    if (!step || poolRect.width < 2 || poolRect.height < 2) return;
    const rect = step.el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const x = rect.left - poolRect.left;
    const y = rect.top - poolRect.top;
    control.poolEl.style.setProperty('--wf-step-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-step-y', `${wfRound(y, 1)}px`);
    control.poolEl.style.setProperty('--wf-step-w', `${wfRound(rect.width, 1)}px`);
    control.poolEl.style.setProperty('--wf-step-h', `${wfRound(rect.height, 1)}px`);
    st.focusX = wfClamp((x + rect.width / 2) / poolRect.width, 0.04, 0.96);
    st.focusY = wfClamp((y + rect.height / 2) / poolRect.height, 0.08, 0.92);
    control.pool.focus = st.focusX;
    control.pool.focusY = st.focusY;
  }

  _stepperGoTo(control, index, opts = {}) {
    const st = control.stepper;
    if (!st) return;
    if (!Number.isInteger(index) || index < 0 || index >= st.steps.length) {
      throw new Error(`Waterflow.setState: stepper step must be between 1 and ${st.steps.length}`);
    }
    const prev = st.current;
    if (index === prev && !opts.force) return;
    st.current = index;
    this._renderStepper(control);
    this._lensPulse(control, st.focusX, st.focusY, {
      dir: index > prev ? 1 : -1,
      amp: index > prev ? -0.5 : 0.42,
    });
    const active = st.steps[st.current];
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'selected',
      index: st.current,
      current: st.current + 1,
      step: active.value,
      label: active.label,
      completed: st.current,
      total: st.steps.length,
      percent: st.percent,
      source: opts.source || 'user',
    });
  }

  _setStepperByApi(control, state) {
    const st = control.stepper;
    if (!st) return;
    let index = -1;
    if (state && typeof state === 'object' && state.nodeType === 1) {
      index = st.steps.findIndex((s) => s.el === state || s.panel === state);
    } else if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 1 && state <= st.steps.length) index = state - 1;
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (/^\d+$/.test(s)) {
        const n = parseInt(s, 10);
        if (n >= 1 && n <= st.steps.length) index = n - 1;
      }
      if (index < 0) {
        index = st.steps.findIndex(
          (step) =>
            step.value === s ||
            step.el.id === s ||
            (step.panelId && step.panelId === s) ||
            step.label.toLowerCase() === s.toLowerCase()
        );
      }
    }
    if (index < 0) {
      throw new Error(`Waterflow.setState: unknown stepper step "${String(state)}"`);
    }
    this._stepperGoTo(control, index, { source: 'api', force: true });
  }

  /* ---- Tree view ---- */

  _setupTree(control) {
    const root = control.el;
    const itemEls = Array.from(root.querySelectorAll('[role="treeitem"]')).filter(
      (el) => el.closest('[role="tree"]') === root
    );
    const items = [];
    const indexByEl = new Map();
    for (const el of itemEls) {
      let rowEl = null;
      let groupEl = null;
      for (const child of Array.from(el.children)) {
        if (!rowEl && child.classList && child.classList.contains('wf-tree__row')) rowEl = child;
        if (
          !groupEl &&
          (child.getAttribute('role') === 'group' || (child.classList && child.classList.contains('wf-tree__group')))
        ) {
          groupEl = child;
        }
      }
      if (!rowEl) rowEl = el;
      let toggleEl = null;
      for (const child of Array.from(el.children)) {
        if (child.classList && child.classList.contains('wf-tree__toggle')) {
          toggleEl = child;
          break;
        }
      }
      if (!toggleEl && rowEl !== el) {
        for (const child of Array.from(rowEl.children)) {
          if (child.classList && child.classList.contains('wf-tree__toggle')) {
            toggleEl = child;
            break;
          }
        }
      }
      let labelEl = null;
      for (const child of Array.from(rowEl.children)) {
        if (child.classList && child.classList.contains('wf-tree__label')) {
          labelEl = child;
          break;
        }
      }
      if (!labelEl) {
        for (const child of Array.from(el.children)) {
          if (child.classList && child.classList.contains('wf-tree__label')) {
            labelEl = child;
            break;
          }
        }
      }
      const label =
        (labelEl ? labelEl.textContent : rowEl.textContent || '').replace(/\s+/g, ' ').trim() ||
        `Item ${items.length + 1}`;
      const value =
        el.getAttribute('data-water-value') ||
        el.id ||
        label.toLowerCase().replace(/\s+/g, '-');
      let generatedToggle = false;
      if (groupEl && !toggleEl) {
        toggleEl = document.createElement('button');
        toggleEl.type = 'button';
        toggleEl.className = 'wf-tree__toggle';
        toggleEl.setAttribute('data-water-ui', '');
        const chevron = document.createElement('span');
        chevron.setAttribute('aria-hidden', 'true');
        chevron.textContent = '\u25BE';
        toggleEl.appendChild(chevron);
        rowEl.insertBefore(toggleEl, rowEl.firstChild);
        generatedToggle = true;
      }
      const item = {
        el,
        rowEl,
        labelEl,
        label,
        value,
        parentEl: null,
        parentIndex: -1,
        groupEl,
        toggleEl,
        expanded: groupEl ? el.getAttribute('aria-expanded') !== 'false' : null,
        visible: true,
        generatedToggle,
        originalAttrs: captureAttrs(el, ['aria-expanded', 'aria-selected', 'tabindex']),
        originalGroupAttrs: groupEl ? captureAttrs(groupEl, ['hidden']) : [],
        originalToggleAttrs: toggleEl ? captureAttrs(toggleEl, ['aria-label', 'tabindex']) : [],
      };
      items.push(item);
      indexByEl.set(el, items.length - 1);
    }
    for (const item of items) {
      const parentEl = item.el.parentElement ? item.el.parentElement.closest('[role="treeitem"]') : null;
      const pEl = parentEl && root.contains(parentEl) ? parentEl : null;
      item.parentEl = pEl;
      item.parentIndex = pEl && indexByEl.has(pEl) ? indexByEl.get(pEl) : -1;
    }
    let selected = -1;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].el.getAttribute('aria-selected') === 'true') {
        selected = i;
        break;
      }
    }
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-tree__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    control.tree = {
      root,
      items,
      selected,
      active: selected >= 0 ? selected : 0,
      visibleCount: 0,
      lensEl,
      focusX: 0.5,
      focusY: 0.5,
    };
    root.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    this._applyFillTarget(control, WF_TREE_FILL, { initial: true });
    control.focus = 0.5;
    this._treeSync(control, { initial: true });
    if (!items.length) return;
    this._on(root, 'click', (event) => {
      const tr = control.tree;
      if (!tr) return;
      const target = event.target && event.target.closest ? event.target : null;
      if (!target) return;
      const toggle = target.closest('.wf-tree__toggle');
      if (toggle && root.contains(toggle)) {
        const itemEl = toggle.closest('[role="treeitem"]');
        const idx = itemEl ? tr.items.findIndex((it) => it.el === itemEl) : -1;
        if (idx >= 0) {
          event.preventDefault();
          tr.active = idx;
          this._treeSetExpanded(control, idx, tr.items[idx].expanded === false, { source: 'pointer' });
          this._treeFocus(control, idx);
        }
        return;
      }
      const itemEl = target.closest('[role="treeitem"]');
      if (!itemEl || !root.contains(itemEl)) return;
      const idx = tr.items.findIndex((it) => it.el === itemEl);
      if (idx < 0) return;
      tr.active = idx;
      this._treeSelect(control, idx, { source: 'pointer', focusEl: true });
    });
    this._on(root, 'keydown', (event) => {
      const tr = control.tree;
      if (!tr || !tr.items.length) return;
      const target = event.target && event.target.closest ? event.target : null;
      if (target && target.closest('.wf-tree__toggle, .wf-tree__chevron')) return;
      let idx = -1;
      const itemEl = target ? target.closest('[role="treeitem"]') : null;
      if (itemEl && root.contains(itemEl)) idx = tr.items.findIndex((it) => it.el === itemEl);
      if (idx < 0) idx = tr.active;
      if (idx < 0) return;
      const item = tr.items[idx];
      const visibleIdx = [];
      for (let i = 0; i < tr.items.length; i += 1) {
        if (tr.items[i].visible) visibleIdx.push(i);
      }
      const pos = visibleIdx.indexOf(idx);
      const key = event.key;
      if (key === 'ArrowDown') {
        if (pos >= 0 && pos < visibleIdx.length - 1) {
          event.preventDefault();
          this._treeMoveActive(control, visibleIdx[pos + 1]);
        }
        return;
      }
      if (key === 'ArrowUp') {
        if (pos > 0) {
          event.preventDefault();
          this._treeMoveActive(control, visibleIdx[pos - 1]);
        }
        return;
      }
      if (key === 'Home') {
        if (visibleIdx.length) {
          event.preventDefault();
          this._treeMoveActive(control, visibleIdx[0]);
        }
        return;
      }
      if (key === 'End') {
        if (visibleIdx.length) {
          event.preventDefault();
          this._treeMoveActive(control, visibleIdx[visibleIdx.length - 1]);
        }
        return;
      }
      if (key === 'ArrowRight') {
        if (!item.groupEl) return;
        event.preventDefault();
        if (item.expanded === false) {
          this._treeSetExpanded(control, idx, true, { source: 'keyboard' });
          return;
        }
        if (pos >= 0 && pos + 1 < visibleIdx.length) {
          const next = visibleIdx[pos + 1];
          if (tr.items[next].parentIndex === idx) this._treeMoveActive(control, next);
        }
        return;
      }
      if (key === 'ArrowLeft') {
        event.preventDefault();
        if (item.groupEl && item.expanded !== false) {
          this._treeSetExpanded(control, idx, false, { source: 'keyboard' });
          return;
        }
        if (item.parentIndex >= 0) this._treeMoveActive(control, item.parentIndex);
        return;
      }
      if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        this._treeSelect(control, idx, { source: 'keyboard', force: true, focusEl: true });
      }
    });
    this._on(root, 'focusin', (event) => {
      const tr = control.tree;
      if (!tr) return;
      const itemEl = event.target && event.target.closest ? event.target.closest('[role="treeitem"]') : null;
      if (!itemEl || !root.contains(itemEl)) return;
      const idx = tr.items.findIndex((it) => it.el === itemEl);
      if (idx < 0) return;
      if (tr.active !== idx) {
        tr.active = idx;
        this._treeSync(control);
      }
      control.current = Math.max(control.current, 0.45);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
  }

  _treeSync(control, opts = {}) {
    const tr = control.tree;
    if (!tr) return;
    const items = tr.items;
    for (const item of items) {
      if (item.groupEl) {
        const open = item.expanded !== false;
        if (open) item.groupEl.removeAttribute('hidden');
        else item.groupEl.setAttribute('hidden', '');
        item.el.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (item.toggleEl) {
          item.toggleEl.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${item.label}`);
        }
      }
    }
    for (const item of items) {
      let vis = true;
      let p = item.parentIndex;
      while (p >= 0) {
        if (items[p].expanded === false) {
          vis = false;
          break;
        }
        p = items[p].parentIndex;
      }
      item.visible = vis;
    }
    let visibleCount = 0;
    for (const item of items) if (item.visible) visibleCount += 1;
    tr.visibleCount = visibleCount;
    if (tr.active < 0 || tr.active >= items.length || !items[tr.active].visible) {
      if (tr.selected >= 0 && items[tr.selected] && items[tr.selected].visible) tr.active = tr.selected;
      else tr.active = items.findIndex((it) => it.visible);
    }
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      item.el.setAttribute('aria-selected', i === tr.selected ? 'true' : 'false');
      item.el.setAttribute('tabindex', item.visible && i === tr.active ? '0' : '-1');
      if (item.toggleEl) item.toggleEl.setAttribute('tabindex', '-1');
    }
    this._syncTreeGeometry(control);
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _syncTreeGeometry(control) {
    const tr = control.tree;
    if (!tr) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const items = tr.items;
    const selectedItem =
      tr.selected >= 0 && items[tr.selected] && items[tr.selected].visible ? items[tr.selected] : null;
    const activeItem = tr.active >= 0 && items[tr.active] && items[tr.active].visible ? items[tr.active] : null;
    if (poolRect.width >= 2 && poolRect.height >= 2 && selectedItem) {
      const rect = (selectedItem.rowEl || selectedItem.el).getBoundingClientRect();
      if (rect.width >= 1 && rect.height >= 1) {
        const x = rect.left - poolRect.left;
        const y = rect.top - poolRect.top;
        control.poolEl.style.setProperty('--wf-tree-x', `${wfRound(x, 1)}px`);
        control.poolEl.style.setProperty('--wf-tree-y', `${wfRound(y, 1)}px`);
        control.poolEl.style.setProperty('--wf-tree-w', `${wfRound(rect.width, 1)}px`);
        control.poolEl.style.setProperty('--wf-tree-h', `${wfRound(rect.height, 1)}px`);
        control.poolEl.style.setProperty('--wf-tree-op', '1');
      } else {
        control.poolEl.style.setProperty('--wf-tree-op', '0');
      }
    } else {
      control.poolEl.style.setProperty('--wf-tree-op', '0');
    }
    const focusItem = activeItem || selectedItem;
    if (focusItem && poolRect.width >= 2 && poolRect.height >= 2) {
      const frect = (focusItem.rowEl || focusItem.el).getBoundingClientRect();
      if (frect.width >= 1 && frect.height >= 1) {
        const fx = frect.left - poolRect.left;
        const fy = frect.top - poolRect.top;
        tr.focusX = wfClamp((fx + frect.width / 2) / poolRect.width, 0.04, 0.96);
        tr.focusY = wfClamp((fy + frect.height / 2) / poolRect.height, 0.08, 0.92);
        control.focus = tr.focusX;
        control.pool.focus = tr.focusX;
        control.pool.focusY = tr.focusY;
        return;
      }
    }
    tr.focusX = 0.5;
    tr.focusY = 0.5;
    control.focus = 0.5;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
  }

  _treeFocus(control, index) {
    const tr = control.tree;
    if (!tr) return;
    const item = tr.items[index];
    if (!item) return;
    try {
      item.el.focus();
    } catch {
      /* focus is best effort */
    }
  }

  _treeMoveActive(control, index, opts = {}) {
    const tr = control.tree;
    if (!tr) return;
    if (index < 0 || index >= tr.items.length || !tr.items[index].visible) return;
    const prev = tr.active;
    tr.active = index;
    this._treeSync(control);
    if (prev !== index && !opts.silent) {
      this._lensPulse(control, tr.focusX, tr.focusY, { dir: index > prev ? 1 : -1 });
    }
    if (opts.focus !== false) this._treeFocus(control, index);
  }

  _treeSetExpanded(control, index, expanded, opts = {}) {
    const tr = control.tree;
    if (!tr) return;
    const item = tr.items[index];
    if (!item || !item.groupEl) return;
    const next = !!expanded;
    const prev = item.expanded !== false;
    if (next === prev && !opts.force) return;
    item.expanded = next;
    if (!next) {
      let p = tr.active;
      while (p >= 0) {
        if (p === index) {
          tr.active = index;
          break;
        }
        p = tr.items[p].parentIndex;
      }
    }
    this._treeSync(control);
    if (!opts.initial && !opts.silent) {
      this._lensPulse(control, tr.focusX, tr.focusY, {
        dir: next ? 1 : -1,
        amp: next ? -0.42 : 0.38,
      });
    }
    if (opts.initial || opts.silent) return;
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: next ? 'expanded' : 'collapsed',
      value: item.value,
      id: item.el.id || null,
      label: item.label,
      expanded: next,
      visible: tr.visibleCount,
      total: tr.items.length,
      percent: WF_TREE_FILL,
      source: opts.source || 'user',
    });
  }

  _treeSelect(control, index, opts = {}) {
    const tr = control.tree;
    if (!tr) return;
    if (!Number.isInteger(index) || index < -1 || index >= tr.items.length) return;
    const prev = tr.selected;
    if (index === prev && !opts.force) {
      if (opts.focusEl && index >= 0) this._treeFocus(control, index);
      return;
    }
    tr.selected = index;
    if (index >= 0) tr.active = index;
    this._treeSync(control);
    if (!opts.initial && !opts.silent) {
      this._lensPulse(control, tr.focusX, tr.focusY, { dir: index >= prev ? 1 : -1 });
    }
    if (opts.focusEl && index >= 0) this._treeFocus(control, index);
    if (opts.initial || opts.silent) return;
    const item = index >= 0 ? tr.items[index] : null;
    const detail = item
      ? {
          state: 'selected',
          value: item.value,
          id: item.el.id || null,
          label: item.label,
          expanded: item.expanded,
          visible: tr.visibleCount,
          total: tr.items.length,
          percent: WF_TREE_FILL,
          source: opts.source || 'user',
        }
      : {
          state: 'cleared',
          value: null,
          id: null,
          label: null,
          expanded: null,
          visible: tr.visibleCount,
          total: tr.items.length,
          percent: WF_TREE_FILL,
          source: opts.source || 'user',
        };
    dispatchWaterEvent(control.el, 'waterflow:state', detail);
    dispatchWaterEvent(control.el, 'waterflow:input', {
      value: detail.value,
      id: detail.id,
      label: detail.label,
      source: detail.source,
    });
  }

  _setTreeByApi(control, state) {
    const tr = control.tree;
    if (!tr) return;
    let index = -2;
    if (state === null) {
      index = -1;
    } else if (state && typeof state === 'object' && state.nodeType === 1) {
      const found = tr.items.findIndex((it) => it.el === state || it.el.contains(state));
      if (found >= 0) index = found;
    } else if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 0 && state < tr.items.length) index = state;
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (!s) index = -1;
      else {
        const found = tr.items.findIndex(
          (it) =>
            it.value === s ||
            (it.el.id && it.el.id === s) ||
            it.label.toLowerCase() === s.toLowerCase()
        );
        if (found >= 0) index = found;
      }
    }
    if (index < -1) {
      throw new Error(`Waterflow.setState: unknown tree item "${String(state)}"`);
    }
    if (index >= 0) {
      let p = tr.items[index].parentIndex;
      while (p >= 0) {
        tr.items[p].expanded = true;
        p = tr.items[p].parentIndex;
      }
    }
    this._treeSelect(control, index, { source: 'api', force: true });
  }

  /* ---- Bottom tab bar ---- */

  _setupBottomtabs(control) {
    const nav = control.el;
    let tabEls = Array.from(nav.querySelectorAll('[data-water-tab]'));
    if (!tabEls.length) tabEls = Array.from(nav.querySelectorAll('[role="tab"]'));
    const tabs = tabEls.map((el, i) => {
      const labelEl = el.querySelector('.wf-bottomtabs__label');
      const label = (labelEl ? labelEl.textContent : el.textContent || '').replace(/\s+/g, ' ').trim();
      return {
        el,
        label,
        id: el.getAttribute('data-water-tab') || el.id || `tab-${i + 1}`,
        originalAttrs: captureAttrs(el, ['aria-selected', 'tabindex', 'aria-disabled']),
      };
    });
    if (!tabs.length) return;
    let index = tabs.findIndex((t) => t.el.getAttribute('aria-selected') === 'true');
    if (index < 0) index = 0;
    nav.setAttribute('aria-orientation', 'horizontal');
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-bottomtabs__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    control.bottomtabs = {
      tabs,
      index,
      lensEl,
      percent: 0,
      focusX: 0.5,
    };
    nav.setAttribute('data-water-state', 'selected');
    control.poolEl.setAttribute('data-water-state', 'selected');
    this._applyFillTarget(control, WF_BOTTOMTABS_FILL, { initial: true });
    control.focus = 0.5;
    this._renderBottomtabs(control, { initial: true });
    this._on(nav, 'click', (event) => {
      const bt = control.bottomtabs;
      if (!bt) return;
      const tabEl = event.target && event.target.closest ? event.target.closest('[data-water-tab], [role="tab"]') : null;
      if (!tabEl || !nav.contains(tabEl)) return;
      const idx = bt.tabs.findIndex((t) => t.el === tabEl);
      if (idx < 0) return;
      if (tabEl.getAttribute('aria-disabled') === 'true') {
        event.preventDefault();
        return;
      }
      if (idx !== bt.index) this._bottomtabsSelect(control, idx, { source: 'pointer' });
      // The tab is a real link: let the browser follow its href after selection.
    });
    this._on(nav, 'keydown', (event) => {
      const bt = control.bottomtabs;
      if (!bt || !bt.tabs.length) return;
      const tabEl = event.target && event.target.closest ? event.target.closest('[data-water-tab], [role="tab"]') : null;
      if (!tabEl || !nav.contains(tabEl)) return;
      let target = -1;
      if (event.key === 'ArrowRight') target = (bt.index + 1) % bt.tabs.length;
      else if (event.key === 'ArrowLeft') target = (bt.index - 1 + bt.tabs.length) % bt.tabs.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = bt.tabs.length - 1;
      else return;
      event.preventDefault();
      this._bottomtabsSelect(control, target, { source: 'keyboard', focusEl: true });
    });
    this._on(nav, 'focusin', () => {
      control.current = Math.max(control.current, 0.4);
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
  }

  _renderBottomtabs(control, opts = {}) {
    const bt = control.bottomtabs;
    if (!bt) return;
    for (let i = 0; i < bt.tabs.length; i += 1) {
      const tab = bt.tabs[i];
      const active = i === bt.index;
      tab.el.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.el.setAttribute('tabindex', active ? '0' : '-1');
    }
    this._applyFillTarget(control, WF_BOTTOMTABS_FILL, { initial: !!opts.initial });
    this._syncBottomtabsGeometry(control);
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _syncBottomtabsGeometry(control) {
    const bt = control.bottomtabs;
    if (!bt) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    if (poolRect.width < 2 || poolRect.height < 2) {
      control.focus = 0.5;
      control.pool.focus = 0.5;
      return;
    }
    const tab = bt.tabs[bt.index];
    if (!tab) return;
    const rect = tab.el.getBoundingClientRect();
    if (rect.width < 1) return;
    const x = rect.left - poolRect.left;
    control.poolEl.style.setProperty('--wf-bt-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-bt-w', `${wfRound(rect.width, 1)}px`);
    control.focus = wfClamp((x + rect.width / 2) / poolRect.width, 0.04, 0.96);
    bt.focusX = control.focus;
    control.pool.focus = control.focus;
  }

  _bottomtabsFocus(control, index) {
    const bt = control.bottomtabs;
    if (!bt) return;
    const tab = bt.tabs[index];
    if (!tab) return;
    try {
      tab.el.focus();
    } catch {
      /* focus is best effort */
    }
  }

  _bottomtabsSelect(control, index, opts = {}) {
    const bt = control.bottomtabs;
    if (!bt) return;
    if (!Number.isInteger(index) || index < 0 || index >= bt.tabs.length) {
      throw new Error(`Waterflow.setState: bottomtabs index must be an integer from 0 to ${bt.tabs.length - 1}`);
    }
    const prev = bt.index;
    if (index === prev && !opts.force) {
      if (opts.focusEl) this._bottomtabsFocus(control, index);
      return;
    }
    bt.index = index;
    this._renderBottomtabs(control);
    if (!opts.initial) {
      this._lensPulse(control, control.focus || 0.5, 0.5, {
        dir: index > prev ? 1 : -1,
        amp: index > prev ? -0.45 : 0.38,
      });
    }
    if (opts.focusEl) this._bottomtabsFocus(control, index);
    if (opts.initial) return;
    const active = bt.tabs[bt.index];
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'selected',
      index: bt.index,
      tabId: active.id,
      href: active.el.getAttribute('href') || null,
      panelId: active.el.getAttribute('aria-controls') || null,
      total: bt.tabs.length,
      percent: 0,
      source: opts.source || 'user',
    });
  }

  _setBottomtabsByApi(control, state) {
    const bt = control.bottomtabs;
    if (!bt) return;
    let index = -1;
    if (state && typeof state === 'object' && state.nodeType === 1) {
      index = bt.tabs.findIndex((t) => t.el === state || t.el.contains(state));
    } else if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 0 && state < bt.tabs.length) index = state;
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (s) {
        index = bt.tabs.findIndex(
          (t) =>
            t.id === s ||
            (t.el.id && t.el.id === s) ||
            t.label.toLowerCase() === s.toLowerCase() ||
            (t.el.getAttribute('href') && t.el.getAttribute('href') === s)
        );
        if (index < 0 && /^\d+$/.test(s)) {
          const n = parseInt(s, 10);
          if (n >= 0 && n < bt.tabs.length) index = n;
        }
      }
    }
    if (index < 0) {
      throw new Error(`Waterflow.setState: unknown bottomtabs tab "${String(state)}"`);
    }
    this._bottomtabsSelect(control, index, { source: 'api', force: true });
  }

  /* ------------------------------------------------------------------------
     Batch 4 — Command palette, Table of contents, Notification centre,
     Drawer, Popover, Alert banner, Skeleton loader and Spinner
     ------------------------------------------------------------------------ */

  /* ---- Command palette — trigger + native <dialog> search launcher ---- */

  _applyCommandpaletteTheme(control) {
    const pal = control.palette;
    if (!pal || !pal.el) return;
    this._themePortal(pal.el, null, control.pool.theme || this.state.theme || wfResolveTheme('water'));
  }

  _setupCommandpalette(control) {
    const el = control.el;
    const pal = (control.palette = control.palette || {
      el: null,
      open: false,
      query: '',
      active: -1,
      results: 0,
      items: [],
      total: 0,
      generatedIds: [],
      percent: WF_COMMANDPALETTE_FILL.closed,
      input: null,
      listEl: null,
      emptyEl: null,
      inputAttrs: null,
      emptyHidden: null,
      originalId: null,
      generatedId: false,
      originalMarker: null,
      originalStyle: null,
      wasOpen: false,
      activeId: null,
      escapeRequested: false,
    });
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
    pal.el = dlg;
    pal.open = false;
    pal.query = '';
    pal.active = -1;
    pal.results = 0;
    pal.items = [];
    pal.generatedIds = [];
    pal.percent = WF_COMMANDPALETTE_FILL.closed;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, pal.percent, { initial: true });
    if (!dlg) {
      this._syncCommandpaletteState(control, { initial: true });
      return;
    }
    pal.originalId = dlg.hasAttribute('id') ? dlg.getAttribute('id') : null;
    if (!pal.originalId) {
      dlg.id = `wf-palette-${this.id}-${control.id}`;
      pal.generatedId = true;
    }
    pal.originalMarker = dlg.hasAttribute('data-water-dialog') ? dlg.getAttribute('data-water-dialog') : null;
    pal.originalStyle = dlg.getAttribute('style');
    pal.wasOpen = dlg.hasAttribute('open') || dlg.open === true;
    dlg.setAttribute('data-water-dialog', '');
    el.setAttribute('aria-controls', dlg.id);
    pal.input = dlg.querySelector('input[role="combobox"], input[type="search"], input');
    pal.listEl = dlg.querySelector('[role="listbox"]');
    pal.emptyEl = dlg.querySelector('[data-palette-empty], .wf-palette__empty');
    if (pal.listEl) {
      const opts = Array.from(pal.listEl.querySelectorAll('[role="option"]'));
      pal.items = opts.map((opt, i) => {
        const li = opt.closest('li') || opt;
        let oid = opt.id;
        if (!oid) {
          oid = `wf-palette-opt-${this.id}-${control.id}-${i + 1}`;
          opt.id = oid;
          pal.generatedIds.push(opt);
        }
        return {
          el: opt,
          li,
          id: oid,
          href: opt.getAttribute('href') || null,
          text: `${opt.textContent || ''} ${opt.getAttribute('data-water-keywords') || ''}`.toLowerCase().replace(/\s+/g, ' ').trim(),
          originalHidden: li.hasAttribute('hidden') ? li.getAttribute('hidden') : null,
        };
      });
    }
    pal.total = pal.items.length;
    if (pal.input) {
      pal.inputAttrs = captureAttrs(pal.input, ['aria-activedescendant', 'aria-expanded', 'aria-controls', 'role', 'aria-autocomplete']);
      pal.input.setAttribute('role', 'combobox');
      pal.input.setAttribute('aria-autocomplete', 'list');
      pal.input.setAttribute('aria-expanded', 'false');
      if (pal.listEl && pal.listEl.id) pal.input.setAttribute('aria-controls', pal.listEl.id);
    }
    if (pal.emptyEl) pal.emptyHidden = pal.emptyEl.hasAttribute('hidden') ? pal.emptyEl.getAttribute('hidden') : null;
    this._applyCommandpaletteTheme(control);
    this._filterCommandpalette(control, '', { initial: true });
    this._syncCommandpaletteState(control, { initial: true });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      this._setCommandpaletteOpen(control, !pal.open, { source: 'trigger' });
    });
    this._on(document, 'keydown', (event) => {
      if (this.state.destroyed) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key !== 'k' && event.key !== 'K') return;
      if (!pal.open && event.target && event.target.closest && event.target.closest('input, textarea, [contenteditable="true"]')) return;
      event.preventDefault();
      this._setCommandpaletteOpen(control, !pal.open, { source: 'shortcut' });
    });
    this._on(dlg, 'cancel', () => {
      pal.escapeRequested = true;
    });
    this._on(dlg, 'close', () => {
      if (this.state.destroyed) return;
      if (!pal.open) return;
      // Ignore a queued native close event from a previous close() when the
      // palette has already been reopened.
      if (dlg.open) return;
      const source = pal.escapeRequested ? 'escape' : 'native';
      pal.escapeRequested = false;
      this._commandpaletteClosed(control, source);
    });
    this._on(dlg, 'click', (event) => {
      if (this.state.destroyed || !pal.open) return;
      if (event.target === dlg) {
        this._setCommandpaletteOpen(control, false, { source: 'backdrop' });
        return;
      }
      const closer = event.target && event.target.closest ? event.target.closest('[data-dialog-close], [data-palette-close]') : null;
      if (closer && dlg.contains(closer)) this._setCommandpaletteOpen(control, false, { source: 'close-button' });
    });
    if (pal.input) {
      this._on(pal.input, 'input', () => {
        if (this.state.destroyed) return;
        this._filterCommandpalette(control, String(pal.input.value || ''));
      });
      this._on(pal.input, 'keydown', (event) => this._onCommandpaletteKey(control, event));
    }
    if (pal.listEl) {
      this._on(pal.listEl, 'pointermove', (event) => {
        if (this.state.destroyed || !pal.open) return;
        const opt = event.target && event.target.closest ? event.target.closest('[role="option"]') : null;
        if (!opt) return;
        const idx = pal.items.findIndex((it) => it.el === opt);
        if (idx >= 0 && !pal.items[idx].li.hidden && idx !== pal.active) {
          pal.active = idx;
          this._renderCommandpaletteActive(control);
        }
      });
      this._on(pal.listEl, 'click', (event) => {
        if (this.state.destroyed || !pal.open) return;
        const opt = event.target && event.target.closest ? event.target.closest('[role="option"]') : null;
        if (!opt) return;
        const idx = pal.items.findIndex((it) => it.el === opt);
        if (idx < 0) return;
        pal.active = idx;
        this._renderCommandpaletteActive(control);
        const item = pal.items[idx];
        this._setCommandpaletteOpen(control, false, { source: 'select', returnFocus: false });
        dispatchWaterEvent(el, 'waterflow:state', {
          state: 'selected',
          id: item.id,
          href: item.href,
          label: String(item.el.textContent || '').replace(/\s+/g, ' ').trim(),
          query: pal.query,
          source: 'pointer',
        });
      });
    }
  }

  _filterCommandpalette(control, query, opts = {}) {
    const pal = control.palette;
    if (!pal) return;
    const raw = String(query == null ? '' : query);
    const q = raw.trim().toLowerCase();
    pal.query = raw;
    let results = 0;
    let first = -1;
    for (let i = 0; i < pal.items.length; i += 1) {
      const it = pal.items[i];
      const match = !q || it.text.indexOf(q) >= 0;
      it.li.hidden = !match;
      if (match) {
        results += 1;
        if (first < 0) first = i;
      }
    }
    pal.results = results;
    pal.active = !opts.initial && pal.active >= 0 && pal.items[pal.active] && !pal.items[pal.active].li.hidden ? pal.active : first;
    if (pal.emptyEl) pal.emptyEl.hidden = results > 0;
    this._renderCommandpaletteActive(control);
    if (!opts.initial) {
      dispatchWaterEvent(control.el, 'waterflow:input', {
        query: pal.query,
        results,
        total: pal.total,
        active: pal.active,
        activeId: pal.active >= 0 && pal.items[pal.active] ? pal.items[pal.active].id : null,
      });
    }
  }

  _renderCommandpaletteActive(control) {
    const pal = control.palette;
    if (!pal) return;
    let activeId = null;
    for (let i = 0; i < pal.items.length; i += 1) {
      const it = pal.items[i];
      if (i === pal.active) {
        it.el.setAttribute('data-active', '');
        activeId = it.id;
      } else {
        it.el.removeAttribute('data-active');
      }
    }
    pal.activeId = activeId;
    if (pal.input) {
      if (activeId) pal.input.setAttribute('aria-activedescendant', activeId);
      else pal.input.removeAttribute('aria-activedescendant');
    }
    const cur = pal.active >= 0 ? pal.items[pal.active] : null;
    if (cur && pal.listEl) {
      try {
        cur.el.scrollIntoView({ block: 'nearest' });
      } catch {
        /* scroll is best effort */
      }
    }
  }

  _onCommandpaletteKey(control, event) {
    const pal = control.palette;
    if (!pal || !pal.open) return;
    const visible = [];
    for (let i = 0; i < pal.items.length; i += 1) if (!pal.items[i].li.hidden) visible.push(i);
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (!visible.length) return;
      const pos = visible.indexOf(pal.active);
      const nextPos = pos < 0 ? (key === 'ArrowDown' ? 0 : visible.length - 1) : (pos + (key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length;
      pal.active = visible[nextPos];
      this._renderCommandpaletteActive(control);
      dispatchWaterEvent(control.el, 'waterflow:input', {
        query: pal.query,
        results: pal.results,
        total: pal.total,
        active: pal.active,
        activeId: pal.activeId,
        source: 'keyboard',
      });
      return;
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      if (!visible.length) return;
      pal.active = key === 'Home' ? visible[0] : visible[visible.length - 1];
      this._renderCommandpaletteActive(control);
      dispatchWaterEvent(control.el, 'waterflow:input', {
        query: pal.query,
        results: pal.results,
        total: pal.total,
        active: pal.active,
        activeId: pal.activeId,
        source: 'keyboard',
      });
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      if (pal.active < 0 || !pal.items[pal.active] || pal.items[pal.active].li.hidden) return;
      const item = pal.items[pal.active];
      this._setCommandpaletteOpen(control, false, { source: 'select', returnFocus: false });
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'selected',
        id: item.id,
        href: item.href,
        label: String(item.el.textContent || '').replace(/\s+/g, ' ').trim(),
        query: pal.query,
        source: 'keyboard',
      });
      try {
        item.el.click();
      } catch {
        /* the real anchor navigates */
      }
    }
  }

  _syncCommandpaletteState(control, opts = {}) {
    const pal = control.palette;
    if (!pal) return;
    const open = !!pal.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (pal.el) control.el.setAttribute('aria-controls', pal.el.id);
    if (pal.input) pal.input.setAttribute('aria-expanded', open ? 'true' : 'false');
    pal.percent = open ? WF_COMMANDPALETTE_FILL.open : WF_COMMANDPALETTE_FILL.closed;
    this._applyFillTarget(control, pal.percent, { initial: !!opts.initial });
  }

  _commandpaletteClosed(control, source) {
    const pal = control.palette;
    if (!pal) return;
    pal.open = false;
    this._clearOverlayArrival(pal.el);
    this._syncCommandpaletteState(control);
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
      /* focus is best effort */
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'closed',
      open: false,
      source,
      results: pal.results,
      total: pal.total,
    });
  }

  _setCommandpaletteOpen(control, next, opts = {}) {
    if (this.state.destroyed) return;
    const pal = control.palette;
    if (!pal || !pal.el) {
      if (next) throw new Error('Waterflow: command palette dialog not found');
      return;
    }
    const source = opts.source || 'api';
    if (next) {
      if (pal.open) return;
      pal.escapeRequested = false;
      if (pal.input) pal.input.value = '';
      this._filterCommandpalette(control, '', { initial: true });
      try {
        if (typeof pal.el.showModal === 'function') pal.el.showModal();
        else pal.el.setAttribute('open', '');
      } catch {
        pal.el.setAttribute('open', '');
      }
      pal.open = true;
      this._syncCommandpaletteState(control);
      this._startOverlayArrival(control, pal.el);
      control.current = 1;
      control.surgeDir = 1;
      control.pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.68, 10);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      if (pal.input) {
        try {
          pal.input.focus({ preventScroll: true });
        } catch {
          /* focus is best effort */
        }
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'open',
        open: true,
        source,
        results: pal.results,
        total: pal.total,
      });
      return;
    }
    if (!pal.open) {
      if (pal.el.open) {
        try {
          pal.el.close();
        } catch {
          pal.el.removeAttribute('open');
        }
      }
      return;
    }
    const wasEscape = pal.escapeRequested;
    try {
      if (typeof pal.el.close === 'function' && pal.el.open) pal.el.close();
      else pal.el.removeAttribute('open');
    } catch {
      /* fall through to the state sync below */
    }
    pal.escapeRequested = false;
    pal.open = false;
    this._clearOverlayArrival(pal.el);
    this._syncCommandpaletteState(control);
    control.current = 1;
    control.surgeDir = -1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.46, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    if (opts.returnFocus !== false) {
      try {
        if (control.el && control.el.isConnected) control.el.focus({ preventScroll: true });
      } catch {
        /* focus is best effort */
      }
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'closed',
      open: false,
      source: wasEscape ? 'escape' : source,
      results: pal.results,
      total: pal.total,
    });
  }

  /* ---- Table of contents — nav of real anchor links with a sliding lens ---- */

  _setupToc(control) {
    const nav = control.el;
    const links = Array.from(nav.querySelectorAll('a[href^="#"]'))
      .map((a) => {
        const id = (a.getAttribute('href') || '').slice(1);
        const target = id ? document.getElementById(id) : null;
        return {
          el: a,
          id,
          target,
          label: String(a.textContent || '').replace(/\s+/g, ' ').trim(),
          originalAttrs: captureAttrs(a, ['aria-current']),
        };
      })
      .filter((it) => it.id && it.target);
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-toc__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    let active = links.findIndex((it) => ['location', 'page', 'true'].includes(it.el.getAttribute('aria-current') || ''));
    if (active < 0) active = 0;
    control.toc = { links, active, lensEl, observer: null, visible: new Map(), percent: WF_TOC_FILL.base, surgeDir: 1 };
    nav.setAttribute('data-water-state', 'active');
    control.poolEl.setAttribute('data-water-state', 'active');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._renderToc(control, { initial: true });
    this._on(nav, 'click', (event) => {
      const toc = control.toc;
      if (!toc) return;
      const a = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!a || !nav.contains(a)) return;
      const idx = toc.links.findIndex((it) => it.el === a);
      if (idx >= 0 && idx !== toc.active) this._tocSelect(control, idx, { source: 'pointer' });
    });
    this._on(nav, 'keydown', (event) => {
      const toc = control.toc;
      if (!toc || !toc.links.length) return;
      const key = event.key;
      if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
      event.preventDefault();
      const n = toc.links.length;
      let target = toc.active;
      if (key === 'ArrowDown') target = (toc.active + 1) % n;
      else if (key === 'ArrowUp') target = (toc.active - 1 + n) % n;
      else if (key === 'Home') target = 0;
      else target = n - 1;
      this._tocSelect(control, target, { source: 'keyboard', focusEl: true });
    });
    if (typeof IntersectionObserver === 'function' && links.length) {
      const visible = control.toc.visible;
      const observer = new IntersectionObserver(
        (entries) => {
          if (this.state.destroyed) return;
          const toc = control.toc;
          if (!toc) return;
          for (const entry of entries) {
            visible.set(entry.target, entry.isIntersecting ? Math.max(0.05, entry.intersectionRatio) : 0);
          }
          let best = -1;
          let bestScore = 0;
          for (let i = 0; i < toc.links.length; i += 1) {
            const score = visible.get(toc.links[i].target) || 0;
            if (score > bestScore) {
              bestScore = score;
              best = i;
            }
          }
          if (best >= 0 && best !== toc.active) this._tocSelect(control, best, { source: 'observer' });
        },
        { rootMargin: '-18% 0px -62% 0px', threshold: [0, 0.05, 0.2, 0.5, 0.8] }
      );
      for (const it of links) observer.observe(it.target);
      this._extraObservers.push(observer);
      this.state.observers += 1;
      control.toc.observer = observer;
    }
  }

  _tocPercent(control, index) {
    const toc = control.toc;
    const n = toc ? toc.links.length : 0;
    if (index < 0 || n === 0) return WF_TOC_FILL.base;
    if (n === 1) return WF_TOC_FILL.base + WF_TOC_FILL.span * 0.5;
    return WF_TOC_FILL.base + WF_TOC_FILL.span * wfClamp(index / (n - 1), 0, 1);
  }

  _syncTocGeometry(control) {
    const toc = control.toc;
    if (!toc) return;
    const active = toc.links[toc.active];
    if (!active) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const rect = active.el.getBoundingClientRect();
    if (poolRect.width < 2 || poolRect.height < 2 || rect.width < 1) return;
    const x = rect.left - poolRect.left;
    const y = rect.top - poolRect.top;
    control.poolEl.style.setProperty('--wf-toc-x', `${wfRound(x, 1)}px`);
    control.poolEl.style.setProperty('--wf-toc-y', `${wfRound(y, 1)}px`);
    control.poolEl.style.setProperty('--wf-toc-w', `${wfRound(rect.width, 1)}px`);
    control.poolEl.style.setProperty('--wf-toc-h', `${wfRound(rect.height, 1)}px`);
    control.focus = wfClamp((x + rect.width / 2) / poolRect.width, 0.06, 0.94);
    control.pool.focus = control.focus;
    control.pool.focusY = wfClamp((y + rect.height / 2) / poolRect.height, 0.06, 0.94);
  }

  _renderToc(control, opts = {}) {
    const toc = control.toc;
    if (!toc) return;
    for (let i = 0; i < toc.links.length; i += 1) {
      const it = toc.links[i];
      if (i === toc.active) it.el.setAttribute('aria-current', 'location');
      else it.el.removeAttribute('aria-current');
    }
    toc.percent = this._tocPercent(control, toc.active);
    this._applyFillTarget(control, toc.percent, { initial: !!opts.initial });
    this._syncTocGeometry(control);
    if (!opts.initial) {
      const fy = control.pool.focusY === undefined ? 0.5 : control.pool.focusY;
      this._lensPulse(control, control.focus, fy, { dir: toc.surgeDir || 1, amp: -0.4 });
    }
    if (this.state.mode === 'webgl' && !opts.initial) {
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _tocFocus(control, index) {
    const toc = control.toc;
    const it = toc && toc.links[index];
    if (!it) return;
    try {
      it.el.focus();
    } catch {
      /* focus is best effort */
    }
  }

  _tocSelect(control, index, opts = {}) {
    const toc = control.toc;
    if (!toc) return;
    if (!Number.isInteger(index) || index < 0 || index >= toc.links.length) {
      throw new Error(`Waterflow.setState: toc index must be an integer from 0 to ${Math.max(0, toc.links.length - 1)}`);
    }
    const prev = toc.active;
    toc.surgeDir = index >= prev ? 1 : -1;
    if (index === prev && !opts.force) {
      if (opts.focusEl) this._tocFocus(control, index);
      return;
    }
    toc.active = index;
    this._renderToc(control);
    if (opts.focusEl) this._tocFocus(control, index);
    if (opts.initial) return;
    const it = toc.links[index];
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'active',
      index,
      id: it.id,
      label: it.label,
      href: it.el.getAttribute('href'),
      total: toc.links.length,
      percent: toc.percent,
      source: opts.source || 'user',
    });
  }

  _setTocByApi(control, state) {
    const toc = control.toc;
    if (!toc) return;
    let index = -1;
    if (state && typeof state === 'object' && state.nodeType === 1) {
      index = toc.links.findIndex((it) => it.el === state || it.target === state || it.target.contains(state));
    } else if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 0 && state < toc.links.length) index = state;
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (s) {
        index = toc.links.findIndex(
          (it) =>
            it.id === s ||
            it.el.getAttribute('href') === s ||
            (s.startsWith('#') && it.id === s.slice(1)) ||
            it.label.toLowerCase() === s.toLowerCase()
        );
        if (index < 0 && /^\d+$/.test(s)) {
          const n = parseInt(s, 10);
          if (n >= 0 && n < toc.links.length) index = n;
        }
      }
    }
    if (index < 0) throw new Error(`Waterflow.setState: unknown toc section "${String(state)}"`);
    this._tocSelect(control, index, { source: 'api', force: true });
  }

  /* ---- Notification centre — bell trigger + portalled inbox ---- */

  _setupNotifications(control) {
    const host = control.el;
    const nf = (control.notifs = control.notifs || {
      items: [],
      total: 0,
      unread: 0,
      open: false,
      built: false,
      el: null,
      listEl: null,
      emptyEl: null,
      statusEl: null,
      pool: null,
      id: '',
      bell: null,
      badgeEl: null,
      bellAttrs: null,
      sourceEl: null,
      sourceHidden: null,
      emptyText: '',
    });
    nf.bell = host.querySelector('.wf-notif__bell, button');
    nf.sourceEl = host.querySelector('.wf-notif__source');
    const sourceNodes = nf.sourceEl
      ? Array.from(nf.sourceEl.querySelectorAll('[data-water-notification]'))
      : Array.from(host.querySelectorAll('[data-water-notification]'));
    nf.items = sourceNodes.map((node, i) => ({
      id: node.getAttribute('data-water-id') || `note-${i + 1}`,
      title: node.getAttribute('data-water-title') || String(node.textContent || '').replace(/\s+/g, ' ').trim(),
      time: node.getAttribute('data-water-time') || '',
      level: node.getAttribute('data-water-level') || 'info',
      unread: node.hasAttribute('data-water-unread'),
      node,
    }));
    nf.total = nf.items.length;
    nf.open = false;
    nf.built = false;
    nf.el = null;
    nf.listEl = null;
    nf.emptyEl = null;
    nf.statusEl = null;
    nf.pool = null;
    nf.id = '';
    nf.focusDisplay = 0.5;
    nf.focusTarget = 0.5;
    nf.fillDisplay = WF_NOTIFICATIONS_FILL.closed;
    nf.fillTarget = WF_NOTIFICATIONS_FILL.closed;
    nf.current = 0;
    nf.surgeDir = 1;
    nf.percent = WF_NOTIFICATIONS_FILL.closed;
    nf.emptyText = (host.getAttribute('data-water-empty') || 'You are all caught up.').trim() || 'You are all caught up.';
    if (nf.sourceEl) {
      nf.sourceHidden = nf.sourceEl.hasAttribute('hidden') ? nf.sourceEl.getAttribute('hidden') : null;
      nf.sourceEl.setAttribute('hidden', '');
      this._quietTargets.add(nf.sourceEl);
    }
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_NOTIFICATIONS_FILL.closed, { initial: true });
    const bell = nf.bell;
    nf.badgeEl = document.createElement('span');
    nf.badgeEl.className = 'wf-notif__badge';
    nf.badgeEl.setAttribute('aria-hidden', 'true');
    nf.badgeEl.setAttribute('data-water-ui', '');
    if (bell) {
      nf.bellAttrs = captureAttrs(bell, ['aria-label', 'aria-expanded', 'aria-haspopup', 'aria-controls']);
      bell.appendChild(nf.badgeEl);
      bell.setAttribute('aria-haspopup', 'dialog');
      bell.setAttribute('aria-expanded', 'false');
      this._on(bell, 'click', (event) => {
        if (this.state.destroyed) return;
        event.preventDefault();
        this._setNotificationsOpen(control, !nf.open, { source: 'trigger' });
      });
    } else {
      nf.badgeEl = null;
      this._on(host, 'click', () => {
        if (this.state.destroyed) return;
        this._setNotificationsOpen(control, !nf.open, { source: 'trigger' });
      });
    }
    this._syncNotificationsBadge(control);
    this._syncNotificationsState(control, { initial: true });
  }

  _syncNotificationsBadge(control) {
    const nf = control.notifs;
    if (!nf) return;
    const unread = nf.items.filter((it) => it.unread).length;
    nf.unread = unread;
    if (nf.badgeEl) {
      nf.badgeEl.textContent = unread > 0 ? String(unread) : '';
      nf.badgeEl.hidden = unread <= 0;
    }
    if (nf.bell) {
      nf.bell.setAttribute('aria-label', unread > 0 ? `Notifications, ${unread} unread` : 'Notifications');
      if (nf.id) nf.bell.setAttribute('aria-controls', nf.id);
    }
  }

  _syncNotificationsState(control, opts = {}) {
    const nf = control.notifs;
    if (!nf) return;
    const open = !!nf.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    if (nf.bell) nf.bell.setAttribute('aria-expanded', open ? 'true' : 'false');
    nf.percent = open ? WF_NOTIFICATIONS_FILL.open : WF_NOTIFICATIONS_FILL.closed;
    this._applyFillTarget(control, nf.percent, { initial: !!opts.initial });
  }

  _renderNotifList(control, opts = {}) {
    const nf = control.notifs;
    if (!nf || !nf.listEl) return;
    while (nf.listEl.firstChild) nf.listEl.removeChild(nf.listEl.firstChild);
    for (const item of nf.items) {
      const li = document.createElement('li');
      li.className = 'wf-notif__item';
      li.setAttribute('data-water-id', item.id);
      li.setAttribute('data-water-unread', item.unread ? 'true' : 'false');
      li.setAttribute('data-water-level', item.level);
      const dot = document.createElement('span');
      dot.className = 'wf-notif__dot';
      dot.setAttribute('aria-hidden', 'true');
      const body = document.createElement('div');
      body.className = 'wf-notif__body';
      const title = document.createElement('p');
      title.className = 'wf-notif__title';
      title.textContent = item.title;
      const meta = document.createElement('p');
      meta.className = 'wf-notif__meta';
      meta.textContent = [item.time, item.level].filter(Boolean).join(' · ');
      body.appendChild(title);
      body.appendChild(meta);
      const mark = document.createElement('button');
      mark.type = 'button';
      mark.className = 'wf-notif__mark';
      mark.setAttribute('data-water-id', item.id);
      mark.setAttribute('aria-label', item.unread ? `Mark ${item.title} as read` : `${item.title} is read`);
      mark.textContent = item.unread ? 'Mark read' : 'Read';
      mark.disabled = !item.unread;
      const dismiss = document.createElement('button');
      dismiss.type = 'button';
      dismiss.className = 'wf-notif__dismiss';
      dismiss.setAttribute('data-water-id', item.id);
      dismiss.setAttribute('aria-label', `Dismiss ${item.title}`);
      dismiss.textContent = 'Dismiss';
      li.appendChild(dot);
      li.appendChild(body);
      li.appendChild(mark);
      li.appendChild(dismiss);
      nf.listEl.appendChild(li);
    }
    if (nf.emptyEl) nf.emptyEl.hidden = nf.items.length > 0;
    if (opts.initial) return;
    if (nf.statusEl) {
      const unread = nf.items.filter((it) => it.unread).length;
      nf.statusEl.textContent = nf.items.length ? `${unread} unread of ${nf.items.length} notifications.` : 'No notifications.';
    }
  }

  _ensureNotifPanel(control) {
    const nf = control.notifs;
    if (nf.built && nf.el) return nf;
    const base = this._createPortalBase(control, 'panel', 'notifications', {
      className: 'wf-notif-panel',
      role: 'dialog',
    });
    const head = document.createElement('div');
    head.className = 'wf-notif__head';
    const title = document.createElement('p');
    title.className = 'wf-notif__heading';
    title.id = `${base.id}-title`;
    title.textContent = 'Notifications';
    head.appendChild(title);
    base.el.removeAttribute('aria-label');
    base.el.setAttribute('aria-labelledby', title.id);
    const listEl = document.createElement('ul');
    listEl.className = 'wf-notif__list';
    listEl.setAttribute('role', 'list');
    const emptyEl = document.createElement('p');
    emptyEl.className = 'wf-notif__empty';
    emptyEl.textContent = nf.emptyText;
    const statusEl = document.createElement('p');
    statusEl.className = 'wf-notif__status';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    base.el.appendChild(head);
    base.el.appendChild(listEl);
    base.el.appendChild(emptyEl);
    base.el.appendChild(statusEl);
    nf.id = base.id;
    nf.el = base.el;
    nf.listEl = listEl;
    nf.emptyEl = emptyEl;
    nf.statusEl = statusEl;
    nf.pool = base.pool;
    nf.built = true;
    nf.focusDisplay = 0.5;
    nf.focusTarget = 0.5;
    nf.fillDisplay = WF_POPOVER_FILL.panel;
    nf.fillTarget = WF_POPOVER_FILL.panel;
    nf.current = 0;
    nf.surgeDir = 1;
    this._on(base.el, 'keydown', (event) => {
      if (this.state.destroyed || !nf.open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        this._setNotificationsOpen(control, false, { source: 'escape' });
      }
    });
    this._on(base.el, 'click', (event) => {
      if (this.state.destroyed || !nf.open) return;
      const target = event.target;
      if (!target || !target.closest) return;
      const mark = target.closest('.wf-notif__mark');
      if (mark && base.el.contains(mark)) {
        event.preventDefault();
        this._notifMarkRead(control, mark.getAttribute('data-water-id'), { source: 'button' });
        return;
      }
      const dismiss = target.closest('.wf-notif__dismiss');
      if (dismiss && base.el.contains(dismiss)) {
        event.preventDefault();
        this._notifDismiss(control, dismiss.getAttribute('data-water-id'), { source: 'button' });
      }
    });
    this._attachPortalOutsideClose(control, nf, control.el, () => {
      if (nf.open) this._setNotificationsOpen(control, false, { source: 'outside', returnFocus: false });
    });
    this._renderNotifList(control, { initial: true });
    return nf;
  }

  _notifPulse(control, amp) {
    control.current = 1;
    control.surgeDir = amp < 0 ? -1 : 1;
    control.pool.flowPhase += control.surgeDir * 1.1;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, amp, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
  }

  _notifMarkRead(control, id, opts = {}) {
    const nf = control.notifs;
    const item = nf.items.find((it) => it.id === id);
    if (!item || !item.unread) return;
    item.unread = false;
    this._renderNotifList(control);
    this._syncNotificationsBadge(control);
    this._notifPulse(control, 0.62);
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'read',
      open: !!nf.open,
      unread: nf.unread,
      total: nf.items.length,
      id,
      source: opts.source || 'api',
    });
  }

  _notifDismiss(control, id, opts = {}) {
    const nf = control.notifs;
    const idx = nf.items.findIndex((it) => it.id === id);
    if (idx < 0) return;
    nf.items.splice(idx, 1);
    this._renderNotifList(control);
    this._syncNotificationsBadge(control);
    this._notifPulse(control, -0.62);
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'dismissed',
      open: !!nf.open,
      unread: nf.unread,
      total: nf.items.length,
      id,
      source: opts.source || 'api',
    });
  }

  _positionNotifPanel(control) {
    const nf = control.notifs;
    if (!nf || !nf.el) return;
    const anchor = (nf.bell || control.el).getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 12;
    const gap = 8;
    const width = Math.min(340, Math.max(220, vw - margin * 2));
    nf.el.style.left = '0px';
    nf.el.style.top = '0px';
    nf.el.style.width = `${Math.round(width)}px`;
    nf.el.style.maxHeight = 'none';
    nf.listEl.style.maxHeight = 'none';
    const natural = nf.el.scrollHeight;
    const availBelow = vh - anchor.bottom - gap - margin;
    const availAbove = anchor.top - gap - margin;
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
    const maxTotal = Math.max(120, Math.min(natural, avail));
    nf.el.style.maxHeight = `${Math.floor(maxTotal)}px`;
    nf.listEl.style.maxHeight = `${Math.max(60, Math.floor(maxTotal - 64))}px`;
    const height = nf.el.getBoundingClientRect().height;
    const left = wfClamp(anchor.right - width, margin, Math.max(margin, vw - margin - width));
    let top = placeBelow ? anchor.bottom + gap : anchor.top - gap - height;
    top = wfClamp(top, margin, Math.max(margin, vh - margin - height));
    nf.el.style.left = `${Math.round(left)}px`;
    nf.el.style.top = `${Math.round(top)}px`;
  }

  _setNotificationsOpen(control, next, opts = {}) {
    if (this.state.destroyed) return;
    const nf = control.notifs;
    if (!nf) return;
    const source = opts.source || 'api';
    if (next) {
      if (nf.open) return;
      this._ensureNotifPanel(control);
      nf.open = true;
      this._syncNotificationsBadge(control);
      this._syncNotificationsState(control);
      if (nf.el) nf.el.setAttribute('data-water-open', '');
      this._positionNotifPanel(control);
      this._startOverlayArrival(control, nf.el);
      nf.focusTarget = 0.5;
      control.current = 1;
      control.surgeDir = 1;
      control.pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.68, 10);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      if (nf.el) {
        const first = nf.el.querySelector('.wf-notif__item button:not([disabled])');
        if (first) {
          try {
            first.focus({ preventScroll: true });
          } catch {
            /* focus is best effort */
          }
        }
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'open',
        open: true,
        unread: nf.unread,
        total: nf.items.length,
        source,
      });
      return;
    }
    if (!nf.open) return;
    nf.open = false;
    this._clearOverlayArrival(nf.el);
    if (nf.el) nf.el.removeAttribute('data-water-open');
    this._syncNotificationsState(control);
    control.current = 1;
    control.surgeDir = -1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.46, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    if (opts.returnFocus !== false && nf.bell) {
      try {
        nf.bell.focus({ preventScroll: true });
      } catch {
        /* focus is best effort */
      }
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'closed',
      open: false,
      unread: nf.unread,
      total: nf.items.length,
      source,
    });
  }

  /* ---- Drawer — edge sheet on a native modal <dialog> ---- */

  _applyDrawerTheme(control) {
    const dr = control.drawer;
    if (!dr || !dr.el) return;
    this._themePortal(dr.el, null, control.pool.theme || this.state.theme || wfResolveTheme('water'));
  }

  _setupDrawer(control) {
    const el = control.el;
    const dr = (control.drawer = control.drawer || {
      el: null,
      open: false,
      percent: WF_DRAWER_FILL.closed,
      side: 'right',
      originalId: null,
      generatedId: false,
      originalMarker: null,
      originalStyle: null,
      wasOpen: false,
      escapeRequested: false,
    });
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
    dr.el = dlg;
    dr.open = false;
    dr.percent = WF_DRAWER_FILL.closed;
    dr.side = 'right';
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, dr.percent, { initial: true });
    if (!dlg) {
      this._syncDrawerState(control, { initial: true });
      return;
    }
    const side = (dlg.getAttribute('data-water-side') || 'right').trim().toLowerCase();
    dr.side = side === 'left' || side === 'bottom' ? side : 'right';
    dr.originalId = dlg.hasAttribute('id') ? dlg.getAttribute('id') : null;
    if (!dr.originalId) {
      dlg.id = `wf-drawer-${this.id}-${control.id}`;
      dr.generatedId = true;
    }
    dr.originalMarker = dlg.hasAttribute('data-water-dialog') ? dlg.getAttribute('data-water-dialog') : null;
    dr.originalStyle = dlg.getAttribute('style');
    dr.wasOpen = dlg.hasAttribute('open') || dlg.open === true;
    dlg.setAttribute('data-water-dialog', '');
    el.setAttribute('aria-controls', dlg.id);
    this._applyDrawerTheme(control);
    this._syncDrawerState(control, { initial: true });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      this._setDrawerOpen(control, !dr.open, { source: 'trigger' });
    });
    this._on(dlg, 'cancel', () => {
      dr.escapeRequested = true;
    });
    this._on(dlg, 'close', () => {
      if (this.state.destroyed) return;
      if (!dr.open) return;
      // Ignore a queued native close event from a previous close() when the
      // drawer has already been reopened.
      if (dlg.open) return;
      const source = dr.escapeRequested ? 'escape' : 'native';
      dr.escapeRequested = false;
      this._syncDrawerClosed(control, source);
    });
    this._on(dlg, 'click', (event) => {
      if (this.state.destroyed || !dr.open) return;
      if (event.target === dlg) {
        this._setDrawerOpen(control, false, { source: 'backdrop' });
        return;
      }
      const closer = event.target && event.target.closest ? event.target.closest('[data-drawer-close], [data-dialog-close]') : null;
      if (closer && dlg.contains(closer)) this._setDrawerOpen(control, false, { source: 'close-button' });
    });
  }

  _syncDrawerState(control, opts = {}) {
    const dr = control.drawer;
    const open = !!dr.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (dr.el) control.el.setAttribute('aria-controls', dr.el.id);
    dr.percent = open ? WF_DRAWER_FILL.open : WF_DRAWER_FILL.closed;
    this._applyFillTarget(control, dr.percent, { initial: !!opts.initial });
  }

  _syncDrawerClosed(control, source) {
    const dr = control.drawer;
    dr.open = false;
    this._clearOverlayArrival(dr.el);
    this._syncDrawerState(control);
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
      /* focus is best effort */
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'closed', open: false, side: dr.side, source });
  }

  _setDrawerOpen(control, next, opts = {}) {
    if (this.state.destroyed) return;
    const dr = control.drawer;
    if (!dr || !dr.el) {
      if (next) throw new Error('Waterflow: drawer dialog element not found');
      return;
    }
    const source = opts.source || 'api';
    if (next) {
      if (dr.open) return;
      dr.escapeRequested = false;
      try {
        if (typeof dr.el.showModal === 'function') dr.el.showModal();
        else dr.el.setAttribute('open', '');
      } catch {
        dr.el.setAttribute('open', '');
      }
      dr.open = true;
      this._syncDrawerState(control);
      this._startOverlayArrival(control, dr.el);
      control.current = 1;
      control.surgeDir = 1;
      control.pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.68, 10);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', { state: 'open', open: true, side: dr.side, source });
      return;
    }
    if (!dr.open) {
      if (dr.el.open) {
        try {
          dr.el.close();
        } catch {
          dr.el.removeAttribute('open');
        }
      }
      return;
    }
    const wasEscape = dr.escapeRequested;
    // Mark closed before the native close() so the queued `close` event does
    // not dispatch a second state event or re-focus the trigger later.
    dr.open = false;
    try {
      if (typeof dr.el.close === 'function' && dr.el.open) dr.el.close();
      else dr.el.removeAttribute('open');
    } catch {
      /* fall through to the state sync below */
    }
    dr.escapeRequested = false;
    this._syncDrawerClosed(control, wasEscape ? 'escape' : source);
  }

  /* ---- Popover — trigger + authored panel moved into a body portal ---- */

  _setupPopover(control) {
    const el = control.el;
    const po = (control.popover = control.popover || {
      panel: null,
      el: null,
      pool: null,
      open: false,
      built: false,
      id: '',
      panelParent: null,
      panelNext: null,
      panelHidden: null,
      panelOriginalId: null,
      panelGeneratedId: false,
      align: 'start',
      focusDisplay: 0.5,
      focusTarget: 0.5,
      fillDisplay: WF_POPOVER_FILL.closed,
      fillTarget: WF_POPOVER_FILL.closed,
      current: 0,
      surgeDir: 1,
      percent: WF_POPOVER_FILL.closed,
      placeBelow: false,
    });
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    let panel = null;
    const id = (el.getAttribute('aria-controls') || '').trim();
    if (id) panel = document.getElementById(id);
    if (!panel) {
      let sib = el.nextElementSibling;
      while (sib && !panel) {
        if (sib.matches && sib.matches('.wf-popover__panel, [role="dialog"]')) panel = sib;
        sib = sib.nextElementSibling;
      }
    }
    po.panel = panel;
    po.el = null;
    po.pool = null;
    po.open = false;
    po.built = false;
    po.id = '';
    po.align = (el.getAttribute('data-water-align') || 'start').trim().toLowerCase() === 'end' ? 'end' : 'start';
    po.focusDisplay = 0.5;
    po.focusTarget = 0.5;
    po.fillDisplay = WF_POPOVER_FILL.closed;
    po.fillTarget = WF_POPOVER_FILL.closed;
    po.current = 0;
    po.surgeDir = 1;
    po.percent = WF_POPOVER_FILL.closed;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, po.percent, { initial: true });
    if (!panel) {
      this._syncPopoverState(control, { initial: true });
      return;
    }
    if (!this._movedPanels) this._movedPanels = new WeakSet();
    this._movedPanels.add(panel);
    po.panelParent = panel.parentNode;
    po.panelNext = panel.nextSibling;
    po.panelHidden = panel.hasAttribute('hidden') ? panel.getAttribute('hidden') : null;
    po.panelOriginalId = panel.hasAttribute('id') ? panel.getAttribute('id') : null;
    if (!po.panelOriginalId) {
      panel.id = `wf-popover-panel-${this.id}-${control.id}`;
      po.panelGeneratedId = true;
    }
    el.setAttribute('aria-controls', panel.id);
    panel.setAttribute('hidden', '');
    this._quietTargets.add(panel);
    this._syncPopoverState(control, { initial: true });
    this._on(el, 'click', (event) => {
      if (this.state.destroyed) return;
      if (event && event.defaultPrevented) return;
      this._setPopoverOpen(control, !po.open, { source: 'trigger' });
    });
  }

  _syncPopoverState(control, opts = {}) {
    const po = control.popover;
    if (!po) return;
    const open = !!po.open;
    const state = open ? 'open' : 'closed';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    control.el.setAttribute('aria-expanded', open ? 'true' : 'false');
    po.percent = open ? WF_POPOVER_FILL.open : WF_POPOVER_FILL.closed;
    this._applyFillTarget(control, po.percent, { initial: !!opts.initial });
  }

  _ensurePopoverPortal(control) {
    const po = control.popover;
    if (po.el) {
      if (po.panel && po.panel.parentNode !== po.el) po.el.appendChild(po.panel);
      return po;
    }
    const base = this._createPortalBase(control, 'panel', 'popover', { className: 'wf-popover' });
    if (po.panel) base.el.appendChild(po.panel);
    po.el = base.el;
    po.pool = base.pool;
    po.id = base.id;
    po.built = true;
    po.focusDisplay = 0.5;
    po.focusTarget = 0.5;
    po.fillDisplay = WF_POPOVER_FILL.panel;
    po.fillTarget = WF_POPOVER_FILL.panel;
    po.current = 0;
    po.surgeDir = 1;
    this._on(base.el, 'keydown', (event) => {
      if (this.state.destroyed || !po.open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        this._setPopoverOpen(control, false, { source: 'escape' });
      }
    });
    this._attachPortalOutsideClose(control, po, control.el, () => {
      if (po.open) this._setPopoverOpen(control, false, { source: 'outside', returnFocus: false });
    });
    return po;
  }

  _positionPopoverPanel(control) {
    const po = control.popover;
    if (!po || !po.el) return;
    const triggerRect = control.poolEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 8;
    const gap = 8;
    const width = Math.min(320, Math.max(200, vw - margin * 2));
    po.el.style.width = `${Math.round(width)}px`;
    po.el.style.left = '0px';
    po.el.style.top = '0px';
    const height = po.el.getBoundingClientRect().height;
    let left = po.align === 'end' ? triggerRect.right - width : triggerRect.left;
    left = wfClamp(left, margin, Math.max(margin, vw - margin - width));
    let top = triggerRect.bottom + gap;
    let placeBelow = true;
    if (top + height > vh - margin) {
      if (triggerRect.top - gap - height >= margin) {
        placeBelow = false;
        top = triggerRect.top - gap - height;
      } else {
        top = Math.max(margin, vh - margin - height);
      }
    }
    po.el.style.left = `${Math.round(left)}px`;
    po.el.style.top = `${Math.round(top)}px`;
    po.placeBelow = placeBelow;
  }

  _setPopoverOpen(control, next, opts = {}) {
    if (this.state.destroyed) return;
    const po = control.popover;
    if (!po || !po.panel) {
      if (next) throw new Error('Waterflow: popover panel not found');
      return;
    }
    const source = opts.source || 'api';
    if (next) {
      if (po.open) return;
      this._ensurePopoverPortal(control);
      po.panel.removeAttribute('hidden');
      po.open = true;
      if (po.el) po.el.setAttribute('data-water-open', '');
      this._syncPopoverState(control);
      this._positionPopoverPanel(control);
      if (po.el) this._startOverlayArrival(control, po.el);
      po.focusTarget = 0.5;
      control.current = 1;
      control.surgeDir = 1;
      control.pool.flowPhase += 1.2;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.68, 10);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      const first = po.panel.querySelector(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (first) {
        try {
          first.focus({ preventScroll: true });
        } catch {
          /* focus is best effort */
        }
      }
      dispatchWaterEvent(control.el, 'waterflow:state', { state: 'open', open: true, source });
      return;
    }
    if (!po.open) return;
    po.open = false;
    this._clearOverlayArrival(po.el);
    if (po.el) po.el.removeAttribute('data-water-open');
    if (po.panel) {
      po.panel.setAttribute('hidden', '');
      if (po.panelParent && po.panel.parentNode !== po.panelParent) {
        if (po.panelNext && po.panelNext.parentNode === po.panelParent) po.panelParent.insertBefore(po.panel, po.panelNext);
        else po.panelParent.appendChild(po.panel);
      }
    }
    this._syncPopoverState(control);
    control.current = 1;
    control.surgeDir = -1;
    control.pool.flowPhase += 0.9;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.46, 9);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    if (opts.returnFocus !== false) {
      try {
        if (control.el && control.el.isConnected) control.el.focus({ preventScroll: true });
      } catch {
        /* focus is best effort */
      }
    }
    dispatchWaterEvent(control.el, 'waterflow:state', { state: 'closed', open: false, source });
  }

  /* ---- Alert banner — level-tinted notice with a real dismiss button ---- */

  _normalizeAlertLevel(value) {
    const level = String(value == null ? '' : value).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(WF_ALERT_FILL, level) ? level : 'info';
  }

  _setupAlert(control) {
    const el = control.el;
    const al = (control.alert = {
      level: 'info',
      dismissed: false,
      percent: WF_ALERT_FILL.info,
      dismissBtn: el.querySelector('[data-water-dismiss], .wf-alert__dismiss'),
    });
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    const level = this._normalizeAlertLevel(el.getAttribute('data-water-level'));
    const hidden = el.hasAttribute('hidden');
    al.dismissed = hidden;
    al.level = level;
    al.percent = hidden ? 0 : WF_ALERT_FILL[level];
    if (!hidden) {
      if (el.getAttribute('data-water-level') !== level) el.setAttribute('data-water-level', level);
      el.setAttribute('data-water-state', level);
      control.poolEl.setAttribute('data-water-state', level);
    } else {
      el.setAttribute('data-water-state', 'dismissed');
      control.poolEl.setAttribute('data-water-state', 'dismissed');
      el.setAttribute('data-water-level', level);
    }
    this._applyFillTarget(control, al.percent, { initial: true });
    if (al.dismissBtn) {
      this._on(al.dismissBtn, 'click', (event) => {
        if (this.state.destroyed) return;
        event.preventDefault();
        this._dismissAlert(control, { source: 'dismiss' });
      });
    }
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (this.state.destroyed) return;
        const next = this._normalizeAlertLevel(el.getAttribute('data-water-level'));
        if (next !== al.level) this._applyAlertLevel(control, next, { source: 'attribute' });
        if (!el.hasAttribute('hidden') && al.dismissed) {
          al.dismissed = false;
          this._applyAlertLevel(control, next, { source: 'attribute', force: true });
        }
      });
      observer.observe(el, { attributes: true, attributeFilter: ['data-water-level', 'hidden'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _applyAlertLevel(control, level, opts = {}) {
    const al = control.alert;
    if (!al) return;
    const prev = al.level;
    al.level = level;
    if (control.el.getAttribute('data-water-level') !== level) control.el.setAttribute('data-water-level', level);
    if (al.dismissed) return;
    al.percent = WF_ALERT_FILL[level];
    this._applyFillTarget(control, al.percent, { initial: !!opts.initial });
    control.el.setAttribute('data-water-state', level);
    control.poolEl.setAttribute('data-water-state', level);
    if (!opts.initial && (prev !== level || opts.force)) {
      control.current = 1;
      control.surgeDir = WF_ALERT_FILL[level] >= WF_ALERT_FILL[prev] ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.46, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: level,
        level,
        percent: al.percent,
        dismissed: false,
        source: opts.source || 'api',
      });
    }
  }

  _dismissAlert(control, opts = {}) {
    const al = control.alert;
    if (!al || al.dismissed) return;
    al.dismissed = true;
    al.percent = 0;
    control.el.hidden = true;
    control.el.setAttribute('data-water-state', 'dismissed');
    control.poolEl.setAttribute('data-water-state', 'dismissed');
    this._applyFillTarget(control, 0);
    control.current = 1;
    control.surgeDir = -1;
    control.pool.flowPhase += 0.8;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, 0.42, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'dismissed',
      dismissed: true,
      level: al.level,
      percent: 0,
      source: opts.source || 'dismiss',
    });
  }

  _setAlertByApi(control, state) {
    const al = control.alert;
    if (!al) return;
    const raw = String(state == null ? '' : state).trim().toLowerCase();
    if (raw === 'dismissed') {
      this._dismissAlert(control, { source: 'api' });
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(WF_ALERT_FILL, raw)) {
      throw new Error('Waterflow.setState: alert state must be "info", "success", "warning", "error" or "dismissed"');
    }
    let restored = false;
    if (al.dismissed) {
      al.dismissed = false;
      control.el.hidden = false;
      control.el.removeAttribute('hidden');
      restored = true;
    }
    this._applyAlertLevel(control, raw, { source: 'api', force: restored });
  }

  /* ---- Skeleton loader — shimmering placeholder bars over a quiet pool ---- */

  _setupSkeleton(control) {
    const el = control.el;
    const raw = parseInt(el.getAttribute('data-water-lines') || '4', 10);
    const lines = Number.isFinite(raw) ? Math.max(1, Math.min(8, raw)) : 4;
    const sk = (control.skeleton = { state: 'loading', lines, blocksEl: null, lineEls: [], percent: WF_SKELETON_FILL });
    const blocks = document.createElement('div');
    blocks.className = 'wf-skeleton__blocks';
    blocks.setAttribute('aria-hidden', 'true');
    blocks.setAttribute('data-water-ui', '');
    const widths = [0.92, 0.78, 0.86, 0.62, 0.88, 0.74, 0.82, 0.58];
    for (let i = 0; i < lines; i += 1) {
      const line = document.createElement('span');
      line.className = 'wf-skeleton__line';
      line.style.setProperty('--wf-sk-w', `${Math.round(widths[i % widths.length] * 100)}%`);
      line.style.setProperty('--wf-sk-i', String(i));
      blocks.appendChild(line);
      sk.lineEls.push(line);
    }
    control.poolEl.appendChild(blocks);
    sk.blocksEl = blocks;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    const startReady = (el.getAttribute('data-water-state') || '').trim().toLowerCase() === 'ready';
    this._setSkeletonState(control, startReady ? 'ready' : 'loading', { initial: true });
  }

  _setSkeletonState(control, state, opts = {}) {
    const sk = control.skeleton;
    if (!sk) return;
    const next = String(state == null ? '' : state).trim().toLowerCase();
    if (next !== 'loading' && next !== 'ready') {
      throw new Error('Waterflow.setState: skeleton state must be "loading" or "ready"');
    }
    const prev = sk.state;
    sk.state = next;
    const loading = next === 'loading';
    control.el.setAttribute('data-water-state', next);
    control.poolEl.setAttribute('data-water-state', next);
    control.el.setAttribute('aria-busy', loading ? 'true' : 'false');
    if (sk.blocksEl) sk.blocksEl.hidden = !loading;
    this._applyFillTarget(control, WF_SKELETON_FILL, { initial: !!opts.initial });
    if (!opts.initial && prev !== next) {
      control.current = 1;
      control.surgeDir = loading ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, loading ? -0.5 : 0.44, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: next,
        busy: loading,
        lines: sk.lines,
        percent: WF_SKELETON_FILL,
        source: opts.source || 'api',
      });
    }
  }

  /* ---- Spinner — an always-turning progress ring ---- */

  _setupSpinner(control) {
    control.spinner = { spinning: true };
    control.el.setAttribute('data-water-state', 'spinning');
    control.poolEl.setAttribute('data-water-state', 'spinning');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_SPINNER_FILL, { initial: true });
  }

  /* ---- Batch 5 shared helpers ---- */

  /** Move the pool's row lens over a real element inside the pool and record
   *  its vertical centre in state.focusTarget (approached in _syncRendererUniforms). */
  _trackPoolRow(control, state, rowEl, opts = {}) {
    if (!rowEl) return;
    const poolRect = control.poolEl.getBoundingClientRect();
    const rect = rowEl.getBoundingClientRect();
    if (poolRect.width < 2 || poolRect.height < 2 || rect.height < 1) return;
    const fy = wfClamp((rect.top + rect.height / 2 - poolRect.top) / poolRect.height, 0.05, 0.95);
    const fx = wfClamp((rect.left + rect.width / 2 - poolRect.left) / poolRect.width, 0.04, 0.96);
    const changed = Math.abs(fy - (state.focusTarget === undefined ? 0.5 : state.focusTarget)) > 0.002;
    state.focusTarget = fy;
    control.focus = fx;
    control.pool.focus = fx;
    if (opts.lensEl) {
      const x = rect.left - poolRect.left;
      const y = rect.top - poolRect.top;
      control.poolEl.style.setProperty('--wf-lens-x', `${wfRound(x, 1)}px`);
      control.poolEl.style.setProperty('--wf-lens-y', `${wfRound(y, 1)}px`);
      control.poolEl.style.setProperty('--wf-lens-w', `${wfRound(rect.width, 1)}px`);
      control.poolEl.style.setProperty('--wf-lens-h', `${wfRound(rect.height, 1)}px`);
      opts.lensEl.setAttribute('data-water-on', '');
    }
    if (this.state.mode !== 'webgl') {
      state.focusDisplay = fy;
      control.pool.focusY = fy;
    }
    if (changed || opts.force) {
      control.current = Math.max(control.current, 0.42);
      control.pool.flowPhase += 0.7;
      if (this.state.mode === 'webgl') {
        control.pool.sim.stamp(fx, fy, {
          amp: -0.42,
          sigmaPx: 9,
          ring: 0.18,
          ringRadiusPx: 14,
          prevFactor: 0.62,
          poolW: poolRect.width,
          poolH: poolRect.height,
        });
        this.state.needsRender = true;
        this._ensureLoop();
      }
    }
  }

  /* ---- Empty state — an illustration-free basin with a real action ---- */

  _setupEmpty(control) {
    const el = control.el;
    control.empty = { actionEl: el.querySelector('a[href], button, [role="button"]') || null };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_EMPTY_FILL, { initial: true });
    const track = (target) => {
      if (this.state.destroyed) return;
      const action = control.empty && control.empty.actionEl;
      const node = target && target.closest ? target.closest('a[href], button, [role="button"]') : null;
      if (!action || !node || (node !== action && !action.contains(node))) return;
      this._trackPoolRow(control, control.empty, action);
      if (this.state.mode === 'webgl') this._ensureLoop();
    };
    this._on(control.poolEl, 'pointerover', (event) => track(event.target));
    this._on(control.poolEl, 'focusin', (event) => track(event.target));
    this._on(control.poolEl, 'pointerleave', () => {
      if (!control.empty) return;
      control.pool.focus = 0.5;
      control.pool.focusY = 0.5;
      if (this.state.mode !== 'webgl') control.empty.focusDisplay = 0.5;
      control.empty.focusTarget = 0.5;
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
  }

  /* ---- Avatar — initials or image inside a circular pool with presence ---- */

  _normalizeAvatarLevel(raw) {
    const level = String(raw == null ? '' : raw).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(WF_AVATAR_FILL, level) ? level : 'offline';
  }

  _setupAvatar(control) {
    const el = control.el;
    const level = this._normalizeAvatarLevel(el.getAttribute('data-water-level'));
    control.avatar = { level: null, percent: 0 };
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyAvatarLevel(control, level, { initial: true });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (this.state.destroyed) return;
        const next = this._normalizeAvatarLevel(el.getAttribute('data-water-level'));
        this._applyAvatarLevel(control, next, { source: 'attribute' });
      });
      observer.observe(el, { attributes: true, attributeFilter: ['data-water-level'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _applyAvatarLevel(control, level, opts = {}) {
    const av = control.avatar;
    if (!av) return;
    const prev = av.level;
    av.level = level;
    av.percent = WF_AVATAR_FILL[level];
    if (control.el.getAttribute('data-water-level') !== level) control.el.setAttribute('data-water-level', level);
    control.el.setAttribute('data-water-state', level);
    control.poolEl.setAttribute('data-water-state', level);
    control.pool.zone = WF_AVATAR_ZONE[level] || 0;
    this._applyFillTarget(control, av.percent, { initial: !!opts.initial });
    if (!opts.initial && prev !== level) {
      control.current = 1;
      control.surgeDir = av.percent >= (WF_AVATAR_FILL[prev] || 0) ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.46, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: level,
        level,
        percent: av.percent,
        zone: control.pool.zone,
        source: opts.source || 'api',
      });
    }
  }

  _setAvatarLevel(control, level, opts = {}) {
    if (control.el.getAttribute('data-water-level') !== level) control.el.setAttribute('data-water-level', level);
    this._applyAvatarLevel(control, level, opts);
  }

  /* ---- Progress ring — a native progress drawn as a circular pool ---- */

  _setupProgressring(control) {
    const el = control.el;
    const tag = el.tagName;
    const role = (el.getAttribute('role') || '').toLowerCase();
    let valueEl = el.querySelector('.wf-progressring__value, [data-water-ring-value]');
    let generatedValue = false;
    if (!valueEl) {
      valueEl = document.createElement('span');
      valueEl.className = 'wf-progressring__value';
      valueEl.setAttribute('aria-hidden', 'true');
      valueEl.setAttribute('data-water-ui', '');
      control.poolEl.appendChild(valueEl);
      generatedValue = true;
    }
    if (tag !== 'PROGRESS' && role !== 'progressbar') el.setAttribute('role', 'progressbar');
    if (tag !== 'PROGRESS') {
      if (!el.hasAttribute('aria-valuemin')) el.setAttribute('aria-valuemin', '0');
      if (!el.hasAttribute('aria-valuemax')) el.setAttribute('aria-valuemax', '1');
    }
    control.progressring = { valueEl, generatedValue };
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._syncProgressringFromElement(control, { initial: true });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (!this.state.destroyed) this._syncProgressringFromElement(control, { external: true });
      });
      observer.observe(el, {
        attributes: true,
        attributeFilter: ['value', 'max', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax'],
      });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _syncProgressringFromElement(control, opts = {}) {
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
    const pct = Math.round(next.percent * 100);
    if (next.indeterminate) control.el.setAttribute('aria-valuetext', 'Loading');
    else control.el.setAttribute('aria-valuetext', `${pct}%`);
    if (control.progressring && control.progressring.valueEl) {
      control.progressring.valueEl.textContent = next.indeterminate ? '…' : `${pct}%`;
    }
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
          const angle = Math.PI * 2 * wfClamp(next.percent, 0.02, 0.98);
          const u = wfClamp(0.5 + Math.sin(angle) * 0.32, 0.1, 0.9);
          const v = wfClamp(0.5 - Math.cos(angle) * 0.32, 0.1, 0.9);
          const growing = next.percent >= prev.percent;
          pool.sim.stamp(u, v, {
            amp: growing ? -0.56 : 0.5,
            sigmaPx: 8,
            ring: 0.2,
            ringRadiusPx: 12,
            prevFactor: 0.7,
            poolW: rect.width,
            poolH: rect.height,
          });
          this.state.needsRender = true;
        }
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

  _setProgressRingValue(control, value) {
    const el = control.el;
    if (el.tagName === 'PROGRESS') {
      if (value === null) el.removeAttribute('value');
      else el.value = String(value);
    } else if (value === null) {
      el.removeAttribute('aria-valuenow');
    } else {
      el.setAttribute('aria-valuenow', String(value));
    }
    this._syncProgressringFromElement(control, { external: true });
  }

  /* ---- Data grid — an editable, selectable grid over the Table sort engine ---- */

  _setupDatagrid(control) {
    const table = control.el;
    const dg = (control.datagrid = {
      scrollerEl: null,
      tbodyEl: null,
      rows: [],
      rowOriginalOrder: [],
      headers: [],
      headerRow: null,
      headerRowOriginal: null,
      sortColumn: null,
      sortDirection: null,
      sortIndex: -1,
      activeRow: -1,
      activeCol: -1,
      selected: [],
      checkAllEl: null,
      editing: null,
      focusTarget: 0.5,
      focusDisplay: 0.5,
      cellStates: [],
      rowStates: [],
      checkStates: [],
      thStates: [],
      navCells: [],
    });
    const caption = table.querySelector('caption');
    const label =
      (caption && String(caption.textContent || '').trim()) ||
      (table.getAttribute('aria-label') || '').trim() ||
      'Data grid';
    const scroller = document.createElement('div');
    scroller.className = 'wf-table__scroller wf-datagrid__scroller';
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('tabindex', '0');
    scroller.setAttribute('aria-label', label);
    dg.scrollerEl = scroller;
    control.poolEl.appendChild(scroller);
    scroller.appendChild(table);
    dg.tbodyEl = table.tBodies && table.tBodies.length ? table.tBodies[0] : table.querySelector('tbody');
    dg.rows = dg.tbodyEl ? Array.from(dg.tbodyEl.rows || dg.tbodyEl.querySelectorAll('tr')) : [];
    dg.rowOriginalOrder = dg.rows.slice();
    dg.headers = Array.from(table.querySelectorAll('thead th'));
    dg.headerRow = table.querySelector('thead tr');
    dg.headerRowOriginal = captureAttrs(dg.headerRow, ['aria-rowindex']);
    dg.sortColumn = null;
    dg.sortDirection = null;
    dg.sortIndex = -1;
    dg.activeRow = -1;
    dg.activeCol = -1;
    dg.selected = [];
    dg.checkAllEl = table.querySelector('input[data-water-grid-select][data-water-grid-select-all], thead input[type="checkbox"]');
    dg.editing = null;
    dg.focusTarget = 0.5;
    dg.focusDisplay = 0.5;
    dg.cellStates = [];
    dg.rowStates = [];
    dg.checkStates = [];
    dg.thStates = [];
    table.setAttribute('role', 'grid');
    table.setAttribute('aria-multiselectable', 'true');
    control.fillTarget = WF_DATAGRID_FILL;
    control.fillDisplay = WF_DATAGRID_FILL;
    control.poolEl.style.setProperty('--wf-fill', WF_DATAGRID_FILL.toFixed(4));
    control.el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.fill = WF_DATAGRID_FILL;
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    for (const th of dg.headers) {
      const btn = th.querySelector('button[data-water-sort], button[type="button"], button');
      const sortable = !!(btn && (btn.hasAttribute('data-water-sort') || th.hasAttribute('data-water-sort')));
      th._wfSort = sortable ? btn : null;
      th._wfSortOriginal = captureAttrs(th, ['aria-sort', 'aria-colindex']);
      dg.thStates.push({ el: th, originalAttrs: th._wfSortOriginal });
      if (sortable && !th.hasAttribute('aria-sort')) th.setAttribute('aria-sort', 'none');
    }
    for (const row of dg.rows) {
      dg.rowStates.push({ el: row, originalAttrs: captureAttrs(row, ['aria-selected', 'aria-rowindex']) });
      const cells = Array.from(row.cells || row.querySelectorAll('td, th'));
      for (const cell of cells) {
        const isSelect = cell.classList.contains('wf-datagrid__select') || !!cell.querySelector('input[data-water-grid-select]');
        const editable = cell.hasAttribute('contenteditable') || cell.hasAttribute('data-water-editable');
        dg.cellStates.push({
          el: cell,
          row,
          isSelect,
          editable,
          originalAttrs: captureAttrs(cell, ['tabindex', 'aria-colindex']),
        });
      }
    }
    const boxes = Array.from(table.querySelectorAll('input[data-water-grid-select]'));
    for (const box of boxes) {
      dg.checkStates.push({
        el: box,
        checked: !!box.checked,
        indeterminate: !!box.indeterminate,
        originalAttrs: captureAttrs(box, ['tabindex', 'aria-checked']),
      });
      box.setAttribute('tabindex', '-1');
    }
    dg.navCells = dg.cellStates.filter((c) => !c.isSelect);
    this._syncDatagridAria(control);
    if (dg.navCells.length) {
      this._setDatagridActiveCell(control, 0, 0, { initial: true });
    }
    this._on(scroller, 'change', (event) => {
      if (this.state.destroyed) return;
      const box = event.target && event.target.closest ? event.target.closest('input[data-water-grid-select]') : null;
      if (!box || !table.contains(box)) return;
      if (box === dg.checkAllEl) {
        const on = !!box.checked;
        for (const rowBox of dg.rows) {
          const rbox = rowBox.querySelector('input[data-water-grid-select]');
          if (rbox && rbox !== dg.checkAllEl) rbox.checked = on;
        }
        this._syncDatagridSelection(control, { source: 'select-all' });
      } else {
        this._syncDatagridSelection(control, { source: 'checkbox' });
      }
    });
    this._on(table, 'click', (event) => {
      if (this.state.destroyed) return;
      const btn = event.target && event.target.closest ? event.target.closest('button[data-water-sort], thead button[type="button"]') : null;
      if (btn && table.contains(btn)) {
        this._toggleDatagridSort(control, btn);
        return;
      }
      const cell = event.target && event.target.closest ? event.target.closest('td, th') : null;
      if (!cell || !table.contains(cell)) return;
      const state = dg.cellStates.find((cs) => cs.el === cell);
      if (state && !state.isSelect) this._setDatagridActiveCellByEl(control, cell, { source: 'pointer' });
    });
    this._on(table, 'pointerover', (event) => {
      if (this.state.destroyed) return;
      const cell = event.target && event.target.closest ? event.target.closest('td') : null;
      if (!cell || !dg.tbodyEl || !dg.tbodyEl.contains(cell)) return;
      const state = dg.cellStates.find((cs) => cs.el === cell);
      if (state && !state.isSelect) this._trackPoolRow(control, dg, cell);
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
        const cell = target.closest('td');
        if (cell && dg.tbodyEl && dg.tbodyEl.contains(cell)) {
          const state = dg.cellStates.find((cs) => cs.el === cell);
          if (state && !state.isSelect) this._setDatagridActiveCellByEl(control, cell, { source: 'focus' });
          if (state && state.editable) {
            dg.editing = { cell, startValue: String(cell.textContent || '').trim(), original: String(cell.textContent || '') };
          }
        }
      }
    });
    this._on(table, 'focusout', (event) => {
      if (this.state.destroyed) return;
      const cell = event.target && event.target.closest ? event.target.closest('[contenteditable="true"], [data-water-editable]') : null;
      if (!cell) return;
      this._commitDatagridEdit(control, cell);
    });
    this._on(scroller, 'keydown', (event) => this._onDatagridKeydown(control, event));
  }

  _syncDatagridAria(control) {
    const dg = control.datagrid;
    const table = control.el;
    const colCount = dg.headers.length || (dg.rows[0] && dg.rows[0].cells ? dg.rows[0].cells.length : 0);
    table.setAttribute('aria-rowcount', String(dg.rows.length + 1));
    table.setAttribute('aria-colcount', String(colCount));
    let col = 1;
    for (const th of dg.headers) {
      th.setAttribute('aria-colindex', String(col));
      col += 1;
    }
    if (dg.headerRow) dg.headerRow.setAttribute('aria-rowindex', '1');
    dg.rows.forEach((row, i) => {
      row.setAttribute('aria-rowindex', String(i + 2));
      const cells = Array.from(row.cells || row.querySelectorAll('td, th'));
      cells.forEach((cell, c) => cell.setAttribute('aria-colindex', String(c + 1)));
    });
  }

  _syncDatagridSelection(control, opts = {}) {
    const dg = control.datagrid;
    const selected = [];
    dg.rows.forEach((row, i) => {
      const box = row.querySelector('input[data-water-grid-select]');
      const on = !!(box && box.checked);
      if (on) selected.push(i);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    dg.selected = selected;
    if (dg.checkAllEl) {
      dg.checkAllEl.checked = dg.rows.length > 0 && selected.length === dg.rows.length;
      dg.checkAllEl.indeterminate = selected.length > 0 && selected.length < dg.rows.length;
    }
    const all = dg.rows.length > 0 && selected.length === dg.rows.length;
    const state = dg.sortDirection ? 'sorted' : selected.length ? 'selected' : 'ready';
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    if (!opts.initial) {
      control.current = Math.max(control.current, 0.62);
      control.surgeDir = 1;
      control.pool.flowPhase += 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.44, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      this._announce(`${selected.length} of ${dg.rows.length} rows selected.`);
      dispatchWaterEvent(control.el, 'waterflow:selection', {
        selected: selected.slice(),
        count: selected.length,
        all,
        some: selected.length > 0 && !all,
        source: opts.source || 'user',
      });
    }
  }

  _setDatagridSelectionByApi(control, state) {
    const dg = control.datagrid;
    if (!dg) return;
    let indices = [];
    if (state === null || state === 'none' || state === undefined) {
      indices = [];
    } else if (Array.isArray(state)) {
      for (const item of state) {
        if (item && item.nodeType === 1) {
          const idx = dg.rows.indexOf(item.closest ? item.closest('tr') : item);
          if (idx >= 0) indices.push(idx);
        } else if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && item < dg.rows.length) {
          indices.push(item);
        } else {
          throw new Error('Waterflow.setState: datagrid selection must be an array of row indices or row elements');
        }
      }
    } else {
      throw new Error('Waterflow.setState: datagrid selection must be an array of row indices, row elements or "none"');
    }
    const set = new Set(indices);
    dg.rows.forEach((row, i) => {
      const box = row.querySelector('input[data-water-grid-select]');
      if (box) box.checked = set.has(i);
    });
    this._syncDatagridSelection(control, { source: 'api' });
  }

  _setDatagridActiveCellByEl(control, cell, opts = {}) {
    const dg = control.datagrid;
    const row = cell.closest('tr');
    const rowIndex = dg.rows.indexOf(row);
    const navIndex = dg.navCells.findIndex((cs) => cs.el === cell);
    if (rowIndex < 0 || navIndex < 0) return;
    const rowCells = Array.from(row.cells || row.querySelectorAll('td, th')).filter((c) => {
      const st = dg.cellStates.find((cs) => cs.el === c);
      return st && !st.isSelect;
    });
    const colIndex = rowCells.indexOf(cell);
    if (colIndex < 0) return;
    dg.activeRow = rowIndex;
    dg.activeCol = colIndex;
    for (const cs of dg.navCells) {
      if (cs.el === cell) cs.el.setAttribute('tabindex', '0');
      else cs.el.setAttribute('tabindex', '-1');
    }
    this._trackPoolRow(control, dg, cell, opts);
  }

  _setDatagridActiveCell(control, rowIndex, navColIndex, opts = {}) {
    const dg = control.datagrid;
    if (!dg.navCells.length) return;
    const rowCount = dg.rows.length;
    if (rowCount === 0) return;
    const r = wfClamp(rowIndex, 0, rowCount - 1);
    const row = dg.rows[r];
    const cells = Array.from(row.cells || row.querySelectorAll('td, th')).filter((cell) => {
      const st = dg.cellStates.find((cs) => cs.el === cell);
      return st && !st.isSelect;
    });
    if (!cells.length) return;
    const c = wfClamp(navColIndex, 0, cells.length - 1);
    const cell = cells[c];
    dg.activeRow = r;
    dg.activeCol = c;
    for (const cs of dg.navCells) {
      if (cs.el === cell) cs.el.setAttribute('tabindex', '0');
      else cs.el.setAttribute('tabindex', '-1');
    }
    this._trackPoolRow(control, dg, cell, opts);
    if (opts.focusCell) {
      try {
        cell.focus({ preventScroll: true });
      } catch {
        /* focus is best effort */
      }
    }
  }

  _onDatagridKeydown(control, event) {
    const dg = control.datagrid;
    if (!dg || !dg.rows.length) return;
    const target = event.target;
    const inEditable = !!(target && target.closest && target.closest('[contenteditable="true"], [data-water-editable]'));
    if (inEditable && dg.editing) {
      if (event.key === 'Enter' && !event.shiftKey && target.isContentEditable) {
        event.preventDefault();
        try {
          target.blur();
        } catch {
          /* ignore */
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        if (dg.editing) target.textContent = dg.editing.original;
        dg.editing = null;
        try {
          target.blur();
        } catch {
          /* ignore */
        }
        return;
      }
      // Other keys fall through: grid navigation keys (arrows, Home/End, Page,
      // Space) move cells or toggle selection, while printable keys stay native
      // so the focused cell edits on focus until Enter commits or Escape restores.
    }
    const cell = target && target.closest ? target.closest('td') : null;
    if (cell) {
      const st = dg.cellStates.find((cs) => cs.el === cell);
      if (st && !st.isSelect) {
        const r = dg.rows.indexOf(cell.closest('tr'));
        const rowCells = Array.from(cell.closest('tr').cells || []).filter((c) => {
          const s = dg.cellStates.find((cs) => cs.el === c);
          return s && !s.isSelect;
        });
        dg.activeRow = r;
        dg.activeCol = rowCells.indexOf(cell);
      }
    }
    if (event.key === ' ' || event.key === 'Spacebar') {
      const cellNow = target && target.closest ? target.closest('td') : null;
      const rowEl = cellNow ? cellNow.closest('tr') : null;
      const rIdx = rowEl ? dg.rows.indexOf(rowEl) : -1;
      if (rIdx >= 0) {
        const box = rowEl.querySelector('input[data-water-grid-select]');
        if (box) {
          event.preventDefault();
          box.checked = !box.checked;
          this._syncDatagridSelection(control, { source: 'keyboard' });
        }
      }
      return;
    }
    if (dg.activeRow < 0 || dg.activeCol < 0) return;
    const rowCells = (r) => Array.from(dg.rows[r].cells || []).filter((c) => {
      const s = dg.cellStates.find((cs) => cs.el === c);
      return s && !s.isSelect;
    });
    const rows = dg.rows.length;
    const cols = rowCells(dg.activeRow).length;
    if (!cols) return;
    let r = dg.activeRow;
    let c = dg.activeCol;
    let handled = true;
    if (event.key === 'ArrowDown') r = Math.min(rows - 1, r + 1);
    else if (event.key === 'ArrowUp') r = Math.max(0, r - 1);
    else if (event.key === 'ArrowRight') c = Math.min(cols - 1, c + 1);
    else if (event.key === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (event.key === 'Home') {
      if (event.ctrlKey) r = 0;
      c = 0;
    } else if (event.key === 'End') {
      if (event.ctrlKey) r = rows - 1;
      c = cols - 1;
    } else if (event.key === 'PageDown') r = Math.min(rows - 1, r + 6);
    else if (event.key === 'PageUp') r = Math.max(0, r - 6);
    else handled = false;
    if (!handled) return;
    event.preventDefault();
    const nextCols = rowCells(r).length;
    c = Math.min(c, nextCols - 1);
    this._setDatagridActiveCell(control, r, c, { focusCell: true });
  }

  _commitDatagridEdit(control, cell) {
    const dg = control.datagrid;
    if (!dg) return;
    const row = cell.closest('tr');
    const rowIndex = dg.rows.indexOf(row);
    const cellIndex = row ? Array.from(row.cells || []).indexOf(cell) : -1;
    if (rowIndex < 0 || cellIndex < 0) return;
    const value = String(cell.textContent || '').trim();
    const start = dg.editing ? dg.editing.startValue : value;
    dg.editing = null;
    if (value === start) return;
    const th = dg.headers[cellIndex];
    const columnLabel = th ? String(th.textContent || '').replace(/\s+/g, ' ').trim() : `Column ${cellIndex + 1}`;
    control.current = Math.max(control.current, 0.56);
    control.pool.flowPhase += 0.7;
    if (this.state.mode === 'webgl') {
      this._stampControlCenter(control, -0.4, 8);
      this.state.needsRender = true;
      this._ensureLoop();
    }
    this._announce(`Edited ${columnLabel} in row ${rowIndex + 1}: ${value}.`);
    dispatchWaterEvent(control.el, 'waterflow:edit', {
      row: rowIndex,
      column: columnLabel,
      columnLabel,
      value,
      value_previous: start,
      rowIndex,
      colIndex: cellIndex,
      source: 'edit',
    });
  }

  _toggleDatagridSort(control, btn) {
    const dg = control.datagrid;
    const th = btn.closest('th');
    if (!th) return;
    const ths = dg.headers;
    const colIndex = ths.indexOf(th);
    if (colIndex < 0) return;
    const type = (btn.getAttribute('data-water-sort') || th.getAttribute('data-water-sort') || 'text').toLowerCase();
    const prev = th.getAttribute('aria-sort');
    const next = prev === 'ascending' ? 'descending' : 'ascending';
    for (const other of ths) {
      if (!other._wfSort) continue;
      other.setAttribute('aria-sort', other === th ? next : 'none');
    }
    const rows = dg.rows.slice();
    const origIndex = new Map(dg.rowOriginalOrder.map((row, i) => [row, i]));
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
    if (dg.tbodyEl) {
      for (const row of sorted) dg.tbodyEl.appendChild(row);
    }
    dg.rows = Array.from(dg.tbodyEl ? dg.tbodyEl.rows || dg.tbodyEl.querySelectorAll('tr') : sorted);
    dg.sortColumn = String(btn.textContent || th.textContent || '').trim() || `Column ${colIndex + 1}`;
    dg.sortDirection = next;
    dg.sortIndex = colIndex;
    this._syncDatagridAria(control);
    this._syncDatagridSelection(control, { source: 'sort', initial: true });
    if (dg.navCells.length) this._setDatagridActiveCell(control, 0, 0, { initial: true });
    control.el.setAttribute('data-water-state', 'sorted');
    control.poolEl.setAttribute('data-water-state', 'sorted');
    this._announce(`Sorted by ${dg.sortColumn}, ${next}.`);
    this._stampTableSortButton(control, btn, 0.95);
    dispatchWaterEvent(control.el, 'waterflow:sort', {
      column: dg.sortColumn,
      index: colIndex,
      direction: next,
      rows: sorted.length,
    });
  }

  /* ---- Accordion — a multi-open disclosure group ---- */

  _setupAccordion(control) {
    const el = control.el;
    const expanded = el.getAttribute('aria-expanded') === 'true';
    control.disclosurePanels = [];
    this._syncDisclosurePanels(control);
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyAccordionState(control, expanded, { initial: true });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      this._setAccordionExpanded(control, !control.expanded, { source: 'click' });
    });
    this._on(el, 'keydown', (event) => {
      if (this.state.destroyed) return;
      const key = event.key;
      if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
      const group = el.closest('.wf-accordion, [data-water-accordion-group]') || el.parentElement;
      if (!group) return;
      const headers = Array.from(group.querySelectorAll('button[data-water]')).filter(
        (btn) => (btn.getAttribute('data-water') || '').trim().toLowerCase() === 'accordion'
      );
      if (headers.length < 2) return;
      const idx = headers.indexOf(el);
      if (idx < 0) return;
      let next = idx;
      if (key === 'ArrowDown') next = (idx + 1) % headers.length;
      else if (key === 'ArrowUp') next = (idx - 1 + headers.length) % headers.length;
      else if (key === 'Home') next = 0;
      else next = headers.length - 1;
      if (next === idx) return;
      event.preventDefault();
      headers[next].focus();
    });
    this._on(control.poolEl, 'pointerover', (event) => {
      if (this.state.destroyed) return;
      const node = event.target && event.target.closest ? event.target.closest('button[data-water]') : null;
      if (node !== el) return;
      this._trackPoolRow(control, control.accordionState, el);
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    this._on(el, 'focus', () => {
      if (this.state.destroyed) return;
      this._trackPoolRow(control, control.accordionState, el);
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    control.accordionState = { focusTarget: 0.5, focusDisplay: 0.5 };
    const observer = new MutationObserver(() => {
      if (this.state.destroyed) return;
      const added = this._syncDisclosurePanels(control);
      const next = el.getAttribute('aria-expanded') === 'true';
      if (next !== control.expanded) {
        this._setAccordionExpanded(control, next, { source: 'attribute' });
        return;
      }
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

  _applyAccordionState(control, expanded, opts = {}) {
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
    control.fillTarget = expanded ? WF_ACCORDION_FILL.open : WF_ACCORDION_FILL.closed;
    control.poolEl.style.setProperty('--wf-fill', control.fillTarget.toFixed(4));
    if (opts.initial || this.state.mode !== 'webgl') {
      control.fillDisplay = control.fillTarget;
      control.pool.fill = control.fillTarget;
    }
  }

  _setAccordionExpanded(control, next, opts = {}) {
    const expanded = !!next;
    if (expanded === control.expanded) return false;
    this._syncDisclosurePanels(control);
    this._applyAccordionState(control, expanded, {});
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
    const first = control.disclosurePanels[0];
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: expanded ? 'open' : 'closed',
      expanded,
      triggerId: control.el.id || null,
      panelId: first && first.el ? first.el.id || null : null,
      percent: control.fillTarget,
      source: opts.source || 'api',
    });
    return true;
  }

  /* ---- List — interactive rows inside one water pool ---- */

  _setupList(control) {
    const el = control.el;
    const rowEls = Array.from(el.querySelectorAll('.wf-list__row, [data-water-row]')).filter((node) => {
      const tag = node.tagName;
      return tag === 'A' || tag === 'BUTTON' || node.getAttribute('role') === 'button' || node.getAttribute('role') === 'link';
    });
    const rows = rowEls.map((rowEl) => {
      const titleEl = rowEl.querySelector('.wf-list__title');
      return {
        el: rowEl,
        itemEl: rowEl.closest('li') || rowEl.parentElement,
        href: rowEl.tagName === 'A' ? rowEl.getAttribute('href') : null,
        label: String((titleEl || rowEl).textContent || '').replace(/\s+/g, ' ').trim(),
        originalAttrs: captureAttrs(rowEl, ['aria-current', 'aria-pressed', 'data-water-selected', 'tabindex']),
      };
    });
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-list__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    let ribbonEl = null;
    if (control.kind === 'streamlist') {
      ribbonEl = document.createElement('span');
      ribbonEl.className = 'wf-streamlist__ribbon';
      ribbonEl.setAttribute('aria-hidden', 'true');
      ribbonEl.setAttribute('data-water-ui', '');
      control.poolEl.appendChild(ribbonEl);
    }
    let selected = rows.findIndex(
      (r) =>
        ['true', 'page', 'location'].includes(r.el.getAttribute('aria-current') || '') ||
        r.el.getAttribute('aria-pressed') === 'true' ||
        r.el.hasAttribute('data-water-selected')
    );
    control.list = {
      rows,
      selected,
      activeRow: selected >= 0 ? selected : -1,
      lensEl,
      ribbonEl,
      focusTarget: 0.5,
      focusDisplay: 0.5,
      focus: 0.5,
    };
    el.setAttribute('data-water-state', selected >= 0 ? 'selected' : 'ready');
    control.poolEl.setAttribute('data-water-state', selected >= 0 ? 'selected' : 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, wfListFill(control.kind), { initial: true });
    if (selected >= 0) this._paintListSelection(control, { initial: true });
    this._on(el, 'pointerover', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-list__row, [data-water-row]') : null;
      const idx = rows.findIndex((r) => r.el === row);
      if (idx < 0) return;
      control.list.activeRow = idx;
      this._trackPoolRow(control, control.list, row, { lensEl });
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    this._on(el, 'focusin', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-list__row, [data-water-row]') : null;
      const idx = rows.findIndex((r) => r.el === row);
      if (idx < 0) return;
      control.list.activeRow = idx;
      this._trackPoolRow(control, control.list, row, { lensEl });
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    this._on(el, 'click', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-list__row, [data-water-row]') : null;
      const idx = rows.findIndex((r) => r.el === row);
      if (idx < 0) return;
      this._selectListRow(control, idx, { source: 'click' });
    });
    this._on(el, 'keydown', (event) => {
      if (this.state.destroyed) return;
      const key = event.key;
      if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
      if (!rows.length) return;
      const cur = rows.findIndex((r) => r.el === document.activeElement || r.el.contains(document.activeElement));
      const idx = cur >= 0 ? cur : control.list.activeRow;
      let next = idx;
      if (key === 'ArrowDown') next = idx < 0 ? 0 : (idx + 1) % rows.length;
      else if (key === 'ArrowUp') next = idx < 0 ? rows.length - 1 : (idx - 1 + rows.length) % rows.length;
      else if (key === 'Home') next = 0;
      else next = rows.length - 1;
      event.preventDefault();
      control.list.activeRow = next;
      this._trackPoolRow(control, control.list, rows[next].el, { lensEl });
      try {
        rows[next].el.focus();
      } catch {
        /* focus is best effort */
      }
    });
  }

  _paintListSelection(control, opts = {}) {
    const li = control.list;
    if (!li) return;
    li.rows.forEach((row, i) => {
      const on = i === li.selected;
      if (row.el.tagName === 'A') {
        if (on) row.el.setAttribute('aria-current', 'true');
        else if (row.originalAttrs && row.originalAttrs['aria-current'] && !on) row.el.removeAttribute('aria-current');
        else if (!on) row.el.removeAttribute('aria-current');
      } else {
        row.el.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (on) row.el.setAttribute('data-water-selected', '');
      else row.el.removeAttribute('data-water-selected');
    });
    const has = li.selected >= 0;
    control.el.setAttribute('data-water-state', has ? 'selected' : 'ready');
    control.poolEl.setAttribute('data-water-state', has ? 'selected' : 'ready');
    if (has && li.rows[li.selected]) {
      this._trackPoolRow(control, li, li.rows[li.selected].el, { lensEl: li.lensEl, force: !opts.initial });
      if (!opts.initial) this._lensPulse(control, control.focus, li.focusTarget, { dir: 1, amp: -0.42 });
    }
  }

  _selectListRow(control, index, opts = {}) {
    const li = control.list;
    if (!li) return;
    if (!Number.isInteger(index) || index < 0 || index >= li.rows.length) {
      throw new Error(`Waterflow.setState: list index must be an integer from 0 to ${Math.max(0, li.rows.length - 1)}`);
    }
    const prev = li.selected;
    li.selected = index;
    li.activeRow = index;
    this._paintListSelection(control);
    if (opts.initial) return;
    const row = li.rows[index];
    if (!opts.silent) {
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'selected',
        index,
        value: row.el.getAttribute('data-water-value') || row.label,
        href: row.href,
        label: row.label,
        selected: true,
        previous: prev,
        percent: wfListFill(control.kind),
        source: opts.source || 'api',
      });
    }
  }

  _setListByApi(control, state) {
    const li = control.list;
    if (!li) return;
    if (state === null || state === undefined || state === 'none') {
      li.selected = -1;
      li.activeRow = -1;
      this._paintListSelection(control, { initial: true });
      li.lensEl.removeAttribute('data-water-on');
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'cleared',
        index: -1,
        value: null,
        href: null,
        label: null,
        selected: false,
        percent: wfListFill(control.kind),
        source: 'api',
      });
      return;
    }
    let index = -1;
    if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 0 && state < li.rows.length) index = state;
    } else if (state && typeof state === 'object' && state.nodeType === 1) {
      index = li.rows.findIndex((r) => r.el === state || r.itemEl === state || r.el.contains(state));
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (s) {
        index = li.rows.findIndex(
          (r) =>
            r.el.getAttribute('data-water-value') === s ||
            (r.href && r.href === s) ||
            (r.el.id && r.el.id === s) ||
            r.label.toLowerCase() === s.toLowerCase()
        );
      }
    }
    if (index < 0) {
      throw new Error('Waterflow.setState: list state must be a row index, value, label, href, element or null');
    }
    this._selectListRow(control, index, { source: 'api' });
  }

  /* ---- Timeline — ordered events along a vertical water channel ---- */

  _setupTimeline(control) {
    const el = control.el;
    const rowEls = Array.from(el.querySelectorAll('.wf-timeline__event, li'));
    const rows = rowEls.map((rowEl) => ({
      el: rowEl,
      timeEl: rowEl.querySelector('time'),
      link: rowEl.querySelector('a[href]'),
      originalAttrs: captureAttrs(rowEl, ['data-water-revealed']),
      originalStyle: rowEl.getAttribute('style'),
      label: String(rowEl.textContent || '').replace(/\s+/g, ' ').trim(),
    }));
    const lensEl = document.createElement('span');
    lensEl.className = 'wf-timeline__lens';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(lensEl);
    const revealedFlags = rows.map(
      (r) => r.el.getAttribute('data-water-revealed') === 'true' || r.el.classList.contains('wf-timeline__event--revealed')
    );
    const tl = (control.timeline = {
      rows,
      flags: revealedFlags,
      revealedCount: 0,
      activeRow: -1,
      lensEl,
      focusTarget: 0.5,
      focusDisplay: 0.5,
      percent: WF_TIMELINE_FILL.base,
      observer: null,
    });
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    for (let i = 0; i < rows.length; i += 1) this._paintTimelineRow(control, i, revealedFlags[i]);
    this._syncTimelineFill(control, { initial: true });
    this._on(el, 'pointerover', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-timeline__event, li') : null;
      const idx = rows.findIndex((r) => r.el === row);
      if (idx < 0) return;
      tl.activeRow = idx;
      this._trackPoolRow(control, tl, row, { lensEl });
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    this._on(el, 'focusin', (event) => {
      if (this.state.destroyed) return;
      const row = event.target && event.target.closest ? event.target.closest('.wf-timeline__event, li') : null;
      const idx = rows.findIndex((r) => r.el === row);
      if (idx < 0) return;
      tl.activeRow = idx;
      this._trackPoolRow(control, tl, row, { lensEl });
      if (this.state.mode === 'webgl') this._ensureLoop();
    });
    this._on(el, 'keydown', (event) => {
      if (this.state.destroyed) return;
      const key = event.key;
      if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
      const rowsWithLinks = rows.filter((r) => r.link);
      if (!rowsWithLinks.length) return;
      const cur = rowsWithLinks.findIndex((r) => r.link === document.activeElement);
      if (cur < 0) return;
      let next = cur;
      if (key === 'ArrowDown') next = (cur + 1) % rowsWithLinks.length;
      else if (key === 'ArrowUp') next = (cur - 1 + rowsWithLinks.length) % rowsWithLinks.length;
      else if (key === 'Home') next = 0;
      else next = rowsWithLinks.length - 1;
      if (next === cur) return;
      event.preventDefault();
      try {
        rowsWithLinks[next].link.focus();
      } catch {
        /* focus is best effort */
      }
    });
    if (typeof IntersectionObserver === 'function' && rows.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (this.state.destroyed) return;
          const t = control.timeline;
          if (!t || !t.rows.length) return;
          let any = false;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const idx = t.rows.findIndex((r) => r.el === entry.target);
            if (idx < 0 || t.flags[idx]) continue;
            this._revealTimelineRow(control, idx, { source: 'observer', quiet: !any });
            any = true;
          }
          if (any) {
            this._syncTimelineFill(control);
            dispatchWaterEvent(control.el, 'waterflow:state', {
              state: 'revealed',
              index: -1,
              revealedCount: t.revealedCount,
              total: t.rows.length,
              percent: t.percent,
              source: 'observer',
            });
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: [0, 0.2, 0.6] }
      );
      for (const row of rows) observer.observe(row.el);
      this._extraObservers.push(observer);
      this.state.observers += 1;
      tl.observer = observer;
    } else {
      for (let i = 0; i < rows.length; i += 1) this._revealTimelineRow(control, i, { source: 'initial' });
      this._syncTimelineFill(control, { initial: true });
    }
  }

  _paintTimelineRow(control, index, revealed) {
    const tl = control.timeline;
    const row = tl && tl.rows[index];
    if (!row) return;
    if (revealed) row.el.setAttribute('data-water-revealed', 'true');
    else row.el.removeAttribute('data-water-revealed');
    row.el.style.setProperty('--wf-event-fill', revealed ? '1' : '0');
    tl.flags[index] = !!revealed;
  }

  _revealTimelineRow(control, index, opts = {}) {
    const tl = control.timeline;
    if (!tl || !tl.rows[index]) return;
    if (tl.flags[index] && !opts.force) return;
    this._paintTimelineRow(control, index, true);
    if (!opts.quiet) {
      control.current = Math.max(control.current, 0.5);
      control.pool.flowPhase += 0.7;
      if (this.state.mode === 'webgl') {
        const poolRect = control.poolEl.getBoundingClientRect();
        const rect = tl.rows[index].el.getBoundingClientRect();
        if (poolRect.width > 10 && poolRect.height > 10 && rect.height > 0) {
          const u = 0.24;
          const v = wfClamp((rect.top + rect.height / 2 - poolRect.top) / poolRect.height, 0.06, 0.94);
          control.pool.sim.stamp(u, v, {
            amp: -0.42,
            sigmaPx: 9,
            ring: 0.18,
            ringRadiusPx: 14,
            prevFactor: 0.62,
            poolW: poolRect.width,
            poolH: poolRect.height,
          });
          this.state.needsRender = true;
          this._ensureLoop();
        }
      }
    }
  }

  _syncTimelineFill(control, opts = {}) {
    const tl = control.timeline;
    if (!tl) return;
    const total = tl.rows.length;
    let count = 0;
    for (const flag of tl.flags) if (flag) count += 1;
    tl.revealedCount = count;
    const frac = total ? count / total : 0;
    tl.percent = WF_TIMELINE_FILL.base + WF_TIMELINE_FILL.span * frac;
    this._applyFillTarget(control, tl.percent, { initial: !!opts.initial });
    control.el.setAttribute('data-water-state', count > 0 ? 'revealed' : 'ready');
    control.poolEl.setAttribute('data-water-state', count > 0 ? 'revealed' : 'ready');
  }

  _setTimelineByApi(control, state) {
    const tl = control.timeline;
    if (!tl) return;
    const total = tl.rows.length;
    let n = -1;
    if (state === 'all') n = total;
    else if (state === 'none') n = 0;
    else if (typeof state === 'number' && Number.isInteger(state) && state >= 0 && state <= total) n = state;
    if (n < 0) {
      throw new Error('Waterflow.setState: timeline state must be a revealed count, "all" or "none"');
    }
    const prev = tl.revealedCount;
    for (let i = 0; i < total; i += 1) this._paintTimelineRow(control, i, i < n);
    this._syncTimelineFill(control);
    if (n !== prev) {
      const dir = n >= prev ? 1 : -1;
      control.surgeDir = dir;
      this._lensPulse(control, 0.24, 0.5, { dir, amp: -0.4 });
    }
    dispatchWaterEvent(control.el, 'waterflow:state', {
      state: 'revealed',
      index: n > 0 ? n - 1 : -1,
      revealedCount: n,
      total,
      percent: tl.percent,
      source: 'api',
    });
  }

  /* ---- Stat tile — a KPI pool with value, delta and sparkline ---- */

  _normalizeStatLevel(raw) {
    const level = String(raw == null ? '' : raw).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(WF_STAT_FILL, level) ? level : 'neutral';
  }

  _deriveStatLevel(el) {
    const authored = el.getAttribute('data-water-level');
    if (authored !== null && String(authored).trim() !== '') return this._normalizeStatLevel(authored);
    const delta = el.querySelector('.wf-stat__delta, [data-water-delta]');
    const text = delta ? String(delta.textContent || '').trim() : '';
    if (/^[+\u2191\u25b2]/.test(text)) return 'positive';
    if (/^[-\u2212\u2193\u25bc]/.test(text)) return 'negative';
    return 'neutral';
  }

  _setupStat(control) {
    const el = control.el;
    const level = this._deriveStatLevel(el);
    control.stat = { level: null, percent: 0, zone: 0 };
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyStatLevel(control, level, { initial: true });
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        if (this.state.destroyed) return;
        const next = this._normalizeStatLevel(el.getAttribute('data-water-level'));
        this._applyStatLevel(control, next, { source: 'attribute' });
      });
      observer.observe(el, { attributes: true, attributeFilter: ['data-water-level'] });
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _applyStatLevel(control, level, opts = {}) {
    const st = control.stat;
    if (!st) return;
    const prev = st.level;
    st.level = level;
    st.percent = WF_STAT_FILL[level];
    st.zone = WF_STAT_ZONE[level] || 0;
    if (control.el.getAttribute('data-water-level') !== level) control.el.setAttribute('data-water-level', level);
    control.el.setAttribute('data-water-state', level);
    control.poolEl.setAttribute('data-water-state', level);
    control.pool.zone = st.zone;
    this._applyFillTarget(control, st.percent, { initial: !!opts.initial });
    if (!opts.initial && prev !== level) {
      control.current = 1;
      control.surgeDir = st.percent >= (WF_STAT_FILL[prev] || 0) ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 1.1;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.46, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: level,
        level,
        percent: st.percent,
        zone: st.zone,
        source: opts.source || 'api',
      });
    }
  }

  _setStatLevel(control, level, opts = {}) {
    if (control.el.getAttribute('data-water-level') !== level) control.el.setAttribute('data-water-level', level);
    this._applyStatLevel(control, level, opts);
  }

  /* ---- Sparkline — a display-only SVG chart in a still pool ---- */

  _setupSparkline(control) {
    const el = control.el;
    const chart = el.querySelector('.wf-sparkline__chart, svg');
    let points = 0;
    if (chart) {
      const line = chart.querySelector('polyline, path');
      if (line) {
        if (line.tagName.toLowerCase() === 'polyline') {
          const raw = (line.getAttribute('points') || '').trim();
          points = raw ? raw.split(/\s+/).filter((pair) => pair.indexOf(',') > 0).length : 0;
        } else {
          const d = (line.getAttribute('d') || '').trim();
          const marks = d.match(/[ML]/g);
          points = marks ? marks.length : d ? 2 : 0;
        }
      }
    }
    if (!points) points = 2;
    control.sparkline = { points, percent: WF_SPARKLINE_FILL };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_SPARKLINE_FILL, { initial: true });
  }

  /* ---- Code block — focusable scroller, generated copy button ---- */

  _setupCodeblock(control) {
    const el = control.el;
    const pre = el.querySelector('pre');
    const code = pre ? pre.querySelector('code') || pre : null;
    const scroller = document.createElement('div');
    scroller.className = 'wf-codeblock__scroller';
    scroller.setAttribute('data-water-ui', '');
    scroller.setAttribute('tabindex', '0');
    scroller.setAttribute('role', 'region');
    const caption = el.querySelector('.wf-codeblock__caption, figcaption');
    const baseLabel = String(el.getAttribute('aria-label') || (caption ? caption.textContent : '') || 'Code sample')
      .replace(/\s+/g, ' ')
      .trim();
    scroller.setAttribute('aria-label', `${baseLabel || 'Code sample'} — scrollable code`);
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'wf-codeblock__copy';
    copyBtn.setAttribute('data-water-ui', '');
    copyBtn.setAttribute('data-water-copy', '');
    copyBtn.setAttribute('aria-label', 'Copy code');
    copyBtn.textContent = 'Copy';
    const text = code ? String(code.textContent || '') : '';
    const lines = text ? text.split('\n').length : 1;
    let originalCodeHtml = null;
    if (code && el.hasAttribute('data-water-numbers')) {
      originalCodeHtml = code.innerHTML;
      const rows = text.split('\n');
      code.innerHTML = rows.map((row) => `<span class="wf-codeblock__line">${wfEscapeHtml(row || ' ')}</span>`).join('\n');
    }
    if (pre) {
      pre.parentNode.insertBefore(scroller, pre);
      scroller.appendChild(pre);
    }
    el.appendChild(copyBtn);
    control.codeblock = {
      lines,
      copied: false,
      percent: WF_CODEBLOCK_FILL,
      scroller,
      copyBtn,
      pre,
      code,
      originalCodeHtml,
      copyTimer: 0,
    };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_CODEBLOCK_FILL, { initial: true });
    this._on(copyBtn, 'click', () => this._copyCodeblock(control));
  }

  _copyCodeblock(control) {
    const cb = control.codeblock;
    if (!cb) return;
    const text = cb.code ? String(cb.code.textContent || '') : '';
    const done = () => {
      if (this.state.destroyed || control.codeblock !== cb) return;
      cb.copied = true;
      cb.copyBtn.textContent = 'Copied';
      cb.copyBtn.setAttribute('aria-label', 'Code copied');
      cb.copyBtn.setAttribute('data-water-copied', 'true');
      control.el.setAttribute('data-water-copied', 'true');
      if (cb.copyTimer) window.clearTimeout(cb.copyTimer);
      cb.copyTimer = window.setTimeout(() => {
        cb.copyTimer = 0;
        if (this.state.destroyed || control.codeblock !== cb) return;
        cb.copied = false;
        cb.copyBtn.textContent = 'Copy';
        cb.copyBtn.setAttribute('aria-label', 'Copy code');
        cb.copyBtn.removeAttribute('data-water-copied');
        control.el.removeAttribute('data-water-copied');
      }, 1600);
      dispatchWaterEvent(control.el, 'waterflow:copy', {
        text,
        lines: cb.lines,
        percent: WF_CODEBLOCK_FILL,
        source: 'click',
      });
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(done, done);
        return;
      }
    } catch {
      /* fall through to the synchronous mark */
    }
    done();
  }

  /* ---- Carousel — slides in a scroll-snap track with real controls ---- */

  _normalizeCarouselIndex(control, index) {
    const ca = control.carousel;
    if (!ca || !ca.slides.length) return 0;
    const n = ca.slides.length;
    if (ca.loop) return ((index % n) + n) % n;
    return wfClamp(index, 0, n - 1);
  }

  _setupCarousel(control) {
    const el = control.el;
    const slides = Array.from(el.querySelectorAll('.wf-carousel__slide, [data-water-slide]'));
    const track = document.createElement('div');
    track.className = 'wf-carousel__track';
    track.setAttribute('data-water-ui', '');
    const firstSlide = slides[0] || null;
    if (firstSlide && firstSlide.parentNode) firstSlide.parentNode.insertBefore(track, firstSlide);
    else el.appendChild(track);
    const slideItems = slides.map((slideEl, i) => {
      const originalAttrs = captureAttrs(slideEl, ['role', 'aria-roledescription', 'aria-label']);
      if (!slideEl.getAttribute('role')) slideEl.setAttribute('role', 'group');
      if (!slideEl.getAttribute('aria-roledescription')) slideEl.setAttribute('aria-roledescription', 'slide');
      if (!slideEl.getAttribute('aria-label')) slideEl.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
      track.appendChild(slideEl);
      const titleEl = slideEl.querySelector('.wf-carousel__title, h3, h4, h5, strong');
      const label = String(
        (titleEl ? titleEl.textContent : '') || slideEl.textContent || ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      return { el: slideEl, originalAttrs, label };
    });
    const controls = document.createElement('div');
    controls.className = 'wf-carousel__controls';
    controls.setAttribute('data-water-ui', '');
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'wf-carousel__btn wf-carousel__prev';
    prev.setAttribute('data-water-ui', '');
    prev.setAttribute('aria-label', 'Previous slide');
    prev.innerHTML = '<span aria-hidden="true">\u2039</span>';
    const dots = document.createElement('div');
    dots.className = 'wf-carousel__dots';
    dots.setAttribute('data-water-ui', '');
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'wf-carousel__btn wf-carousel__next';
    next.setAttribute('data-water-ui', '');
    next.setAttribute('aria-label', 'Next slide');
    next.innerHTML = '<span aria-hidden="true">\u203a</span>';
    const dotEls = slideItems.map((item, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'wf-carousel__dot';
      dot.setAttribute('data-water-ui', '');
      dot.setAttribute('aria-label', `Show slide ${i + 1} of ${slideItems.length}`);
      dots.appendChild(dot);
      return dot;
    });
    controls.appendChild(prev);
    controls.appendChild(dots);
    controls.appendChild(next);
    const status = document.createElement('p');
    status.className = 'wf-carousel__status';
    status.setAttribute('data-water-ui', '');
    status.setAttribute('aria-live', 'polite');
    el.appendChild(controls);
    el.appendChild(status);
    const loop = el.getAttribute('data-water-loop') !== 'false';
    const ca = (control.carousel = {
      slides: slideItems,
      track,
      controls,
      prev,
      next,
      dots: dotEls,
      status,
      loop,
      index: -1,
      percent: WF_CAROUSEL_FILL.base,
      label: '',
      raf: 0,
      scrolling: false,
      syncTimer: 0,
    });
    if (!el.getAttribute('aria-roledescription')) el.setAttribute('aria-roledescription', 'carousel');
    if (!el.getAttribute('role')) el.setAttribute('role', 'region');
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_CAROUSEL_FILL.base, { initial: true });
    const authored = parseInt(el.getAttribute('data-water-index') || '0', 10);
    const start = Number.isFinite(authored) ? wfClamp(authored, 0, Math.max(0, slideItems.length - 1)) : 0;
    this._applyCarousel(control, start, { initial: true });
    this._on(prev, 'click', () => this._setCarouselIndex(control, ca.index - 1, { source: 'button' }));
    this._on(next, 'click', () => this._setCarouselIndex(control, ca.index + 1, { source: 'button' }));
    ca.dots.forEach((dot, i) => this._on(dot, 'click', () => this._setCarouselIndex(control, i, { source: 'dot' })));
    this._on(el, 'keydown', (event) => {
      if (this.state.destroyed) return;
      const key = event.key;
      if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (key === 'ArrowLeft') this._setCarouselIndex(control, ca.index - 1, { source: 'keyboard' });
      else if (key === 'ArrowRight') this._setCarouselIndex(control, ca.index + 1, { source: 'keyboard' });
      else if (key === 'Home') this._setCarouselIndex(control, 0, { source: 'keyboard' });
      else this._setCarouselIndex(control, ca.slides.length - 1, { source: 'keyboard' });
    });
    this._on(track, 'scroll', () => {
      if (this.state.destroyed || ca.scrolling || ca.raf) return;
      ca.raf = window.requestAnimationFrame(() => {
        ca.raf = 0;
        if (this.state.destroyed || ca.scrolling) return;
        const w = track.clientWidth || 1;
        const idx = wfClamp(Math.round(track.scrollLeft / w), 0, Math.max(0, ca.slides.length - 1));
        if (idx !== ca.index) this._setCarouselIndex(control, idx, { source: 'scroll', noScroll: true });
      });
    });
  }

  _applyCarousel(control, index, opts = {}) {
    const ca = control.carousel;
    if (!ca || !ca.slides.length) return;
    const n = ca.slides.length;
    const prev = ca.index;
    const idx = this._normalizeCarouselIndex(control, index);
    ca.index = idx;
    const frac = n > 1 ? idx / (n - 1) : 0;
    ca.percent = WF_CAROUSEL_FILL.base + WF_CAROUSEL_FILL.span * frac;
    ca.label = ca.slides[idx].label;
    this._applyFillTarget(control, ca.percent, { initial: !!opts.initial });
    control.pool.focus = wfClamp((idx + 0.5) / n, 0.05, 0.95);
    control.pool.focusY = 0.5;
    ca.dots.forEach((dot, i) => {
      if (i === idx) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    ca.status.textContent = `Slide ${idx + 1} of ${n} · ${ca.label}`;
    if (!opts.noScroll) {
      const w = ca.track.clientWidth || 0;
      ca.scrolling = true;
      try {
        ca.track.scrollTo({ left: w * idx, behavior: opts.initial || this.state.reducedMotion ? 'auto' : 'smooth' });
      } catch {
        ca.track.scrollLeft = w * idx;
      }
      if (ca.syncTimer) window.clearTimeout(ca.syncTimer);
      ca.syncTimer = window.setTimeout(() => {
        ca.syncTimer = 0;
        ca.scrolling = false;
      }, opts.initial || this.state.reducedMotion ? 0 : 380);
    }
    if (!opts.initial && prev !== idx) {
      control.current = Math.max(control.current, 0.5);
      control.surgeDir = idx > prev ? 1 : -1;
      control.pool.flowPhase += control.surgeDir * 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.42, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      if (!opts.silent) {
        dispatchWaterEvent(control.el, 'waterflow:state', {
          state: 'selected',
          index: idx,
          total: n,
          label: ca.label,
          percent: ca.percent,
          source: opts.source || 'api',
        });
      }
    }
  }

  _setCarouselIndex(control, index, opts = {}) {
    this._applyCarousel(control, index, opts);
  }

  _setCarouselByApi(control, state) {
    const ca = control.carousel;
    if (!ca) return;
    let index = -1;
    if (typeof state === 'number') {
      if (Number.isInteger(state) && state >= 0 && state < ca.slides.length) index = state;
    } else if (state && typeof state === 'object' && state.nodeType === 1) {
      index = ca.slides.findIndex((s) => s.el === state || s.el.contains(state));
    } else if (typeof state === 'string') {
      const s = state.trim();
      if (/^\d+$/.test(s)) {
        const n = parseInt(s, 10);
        if (n >= 0 && n < ca.slides.length) index = n;
      }
      if (index < 0 && s) index = ca.slides.findIndex((sl) => sl.el.id && sl.el.id === s);
      if (index < 0 && s) index = ca.slides.findIndex((sl) => sl.label.toLowerCase() === s.toLowerCase());
    }
    if (index < 0) {
      throw new Error('Waterflow.setState: carousel state must be a slide index, digit, label, slide id or element');
    }
    this._applyCarousel(control, index, { source: 'api' });
  }

  /* ---- Image with zoom — a real trigger opening a native modal viewer ---- */

  _setupImagezoom(control) {
    const el = control.el;
    let trigger = el.querySelector('.wf-imagezoom__trigger, button');
    let generatedTrigger = false;
    let img = trigger ? trigger.querySelector('img') : null;
    if (!trigger) {
      img = el.querySelector('img');
      if (img) {
        trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'wf-imagezoom__trigger';
        trigger.setAttribute('aria-label', `Zoom image: ${img.getAttribute('alt') || 'image'}`);
        img.parentNode.insertBefore(trigger, img);
        trigger.appendChild(img);
        generatedTrigger = true;
      }
    }
    if (!trigger) trigger = el;
    if (!img) img = el.querySelector('img');
    const caption = el.querySelector('figcaption, .wf-imagezoom__caption');
    const label = String((caption ? caption.textContent : '') || (img ? img.getAttribute('alt') : '') || 'Image viewer')
      .replace(/\s+/g, ' ')
      .trim();
    const triggerAttrs = captureAttrs(trigger, ['aria-haspopup', 'aria-expanded']);
    const iz = (control.imagezoom = {
      trigger,
      triggerAttrs,
      generatedTrigger,
      img,
      open: false,
      percent: WF_IMAGEZOOM_FILL.closed,
      dialog: null,
      fullImg: null,
      zoom: 1,
      label,
    });
    if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    el.setAttribute('data-water-state', 'closed');
    control.poolEl.setAttribute('data-water-state', 'closed');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_IMAGEZOOM_FILL.closed, { initial: true });
    this._on(trigger, 'click', () => {
      if (this.state.destroyed) return;
      this._setImagezoomOpen(control, true, { source: 'click' });
    });
  }

  _ensureImagezoomDialog(control) {
    const iz = control.imagezoom;
    if (!iz) return null;
    if (iz.dialog) return iz.dialog;
    const dlg = document.createElement('dialog');
    dlg.className = 'wf-imagezoom__dialog';
    dlg.setAttribute('data-water-dialog', '');
    dlg.setAttribute('data-water-ui', '');
    dlg.setAttribute('aria-label', iz.label || 'Image viewer');
    const toolbar = document.createElement('div');
    toolbar.className = 'wf-imagezoom__toolbar';
    const mkBtn = (cls, text, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `wf-imagezoom__btn ${cls}`;
      b.textContent = text;
      b.setAttribute('aria-label', label);
      return b;
    };
    const closeBtn = mkBtn('wf-imagezoom__close', '\u00d7', 'Close image viewer');
    const zoomOut = mkBtn('wf-imagezoom__out', '\u2212', 'Zoom out');
    const zoomReset = mkBtn('wf-imagezoom__reset', 'Reset', 'Reset zoom');
    const zoomIn = mkBtn('wf-imagezoom__in', '+', 'Zoom in');
    const scaleLabel = document.createElement('span');
    scaleLabel.className = 'wf-imagezoom__scale';
    scaleLabel.setAttribute('aria-live', 'polite');
    scaleLabel.textContent = '100%';
    toolbar.appendChild(closeBtn);
    toolbar.appendChild(zoomOut);
    toolbar.appendChild(zoomReset);
    toolbar.appendChild(zoomIn);
    toolbar.appendChild(scaleLabel);
    const stage = document.createElement('div');
    stage.className = 'wf-imagezoom__stage';
    const full = document.createElement('img');
    full.className = 'wf-imagezoom__full';
    full.alt = iz.img ? iz.img.getAttribute('alt') || '' : '';
    full.src = iz.img ? iz.img.getAttribute('src') || '' : '';
    stage.appendChild(full);
    dlg.appendChild(toolbar);
    dlg.appendChild(stage);
    control.poolEl.appendChild(dlg);
    iz.dialog = dlg;
    iz.fullImg = full;
    iz.zoomOut = zoomOut;
    iz.zoomReset = zoomReset;
    iz.zoomIn = zoomIn;
    iz.scaleLabel = scaleLabel;
    iz.closeBtn = closeBtn;
    const setZoom = (next) => {
      if (this.state.destroyed || control.imagezoom !== iz) return;
      iz.zoom = wfClamp(Math.round(next * 4) / 4, 1, 3);
      scaleLabel.textContent = `${Math.round(iz.zoom * 100)}%`;
      full.style.transform = `scale(${iz.zoom})`;
      zoomOut.disabled = iz.zoom <= 1;
      zoomIn.disabled = iz.zoom >= 3;
    };
    setZoom(1);
    this._on(closeBtn, 'click', () => this._setImagezoomOpen(control, false, { source: 'close' }));
    this._on(zoomOut, 'click', () => setZoom(iz.zoom - 0.25));
    this._on(zoomIn, 'click', () => setZoom(iz.zoom + 0.25));
    this._on(zoomReset, 'click', () => setZoom(1));
    this._on(stage, 'dblclick', () => setZoom(iz.zoom > 1 ? 1 : 2));
    this._on(stage, 'wheel', (event) => {
      if (!iz.open) return;
      event.preventDefault();
      setZoom(iz.zoom + (event.deltaY < 0 ? 0.25 : -0.25));
    }, { passive: false });
    this._on(dlg, 'close', () => {
      if (this.state.destroyed) return;
      if (iz.open) this._setImagezoomOpen(control, false, { source: 'close' });
    });
    return dlg;
  }

  _setImagezoomOpen(control, open, opts = {}) {
    const iz = control.imagezoom;
    if (!iz) return;
    const dlg = open ? this._ensureImagezoomDialog(control) : iz.dialog;
    const prev = iz.open;
    if (open) {
      iz.open = true;
      if (dlg && !dlg.open) {
        try {
          dlg.showModal();
        } catch {
          dlg.setAttribute('open', '');
        }
      }
      if (dlg) this._startOverlayArrival(control, dlg);
      const focusTarget = iz.closeBtn || (dlg ? dlg.querySelector('.wf-imagezoom__close') : null);
      if (focusTarget) {
        try {
          focusTarget.focus({ preventScroll: true });
        } catch {
          /* focus is best effort */
        }
      }
    } else {
      iz.open = false;
      if (dlg) this._clearOverlayArrival(dlg);
      if (dlg && dlg.open) {
        try {
          dlg.close();
        } catch {
          dlg.removeAttribute('open');
        }
      }
      if (iz.trigger && typeof iz.trigger.focus === 'function') {
        try {
          iz.trigger.focus({ preventScroll: true });
        } catch {
          /* focus is best effort */
        }
      }
    }
    const state = iz.open ? 'open' : 'closed';
    iz.percent = WF_IMAGEZOOM_FILL[state];
    control.el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    if (iz.trigger) iz.trigger.setAttribute('aria-expanded', state === 'open' ? 'true' : 'false');
    this._applyFillTarget(control, iz.percent, { initial: !!opts.initial });
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    if (!opts.initial && prev !== iz.open) {
      control.current = Math.max(control.current, 0.5);
      control.pool.flowPhase += iz.open ? 1.0 : -1.0;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, -0.42, 8);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state,
        open: iz.open,
        percent: iz.percent,
        source: opts.source || 'api',
      });
    }
  }

  /* ---- Divider — a labelled separator in a shallow pool ---- */

  _setupDivider(control) {
    const el = control.el;
    const labelEl = el.querySelector('.wf-divider__label');
    const label = String(el.getAttribute('aria-label') || (labelEl ? labelEl.textContent : '') || '')
      .replace(/\s+/g, ' ')
      .trim();
    control.divider = { percent: WF_DIVIDER_FILL, label };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_DIVIDER_FILL, { initial: true });
  }

  /* ---- Scroll area — a focusable native scroller with edge sheens ---- */

  _setupScrollarea(control) {
    const el = control.el;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!el.getAttribute('role')) el.setAttribute('role', 'region');
    if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', 'Scrollable content');
    const topEl = document.createElement('span');
    topEl.className = 'wf-scrollarea__sheen wf-scrollarea__sheen--top';
    topEl.setAttribute('aria-hidden', 'true');
    topEl.setAttribute('data-water-ui', '');
    const bottomEl = document.createElement('span');
    bottomEl.className = 'wf-scrollarea__sheen wf-scrollarea__sheen--bottom';
    bottomEl.setAttribute('aria-hidden', 'true');
    bottomEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(topEl);
    control.poolEl.appendChild(bottomEl);
    const sa = (control.scrollarea = {
      percent: WF_SCROLLAREA_FILL,
      topEl,
      bottomEl,
      raf: 0,
      atTop: true,
      atBottom: false,
    });
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_SCROLLAREA_FILL, { initial: true });
    const sync = () => {
      if (this.state.destroyed || control.scrollarea !== sa) return;
      const top = el.scrollTop <= 1;
      const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      sa.atTop = top;
      sa.atBottom = bottom;
      if (top) el.setAttribute('data-water-at-top', 'true');
      else el.removeAttribute('data-water-at-top');
      if (bottom) el.setAttribute('data-water-at-bottom', 'true');
      else el.removeAttribute('data-water-at-bottom');
    };
    sa.sync = sync;
    sync();
    this._on(el, 'scroll', () => {
      if (this.state.destroyed || sa.raf) return;
      sa.raf = window.requestAnimationFrame(() => {
        sa.raf = 0;
        sync();
      });
    }, { passive: true });
  }

  /* ---- Resizable split panels — a real focusable separator handle ---- */

  _setupSplit(control) {
    const el = control.el;
    let panels = Array.from(el.querySelectorAll(':scope > .wf-split__panel, :scope > [data-water-panel]'));
    if (!panels.length) panels = Array.from(el.children);
    const minAttr = parseFloat(el.getAttribute('data-water-min'));
    const minPx = Number.isFinite(minAttr) && minAttr >= 0 ? minAttr : 120;
    const panelInfo = panels.map((panelEl, i) => {
      const originalId = panelEl.hasAttribute('id') ? panelEl.getAttribute('id') : null;
      let generatedId = false;
      if (!originalId) {
        panelEl.id = `wf-split-${this.id}-${control.id}-panel-${i + 1}`;
        generatedId = true;
      }
      return { el: panelEl, originalId, generatedId, id: panelEl.id };
    });
    const handle = document.createElement('div');
    handle.className = 'wf-split__handle';
    handle.setAttribute('role', 'separator');
    handle.setAttribute('tabindex', '0');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', el.getAttribute('data-water-handle-label') || 'Resize panels');
    handle.setAttribute('aria-valuemin', '0');
    handle.setAttribute('aria-valuemax', '100');
    handle.setAttribute('aria-valuenow', '50');
    handle.setAttribute('aria-controls', panelInfo.map((p) => p.id).join(' '));
    handle.setAttribute('data-water-ui', '');
    if (panels.length >= 2) panelInfo[0].el.parentNode.insertBefore(handle, panelInfo[1].el);
    else el.appendChild(handle);
    const sp = (control.split = {
      panels: panelInfo,
      handle,
      ratio: 0.5,
      minPx,
      dragging: false,
      pointerId: null,
      startX: 0,
      startRatio: 0.5,
      state: 'ready',
      observer: null,
    });
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_SPLIT_FILL, { initial: true });
    this._applySplitRatio(control, 0.5, { initial: true });
    this._on(handle, 'keydown', (event) => {
      if (this.state.destroyed) return;
      const key = event.key;
      let next = sp.ratio;
      const step = event.shiftKey ? 0.1 : 0.02;
      if (key === 'ArrowLeft') next = sp.ratio - step;
      else if (key === 'ArrowRight') next = sp.ratio + step;
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = 1;
      else return;
      event.preventDefault();
      this._applySplitRatio(control, next, { source: 'keyboard' });
    });
    this._on(handle, 'dblclick', () => this._applySplitRatio(control, 0.5, { source: 'reset' }));
    this._on(handle, 'pointerdown', (event) => {
      if (this.state.destroyed) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      sp.dragging = true;
      sp.pointerId = event.pointerId;
      sp.startX = event.clientX;
      sp.startRatio = sp.ratio;
      try {
        handle.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is best effort */
      }
      event.preventDefault();
    });
    this._on(window, 'pointermove', (event) => {
      if (this.state.destroyed || !sp.dragging) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2) return;
      const dx = (event.clientX - sp.startX) / rect.width;
      this._applySplitRatio(control, sp.startRatio + dx, { source: 'drag' });
    });
    const endDrag = (event) => {
      if (!sp.dragging) return;
      if (sp.pointerId !== null && event && event.pointerId !== undefined && event.pointerId !== sp.pointerId) return;
      sp.dragging = false;
      sp.pointerId = null;
      try {
        if (handle.hasPointerCapture && event && handle.hasPointerCapture(event.pointerId)) {
          handle.releasePointerCapture(event.pointerId);
        }
      } catch {
        /* ignore */
      }
    };
    this._on(window, 'pointerup', endDrag);
    this._on(window, 'pointercancel', endDrag);
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (this.state.destroyed) return;
        this._applySplitRatio(control, sp.ratio, { source: 'resize', silent: true, force: true });
      });
      ro.observe(el);
      this._extraObservers.push(ro);
      this.state.observers += 1;
      sp.observer = ro;
    }
  }

  _applySplitRatio(control, ratio, opts = {}) {
    const sp = control.split;
    if (!sp) return;
    const rect = control.el.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 0;
    const minRatio = Math.min(0.45, width > 0 ? sp.minPx / width : 0.2);
    const next = wfClamp(Number.isFinite(ratio) ? ratio : 0.5, minRatio, 1 - minRatio);
    const prev = sp.ratio;
    sp.ratio = next;
    const size = Math.round(next * 100);
    control.el.style.setProperty('--wf-split-ratio', `${(next * 100).toFixed(2)}%`);
    sp.handle.setAttribute('aria-valuenow', String(size));
    sp.handle.setAttribute('aria-valuetext', `${size} percent`);
    control.pool.focus = next;
    control.pool.focusY = 0.5;
    const changed = Math.abs(next - prev) > 0.0005;
    if (changed && sp.state !== 'resized') {
      sp.state = 'resized';
      control.el.setAttribute('data-water-state', 'resized');
      control.poolEl.setAttribute('data-water-state', 'resized');
    }
    if (!opts.initial && !opts.silent && (changed || opts.force)) {
      if (changed) {
        control.current = Math.max(control.current, 0.45);
        control.pool.flowPhase += next >= prev ? 0.7 : -0.7;
        if (this.state.mode === 'webgl') {
          control.pool.sim.stamp(wfClamp(next, 0.1, 0.9), 0.5, {
            amp: -0.4,
            sigmaPx: 8,
            ring: 0.2,
            ringRadiusPx: 12,
            prevFactor: 0.62,
            poolW: Math.max(2, width),
            poolH: Math.max(2, rect.height),
          });
          this.state.needsRender = true;
          this._ensureLoop();
        }
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: 'resized',
        ratio: wfRound(next, 3),
        value: wfRound(next, 3),
        size,
        min: sp.minPx,
        percent: WF_SPLIT_FILL,
        source: opts.source || 'api',
      });
    }
  }

  _setSplitByApi(control, state) {
    const n = typeof state === 'number' ? state : typeof state === 'string' && state.trim() !== '' ? Number(state.trim()) : NaN;
    if (!Number.isFinite(n)) throw new Error('Waterflow.setState: split state must be a number from 0 to 100');
    this._applySplitRatio(control, wfClamp(n, 0, 100) / 100, { source: 'api' });
  }

  /* ---- Back to top — a fixed circular button that follows scroll ---- */

  _setupBacktotop(control) {
    const el = control.el;
    const thresholdAttr = parseFloat(el.getAttribute('data-water-threshold'));
    const threshold = Number.isFinite(thresholdAttr) && thresholdAttr >= 0 ? thresholdAttr : 240;
    let target = null;
    const targetSel = (el.getAttribute('data-water-target') || '').trim();
    if (targetSel) {
      try {
        target = document.querySelector(targetSel);
      } catch {
        target = null;
      }
    }
    const bt = (control.backtotop = {
      threshold,
      target,
      visible: false,
      progress: 0,
      percent: 0,
      state: 'hidden',
      raf: 0,
    });
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    const read = () => {
      if (bt.target) {
        return {
          top: bt.target.scrollTop || 0,
          max: Math.max(1, (bt.target.scrollHeight || 0) - (bt.target.clientHeight || 0)),
        };
      }
      const doc = document.documentElement;
      const body = document.body;
      const top = window.scrollY || window.pageYOffset || (doc ? doc.scrollTop : 0) || (body ? body.scrollTop : 0) || 0;
      const scrollH = Math.max(doc ? doc.scrollHeight : 0, body ? body.scrollHeight : 0);
      const clientH = window.innerHeight || (doc ? doc.clientHeight : 0) || 1;
      return { top, max: Math.max(1, scrollH - clientH) };
    };
    const apply = (opts = {}) => {
      if (this.state.destroyed || control.backtotop !== bt) return;
      const m = read();
      const visible = m.top >= bt.threshold;
      const progress = wfClamp(m.top / m.max, 0, 1);
      const percent = visible ? WF_BACKTOTOP_FILL.base + WF_BACKTOTOP_FILL.span * progress : 0;
      const prevState = bt.state;
      const prevProgress = bt.progress;
      bt.visible = visible;
      bt.progress = progress;
      bt.percent = percent;
      bt.state = visible ? 'shown' : 'hidden';
      el.setAttribute('data-water-state', bt.state);
      control.poolEl.setAttribute('data-water-state', bt.state);
      this._applyFillTarget(control, percent, { initial: !!opts.initial });
      if (!opts.initial && !opts.silent && (prevState !== bt.state || Math.abs(prevProgress - progress) > 0.004)) {
        dispatchWaterEvent(control.el, 'waterflow:state', {
          state: bt.state,
          visible,
          progress: wfRound(progress, 3),
          percent: wfRound(percent, 3),
          source: opts.source || 'scroll',
        });
      }
    };
    bt.apply = apply;
    apply({ initial: true });
    const onScroll = () => {
      if (this.state.destroyed || bt.raf) return;
      bt.raf = window.requestAnimationFrame(() => {
        bt.raf = 0;
        apply({ source: 'scroll' });
      });
    };
    if (bt.target) this._on(bt.target, 'scroll', onScroll, { passive: true });
    else this._on(window, 'scroll', onScroll, { passive: true });
    this._on(window, 'resize', onScroll, { passive: true });
    this._on(el, 'click', () => {
      if (this.state.destroyed) return;
      const behavior = this.state.reducedMotion ? 'auto' : 'smooth';
      if (bt.target) {
        if (typeof bt.target.scrollTo === 'function') bt.target.scrollTo({ top: 0, behavior });
        else bt.target.scrollTop = 0;
      } else if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior });
      }
    });
  }

  /* ---- Batch 7: Sticky header, Wave divider, Water-level gauge,
         Bubble loader, Drip tooltip, Fountain menu and Stream list ---- */

  _setupSticky(control) {
    const el = control.el;
    const attr = parseFloat(el.getAttribute('data-water-threshold'));
    const threshold = Number.isFinite(attr) && attr >= 0 ? attr : 24;
    const st = (control.sticky = {
      threshold,
      condensed: false,
      state: 'expanded',
      top: 0,
      percent: WF_STICKY_FILL.expanded,
      raf: 0,
    });
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    const readTop = () => {
      const doc = document.documentElement;
      const body = document.body;
      return window.scrollY || window.pageYOffset || (doc ? doc.scrollTop : 0) || (body ? body.scrollTop : 0) || 0;
    };
    const apply = (opts = {}) => {
      if (this.state.destroyed || control.sticky !== st) return;
      const top = readTop();
      this._setStickyState(control, top >= st.threshold, { top, source: opts.source || 'scroll', initial: !!opts.initial });
    };
    st.apply = apply;
    const onScroll = () => {
      if (this.state.destroyed || st.raf) return;
      st.raf = window.requestAnimationFrame(() => {
        st.raf = 0;
        apply({ source: 'scroll' });
      });
    };
    this._on(window, 'scroll', onScroll, { passive: true });
    this._on(window, 'resize', onScroll, { passive: true });
    apply({ initial: true });
  }

  _setStickyState(control, condensed, opts = {}) {
    const st = control.sticky;
    if (!st) return;
    const flag = !!condensed;
    const prev = st.state;
    const top = opts.top !== undefined ? opts.top : window.scrollY || window.pageYOffset || 0;
    st.condensed = flag;
    st.state = flag ? 'condensed' : 'expanded';
    st.top = top;
    st.percent = flag ? WF_STICKY_FILL.condensed : WF_STICKY_FILL.expanded;
    control.el.setAttribute('data-water-state', st.state);
    control.poolEl.setAttribute('data-water-state', st.state);
    if (flag) control.el.setAttribute('data-water-condensed', '');
    else control.el.removeAttribute('data-water-condensed');
    this._applyFillTarget(control, st.percent, { initial: !!opts.initial });
    if (!opts.initial && !opts.silent && prev !== st.state) {
      control.current = 1;
      control.surgeDir = flag ? 1 : -1;
      control.pool.flowPhase += 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, flag ? -0.5 : 0.5, 9);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: st.state,
        condensed: flag,
        top: wfRound(top, 1),
        threshold: st.threshold,
        percent: wfRound(st.percent, 3),
        source: opts.source || 'scroll',
      });
    }
  }

  _setupWave(control) {
    const el = control.el;
    const stackEl = document.createElement('span');
    stackEl.className = 'wf-wave__stack';
    stackEl.setAttribute('aria-hidden', 'true');
    stackEl.setAttribute('data-water-ui', '');
    for (const name of ['back', 'mid', 'front']) {
      const layer = document.createElement('span');
      layer.className = `wf-wave__layer wf-wave__layer--${name}`;
      layer.setAttribute('aria-hidden', 'true');
      stackEl.appendChild(layer);
    }
    el.appendChild(stackEl);
    control.wave = { layers: 3, percent: WF_WAVE_FILL, stackEl };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_WAVE_FILL, { initial: true });
  }

  _setupGauge(control) {
    const el = control.el;
    const num = (name, fallback) => {
      const raw = el.getAttribute(name);
      if (raw === null || raw === '') return fallback;
      const v = parseFloat(raw);
      return Number.isFinite(v) ? v : fallback;
    };
    const min = num('data-water-min', 0);
    const maxRaw = num('data-water-max', 100);
    const max = maxRaw > min ? maxRaw : min + 100;
    const span = max - min;
    const low = wfClamp(num('data-water-low', min + span * 0.25), min, max);
    const high = wfClamp(num('data-water-high', max - span * 0.25), low, max);
    const value = wfClamp(num('data-water-value', min + span * 0.5), min, max);
    const trackEl = document.createElement('span');
    trackEl.className = 'wf-gauge__track';
    trackEl.setAttribute('aria-hidden', 'true');
    trackEl.setAttribute('data-water-ui', '');
    const ticksEl = document.createElement('span');
    ticksEl.className = 'wf-gauge__ticks';
    ticksEl.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i += 1) {
      const tick = document.createElement('span');
      tick.className = 'wf-gauge__tick';
      tick.setAttribute('aria-hidden', 'true');
      ticksEl.appendChild(tick);
    }
    trackEl.appendChild(ticksEl);
    const readoutEl = document.createElement('span');
    readoutEl.className = 'wf-gauge__readout';
    readoutEl.setAttribute('aria-hidden', 'true');
    readoutEl.setAttribute('data-water-ui', '');
    control.poolEl.appendChild(trackEl);
    control.poolEl.appendChild(readoutEl);
    control.gauge = {
      value,
      min,
      max,
      low,
      high,
      zone: 'normal',
      percent: 0,
      trackEl,
      ticksEl,
      readoutEl,
    };
    el.setAttribute('role', 'meter');
    if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', 'Water level');
    el.setAttribute('aria-valuemin', String(min));
    el.setAttribute('aria-valuemax', String(max));
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyGauge(control, value, { initial: true });
  }

  _applyGauge(control, value, opts = {}) {
    const g = control.gauge;
    if (!g) return;
    const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
    const v = wfClamp(Number(value) || 0, g.min, g.max);
    g.value = v;
    g.percent = (v - g.min) / Math.max(1e-9, g.max - g.min);
    g.zone = v < g.low ? 'low' : v > g.high ? 'high' : 'normal';
    control.el.setAttribute('data-water-state', g.zone);
    control.poolEl.setAttribute('data-water-state', g.zone);
    control.el.setAttribute('data-water-level', g.zone);
    control.el.setAttribute('aria-valuenow', fmt(v));
    control.el.setAttribute('aria-valuetext', `${fmt(v)} of ${fmt(g.max)} · ${g.zone}`);
    if (g.readoutEl) g.readoutEl.textContent = `${Math.round(g.percent * 100)}%`;
    this._applyFillTarget(control, WF_GAUGE_FILL.min + (WF_GAUGE_FILL.max - WF_GAUGE_FILL.min) * g.percent, {
      initial: !!opts.initial,
    });
  }

  _setGaugeValue(control, value, opts = {}) {
    const g = control.gauge;
    if (!g) return;
    const prevValue = g.value;
    const prevZone = g.zone;
    this._applyGauge(control, value, { initial: !!opts.initial });
    if (!opts.initial && !opts.silent && (prevValue !== g.value || prevZone !== g.zone)) {
      control.current = 1;
      control.surgeDir = g.value >= prevValue ? 1 : -1;
      control.pool.flowPhase += 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, g.value >= prevValue ? -0.5 : 0.5, 9);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: g.zone,
        zone: g.zone,
        value: g.value,
        min: g.min,
        max: g.max,
        low: g.low,
        high: g.high,
        percent: wfRound(g.percent, 3),
        source: opts.source || 'api',
      });
    }
  }

  _setupBubbles(control) {
    const el = control.el;
    const rawCount = parseInt(el.getAttribute('data-water-count') || '7', 10);
    const count = wfClamp(Number.isFinite(rawCount) ? rawCount : 7, 3, 14);
    const sheetEl = document.createElement('span');
    sheetEl.className = 'wf-bubbles__sheet';
    sheetEl.setAttribute('aria-hidden', 'true');
    sheetEl.setAttribute('data-water-ui', '');
    for (let i = 0; i < count; i += 1) {
      const bubble = document.createElement('span');
      bubble.className = 'wf-bubble';
      bubble.setAttribute('aria-hidden', 'true');
      bubble.style.setProperty('--wf-bubble-x', `${8 + ((i * 37) % 84)}%`);
      bubble.style.setProperty('--wf-bubble-size', `${6 + ((i * 5) % 12)}px`);
      bubble.style.setProperty('--wf-bubble-delay', `${(i * 137) % 1200}ms`);
      bubble.style.setProperty('--wf-bubble-drift', `${(i % 2 ? 1 : -1) * (4 + ((i * 3) % 10))}px`);
      sheetEl.appendChild(bubble);
    }
    control.poolEl.appendChild(sheetEl);
    control.bubbles = { count, percent: WF_BUBBLES_FILL, sheetEl };
    if (!el.getAttribute('role')) el.setAttribute('role', 'status');
    if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', 'Loading');
    el.setAttribute('data-water-state', 'loading');
    control.poolEl.setAttribute('data-water-state', 'loading');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_BUBBLES_FILL, { initial: true });
  }

  _setupDriptooltip(control) {
    this._setupTooltip(control);
  }

  _setupFountainmenu(control) {
    this._setupMenu(control);
  }

  _setupStreamlist(control) {
    this._setupList(control);
  }

  _setupPuddledialog(control) {
    this._setupDialog(control);
  }

  _setupFrozen(control) {
    this._setupButton(control);
    this._applyFrozen(control, true, { initial: true });
  }

  _ensureFrozenGuard(control) {
    if (control.frozenGuard) return;
    const allowedKeys = new Set(['Tab', 'Escape', 'Esc', 'Shift']);
    const types = [
      'click',
      'dblclick',
      'pointerdown',
      'pointerup',
      'mousedown',
      'mouseup',
      'touchstart',
      'touchend',
      'keydown',
      'keypress',
      'keyup',
      'beforeinput',
      'input',
      'change',
      'submit',
      'dragstart',
      'contextmenu',
    ];
    const handler = (event) => {
      if (!control.frozen) return;
      if (event.type === 'keydown' || event.type === 'keypress' || event.type === 'keyup') {
        if (allowedKeys.has(event.key)) return;
      }
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
      event.stopPropagation();
    };
    for (const type of types) this._on(control.el, type, handler, { capture: true });
    control.frozenGuard = { types, handler };
  }

  _applyFrozen(control, frozen, opts = {}) {
    const flag = !!frozen;
    const el = control.el;
    if (!control.frozenOriginals) {
      control.frozenOriginals = {};
      for (const name of ['data-water-frozen', 'aria-disabled']) {
        control.frozenOriginals[name] = el.hasAttribute(name) ? el.getAttribute(name) : null;
      }
    }
    this._ensureFrozenGuard(control);
    const was = control.frozen;
    control.frozen = flag;
    if (flag) {
      el.setAttribute('data-water-frozen', 'true');
      control.poolEl.setAttribute('data-water-frozen', 'true');
      el.setAttribute('aria-disabled', 'true');
      control.hoverTarget = 0;
      control.hover = 0;
      control.pool.hover = 0;
    } else {
      el.removeAttribute('data-water-frozen');
      control.poolEl.removeAttribute('data-water-frozen');
      if (control.frozenOriginals['aria-disabled'] === null) el.removeAttribute('aria-disabled');
      else el.setAttribute('aria-disabled', control.frozenOriginals['aria-disabled']);
      if (control.frozenOriginals['data-water-frozen'] !== null) {
        el.setAttribute('data-water-frozen', control.frozenOriginals['data-water-frozen']);
      }
    }
    if (control.kind !== 'frozen') return;
    const state = flag ? 'frozen' : 'active';
    el.setAttribute('data-water-state', state);
    control.poolEl.setAttribute('data-water-state', state);
    const percent = flag ? WF_FROZEN_FILL.frozen : WF_FROZEN_FILL.active;
    if (control.frozenState) control.frozenState.percent = percent;
    this._applyFillTarget(control, percent, { initial: !!opts.initial });
    if (!opts.initial) {
      control.current = 1;
      control.surgeDir = flag ? -1 : 1;
      control.pool.flowPhase += 0.8;
      if (this.state.mode === 'webgl') {
        this._stampControlCenter(control, flag ? 0.44 : -0.5, 9);
        this.state.needsRender = true;
        this._ensureLoop();
      }
      if (was !== flag) {
        dispatchWaterEvent(el, 'waterflow:state', {
          state,
          frozen: flag,
          percent: wfRound(percent, 3),
          source: opts.source || 'api',
        });
      }
    }
  }

  _setupRain(control) {
    const el = control.el;
    const rawCount = parseInt(el.getAttribute('data-water-drops') || '18', 10);
    const count = wfClamp(Number.isFinite(rawCount) ? rawCount : 18, 4, 40);
    const sheetEl = document.createElement('span');
    sheetEl.className = 'wf-rain__sheet';
    sheetEl.setAttribute('aria-hidden', 'true');
    sheetEl.setAttribute('data-water-ui', '');
    for (let i = 0; i < count; i += 1) {
      const drop = document.createElement('span');
      drop.className = 'wf-rain__drop';
      drop.setAttribute('aria-hidden', 'true');
      drop.style.setProperty('--wf-rain-x', `${(i * 29 + 7) % 100}%`);
      drop.style.setProperty('--wf-rain-delay', `-${(i * 173) % 1600}ms`);
      drop.style.setProperty('--wf-rain-dur', `${(0.9 + (i % 5) * 0.35).toFixed(2)}s`);
      drop.style.setProperty('--wf-rain-len', `${10 + ((i * 7) % 14)}px`);
      sheetEl.appendChild(drop);
    }
    control.poolEl.appendChild(sheetEl);
    const r = (control.rain = {
      count,
      sheetEl,
      paused: false,
      state: 'falling',
      percent: WF_RAIN_FILL,
      observer: null,
    });
    el.setAttribute('data-water-state', 'falling');
    control.poolEl.setAttribute('data-water-state', 'falling');
    el.removeAttribute('data-water-paused');
    control.poolEl.removeAttribute('data-water-paused');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_RAIN_FILL, { initial: true });
    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver((entries) => {
        if (this.state.destroyed || control.rain !== r) return;
        const entry = entries[entries.length - 1];
        if (!entry) return;
        this._setRainPaused(control, !entry.isIntersecting, { source: 'visibility' });
      });
      observer.observe(control.poolEl);
      r.observer = observer;
      this._extraObservers.push(observer);
      this.state.observers += 1;
    }
  }

  _setRainPaused(control, paused, opts = {}) {
    const r = control.rain;
    if (!r) return;
    const flag = !!paused;
    const prev = r.state;
    r.paused = flag;
    r.state = flag ? 'paused' : 'falling';
    control.el.setAttribute('data-water-state', r.state);
    control.poolEl.setAttribute('data-water-state', r.state);
    if (flag) {
      control.el.setAttribute('data-water-paused', 'true');
      control.poolEl.setAttribute('data-water-paused', 'true');
    } else {
      control.el.removeAttribute('data-water-paused');
      control.poolEl.removeAttribute('data-water-paused');
    }
    if (!opts.initial && !opts.silent && prev !== r.state) {
      dispatchWaterEvent(control.el, 'waterflow:state', {
        state: r.state,
        paused: flag,
        drops: r.count,
        percent: wfRound(r.percent, 3),
        source: opts.source || 'visibility',
      });
    }
  }

  _setupTidechart(control) {
    const el = control.el;
    const chart = el.querySelector('svg');
    const line = chart ? chart.querySelector('polyline, path') : null;
    const points = [];
    if (line) {
      if (line.tagName.toLowerCase() === 'polyline') {
        const nums = (line.getAttribute('points') || '').match(/-?\d+(?:\.\d+)?/g) || [];
        for (let i = 0; i + 1 < nums.length; i += 2) points.push([Number(nums[i]), Number(nums[i + 1])]);
      } else {
        const d = line.getAttribute('d') || '';
        const re = /[ML]\s*(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g;
        let m;
        while ((m = re.exec(d))) points.push([Number(m[1]), Number(m[2])]);
      }
    }
    if (points.length < 2) points.push([0, 0], [1, 0]);
    let highs = 0;
    let lows = 0;
    for (let i = 1; i < points.length - 1; i += 1) {
      const prev = points[i - 1][1];
      const cur = points[i][1];
      const next = points[i + 1][1];
      if (cur < prev && cur <= next) highs += 1;
      else if (cur > prev && cur >= next) lows += 1;
    }
    control.tidechart = { points: points.length, highs, lows, percent: WF_TIDECHART_FILL };
    el.setAttribute('data-water-state', 'ready');
    control.poolEl.setAttribute('data-water-state', 'ready');
    control.pool.focus = 0.5;
    control.pool.focusY = 0.5;
    this._applyFillTarget(control, WF_TIDECHART_FILL, { initial: true });
  }

  _restoreControl(control) {
    const { el, parent, poolEl, labelEl } = control;
    if (control.kind === 'button' || control.kind === 'frozen') {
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
    } else if (control.kind === 'menu' || control.kind === 'fountainmenu') {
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
    } else if (control.kind === 'dialog' || control.kind === 'puddledialog') {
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
    } else if (control.kind === 'tooltip' || control.kind === 'driptooltip') {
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
    } else if (control.kind === 'code') {
      for (const item of control.code ? control.code.cells : []) {
        if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
      }
    } else if (control.kind === 'search') {
      const s = control.search;
      if (s) {
        for (const item of s.items) {
          if (!item.el) continue;
          if (item.hidden === null) item.el.removeAttribute('hidden');
          else item.el.setAttribute('hidden', item.hidden);
        }
        s.items = [];
      }
    } else if (control.kind === 'date') {
      const dp = control.date;
      if (dp) {
        dp.open = false;
        if (dp.el && dp.el.parentNode) dp.el.parentNode.removeChild(dp.el);
        if (this.state.renderer && dp.pool) {
          try {
            this.state.renderer.removePool(dp.pool.name);
          } catch {
            /* renderer may already be gone */
          }
        }
        dp.el = null;
        dp.listEl = null;
        dp.pool = null;
        dp.optionEls = [];
      }
    } else if (control.kind === 'time') {
      const tm = control.time;
      if (tm) {
        tm.open = false;
        if (tm.el && tm.el.parentNode) tm.el.parentNode.removeChild(tm.el);
        if (this.state.renderer && tm.pool) {
          try {
            this.state.renderer.removePool(tm.pool.name);
          } catch {
            /* renderer may already be gone */
          }
        }
        tm.el = null;
        tm.listEl = null;
        tm.pool = null;
        tm.optionEls = [];
      }
    } else if (control.kind === 'color') {
      const cp = control.color;
      if (cp) {
        cp.open = false;
        if (cp.el && cp.el.parentNode) cp.el.parentNode.removeChild(cp.el);
        if (this.state.renderer && cp.pool) {
          try {
            this.state.renderer.removePool(cp.pool.name);
          } catch {
            /* renderer may already be gone */
          }
        }
        cp.el = null;
        cp.listEl = null;
        cp.pool = null;
        cp.optionEls = [];
      }
    } else if (control.kind === 'range') {
      for (const item of control.range ? control.range.inputs : []) {
        if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
      }
    } else if (control.kind === 'rating') {
      const r = control.rating;
      if (r) {
        for (const item of r.items) {
          if (item.generatedDrop && item.dropEl && item.dropEl.parentNode) {
            item.dropEl.parentNode.removeChild(item.dropEl);
          }
          if (item.el && item.el.isConnected) {
            item.el.checked = !!item.originalChecked;
            restoreAttrs(item.el, item.originalAttrs);
          }
          if (item.itemEl && item.itemEl.isConnected) restoreAttrs(item.itemEl, item.originalItemAttrs);
        }
      }
    } else if (control.kind === 'tag') {
      const tg = control.tag;
      if (tg) {
        for (const node of Array.from(tg.generatedNodes)) {
          if (node.parentNode) node.parentNode.removeChild(node);
        }
        if (tg.listEl) {
          while (tg.listEl.firstChild) tg.listEl.removeChild(tg.listEl.firstChild);
          for (const node of tg.originalListChildren) tg.listEl.appendChild(node);
        }
        if (tg.entry) {
          tg.entry.value = tg.originalEntryValue;
          restoreAttrs(tg.entry, tg.originalEntryAttrs);
        }
      }
    } else if (control.kind === 'password') {
      const pw = control.password;
      if (pw) {
        if (pw.dropsEl && pw.dropsEl.parentNode) pw.dropsEl.parentNode.removeChild(pw.dropsEl);
        if (pw.meterEl && pw.meterEl.parentNode) pw.meterEl.parentNode.removeChild(pw.meterEl);
        if (pw.statusEl && pw.statusEl.parentNode) pw.statusEl.parentNode.removeChild(pw.statusEl);
      }
    } else if (control.kind === 'calendar') {
      const cal = control.calendar;
      if (cal) {
        if (cal.panelEl && cal.panelEl.parentNode) cal.panelEl.parentNode.removeChild(cal.panelEl);
        while (el.firstChild) el.removeChild(el.firstChild);
        for (const node of cal.originalChildren) el.appendChild(node);
      }
    } else if (control.kind === 'pagination') {
      const pg = control.pagination;
      if (pg) {
        for (const node of Array.from(pg.generatedNodes)) {
          if (node.parentNode) node.parentNode.removeChild(node);
        }
        for (const item of pg.items) {
          if (item.li && item.li.isConnected) restoreAttrs(item.li, item.originalLiAttrs);
          if (item.link && item.link.isConnected) restoreAttrs(item.link, item.originalAttrs);
        }
        for (const arrow of pg.arrows) {
          if (arrow.el && arrow.el.isConnected) restoreAttrs(arrow.el, arrow.originalAttrs);
        }
      }
    } else if (control.kind === 'stepper') {
      const st = control.stepper;
      if (st) {
        for (const item of st.steps) {
          if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
        }
        for (const panel of st.panels) {
          if (!panel.el) continue;
          if (panel.hidden === null) panel.el.removeAttribute('hidden');
          else panel.el.setAttribute('hidden', panel.hidden);
        }
      }
    } else if (control.kind === 'tree') {
      const tr = control.tree;
      if (tr) {
        for (const item of tr.items) {
          if (item.generatedToggle && item.toggleEl && item.toggleEl.parentNode) {
            item.toggleEl.parentNode.removeChild(item.toggleEl);
          }
          if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
          if (item.groupEl && item.groupEl.isConnected) restoreAttrs(item.groupEl, item.originalGroupAttrs);
          if (item.toggleEl && item.toggleEl.isConnected) restoreAttrs(item.toggleEl, item.originalToggleAttrs);
        }
      }
    } else if (control.kind === 'bottomtabs') {
      const bt = control.bottomtabs;
      if (bt) {
        for (const item of bt.tabs) {
          if (item.el && item.el.isConnected) restoreAttrs(item.el, item.originalAttrs);
        }
      }
    } else if (control.kind === 'commandpalette') {
      const pal = control.palette;
      if (pal) {
        if (pal.el) {
          if (pal.el.open) {
            try {
              pal.el.close();
            } catch {
              pal.el.removeAttribute('open');
            }
          }
          if (pal.wasOpen) pal.el.setAttribute('open', '');
          else pal.el.removeAttribute('open');
          if (pal.generatedId) {
            if (pal.originalId === null) pal.el.removeAttribute('id');
            else pal.el.setAttribute('id', pal.originalId);
          } else if (pal.originalId !== null) {
            pal.el.setAttribute('id', pal.originalId);
          }
          if (pal.originalMarker === null) pal.el.removeAttribute('data-water-dialog');
          else pal.el.setAttribute('data-water-dialog', pal.originalMarker);
          if (pal.originalStyle === null) pal.el.removeAttribute('style');
          else pal.el.setAttribute('style', pal.originalStyle);
        }
        if (pal.input && pal.inputAttrs) restoreAttrs(pal.input, pal.inputAttrs);
        if (pal.emptyEl) {
          if (pal.emptyHidden === null) pal.emptyEl.removeAttribute('hidden');
          else pal.emptyEl.setAttribute('hidden', pal.emptyHidden);
        }
        for (const opt of pal.generatedIds || []) opt.removeAttribute('id');
        for (const it of pal.items || []) {
          if (it.li) {
            if (it.originalHidden === null) it.li.removeAttribute('hidden');
            else it.li.setAttribute('hidden', it.originalHidden);
          }
          if (it.el) it.el.removeAttribute('data-active');
        }
        pal.open = false;
      }
    } else if (control.kind === 'toc') {
      const toc = control.toc;
      if (toc) {
        for (const it of toc.links) {
          if (it.el && it.el.isConnected) restoreAttrs(it.el, it.originalAttrs);
        }
      }
    } else if (control.kind === 'notifications') {
      const nf = control.notifs;
      if (nf) {
        nf.open = false;
        if (nf.el && nf.el.parentNode) nf.el.parentNode.removeChild(nf.el);
        if (this.state.renderer && nf.pool) {
          try {
            this.state.renderer.removePool(nf.pool.name);
          } catch {
            /* renderer may already be gone */
          }
        }
        if (nf.sourceEl) {
          if (nf.sourceHidden === null) nf.sourceEl.removeAttribute('hidden');
          else nf.sourceEl.setAttribute('hidden', nf.sourceHidden);
        }
        if (nf.bell) {
          if (nf.badgeEl && nf.badgeEl.parentNode) nf.badgeEl.parentNode.removeChild(nf.badgeEl);
          if (nf.bellAttrs) restoreAttrs(nf.bell, nf.bellAttrs);
        }
        nf.el = null;
        nf.listEl = null;
        nf.pool = null;
        nf.built = false;
      }
    } else if (control.kind === 'drawer') {
      const dr = control.drawer;
      if (dr && dr.el) {
        if (dr.el.open) {
          try {
            dr.el.close();
          } catch {
            dr.el.removeAttribute('open');
          }
        }
        if (dr.wasOpen) dr.el.setAttribute('open', '');
        else dr.el.removeAttribute('open');
        if (dr.generatedId) {
          if (dr.originalId === null) dr.el.removeAttribute('id');
          else dr.el.setAttribute('id', dr.originalId);
        } else if (dr.originalId !== null) {
          dr.el.setAttribute('id', dr.originalId);
        }
        if (dr.originalMarker === null) dr.el.removeAttribute('data-water-dialog');
        else dr.el.setAttribute('data-water-dialog', dr.originalMarker);
        if (dr.originalStyle === null) dr.el.removeAttribute('style');
        else dr.el.setAttribute('style', dr.originalStyle);
        dr.open = false;
      }
    } else if (control.kind === 'popover') {
      const po = control.popover;
      if (po) {
        po.open = false;
        const panel = po.panel;
        if (panel) {
          if (po.panelParent) {
            if (po.panelNext && po.panelNext.parentNode === po.panelParent) po.panelParent.insertBefore(panel, po.panelNext);
            else if (panel.parentNode !== po.panelParent) po.panelParent.appendChild(panel);
          }
          if (po.panelHidden === null) panel.removeAttribute('hidden');
          else panel.setAttribute('hidden', po.panelHidden);
          if (po.panelGeneratedId) {
            if (po.panelOriginalId === null) panel.removeAttribute('id');
            else panel.setAttribute('id', po.panelOriginalId);
          } else if (po.panelOriginalId !== null) {
            panel.setAttribute('id', po.panelOriginalId);
          }
        }
        if (po.el && po.el.parentNode) po.el.parentNode.removeChild(po.el);
        if (this.state.renderer && po.pool) {
          try {
            this.state.renderer.removePool(po.pool.name);
          } catch {
            /* renderer may already be gone */
          }
        }
        po.el = null;
        po.pool = null;
        po.built = false;
      }
    } else if (control.kind === 'progressring') {
      const pr = control.progressring;
      if (pr && pr.generatedValue && pr.valueEl && pr.valueEl.parentNode) {
        pr.valueEl.parentNode.removeChild(pr.valueEl);
      }
      if (control.progressring) control.progressring.valueEl = null;
    } else if (control.kind === 'datagrid') {
      const dg = control.datagrid;
      if (dg.tbodyEl) {
        for (const row of dg.rowOriginalOrder) {
          try {
            dg.tbodyEl.appendChild(row);
          } catch {
            /* row may have been removed by page code */
          }
        }
      }
      for (const state of dg.cellStates) {
        if (state.el && state.el.isConnected) restoreAttrs(state.el, state.originalAttrs);
      }
      for (const state of dg.rowStates) {
        if (state.el && state.el.isConnected) restoreAttrs(state.el, state.originalAttrs);
      }
      for (const state of dg.thStates) {
        if (state.el && state.el.isConnected) restoreAttrs(state.el, state.originalAttrs);
        const th = state.el;
        try {
          delete th._wfSort;
          delete th._wfSortOriginal;
        } catch {
          /* ignore */
        }
      }
      if (dg.headerRow) restoreAttrs(dg.headerRow, dg.headerRowOriginal || {});
      for (const state of dg.checkStates) {
        if (!state.el) continue;
        state.el.checked = !!state.checked;
        state.el.indeterminate = !!state.indeterminate;
        restoreAttrs(state.el, state.originalAttrs);
      }
      dg.cellStates = [];
      dg.rowStates = [];
      dg.thStates = [];
      dg.checkStates = [];
      dg.rows = [];
    } else if (control.kind === 'accordion') {
      for (const entry of control.disclosurePanels) {
        if (!entry.el) continue;
        if (entry.hidden === null) entry.el.removeAttribute('hidden');
        else entry.el.setAttribute('hidden', entry.hidden);
      }
    } else if (control.kind === 'list' || control.kind === 'streamlist') {
      const li = control.list;
      if (li) {
        for (const row of li.rows) {
          if (row.el && row.el.isConnected) restoreAttrs(row.el, row.originalAttrs);
        }
        if (li.lensEl && li.lensEl.parentNode) li.lensEl.parentNode.removeChild(li.lensEl);
        li.lensEl = null;
        if (li.ribbonEl && li.ribbonEl.parentNode) li.ribbonEl.parentNode.removeChild(li.ribbonEl);
        li.ribbonEl = null;
      }
    } else if (control.kind === 'timeline') {
      const tl = control.timeline;
      if (tl) {
        for (const row of tl.rows) {
          if (row.el && row.el.isConnected) {
            restoreAttrs(row.el, row.originalAttrs);
            if (row.originalStyle === null) row.el.removeAttribute('style');
            else row.el.setAttribute('style', row.originalStyle);
          }
        }
        if (tl.lensEl && tl.lensEl.parentNode) tl.lensEl.parentNode.removeChild(tl.lensEl);
        tl.lensEl = null;
      }
    } else if (control.kind === 'codeblock') {
      const cb = control.codeblock;
      if (cb) {
        if (cb.copyTimer) {
          window.clearTimeout(cb.copyTimer);
          cb.copyTimer = 0;
        }
        if (cb.pre && cb.scroller && cb.scroller.parentNode) {
          if (cb.pre.parentNode === cb.scroller) cb.scroller.parentNode.insertBefore(cb.pre, cb.scroller);
          cb.scroller.parentNode.removeChild(cb.scroller);
        }
        if (cb.copyBtn && cb.copyBtn.parentNode) cb.copyBtn.parentNode.removeChild(cb.copyBtn);
        if (cb.code && cb.originalCodeHtml !== null) cb.code.innerHTML = cb.originalCodeHtml;
      }
    } else if (control.kind === 'carousel') {
      const ca = control.carousel;
      if (ca) {
        if (ca.raf) {
          window.cancelAnimationFrame(ca.raf);
          ca.raf = 0;
        }
        if (ca.syncTimer) {
          window.clearTimeout(ca.syncTimer);
          ca.syncTimer = 0;
        }
        if (ca.track && ca.track.parentNode) {
          for (const item of ca.slides) {
            if (item.el.parentNode === ca.track) ca.track.parentNode.insertBefore(item.el, ca.track);
            restoreAttrs(item.el, item.originalAttrs);
          }
          ca.track.parentNode.removeChild(ca.track);
        }
        if (ca.controls && ca.controls.parentNode) ca.controls.parentNode.removeChild(ca.controls);
        if (ca.status && ca.status.parentNode) ca.status.parentNode.removeChild(ca.status);
      }
    } else if (control.kind === 'imagezoom') {
      const iz = control.imagezoom;
      if (iz) {
        iz.open = false;
        if (iz.dialog) {
          if (iz.dialog.open) {
            try {
              iz.dialog.close();
            } catch {
              iz.dialog.removeAttribute('open');
            }
          }
          if (iz.dialog.parentNode) iz.dialog.parentNode.removeChild(iz.dialog);
          iz.dialog = null;
        }
        if (iz.triggerAttrs) restoreAttrs(iz.trigger, iz.triggerAttrs);
        if (iz.generatedTrigger && iz.trigger && iz.trigger.parentNode && iz.img) {
          iz.trigger.parentNode.insertBefore(iz.img, iz.trigger);
          iz.trigger.parentNode.removeChild(iz.trigger);
        }
      }
    } else if (control.kind === 'scrollarea') {
      const sa = control.scrollarea;
      if (sa && sa.raf) {
        window.cancelAnimationFrame(sa.raf);
        sa.raf = 0;
      }
    } else if (control.kind === 'split') {
      const sp = control.split;
      if (sp) {
        sp.dragging = false;
        sp.pointerId = null;
        if (sp.observer) {
          try {
            sp.observer.disconnect();
          } catch {
            /* ignore */
          }
          sp.observer = null;
        }
        for (const p of sp.panels) {
          if (p.generatedId) p.el.removeAttribute('id');
          else if (p.originalId !== null) p.el.setAttribute('id', p.originalId);
        }
        if (sp.handle && sp.handle.parentNode) sp.handle.parentNode.removeChild(sp.handle);
      }
    } else if (control.kind === 'backtotop') {
      const bt = control.backtotop;
      if (bt && bt.raf) {
        window.cancelAnimationFrame(bt.raf);
        bt.raf = 0;
      }
    } else if (control.kind === 'sticky') {
      const st = control.sticky;
      if (st && st.raf) {
        window.cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
    } else if (control.kind === 'wave') {
      const w = control.wave;
      if (w && w.stackEl && w.stackEl.parentNode) w.stackEl.parentNode.removeChild(w.stackEl);
      if (w) w.stackEl = null;
    } else if (control.kind === 'rain') {
      const r = control.rain;
      if (r && r.observer) {
        try {
          r.observer.disconnect();
        } catch {
          /* ignore */
        }
        const idx = this._extraObservers.indexOf(r.observer);
        if (idx >= 0) {
          this._extraObservers.splice(idx, 1);
          this.state.observers = Math.max(0, this.state.observers - 1);
        }
        r.observer = null;
      }
    }
    if (control.frozenGuard) {
      for (const type of control.frozenGuard.types) {
        control.el.removeEventListener(type, control.frozenGuard.handler, true);
      }
      control.frozenGuard = null;
    }
    if (control.frozenOriginals) {
      for (const [name, value] of Object.entries(control.frozenOriginals)) {
        if (value === null) el.removeAttribute(name);
        else el.setAttribute(name, value);
      }
      control.frozenOriginals = null;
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
    if (this._movedPanels && record.target && this._movedPanels.has(record.target)) return false;
    if (record.type === 'childList') {
      const nodes = [];
      for (const n of record.addedNodes) nodes.push(n);
      for (const n of record.removedNodes) nodes.push(n);
      if (nodes.length === 0) return false;
      return nodes.some((node) => {
        if (node.nodeType !== 1) return true;
        if (this._movedPanels && this._movedPanels.has(node)) return false;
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
    // Any boot still waiting on its snapshot capture belongs to the stopped
    // water: invalidate its token so a late resolution cannot revive the
    // renderer on a lost context or replace this failure reason.
    this.state.bootToken += 1;
    this._bootInFlight = false;
    window.clearTimeout(this._scrollIdleTimer);
    window.clearTimeout(this._themeRecaptureTimer);
    this._scrollIdleTimer = 0;
    this._scrollActive = false;
    this._themeRecaptureTimer = 0;
    this._themeRecaptureQueued = false;
    this._themeRecaptureInFlight = false;
    if (this._themeCaptureAbort) this._themeCaptureAbort.abort();
    this._themeCaptureAbort = null;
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
    if (trigger !== 'theme' && this._themeRecaptureTimer) {
      window.clearTimeout(this._themeRecaptureTimer);
      this._themeRecaptureTimer = 0;
    }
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
    const themeEpochAtStart = trigger === 'theme' ? this._themeEpoch : -1;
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
      const themeSignal = trigger === 'theme' && this._themeCaptureAbort ? this._themeCaptureAbort.signal : null;
      const snapshot = await captureBackdrop(this.root, {
        scale: dpr,
        maxTextureSide: maxSide,
        maxPixels: WF_WINDOW_MAX_PIXELS,
        window: win,
        cssCache: this._snapshotCssCache,
        // A theme change only rewrites inline colour tokens on the root; the
        // stylesheets (and their inlined @font-face data) are unchanged, so
        // the cached snapshot CSS can be reused instead of re-collecting it.
        refreshCss: trigger !== 'theme',
        signal: themeSignal,
      });
      if (token !== this.state.bootToken || this.state.destroyed) return false;
      if (trigger === 'theme' && themeEpochAtStart !== this._themeEpoch) return false;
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
        renderer.onProgramReady = () => {
          if (this.state.destroyed || this.state.mode !== 'webgl' || this.state.renderer !== renderer) return;
          this.state.needsRender = true;
          if (!document.hidden) this._ensureLoop();
        };
        renderer.init();
        this.state.renderer = renderer;
      }
      const renderer = this.state.renderer;
      const resumingWebgl = this.state.mode === 'webgl';
      this._registerPools();
      // On the first boot, prewarm every pool-kind program before WebGL mode
      // is announced, so scrolling to a new control kind never blocks on a
      // driver compile.  A refresh on an already-running renderer commits the
      // new snapshot right away: kinds added since boot (lazy bands, portals)
      // keep compiling in the background and are drawn as soon as they finish,
      // so a resize/recapture is never held behind a compile.
      if (!resumingWebgl) {
        await renderer.prewarmPrograms();
        if (token !== this.state.bootToken || this.state.destroyed || this.state.renderer !== renderer) return false;
        if (this.mq.matches) {
          this.state.reducedMotion = true;
          this._cancelLoop();
          this._setMode('css', 'reduced-motion');
          if (this._anyButtonBusy()) this._ensureLoop();
          return false;
        }
      }
      renderer.setBackdrop(snapshot, dpr, viewport);
      this.state.snapshot = snapshot;
      this.state.lastViewport = { width: viewport.width, height: viewport.height };
      this.state.captures += 1;
      this.state.lastDpr = dpr;
      this.state.lastSignature = this._layoutSignature();
      this._positionCanvas();
      this._syncTabGeometryAll();
      this.state.lastFailure = null;
      this._setMode('webgl', 'ready');
      if (resumingWebgl) {
        void renderer.prewarmPrograms().catch((err) => {
          if (this.state.destroyed || this.state.renderer !== renderer) return;
          this._stopWater('shader-failed', err);
        });
      }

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
      // A theme capture aborted by a newer theme click is expected cleanup,
      // not a capture failure.
      if (message === 'capture-superseded') return false;
      const reason = /snapshot|timed out|tainted|measurable layout/i.test(message)
        ? 'capture-failed'
        : 'shader-failed';
      this._stopWater(reason, err);
      return false;
    } finally {
      if (token === this.state.bootToken) this._bootInFlight = false;
      if (!this.state.destroyed) this._flushThemeRecaptureQueue();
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
    if (this._scrollActive) return;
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
        cssCache: this._snapshotCssCache,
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
      if (!this.state.destroyed) this._flushThemeRecaptureQueue();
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
    const hoverable = wfHoverable(control.kind);

    if (!this._pointerBound) {
      // One shared window listener per instance instead of one per control:
      // every control carried its own pointermove/up/cancel handler, so a
      // hover sweep paid N layout reads and handler calls per event.
      this._pointerBound = true;
      this._pointerActive = new Map();
      this._pointerHover = new Set();
      this._on(window, 'pointermove', (event) => this._handlePointerMove(event), { passive: true });
      this._on(window, 'pointerup', (event) => this._handlePointerEnd(event), { passive: true });
      this._on(window, 'pointercancel', (event) => this._handlePointerEnd(event), { passive: true });
    }

    this._on(poolEl, 'pointerdown', (event) => {
      if (control.frozen) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (control.kind === 'button' && control.state !== 'idle') return;

      pointer.activeId = event.pointerId;
      pointer.lastHover = null;
      let activeSet = this._pointerActive.get(event.pointerId);
      if (!activeSet) {
        activeSet = new Set();
        this._pointerActive.set(event.pointerId, activeSet);
      }
      activeSet.add(control);
      const loc = this._localUV(poolEl, event.clientX, event.clientY, true);
      pointer.lastActive = loc ? { u: loc.u, v: loc.v } : null;

      if (loc && this.state.mode === 'webgl') {
        pool.sim.splash(loc.u, loc.v, { poolW: loc.rect.width, poolH: loc.rect.height });
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });

    if (hoverable) {
      this._on(poolEl, 'pointerenter', (event) => {
        if (control.frozen) return;
        if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
        this._pointerHover.add(control);
        const loc = this._localUV(poolEl, event.clientX, event.clientY, true);
        control.hoverTarget = 1;
        if (loc) {
          control.hoverU = loc.u;
          control.hoverV = loc.v;
          pool.hoverU = loc.u;
          pool.hoverV = loc.v;
          if (this.state.mode === 'webgl') {
            // Landing meniscus: a domed ring under the pointer plus a softer
            // trailing swell, so entering the pool reads as water parting.
            // Buttons take the full stroke; other components a lighter one
            // scaled so wide pools keep the same wave energy.
            const weight = wfHoverWakeWeight(control.kind, loc.rect.width, loc.rect.height);
            pool.sim.stamp(loc.u, loc.v, {
              amp: -0.5 * weight,
              sigmaPx: 11,
              ring: 0.24 * weight,
              ringRadiusPx: 17,
              prevFactor: 0.6,
              poolW: loc.rect.width,
              poolH: loc.rect.height,
            });
            pool.sim.stamp(
              wfClamp(loc.u * 0.86 + 0.07, 0.08, 0.92),
              wfClamp(loc.v + 0.12, 0.12, 0.88),
              {
                amp: 0.18 * weight,
                sigmaPx: 8,
                ring: 0.08 * weight,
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
      if (control.frozen) return;
      if (pointer.activeId === null) pointer.lastHover = null;
      this._pointerHover.delete(control);
      if (hoverable && control.hoverTarget !== 0) {
        control.hoverTarget = 0;
        if (this.state.mode === 'webgl') this._ensureLoop();
      }
    });
  }

  _hoverControlAt(event) {
    const target = event.target;
    let poolEl = target && target.closest ? target.closest('.wf-pool') : null;
    if (!poolEl) {
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      poolEl = hit && hit.closest ? hit.closest('.wf-pool') : null;
    }
    if (!poolEl) return null;
    for (const control of this.controls) {
      if (control.poolEl === poolEl) return control;
    }
    return null;
  }

  _handlePointerEnd(event) {
    const activeSet = this._pointerActive.get(event.pointerId);
    if (!activeSet) return;
    for (const control of activeSet) {
      const pointer = control.pointer;
      if (pointer.activeId === event.pointerId) {
        pointer.activeId = null;
        pointer.lastActive = null;
      }
    }
    this._pointerActive.delete(event.pointerId);
  }

  _handlePointerMove(event) {
    const pointerId = event.pointerId;
    const activeSet = this._pointerActive.get(pointerId);
    if (activeSet) {
      for (const control of activeSet) {
        if (control.frozen) continue;
        const pointer = control.pointer;
        if (pointer.activeId !== pointerId) continue;
        const pool = control.pool;
        const poolEl = control.poolEl;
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
      }
    }

    // Mouse hover (no button pressed): leave a wake as the pointer crosses.
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
    const hovered = this._hoverControlAt(event);
    for (const control of Array.from(this._pointerHover)) {
      if (control === hovered) continue;
      if (control.frozen) continue;
      if (control.pointer.activeId === pointerId) continue;
      control.pointer.lastHover = null;
      const hoverable = wfHoverable(control.kind);
      if (hoverable && control.hoverTarget !== 0) {
        control.hoverTarget = 0;
        if (this.state.mode === 'webgl') this._ensureLoop();
      }
      this._pointerHover.delete(control);
    }
    if (!hovered || hovered.frozen) return;
    if (hovered.pointer.activeId === pointerId) return;
    const control = hovered;
    const pointer = control.pointer;
    const pool = control.pool;
    const poolEl = control.poolEl;
    const hoverable = wfHoverable(control.kind);
    const loc = this._localUV(poolEl, event.clientX, event.clientY, false);
    if (!loc) {
      pointer.lastHover = null;
      if (hoverable && control.hoverTarget !== 0) {
        control.hoverTarget = 0;
        if (this.state.mode === 'webgl') this._ensureLoop();
      }
      this._pointerHover.delete(control);
      return;
    }
    this._pointerHover.add(control);
    const isButton = control.kind === 'button';
    if (hoverable) {
      // Every hoverable pool carries the same water lens: it follows
      // the pointer while the pointer rests on the component.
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
      const wakeWeight = wfHoverWakeWeight(control.kind, loc.rect.width, loc.rect.height);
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
              amp: -0.105 * wakeWeight,
              sigmaPx: 9,
              ring: 0.06 * wakeWeight,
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

  /**
   * Pointer hover lens for portal pools (select option list, menu, combobox,
   * date/time/colour pickers, notification centre, popover, tooltip). Same
   * response as a pool's pointer: the lens sits under the pointer and a
   * gentle wake follows it across the rows.
   */
  _attachPortalHover(pool, el) {
    if (!pool || !el) return;
    let last = null;
    this._on(el, 'pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      const loc = this._localUV(el, event.clientX, event.clientY, true);
      pool.hoverTarget = 1;
      if (loc) {
        pool.hoverU = loc.u;
        pool.hoverV = loc.v;
        last = { u: loc.u, v: loc.v };
        if (this.state.mode === 'webgl') {
          const weight = wfHoverWakeWeight('selectmenu', loc.rect.width, loc.rect.height);
          pool.sim.stamp(loc.u, loc.v, {
            amp: -0.28 * weight,
            sigmaPx: 11,
            ring: 0.14 * weight,
            ringRadiusPx: 17,
            prevFactor: 0.6,
            poolW: loc.rect.width,
            poolH: loc.rect.height,
          });
        }
      }
      if (this.state.mode === 'webgl') {
        this.state.needsRender = true;
        this._ensureLoop();
      }
    });
    this._on(
      el,
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
        const loc = this._localUV(el, event.clientX, event.clientY, false);
        if (!loc) {
          pool.hoverTarget = 0;
          last = null;
          return;
        }
        const wasTarget = pool.hoverTarget;
        pool.hoverTarget = 1;
        pool.hoverU = loc.u;
        pool.hoverV = loc.v;
        if (this.state.mode === 'webgl') {
          this.state.needsRender = true;
          this._ensureLoop();
          if (!wasTarget) last = { u: loc.u, v: loc.v };
          if (last) {
            const dx = (loc.u - last.u) * loc.rect.width;
            const dy = (loc.v - last.v) * loc.rect.height;
            if (Math.hypot(dx, dy) >= 2.5) {
              const weight = wfHoverWakeWeight('selectmenu', loc.rect.width, loc.rect.height);
              pool.sim.wakeSegment(last.u, last.v, loc.u, loc.v, {
                poolW: loc.rect.width,
                poolH: loc.rect.height,
                amp: -0.105 * weight,
                sigmaPx: 9,
                ring: 0.06 * weight,
                ringRadiusPx: 14,
              });
              last = { u: loc.u, v: loc.v };
            }
          }
        }
      },
      { passive: true }
    );
    this._on(el, 'pointerleave', () => {
      last = null;
      if (pool.hoverTarget !== 0) {
        pool.hoverTarget = 0;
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
      const hoverable = wfHoverable(control.kind);
      if (hoverable) {
        if (advanceTime && dt > 0) {
          control.hover = wfApproach(control.hover, control.hoverTarget, 9, dt);
          if (Math.abs(control.hover - control.hoverTarget) < 0.004) control.hover = control.hoverTarget;
        }
        pool.hover = control.hover;
        pool.hoverU = control.hoverU;
        pool.hoverV = control.hoverV;
      } else {
        pool.hover = 0;
      }
      const hoverBusy = hoverable && Math.abs(control.hover - control.hoverTarget) > 0.002;
      if (control.kind === 'button') {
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
              mp.hover = wfApproach(mp.hover || 0, mp.hoverTarget || 0, 9, dt);
              if (Math.abs(mp.hover - (mp.hoverTarget || 0)) < 0.004) mp.hover = mp.hoverTarget || 0;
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
              Math.abs(menu.fillDisplay - menu.fillTarget) > 0.002 ||
              Math.abs((mp.hover || 0) - (mp.hoverTarget || 0)) > 0.002;
          } else {
            mp.focus = menu.focusDisplay;
            mp.fill = menu.fillDisplay;
            mp.current = 0;
            mp.alpha = 0;
            mp.hover = 0;
            mp.hoverTarget = 0;
            mp.hoverU = 0.5;
            mp.hoverV = 0.5;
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
      } else if (control.kind === 'menu' || control.kind === 'fountainmenu') {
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
      } else if (control.kind === 'dialog' || control.kind === 'puddledialog') {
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
      } else if (control.kind === 'tooltip' || control.kind === 'driptooltip') {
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
      } else if (control.kind === 'number') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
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
      } else if (control.kind === 'code') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = typeof control.codeState.focus === 'number' ? control.codeState.focus : 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'search') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.searchState.caret;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'date') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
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
      } else if (control.kind === 'time') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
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
      } else if (control.kind === 'color') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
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
      } else if (control.kind === 'filedrop') {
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
      } else if (control.kind === 'range') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        const r = control.range;
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = r
          ? this._rangeFraction(r, r.active === 'min' ? r.lo : r.hi)
          : 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.rangeStart = r ? this._rangeFraction(r, r.lo) : 0;
        pool.rangeEnd = r ? this._rangeFraction(r, r.hi) : 1;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'rating') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        const r = control.rating;
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        if (r && r.max > 0) {
          const shown = r.hover > 0 ? r.hover : r.value != null ? r.value : r.max / 2;
          pool.focus = wfClamp((shown - 0.5) / r.max, 0.05, 0.95);
        } else {
          pool.focus = 0.5;
        }
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'tag') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.tag ? control.tag.caret : 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'password') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.5);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.password ? control.password.caret : 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'calendar') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        const cal = control.calendar;
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = cal ? cal.focusX : 0.5;
        pool.focusY = cal ? cal.focusY : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'breadcrumb') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus || 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'pagination') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus || 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'stepper') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        const st = control.stepper;
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = st ? st.focusX : 0.5;
        pool.focusY = st ? st.focusY : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'tree') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
        }
        const tr = control.tree;
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = tr ? tr.focusX : 0.5;
        pool.focusY = tr ? tr.focusY : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'bottomtabs') {
        if (advanceTime && dt > 0) {
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = 0;
        pool.current = control.current;
        pool.focus = control.focus || 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012;
      } else if (control.kind === 'commandpalette') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'toc') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus || 0.5;
        pool.focusY = pool.focusY === undefined ? 0.5 : pool.focusY;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'notifications') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'drawer') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'popover') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 9, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'alert') {
        const al = control.alert;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = al ? WF_ALERT_ZONE[al.level] || 0 : 0;
        pool.animating = !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'skeleton') {
        const sk = control.skeleton;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
          if (sk && sk.state === 'loading') pool.flowPhase += dt * 1.2;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = sk && sk.state === 'loading' ? true : !pool.sim.still || control.current > 0.012 || Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'spinner') {
        if (advanceTime && dt > 0) pool.flowPhase += dt * 2.0;
        pool.fill = WF_SPINNER_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = true;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = true;
      } else if (control.kind === 'empty') {
        const em = control.empty;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.2);
          if (control.current < 0.012) control.current = 0;
          if (em) {
            em.focusDisplay = wfApproach(em.focusDisplay === undefined ? 0.5 : em.focusDisplay, em.focusTarget === undefined ? 0.5 : em.focusTarget, 11, dt);
          }
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.focusY = em && em.focusDisplay !== undefined ? em.focusDisplay : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          !!(em && Math.abs((em.focusDisplay === undefined ? 0.5 : em.focusDisplay) - (em.focusTarget === undefined ? 0.5 : em.focusTarget)) > 0.002);
      } else if (control.kind === 'avatar') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = control.avatar ? WF_AVATAR_ZONE[control.avatar.level] || 0 : 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'progressring') {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 6.5, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.alpha = 1;
        pool.zone = 0;
        pool.indeterminate = !!control.progressState.indeterminate;
        pool.animating =
          !pool.sim.still ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          !!control.progressState.indeterminate;
      } else if (control.kind === 'datagrid') {
        const dg = control.datagrid;
        if (advanceTime && dt > 0) {
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
          if (dg) {
            dg.focusDisplay = wfApproach(dg.focusDisplay === undefined ? 0.5 : dg.focusDisplay, dg.focusTarget === undefined ? 0.5 : dg.focusTarget, 11, dt);
          }
        }
        pool.fill = WF_DATAGRID_FILL;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.focusY = dg && dg.focusDisplay !== undefined ? dg.focusDisplay : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          !!(dg && Math.abs((dg.focusDisplay === undefined ? 0.5 : dg.focusDisplay) - (dg.focusTarget === undefined ? 0.5 : dg.focusTarget)) > 0.002);
      } else if (control.kind === 'accordion') {
        const ac = control.accordionState;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 10, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
          if (ac) {
            ac.focusDisplay = wfApproach(ac.focusDisplay === undefined ? 0.5 : ac.focusDisplay, ac.focusTarget === undefined ? 0.5 : ac.focusTarget, 11, dt);
          }
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.focusY = ac && ac.focusDisplay !== undefined ? ac.focusDisplay : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          !!(ac && Math.abs((ac.focusDisplay === undefined ? 0.5 : ac.focusDisplay) - (ac.focusTarget === undefined ? 0.5 : ac.focusTarget)) > 0.002);
      } else if (control.kind === 'list' || control.kind === 'streamlist') {
        const li = control.list;
        if (advanceTime && dt > 0) {
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
          if (li) {
            li.focusDisplay = wfApproach(li.focusDisplay === undefined ? 0.5 : li.focusDisplay, li.focusTarget === undefined ? 0.5 : li.focusTarget, 11, dt);
          }
        }
        pool.fill = wfListFill(control.kind);
        pool.current = control.current;
        pool.focus = control.focus;
        pool.focusY = li && li.focusDisplay !== undefined ? li.focusDisplay : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          !!(li && Math.abs((li.focusDisplay === undefined ? 0.5 : li.focusDisplay) - (li.focusTarget === undefined ? 0.5 : li.focusTarget)) > 0.002);
      } else if (control.kind === 'timeline') {
        const tl = control.timeline;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.4);
          if (control.current < 0.012) control.current = 0;
          if (tl) {
            tl.focusDisplay = wfApproach(tl.focusDisplay === undefined ? 0.5 : tl.focusDisplay, tl.focusTarget === undefined ? 0.5 : tl.focusTarget, 11, dt);
          }
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = control.focus;
        pool.focusY = tl && tl.focusDisplay !== undefined ? tl.focusDisplay : 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          !!(tl && Math.abs((tl.focusDisplay === undefined ? 0.5 : tl.focusDisplay) - (tl.focusTarget === undefined ? 0.5 : tl.focusTarget)) > 0.002);
      } else if (control.kind === 'stat') {
        const st = control.stat;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = st ? WF_STAT_ZONE[st.level] || 0 : 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002;
      } else if (control.kind === 'sparkline') {
        pool.fill = WF_SPARKLINE_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (control.kind === 'divider') {
        pool.fill = WF_DIVIDER_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (control.kind === 'wave') {
        pool.fill = WF_WAVE_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (control.kind === 'bubbles') {
        pool.fill = WF_BUBBLES_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (control.kind === 'tidechart') {
        pool.fill = WF_TIDECHART_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (control.kind === 'rain') {
        pool.fill = WF_RAIN_FILL;
        pool.current = 0;
        pool.focus = 0.5;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating = !pool.sim.still;
      } else if (
        control.kind === 'codeblock' ||
        control.kind === 'scrollarea' ||
        control.kind === 'imagezoom' ||
        control.kind === 'backtotop' ||
        control.kind === 'sticky' ||
        control.kind === 'gauge' ||
        control.kind === 'frozen'
      ) {
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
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
      } else if (control.kind === 'carousel') {
        const ca = control.carousel;
        const carTarget = ca ? wfClamp((ca.index + 0.5) / Math.max(1, ca.slides.length), 0.05, 0.95) : 0.5;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
          pool.focus = wfApproach(pool.focus === undefined ? 0.5 : pool.focus, carTarget, 10, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          Math.abs((pool.focus === undefined ? 0.5 : pool.focus) - carTarget) > 0.002;
      } else if (control.kind === 'split') {
        const sp = control.split;
        const splitTarget = sp ? wfClamp(sp.ratio, 0.04, 0.96) : 0.5;
        if (advanceTime && dt > 0) {
          control.fillDisplay = wfApproach(control.fillDisplay, control.fillTarget, 8, dt);
          control.current *= Math.exp(-dt * 2.3);
          if (control.current < 0.012) control.current = 0;
          pool.focus = wfApproach(pool.focus === undefined ? 0.5 : pool.focus, splitTarget, 14, dt);
        }
        pool.fill = control.fillDisplay;
        pool.current = control.current;
        pool.focusY = 0.5;
        pool.indeterminate = false;
        pool.alpha = 1;
        pool.zone = 0;
        pool.animating =
          !pool.sim.still ||
          control.current > 0.012 ||
          Math.abs(control.fillDisplay - control.fillTarget) > 0.002 ||
          Math.abs((pool.focus === undefined ? 0.5 : pool.focus) - splitTarget) > 0.002;
      }
      if (hoverable && control.kind !== 'button' && hoverBusy) pool.animating = true;
      if ((control.kind === 'menu' || control.kind === 'fountainmenu') && control.menu.pool) {
        if (this._syncPortalPool(control, control.menu, 'menu', dt, advanceTime)) anyAnimating = true;
      } else if ((control.kind === 'tooltip' || control.kind === 'driptooltip') && control.tooltip.pool) {
        if (this._syncPortalPool(control, control.tooltip, 'tooltip', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'combobox' && control.combobox.pool) {
        if (this._syncPortalPool(control, control.combobox, 'combobox', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'date' && control.date && control.date.pool) {
        if (this._syncPortalPool(control, control.date, 'date', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'time' && control.time && control.time.pool) {
        if (this._syncPortalPool(control, control.time, 'time', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'color' && control.color && control.color.pool) {
        if (this._syncPortalPool(control, control.color, 'color', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'notifications' && control.notifs && control.notifs.pool) {
        if (this._syncPortalPool(control, control.notifs, 'notifs', dt, advanceTime)) anyAnimating = true;
      } else if (control.kind === 'popover' && control.popover && control.popover.pool) {
        if (this._syncPortalPool(control, control.popover, 'popover', dt, advanceTime)) anyAnimating = true;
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
        mp.hover = wfApproach(mp.hover || 0, mp.hoverTarget || 0, 9, dt);
        if (Math.abs(mp.hover - (mp.hoverTarget || 0)) < 0.004) mp.hover = mp.hoverTarget || 0;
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
        Math.abs((mp.hover || 0) - (mp.hoverTarget || 0)) > 0.002 ||
        (type === 'tooltip' && popup.presenceDisplay < 0.998);
    } else {
      mp.focus = popup.focusDisplay;
      mp.focusY = popup.focusDisplay;
      mp.fill = popup.fillDisplay;
      mp.current = 0;
      mp.indeterminate = false;
      mp.zone = 0;
      mp.hover = 0;
      mp.hoverTarget = 0;
      mp.hoverU = 0.5;
      mp.hoverV = 0.5;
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
          control.kind === 'combobox' ||
          control.kind === 'number' ||
          control.kind === 'code' ||
          control.kind === 'search' ||
          control.kind === 'date' ||
          control.kind === 'time' ||
          control.kind === 'color' ||
          control.kind === 'filedrop' ||
          control.kind === 'range' ||
          control.kind === 'rating' ||
          control.kind === 'tag' ||
          control.kind === 'password' ||
          control.kind === 'calendar' ||
          control.kind === 'breadcrumb' ||
          control.kind === 'pagination' ||
          control.kind === 'stepper' ||
          control.kind === 'tree' ||
          control.kind === 'bottomtabs' ||
          control.kind === 'commandpalette' ||
          control.kind === 'toc' ||
          control.kind === 'notifications' ||
          control.kind === 'drawer' ||
          control.kind === 'popover' ||
          control.kind === 'alert' ||
          control.kind === 'skeleton' ||
          control.kind === 'spinner' ||
          control.kind === 'empty' ||
          control.kind === 'avatar' ||
          control.kind === 'progressring' ||
          control.kind === 'datagrid' ||
          control.kind === 'accordion' ||
          control.kind === 'list' ||
          control.kind === 'timeline' ||
          control.kind === 'stat' ||
          control.kind === 'sparkline' ||
          control.kind === 'codeblock' ||
          control.kind === 'carousel' ||
          control.kind === 'imagezoom' ||
          control.kind === 'divider' ||
          control.kind === 'scrollarea' ||
          control.kind === 'split' ||
          control.kind === 'backtotop' ||
          control.kind === 'sticky' ||
          control.kind === 'wave' ||
          control.kind === 'gauge' ||
          control.kind === 'bubbles' ||
          control.kind === 'driptooltip' ||
          control.kind === 'fountainmenu' ||
          control.kind === 'streamlist' ||
          control.kind === 'puddledialog' ||
          control.kind === 'frozen' ||
          control.kind === 'rain' ||
          control.kind === 'tidechart'
        ) {
          let settling = false;
          if (control.kind === 'table') {
            settling = Math.abs(control.table.focusDisplay - control.table.focusTarget) > 0.002;
          }
          if (control.kind === 'spinner') settling = true;
          if (control.kind === 'progressring' && control.progressState && control.progressState.indeterminate) settling = true;
          if (control.kind === 'datagrid' && control.datagrid) {
            settling = settling || Math.abs(control.datagrid.focusDisplay - control.datagrid.focusTarget) > 0.002;
          }
          if (control.kind === 'accordion' && control.accordionState) {
            settling = settling || Math.abs((control.accordionState.focusDisplay === undefined ? 0.5 : control.accordionState.focusDisplay) - (control.accordionState.focusTarget === undefined ? 0.5 : control.accordionState.focusTarget)) > 0.002;
          }
          if ((control.kind === 'list' || control.kind === 'streamlist') && control.list) {
            settling = settling || Math.abs((control.list.focusDisplay === undefined ? 0.5 : control.list.focusDisplay) - (control.list.focusTarget === undefined ? 0.5 : control.list.focusTarget)) > 0.002;
          }
          if (control.kind === 'timeline' && control.timeline) {
            settling = settling || Math.abs((control.timeline.focusDisplay === undefined ? 0.5 : control.timeline.focusDisplay) - (control.timeline.focusTarget === undefined ? 0.5 : control.timeline.focusTarget)) > 0.002;
          }
          if (control.kind === 'carousel' && control.carousel) {
            const carTarget = wfClamp((control.carousel.index + 0.5) / Math.max(1, control.carousel.slides.length), 0.05, 0.95);
            settling = settling || Math.abs((pool.focus === undefined ? 0.5 : pool.focus) - carTarget) > 0.002;
          }
          if (control.kind === 'split' && control.split) {
            settling = settling || Math.abs((pool.focus === undefined ? 0.5 : pool.focus) - wfClamp(control.split.ratio, 0.04, 0.96)) > 0.002;
          }
          if (control.kind === 'empty' && control.empty) {
            settling = settling || Math.abs((control.empty.focusDisplay === undefined ? 0.5 : control.empty.focusDisplay) - (control.empty.focusTarget === undefined ? 0.5 : control.empty.focusTarget)) > 0.002;
          }
          if (control.kind === 'skeleton' && control.skeleton && control.skeleton.state === 'loading') settling = true;
          if (control.kind === 'notifications' && control.notifs.open && control.notifs.pool) {
            const p = control.notifs;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'popover' && control.popover.open && control.popover.pool) {
            const p = control.popover;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          }
          if ((control.kind === 'menu' || control.kind === 'fountainmenu') && control.menu.open && control.menu.pool) {
            const p = control.menu;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'combobox' && control.combobox.open && control.combobox.pool) {
            const p = control.combobox;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'date' && control.date && control.date.open && control.date.pool) {
            const p = control.date;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'time' && control.time && control.time.open && control.time.pool) {
            const p = control.time;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if (control.kind === 'color' && control.color && control.color.open && control.color.pool) {
            const p = control.color;
            settling = settling || p.current > 0.012 || !p.pool.sim.still ||
              Math.abs(p.focusDisplay - p.focusTarget) > 0.002 ||
              Math.abs(p.fillDisplay - p.fillTarget) > 0.002;
          } else if ((control.kind === 'tooltip' || control.kind === 'driptooltip') && control.tooltip.pool) {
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
      if (
        modeWebgl &&
        visible &&
        control.kind !== 'button' &&
        wfHoverable(control.kind) &&
        !control.frozen &&
        Math.abs(control.hover - control.hoverTarget) > 0.002
      ) {
        // Keep the loop alive while a hover lens is fading in or out.
        active = true;
        this.state.needsRender = true;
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
        if (visible && control.kind === 'notifications' && control.notifs.open && control.notifs.pool && !control.notifs.pool.sim.still) {
          active = true;
          control.notifs.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'popover' && control.popover.open && control.popover.pool && !control.popover.pool.sim.still) {
          active = true;
          control.popover.pool.sim.tick(dt);
          this.state.needsRender = true;
        }
        if (
          visible &&
          (control.kind === 'menu' || control.kind === 'fountainmenu') &&
          control.menu.open &&
          control.menu.pool &&
          !control.menu.pool.sim.still
        ) {
          active = true;
          control.menu.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'combobox' && control.combobox.open && control.combobox.pool && !control.combobox.pool.sim.still) {
          active = true;
          control.combobox.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'date' && control.date && control.date.open && control.date.pool && !control.date.pool.sim.still) {
          active = true;
          control.date.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'time' && control.time && control.time.open && control.time.pool && !control.time.pool.sim.still) {
          active = true;
          control.time.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (visible && control.kind === 'color' && control.color && control.color.open && control.color.pool && !control.color.pool.sim.still) {
          active = true;
          control.color.pool.sim.tick(dt);
          this.state.needsRender = true;
        } else if (
          visible &&
          (control.kind === 'tooltip' || control.kind === 'driptooltip') &&
          control.tooltip.pool &&
          (control.tooltip.shown || control.tooltip.pool.alpha > 0.002) &&
          !control.tooltip.pool.sim.still
        ) {
          active = true;
          control.tooltip.pool.sim.tick(dt);
          this.state.needsRender = true;
        }
        const portal =
          control.kind === 'select' ? control.selectMenu
          : control.kind === 'menu' || control.kind === 'fountainmenu' ? control.menu
          : control.kind === 'tooltip' || control.kind === 'driptooltip' ? control.tooltip
          : control.kind === 'combobox' ? control.combobox
          : control.kind === 'date' ? control.date
          : control.kind === 'time' ? control.time
          : control.kind === 'color' ? control.color
          : control.kind === 'notifications' ? control.notifs
          : control.kind === 'popover' ? control.popover
          : null;
        if (
          visible &&
          portal &&
          portal.pool &&
          Math.abs((portal.pool.hover || 0) - (portal.pool.hoverTarget || 0)) > 0.002
        ) {
          active = true;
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
      hoverTarget: wfRound(control.hoverTarget || 0, 3),
      hoverable: wfHoverable(control.kind) && !control.frozen,
      frozen: !!control.frozen,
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
