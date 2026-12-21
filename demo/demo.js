/**
 * Shared page wiring for the Waterflow UI site (launch page, docs pages and
 * the kept demo test fixture).
 *
 * The library (../dist/waterflow.min.js) mounts the canvas, wraps the real
 * controls and drives the water.  This file only handles what is specific to
 * the pages: the renderer status pill, the theme dock, the docs contents
 * drawer and its focus trap, the "On this page" scrollspy, the copy buttons, the
 * readouts beside each live control, the launch page's way in to /docs/ and —
 * on the demo fixture only — the welcome launch screen.
 */

import * as Waterflow from '../dist/waterflow.min.js';

const MOODS = [
  { max: 25, label: 'SLACK', word: 'slack' },
  { max: 55, label: 'DRIFT', word: 'gentle drift' },
  { max: 80, label: 'FLOW', word: 'steady flow' },
  { max: 100, label: 'RIP', word: 'strong rip' },
];

const PRESETS = ['water', 'orange', 'grape', 'apple', 'berry', 'matcha', 'rose', 'midnight'];

const pageEl = document.getElementById('page');
const rawPage = document.body.dataset.page;
const pageKind = rawPage === 'docs' ? 'docs' : rawPage === 'launch' ? 'launch' : 'demo';

const statusPillEl = document.getElementById('wf-status');
const statusTextEl = document.getElementById('wf-status-text');
const sliderEl = document.getElementById('current-range');
const valueEl = document.getElementById('current-value');
const moodEl = document.getElementById('current-mood');

const modeSwitchEl = document.getElementById('mode-switch');
const modeStatusEl = document.getElementById('mode-status');

const tabsEl = document.getElementById('tide-tabs');
const tabsReadoutEl = document.getElementById('tabs-readout');

const progressEl = document.getElementById('fill-progress');
const progressValueEl = document.getElementById('fill-value');
const fillButtonEl = document.getElementById('fill-button');

const toastEl = document.getElementById('demo-toast');
const toastButtonEl = document.getElementById('toast-button');
const toastStatusEl = document.getElementById('toast-status');

const fieldEl = document.getElementById('log-field');
const fieldReadoutEl = document.getElementById('field-readout');

const radiosEl = document.getElementById('anchorage-radios');
const radiosReadoutEl = document.getElementById('radios-readout');

const disclosureEl = document.getElementById('detail-toggle');
const disclosureReadoutEl = document.getElementById('disclosure-readout');

const meterEl = document.getElementById('salt-meter');
const meterValueEl = document.getElementById('meter-value');
const meterZoneEl = document.getElementById('meter-zone');
const meterButtonEl = document.getElementById('meter-button');

const checkboxEl = document.getElementById('checkbox-sample');
const checkboxReadoutEl = document.getElementById('checkbox-readout');
const checkboxMixedEl = document.getElementById('checkbox-mixed');

const selectEl = document.getElementById('depth-select');
const selectReadoutEl = document.getElementById('select-readout');

const togglesEl = document.getElementById('alert-toggles');
const toggleReadoutEl = document.getElementById('toggle-readout');

const textareaEl = document.getElementById('log-body');
const textareaReadoutEl = document.getElementById('textarea-readout');

const menuTriggerEl = document.getElementById('tide-menu-trigger');
const menuReadoutEl = document.getElementById('menu-readout');

const dialogTriggerEl = document.getElementById('tide-dialog-trigger');
const dialogReadoutEl = document.getElementById('dialog-readout');

const tooltipTriggerEl = document.getElementById('tide-tooltip-trigger');
const tooltipReadoutEl = document.getElementById('tooltip-readout');

const badgeEl = document.getElementById('tide-badge');
const badgeReadoutEl = document.getElementById('badge-readout');
const badgeButtonEl = document.getElementById('badge-button');

const tableEl = document.getElementById('tide-table');
const tableReadoutEl = document.getElementById('table-readout');

const comboboxEl = document.getElementById('spot-combobox');
const comboboxReadoutEl = document.getElementById('combobox-readout');

const numberEl = document.getElementById('tide-number');
const numberReadoutEl = document.getElementById('number-readout');

const codeEl = document.getElementById('tide-code');
const codeReadoutEl = document.getElementById('code-readout');

const searchEl = document.getElementById('tide-search');
const searchReadoutEl = document.getElementById('search-readout');

const dateEl = document.getElementById('tide-date');
const dateReadoutEl = document.getElementById('date-readout');

const timeEl = document.getElementById('tide-time');
const timeReadoutEl = document.getElementById('time-readout');

const colorEl = document.getElementById('tide-color');
const colorReadoutEl = document.getElementById('color-readout');

const filedropEl = document.getElementById('tide-files');
const filedropReadoutEl = document.getElementById('filedrop-readout');

const rangeEl = document.getElementById('tide-range');
const rangeReadoutEl = document.getElementById('range-readout');

const ratingEl = document.getElementById('tide-rating');
const ratingReadoutEl = document.getElementById('rating-readout');

const tagEl = document.getElementById('tide-tags');
const tagReadoutEl = document.getElementById('tag-readout');

const passwordEl = document.getElementById('tide-password');
const passwordReadoutEl = document.getElementById('password-readout');

const calendarEl = document.getElementById('tide-calendar');
const calendarReadoutEl = document.getElementById('calendar-readout');

const breadcrumbEl = document.getElementById('tide-breadcrumb');
const breadcrumbReadoutEl = document.getElementById('breadcrumb-readout');

const paginationEl = document.getElementById('tide-pagination');
const paginationReadoutEl = document.getElementById('pagination-readout');

const stepperEl = document.getElementById('tide-stepper');
const stepperReadoutEl = document.getElementById('stepper-readout');

const treeEl = document.getElementById('tide-tree');
const treeReadoutEl = document.getElementById('tree-readout');

const bottomtabsEl = document.getElementById('tide-bottomtabs');
const bottomtabsReadoutEl = document.getElementById('bottomtabs-readout');

const themeDockEl = document.getElementById('theme-dock');
const themeButtons = themeDockEl ? Array.from(themeDockEl.querySelectorAll('[data-theme]')) : [];

const navEl = document.getElementById('docs-nav');
const navToggleEl = document.getElementById('docs-nav-toggle');
const navCloseEl = document.getElementById('docs-nav-close');
const navScrimEl = document.getElementById('docs-nav-scrim');
const navLinks = navEl ? Array.from(navEl.querySelectorAll('.site-index__link, .site-index__home')) : [];

const rootEl = document.documentElement;

const TOAST_MESSAGES = [
  'Tide logged — the lagoon is calm.',
  'A drop landed: your note is saved.',
  'Waterline reached. Time to breathe.',
];

let toastIndex = 0;

function moodFor(value) {
  for (const mood of MOODS) if (value <= mood.max) return mood;
  return MOODS[MOODS.length - 1];
}

function renderStatus({ mode, reason }) {
  if (!statusPillEl) return;
  statusPillEl.dataset.mode = mode;
  statusPillEl.dataset.reason = reason;
  if (mode === 'webgl') {
    statusTextEl.textContent = 'LIVE WATER';
    statusPillEl.title = 'WebGL2 water renderer active — one shared canvas over a captured page';
  } else if (reason === 'booting') {
    statusTextEl.textContent = 'WAKING WATER';
  } else {
    statusTextEl.textContent = 'STILL WATER · CSS';
    const why =
      {
        'reduced-motion': 'reduced motion is on',
        'webgl2-unavailable': 'WebGL2 is not available',
        'capture-failed': 'the page snapshot could not be captured',
        'shader-failed': 'the WebGL2 renderer could not start',
        'context-lost': 'the WebGL2 context was lost',
      }[reason] || reason;
    statusPillEl.title = `Plain CSS still-water fallback — ${why}`;
  }
}

function setSliderVisual(raw) {
  const value = Math.min(100, Math.max(0, Math.round(Number(raw) || 0)));
  if (valueEl) valueEl.textContent = String(value);
  const mood = moodFor(value);
  if (moodEl) moodEl.textContent = mood.label;
  sliderEl.setAttribute('aria-valuetext', `${value} percent, ${mood.word}`);
}

function renderSwitchStatus() {
  if (!modeSwitchEl || !modeStatusEl) return;
  modeStatusEl.textContent = modeSwitchEl.checked ? 'ON · channel open' : 'OFF · channel closed';
  modeStatusEl.setAttribute('data-water-on', modeSwitchEl.checked ? 'true' : 'false');
}

function renderTabsReadout(detail) {
  if (!tabsReadoutEl || !tabsEl) return;
  const active =
    detail && Number.isInteger(detail.index)
      ? detail.index
      : Array.from(tabsEl.querySelectorAll('[role="tab"]')).findIndex(
          (tab) => tab.getAttribute('aria-selected') === 'true'
        );
  const tabs = Array.from(tabsEl.querySelectorAll('[role="tab"]'));
  const tab = tabs[Math.max(0, active)] || tabs[0];
  tabsReadoutEl.textContent = tab ? `SELECTED · ${tab.textContent.trim().toUpperCase()}` : '';
}

function renderProgress(detail) {
  if (!progressEl || !progressValueEl) return;
  let percent = 0;
  let indeterminate = false;
  if (detail) {
    percent = detail.percent;
    indeterminate = !!detail.indeterminate;
  } else {
    const max = Number(progressEl.max) || 1;
    indeterminate = !progressEl.hasAttribute('value');
    percent = indeterminate ? 0 : Math.min(1, Math.max(0, progressEl.value / max));
  }
  progressValueEl.textContent = indeterminate ? '—' : `${Math.round(percent * 100)}%`;
  progressEl.setAttribute('aria-valuetext', indeterminate ? 'filling' : `${Math.round(percent * 100)} percent`);
}

function renderToastStatus(state, message) {
  if (!toastStatusEl) return;
  if (state === 'shown') toastStatusEl.textContent = 'SHOWN · TAP THE TOAST TO DISMISS';
  else if (state === 'hidden' && message === '') toastStatusEl.textContent = 'READY · TAP TO DROP';
}

function renderFieldReadout(detail) {
  if (!fieldReadoutEl || !fieldEl) return;
  const length = detail && typeof detail.length === 'number' ? detail.length : String(fieldEl.value || '').length;
  fieldReadoutEl.textContent = length > 0 ? `${length} ${length === 1 ? 'CHAR' : 'CHARS'} · FILL ${Math.round(((detail && detail.percent) || 0) * 100)}%` : 'EMPTY · 0 CHARS';
}

function renderRadiosReadout(detail) {
  if (!radiosReadoutEl || !radiosEl) return;
  let active = null;
  if (detail && typeof detail.value === 'string') {
    active = radiosEl.querySelector(`input[type="radio"][value="${detail.value}"]`);
  }
  if (!active) active = radiosEl.querySelector('input[type="radio"]:checked');
  const label = active && active.closest('label') ? active.closest('label').textContent.trim() : '';
  radiosReadoutEl.textContent = label ? `ANCHORED · ${label.toUpperCase()}` : 'NO ANCHORAGE';
}

function renderDisclosureReadout(detail) {
  if (!disclosureReadoutEl || !disclosureEl) return;
  const expanded = detail && typeof detail.expanded === 'boolean'
    ? detail.expanded
    : disclosureEl.getAttribute('aria-expanded') === 'true';
  disclosureReadoutEl.textContent = expanded ? 'OPEN · PANEL SHOWN' : 'CLOSED · PANEL HIDDEN';
}

function renderMeterReadout(detail) {
  if (!meterEl) return;
  let value = 68;
  let zone = 'suboptimum';
  if (detail) {
    value = detail.value;
    zone = detail.zone || zone;
  } else {
    value = Number(meterEl.value) || 0;
    const optimum = Number(meterEl.getAttribute('optimum'));
    const low = Number(meterEl.getAttribute('low'));
    const high = Number(meterEl.getAttribute('high'));
    if (optimum < low) zone = value <= low ? 'optimum' : value <= high ? 'suboptimum' : 'poor';
    else if (optimum > high) zone = value >= high ? 'optimum' : value >= low ? 'suboptimum' : 'poor';
    else zone = value >= low && value <= high ? 'optimum' : 'suboptimum';
  }
  if (meterValueEl) meterValueEl.textContent = String(Math.round(value));
  if (meterZoneEl) meterZoneEl.textContent = `ZONE · ${String(zone).toUpperCase()}`;
  meterEl.setAttribute('aria-valuetext', `${Math.round(value)} out of 100, ${zone}`);
}

function renderCheckboxReadout(detail) {
  if (!checkboxReadoutEl || !checkboxEl) return;
  const mixed = detail && typeof detail.indeterminate === 'boolean' ? detail.indeterminate : checkboxEl.indeterminate;
  const checked = detail && typeof detail.checked === 'boolean' ? detail.checked : checkboxEl.checked;
  const pct = Math.round((mixed ? 0.5 : checked ? 0.94 : 0.2) * 100);
  checkboxReadoutEl.textContent = mixed
    ? `MIXED · ${pct}%`
    : checked
      ? `CHECKED · ${pct}%`
      : `UNCHECKED · ${pct}%`;
}

function renderSelectReadout(detail) {
  if (!selectReadoutEl || !selectEl) return;
  let label = detail && typeof detail.label === 'string' ? detail.label : '';
  if (!label) {
    const opt = selectEl.options[selectEl.selectedIndex];
    label = opt ? opt.textContent.trim() : '';
  }
  selectReadoutEl.textContent = label ? `DEPTH · ${label.toUpperCase()}` : 'DEPTH · NONE';
}

function renderToggleReadout(detail) {
  if (!toggleReadoutEl || !togglesEl) return;
  let names = null;
  if (detail && Array.isArray(detail.pressed)) {
    const lookup = new Map(
      Array.from(togglesEl.querySelectorAll('button[aria-pressed]')).map((btn) => [
        btn.getAttribute('data-value') || btn.id || btn.textContent.trim(),
        btn,
      ])
    );
    names = detail.pressed.map((value) => {
      const btn = lookup.get(value);
      return btn ? btn.textContent.trim() : String(value);
    });
  }
  if (!names) {
    names = Array.from(togglesEl.querySelectorAll('button[aria-pressed="true"]')).map((btn) =>
      btn.textContent.trim()
    );
  }
  const total = togglesEl.querySelectorAll('button[aria-pressed]').length;
  toggleReadoutEl.textContent = names.length
    ? `ACTIVE · ${names.join(', ').toUpperCase()} (${names.length} OF ${total})`
    : `NONE · 0 OF ${total}`;
}

function renderTextareaReadout(detail) {
  if (!textareaReadoutEl || !textareaEl) return;
  const value = String(textareaEl.value || '');
  const length = detail && typeof detail.length === 'number' ? detail.length : value.length;
  const lines =
    detail && typeof detail.lines === 'number'
      ? detail.lines
      : value
        ? value.split(/\r?\n|\r/).length
        : 0;
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : 0.2;
  textareaReadoutEl.textContent = length > 0
    ? `${length} ${length === 1 ? 'CHAR' : 'CHARS'} · ${lines} ${lines === 1 ? 'LINE' : 'LINES'} · ${Math.round(percent * 100)}%`
    : 'EMPTY · 0 LINES · 20%';
}

function renderMenuReadout(detail) {
  if (!menuReadoutEl) return;
  const open = !!(detail && detail.open);
  menuReadoutEl.textContent = open ? 'OPEN · 88% · ARROWS MOVE' : 'CLOSED · 34% · NO ACTIVE ROW';
}

function renderDialogReadout(detail) {
  if (!dialogReadoutEl) return;
  const open = !!(detail && detail.open);
  dialogReadoutEl.textContent = open ? 'OPEN · 90% · MODAL' : 'CLOSED · 42%';
}

function renderTooltipReadout(detail) {
  if (!tooltipReadoutEl) return;
  const shown = !!(detail && (detail.open || detail.state === 'shown'));
  tooltipReadoutEl.textContent = shown ? 'SHOWN · 48% · BUBBLE 62%' : 'HIDDEN · 48%';
}

const BADGE_PERCENT = { low: 0.32, mid: 0.56, high: 0.84 };

function renderBadgeReadout(detail) {
  if (!badgeReadoutEl || !badgeEl) return;
  const level =
    detail && typeof detail.level === 'string'
      ? detail.level
      : badgeEl.getAttribute('data-water-level') || 'mid';
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : BADGE_PERCENT[level] || 0.56;
  badgeReadoutEl.textContent = `${level.toUpperCase()} · ${Math.round(percent * 100)}% · LEVEL SETTABLE`;
}

function renderTableReadout(detail) {
  if (!tableReadoutEl) return;
  if (!detail) {
    const rows = tableEl && tableEl.tBodies[0] ? tableEl.tBodies[0].rows.length : 0;
    tableReadoutEl.textContent = `${rows} ROWS · NOT SORTED`;
    return;
  }
  const rows = typeof detail.rows === 'number' ? detail.rows : 0;
  const column = String(detail.column || '').toUpperCase();
  const direction = String(detail.direction || '').toUpperCase();
  tableReadoutEl.textContent = `${rows} ROWS · ${column} · ${direction}`;
}

function renderComboboxReadout(detail) {
  if (!comboboxReadoutEl || !comboboxEl) return;
  if (detail && detail.state === 'selected' && typeof detail.label === 'string') {
    comboboxReadoutEl.textContent = `${detail.label.toUpperCase()} · SELECTED`;
    return;
  }
  const options = document.querySelectorAll('#tide-spots option').length;
  const value = String(comboboxEl.value || '');
  const length = detail && typeof detail.length === 'number' ? detail.length : value.length;
  if (!length) {
    comboboxReadoutEl.textContent = `EMPTY · ${options} OPTIONS · 24%`;
    return;
  }
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : 0.24;
  comboboxReadoutEl.textContent = `${length} ${length === 1 ? 'CHAR' : 'CHARS'} · FILL ${Math.round(percent * 100)}%`;
}

function renderNumberReadout(detail) {
  if (!numberReadoutEl) return;
  const invalid =
    (detail && detail.state === 'invalid') ||
    !!(numberEl && numberEl.validity && numberEl.validity.badInput);
  if (invalid) {
    numberReadoutEl.textContent = 'INVALID · 16%';
    return;
  }
  let value = null;
  let percent = 0.16;
  if (detail && typeof detail.percent === 'number') {
    value = detail.value === undefined ? null : detail.value;
    percent = detail.percent;
  } else if (numberEl) {
    const raw = String(numberEl.value || '').trim();
    if (raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n)) {
        const min = Number.isFinite(parseFloat(numberEl.min)) ? parseFloat(numberEl.min) : 0;
        let max = Number.isFinite(parseFloat(numberEl.max)) ? parseFloat(numberEl.max) : min + 100;
        if (!(max > min)) max = min + 100;
        value = n;
        percent = 0.16 + 0.76 * Math.min(1, Math.max(0, (n - min) / (max - min)));
      }
    }
  }
  const pct = Math.round(percent * 100);
  numberReadoutEl.textContent =
    value === null || value === undefined ? `EMPTY · ${pct}%` : `${value} M · ${pct}%`;
}

function renderCodeReadout(detail) {
  if (!codeReadoutEl || !codeEl) return;
  const cells = Array.from(codeEl.querySelectorAll('input'));
  const total = detail && typeof detail.total === 'number' ? detail.total : cells.length;
  const filled =
    detail && typeof detail.filled === 'number'
      ? detail.filled
      : cells.filter((cell) => cell.value.length > 0).length;
  const percent =
    detail && typeof detail.percent === 'number'
      ? detail.percent
      : 0.22 + 0.7 * (total > 0 ? filled / total : 0);
  const pct = Math.round(percent * 100);
  codeReadoutEl.textContent =
    total > 0 && filled === total
      ? `COMPLETE · ${filled} OF ${total} · ${pct}%`
      : `${filled} OF ${total} · ${pct}%`;
}

function renderSearchReadout(detail) {
  if (!searchReadoutEl || !searchEl) return;
  const list = document.getElementById('tide-search-results');
  const items = list ? Array.from(list.querySelectorAll('li')) : [];
  const visible = items.filter((item) => !item.hasAttribute('hidden')).length;
  const total = items.length || 6;
  const value =
    detail && typeof detail.value === 'string' ? detail.value : String(searchEl.value || '');
  const length =
    detail && typeof detail.length === 'number' ? detail.length : value.length;
  if (!value) {
    searchReadoutEl.textContent = `EMPTY · ${visible} RESULTS`;
    return;
  }
  searchReadoutEl.textContent = `${visible} OF ${total} RESULTS · ${length} ${length === 1 ? 'CHAR' : 'CHARS'}`;
}

function renderDateReadout(detail) {
  if (!dateReadoutEl) return;
  const value =
    detail && typeof detail.value === 'string'
      ? detail.value
      : String((dateEl && dateEl.value) || '');
  dateReadoutEl.textContent = value ? `${value} · 86%` : 'NO DATE · 24%';
}

function renderTimeReadout(detail) {
  if (!timeReadoutEl) return;
  const value =
    detail && typeof detail.value === 'string'
      ? detail.value
      : String((timeEl && timeEl.value) || '');
  timeReadoutEl.textContent = value ? `${value} · 86%` : 'NO TIME · 24%';
}

const COLOR_NAMES = {
  '#0c8b96': 'Lagoon',
  '#f08a24': 'Orange',
  '#8d46d8': 'Grape',
  '#4fae2f': 'Apple',
  '#2f6fd0': 'Berry',
  '#7d9a2e': 'Matcha',
  '#e0568a': 'Rose',
  '#233f9e': 'Midnight',
  '#ff6238': 'Coral',
  '#ffd166': 'Sun',
  '#072a31': 'Ink',
  '#fffdf4': 'Paper',
};

function renderColorReadout(detail) {
  if (!colorReadoutEl || !colorEl) return;
  const hex =
    detail && typeof detail.hex === 'string'
      ? detail.hex
      : String(colorEl.value || '').toLowerCase();
  const name =
    detail && typeof detail.name === 'string' ? detail.name : COLOR_NAMES[hex] || null;
  colorReadoutEl.textContent = `${name ? name.toUpperCase() : 'CUSTOM'} · ${hex.toUpperCase()} · 56%`;
}

function formatBytes(bytes) {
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

function renderFiledropReadout(detail) {
  if (!filedropReadoutEl) return;
  let count = 0;
  let size = 0;
  let percent = 0.18;
  let over = false;
  if (detail) {
    count = typeof detail.count === 'number' ? detail.count : 0;
    size = typeof detail.size === 'number' ? detail.size : 0;
    percent = typeof detail.percent === 'number' ? detail.percent : percent;
    over = !!detail.over;
  }
  const pct = Math.round(percent * 100);
  if (!count) {
    filedropReadoutEl.textContent = `NO FILES · 0 B · ${pct}%`;
    return;
  }
  filedropReadoutEl.textContent = `${count} ${count === 1 ? 'FILE' : 'FILES'} · ${formatBytes(size)} · ${pct}%${over ? ' · OVER LIMIT' : ''}`;
}

function renderRangeReadout(detail) {
  if (!rangeReadoutEl || !rangeEl) return;
  const inputs = Array.from(rangeEl.querySelectorAll('input[type="range"]'));
  const a = inputs[0];
  const b = inputs[1];
  const lo = detail && Array.isArray(detail.values) ? detail.values[0] : a ? parseFloat(a.value) : 0;
  const hi = detail && Array.isArray(detail.values) ? detail.values[1] : b ? parseFloat(b.value) : 0;
  const min = detail && typeof detail.min === 'number' ? detail.min : a ? parseFloat(a.min) : 0;
  const max = detail && typeof detail.max === 'number' ? detail.max : a ? parseFloat(a.max) : 100;
  const span =
    detail && typeof detail.span === 'number'
      ? detail.span
      : max > min
        ? (hi - lo) / (max - min)
        : 0;
  rangeReadoutEl.textContent = `${lo}–${hi} M · SPAN ${Math.round(span * 100)}%`;
}

const RATING_FILL = { empty: 0.16, span: 0.78 };

function renderRatingReadout(detail) {
  if (!ratingReadoutEl || !ratingEl) return;
  let value = null;
  let max = ratingEl.querySelectorAll('input[type="radio"]').length;
  let percent = RATING_FILL.empty;
  if (detail && typeof detail === 'object') {
    if (typeof detail.max === 'number') max = detail.max;
    if (detail.state === 'cleared' || detail.value === null || detail.value === undefined) value = null;
    else value = detail.value;
    if (typeof detail.percent === 'number') percent = detail.percent;
    else if (value !== null && max > 0) percent = RATING_FILL.empty + RATING_FILL.span * Math.min(1, value / max);
  } else {
    const checked = ratingEl.querySelector('input[type="radio"]:checked');
    if (checked) {
      const n = parseFloat(checked.value);
      value = Number.isFinite(n) && n > 0 ? n : null;
      if (value !== null && max > 0) percent = RATING_FILL.empty + RATING_FILL.span * Math.min(1, value / max);
    }
  }
  const pct = Math.round(percent * 100);
  ratingReadoutEl.textContent = value === null ? `NO RATING · ${pct}%` : `${value} OF ${max} · ${pct}%`;
}

const TAG_FILL = { base: 0.18, span: 0.74, full: 5 };

function renderTagReadout(detail) {
  if (!tagReadoutEl || !tagEl) return;
  let count = 0;
  let percent = TAG_FILL.base;
  if (detail && typeof detail === 'object') {
    count = typeof detail.count === 'number' ? detail.count : 0;
    percent = typeof detail.percent === 'number' ? detail.percent : TAG_FILL.base + TAG_FILL.span * Math.min(1, count / TAG_FILL.full);
  } else {
    const chips = tagEl.querySelectorAll('.wf-tags__chip').length;
    if (chips > 0) count = chips;
    else {
      const raw = tagEl.getAttribute('data-water-initial') || '';
      count = raw
        .split(/[,;\n]/)
        .map((t) => t.trim())
        .filter(Boolean).length;
    }
    percent = TAG_FILL.base + TAG_FILL.span * Math.min(1, count / TAG_FILL.full);
  }
  tagReadoutEl.textContent = `${count} ${count === 1 ? 'TAG' : 'TAGS'} · ${Math.round(percent * 100)}%`;
}

/* Password readouts come only from event metadata (strength, percent) —
   the page never reads or renders the input's value. */
function renderPasswordReadout(detail) {
  if (!passwordReadoutEl) return;
  const strength = detail && typeof detail.strength === 'string' ? detail.strength : 'empty';
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : 0.16;
  passwordReadoutEl.textContent = `STRENGTH · ${strength.toUpperCase()} · ${Math.round(percent * 100)}%`;
}

const CALENDAR_FILL = { empty: 0.3, selected: 0.78 };

function renderCalendarReadout(detail) {
  if (!calendarReadoutEl || !calendarEl) return;
  let value = '';
  let percent = CALENDAR_FILL.empty;
  if (detail && typeof detail === 'object') {
    value = typeof detail.value === 'string' ? detail.value : '';
    percent = typeof detail.percent === 'number' ? detail.percent : value ? CALENDAR_FILL.selected : CALENDAR_FILL.empty;
  } else {
    value = calendarEl.getAttribute('data-water-selected') || '';
    percent = value ? CALENDAR_FILL.selected : CALENDAR_FILL.empty;
  }
  calendarReadoutEl.textContent = value ? `${value} · ${Math.round(percent * 100)}%` : `NO DATE · ${Math.round(percent * 100)}%`;
}

function renderBreadcrumbReadout() {
  if (!breadcrumbReadoutEl || !breadcrumbEl) return;
  const count = breadcrumbEl.querySelectorAll('li').length;
  breadcrumbReadoutEl.textContent = `${count} TRAIL ${count === 1 ? 'ITEM' : 'ITEMS'} · 44%`;
}

const PAGINATION_FILL = { base: 0.18, span: 0.74 };

function renderPaginationReadout(detail) {
  if (!paginationReadoutEl || !paginationEl) return;
  let page = 1;
  let total = 1;
  let percent = PAGINATION_FILL.base;
  if (detail && typeof detail === 'object') {
    page = typeof detail.page === 'number' ? detail.page : page;
    total = typeof detail.total === 'number' ? detail.total : total;
    percent = typeof detail.percent === 'number' ? detail.percent : percent;
  } else {
    const currentRaw = parseInt(paginationEl.getAttribute('data-water-current') || '1', 10);
    const totalRaw = parseInt(paginationEl.getAttribute('data-water-total') || '', 10);
    const items = paginationEl.querySelectorAll('li[data-water-page]').length;
    total = Number.isFinite(totalRaw) && totalRaw > 0 ? totalRaw : items || 1;
    page = Number.isFinite(currentRaw) ? Math.min(total, Math.max(1, currentRaw)) : 1;
    percent = total > 1 ? PAGINATION_FILL.base + PAGINATION_FILL.span * ((page - 1) / (total - 1)) : PAGINATION_FILL.base;
  }
  paginationReadoutEl.textContent = `PAGE ${page} OF ${total} · ${Math.round(percent * 100)}%`;
}

const STEPPER_FILL = { base: 0.2, span: 0.7 };

function renderStepperReadout(detail) {
  if (!stepperReadoutEl || !stepperEl) return;
  const steps = Array.from(stepperEl.querySelectorAll('[data-water-step]'));
  const total = steps.length || 1;
  let current = 1;
  let label = '';
  let percent = STEPPER_FILL.base;
  if (detail && typeof detail === 'object') {
    current = typeof detail.current === 'number' ? detail.current : current;
    label = typeof detail.label === 'string' ? detail.label : '';
    percent = typeof detail.percent === 'number' ? detail.percent : percent;
  } else {
    const attr = parseInt(stepperEl.getAttribute('data-water-current') || '1', 10);
    current = Number.isFinite(attr) ? Math.min(total, Math.max(1, attr)) : 1;
    percent = total > 1 ? STEPPER_FILL.base + STEPPER_FILL.span * ((current - 1) / (total - 1)) : STEPPER_FILL.base;
  }
  if (!label) {
    const step = steps[Math.max(0, current - 1)];
    const labelEl = step ? step.querySelector('.wf-stepper__label') : null;
    label = (labelEl ? labelEl.textContent : step ? step.textContent : '').replace(/\s+/g, ' ').trim();
  }
  stepperReadoutEl.textContent = `STEP ${current} OF ${total} · ${label.toUpperCase()} · ${Math.round(percent * 100)}%`;
}

function renderTreeReadout(detail) {
  if (!treeReadoutEl || !treeEl) return;
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : 0.42;
  const selected = treeEl.querySelector('[role="treeitem"][aria-selected="true"]');
  const labelEl = selected ? selected.querySelector('.wf-tree__label') : null;
  const label = (labelEl ? labelEl.textContent : selected ? selected.textContent : '').replace(/\s+/g, ' ').trim();
  treeReadoutEl.textContent = label
    ? `SELECTED · ${label.toUpperCase()} · ${Math.round(percent * 100)}%`
    : `NO SELECTION · ${Math.round(percent * 100)}%`;
}

function renderBottomtabsReadout(detail) {
  if (!bottomtabsReadoutEl || !bottomtabsEl) return;
  const percent = detail && typeof detail.percent === 'number' ? detail.percent : 0;
  const active = bottomtabsEl.querySelector('[role="tab"][aria-selected="true"]');
  const labelEl = active ? active.querySelector('.wf-bottomtabs__label') : null;
  const label = (labelEl ? labelEl.textContent : active ? active.textContent : '').replace(/\s+/g, ' ').trim();
  bottomtabsReadoutEl.textContent = label
    ? `ACTIVE · ${label.toUpperCase()} · ${Math.round(percent * 100)}%`
    : `NO ACTIVE TAB · ${Math.round(percent * 100)}%`;
}

/* --------------------------------------------------------------------------
   Lazy demo bands — on the demo page every component band starts deferred:
   its authored controls stay plain real HTML (visible and usable without
   JavaScript) but are excluded from the first Waterflow mount by the
   selector below. When a band scrolls into view the defer marker is removed
   and the same instance refreshes, mounting just those controls. The site
   index and toast dock are never deferred, so the instance always boots.
   -------------------------------------------------------------------------- */

const lazyBands = pageKind === 'demo' && pageEl
  ? Array.from(pageEl.querySelectorAll('[data-water-band="lazy"]'))
  : [];
for (const band of lazyBands) {
  for (const el of band.querySelectorAll('[data-water]')) el.setAttribute('data-water-defer', '');
}

/* --------------------------------------------------------------------------
   Water instance — mounted only where the page actually has a live sample.
   Guide pages have no [data-water] controls and never call init().
   -------------------------------------------------------------------------- */

const hasWater = !!(pageEl && pageEl.querySelector('[data-water]'));
const instance = hasWater
  ? Waterflow.init({
      root: '#page',
      selector: '[data-water]:not([data-water-defer])',
      onModeChange: renderStatus,
    })
  : null;

window.waterflow = instance;

function materializeBand(band) {
  if (!band || band.dataset.waterBand === 'mounted') return false;
  let enabled = 0;
  for (const el of band.querySelectorAll('[data-water-defer]')) {
    el.removeAttribute('data-water-defer');
    enabled += 1;
  }
  band.dataset.waterBand = 'mounted';
  band.removeAttribute('data-lazy');
  if (enabled && instance) void instance.refresh();
  return enabled > 0;
}

if (lazyBands.length) {
  if (typeof IntersectionObserver === 'function') {
    const bandObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          bandObserver.unobserve(entry.target);
          materializeBand(entry.target);
        }
      },
      { rootMargin: '96px 0px' }
    );
    for (const band of lazyBands) bandObserver.observe(band);
  } else {
    for (const band of lazyBands) materializeBand(band);
  }
}

/* --------------------------------------------------------------------------
   Site index — the shared navigation (Tabs + Select with real links).
   On the demo page the tablist and select carry [data-water], so the
   Waterflow instance mounted above handles Tabs selection, arrow keys and
   the water lens. In the docs shell the same markup is static (no instance
   root covers the drawer/sidebar), so this wire-up gives its tablist the same
   click/arrow-key behaviour. The jump select navigates on change everywhere.
   -------------------------------------------------------------------------- */

function wireSiteIndexes() {
  for (const root of Array.from(document.querySelectorAll('.site-index'))) {
    const select = root.querySelector('select[data-site-jump]');
    if (select && select.dataset.siteJumpWired !== 'true') {
      select.dataset.siteJumpWired = 'true';
      select.addEventListener('change', () => {
        const href = select.value;
        if (!href || href === location.pathname) return;
        if (!href.startsWith('/') && !href.startsWith('https://') && !href.startsWith('mailto:')) return;
        location.href = href;
      });
    }

    if (root.dataset.siteIndex !== 'static') continue;
    const tablist = root.querySelector('[role="tablist"]');
    if (!tablist || tablist.dataset.siteTabsWired === 'true') continue;
    tablist.dataset.siteTabsWired = 'true';
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls') || ''));
    if (!tabs.length) continue;

    const selectTab = (index, focus) => {
      for (let i = 0; i < tabs.length; i += 1) {
        const active = i === index;
        tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
        tabs[i].setAttribute('tabindex', active ? '0' : '-1');
        if (panels[i]) {
          if (active) panels[i].removeAttribute('hidden');
          else panels[i].setAttribute('hidden', '');
        }
      }
      if (focus) tabs[index].focus();
    };

    tablist.addEventListener('click', (event) => {
      const tab = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
      if (!tab || !tablist.contains(tab)) return;
      const index = tabs.indexOf(tab);
      if (index >= 0) selectTab(index, false);
    });

    tablist.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const tab = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
      if (!tab || !tablist.contains(tab)) return;
      const current = tabs.indexOf(tab);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(next, true);
    });
  }
}

wireSiteIndexes();

/* --------------------------------------------------------------------------
   Theme dock — follows the instance on live pages, and on guide pages sets
   data-water-theme on <body> so the shell's accent tokens follow the dock.
   -------------------------------------------------------------------------- */

function renderThemeButtons(name) {
  for (const btn of themeButtons) {
    btn.setAttribute('aria-pressed', btn.dataset.theme === name ? 'true' : 'false');
  }
}

function currentThemeName() {
  if (instance) return instance.getTheme().name;
  return document.body.dataset.waterTheme || 'water';
}

function applyTheme(name) {
  if (!PRESETS.includes(name)) return;
  if (instance) {
    instance.setTheme(name);
  } else {
    document.body.dataset.waterTheme = name;
    renderThemeButtons(name);
  }
  if (pageKind === 'docs') document.body.dataset.waterTheme = name;
}

renderThemeButtons(currentThemeName());

document.addEventListener('waterflow:theme', (event) => {
  const detail = event.detail || {};
  if (detail.scope === 'control') return;
  if (detail.theme && PRESETS.includes(detail.theme)) {
    if (pageKind === 'docs') document.body.dataset.waterTheme = detail.theme;
    renderThemeButtons(detail.theme);
  }
});

if (themeDockEl) {
  themeDockEl.addEventListener('click', (event) => {
    const btn = event.target && event.target.closest ? event.target.closest('[data-theme]') : null;
    if (!btn || !themeDockEl.contains(btn)) return;
    applyTheme(btn.dataset.theme);
  });
  /* The dock wraps to two rows on narrow phones; keep the drawer/toast above
     it. From 1000 px the dock is a right-edge rail in a reserved gutter, so
     the bottom lift drops back to 0. The observer callback only queues the
     write for the next frame: writing --demo-toast-lift (which changes the
     colophon and #page height) while resize notifications are being delivered
     makes WebKit report "ResizeObserver loop completed with undelivered
     notifications" on a live viewport resize across the 1000 px breakpoint. */
  const dockRailQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1000px)') : null;
  let liftFrame = 0;
  let lastLift = null;
  const liftToastDock = () => {
    liftFrame = 0;
    let lift = '0px';
    if (!(dockRailQuery && dockRailQuery.matches)) {
      const height = Math.ceil(themeDockEl.getBoundingClientRect().height || 0);
      if (height <= 0) return;
      lift = `${height + 12}px`;
    }
    if (lift === lastLift) return;
    lastLift = lift;
    rootEl.style.setProperty('--demo-toast-lift', lift);
  };
  const queueLift = () => {
    if (liftFrame) return;
    liftFrame = window.requestAnimationFrame(liftToastDock);
  };
  liftToastDock();
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(queueLift).observe(themeDockEl);
  }
  window.addEventListener('resize', queueLift);
}

/* --------------------------------------------------------------------------
   Welcome launch screen — a library feature. It plays automatically on the
   launch page and on the demo fixture. On the launch page finishing the
   drain is the way in: it opens the docs Introduction at /docs/, so no live
   demo sits behind the launch. Docs pages never auto-launch; only a page's
   own Replay / Play button (#replay-launch) starts it there.
   -------------------------------------------------------------------------- */

const LAUNCH_OPTIONS = {
  title: 'Water',
  accent: 'flow',
  eyebrow: 'WATERFLOW UI · WATER AS INTERFACE MATERIAL',
  text: 'Press the launch button to fill the pool. The water spills over the rim, runs down the screen, and the page opens.',
  buttonLabel: 'Tap to launch',
  hint: 'ENTER OR SPACE WORKS TOO',
  note: 'NO WEBGL? STILL WATER · REDUCED MOTION? THIS SCREEN IS SKIPPED',
  theme: 'water',
  duration: 3300,
  once: false,
  focusTarget: '#page',
};

function launchOptions() {
  const opts = {
    ...LAUNCH_OPTIONS,
    text:
      pageKind === 'launch'
        ? 'Press the launch button to fill the pool. The water spills over the rim, runs down the screen, and the documentation opens.'
        : LAUNCH_OPTIONS.text,
    focusTarget: pageKind === 'docs' ? '#replay-launch' : '#page',
  };
  if (pageKind === 'launch') {
    opts.onFinish = (detail) => {
      if (detail && detail.reason === 'done') window.location.assign('/docs/');
    };
  }
  return opts;
}

if (pageKind === 'launch' || pageKind === 'demo') {
  window.__wfLaunch = Waterflow.launch(launchOptions());
}

const replayLaunchEl = document.getElementById('replay-launch');
if (replayLaunchEl) {
  replayLaunchEl.addEventListener('click', () => {
    window.__wfLaunch = Waterflow.launch(launchOptions());
  });
}

/* On the launch page every other way in — the hero's "Dive in" button — also
   goes straight to the docs Introduction. The Documentation link and the
   masthead toggle are plain links to /docs/. */
const diveButtonEl = document.getElementById('dive-button');
if (diveButtonEl && pageKind === 'launch') {
  diveButtonEl.addEventListener('click', (event) => {
    event.preventDefault();
    window.location.assign('/docs/');
  });
}

/* --------------------------------------------------------------------------
   Documentation contents drawer + focus trap (docs pages only).
   At every width the topbar toggle opens the off-canvas drawer holding the
   site index; there is no static sidebar. The demo has no drawer: its site
   index is the section near the top of the page.
   -------------------------------------------------------------------------- */

function navIsOpen() {
  return !!(navEl && navEl.dataset.open === 'true');
}

function setNavOpen(open, opts) {
  if (!navEl || !navToggleEl) return;
  const next = !!open;
  navEl.dataset.open = next ? 'true' : 'false';
  navToggleEl.setAttribute('aria-expanded', next ? 'true' : 'false');
  if (next) {
    if (navCloseEl) navCloseEl.focus({ preventScroll: true });
  } else if (opts && opts.returnFocus) {
    navToggleEl.focus({ preventScroll: true });
  }
}

function navFocusables() {
  const panel = navEl ? navEl.querySelector('.docs-nav__panel') : null;
  if (!panel) return [];
  return Array.from(panel.querySelectorAll('a[href], button:not([disabled]), select:not([disabled])')).filter(
    (el) =>
      el.tabIndex >= 0 &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden'
  );
}

if (navEl && navToggleEl) {
  navToggleEl.addEventListener('click', () => {
    setNavOpen(!navIsOpen());
  });
  if (navCloseEl) navCloseEl.addEventListener('click', () => setNavOpen(false, { returnFocus: true }));
  if (navScrimEl) navScrimEl.addEventListener('click', () => setNavOpen(false, { returnFocus: true }));
  document.addEventListener('keydown', (event) => {
    if (!navIsOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setNavOpen(false, { returnFocus: true });
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = navFocusables();
    if (!focusables.length) return;
    /* Move focus ourselves so the cycle is identical in every engine: WebKit's
       native Tab skips links, which would leave the drawer on the second Tab. */
    const active = document.activeElement;
    const index = focusables.indexOf(active);
    event.preventDefault();
    if (index === -1) {
      (event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus();
    } else {
      const step = event.shiftKey ? -1 : 1;
      const next = (index + step + focusables.length) % focusables.length;
      focusables[next].focus();
    }
  });
  for (const link of navLinks) {
    link.addEventListener('click', () => {
      if (!navIsOpen()) return;
      const hadFocus = navEl.contains(document.activeElement);
      setNavOpen(false);
      if (hadFocus) navToggleEl.focus({ preventScroll: true });
    });
  }
}

/* --------------------------------------------------------------------------
   Scrollspy for the "On this page" list (docs pages). The list stays in the
   DOM but is hidden below 1280 px where the layout is one column, so the spy
   only runs when a stylesheet shows it.
   -------------------------------------------------------------------------- */

if (pageKind === 'docs') {
  const tocEl = document.querySelector('.doc-toc');
  const tocShown = !!tocEl && getComputedStyle(tocEl).display !== 'none';
  const tocLinks = tocShown ? Array.from(document.querySelectorAll('.doc-toc .toc__link')) : [];
  const spyTargets = tocLinks
    .map((link) => {
      const href = link.getAttribute('href') || '';
      const target = href.length > 1 && href.charAt(0) === '#' ? document.getElementById(href.slice(1)) : null;
      return target ? { link, target } : null;
    })
    .filter(Boolean);

  if (spyTargets.length) {
    let spyActive = null;
    let spyRaf = 0;
    const updateSpy = () => {
      spyRaf = 0;
      let best = null;
      const doc = document.documentElement;
      const atBottom = window.scrollY > 40 && window.scrollY + window.innerHeight >= doc.scrollHeight - 3;
      if (atBottom) {
        best = spyTargets[spyTargets.length - 1];
      } else {
        const line = window.innerHeight * 0.34;
        let bestTop = -Infinity;
        for (const entry of spyTargets) {
          const r = entry.target.getBoundingClientRect();
          if (r.top <= line && r.top > bestTop + 0.5) {
            best = entry;
            bestTop = r.top;
          }
        }
        if (location.hash.length > 1) {
          const id = location.hash.slice(1);
          const hashEntry = spyTargets.find((entry) => entry.target.id === id);
          if (hashEntry) {
            const r = hashEntry.target.getBoundingClientRect();
            if (r.top <= line && r.bottom > 0) best = hashEntry;
          }
        }
      }
      if (!best) best = spyTargets[0];
      if (best && best.link !== spyActive) {
        if (spyActive) spyActive.removeAttribute('aria-current');
        best.link.setAttribute('aria-current', 'location');
        spyActive = best.link;
      }
    };
    const queueSpy = () => {
      if (!spyRaf) spyRaf = window.requestAnimationFrame(updateSpy);
    };
    window.addEventListener('scroll', queueSpy, { passive: true });
    window.addEventListener('resize', queueSpy);
    window.addEventListener('hashchange', queueSpy);
    updateSpy();
  }
}

/* --------------------------------------------------------------------------
   Copy buttons on code blocks.
   -------------------------------------------------------------------------- */

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      /* fall through to the selection fallback */
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-1000px';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  area.remove();
  return ok;
}

function copyStatusRegion() {
  let live = document.getElementById('doc-copy-status');
  if (!live) {
    live = document.createElement('span');
    live.id = 'doc-copy-status';
    live.className = 'doc-sr-only';
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    document.body.appendChild(live);
  }
  return live;
}

document.addEventListener('click', (event) => {
  const btn = event.target && event.target.closest ? event.target.closest('[data-copy-code]') : null;
  if (!btn) return;
  const figure = btn.closest('.doc-code');
  const codeEl = figure ? figure.querySelector('pre code') : null;
  if (!figure || !codeEl) return;
  const labelEl = figure.querySelector('.doc-code__label');
  const textEl = btn.querySelector('.doc-code__copy-text');
  const status = copyStatusRegion();
  copyText(codeEl.textContent || '').then((ok) => {
    if (ok) {
      figure.dataset.copied = 'true';
      if (textEl) textEl.textContent = 'Copied';
      status.textContent = `Copied: ${labelEl ? labelEl.textContent : 'code example'}`;
      window.setTimeout(() => {
        if (figure.dataset.copied === 'true') {
          delete figure.dataset.copied;
          if (textEl) textEl.textContent = 'Copy';
        }
      }, 1800);
    } else {
      status.textContent = 'Copy failed — select the code and copy it manually.';
    }
  });
});

/* Copy-link handles on component headings: share a direct link to one demo
   band. Without JS the anchor still jumps to the section's id. */
document.addEventListener('click', (event) => {
  const link = event.target && event.target.closest ? event.target.closest('[data-copy-link]') : null;
  if (!link) return;
  const href = link.getAttribute('href') || '';
  if (href.charAt(0) !== '#') return;
  event.preventDefault();
  const url = new URL(location.href);
  url.hash = href.slice(1);
  const status = copyStatusRegion();
  copyText(url.href).then((ok) => {
    if (ok) {
      try {
        history.replaceState(null, '', href);
      } catch (err) {
        /* ignore */
      }
      link.dataset.copied = 'true';
      status.textContent = `Link copied: ${link.getAttribute('aria-label') || href}`;
      window.setTimeout(() => {
        if (link.dataset.copied === 'true') delete link.dataset.copied;
      }, 1600);
    } else {
      location.hash = href.slice(1);
    }
  });
});

/* --------------------------------------------------------------------------
   Control readouts — wired by element presence, so the same code drives the
   full demo page and each single-component page.
   -------------------------------------------------------------------------- */

if (sliderEl) {
  setSliderVisual(sliderEl.value);
  sliderEl.addEventListener('input', () => setSliderVisual(sliderEl.value));
}

if (modeSwitchEl) {
  renderSwitchStatus();
  modeSwitchEl.addEventListener('change', renderSwitchStatus);
  modeSwitchEl.addEventListener('waterflow:state', renderSwitchStatus);
}

if (tabsEl) {
  renderTabsReadout();
  tabsEl.addEventListener('waterflow:state', (event) => renderTabsReadout(event.detail));
}

if (progressEl) {
  renderProgress();
  progressEl.addEventListener('waterflow:progress', (event) => renderProgress(event.detail));
  if (fillButtonEl) {
    fillButtonEl.addEventListener('click', () => {
      const current = progressEl.hasAttribute('value') ? Number(progressEl.value) : 0;
      const next = current >= 100 ? 25 : Math.min(100, current + 25);
      progressEl.value = next;
    });
  }
}

if (toastEl) {
  toastEl.addEventListener('waterflow:state', (event) => renderToastStatus(event.detail.state, event.detail.message));
  if (toastButtonEl) {
    toastButtonEl.addEventListener('click', () => {
      toastEl.textContent = TOAST_MESSAGES[toastIndex % TOAST_MESSAGES.length];
      toastIndex += 1;
    });
  }
}

if (fieldEl) {
  renderFieldReadout({ length: String(fieldEl.value || '').length, percent: 0 });
  fieldEl.addEventListener('waterflow:input', (event) => renderFieldReadout(event.detail));
}

if (radiosEl) {
  renderRadiosReadout();
  radiosEl.addEventListener('waterflow:state', (event) => renderRadiosReadout(event.detail));
}

if (disclosureEl) {
  renderDisclosureReadout();
  disclosureEl.addEventListener('waterflow:state', (event) => renderDisclosureReadout(event.detail));
}

if (meterEl) {
  renderMeterReadout();
  meterEl.addEventListener('waterflow:progress', (event) => renderMeterReadout(event.detail));
  if (meterButtonEl) {
    meterButtonEl.addEventListener('click', () => {
      const current = Number(meterEl.value) || 0;
      const next = current >= 90 ? 10 : Math.min(100, current + 10);
      meterEl.setAttribute('value', String(next));
    });
  }
}

if (checkboxEl) {
  renderCheckboxReadout();
  checkboxEl.addEventListener('change', () => renderCheckboxReadout());
  checkboxEl.addEventListener('waterflow:state', (event) => renderCheckboxReadout(event.detail));
  if (checkboxMixedEl) {
    checkboxMixedEl.addEventListener('click', () => {
      if (instance) instance.setState(checkboxEl, checkboxEl.indeterminate ? false : 'mixed');
    });
  }
}

if (selectEl) {
  renderSelectReadout();
  selectEl.addEventListener('change', () => renderSelectReadout());
  selectEl.addEventListener('waterflow:state', (event) => renderSelectReadout(event.detail));
}

if (togglesEl) {
  renderToggleReadout();
  togglesEl.addEventListener('waterflow:state', (event) => renderToggleReadout(event.detail));
}

if (textareaEl) {
  renderTextareaReadout();
  textareaEl.addEventListener('waterflow:input', (event) => renderTextareaReadout(event.detail));
}

if (menuTriggerEl) {
  renderMenuReadout({ open: false });
  menuTriggerEl.addEventListener('waterflow:state', (event) => renderMenuReadout(event.detail));
}

if (dialogTriggerEl) {
  renderDialogReadout({ open: false });
  dialogTriggerEl.addEventListener('waterflow:state', (event) => renderDialogReadout(event.detail));
}

if (tooltipTriggerEl) {
  renderTooltipReadout({ open: false });
  tooltipTriggerEl.addEventListener('waterflow:state', (event) => renderTooltipReadout(event.detail));
}

if (badgeEl) {
  const badgeLevels = ['low', 'mid', 'high'];
  renderBadgeReadout();
  badgeEl.addEventListener('waterflow:state', (event) => renderBadgeReadout(event.detail));
  if (badgeButtonEl) {
    badgeButtonEl.addEventListener('click', () => {
      const current = badgeEl.getAttribute('data-water-level') || 'mid';
      const next = badgeLevels[(badgeLevels.indexOf(current) + 1) % badgeLevels.length];
      let applied = false;
      if (instance) {
        try {
          instance.setState(badgeEl, next);
          applied = true;
        } catch (err) {
          applied = false;
        }
      }
      if (!applied) {
        badgeEl.setAttribute('data-water-level', next);
        renderBadgeReadout();
      }
    });
  }
}

if (tableEl) {
  renderTableReadout();
  tableEl.addEventListener('waterflow:sort', (event) => renderTableReadout(event.detail));
}

if (comboboxEl) {
  renderComboboxReadout();
  comboboxEl.addEventListener('waterflow:input', (event) => renderComboboxReadout(event.detail));
  comboboxEl.addEventListener('waterflow:state', (event) => renderComboboxReadout(event.detail));
}

if (numberEl) {
  renderNumberReadout();
  numberEl.addEventListener('waterflow:input', (event) => renderNumberReadout(event.detail));
  numberEl.addEventListener('waterflow:state', (event) => renderNumberReadout(event.detail));
  numberEl.addEventListener('input', () => renderNumberReadout());
  numberEl.addEventListener('change', () => renderNumberReadout());
}

if (codeEl) {
  renderCodeReadout();
  codeEl.addEventListener('waterflow:input', (event) => renderCodeReadout(event.detail));
  codeEl.addEventListener('waterflow:complete', () => renderCodeReadout());
}

if (searchEl) {
  renderSearchReadout();
  searchEl.addEventListener('waterflow:input', (event) => renderSearchReadout(event.detail));
  searchEl.addEventListener('waterflow:state', (event) => renderSearchReadout(event.detail));
}

if (dateEl) {
  renderDateReadout();
  dateEl.addEventListener('waterflow:input', (event) => renderDateReadout(event.detail));
  dateEl.addEventListener('waterflow:state', (event) => renderDateReadout(event.detail));
  dateEl.addEventListener('change', () => renderDateReadout());
}

if (timeEl) {
  renderTimeReadout();
  timeEl.addEventListener('waterflow:input', (event) => renderTimeReadout(event.detail));
  timeEl.addEventListener('waterflow:state', (event) => renderTimeReadout(event.detail));
  timeEl.addEventListener('change', () => renderTimeReadout());
}

if (colorEl) {
  renderColorReadout();
  colorEl.addEventListener('waterflow:input', (event) => renderColorReadout(event.detail));
  colorEl.addEventListener('waterflow:state', (event) => renderColorReadout(event.detail));
  colorEl.addEventListener('change', () => renderColorReadout());
}

if (filedropEl) {
  renderFiledropReadout();
  filedropEl.addEventListener('waterflow:input', (event) => renderFiledropReadout(event.detail));
  filedropEl.addEventListener('waterflow:state', (event) => renderFiledropReadout(event.detail));
}

if (rangeEl) {
  renderRangeReadout();
  rangeEl.addEventListener('waterflow:input', (event) => renderRangeReadout(event.detail));
  rangeEl.addEventListener('waterflow:state', (event) => renderRangeReadout(event.detail));
}

if (ratingEl) {
  renderRatingReadout();
  ratingEl.addEventListener('waterflow:input', (event) => renderRatingReadout(event.detail));
  ratingEl.addEventListener('waterflow:state', (event) => renderRatingReadout(event.detail));
}

if (tagEl) {
  renderTagReadout();
  tagEl.addEventListener('waterflow:input', (event) => renderTagReadout(event.detail));
  tagEl.addEventListener('waterflow:state', (event) => renderTagReadout(event.detail));
}

if (passwordEl) {
  renderPasswordReadout();
  passwordEl.addEventListener('waterflow:input', (event) => renderPasswordReadout(event.detail));
  passwordEl.addEventListener('waterflow:state', (event) => renderPasswordReadout(event.detail));
}

if (calendarEl) {
  renderCalendarReadout();
  calendarEl.addEventListener('waterflow:input', (event) => renderCalendarReadout(event.detail));
  calendarEl.addEventListener('waterflow:state', (event) => renderCalendarReadout(event.detail));
}

if (breadcrumbEl) {
  renderBreadcrumbReadout();
}

if (paginationEl) {
  renderPaginationReadout();
  paginationEl.addEventListener('waterflow:state', (event) => renderPaginationReadout(event.detail));
}

if (stepperEl) {
  renderStepperReadout();
  stepperEl.addEventListener('waterflow:state', (event) => renderStepperReadout(event.detail));
}

if (treeEl) {
  renderTreeReadout();
  treeEl.addEventListener('waterflow:state', (event) => renderTreeReadout(event.detail));
}

if (bottomtabsEl) {
  renderBottomtabsReadout();
  bottomtabsEl.addEventListener('waterflow:state', (event) => renderBottomtabsReadout(event.detail));
}

/* Batch 4 readouts — keep the demo cards reporting live state. */
const paletteEl = document.getElementById('tide-palette-trigger');
const paletteReadoutEl = document.getElementById('commandpalette-readout');
if (paletteEl && paletteReadoutEl) {
  const renderPaletteReadout = (detail) => {
    if (detail && detail.state === 'selected') {
      paletteReadoutEl.textContent = `SELECTED · ${String(detail.label || '').toUpperCase()} · ${detail.query ? detail.query.toUpperCase() : 'ALL'}`;
      return;
    }
    if (detail && typeof detail.results === 'number') {
      paletteReadoutEl.textContent = `${detail.state === 'open' ? 'OPEN' : 'CLOSED'} · ${detail.results} / ${detail.total} COMMANDS${detail.query ? ` · ${String(detail.query).toUpperCase()}` : ''}`;
    }
  };
  paletteEl.addEventListener('waterflow:state', (event) => renderPaletteReadout(event.detail));
  paletteEl.addEventListener('waterflow:input', (event) => renderPaletteReadout({ ...event.detail, state: 'open' }));
}

const tocEl = document.getElementById('tide-toc');
const tocReadoutEl = document.getElementById('toc-readout');
if (tocEl && tocReadoutEl) {
  tocEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    tocReadoutEl.textContent = `ACTIVE · ${String(d.label || '').toUpperCase()} · ${d.index + 1} / ${d.total}`;
  });
}

const notificationsEl = document.getElementById('tide-notifications');
const notificationsReadoutEl = document.getElementById('notifications-readout');
if (notificationsEl && notificationsReadoutEl) {
  notificationsEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    notificationsReadoutEl.textContent = `${d.open ? 'OPEN' : 'CLOSED'} · ${d.unread} UNREAD · ${d.total} NOTIFICATIONS`;
  });
}

const drawerEl = document.getElementById('tide-drawer-trigger');
const drawerReadoutEl = document.getElementById('drawer-readout');
if (drawerEl && drawerReadoutEl) {
  drawerEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    drawerReadoutEl.textContent = `${d.open ? 'OPEN' : 'CLOSED'} · ${String(d.side || 'right').toUpperCase()} EDGE`;
  });
}

const popoverEl = document.getElementById('tide-popover-trigger');
const popoverReadoutEl = document.getElementById('popover-readout');
if (popoverEl && popoverReadoutEl) {
  popoverEl.addEventListener('waterflow:state', (event) => {
    popoverReadoutEl.textContent = `${event.detail.open ? 'OPEN' : 'CLOSED'} · ALIGN START`;
  });
}

const alertEl = document.getElementById('tide-alert');
const alertReadoutEl = document.getElementById('alert-readout');
if (alertEl && alertReadoutEl) {
  alertEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    alertReadoutEl.textContent = `${String(d.state || '').toUpperCase()}${typeof d.percent === 'number' ? ` · ${Math.round(d.percent * 100)}%` : ''}`;
  });
}

const skeletonEl = document.getElementById('tide-skeleton');
const skeletonReadoutEl = document.getElementById('skeleton-readout');
if (skeletonEl && skeletonReadoutEl) {
  skeletonEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    skeletonReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${d.lines} LINES · 40%`;
  });
}

/* Batch 5 readouts — keep the demo cards reporting live state. */
const emptyEl = document.getElementById('tide-empty');
const emptyReadoutEl = document.getElementById('empty-readout');
if (emptyEl && emptyReadoutEl) {
  const action = emptyEl.querySelector('.wf-empty__action, a[href], button, [role="button"]');
  if (action) {
    const base = 'READY · 24% FILL';
    const on = () => {
      emptyReadoutEl.textContent = `${base} · ACTION FOCUS`;
    };
    const off = () => {
      emptyReadoutEl.textContent = base;
    };
    action.addEventListener('pointerenter', on);
    action.addEventListener('focus', on);
    action.addEventListener('pointerleave', off);
    action.addEventListener('blur', off);
  }
}

const avatarEl = document.getElementById('tide-avatar');
const avatarReadoutEl = document.getElementById('avatar-readout');
if (avatarEl && avatarReadoutEl) {
  avatarEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    avatarReadoutEl.textContent = `${String(d.level || d.state || '').toUpperCase()} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const ringEl = document.getElementById('tide-ring');
const ringReadoutEl = document.getElementById('progressring-readout');
if (ringEl && ringReadoutEl) {
  ringEl.addEventListener('waterflow:progress', (event) => {
    const d = event.detail;
    ringReadoutEl.textContent = d.indeterminate
      ? 'INDETERMINATE · LOADING'
      : `${Math.round((d.percent || 0) * 100)}% · ${d.percent >= 1 ? 'FULL' : 'FILLING'}`;
  });
}

const gridEl = document.getElementById('tide-grid');
const gridReadoutEl = document.getElementById('datagrid-readout');
if (gridEl && gridReadoutEl) {
  const gridTotal = () => gridEl.querySelectorAll('tbody tr').length || 4;
  gridEl.addEventListener('waterflow:selection', (event) => {
    const d = event.detail;
    gridReadoutEl.textContent = `${d.count} OF ${gridTotal()} ROWS SELECTED${d.all ? ' · ALL' : d.some ? ' · SOME' : ''}`;
  });
  gridEl.addEventListener('waterflow:edit', (event) => {
    const d = event.detail;
    gridReadoutEl.textContent = `EDITED ${String(d.column || '').toUpperCase()} ROW ${d.row + 1} · "${d.value}"`;
  });
  gridEl.addEventListener('waterflow:sort', (event) => {
    const d = event.detail;
    gridReadoutEl.textContent = `SORTED ${String(d.column || '').toUpperCase()} ${String(d.direction || '').toUpperCase()} · ${d.rows} ROWS`;
  });
}

const accordionEl = document.getElementById('tide-accordion');
const accordionReadoutEl = document.getElementById('accordion-readout');
if (accordionEl && accordionReadoutEl) {
  const renderAccordionReadout = () => {
    const triggers = Array.from(accordionEl.querySelectorAll('button[data-water="accordion"]'));
    const open = triggers.filter((btn) => btn.getAttribute('aria-expanded') === 'true').length;
    accordionReadoutEl.textContent = `OPEN ${open} OF ${triggers.length} · ${open ? '96% / 30%' : '30%'}`;
  };
  accordionEl.addEventListener('waterflow:state', renderAccordionReadout);
}

const listEl = document.getElementById('tide-list');
const listReadoutEl = document.getElementById('list-readout');
if (listEl && listReadoutEl) {
  listEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    if (d.state === 'cleared') {
      listReadoutEl.textContent = 'NO ROW SELECTED';
      return;
    }
    listReadoutEl.textContent = `SELECTED · ${String(d.label || '').toUpperCase()}`;
  });
}

const timelineEl = document.getElementById('tide-timeline');
const timelineReadoutEl = document.getElementById('timeline-readout');
if (timelineEl && timelineReadoutEl) {
  timelineEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    if (typeof d.revealedCount !== 'number') return;
    timelineReadoutEl.textContent = `${d.revealedCount} OF ${d.total} EVENTS REVEALED · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const statEl = document.getElementById('tide-stat');
const statReadoutEl = document.getElementById('stat-readout');
if (statEl && statReadoutEl) {
  statEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    statReadoutEl.textContent = `${String(d.level || d.state || '').toUpperCase()} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

/* Batch 6 readouts — keep the demo cards reporting live state. */
const codeblockEl = document.getElementById('tide-codeblock');
const codeblockReadoutEl = document.getElementById('codeblock-readout');
if (codeblockEl && codeblockReadoutEl) {
  codeblockEl.addEventListener('waterflow:copy', (event) => {
    const d = event.detail;
    codeblockReadoutEl.textContent = `COPIED · ${d.lines} LINES · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const carouselEl = document.getElementById('tide-carousel');
const carouselReadoutEl = document.getElementById('carousel-readout');
if (carouselEl && carouselReadoutEl) {
  carouselEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    carouselReadoutEl.textContent = `SLIDE ${d.index + 1} OF ${d.total} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const imagezoomEl = document.getElementById('tide-imagezoom');
const imagezoomReadoutEl = document.getElementById('imagezoom-readout');
if (imagezoomEl && imagezoomReadoutEl) {
  imagezoomEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    imagezoomReadoutEl.textContent = `${d.open ? 'OPEN' : 'CLOSED'} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const splitEl = document.getElementById('tide-split');
const splitReadoutEl = document.getElementById('split-readout');
if (splitEl && splitReadoutEl) {
  splitEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    splitReadoutEl.textContent = `${d.size} / ${100 - d.size} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const backtotopEl = document.getElementById('tide-backtotop');
const backtotopReadoutEl = document.getElementById('backtotop-readout');
if (backtotopEl && backtotopReadoutEl) {
  backtotopEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    backtotopReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

/* Batch 7 readouts — keep the demo cards reporting live state. */
const stickyEl = document.getElementById('tide-sticky');
const stickyReadoutEl = document.getElementById('sticky-header-readout');
if (stickyEl && stickyReadoutEl) {
  stickyEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    stickyReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${Math.round((d.percent || 0) * 100)}% · TOP ${Math.round(d.top || 0)} PX`;
  });
}

const gaugeEl = document.getElementById('tide-gauge');
const gaugeReadoutEl = document.getElementById('water-level-gauge-readout');
if (gaugeEl && gaugeReadoutEl) {
  gaugeEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    gaugeReadoutEl.textContent = `${String(d.zone || d.state || '').toUpperCase()} · ${d.value} / ${d.max} · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}

const dripEl = document.getElementById('tide-drip-trigger');
const dripReadoutEl = document.getElementById('drip-tooltip-readout');
if (dripEl && dripReadoutEl) {
  dripEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    dripReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${String(d.source || '').toUpperCase()} · BUBBLE ${d.open ? 66 : 44}%`;
  });
}

const fountainEl = document.getElementById('tide-fountain-trigger');
const fountainReadoutEl = document.getElementById('fountain-menu-readout');
if (fountainEl && fountainReadoutEl) {
  fountainEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    fountainReadoutEl.textContent = d.open ? 'OPEN · 92% · ARROWS MOVE' : 'CLOSED · 30% · NO ACTIVE ROW';
  });
}

const streamEl = document.getElementById('tide-stream-list');
const streamReadoutEl = document.getElementById('stream-list-readout');
if (streamEl && streamReadoutEl) {
  streamEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    if (d.state === 'cleared') {
      streamReadoutEl.textContent = 'NO ROW SELECTED';
      return;
    }
    streamReadoutEl.textContent = `SELECTED · ${String(d.label || '').toUpperCase()}`;
  });
}

/* Batch 8 readouts — keep the demo cards reporting live state. */
const puddleEl = document.getElementById('tide-puddle-trigger');
const puddleReadoutEl = document.getElementById('puddle-dialog-readout');
if (puddleEl && puddleReadoutEl) {
  puddleEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    puddleReadoutEl.textContent = d.open
      ? `OPEN · 92% · ${String(d.source || '').toUpperCase()}`
      : `CLOSED · 38% · ${String(d.source || '').toUpperCase()}`;
  });
}

const frozenEl = document.getElementById('tide-frozen');
const frozenReadoutEl = document.getElementById('frozen-state-readout');
if (frozenEl && frozenReadoutEl) {
  frozenEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    frozenReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${Math.round((d.percent || 0) * 100)}% · ${d.frozen ? 'INPUT BLOCKED' : 'INPUT LIVE'}`;
  });
}

const rainEl = document.getElementById('tide-rain');
const rainReadoutEl = document.getElementById('rain-layer-readout');
if (rainEl && rainReadoutEl) {
  rainEl.addEventListener('waterflow:state', (event) => {
    const d = event.detail;
    rainReadoutEl.textContent = `${String(d.state || '').toUpperCase()} · ${d.drops} DROPS · ${Math.round((d.percent || 0) * 100)}% FILL`;
  });
}
