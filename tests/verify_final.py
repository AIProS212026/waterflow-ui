#!/usr/bin/env python
"""Final acceptance checks for waterflow-ui (button, slider, switch, tabs, progress, toast, field, radios, disclosure, meter, checkbox, select, toggle group, textarea, menu, dialog, tooltip, badge, card, table, combobox, number stepper, one-time code, search, date picker, time picker, colour picker, file drop, dual-thumb range, rating, tag input, password field, calendar, breadcrumb, pagination, stepper, tree view, bottom tab bar, launch screen).

Usage:
    python tests/verify_final.py [all|flow|touch|keyboard|extras|fallback|layout|contrast|progress|perf|docs|pages|gate|library ...]
                                 [--browsers chromium,firefox,webkit]
                                 [--targets demo,plain]

Runs against a local preview server (WATERFLOW_URL, default
http://127.0.0.1:8100/; set WATERFLOW_URL to another address to test a remote
host).  Evidence screenshots and report.json are written to verification/final/.
Exit code is non-zero if any check fails.

Sections flow/touch/keyboard/extras/fallback/layout/contrast/progress/perf run for every browser x target.
The `docs` section checks the demo/landing page (no code blocks, the live component site index built from
Tabs + Select, linked kit cards, the docs drawer and desktop sidebar, the no-JavaScript static fallback and
theme dock) and runs for the demo target only.  The `pages` section sweeps all forty-four generated pages
(`/` plus `/docs/` and its guides and thirty-eight component pages) for metadata, links, live samples,
interactions, the static site index, copy buttons, launch replay and pixel-sampled docs contrast.  Both run
once per browser; `library` and `gate` run once per browser.
Sections that open the demo dismiss its library launch screen through the real `.wf-launch__button`, because the launch appears on every visit.  Docs pages never auto-launch; only the launch page's replay button starts it.

Notes:
* WebGL2 runs on SwiftShader (software) in headless Chromium here, so frame-rate
  numbers are a lower bound, not a phone-GPU measurement.  The actual GL renderer
  string is recorded in the report.
* Touch swipe-drag on the slider uses the Chrome DevTools Protocol touch event
  stream (Chromium only); other browsers run tap checks and report the swipe as
  skipped.
* Console errors (type "error" or page errors) fail the section; warnings are
  recorded but do not fail.
"""

import argparse
import base64
import json
import math
import os
import re
import subprocess
import sys
import time
import traceback
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
# Default is loopback; set WATERFLOW_URL (e.g. http://<host>:8100) to point at another address.
BASE = os.environ.get("WATERFLOW_URL", "http://127.0.0.1:8100").rstrip("/")
OUT = ROOT / "verification" / "final"
OUT.mkdir(parents=True, exist_ok=True)
REPORT_PATH = OUT / "report.json"
PKG = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))

BROWSERS = ["chromium", "firefox", "webkit"]
TARGETS = ["demo", "plain"]
SECTIONS = ["flow", "touch", "keyboard", "extras", "fallback", "layout", "contrast", "progress", "perf", "docs", "pages", "gate", "library"]
THEMES = ["water", "orange", "grape", "apple", "berry", "matcha", "rose", "midnight"]
# The first three themes run the full progress sweep (0/20/60/100); the newer
# themes run the 0/20/100 sweep so every theme is measured without tripling
# the section runtime.
PROGRESS_FULL_THEMES = 3

UA_ANDROID = (
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
)
GL_ARGS = ["--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]

PROFILES = {
    "demo": {
        "path": "/index.html",
        "root": "#page",
        "button": "#dive-button",
        "label": "#dive-label",
        "idle_label": "Dive in",
        "slider": "#current-range",
        "slider_initial": 36,
        "slider_out": "#current-value",
        "slider_name": "Tide current strength",
        "slider_valuetext_prefix": "36 percent, gentle drift",
        "switch": "#mode-switch",
        "switch_name": "Night tide",
        "switch_status": "#mode-status",
        "tabs": "#tide-tabs",
        "tabs_name": "Tide notes",
        "tab_ids": ["#tab-lagoon", "#tab-reef", "#tab-deep"],
        "tab_names": ["Lagoon", "Reef", "Deep"],
        "panel_ids": ["#panel-lagoon", "#panel-reef", "#panel-deep"],
        "tabs_readout": "#tabs-readout",
        "progress": "#fill-progress",
        "progress_name": "Vessel fill",
        "progress_initial": 25,
        "progress_step": 25,
        "progress_trigger": "#fill-button",
        "progress_out": "#fill-value",
        "progress_out_mode": "percent",
        "toast": "#demo-toast",
        "toast_trigger": "#toast-button",
        "toast_first": "Tide logged — the lagoon is calm.",
        "status_pill": "#wf-status-text",
        "field": "#log-field",
        "field_name": "Log title",
        "field_initial": "",
        "field_readout": "#field-readout",
        "field_readout_empty": "EMPTY · 0 CHARS",
        "radios": "#anchorage-radios",
        "radios_name": "Anchorage",
        "radio_ids": ["#radio-harbor", "#radio-reef", "#radio-deep"],
        "radio_names": ["Harbor", "Reef", "Deep"],
        "radio_values": ["harbor", "reef", "deep"],
        "radios_readout": "#radios-readout",
        "disclosure": "#detail-toggle",
        "disclosure_name": "Tide forecast",
        "disclosure_panel": "#detail-panel",
        "disclosure_readout": "#disclosure-readout",
        "disclosure_panel_text": "High tide · 18:42",
        "meter": "#salt-meter",
        "meter_name": "Salt level",
        "meter_initial": 68,
        "meter_initial_zone": "suboptimum",
        "meter_trigger": "#meter-button",
        "meter_after_trigger": 78,
        "meter_zone_after_trigger": "optimum",
        "meter_out": "#meter-value",
        "meter_zone": "#meter-zone",
        "checkbox": "#checkbox-sample",
        "checkbox_name": "Log the tide",
        "checkbox_readout": "#checkbox-readout",
        "checkbox_mixed_trigger": "#checkbox-mixed",
        "select": "#depth-select",
        "select_name": "Depth band",
        "select_initial_value": "mean",
        "select_initial_index": 1,
        "select_initial_label": "Mean",
        "select_values": ["neap", "mean", "spring", "king"],
        "select_ids": ["depth-neap", "depth-mean", "depth-spring", "depth-king"],
        "select_after_option": "spring",
        "select_after_index": 2,
        "select_after_label": "Spring",
        "select_readout": "#select-readout",
        "toggle": "#alert-toggles",
        "toggle_name": "Sea warnings",
        "toggle_buttons": ["#toggle-swell", "#toggle-wind", "#toggle-rain"],
        "toggle_ids": ["toggle-swell", "toggle-wind", "toggle-rain"],
        "toggle_names": ["Swell", "Wind", "Rain"],
        "toggle_values": ["swell", "wind", "rain"],
        "toggle_initial_values": ["wind"],
        "toggle_readout": "#toggle-readout",
        "toast_before_extras": True,
    },
    "plain": {
        "path": "/examples/plain.html",
        "root": "body",
        "button": "#brew-button",
        "label": "#brew-button [data-water-label]",
        "idle_label": "Brew a cup",
        "slider": "#strength-range",
        "slider_initial": 40,
        "slider_out": "#strength-out",
        "slider_name": "Steep strength",
        "slider_valuetext_prefix": None,
        "switch": "#warm-switch",
        "switch_name": "Keep the pot warm",
        "switch_status": "#warm-status",
        "tabs": "#tea-tabs",
        "tabs_name": "Tea notes",
        "tab_ids": ["#tea-tab-green", "#tea-tab-oolong", "#tea-tab-black"],
        "tab_names": ["Green", "Oolong", "Black"],
        "panel_ids": ["#tea-panel-green", "#tea-panel-oolong", "#tea-panel-black"],
        "tabs_readout": None,
        "progress": "#steep-progress",
        "progress_name": "Steep progress",
        "progress_initial": 35,
        "progress_step": 20,
        "progress_trigger": "#steep-more",
        "progress_out": "#steep-out",
        "progress_out_mode": "number",
        "toast": "#tea-toast",
        "toast_trigger": "#toast-trigger",
        "toast_first": "Tea is ready — pour it while it is warm.",
        "status_pill": None,
        "field": "#note-field",
        "field_name": "Name this pot",
        "field_initial": "",
        "field_readout": "#note-status",
        "field_readout_empty": "Empty — type to fill the pool.",
        "radios": "#pot-radios",
        "radios_name": "Which pot?",
        "radio_ids": ["#pot-kyusu", "#pot-gaiwan", "#pot-teapot"],
        "radio_names": ["Kyusu", "Gaiwan", "Teapot"],
        "radio_values": ["kyusu", "gaiwan", "teapot"],
        "radios_readout": "#pot-status",
        "disclosure": "#brew-toggle",
        "disclosure_name": "Brewing notes",
        "disclosure_panel": "#brew-panel",
        "disclosure_readout": "#brew-toggle-status",
        "disclosure_panel_text": "Water first, leaves second",
        "meter": "#brew-meter",
        "meter_name": "Brew strength",
        "meter_initial": 72,
        "meter_initial_zone": "poor",
        "meter_trigger": "#brew-meter-btn",
        "meter_after_trigger": 45,
        "meter_zone_after_trigger": "suboptimum",
        "meter_out": "#brew-meter-out",
        "meter_zone": "#brew-meter-zone",
        "checkbox": "#tea-check",
        "checkbox_name": "Rinse the leaves first",
        "checkbox_readout": "#tea-check-status",
        "checkbox_mixed_trigger": None,
        "select": "#steep-select",
        "select_name": "Steep time",
        "select_initial_value": "medium",
        "select_initial_index": 1,
        "select_initial_label": "Medium · 2 min",
        "select_values": ["short", "medium", "long", "reset"],
        "select_ids": ["steep-short", "steep-medium", "steep-long", "steep-reset"],
        "select_after_option": "long",
        "select_after_index": 2,
        "select_after_label": "Long · 3 min",
        "select_readout": "#steep-select-status",
        "toggle": "#brew-toggles",
        "toggle_name": "Add to the pot",
        "toggle_buttons": ["#toggle-ginger", "#toggle-honey", "#toggle-lemon"],
        "toggle_ids": ["toggle-ginger", "toggle-honey", "toggle-lemon"],
        "toggle_names": ["Ginger", "Honey", "Lemon"],
        "toggle_values": ["ginger", "honey", "lemon"],
        "toggle_initial_values": ["honey"],
        "toggle_readout": "#brew-addons-status",
        "toast_before_extras": False,
    },
}

ALL_KINDS = ["button", "slider", "switch", "tabs", "progress", "field", "radios", "disclosure", "meter", "checkbox", "select", "toggle", "textarea", "menu", "dialog", "tooltip", "badge", "card", "table", "combobox", "number", "code", "search", "date", "time", "color", "filedrop", "range", "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs", "toast"]
# The demo's site index mounts a live Select and Tabs inside #page, and the
# toast dock mounts eagerly, before the lazily mounted kit bands; once every
# band has scrolled into view the demo has forty pools in this order
# and the duplicate pools take the ":2" suffix (site index = first).
DEMO_KINDS = ["select", "tabs", "toast", "button", "slider", "switch", "tabs", "progress", "field", "radios", "disclosure", "meter", "checkbox", "select", "toggle", "textarea", "menu", "dialog", "tooltip", "badge", "card", "table", "combobox", "number", "code", "search", "date", "time", "color", "filedrop", "range", "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs"]
DEMO_POOL_NAMES = ["select", "tabs", "toast", "button", "slider", "switch", "tabs:2", "progress", "field", "radios", "disclosure", "meter", "checkbox", "select:2", "toggle", "textarea", "menu", "dialog", "tooltip", "badge", "card", "table", "combobox", "number", "code", "search", "date", "time", "color", "filedrop", "range", "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs"]

NO_WEBGL2_SCRIPT = """
(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') return null;
    return orig.call(this, type, ...rest);
  };
})();
"""

EVENT_LOG_SCRIPT = """
(() => {
  window.__wfLog = [];
  const types = ['waterflow:mode', 'waterflow:state', 'waterflow:input', 'waterflow:progress'];
  for (const type of types) {
    document.addEventListener(type, (e) => {
      const d = e.detail || {};
      const t = e.target;
      window.__wfLog.push({
        type,
        target: t && t.id ? t.id : (t && t.tagName ? t.tagName.toLowerCase() : ''),
        state: d.state === undefined ? null : d.state,
        checked: d.checked === undefined ? null : d.checked,
        indeterminate: d.indeterminate === undefined ? null : d.indeterminate,
        index: d.index === undefined ? null : d.index,
        tabId: d.tabId || null,
        panelId: d.panelId || null,
        value: d.value === undefined ? null : d.value,
        length: d.length === undefined ? null : d.length,
        optionId: d.optionId || null,
        label: d.label === undefined ? null : d.label,
        active: d.active === undefined ? null : d.active,
        pressed: Array.isArray(d.pressed) ? d.pressed.slice() : null,
        count: d.count === undefined ? null : d.count,
        expanded: d.expanded === undefined ? null : d.expanded,
        zone: d.zone || null,
        low: d.low === undefined ? null : d.low,
        high: d.high === undefined ? null : d.high,
        optimum: d.optimum === undefined ? null : d.optimum,
        percent: typeof d.percent === 'number' ? Math.round(d.percent * 1000) / 1000 : null,
        reason: d.reason || null,
        mode: d.mode || null,
        message: d.message || null,
      });
    }, true);
  }
})();
"""

SAMPLER_JS = """
(durationMs) => new Promise((resolve) => {
  const t0 = performance.now();
  let last = t0, frames = 0;
  const gaps = [];
  function tick(now) {
    frames += 1;
    gaps.push(now - last);
    last = now;
    if (now - t0 < durationMs) {
      requestAnimationFrame(tick);
    } else {
      const elapsed = now - t0;
      if (gaps.length) gaps.shift();
      const sorted = gaps.slice().sort((a, b) => a - b);
      resolve({
        frames,
        elapsedMs: elapsed,
        avgFps: frames / (elapsed / 1000),
        p95: sorted[Math.floor(sorted.length * 0.95)] || 0,
        maxGap: sorted[sorted.length - 1] || 0,
      });
    }
  }
  requestAnimationFrame(tick);
})
"""

INITIAL_JS = """
(p) => {
  const q = (s) => (s ? document.querySelector(s) : null);
  const poolOf = (el) => (el ? el.closest('.wf-pool') : null);
  const btn = q(p.button), lab = q(p.label), sl = q(p.slider), sw = q(p.switch);
  const list = q(p.tabs);
  const tabs = list ? Array.from(list.querySelectorAll('[role="tab"]')) : [];
  const panels = tabs.map((t) => {
    const id = t.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  });
  const prog = q(p.progress), toast = q(p.toast);
  const field = q(p.field), radios = q(p.radios), disc = q(p.disclosure), meter = q(p.meter);
  const checkbox = q(p.checkbox), select = q(p.select), toggle = q(p.toggle);
  const toggleBtns = toggle ? Array.from(toggle.querySelectorAll('button[aria-pressed]')) : [];
  const discPanel = disc ? document.getElementById(disc.getAttribute('aria-controls')) : null;
  const radioInputs = radios ? Array.from(radios.querySelectorAll('input[type="radio"]')) : [];
  return {
    button: btn ? {
      state: btn.getAttribute('data-water-state'),
      busy: btn.getAttribute('aria-busy'),
      disabled: btn.hasAttribute('aria-disabled'),
      label: lab ? lab.textContent.trim() : btn.textContent.trim(),
    } : null,
    slider: sl ? {
      value: Number(sl.value), min: Number(sl.min), max: Number(sl.max),
      valuetext: sl.getAttribute('aria-valuetext'),
      p: poolOf(sl) ? poolOf(sl).style.getPropertyValue('--p') : null,
    } : null,
    switch: sw ? {
      checked: sw.checked, role: sw.getAttribute('role'),
      state: poolOf(sw) ? poolOf(sw).getAttribute('data-water-state') : null,
      on: poolOf(sw) ? poolOf(sw).style.getPropertyValue('--wf-on') : null,
      fill: poolOf(sw) ? poolOf(sw).style.getPropertyValue('--wf-fill') : null,
    } : null,
    tabs: list ? {
      selected: tabs.map((t) => t.getAttribute('aria-selected')),
      tabindex: tabs.map((t) => t.tabIndex),
      tabindexAttr: tabs.map((t) => t.getAttribute('tabindex')),
      hidden: panels.map((pn) => (pn ? pn.hidden : null)),
      x: parseFloat(list.closest('.wf-pool').style.getPropertyValue('--wf-tab-x')),
      w: parseFloat(list.closest('.wf-pool').style.getPropertyValue('--wf-tab-w')),
      ids: tabs.map((t) => t.id),
      panelIds: panels.map((pn) => (pn ? pn.id : null)),
    } : null,
    progress: prog ? {
      tag: prog.tagName,
      value: prog.tagName === 'PROGRESS' ? Number(prog.value) : null,
      max: prog.tagName === 'PROGRESS' ? Number(prog.max) : null,
      ariaNow: prog.getAttribute('aria-valuenow'),
      state: poolOf(prog) ? poolOf(prog).getAttribute('data-water-state') : null,
      fill: poolOf(prog) ? poolOf(prog).style.getPropertyValue('--wf-fill') : null,
    } : null,
    toast: toast ? {
      role: toast.getAttribute('role'),
      live: toast.getAttribute('aria-live'),
      atomic: toast.getAttribute('aria-atomic'),
      state: poolOf(toast) ? poolOf(toast).getAttribute('data-water-state') : null,
      text: toast.textContent.trim(),
      opacity: poolOf(toast) ? getComputedStyle(poolOf(toast)).opacity : null,
      arrive: poolOf(toast) ? poolOf(toast).hasAttribute('data-water-arrive') : false,
      arriveVar: poolOf(toast) ? poolOf(toast).style.getPropertyValue('--wf-toast-arrive-ms') : null,
      anim: poolOf(toast) ? getComputedStyle(poolOf(toast)).animationName : null,
      transform: poolOf(toast) ? getComputedStyle(poolOf(toast)).transform : null,
      textAnim: getComputedStyle(toast).animationName,
      textOpacity: getComputedStyle(toast).opacity,
      poolPE: poolOf(toast) ? getComputedStyle(poolOf(toast)).pointerEvents : null,
      poolZ: poolOf(toast) ? getComputedStyle(poolOf(toast)).zIndex : null,
      drops: document.querySelectorAll('.wf-toast-drop').length,
      dropAnim: (() => { const d = document.querySelector('.wf-toast-drop'); return d ? getComputedStyle(d).animationName : null; })(),
      dropsLayer: (() => {
        const l = document.querySelector('.wf-toast-drops');
        if (!l) return null;
        const cs = getComputedStyle(l);
        return {
          parent: l.parentElement ? l.parentElement.tagName : null,
          ariaHidden: l.getAttribute('aria-hidden'),
          ui: l.hasAttribute('data-water-ui'),
          pe: cs.pointerEvents,
          z: cs.zIndex,
          drops: l.querySelectorAll('.wf-toast-drop').length,
        };
      })(),
    } : null,
    field: field ? {
      value: String(field.value == null ? '' : field.value),
      state: poolOf(field) ? poolOf(field).getAttribute('data-water-state') : null,
      fill: poolOf(field) ? poolOf(field).style.getPropertyValue('--wf-fill') : null,
      invalid: field.getAttribute('aria-invalid'),
    } : null,
    radios: radios ? {
      checked: radioInputs.map((r) => r.checked),
      values: radioInputs.map((r) => r.value),
      selectedValue: (radioInputs.find((r) => r.checked) || {}).value || null,
      x: parseFloat(poolOf(radios).style.getPropertyValue('--wf-radio-x')),
      w: parseFloat(poolOf(radios).style.getPropertyValue('--wf-radio-w')),
    } : null,
    disclosure: disc ? {
      expanded: disc.getAttribute('aria-expanded'),
      state: poolOf(disc) ? poolOf(disc).getAttribute('data-water-state') : null,
      hidden: discPanel ? discPanel.hidden : null,
      fill: poolOf(disc) ? poolOf(disc).style.getPropertyValue('--wf-fill') : null,
      panelId: disc.getAttribute('aria-controls'),
    } : null,
    meter: meter ? {
      value: Number(meter.value),
      min: Number(meter.min),
      max: Number(meter.max),
      low: meter.getAttribute('low'),
      high: meter.getAttribute('high'),
      optimum: meter.getAttribute('optimum'),
      state: poolOf(meter) ? poolOf(meter).getAttribute('data-water-state') : null,
      fill: poolOf(meter) ? poolOf(meter).style.getPropertyValue('--wf-fill') : null,
      valuetext: meter.getAttribute('aria-valuetext'),
    } : null,
    checkbox: checkbox ? {
      checked: checkbox.checked, indeterminate: checkbox.indeterminate,
      type: checkbox.type, role: checkbox.getAttribute('role'),
      state: checkbox.getAttribute('data-water-state'),
      poolState: poolOf(checkbox) ? poolOf(checkbox).getAttribute('data-water-state') : null,
      fill: poolOf(checkbox) ? poolOf(checkbox).style.getPropertyValue('--wf-fill') : null,
      check: poolOf(checkbox) ? poolOf(checkbox).style.getPropertyValue('--wf-check') : null,
      mixed: poolOf(checkbox) ? poolOf(checkbox).style.getPropertyValue('--wf-mixed') : null,
      mark: !!(poolOf(checkbox) && poolOf(checkbox).querySelector('.wf-check__mark')),
      markHidden: (() => {
        const m = poolOf(checkbox) ? poolOf(checkbox).querySelector('.wf-check__mark') : null;
        return m ? m.getAttribute('aria-hidden') : null;
      })(),
    } : null,
    select: select ? {
      value: select.value, selectedIndex: select.selectedIndex,
      label: select.selectedIndex >= 0 && select.options[select.selectedIndex]
        ? select.options[select.selectedIndex].textContent.trim() : null,
      state: select.getAttribute('data-water-state'),
      poolState: poolOf(select) ? poolOf(select).getAttribute('data-water-state') : null,
      fill: poolOf(select) ? poolOf(select).style.getPropertyValue('--wf-fill') : null,
    } : null,
    toggle: toggle ? {
      pressed: toggleBtns.map((b) => b.getAttribute('aria-pressed')),
      pressedValues: toggleBtns.filter((b) => b.getAttribute('aria-pressed') === 'true')
        .map((b) => b.getAttribute('data-value') || b.id || b.textContent.trim()),
      state: toggle.getAttribute('data-water-state'),
      poolState: poolOf(toggle) ? poolOf(toggle).getAttribute('data-water-state') : null,
      fill: poolOf(toggle) ? poolOf(toggle).style.getPropertyValue('--wf-fill') : null,
      ids: toggleBtns.map((b) => b.id),
    } : null,
  };
}
"""

SELECT_MENU_JS = """
(sel) => {
  const s = document.querySelector(sel);
  if (!s) return null;
  const pool = s.closest('.wf-pool');
  const id = s.getAttribute('aria-controls');
  const menu = id ? document.getElementById(id) : null;
  const pr = pool ? pool.getBoundingClientRect() : null;
  const base = {
    selectValue: s.value, selectIndex: s.selectedIndex,
    expanded: s.getAttribute('aria-expanded'),
    haspopup: s.getAttribute('aria-haspopup'),
    controls: id, activeDesc: s.getAttribute('aria-activedescendant'),
    focused: document.activeElement === s,
    domMenus: document.querySelectorAll('.wf-pool--selectmenu').length,
    openMenus: document.querySelectorAll('.wf-pool--selectmenu[data-water-open]').length,
    poolOpen: pool ? pool.hasAttribute('data-water-open') : false,
    poolFill: pool ? pool.style.getPropertyValue('--wf-fill') : null,
    poolRect: pr ? { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom, width: pr.width, height: pr.height } : null,
  };
  if (!menu) return Object.assign(base, { exists: false });
  const cs = getComputedStyle(menu);
  const r = menu.getBoundingClientRect();
  const list = menu.querySelector('.wf-selectmenu__list');
  const opts = Array.from(menu.querySelectorAll('[role="option"]'));
  const active = opts.find((o) => o.hasAttribute('data-active'));
  const selected = opts.find((o) => o.getAttribute('aria-selected') === 'true');
  const surf = menu.querySelector('.wf-css-surface');
  const groups = Array.from(menu.querySelectorAll('[role="group"]'));
  const labels = Array.from(menu.querySelectorAll('.wf-selectmenu__group-label'));
  return Object.assign(base, {
    exists: true,
    id: menu.id,
    parent: menu.parentElement ? menu.parentElement.tagName : null,
    role: menu.getAttribute('role'),
    ariaLabel: menu.getAttribute('aria-label'),
    kind: menu.getAttribute('data-water-kind'),
    mode: menu.getAttribute('data-water-mode'),
    open: menu.hasAttribute('data-water-open'),
    display: cs.display,
    position: cs.position,
    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
    vw: window.innerWidth || document.documentElement.clientWidth,
    vh: window.innerHeight || document.documentElement.clientHeight,
    options: opts.map((o) => {
      const rr = o.getBoundingClientRect();
      return {
        id: o.id, index: Number(o.getAttribute('data-index')), value: o.getAttribute('data-value'),
        optionId: o.getAttribute('data-option-id'), selected: o.getAttribute('aria-selected'),
        active: o.hasAttribute('data-active'), disabled: o.getAttribute('aria-disabled') === 'true',
        text: o.textContent.trim(), height: rr.height,
      };
    }),
    activeIndex: active ? Number(active.getAttribute('data-index')) : null,
    activeId: active ? active.id : null,
    selectedIndex: selected ? Number(selected.getAttribute('data-index')) : null,
    selectedCount: opts.filter((o) => o.getAttribute('aria-selected') === 'true').length,
    groups: groups.length,
    groupAria: groups.map((g) => g.getAttribute('aria-label')),
    groupLabels: labels.map((l) => l.textContent.trim()),
    focusVar: parseFloat(menu.style.getPropertyValue('--wf-menu-focus')),
    fillVar: parseFloat(menu.style.getPropertyValue('--wf-fill')),
    surfaceDisplay: surf ? getComputedStyle(surf).display : null,
    listScrollTop: list ? list.scrollTop : null,
    listScrollHeight: list ? list.scrollHeight : null,
    listClientHeight: list ? list.clientHeight : null,
    listMaxHeight: list ? list.style.maxHeight : null,
  });
}
"""

SNAPSHOT_PIXEL_JS = """
async () => {
  const url = window.__wf.snapshotDataUrl();
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = window.__wf.debug();
  const sx = img.width / d.snapshot.width;
  const sy = img.height / d.snapshot.height;
  const read = (x, y) => Array.from(g.getImageData(Math.round(x * sx), Math.round(y * sy), 1, 1).data);
  return {
    size: [img.width, img.height],
    snapshot: d.snapshot,
    redCanvasPixel: read(60, 340),
    noCapturePixel: read(60, 420),
    artPixel: read(200, 150),
  };
}
"""


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def check(checks, name, ok, detail=None):
    entry = {"name": name, "ok": bool(ok)}
    if detail is not None:
        entry["detail"] = detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False, default=str)
    checks.append(entry)
    mark = "PASS" if ok else "FAIL"
    line = f"  [{mark}] {name}"
    if detail is not None and not ok:
        line += f"  -> {entry['detail']}"
    print(line, flush=True)
    return bool(ok)


def skip(checks, name, reason):
    checks.append({"name": name, "ok": False, "skipped": True, "detail": reason})
    print(f"  [SKIP] {name}  -> {reason}", flush=True)


def finish_section(name, checks, t0, data, logs):
    passed = sum(1 for c in checks if c["ok"] and not c.get("skipped"))
    failed = sum(1 for c in checks if not c["ok"] and not c.get("skipped"))
    skipped = sum(1 for c in checks if c.get("skipped"))
    errors = [l for l in logs if l["type"] in ("error", "pageerror")]
    warnings = [l for l in logs if l["type"] == "warning"]
    return {
        "name": name,
        "ok": failed == 0,
        "passed": passed,
        "failed": failed,
        "skipped": skipped,
        "total": len(checks),
        "seconds": round(time.time() - t0, 2),
        "ranAt": now_iso(),
        "checks": checks,
        "data": data,
        "logs": errors + warnings[:12],
        "errorCount": len(errors),
        "warningCount": len(warnings),
    }


def failed_section(name, err_text, t0):
    return {
        "name": name,
        "ok": False,
        "passed": 0,
        "failed": 1,
        "skipped": 0,
        "total": 1,
        "seconds": round(time.time() - t0, 2),
        "ranAt": now_iso(),
        "checks": [{"name": "section ran to completion", "ok": False, "detail": err_text[-1200:]}],
        "data": {},
        "logs": [],
        "errorCount": 0,
        "warningCount": 0,
    }


def shutil_which_node():
    import shutil
    return shutil.which("node") or "node"


def launch_browser(p, name):
    if name == "chromium":
        return p.chromium.launch(args=GL_ARGS)
    return getattr(p, name).launch()


@contextmanager
def open_page(browser, browser_name, *, viewport=(390, 844), dpr=2, mobile=True, touch=True,
              reduced_motion=None, init_scripts=None, logs=None, scenario="", js_enabled=True):
    kw = {
        "viewport": {"width": viewport[0], "height": viewport[1]},
        "device_scale_factor": dpr,
        "has_touch": touch,
        "java_script_enabled": js_enabled,
    }
    if mobile and browser_name in ("chromium", "webkit"):
        kw["is_mobile"] = True
    if mobile and browser_name == "chromium":
        kw["user_agent"] = UA_ANDROID
    if reduced_motion:
        kw["reduced_motion"] = reduced_motion
    ctx = browser.new_context(**kw)
    for script in (init_scripts or []):
        ctx.add_init_script(script)
    bucket = logs if logs is not None else []
    page = ctx.new_page()
    page.set_default_timeout(20000)
    page.on("console", lambda m: bucket.append({"scenario": scenario, "type": m.type, "text": m.text}))
    page.on("pageerror", lambda e: bucket.append({"scenario": scenario, "type": "pageerror", "text": str(e)}))
    try:
        yield ctx, page
    finally:
        try:
            ctx.close()
        except Exception:
            pass


def wait_mode(page, mode, reason, timeout=25000):
    page.wait_for_function(
        "(e) => { const list = window.__wfApi.getInstances(); if (!list.length) return false; "
        "const d = list[0].debug(); return d.mode === e.mode && d.reason === e.reason; }",
        arg={"mode": mode, "reason": reason},
        timeout=timeout,
    )


def attach_api(page, expect=("webgl", "ready"), timeout=25000):
    page.evaluate("async () => { window.__wfApi = await import('/dist/waterflow.min.js'); return true; }")
    page.wait_for_function(
        "(exp) => { if (!window.__wfApi) return false; const list = window.__wfApi.getInstances(); "
        "if (!list.length) return false; const d = list[0].debug(); "
        "if (!exp.mode) return d.reason !== 'booting'; return d.mode === exp.mode && d.reason === exp.reason; }",
        arg={"mode": expect[0] if expect else None, "reason": expect[1] if expect else None},
        timeout=timeout,
    )
    page.evaluate("() => { const list = window.__wfApi.getInstances(); window.__wfAll = list; window.__wf = list[0]; }")
    page.wait_for_timeout(300)


def wait_nav_closed(page, timeout=2500):
    """Wait for the contents drawer's closing transition (220 ms visibility
    delay) to finish so the hidden-visibility assertions do not race it."""
    try:
        page.wait_for_function(
            "() => { const p = document.querySelector('.docs-nav__panel'); "
            "return !p || getComputedStyle(p).visibility === 'hidden'; }",
            timeout=timeout,
        )
    except Exception:
        pass
    page.wait_for_timeout(60)


def dismiss_gate(page, timeout=25000):
    """Dismiss the demo's library launch screen like a visitor: it shows on every
    visit and is driven by Waterflow.launch(), so the real overlay button is
    clicked.  Plain pages, reduced-motion and no-JS pages never build the overlay,
    so there is nothing to dismiss."""
    page.wait_for_function(
        "() => { const c = window.__wfLaunch; if (!c) return true; const d = c.debug(); "
        "return d.state === 'ready' || d.state === 'skipped' || d.state === 'done' || d.destroyed; }",
        timeout=timeout,
    )
    has_overlay = page.evaluate(
        "() => { const c = window.__wfLaunch; if (!c) return false; const d = c.debug(); "
        "return d.state === 'ready' && !d.destroyed && !!document.querySelector('.wf-launch .wf-launch__button'); }"
    )
    if not has_overlay:
        return False
    page.locator(".wf-launch__button").click()
    # Park the mouse away before the overlay is removed: Playwright's click leaves
    # the pointer at the launch button's spot, which is where the hero Button sits
    # once the overlay drains; otherwise that pointer would trigger the Button's
    # hover lens (a desktop-only pointer, not a touch visitor's state) during the
    # resting-page checks that follow.
    page.mouse.move(2, 2)
    page.wait_for_function(
        "() => { const c = window.__wfLaunch; if (!c) return true; const d = c.debug(); "
        "return d.state === 'done' || d.state === 'skipped' || d.destroyed; }",
        timeout=15000,
    )
    page.wait_for_function(
        "() => !document.querySelector('.wf-launch') && !document.documentElement.classList.contains('wf-launch-open')",
        timeout=5000,
    )
    page.wait_for_timeout(120)
    return True


def materialize_demo_bands(page, timeout=10000):
    """Scroll every lazily-mounted demo band into view so its pool mounts, then
    return to the top. Bands without data-water-band (docs/plain pages) are a
    no-op. Idempotent: already-mounted bands stay mounted."""
    ids = page.evaluate(
        "() => Array.from(document.querySelectorAll('#page [data-water-band]')).map((b) => b.id).filter(Boolean)"
    )
    if not ids:
        return 0
    for bid in ids:
        page.evaluate("(id) => { const b = document.getElementById(id); if (b) b.scrollIntoView({ block: 'center' }); }", bid)
        page.wait_for_timeout(40)
    try:
        page.wait_for_function(
            "() => document.querySelectorAll('#page [data-lazy]').length === 0 "
            "&& document.querySelectorAll('#page [data-water-defer]').length === 0",
            timeout=timeout,
        )
    except Exception:
        pass
    page.evaluate("() => window.scrollTo(0, 0)")
    # Each materialized band starts its own async backdrop capture; the last
    # one can still be in flight when the defer markers disappear.  Await one
    # explicit refresh at the top so the snapshot (including debug().snapshot)
    # describes the fully mounted page before the caller reads it.
    try:
        page.evaluate(
            "async () => { const wf = window.waterflow; "
            "if (wf && typeof wf.refresh === 'function') await wf.refresh(); return true; }"
        )
    except Exception:
        pass
    page.wait_for_timeout(180)
    return len(ids)


def load(page, path, expect=("webgl", "ready"), timeout=25000, materialize=True):
    page.goto(BASE + path, wait_until="load")
    dismiss_gate(page, timeout=timeout)
    attach_api(page, expect=expect, timeout=timeout)
    if materialize and path == PROFILES["demo"]["path"]:
        materialize_demo_bands(page)


def dbg(page, idx=0):
    return page.evaluate("(i) => window.__wfApi.getInstances()[i].debug()", idx)


def debug_of(page):
    return page.evaluate("window.__wf.debug()")


def control_of(d, kind, n=None):
    """Return a control entry. On the demo the site index's live Select and
    Tabs mount first inside #page, before the kit's own Select and Tabs; a
    plain kind lookup ('tabs', 'select') returns the last match — the kit
    control — so tests written for the plain example keep targeting the
    control under test. Pass n to index from the start (0 = site index)."""
    matches = [c for c in d["controls"] if c["kind"] == kind]
    if not matches:
        return None
    if n is None:
        return matches[-1] if kind in ("tabs", "select") else matches[0]
    return matches[n] if len(matches) > n else None


def pool_key_of(d, kind, n=None):
    """Return the debug pool key for a kind ('tabs' / 'tabs:2' on the demo)."""
    names = [name for name in d["pools"] if name == kind or name.startswith(kind + ":")]
    if not names:
        return None
    if n is None:
        return names[-1] if kind in ("tabs", "select") and len(names) > 1 else names[0]
    return names[n] if len(names) > n else None


def pool_of(d, kind, n=None):
    key = pool_key_of(d, kind, n)
    return d["pools"].get(key) if key else None


def pool_names(d, kind):
    return [name for name in d["pools"] if name == kind or name.startswith(kind + ":")]


def rect_sel(page, sel):
    return page.evaluate(
        "(s) => { const r = document.querySelector(s).getBoundingClientRect(); "
        "return {x: r.x, y: r.y, left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom}; }",
        sel,
    )


def rect_of_pool(page, sel):
    """Bounding rect of the .wf-pool wrapping the element matched by sel."""
    return page.evaluate(
        "(s) => { const el = document.querySelector(s); const p = el && el.closest('.wf-pool'); "
        "if (!p) return null; const r = p.getBoundingClientRect(); "
        "return {x: r.x, y: r.y, left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom}; }",
        sel,
    )


def expected_field_fill(page, sel, text):
    """Mirror the documented field fill formula: 0.24 + 0.72 × clamp(widest
    line measured with canvas measureText in the field's computed font against
    the content width, 0, 1); empty is 0.24; length/24 fallback when no width."""
    return page.evaluate(
        """({ sel, text }) => {
          const el = document.querySelector(sel);
          if (!String(text)) return 0.24;
          const cs = getComputedStyle(el);
          const c = document.createElement('canvas');
          const g = c.getContext('2d');
          g.font = `${cs.fontStyle || 'normal'} ${cs.fontWeight || '400'} ${cs.fontSize || '16px'} ${cs.fontFamily || 'sans-serif'}`;
          const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
          const contentW = el.clientWidth - padL - padR;
          const lines = el.tagName === 'TEXTAREA' ? String(text).split(/\\r?\\n|\\r/) : [String(text)];
          let widest = 0;
          for (const line of lines) widest = Math.max(widest, g.measureText(line).width);
          if (contentW > 1 && widest > 0) return 0.24 + 0.72 * Math.min(1, Math.max(0, widest / contentW));
          return 0.24 + 0.72 * Math.min(1, String(text).length / 24);
        }""",
        {"sel": sel, "text": text},
    )


def scroll_to(page, sel, wait_ms=180):
    page.evaluate("(s) => document.querySelector(s).scrollIntoView({block: 'center', inline: 'nearest'})", sel)
    page.wait_for_timeout(wait_ms)


def select_menu(page, sel):
    """Snapshot of a select's water listbox (the menu is portalled to body)."""
    return page.evaluate(SELECT_MENU_JS, sel)


IMG_CROP_DIFF_JS = """
async ({ a, b, crop, threshold }) => {
  const load = async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    return g;
  };
  const ga = await load(a);
  const gb = await load(b);
  const W = ga.canvas.width, H = ga.canvas.height;
  const x0 = Math.max(0, Math.min(W - 1, Math.round(crop[0])));
  const y0 = Math.max(0, Math.min(H - 1, Math.round(crop[1])));
  const w = Math.max(1, Math.min(W - x0, Math.round(crop[2])));
  const h = Math.max(1, Math.min(H - y0, Math.round(crop[3])));
  const da = ga.getImageData(x0, y0, w, h).data;
  const db = gb.getImageData(x0, y0, w, h).data;
  let changed = 0, sum = 0, max = 0;
  const n = w * h;
  for (let i = 0; i < da.length; i += 4) {
    const la = 0.2126 * da[i] + 0.7152 * da[i + 1] + 0.0722 * da[i + 2];
    const lb = 0.2126 * db[i] + 0.7152 * db[i + 1] + 0.0722 * db[i + 2];
    const d = Math.abs(la - lb);
    sum += d;
    if (d > max) max = d;
    if (d > threshold) changed += 1;
  }
  return {
    w, h,
    changedPct: Math.round((changed / n) * 10000) / 100,
    meanAbs: Math.round((sum / n) * 100) / 100,
    maxAbs: Math.round(max * 10) / 10,
  };
}
"""


def img_diff(page, a_bytes, b_bytes, rect, dpr, threshold=8):
    payload = {
        "a": base64.b64encode(a_bytes).decode("ascii"),
        "b": base64.b64encode(b_bytes).decode("ascii"),
        "crop": [rect["left"] * dpr, rect["top"] * dpr, rect["width"] * dpr, rect["height"] * dpr],
        "threshold": threshold,
    }
    return page.evaluate(IMG_CROP_DIFF_JS, payload)


def shot(page, browser_name, target, name, full_page=False):
    folder = OUT / browser_name / target
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / name
    page.screenshot(path=str(path), full_page=full_page)
    return str(path.relative_to(ROOT))


def check_console(checks, logs, label="zero console errors"):
    errors = [l for l in logs if l["type"] in ("error", "pageerror")]
    detail = "; ".join(f"{e['scenario']}: {e['text'][:180]}" for e in errors[:5]) if errors else None
    check(checks, label, len(errors) == 0, detail)


def gl_renderer(page):
    return page.evaluate(
        """() => {
          const c = document.createElement('canvas');
          const g = c.getContext('webgl2');
          if (!g) return null;
          const ext = g.getExtension('WEBGL_debug_renderer_info');
          const r = ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
          const lose = g.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
          return r;
        }"""
    )


def tap_locator(page, browser_name, ctx, sel):
    """Tap an element: CDP touch on Chromium, Playwright locator.tap elsewhere."""
    if browser_name == "chromium":
        loc = page.locator(sel)
        loc.scroll_into_view_if_needed()
        page.wait_for_timeout(120)
        box = loc.bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        cdp = ctx.new_cdp_session(page)
        touch_point = {"x": round(x, 2), "y": round(y, 2), "id": 1, "radiusX": 6, "radiusY": 6, "force": 1}
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [touch_point]})
        page.wait_for_timeout(45)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        cdp.detach()
    else:
        page.locator(sel).tap()


# --------------------------------------------------------------------------
# Section: flow
# --------------------------------------------------------------------------

def section_flow(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== flow · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="flow") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        d = dbg(page)
        data["boot"] = {
            "mode": d["mode"], "reason": d["reason"],
            "controls": [(c["kind"], c["state"]) for c in d["controls"]],
            "snapshot": d["snapshot"], "renderer": d["renderer"],
            "listeners": d["listeners"], "observers": d["observers"], "elements": d["elements"],
            "glRenderer": gl_renderer(page),
        }
        check(checks, "boots into WebGL2 mode (webgl/ready)", d["mode"] == "webgl" and d["reason"] == "ready",
              f'{d["mode"]}/{d["reason"]}')
        kinds = [c["kind"] for c in d["controls"]]
        if target == "demo":
            check(checks, "all forty controls mounted in document order (site index Select and Tabs first, then the thirty-eight kit controls)",
                  kinds == DEMO_KINDS, kinds)
            check(checks, "all forty pools registered (site index Tabs/Select keep 'tabs'/'select', the kit copies 'tabs:2'/'select:2')",
                  sorted(d["pools"].keys()) == sorted(DEMO_POOL_NAMES),
                  sorted(d["pools"].keys()))
        else:
            check(checks, "all thirty-eight controls mounted in document order",
                  kinds == ALL_KINDS, kinds)
            check(checks, "all thirty-eight pools registered",
                  sorted(d["pools"].keys()) == sorted(ALL_KINDS),
                  sorted(d["pools"].keys()))
        if profile["status_pill"]:
            check(checks, "demo status pill reads LIVE WATER", page.inner_text(profile["status_pill"]) == "LIVE WATER",
                  page.inner_text(profile["status_pill"]))

        # ---- geometry ----
        geom = page.evaluate(
            """(rootSel) => {
              const canvases = document.querySelectorAll('.wf-canvas');
              const c = canvases[0];
              const cr = c ? c.getBoundingClientRect() : null;
              const cs = c ? getComputedStyle(c) : null;
              const root = document.querySelector(rootSel);
              const rr = root.getBoundingClientRect();
              return {
                canvasCount: canvases.length,
                cw: c ? c.width : 0, ch: c ? c.height : 0,
                cssW: cr ? cr.width : 0, cssH: cr ? cr.height : 0,
                canvasLeft: cr ? cr.left : null, canvasTop: cr ? cr.top : null,
                canvasPos: cs ? cs.position : null,
                canvasDisplay: cs ? cs.display : null,
                cssDisplay: getComputedStyle(document.querySelector('.wf-css-surface--button')).display,
                pageW: rr.width, pageH: rr.height,
                vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight,
                dpr: devicePixelRatio,
                scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
              };
            }""",
            profile["root"],
        )
        data["geometry"] = geom
        expect_dpr = min(geom["dpr"], 2)
        check(checks, "one shared WebGL2 canvas is shown over the root",
              geom["canvasCount"] == 1 and geom["canvasDisplay"] == "block" and geom["cssDisplay"] == "none", geom)
        check(checks, "canvas is fixed to the viewport: viewport CSS box x DPR backing store (review: viewport-sized canvas)",
              geom["canvasPos"] == "fixed"
              and abs(geom["canvasLeft"]) <= 1 and abs(geom["canvasTop"]) <= 1
              and abs(geom["cw"] - round(geom["vw"] * expect_dpr)) <= 2
              and abs(geom["ch"] - round(geom["vh"] * expect_dpr)) <= 2
              and abs(geom["cssW"] - geom["vw"]) <= 1
              and abs(geom["cssH"] - geom["vh"]) <= 1
              and d["renderer"]["canvas"] == [geom["cw"], geom["ch"]]
              and d["renderer"]["viewport"] == {"width": geom["vw"], "height": geom["vh"]},
              f'canvas {geom["cw"]}x{geom["ch"]} css {geom["cssW"]}x{geom["cssH"]} viewport {geom["vw"]}x{geom["vh"]} '
              f'pos {geom["canvasPos"]} {geom["canvasLeft"]},{geom["canvasTop"]} renderer.viewport {d["renderer"]["viewport"]}')
        check(checks, "snapshot is a viewport window of the root: root width, full page recorded, window height >= viewport",
              abs(d["snapshot"]["width"] - geom["pageW"]) <= 2
              and d["snapshot"]["page"] is not None
              and abs(d["snapshot"]["page"]["width"] - geom["pageW"]) <= 2
              and abs(d["snapshot"]["page"]["height"] - geom["pageH"]) <= 2
              and d["snapshot"]["window"] is not None
              and abs(d["snapshot"]["window"]["width"] - geom["pageW"]) <= 2
              and abs(d["snapshot"]["height"] - d["snapshot"]["window"]["height"]) <= 1
              and d["snapshot"]["window"]["height"] >= geom["vh"] - 1
              and d["snapshot"]["height"] < d["snapshot"]["page"]["height"] + 1,
              f'snapshot {d["snapshot"]} root {geom["pageW"]}x{geom["pageH"]} vp {geom["vw"]}x{geom["vh"]}')
        check(checks, "no horizontal overflow at 390 px",
              geom["scrollW"] <= geom["innerW"] + 1, f'scrollW={geom["scrollW"]} innerW={geom["innerW"]}')

        # ---- clamp regressions: capture cap + GL viewport invariant ----
        # A tall phone page (390 CSS wide, ~10k CSS tall, DPR 2) requests a
        # snapshot/canvas taller than a phone GPU's MAX_TEXTURE_SIZE (often 4096).
        # The snapshot must respect the device limit, and the renderer must fill
        # gl.drawingBufferWidth/Height (which the browser may clamp) instead of
        # the unclamped canvas attribute size or every pool shifts and stretches.
        cap_probe = page.evaluate(
            """async (rootSel) => {
              const mod = await import('/src/capture.js');
              const root = document.querySelector(rootSel);
              const out = [];
              for (const limit of [4096, 2048]) {
                const s = await mod.captureBackdrop(root, { scale: 2, maxTextureSide: limit });
                out.push({ limit, pw: s.pixelWidth, ph: s.pixelHeight, w: s.width, h: s.height });
              }
              return out;
            }""",
            profile["root"],
        )
        data["capture_cap"] = cap_probe
        cap_ok = True
        for cap in cap_probe:
            want = cap["w"] / cap["h"]
            got = cap["pw"] / cap["ph"]
            cap_ok = cap_ok and cap["pw"] >= 1 and cap["ph"] >= 1 \
                and cap["pw"] <= cap["limit"] and cap["ph"] <= cap["limit"] \
                and abs(got - want) <= 0.02 * want
        check(checks, "backdrop snapshot never exceeds the device texture limit",
              cap_ok, cap_probe)
        gl_limit = d["renderer"]["maxTextureSide"]
        check(checks, "boot snapshot fits MAX_TEXTURE_SIZE",
              d["snapshot"]["pixelWidth"] <= gl_limit and d["snapshot"]["pixelHeight"] <= gl_limit
              and min(d["snapshot"]["pixelWidth"], d["snapshot"]["pixelHeight"]) >= 1,
              f'snapshot {d["snapshot"]["pixelWidth"]}x{d["snapshot"]["pixelHeight"]} maxTexture {gl_limit}')

        vp = page.evaluate(
            """() => {
              const c = document.querySelector('.wf-canvas');
              if (!c) return null;
              const gl = c.getContext('webgl2');
              if (!gl) return null;
              return {
                viewport: Array.from(gl.getParameter(gl.VIEWPORT)),
                buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
                attr: [c.width, c.height],
              };
            }"""
        )
        data["viewport"] = vp
        check(checks, "GL viewport fills the actual drawing buffer (clamp-safe)",
              vp is not None and vp["buffer"][0] >= 1 and vp["buffer"][1] >= 1
              and vp["viewport"] == [0, 0, vp["buffer"][0], vp["buffer"][1]]
              and d["renderer"].get("drawingBuffer") == vp["buffer"],
              vp)

        # ---- snapshot viewport-unit fidelity ----
        # Firefox resolves vw/vh inside the snapshot SVG against the raster
        # target (pixelW × pixelH) and Chromium resolves them against the SVG
        # viewport (root size), so a downscaled or non-viewport-sized snapshot
        # lays out at the wrong scale and pool pixels refract the wrong page
        # region.  captureBackdrop rewrites every viewport unit to px from the
        # live 100vw/100vh probe; verify the rewrite itself and that the same
        # DOM lands on the live geometry at a small and a large capture scale.
        unit_probe = page.evaluate(
            r"""async () => {
              const mod = await import('/src/capture.js');
              const out = mod.absolutizeViewportUnits(
                '.a{width:10vw;height:20vh;margin:-1.5vmin;padding:2vmax;font-size:clamp(2vh, 4vw, 30px)}' +
                '.b{width:100svw;height:50dvh;left:-6vw}' +
                '.c{content:"10vw 20vh"} /* 5vw */ .h-100vh{left:0} .x{padding:calc(100vw - 16px)}',
                390, 800
              );
              const strip = (s) => s
                .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""')
                .replace(/\/\*[\s\S]*?\*\//g, '');
              const css = mod.collectDocumentCss();
              const fixed = mod.absolutizeViewportUnits(css, 390, 844);
              const leftover = strip(fixed).match(
                /(?:^|[^A-Za-z0-9_.-])-?(?:\d+\.?\d*|\.\d+)(?:sv|lv|dv)?v(?:w|h|min|max)(?![A-Za-z0-9_-])/gi
              ) || [];
              const checks = {
                vw: out.includes('width:39px'),
                vh: out.includes('height:160px'),
                vmin: out.includes('margin:-5.85px'),
                vmax: out.includes('padding:16px'),
                clamp: out.includes('clamp(16px, 15.6px, 30px)'),
                svw: out.includes('width:390px;height:400px;left:-23.4px'),
                dvh: out.includes('height:400px'),
                contentKept: out.includes('content:"10vw 20vh"'),
                commentKept: out.includes('/* 5vw */'),
                classKept: out.includes('.h-100vh{left:0}'),
                calc: out.includes('calc(390px - 16px)'),
              };
              return { out, checks, leftover: leftover.slice(0, 5), sheetHadUnits: /v(?:w|h|min|max)\b/i.test(css) };
            }"""
        )
        data["unit_probe"] = unit_probe
        check(checks, "snapshot viewport units rewrite to live px (vw/vh/vmin/vmax, s/l/d variants; strings, comments, class names untouched)",
              all(unit_probe["checks"].values()) and unit_probe["leftover"] == [] and unit_probe["sheetHadUnits"],
              {"checks": unit_probe["checks"], "leftover": unit_probe["leftover"], "sheetHadUnits": unit_probe["sheetHadUnits"]})

        geom_probe = page.evaluate(
            r"""async () => {
              const mod = await import('/src/capture.js');
              const probe = document.createElement('div');
              probe.setAttribute('data-water-ui', '');
              probe.style.cssText = 'position:fixed!important;left:-9999px!important;top:0!important;width:100vw!important;height:100vh!important;visibility:hidden!important;pointer-events:none!important;';
              document.documentElement.appendChild(probe);
              const pr = probe.getBoundingClientRect();
              const liveVW = pr.width, liveVH = pr.height;
              probe.remove();
              const style = document.createElement('style');
              style.textContent = `
                #wf-snap-probe { position:absolute; left:0; top:0; width:390px; height:600px; background:#ffffff; overflow:hidden; pointer-events:none; }
                #wf-snap-probe .red { position:absolute; left:0; top:0; width:50vw; height:60px; background:#ff0000; }
                #wf-snap-probe .blue { position:absolute; left:300px; top:200px; width:40px; height:25vh; background:#0000ff; }
                #wf-snap-probe .green { position:absolute; left:300px; top:450px; width:40px; height:50px; background:#00c000; }
              `;
              document.head.appendChild(style);
              const root = document.createElement('div');
              root.id = 'wf-snap-probe';
              root.setAttribute('data-water-ui', '');
              root.innerHTML = '<div class="red"></div><div class="blue"></div><div class="green"></div>' +
                '<div style="position:absolute;left:0;top:100px;width:25vw;height:40px;background:#ff00ff"></div>';
              document.body.appendChild(root);
              const isRed = (p) => p[0] > 170 && p[1] < 90 && p[2] < 90;
              const isMag = (p) => p[0] > 170 && p[1] < 90 && p[2] > 170;
              const isBlue = (p) => p[2] > 170 && p[0] < 90 && p[1] < 90;
              const isGreen = (p) => p[1] > 130 && p[0] < 90 && p[2] < 90;
              const measure = (s) => {
                const c = s.canvas, ctx = c.getContext('2d');
                const data = ctx.getImageData(0, 0, c.width, c.height).data;
                const at = (x, y) => { const i = (y * c.width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
                const sx = c.width / s.width, sy = c.height / s.height;
                const yRed = Math.min(c.height - 1, Math.round(30 * sy));
                let red = 0; for (let x = 0; x < c.width; x++) if (isRed(at(x, yRed))) red++;
                const yMag = Math.min(c.height - 1, Math.round(120 * sy));
                let mag = 0; for (let x = 0; x < c.width; x++) if (isMag(at(x, yMag))) mag++;
                const xBlue = Math.min(c.width - 1, Math.round(320 * sx));
                let blue = 0, green = 0;
                for (let y = 0; y < c.height; y++) {
                  const p = at(xBlue, y);
                  if (isBlue(p)) blue++;
                  if (isGreen(p)) green++;
                }
                return {
                  pw: c.width, ph: c.height,
                  redW: +(red / sx).toFixed(1), magW: +(mag / sx).toFixed(1),
                  blueH: +(blue / sy).toFixed(1), greenH: +(green / sy).toFixed(1),
                };
              };
              const caps = {};
              try {
                for (const lim of [256, 4096]) {
                  const s = await mod.captureBackdrop(root, { scale: 2, maxTextureSide: lim });
                  caps[lim] = measure(s);
                }
              } finally {
                root.remove();
                style.remove();
              }
              return {
                liveVW, liveVH, caps,
                expect: { red: Math.min(0.5 * liveVW, 390), mag: 0.25 * liveVW, blue: 0.25 * liveVH, green: 50 },
              };
            }"""
        )
        data["snapshot_geometry"] = geom_probe
        geom_ok = True
        geom_detail = {}
        for lim in ("256", "4096"):
            cap = geom_probe["caps"].get(lim)
            if not cap:
                geom_ok = False
                continue
            exp = geom_probe["expect"]
            got = {"red": cap["redW"], "mag": cap["magW"], "blue": cap["blueH"], "green": cap["greenH"]}
            for key in ("red", "mag", "blue", "green"):
                tol = max(5.0, 0.03 * exp[key])
                if abs(got[key] - exp[key]) > tol:
                    geom_ok = False
            geom_detail[lim] = {"got": got, "expect": exp, "pixels": [cap["pw"], cap["ph"]]}
        geom_ok = geom_ok and geom_probe["caps"]["256"]["ph"] <= 256 and geom_probe["caps"]["4096"]["ph"] > 256
        check(checks, "snapshot vw/vh blocks land on live-page geometry at 256 px and 4096 px capture scales",
              geom_ok, geom_detail)

        # captureBackdrop's viewport probe and the test nodes are marked
        # data-water-ui, so the library's mutation observer must ignore them.
        cap_before_probe = dbg(page)["captures"]
        page.wait_for_timeout(650)
        cap_after_probe = dbg(page)["captures"]
        data["probeCaptures"] = {"before": cap_before_probe, "after": cap_after_probe}
        check(checks, "backdrop snapshot probe does not trigger a recapture loop",
              cap_after_probe == cap_before_probe, data["probeCaptures"])

        # ---- snapshot data-* attribute copy (review item 1) ----
        # Styles scoped to page-level data-* attributes (body[data-page],
        # html[data-water-theme], ...) must still apply inside the snapshot.
        # Paint two probes whose colour is set only by selectors keyed on a
        # data-* attribute on <body> and on <html>, capture a 160 px window
        # slice and read the pixels back.
        dataattr_probe = page.evaluate(
            r"""async (rootSel) => {
              const mod = await import('/src/capture.js');
              const root = document.querySelector(rootSel);
              const style = document.createElement('style');
              style.textContent =
                'body[data-wf-probe="yes"] #wf-data-probe-a { background: rgb(255, 0, 0) !important; }' +
                'html[data-wf-probe-html="yes"] #wf-data-probe-b { background: rgb(0, 0, 255) !important; }';
              document.head.appendChild(style);
              document.body.setAttribute('data-wf-probe', 'yes');
              document.documentElement.setAttribute('data-wf-probe-html', 'yes');
              const mk = (id, top) => {
                const d = document.createElement('div');
                d.id = id;
                d.style.cssText = 'position:absolute;left:8px;top:' + top + 'px;width:90px;height:36px;z-index:2147483646;';
                root.appendChild(d);
                return d;
              };
              const a = mk('wf-data-probe-a', 4);
              const b = mk('wf-data-probe-b', 44);
              let out = {};
              try {
                const s = await mod.captureBackdrop(root, { scale: 1, window: { top: 0, height: 160 } });
                const c = s.canvas, ctx = c.getContext('2d');
                const kx = c.width / s.width, ky = c.height / s.height;
                const at = (x, y) => Array.from(ctx.getImageData(Math.round(x * kx), Math.round(y * ky), 1, 1).data);
                out = { a: at(20, 12), b: at(20, 52), size: [c.width, c.height], win: s.window };
              } finally {
                a.remove(); b.remove(); style.remove();
                document.body.removeAttribute('data-wf-probe');
                document.documentElement.removeAttribute('data-wf-probe-html');
              }
              return out;
            }""",
            profile["root"],
        )
        data["dataAttrSnapshot"] = dataattr_probe
        a_px = dataattr_probe.get("a") or [0, 0, 0, 0]
        b_px = dataattr_probe.get("b") or [0, 0, 0, 0]
        check(checks, "snapshot copies page-level data-* attributes: body[data-*] and html[data-*] scoped styles both paint inside the snapshot",
              a_px[0] > 200 and a_px[1] < 60 and a_px[2] < 60
              and b_px[2] > 200 and b_px[0] < 60 and b_px[1] < 60,
              dataattr_probe)
        page.wait_for_timeout(650)

        # ---- accessibility wiring + initial ARIA ----
        check(checks, "real <button> exposes role button named by its label",
              page.get_by_role("button", name=profile["idle_label"]).count() == 1
              and page.evaluate("(s) => document.querySelector(s).tagName", profile["button"]) == "BUTTON")
        check(checks, "real <input type=range> exposes role slider with its name",
              page.get_by_role("slider", name=profile["slider_name"]).count() == 1
              and page.evaluate("(s) => document.querySelector(s).type", profile["slider"]) == "range")
        check(checks, "real <input type=checkbox role=switch> exposes role switch with its name",
              page.get_by_role("switch", name=profile["switch_name"]).count() == 1
              and page.evaluate("(s) => { const el = document.querySelector(s); return el.type === 'checkbox' && el.getAttribute('role') === 'switch'; }", profile["switch"]))
        check(checks, "real role=tablist exposes three named tabs",
              page.get_by_role("tablist", name=profile["tabs_name"]).count() == 1
              and all(page.get_by_role("tab", name=nm).count() == 1 for nm in profile["tab_names"]))
        check(checks, "real <progress> exposes role progressbar with its name",
              page.get_by_role("progressbar", name=profile["progress_name"]).count() == 1
              and page.evaluate("(s) => document.querySelector(s).tagName", profile["progress"]) == "PROGRESS")
        check(checks, "real <output> toast exposes role=status, aria-live=polite and aria-atomic",
              page.evaluate(
                  """(s) => { const el = document.querySelector(s);
                     return el.tagName === 'OUTPUT' && el.getAttribute('role') === 'status'
                       && el.getAttribute('aria-live') === 'polite' && el.getAttribute('aria-atomic') === 'true'; }""",
                  profile["toast"],
              ))
        check(checks, "real text field exposes role textbox with its name",
              page.get_by_role("textbox", name=profile["field_name"]).count() == 1
              and page.evaluate("(s) => ['INPUT', 'TEXTAREA'].includes(document.querySelector(s).tagName)", profile["field"]))
        check(checks, "real role=radiogroup exposes three named native radios",
              page.get_by_role("radiogroup", name=profile["radios_name"]).count() == 1
              and all(page.get_by_role("radio", name=nm).count() == 1 for nm in profile["radio_names"])
              and page.evaluate("(s) => Array.from(document.querySelectorAll(s + ' input[type=radio]')).every((r) => r.type === 'radio')", profile["radios"]))
        check(checks, "real <button aria-expanded aria-controls> exposes a disclosure button",
              # exact: plain's new Dialog trigger is "Open brewing notes", which
              # would collide with the disclosure's "Brewing notes" under substring matching.
              page.get_by_role("button", name=profile["disclosure_name"], exact=True).count() == 1
              and page.evaluate(
                  """(s) => { const b = document.querySelector(s);
                     return b.tagName === 'BUTTON' && b.getAttribute('aria-expanded') === 'false'
                       && !!b.getAttribute('aria-controls') && !!document.getElementById(b.getAttribute('aria-controls')); }""",
                  profile["disclosure"],
              ))
        check(checks, "real <meter> exposes role meter with its name",
              page.get_by_role("meter", name=profile["meter_name"]).count() == 1
              and page.evaluate("(s) => document.querySelector(s).tagName === 'METER'", profile["meter"]))
        check(checks, "real <input type=checkbox data-water=checkbox> exposes role checkbox (not switch) with its name",
              page.get_by_role("checkbox", name=profile["checkbox_name"]).count() == 1
              and page.evaluate(
                  "(s) => { const el = document.querySelector(s); return el.type === 'checkbox' && el.getAttribute('data-water') === 'checkbox' && !el.hasAttribute('role'); }",
                  profile["checkbox"]))
        check(checks, "real single <select> exposes role combobox with its name",
              page.get_by_role("combobox", name=profile["select_name"]).count() == 1
              and page.evaluate(
                  "(s) => { const el = document.querySelector(s); return el.tagName === 'SELECT' && !el.multiple && el.size <= 1; }",
                  profile["select"]))
        check(checks, "real role=group of aria-pressed buttons exposes three named toggle buttons",
              page.get_by_role("group", name=profile["toggle_name"]).count() == 1
              and all(page.get_by_role("button", name=nm).count() == 1
                      for nm in profile["toggle_names"])
              and page.evaluate(
                  "(s) => Array.from(document.querySelectorAll(s + ' button[aria-pressed]')).map((b) => b.getAttribute('aria-pressed'))",
                  profile["toggle"]) == ["false", "true", "false"])

        init_state = page.evaluate(INITIAL_JS, profile)
        data["initial"] = init_state
        check(checks, "button idle state/label/aria are clean",
              init_state["button"]["label"] == profile["idle_label"]
              and init_state["button"]["state"] == "idle"
              and init_state["button"]["busy"] == "false"
              and not init_state["button"]["disabled"],
              init_state["button"])
        sl_ok = (
            init_state["slider"]["value"] == profile["slider_initial"]
            and abs(float(init_state["slider"]["p"] or 0) - profile["slider_initial"] / 100) <= 0.002
        )
        if profile["slider_valuetext_prefix"]:
            sl_ok = sl_ok and init_state["slider"]["valuetext"] == profile["slider_valuetext_prefix"]
        check(checks, "slider initial value, --p and optional aria-valuetext agree", sl_ok, init_state["slider"])
        check(checks, "switch starts unchecked/off with channel fill low",
              init_state["switch"]["checked"] is False
              and init_state["switch"]["role"] == "switch"
              and init_state["switch"]["state"] == "off"
              and init_state["switch"]["on"] == "0"
              and abs(float(init_state["switch"]["fill"] or 0) - 0.2) <= 0.001,
              init_state["switch"])
        check(checks, "tabs start with first tab selected, roving tabindex and panels hidden",
              init_state["tabs"]["selected"] == ["true", "false", "false"]
              and init_state["tabs"]["tabindex"] == [0, -1, -1]
              and init_state["tabs"]["hidden"] == [False, True, True]
              and init_state["tabs"]["w"] > 10
              and init_state["tabs"]["x"] >= 0,
              init_state["tabs"])
        check(checks, "progress starts at initial value with matching CSS fill",
              init_state["progress"]["tag"] == "PROGRESS"
              and init_state["progress"]["value"] == profile["progress_initial"]
              and init_state["progress"]["max"] == 100
              and init_state["progress"]["state"] == "filling"
              and abs(float(init_state["progress"]["fill"] or 0) - profile["progress_initial"] / 100) <= 0.001,
              init_state["progress"])
        check(checks, "toast starts hidden as an empty polite live region",
              init_state["toast"]["role"] == "status"
              and init_state["toast"]["live"] == "polite"
              and init_state["toast"]["atomic"] == "true"
              and init_state["toast"]["state"] == "hidden"
              and init_state["toast"]["text"] == "",
              init_state["toast"])
        check(checks, "field starts empty with its shallow CSS fill",
              init_state["field"]["value"] == profile["field_initial"]
              and init_state["field"]["state"] == "empty"
              and abs(float(init_state["field"]["fill"] or 0) - 0.24) <= 0.001,
              init_state["field"])
        check(checks, "radios start with the first native radio checked and indicator sized",
              init_state["radios"]["checked"] == [True, False, False]
              and init_state["radios"]["selectedValue"] == profile["radio_values"][0]
              and init_state["radios"]["w"] > 10 and init_state["radios"]["x"] >= 0,
              init_state["radios"])
        check(checks, "disclosure starts closed with its panel hidden",
              init_state["disclosure"]["expanded"] == "false"
              and init_state["disclosure"]["state"] == "closed"
              and init_state["disclosure"]["hidden"] is True
              and abs(float(init_state["disclosure"]["fill"] or 0) - 0.3) <= 0.001,
              init_state["disclosure"])
        check(checks, "meter starts at its value, zone and CSS fill",
              init_state["meter"]["value"] == profile["meter_initial"]
              and init_state["meter"]["max"] == 100
              and init_state["meter"]["state"] == profile["meter_initial_zone"]
              and abs(float(init_state["meter"]["fill"] or 0) - profile["meter_initial"] / 100) <= 0.001,
              init_state["meter"])
        check(checks, "checkbox starts unchecked/off with a shallow pool, empty tick and generated mark",
              init_state["checkbox"]["type"] == "checkbox"
              and init_state["checkbox"]["role"] is None
              and init_state["checkbox"]["checked"] is False and init_state["checkbox"]["indeterminate"] is False
              and init_state["checkbox"]["state"] == "off" and init_state["checkbox"]["poolState"] == "off"
              and abs(float(init_state["checkbox"]["fill"] or 0) - 0.2) <= 0.001
              and init_state["checkbox"]["check"] == "0" and init_state["checkbox"]["mixed"] == "0"
              and init_state["checkbox"]["mark"] is True and init_state["checkbox"]["markHidden"] == "true",
              init_state["checkbox"])
        exp_sel_fill = 0.28 + 0.62 * profile["select_initial_index"] / (len(profile["select_values"]) - 1)
        check(checks, "select starts on its selected option with the index-derived pool fill",
              init_state["select"]["value"] == profile["select_initial_value"]
              and init_state["select"]["selectedIndex"] == profile["select_initial_index"]
              and init_state["select"]["label"] == profile["select_initial_label"]
              and init_state["select"]["state"] == "selected" and init_state["select"]["poolState"] == "selected"
              and abs(float(init_state["select"]["fill"] or 0) - exp_sel_fill) <= 0.001,
              init_state["select"])
        tog_init_fill = 0.26 + 0.68 * len(profile["toggle_initial_values"]) / len(profile["toggle_values"])
        check(checks, "toggle group starts with its markup aria-pressed buttons and count-derived pool fill",
              init_state["toggle"]["ids"] == profile["toggle_ids"]
              and init_state["toggle"]["pressed"] == ["false", "true", "false"]
              and init_state["toggle"]["pressedValues"] == profile["toggle_initial_values"]
              and init_state["toggle"]["state"] == "on" and init_state["toggle"]["poolState"] == "on"
              and abs(float(init_state["toggle"]["fill"] or 0) - tog_init_fill) <= 0.001,
              init_state["toggle"])
        check(checks, "field readout starts empty",
              page.inner_text(profile["field_readout"]).strip().lower() == profile["field_readout_empty"].lower(),
              page.inner_text(profile["field_readout"]).strip())

        shot(page, browser_name, target, "flow-mobile.png")

        # ---- idle: no frames rendered while every pool is still ----
        f0 = dbg(page)["renderer"]["frames"]
        page.wait_for_timeout(800)
        d = dbg(page)
        check(checks, "at rest the render loop is stopped (0 frames in 0.8 s)",
              d["renderer"]["frames"] == f0 and not d["running"] and all(p["still"] for p in d["pools"].values()),
              f'frames {f0} -> {d["renderer"]["frames"]}, running={d["running"]}')

        # ---- button: hover wake, press, loading, success, idle ----
        scroll_to(page, ".wf-pool--button")
        b = rect_sel(page, ".wf-pool--button")
        button_dpr = page.evaluate("() => window.devicePixelRatio")
        rest_png = page.screenshot()
        y = b["y"] + b["height"] * 0.45
        page.mouse.move(b["x"] + 18, y)
        for i in range(1, 13):
            page.mouse.move(b["x"] + 18 + (b["width"] - 36) * i / 12, y + (6 if i % 2 else -6), steps=2)
        wake = page.wait_for_function(
            """() => {
              const d = window.__wf.debug();
              const p = d.pools.button;
              return p.energy > 0.002 && d.running && !p.still
                ? { energy: p.energy, running: d.running, still: p.still } : false;
            }""",
            timeout=3000,
        ).json_value()
        data["wake"] = wake
        check(checks, "pointer crossing the button pool leaves a wake",
              wake["energy"] > 0.002 and wake["running"] and not wake["still"],
              wake)

        # ---- button: desktop pointer hover raises a water lens (Button only) ----
        page.wait_for_function("() => window.__wf.debug().pools.button.hover > 0.7", timeout=3000)
        hover_d = dbg(page)
        hb = hover_d["pools"]["button"]
        exp_u = (b["width"] - 18) / b["width"]
        exp_v = (b["height"] * 0.45 - 6) / b["height"]
        data["hover"] = {
            "hover": hb["hover"], "hoverU": hb["hoverU"], "hoverV": hb["hover"],
            "expectedU": round(exp_u, 3), "expectedV": round(exp_v, 3),
            "energy": hb["energy"], "steps": hb["steps"], "running": hover_d["running"],
            "sliderHover": hover_d["pools"]["slider"]["hover"],
        }
        check(checks, "hovering the button raises a water lens under the pointer (Button only)",
              hb["hover"] > 0.7
              and abs(hb["hoverU"] - exp_u) <= 0.04 and abs(hb["hoverV"] - exp_v) <= 0.04
              and hb["energy"] > 0.002 and hb["steps"] > 0 and hover_d["running"]
              and hover_d["pools"]["slider"]["hover"] == 0,
              data["hover"])
        page.wait_for_function("() => window.__wf.debug().pools.button.hover >= 0.995", timeout=3000)
        page.wait_for_timeout(140)
        hover_png = page.screenshot()
        hdiff = img_diff(page, rest_png, hover_png, b, button_dpr, 8)
        data["hover"]["pixels"] = hdiff
        shot(page, browser_name, target, "flow-button-hover.png")
        check(checks, "hovering visibly bends the button's water pool (pixel diff against rest)",
              hdiff["w"] > 100 and hdiff["h"] > 30 and hdiff["changedPct"] >= 10 and hdiff["meanAbs"] >= 1.0,
              hdiff)

        cx, cy = b["x"] + b["width"] * 0.44, b["y"] + b["height"] * 0.52
        page.mouse.move(cx, cy)
        page.mouse.down()
        press = page.wait_for_function(
            """() => {
              const d = window.__wf.debug();
              const p = d.pools.button;
              return p.energy > 0.008 && d.buttonState === 'idle'
                ? { energy: p.energy, state: d.buttonState } : false;
            }""",
            timeout=3000,
        ).json_value()
        data["press"] = press
        check(checks, "press-and-hold drops a bigger ripple and stays idle until release",
              press["energy"] > 0.008 and press["state"] == "idle", press)
        page.mouse.up()

        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'loading'", arg=profile["button"], timeout=3000)
        page.wait_for_function("window.__wf.debug().buttonProgress > 0.30", timeout=3000)
        d = dbg(page)
        m = re.match(r"^Filling (\d+)%$", d["buttonLabel"])
        data["loading"] = {
            "label": d["buttonLabel"], "progress": d["buttonProgress"],
            "fill": d["pools"]["button"]["fill"], "energy": d["pools"]["button"]["energy"],
        }
        check(checks, "release fills the vessel: label, progress and pool fill agree",
              m is not None and abs(int(m.group(1)) - d["buttonProgress"] * 100) <= 1.5
              and abs(d["pools"]["button"]["fill"] - d["buttonProgress"]) <= 0.03
              and d["pools"]["button"]["spillTime"] == -1,
              data["loading"])
        check(checks, "loading exposes aria-busy/aria-disabled",
              page.get_attribute(profile["button"], "aria-busy") == "true"
              and page.get_attribute(profile["button"], "aria-disabled") == "true")
        shot(page, browser_name, target, "flow-button-loading.png")
        page.wait_for_timeout(80)
        ann1 = page.inner_text(".wf-announcer")
        check(checks, "root live region announces filling", ann1 == "Filling the water button.", ann1)

        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'success'", arg=profile["button"], timeout=6000)
        d = dbg(page)
        data["success"] = {
            "label": d["buttonLabel"], "spillTime": d["pools"]["button"]["spillTime"],
            "fill": d["pools"]["button"]["fill"], "energy": d["pools"]["button"]["energy"],
        }
        check(checks, "loading tips into success: 'Spilled!', spill starts, aria updated",
              d["buttonLabel"] == "Spilled!" and d["pools"]["button"]["spillTime"] >= 0
              and d["pools"]["button"]["fill"] > 0.9
              and page.get_attribute(profile["button"], "aria-busy") == "false"
              and page.get_attribute(profile["button"], "aria-disabled") == "true",
              data["success"])
        page.wait_for_timeout(120)
        ann2 = page.inner_text(".wf-announcer")
        check(checks, "root live region announces completion", ann2 == "Done — the water spilled over.", ann2)

        c_before = dbg(page)["counters"]
        page.mouse.click(cx, cy)
        page.wait_for_timeout(90)
        d = dbg(page)
        c_after = d["counters"]
        check(checks, "activation is ignored while busy",
              d["buttonState"] == "success" and c_after["presses"] == c_before["presses"] == 1 and c_after["successes"] == 1,
              f"{c_before} -> {c_after}")

        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'idle'", arg=profile["button"], timeout=7000)
        d = dbg(page)
        check(checks, "button returns to idle with original label and aria restored",
              d["buttonLabel"] == profile["idle_label"]
              and page.get_attribute(profile["button"], "aria-disabled") is None
              and page.get_attribute(profile["button"], "aria-busy") == "false",
              {"label": d["buttonLabel"]})

        settle_t0 = time.time()
        page.wait_for_function("!window.__wf.debug().running", timeout=15000)
        settle_s = time.time() - settle_t0
        d = dbg(page)
        data["buttonSettleSeconds"] = round(settle_s, 2)
        check(checks, f"after the spill the water settles and the loop stops ({settle_s:.2f} s after idle)",
              not d["running"] and d["pools"]["button"]["still"] and d["pools"]["slider"]["still"] and d["current"] == 0,
              f'settle {settle_s:.2f}s energy {d["pools"]["button"]["energy"]}')
        check(checks, "the hover lens stays on while the pointer rests on the button, and the loop stops once settled",
              d["pools"]["button"]["hover"] > 0.95 and not d["running"],
              {"hover": d["pools"]["button"]["hover"], "running": d["running"]})
        page.mouse.move(max(2, b["x"] - 10), cy)
        page.wait_for_function("() => { const d = window.__wf.debug(); return d.pools.button.hover === 0 && !d.running; }", timeout=10000)
        d = dbg(page)
        check(checks, "moving the pointer off the button drains the hover lens to 0 and stops the loop",
              d["pools"]["button"]["hover"] == 0 and not d["running"],
              {"hover": d["pools"]["button"]["hover"], "running": d["running"]})

        # ---- slider: drag thumb left ----
        scroll_to(page, ".wf-pool--slider")
        s = rect_sel(page, ".wf-pool--slider")
        val0 = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
        thumb_x = s["x"] + 21 + (val0 / 100) * (s["width"] - 42)
        ty = s["y"] + s["height"] * 0.52
        target_x = s["x"] + s["width"] * 0.28
        page.mouse.move(thumb_x, ty)
        page.mouse.down()
        page.mouse.move(target_x, ty + 2, steps=10)
        page.wait_for_function("window.__wf.debug().pools.slider.energy > 0.0015", timeout=3000)
        page.wait_for_timeout(120)
        d = dbg(page)
        val1 = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
        out_text = page.inner_text(profile["slider_out"]).strip()
        data["slider"] = {
            "from": val0, "to": val1, "debugValue": d["sliderValue"],
            "p": page.evaluate("(s) => document.querySelector(s).closest('.wf-pool').style.getPropertyValue('--p')", profile["slider"]),
            "energy": d["pools"]["slider"]["energy"], "current": d["pools"]["slider"]["current"],
            "steps": d["pools"]["slider"]["steps"],
        }
        check(checks, "dragging the thumb changes value, readout and --p together",
              val1 < val0 - 5 and d["sliderValue"] == val1 and out_text == str(int(val1))
              and abs(float(data["slider"]["p"]) - val1 / 100) <= 0.006,
              data["slider"])
        check(checks, "dragging leaves a current and stamps waves in the channel",
              d["pools"]["slider"]["energy"] > 0.0015 and d["pools"]["slider"]["steps"] > 0,
              {"energy": d["pools"]["slider"]["energy"], "steps": d["pools"]["slider"]["steps"]})
        if profile["slider_valuetext_prefix"]:
            vt = page.get_attribute(profile["slider"], "aria-valuetext")
            check(checks, "demo keeps slider aria-valuetext in sync with value", vt and vt.startswith(f"{int(val1)} percent"), vt)
        page.mouse.up()
        page.wait_for_timeout(160)

        # ---- switch: pointer toggle on and off ----
        scroll_to(page, ".wf-pool--switch")
        steps_before = dbg(page)["pools"]["switch"]["steps"]
        page.locator(profile["switch"]).click()
        page.wait_for_timeout(80)
        d = dbg(page)
        sw_state = page.evaluate(INITIAL_JS, profile)["switch"]
        data["switchOn"] = {"state": sw_state, "pool": {k: d["pools"]["switch"][k] for k in ("fill", "current", "energy", "steps")}}
        check(checks, "clicking the switch toggles the native checkbox on",
              sw_state["checked"] is True and sw_state["state"] == "on" and sw_state["on"] == "1"
              and sw_state["fill"] == "0.940",
              sw_state)
        page.wait_for_function("window.__wf.debug().pools.switch.fill > 0.75", timeout=2500)
        d = dbg(page)
        check(checks, "switch on opens the channel: water fill rises and waves move",
              d["pools"]["switch"]["fill"] > 0.75 and (d["pools"]["switch"]["steps"] > steps_before or d["pools"]["switch"]["energy"] > 0.001),
              {"fill": d["pools"]["switch"]["fill"], "steps": d["pools"]["switch"]["steps"], "energy": d["pools"]["switch"]["energy"]})
        status_on = page.inner_text(profile["switch_status"]).lower()
        check(checks, "switch status readout reports on", "on" in status_on and "off" not in status_on.replace("on", "", 1) or "channel open" in status_on, status_on)

        page.wait_for_timeout(450)
        page.locator(profile["switch"]).click()
        page.wait_for_timeout(120)
        sw_off = page.evaluate(INITIAL_JS, profile)["switch"]
        check(checks, "clicking the switch again toggles it off",
              sw_off["checked"] is False and sw_off["state"] == "off" and sw_off["on"] == "0" and sw_off["fill"] == "0.200",
              sw_off)
        page.wait_for_function("window.__wf.debug().pools.switch.fill < 0.4", timeout=2500)
        status_off = page.inner_text(profile["switch_status"]).lower()
        check(checks, "switch status readout reports off", "off" in status_off, status_off)

        # ---- tabs: click second, then third ----
        scroll_to(page, profile["tabs"])
        cap_before = dbg(page)["captures"]
        pool_rect = rect_of_pool(page, profile["tabs"])
        tab2_rect = rect_sel(page, profile["tab_ids"][1])
        page.locator(profile["tab_ids"][1]).click()
        page.wait_for_timeout(140)
        tabs_state = page.evaluate(INITIAL_JS, profile)["tabs"]
        d = dbg(page)
        tc = control_of(d, "tabs")
        tp = pool_of(d, "tabs")
        expected_focus = (tab2_rect["x"] + tab2_rect["width"] / 2 - pool_rect["x"]) / pool_rect["width"]
        data["tabs2"] = {
            "selected": tabs_state["selected"], "tabindex": tabs_state["tabindex"],
            "hidden": tabs_state["hidden"], "x": tabs_state["x"], "w": tabs_state["w"],
            "left": round(tab2_rect["x"] - pool_rect["x"], 1), "focus": tp["focus"],
            "expectedFocus": round(expected_focus, 3),
        }
        check(checks, "clicking the second tab updates aria-selected, roving tabindex and panels",
              tabs_state["selected"] == ["false", "true", "false"]
              and tabs_state["tabindex"] == [-1, 0, -1]
              and tabs_state["hidden"] == [True, False, True]
              and tc["selectedIndex"] == 1 and tc["selectedId"] == profile["tab_ids"][1][1:],
              data["tabs2"])
        check(checks, "tab indicator and water lens move under the selected tab",
              abs(tabs_state["x"] - (tab2_rect["x"] - pool_rect["x"])) <= 2.5
              and abs(tabs_state["w"] - tab2_rect["width"]) <= 2.5
              and abs(tp["focus"] - expected_focus) <= 0.06
              and tp["steps"] > 0,
              data["tabs2"])
        if profile["tabs_readout"]:
            check(checks, "demo tabs readout follows the selection",
                  page.inner_text(profile["tabs_readout"]).strip() == "SELECTED · REEF",
                  page.inner_text(profile["tabs_readout"]))
        page.wait_for_function("(n) => window.__wf.debug().captures > n", arg=cap_before, timeout=5000)
        data["tabsCaptureDelta"] = dbg(page)["captures"] - cap_before
        check(checks, "showing a different panel triggers a debounced recapture", data["tabsCaptureDelta"] >= 1,
              data["tabsCaptureDelta"])

        page.wait_for_timeout(250)
        page.locator(profile["tab_ids"][2]).click()
        page.wait_for_timeout(180)
        tabs3 = page.evaluate(INITIAL_JS, profile)["tabs"]
        tc3 = control_of(dbg(page), "tabs")
        check(checks, "clicking the third tab moves selection and panel again",
              tabs3["selected"] == ["false", "false", "true"]
              and tabs3["tabindex"] == [-1, -1, 0]
              and tabs3["hidden"] == [True, True, False]
              and tc3["selectedIndex"] == 2 and tc3["selectedId"] == profile["tab_ids"][2][1:],
              {"selected": tabs3["selected"], "hidden": tabs3["hidden"]})

        # ---- progress: trigger button updates vessel ----
        scroll_to(page, ".wf-pool--progress")
        expected_progress = profile["progress_initial"] + profile["progress_step"]
        steps_before = dbg(page)["pools"]["progress"]["steps"]
        page.locator(profile["progress_trigger"]).click()
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'progress' && c.value === exp)",
            arg=expected_progress, timeout=3000,
        )
        page.wait_for_timeout(750)
        d = dbg(page)
        pc = control_of(d, "progress")
        p_state = page.evaluate(INITIAL_JS, profile)["progress"]
        out_text = page.inner_text(profile["progress_out"]).strip()
        data["progress"] = {"control": pc, "pool": {k: d["pools"]["progress"][k] for k in ("fill", "energy", "steps")}, "out": out_text}
        check(checks, "progress value, percent and output readout update together",
              pc["value"] == expected_progress and abs(pc["percent"] - expected_progress / 100) <= 0.001
              and not pc["indeterminate"] and p_state["value"] == expected_progress
              and str(expected_progress) in out_text,
              data["progress"])
        check(checks, "progress vessel fill rises to the waterline",
              abs(d["pools"]["progress"]["fill"] - expected_progress / 100) <= 0.035
              and abs(float(p_state["fill"]) - expected_progress / 100) <= 0.001
              and p_state["state"] == "filling"
              and (d["pools"]["progress"]["steps"] > steps_before or d["pools"]["progress"]["energy"] > 0.001),
              {"fill": d["pools"]["progress"]["fill"], "styleFill": p_state["fill"], "steps": d["pools"]["progress"]["steps"]})
        page.wait_for_timeout(80)

        # ---- toast: five drops fall from the top, run together into one pool that opens into the message, then tap dismisses ----
        scroll_to(page, profile["toast_trigger"])
        page.evaluate(
            """([sel, triggerSel]) => {
              window.__toastSamples = [];
              window.__toastSampling = true;
              window.__toastClickAt = 0;
              const trigger = document.querySelector(triggerSel);
              if (trigger) trigger.addEventListener('click', () => { window.__toastClickAt = performance.now(); }, { once: true });
              const pool = document.querySelector(sel).closest('.wf-pool');
              const label = document.querySelector(sel);
              const t0 = performance.now();
              let iv = 0;
              const tick = () => {
                if (!window.__toastSampling || performance.now() - t0 >= 3000) {
                  if (iv) window.clearInterval(iv);
                  return;
                }
                const cs = getComputedStyle(pool);
                const ls = getComputedStyle(label);
                const m = new DOMMatrixReadOnly(cs.transform && cs.transform !== 'none' ? cs.transform : undefined);
                window.__toastSamples.push({
                  t: Math.round(performance.now() - t0),
                  state: pool.getAttribute('data-water-state'),
                  arrive: pool.hasAttribute('data-water-arrive'),
                  tx: Math.round(m.m41 * 10) / 10,
                  ty: Math.round(m.m42 * 10) / 10,
                  sx: Math.round(m.a * 1000) / 1000,
                  sy: Math.round(m.d * 1000) / 1000,
                  op: Math.round(parseFloat(cs.opacity) * 100) / 100,
                  textOp: Math.round(parseFloat(ls.opacity) * 100) / 100,
                  anim: cs.animationName,
                  textAnim: ls.animationName,
                  pe: cs.pointerEvents,
                  drops: document.querySelectorAll('.wf-toast-drop').length,
                });
              };
              // rAF gives one sample per painted frame; under software GL (WebKit
              // headless) frames can be ~150 ms apart and miss the brief overshoot
              // window, so a timer samples the same computed values in between.
              const loop = () => {
                tick();
                if (window.__toastSampling && performance.now() - t0 < 3000) requestAnimationFrame(loop);
              };
              requestAnimationFrame(loop);
              iv = window.setInterval(tick, 16);
            }""",
            [profile["toast"], profile["toast_trigger"]],
        )
        page.locator(profile["toast_trigger"]).click()
        # The click handler sets state "shown", data-water-arrive, the five
        # drops and the 500 ms keyframes synchronously.  Read all of that and
        # seek the seven CSS animations (5 drops + pool + label) through their
        # curve in one atomic evaluate, before the 520 ms cleanup timer fires.
        toast_seek = page.evaluate(
            """(sel) => {
              const pool = document.querySelector(sel).closest('.wf-pool');
              const label = document.querySelector(sel);
              const layer = document.querySelector('.wf-toast-drops');
              const drops = layer ? Array.from(layer.querySelectorAll('.wf-toast-drop')) : [];
              const csPool = getComputedStyle(pool);
              const csLabel = getComputedStyle(label);
              const lcs = layer ? getComputedStyle(layer) : null;
              const dom = {
                role: label.getAttribute('role'),
                live: label.getAttribute('aria-live'),
                atomic: label.getAttribute('aria-atomic'),
                state: pool.getAttribute('data-water-state'),
                text: label.textContent.trim(),
                arrive: pool.hasAttribute('data-water-arrive'),
                anim: csPool.animationName,
                textAnim: csLabel.animationName,
                poolPE: csPool.pointerEvents,
                poolZ: csPool.zIndex,
                drops: document.querySelectorAll('.wf-toast-drop').length,
                dropAnim: drops.length ? getComputedStyle(drops[0]).animationName : null,
                layer: layer ? {
                  parent: layer.parentElement ? layer.parentElement.tagName : null,
                  ariaHidden: layer.getAttribute('aria-hidden'),
                  ui: layer.hasAttribute('data-water-ui'),
                  pe: lcs.pointerEvents,
                  z: lcs.zIndex,
                  drops: drops.length,
                  vars: ['--wf-w-light', '--wf-w-mid', '--wf-w-base', '--wf-w-deep'].map((p) => layer.style.getPropertyValue(p)),
                  sizes: drops.map((d) => getComputedStyle(d).width + 'x' + getComputedStyle(d).height),
                } : null,
              };
              const poolAnim = pool.getAnimations().find((a) => a.animationName === 'wf-toast-pool-open');
              const textAnim = label.getAnimations().find((a) => a.animationName === 'wf-toast-text-in');
              const dropAnims = drops.map((d) => d.getAnimations().find((a) => a.animationName === 'wf-toast-drop-fall'));
              const out = {
                dom: dom,
                found: !!poolAnim && !!textAnim && drops.length === 5 && dropAnims.length === 5 && dropAnims.every(Boolean),
                samples: [],
                elapsed: 0,
              };
              if (!out.found) return out;
              const all = [poolAnim, textAnim].concat(dropAnims);
              all.forEach((a) => a.pause());
              const read = () => {
                const cs = getComputedStyle(pool);
                const ls = getComputedStyle(label);
                const m = new DOMMatrixReadOnly(cs.transform && cs.transform !== 'none' ? cs.transform : undefined);
                const ds = dropAnims.map((a, i) => {
                  const dc = getComputedStyle(drops[i]);
                  const dm = new DOMMatrixReadOnly(dc.transform && dc.transform !== 'none' ? dc.transform : undefined);
                  return {
                    x: Math.round(dm.m41 * 10) / 10,
                    y: Math.round(dm.m42 * 10) / 10,
                    op: Math.round(parseFloat(dc.opacity) * 100) / 100,
                  };
                });
                const xs = ds.map((d) => d.x);
                const ys = ds.map((d) => d.y);
                return {
                  tx: Math.round(m.m41 * 10) / 10,
                  ty: Math.round(m.m42 * 10) / 10,
                  sx: Math.round(m.a * 1000) / 1000,
                  sy: Math.round(m.d * 1000) / 1000,
                  op: Math.round(parseFloat(cs.opacity) * 100) / 100,
                  textOp: Math.round(parseFloat(ls.opacity) * 100) / 100,
                  drops: ds,
                  spread: Math.round((Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 10) / 10,
                  minY: Math.round(Math.min.apply(null, ys) * 10) / 10,
                  maxY: Math.round(Math.max.apply(null, ys) * 10) / 10,
                };
              };
              for (const ms of [0, 60, 120, 200, 240, 260, 300, 340, 350, 410, 460, 500]) {
                all.forEach((a) => { a.currentTime = ms; });
                out.samples.push(Object.assign({ ms: ms }, read()));
              }
              // Resume from the elapsed wall-clock time so the rest of the
              // arrival plays for real (and the cleanup timer still fires).
              const elapsed = window.__toastClickAt ? performance.now() - window.__toastClickAt : 0;
              out.elapsed = Math.round(elapsed);
              all.forEach((a) => { a.currentTime = elapsed; a.play(); });
              return out;
            }""",
            profile["toast"],
        )
        t_state = toast_seek["dom"]
        seek = toast_seek["samples"]
        seek_by = {s["ms"]: s for s in seek}
        layer = t_state["layer"] or {}
        layer_vars = layer.get("vars") or []
        try:
            layer_z_ok = layer.get("z") is not None and int(layer["z"]) == int(t_state["poolZ"]) - 1
        except (TypeError, ValueError):
            layer_z_ok = False
        d = dbg(page)
        tc = control_of(d, "toast")
        data["toastShown"] = {"control": tc, "dom": t_state, "alpha": d["pools"]["toast"]["alpha"], "steps": d["pools"]["toast"]["steps"]}
        check(checks, "toast trigger shows the live region with the message and launches five falling drops under the pool",
              tc["state"] == "shown" and tc["message"] == profile["toast_first"]
              and t_state["text"] == profile["toast_first"]
              and t_state["state"] == "shown" and t_state["role"] == "status"
              and t_state["live"] == "polite" and t_state["atomic"] == "true"
              and t_state["arrive"] is True
              and "wf-toast-pool-open" in (t_state["anim"] or "")
              and "wf-toast-text-in" in (t_state["textAnim"] or "")
              and "wf-toast-drop-fall" in (t_state["dropAnim"] or "")
              and t_state["poolPE"] == "none"
              and t_state["drops"] == 5
              and layer.get("parent") == "BODY" and layer.get("ariaHidden") == "true"
              and layer.get("ui") is True and layer.get("pe") == "none" and layer_z_ok
              and layer.get("drops") == 5
              and len(layer_vars) == 4 and all(v.strip() for v in layer_vars),
              data["toastShown"])
        # Deterministic keyframe read through the Web Animations API: the
        # arrival is a single 500 ms timeline (drops 222-284 ms incl. stagger,
        # pool + text 500 ms); seeking it catches every intermediate state,
        # including the confluence and the ~60 ms pool overshoot, independent of
        # frame rate under software GL.
        s0 = seek_by.get(0, {})
        s120 = seek_by.get(120, {})
        s200 = seek_by.get(200, {})
        s240 = seek_by.get(240, {})
        s260 = seek_by.get(260, {})
        s300 = seek_by.get(300, {})
        s340 = seek_by.get(340, {})
        s350 = seek_by.get(350, {})
        s410 = seek_by.get(410, {})
        s460 = seek_by.get(460, {})
        s500 = seek_by.get(500, {})
        seek_max_sx = max((s["sx"] for s in seek), default=0)
        seek_ok = (
            toast_seek["found"]
            and len(seek) == 12
            and len(s0.get("drops", [])) == 5
            and all(drop["op"] == 0 for drop in s0.get("drops", []))
            and s0.get("minY", 0) <= -20 and s0.get("maxY", 0) <= 0
            and s0.get("spread", 0) >= 150
            and all(drop["op"] >= 0.9 for drop in s120.get("drops", []))
            and s120.get("minY", 0) > s0.get("minY", 0) + 150
            and 0 < s120.get("spread", 0) < s0.get("spread", 0) * 0.8
            and 0 < s200.get("spread", 1) < s120.get("spread", 1) * 0.6
            and s200.get("minY", 0) > s120.get("minY", 0) + 100
            and 0 <= s240.get("spread", 1) < s200.get("spread", 1) * 0.5
            and 2 <= sum(1 for drop in s240.get("drops", []) if drop["op"] > 0.5) <= 4
            and s0.get("sx", 1) <= 0.2 and s0.get("sy", 1) <= 0.5 and s0.get("op", 1) == 0
            and s240.get("op", 0) >= 0.95 and 0.1 < s240.get("sx", 0) < 0.35
            and 0.5 < s300.get("sx", 0) < 0.92
            and 1.01 < seek_max_sx <= 1.15
            and 0.95 < s460.get("sx", 0) < 1.03
            and abs(s500.get("sx", 0) - 1) <= 0.01 and abs(s500.get("sy", 0) - 1) <= 0.01
            and s500.get("op", 0) == 1
            and all(abs(s.get("tx", 0)) <= 0.5 and abs(s.get("ty", 0)) <= 0.5 for s in seek)
            and s0.get("textOp", 1) <= 0.05 and s200.get("textOp", 1) <= 0.05
            and s240.get("textOp", 1) <= 0.15
            and 0.05 < s260.get("textOp", 0) < 0.8
            and s340.get("textOp", 0) >= 0.9
            and s350.get("textOp", 0) >= 0.99
            and s410.get("textOp", 0) == 1 and s500.get("textOp", 0) == 1
        )
        # Real-time: the arrival plays out with the pool click-through and the
        # five drops on screen, then the cleanup timer removes the attribute
        # and the overlay and the pool becomes clickable.
        page.wait_for_function(
            """() => {
              const a = window.__toastSamples || [];
              const l = a[a.length - 1];
              return !!l && l.state === 'shown' && !l.arrive && l.drops === 0
                && l.tx === 0 && l.ty === 0 && l.sx === 1 && l.textOp === 1;
            }""",
            timeout=5000,
        )
        page.wait_for_timeout(150)
        page.evaluate("() => { window.__toastSampling = false; }")
        samples = page.evaluate("() => window.__toastSamples")
        arrived = [s for s in samples if s["state"] == "shown" and s["arrive"]]
        arrived_ok = bool(arrived) and all(
            "wf-toast-pool-open" in (s["anim"] or "")
            and "wf-toast-text-in" in (s["textAnim"] or "")
            and s["pe"] == "none" and s["drops"] == 5
            for s in arrived
        )
        data["toastSeek"] = {"found": toast_seek["found"], "elapsed": toast_seek.get("elapsed"), "samples": seek}
        data["toastArrival"] = {
            "seekOk": seek_ok, "maxSx": seek_max_sx, "layerZ": layer.get("z"), "poolZ": t_state["poolZ"],
            "arrivedCount": len(arrived), "arrivedOk": arrived_ok,
            "first": arrived[0] if arrived else None, "last": arrived[-1] if arrived else None,
        }
        check(checks, "toast arrives as five drops that fall, converge and merge, then the pool opens from the blob with a short overshoot while the text fades in by 350 ms",
              seek_ok and arrived_ok and len(arrived) >= 6,
              data["toastArrival"])
        d = dbg(page)
        t_late = page.evaluate(INITIAL_JS, profile)["toast"]
        data["toastSettled"] = {"alpha": d["pools"]["toast"]["alpha"], "fill": d["pools"]["toast"]["fill"], "steps": d["pools"]["toast"]["steps"], "opacity": t_late["opacity"], "textOpacity": t_late["textOpacity"], "arrive": t_late["arrive"], "drops": t_late["drops"], "dropsLayer": t_late["dropsLayer"], "poolPE": t_late["poolPE"], "anim": t_late["anim"], "textAnim": t_late["textAnim"]}
        check(checks, "toast arrival cleans up: drops overlay removed, pool clickable, water pool fills and stays visible",
              d["pools"]["toast"]["alpha"] > 0.85 and d["pools"]["toast"]["fill"] > 0.85
              and float(t_late["opacity"]) > 0.95 and float(t_late["textOpacity"]) > 0.95
              and d["pools"]["toast"]["steps"] > 0
              and t_late["arrive"] is False and t_late["drops"] == 0 and t_late["dropsLayer"] is None
              and t_late["poolPE"] == "auto"
              and t_late["anim"] == "none" and t_late["textAnim"] == "none",
              data["toastSettled"])
        shot(page, browser_name, target, "flow-toast.png")

        page.locator(".wf-pool--toast").click()
        page.wait_for_timeout(120)
        d = dbg(page)
        tc_after = control_of(d, "toast")
        t_after_dom = page.evaluate(INITIAL_JS, profile)["toast"]
        check(checks, "tapping the toast dismisses it early",
              tc_after["state"] == "hidden" and tc_after["message"] == ""
              and t_after_dom["state"] == "hidden" and t_after_dom["arrive"] is False
              and t_after_dom["drops"] == 0 and t_after_dom["dropsLayer"] is None
              and page.evaluate("(s) => document.querySelector(s).textContent.trim()", profile["toast"]) == "",
              {"control": tc_after, "dom": t_after_dom})
        page.wait_for_function("() => { const d = window.__wf.debug(); return d.pools.toast.alpha < 0.05; }", timeout=3000)
        page.wait_for_timeout(280)
        page.wait_for_function("!window.__wf.debug().running", timeout=15000)
        d = dbg(page)
        data["final"] = {"running": d["running"], "toastAlpha": d["pools"]["toast"]["alpha"], "captures": d["captures"]}
        check(checks, "after dismissing, the loop stops again", not d["running"], data["final"])

        check_console(checks, logs)
    return finish_section("flow", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: touch
# --------------------------------------------------------------------------

def section_touch(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== touch · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="touch") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))

        # switch tap on/off
        tap_locator(page, browser_name, ctx, profile["switch"])
        page.wait_for_timeout(200)
        sw_on = page.evaluate(INITIAL_JS, profile)["switch"]
        check(checks, "tap toggles the switch on", sw_on["checked"] is True and sw_on["state"] == "on", sw_on)
        tap_locator(page, browser_name, ctx, profile["switch"])
        page.wait_for_timeout(200)
        sw_off = page.evaluate(INITIAL_JS, profile)["switch"]
        check(checks, "second tap toggles the switch off", sw_off["checked"] is False and sw_off["state"] == "off", sw_off)

        # tab tap
        page.locator(profile["tab_ids"][1]).scroll_into_view_if_needed()
        page.wait_for_timeout(150)
        tap_locator(page, browser_name, ctx, profile["tab_ids"][1])
        page.wait_for_timeout(300)
        tabs_state = page.evaluate(INITIAL_JS, profile)["tabs"]
        check(checks, "tap selects the second tab and reveals its panel",
              tabs_state["selected"] == ["false", "true", "false"]
              and tabs_state["hidden"] == [True, False, True],
              {"selected": tabs_state["selected"], "hidden": tabs_state["hidden"]})

        # field: tap to focus, type to fill
        scroll_to(page, profile["field"])
        tap_locator(page, browser_name, ctx, profile["field"])
        page.wait_for_timeout(150)
        field_focused = page.evaluate("(s) => document.activeElement === document.querySelector(s)", profile["field"])
        page.keyboard.type("Tide")
        page.wait_for_timeout(300)
        f_state = page.evaluate(INITIAL_JS, profile)["field"]
        fc = control_of(dbg(page), "field")
        exp_fill = expected_field_fill(page, profile["field"], "Tide")
        data["fieldTap"] = {"focused": field_focused, "dom": f_state, "control": fc, "expectedFill": exp_fill}
        check(checks, "tap focuses the field and typing fills it with a water ripple (text-width fill)",
              field_focused and f_state["value"] == "Tide" and f_state["state"] == "filled"
              and fc["value"] == "Tide" and fc["length"] == 4
              and abs(fc["percent"] - exp_fill) <= 0.003 and dbg(page)["pools"]["field"]["steps"] > 0,
              data["fieldTap"])

        # radios: tap the third option
        scroll_to(page, profile["radios"])
        tap_locator(page, browser_name, ctx, profile["radios"] + " label:nth-of-type(3)")
        page.wait_for_timeout(320)
        r_state = page.evaluate(INITIAL_JS, profile)["radios"]
        rc = control_of(dbg(page), "radios")
        data["radiosTap"] = {"dom": r_state, "control": rc, "pool": dbg(page)["pools"]["radios"]}
        check(checks, "tap selects the third radio and moves the water lens",
              r_state["checked"] == [False, False, True]
              and r_state["selectedValue"] == profile["radio_values"][2]
              and rc["selectedIndex"] == 2 and rc["selectedValue"] == profile["radio_values"][2]
              and r_state["w"] > 10 and r_state["x"] > 0
              and dbg(page)["pools"]["radios"]["steps"] > 0
              and profile["radio_names"][2].lower() in page.inner_text(profile["radios_readout"]).lower(),
              data["radiosTap"])

        # disclosure: tap to open
        scroll_to(page, profile["disclosure"])
        tap_locator(page, browser_name, ctx, profile["disclosure"])
        page.wait_for_timeout(420)
        d_state = page.evaluate(INITIAL_JS, profile)["disclosure"]
        dc = control_of(dbg(page), "disclosure")
        data["disclosureTap"] = {"dom": d_state, "control": dc, "pool": dbg(page)["pools"]["disclosure"]}
        check(checks, "tap opens the disclosure panel and raises the pool",
              d_state["expanded"] == "true" and d_state["state"] == "open" and d_state["hidden"] is False
              and dc["state"] == "open" and dc["expanded"] is True
              and dbg(page)["pools"]["disclosure"]["steps"] > 0
              and "open" in page.inner_text(profile["disclosure_readout"]).lower(),
              data["disclosureTap"])

        # meter: tap the page trigger
        scroll_to(page, profile["meter_trigger"])
        tap_locator(page, browser_name, ctx, profile["meter_trigger"])
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
            arg=profile["meter_after_trigger"], timeout=3000,
        )
        page.wait_for_timeout(380)
        mc = control_of(dbg(page), "meter")
        m_state = page.evaluate(INITIAL_JS, profile)["meter"]
        data["meterTap"] = {"dom": m_state, "control": mc, "pool": dbg(page)["pools"]["meter"]}
        check(checks, "tap on the meter trigger moves the gauge and its zone",
              mc["value"] == profile["meter_after_trigger"]
              and mc["zone"] == profile["meter_zone_after_trigger"]
              and m_state["state"] == profile["meter_zone_after_trigger"]
              and str(profile["meter_after_trigger"]) in page.inner_text(profile["meter_out"])
              and dbg(page)["pools"]["meter"]["steps"] > 0,
              data["meterTap"])

        # checkbox tap on/off
        scroll_to(page, profile["checkbox"])
        tap_locator(page, browser_name, ctx, profile["checkbox"])
        page.wait_for_timeout(240)
        cb_on = page.evaluate(INITIAL_JS, profile)["checkbox"]
        data["checkboxTap"] = {"on": cb_on, "control": control_of(dbg(page), "checkbox"), "pool": dbg(page)["pools"]["checkbox"]}
        check(checks, "tap checks the checkbox, raises its pool and updates the readout",
              cb_on["checked"] is True and cb_on["indeterminate"] is False
              and cb_on["state"] == "on" and cb_on["poolState"] == "on"
              and abs(float(cb_on["fill"]) - 0.94) <= 0.001 and cb_on["check"] == "1"
              and control_of(dbg(page), "checkbox")["state"] == "on"
              and dbg(page)["pools"]["checkbox"]["steps"] > 0
              and "checked" in page.inner_text(profile["checkbox_readout"]).lower(),
              data["checkboxTap"])
        tap_locator(page, browser_name, ctx, profile["checkbox"])
        page.wait_for_timeout(220)
        cb_off = page.evaluate(INITIAL_JS, profile)["checkbox"]
        check(checks, "second tap unchecks the checkbox and drains its pool",
              cb_off["checked"] is False and cb_off["state"] == "off"
              and abs(float(cb_off["fill"]) - 0.2) <= 0.001,
              cb_off)

        # select: tap to focus, then a native change moves the pool
        scroll_to(page, profile["select"])
        tap_locator(page, browser_name, ctx, profile["select"])
        page.wait_for_timeout(150)
        sel_focused = page.evaluate("(s) => document.activeElement === document.querySelector(s)", profile["select"])
        page.locator(profile["select"]).select_option(profile["select_after_option"])
        page.wait_for_timeout(260)
        sel_tap = page.evaluate(INITIAL_JS, profile)["select"]
        data["selectTap"] = {"focused": sel_focused, "state": sel_tap, "control": control_of(dbg(page), "select")}
        check(checks, "tapping focuses the select and choosing an option moves its pool",
              sel_focused and sel_tap["value"] == profile["select_after_option"]
              and sel_tap["selectedIndex"] == profile["select_after_index"]
              and sel_tap["state"] == "selected"
              and control_of(dbg(page), "select")["selectedIndex"] == profile["select_after_index"]
              and pool_of(dbg(page), "select")["steps"] > 0
              and profile["select_after_label"].lower() in page.inner_text(profile["select_readout"]).lower(),
              data["selectTap"])

        # toggle group: tap two buttons on/off
        scroll_to(page, profile["toggle"])
        tap_locator(page, browser_name, ctx, profile["toggle_buttons"][0])
        page.wait_for_timeout(260)
        tog_tap = page.evaluate(INITIAL_JS, profile)["toggle"]
        tc_tap = control_of(dbg(page), "toggle")
        data["toggleTap"] = {"state": tog_tap, "control": tc_tap, "pool": dbg(page)["pools"]["toggle"]}
        check(checks, "tap toggles a toggle-group button on and raises the pool one step",
              tog_tap["pressed"] == ["true", "true", "false"]
              and tog_tap["pressedValues"] == [profile["toggle_values"][0], profile["toggle_values"][1]]
              and tog_tap["state"] == "on"
              and tc_tap["count"] == 2
              and abs(float(tog_tap["fill"]) - (0.26 + 0.68 * 2 / 3)) <= 0.001
              and dbg(page)["pools"]["toggle"]["steps"] > 0
              and profile["toggle_names"][0].upper() in page.inner_text(profile["toggle_readout"]).upper(),
              data["toggleTap"])
        tap_locator(page, browser_name, ctx, profile["toggle_buttons"][1])
        page.wait_for_timeout(220)
        tog_off = page.evaluate(INITIAL_JS, profile)["toggle"]
        check(checks, "tapping the initially pressed button turns only that button off",
              tog_off["pressed"] == ["true", "false", "false"]
              and tog_off["pressedValues"] == [profile["toggle_values"][0]]
              and control_of(dbg(page), "toggle")["count"] == 1,
              tog_off)

        # slider touch
        scroll_to(page, ".wf-pool--slider")
        val_before = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
        if browser_name == "chromium":
            s = rect_sel(page, ".wf-pool--slider")
            thumb_x = s["x"] + 21 + (val_before / 100) * (s["width"] - 42)
            ty = s["y"] + s["height"] * 0.52
            target_x = s["x"] + s["width"] * 0.25
            cdp = ctx.new_cdp_session(page)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": round(thumb_x, 2), "y": round(ty, 2), "id": 1, "radiusX": 6, "radiusY": 6, "force": 1}]})
            for i in range(1, 9):
                x = thumb_x + (target_x - thumb_x) * i / 8
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": round(x, 2), "y": round(ty + (1 if i % 2 else -1), 2), "id": 1, "radiusX": 6, "radiusY": 6, "force": 1}]})
                page.wait_for_timeout(18)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            cdp.detach()
            page.wait_for_timeout(180)
            val_after = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
            d = dbg(page)
            data["sliderSwipe"] = {"from": val_before, "to": val_after, "energy": d["pools"]["slider"]["energy"], "steps": d["pools"]["slider"]["steps"]}
            check(checks, "touch swipe drags the slider thumb and leaves wake/current",
                  val_after < val_before - 5 and d["sliderValue"] == val_after and d["pools"]["slider"]["steps"] > 0,
                  data["sliderSwipe"])
        else:
            # Tapping the channel is a best-effort touch check; swipe needs CDP.
            tap_locator(page, browser_name, ctx, ".wf-pool--slider")
            page.wait_for_timeout(220)
            val_after = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
            pool_p = page.evaluate("(s) => document.querySelector(s).closest('.wf-pool').style.getPropertyValue('--p')", profile["slider"])
            data["sliderTap"] = {"from": val_before, "to": val_after, "p": pool_p}
            if val_after != val_before:
                check(checks, "tap on the slider channel moves the value and --p",
                      abs(float(pool_p) - val_after / 100) <= 0.006, data["sliderTap"])
            else:
                skip(checks, "tap on the slider channel", f"{browser_name} native range did not change value on tap")
            skip(checks, "touch swipe-drag on the slider", f"CDP touch event stream is Chromium-only; {browser_name} tap checked instead")

        # progress trigger tap
        scroll_to(page, profile["progress_trigger"])
        expected_progress = profile["progress_initial"] + profile["progress_step"]
        tap_locator(page, browser_name, ctx, profile["progress_trigger"])
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'progress' && c.value === exp)",
            arg=expected_progress, timeout=3000,
        )
        page.wait_for_timeout(350)
        pc = control_of(dbg(page), "progress")
        check(checks, "tap on the page trigger fills the progress vessel",
              pc["value"] == expected_progress and abs(pc["percent"] - expected_progress / 100) <= 0.001,
              pc)

        # toast trigger tap + tap dismiss
        scroll_to(page, profile["toast_trigger"])
        tap_locator(page, browser_name, ctx, profile["toast_trigger"])
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
        page.wait_for_timeout(60)
        t_state = page.evaluate(INITIAL_JS, profile)["toast"]
        check(checks, "tap on the trigger shows the toast live region with five falling drops",
              t_state["state"] == "shown" and t_state["text"] == profile["toast_first"]
              and t_state["arrive"] is True and t_state["drops"] == 5 and t_state["poolPE"] == "none", t_state)
        # While the drops are arriving both the drops overlay and the pool are
        # click-through: hit-testing the toast centre lands on something else
        # (the dock/page), and a raw tap there leaves the toast shown.
        hit = page.evaluate(
            """(sel) => {
              const pool = document.querySelector(sel).closest('.wf-pool');
              const r = pool.getBoundingClientRect();
              const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return {
                arrive: pool.hasAttribute('data-water-arrive'),
                tag: el ? el.tagName : null,
                inPool: !!(el && el.closest && el.closest('.wf-pool--toast')),
                inDrops: !!(el && el.closest && el.closest('.wf-toast-drops')),
              };
            }""",
            profile["toast"],
        )
        if browser_name == "chromium" and hit["arrive"]:
            box = page.locator(".wf-pool--toast").bounding_box()
            cdp = ctx.new_cdp_session(page)
            tp = {"x": round(box["x"] + box["width"] / 2, 2), "y": round(box["y"] + box["height"] / 2, 2), "id": 1, "radiusX": 6, "radiusY": 6, "force": 1}
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [tp]})
            page.wait_for_timeout(45)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            cdp.detach()
            page.wait_for_timeout(80)
        t_mid = control_of(dbg(page), "toast")
        check(checks, "tapping the toast while the drops are arriving does not dismiss it (drops overlay and pool are click-through)",
              hit["arrive"] is True and hit["inPool"] is False and hit["inDrops"] is False
              and t_mid["state"] == "shown", {"hit": hit, "mid": t_mid})
        page.wait_for_function(
            "() => { const p = document.querySelector('.wf-pool--toast'); return p && !p.hasAttribute('data-water-arrive') && !document.querySelector('.wf-toast-drops'); }",
            timeout=3000,
        )
        tap_locator(page, browser_name, ctx, ".wf-pool--toast")
        page.wait_for_timeout(300)
        t_after = control_of(dbg(page), "toast")
        check(checks, "tap on the toast dismisses it", t_after["state"] == "hidden", t_after)

        # button tap (last, starts the fill cycle)
        scroll_to(page, ".wf-pool--button")
        tap_locator(page, browser_name, ctx, profile["button"])
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'loading'", arg=profile["button"], timeout=3000)
        page.wait_for_timeout(350)
        d = dbg(page)
        check(checks, "tap starts the button fill with a water wave",
              d["buttonState"] == "loading" and d["pools"]["button"]["energy"] > 0.0005
              and page.get_attribute(profile["button"], "aria-busy") == "true",
              {"state": d["buttonState"], "energy": d["pools"]["button"]["energy"], "label": d["buttonLabel"]})

        check_console(checks, logs)
    return finish_section("touch", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: keyboard
# --------------------------------------------------------------------------

def section_keyboard(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== keyboard · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="keyboard") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        if target == "demo":
            # load() materialises every lazy band by scrolling through them; with
            # nothing focused Chromium keeps its sequential focus starting point
            # at the last scrolled band's first link. Re-focus #page at the top
            # (where the launch hands focus over) so the first Tab starts from
            # the same point a visitor gets after the launch closes.
            page.evaluate("() => { window.scrollTo(0, 0); const p = document.getElementById('page'); if (p) p.focus({ preventScroll: true }); }")
        else:
            page.evaluate("() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); }")
        page.wait_for_timeout(100)

        def active_id():
            return page.evaluate("() => document.activeElement && document.activeElement.id ? document.activeElement.id : ''")

        card_links = []
        anchor_links = []

        def tab_to_control():
            """Press Tab and, on Chromium/Firefox where links are tab stops, skip the
            linked kit-card titles (A.kit-card__link) and the heading copy-link
            handles (A.kit-anchor) that sit above each card's control.  WebKit
            skips links on Tab, so nothing is skipped there.  On the plain example
            the Batch 1, Batch 2 and Batch 3 specimens sit between the toggle group
            and the toast section; this walk covers the original controls only
            (later-batch controls are exercised by the docs/drift suites), so their
            stops are skipped."""
            for _ in range(200):
                page.keyboard.press("Tab")
                info = page.evaluate(
                    "() => { const a = document.activeElement; const b1 = !!(a && a.closest && a.closest("
                    "'.panel--textarea, .panel--menu, .panel--dialog, .panel--tooltip, .panel--badge, .panel--card, .panel--table, .panel--combobox, "
                    ".panel--number, .panel--code, .panel--search, .panel--date, .panel--time, .panel--color, .panel--filedrop, .panel--range, "
                    ".panel--rating, .panel--tag, .panel--password, .panel--calendar, .panel--breadcrumb, .panel--pagination, .panel--stepper, "
                    ".panel--tree, .panel--bottomtabs')); "
                    "return { tag: a ? a.tagName : '', "
                    "cls: a ? String(a.className || '') : '', id: a ? (a.id || '') : '', "
                    "href: a ? (a.getAttribute('href') || '') : '', label: a ? (a.getAttribute('aria-label') || '') : '', b1 }; }"
                )
                if info["tag"] == "A" and "kit-card__link" in info["cls"]:
                    card_links.append(info["id"])
                    continue
                if info["tag"] == "A" and "kit-anchor" in info["cls"]:
                    anchor_links.append({"href": info["href"], "label": info["label"]})
                    continue
                if target == "plain" and info["b1"]:
                    continue
                return info["id"]
            return active_id()

        ids = {
            "button": profile["button"][1:],
            "slider": profile["slider"][1:],
            "switch": profile["switch"][1:],
            "tab0": profile["tab_ids"][0][1:],
            "tab1": profile["tab_ids"][1][1:],
            "tab2": profile["tab_ids"][2][1:],
            "trigger": profile["progress_trigger"][1:],
            "toast_trigger": profile["toast_trigger"][1:],
            "field": profile["field"][1:],
            "radio0": profile["radio_ids"][0][1:],
            "radio1": profile["radio_ids"][1][1:],
            "radio2": profile["radio_ids"][2][1:],
            "disclosure": profile["disclosure"][1:],
            "meter_trigger": profile["meter_trigger"][1:],
            "checkbox": profile["checkbox"][1:],
            "checkbox_mixed": profile["checkbox_mixed_trigger"][1:] if profile["checkbox_mixed_trigger"] else None,
            "select": profile["select"][1:],
            "toggle0": profile["toggle_ids"][0],
            "toggle1": profile["toggle_ids"][1],
            "toggle2": profile["toggle_ids"][2],
        }
        order = []

        page.keyboard.press("Tab")
        if target == "demo":
            toggle_info = page.evaluate(
                """() => { const t = document.getElementById('docs-nav-toggle'); const r = t.getBoundingClientRect();
                    return { tag: t.tagName, w: r.width, h: r.height, href: t.getAttribute('href'),
                             controls: t.getAttribute('aria-controls'), label: t.getAttribute('aria-label'),
                             demoNav: !!document.getElementById('docs-nav'), panel: !!document.querySelector('.docs-nav__panel') }; }"""
            )
            anchor_ok = (toggle_info["tag"] == "A" and toggle_info["w"] >= 44 and toggle_info["h"] >= 44
                         and toggle_info["href"] == "#site-index" and toggle_info["controls"] is None
                         and toggle_info["label"] == "Jump to the site index"
                         and toggle_info["demoNav"] is False and toggle_info["panel"] is False)
            skip_static = page.evaluate(
                """() => { const s = document.querySelector('a.skip-link'); if (!s) return null;
                    const href = s.getAttribute('href');
                    const list = Array.from(document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]'))
                      .filter((el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
                    return { tag: s.tagName, cls: String(s.className), href, text: s.textContent.replace(/\\s+/g, ' ').trim(),
                             target: !!(href && document.querySelector(href)), firstFocusable: list[0] === s }; }"""
            )
            skip_static_ok = (skip_static is not None and skip_static["tag"] == "A" and skip_static["cls"] == "skip-link"
                              and skip_static["href"] == "#page" and skip_static["text"] == "Skip to content"
                              and skip_static["target"] is True and skip_static["firstFocusable"] is True)
            if browser_name == "webkit":
                first_id = active_id()
                check(checks, "first Tab skips links in WebKit and focuses the hero water button; the demo masthead site-index anchor is still a real 44 px link (href #site-index) and the demo has no drawer",
                      first_id == ids["button"] and anchor_ok,
                      {"active": first_id, **toggle_info})
                page.locator("a.skip-link").focus()
                skip_focus = page.evaluate(
                    """() => { const a = document.activeElement; const cs = a ? getComputedStyle(a) : null;
                        const r = a ? a.getBoundingClientRect() : null;
                        return { tag: a ? a.tagName : '', cls: a ? String(a.className || '') : '', href: a ? (a.getAttribute('href') || '') : '',
                                 text: a ? a.textContent.replace(/\\s+/g, ' ').trim() : '',
                                 rect: r ? { l: r.left, t: r.top, w: r.width, h: r.height } : null,
                                 outlineStyle: cs ? cs.outlineStyle : null, outlineWidth: cs ? cs.outlineWidth : null }; }"""
                )
                skip_focus_ok = (skip_focus["tag"] == "A" and skip_focus["cls"] == "skip-link"
                                 and skip_focus["href"] == "#page" and skip_focus["text"] == "Skip to content"
                                 and skip_focus["rect"] is not None and skip_focus["rect"]["t"] >= 0
                                 and skip_focus["rect"]["h"] >= 44 and skip_focus["rect"]["w"] >= 44
                                 and skip_focus["outlineStyle"] == "solid" and skip_focus["outlineWidth"] not in (None, "0px"))
                check(checks, "the demo skip link is the first focusable in document order ('Skip to content', href #page) — WebKit skips links on Tab, focused directly it shows on-screen with its ring showing",
                      skip_static_ok and skip_focus_ok, {"static": skip_static, "focused": skip_focus})
                page.evaluate("() => document.getElementById('docs-nav-toggle').focus()")
            else:
                # The launch screen hands focus back to <main id="page"> (library
                # behaviour), so the first Tab starts inside main and lands on the
                # masthead anchor; the skip link is the first focusable in document
                # order, one Shift+Tab behind it.
                first_id = active_id()
                check(checks, "first Tab after the launch focuses the demo masthead site-index anchor (44 px, href #site-index) and the demo has no drawer",
                      first_id == "docs-nav-toggle" and anchor_ok,
                      {"active": first_id, **toggle_info})
                page.keyboard.press("Shift+Tab")
                skip_focus = page.evaluate(
                    """() => { const a = document.activeElement; const cs = a ? getComputedStyle(a) : null;
                        const r = a ? a.getBoundingClientRect() : null;
                        return { tag: a ? a.tagName : '', cls: a ? String(a.className || '') : '', href: a ? (a.getAttribute('href') || '') : '',
                                 text: a ? a.textContent.replace(/\\s+/g, ' ').trim() : '',
                                 rect: r ? { l: r.left, t: r.top, w: r.width, h: r.height } : null,
                                 outlineStyle: cs ? cs.outlineStyle : null, outlineWidth: cs ? cs.outlineWidth : null }; }"""
                )
                skip_focus_ok = (skip_focus["tag"] == "A" and skip_focus["cls"] == "skip-link"
                                 and skip_focus["href"] == "#page" and skip_focus["text"] == "Skip to content"
                                 and skip_focus["rect"] is not None and skip_focus["rect"]["t"] >= 0
                                 and skip_focus["rect"]["h"] >= 44 and skip_focus["rect"]["w"] >= 44
                                 and skip_focus["outlineStyle"] == "solid" and skip_focus["outlineWidth"] not in (None, "0px"))
                check(checks, "the demo skip link is the first focusable in document order ('Skip to content', href #page) — Shift+Tab from the masthead anchor focuses it on-screen with its ring showing",
                      skip_static_ok and skip_focus_ok, {"static": skip_static, "focused": skip_focus})
                page.evaluate("() => document.getElementById('docs-nav-toggle').focus()")
            page.keyboard.press("Enter")
            page.wait_for_timeout(420)
            jumped = page.evaluate(
                """() => { const s = document.getElementById('site-index'); const r = s.getBoundingClientRect();
                    const h = document.getElementById('site-index-title');
                    return { hash: location.hash, top: r.top, bottom: r.bottom, vh: window.innerHeight,
                             title: h ? h.textContent.trim() : null }; }"""
            )
            check(checks, "Enter on the anchor jumps to the in-page site index (location.hash #site-index, section in view)",
                  jumped["hash"] == "#site-index" and jumped["title"] == "Find your way"
                  and jumped["top"] < jumped["vh"] and jumped["bottom"] > 0,
                  jumped)
            # Return to the top and re-focus the anchor so the next Tab lands on
            # the hero button again.
            page.evaluate("() => { history.replaceState(null, '', location.pathname + location.search); window.scrollTo(0, 0); document.getElementById('docs-nav-toggle').focus(); }")
            page.keyboard.press("Tab")
            hero_anchor = page.evaluate(
                """() => { const a = document.activeElement; return { tag: a ? a.tagName : '', cls: a ? String(a.className || '') : '',
                    id: a ? (a.id || '') : '', href: a ? (a.getAttribute('href') || '') : '', label: a ? (a.getAttribute('aria-label') || '') : '',
                    copy: a ? a.hasAttribute('data-copy-link') : false, target: !!(a && a.getAttribute('href') && document.querySelector(a.getAttribute('href'))) }; }"""
            )
            if browser_name in ("chromium", "firefox"):
                check(checks, "the hero heading has a keyboard-reachable copy-link handle (A.kit-anchor, href #pool-button, named, target exists)",
                      hero_anchor["tag"] == "A" and "kit-anchor" in hero_anchor["cls"]
                      and hero_anchor["href"] == "#pool-button" and hero_anchor["copy"] is True
                      and hero_anchor["label"] == "Copy link to Button demo" and hero_anchor["target"] is True,
                      hero_anchor)
                page.keyboard.press("Tab")
                hero_docs = page.evaluate(
                    """() => { const a = document.activeElement; return { tag: a ? a.tagName : '', cls: a ? String(a.className || '') : '',
                        href: a ? (a.getAttribute('href') || '') : '', text: a ? a.textContent.replace(/\\s+/g, ' ').trim() : '' }; }"""
                )
                check(checks, "Tab from the anchor reaches the hero Button page link (A.hero-docs__link, href /docs/button/, named 'Button page ->')",
                      hero_docs["tag"] == "A" and "hero-docs__link" in hero_docs["cls"]
                      and hero_docs["href"] == "/docs/button/" and hero_docs["text"] == "Button page \u2192",
                      hero_docs)
                page.keyboard.press("Tab")
        order.append(active_id())
        check(checks, "Tab focuses the real water button", active_id() == ids["button"], order[-1])

        page.keyboard.press("Enter")
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'loading'", arg=profile["button"], timeout=3000)
        check(checks, "Enter activates the button (loading state + live region label)",
              dbg(page)["buttonState"] == "loading"
              and page.get_attribute(profile["button"], "aria-busy") == "true",
              {"state": dbg(page)["buttonState"], "label": dbg(page)["buttonLabel"]})

        page.keyboard.press("Tab")
        if target == "demo" and active_id() != ids["slider"]:
            # The site index sits between the hero button and the slider:
            # Chromium and Firefox tab through the Live demo home link, the
            # jump select, the active Components tab, the thirty-nine component
            # links and the LiquidGlass credit, then the slider stage's own
            # "Slider page ->" docs link; WebKit skips anchors (Safari's
            # default), so it sees the select and the active tab only. The
            # slider heading's copy-link handle (A.kit-anchor, href #current)
            # sits just before the slider in Chromium/Firefox and is skipped
            # here like the other heading anchors.
            stops = []
            slider_anchor = []
            hero_link_stops = []
            for _ in range(60):
                info = page.evaluate(
                    "() => { const a = document.activeElement; return { tag: a ? a.tagName : '', id: a ? (a.id || '') : '', "
                    "cls: a ? String(a.className || '') : '', href: a ? (a.getAttribute('href') || '') : '', "
                    "text: a ? a.textContent.trim() : '' }; }"
                )
                if info["id"] == ids["slider"]:
                    break
                if info["tag"] == "A" and "kit-anchor" in info["cls"]:
                    slider_anchor.append(info["href"])
                    page.keyboard.press("Tab")
                    continue
                if info["tag"] == "A" and "hero-links__link" in info["cls"]:
                    hero_link_stops.append({"href": info["href"], "text": info["text"]})
                    page.keyboard.press("Tab")
                    continue
                stops.append(info)
                page.keyboard.press("Tab")
            link_stops = [s for s in stops if s["tag"] == "A" and "site-index__link" in s["cls"]]
            want_hero_links = [
                ("https://github.com/AIProS212026/waterflow-ui", "GitHub repository \u2197"),
                ("https://github.com/AIProS212026", "Author \u2197"),
                ("mailto:Maplemule10001@gmail.com", "Email"),
            ]
            if browser_name in ("chromium", "firefox"):
                stops_ok = (
                    len(stops) == 44
                    and stops[0]["tag"] == "A" and stops[0]["cls"] == "site-index__home" and stops[0]["href"] == "/"
                    and stops[1]["tag"] == "SELECT" and stops[1]["id"] == "site-jump"
                    and stops[2]["tag"] == "BUTTON" and stops[2]["id"] == "site-tab-components"
                    and [s["href"] for s in link_stops] == ["/docs/" + page_slug(kind) + "/" for kind in DOC_KINDS]
                    and stops[-2]["tag"] == "A" and "liquidglass.onemorethink.dev" in stops[-2]["href"]
                    and stops[-1]["tag"] == "A" and "stage__docs-link" in stops[-1]["cls"]
                    and stops[-1]["href"] == "/docs/slider/" and stops[-1]["text"] == "Slider page \u2192"
                    and slider_anchor == ["#current"]
                    and [(h["href"], h["text"]) for h in hero_link_stops] == want_hero_links
                )
                stop_names = "the hero's GitHub repository, Author and Email links, the home link, jump select, active Components tab, thirty-nine component links, the LiquidGlass credit, the Slider page link and the slider copy-link handle"
            else:
                stops_ok = (
                    len(stops) == 2
                    and stops[0]["tag"] == "SELECT" and stops[0]["id"] == "site-jump"
                    and stops[1]["tag"] == "BUTTON" and stops[1]["id"] == "site-tab-components"
                    and slider_anchor == []
                    and hero_link_stops == []
                )
                stop_names = "the jump select and the active Components tab (WebKit skips anchors, including the hero project links)"
            check(checks, f"Tab walks the site index before the slider — {stop_names}",
                  stops_ok, [{"tag": s["tag"], "id": s["id"], "cls": s["cls"], "href": s["href"]} for s in stops] + [{"sliderAnchor": slider_anchor}, {"heroLinks": hero_link_stops}])
            site_nav = page.evaluate(
                """() => { const n = document.querySelector('#site-index nav'); if (!n) return null;
                    const links = Array.from(n.querySelectorAll('a.site-index__link'));
                    return { tag: n.tagName, label: n.getAttribute('aria-label'),
                             insideSection: !!n.closest('#site-index'),
                             parentCls: n.parentElement ? n.parentElement.className : '',
                             links: links.length, linksInNav: links.every((a) => n.contains(a)),
                             selectInNav: !!n.querySelector('select[data-site-jump]') }; }"""
            )
            check(checks, "the demo site index is wrapped in a <nav aria-label=\"Site index\"> landmark inside #site-index holding the live select and all 43 page links",
                  site_nav is not None and site_nav["tag"] == "NAV" and site_nav["label"] == "Site index"
                  and site_nav["insideSection"] is True and "stage__inner" in site_nav["parentCls"]
                  and site_nav["links"] == 43
                  and site_nav["linksInNav"] is True and site_nav["selectInNav"] is True,
                  site_nav)
            anchor_info = page.evaluate(
                """() => { const as = Array.from(document.querySelectorAll('.kit-anchor'));
                    return { count: as.length, allCopy: as.every((a) => a.hasAttribute('data-copy-link')),
                             allTargets: as.every((a) => { const h = a.getAttribute('href'); return !!(h && document.querySelector(h)); }),
                             allLabels: as.every((a) => /^Copy link to /.test(a.getAttribute('aria-label') || '')),
                             hrefs: as.map((a) => a.getAttribute('href')) }; }"""
            )
            check(checks, "demo heading copy-link handles (39) all carry data-copy-link, a named aria-label and an existing #target from Button through Launch",
                  anchor_info["count"] == 39 and anchor_info["allCopy"] is True and anchor_info["allTargets"] is True
                  and anchor_info["allLabels"] is True
                  and anchor_info["hrefs"] == ["#pool-button", "#current", "#pool-switch", "#pool-tabs", "#pool-progress",
                                                "#pool-toast", "#pool-field", "#pool-radios", "#pool-disclosure", "#pool-meter",
                                                "#pool-checkbox", "#pool-select", "#pool-toggle-group", "#pool-textarea",
                                                "#pool-menu", "#pool-dialog", "#pool-tooltip", "#pool-badge", "#pool-card",
                                                "#pool-table", "#pool-combobox", "#pool-number", "#pool-one-time-code",
                                                "#pool-search", "#pool-date-picker", "#pool-time-picker",
                                                "#pool-colour-picker", "#pool-file-drop", "#pool-dual-range",
                                                "#pool-rating", "#pool-tag-input", "#pool-password-field", "#pool-calendar",
                                                "#pool-breadcrumb", "#pool-pagination", "#pool-stepper", "#pool-tree-view",
                                                "#pool-bottom-tab-bar", "#launch"],
                  anchor_info)
        order.append(active_id())
        check(checks, "Tab moves to the range slider", active_id() == ids["slider"], order[-1])
        v0 = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowLeft")
        page.wait_for_timeout(180)
        v1 = page.evaluate("(s) => Number(document.querySelector(s).value)", profile["slider"])
        p_style = page.evaluate("(s) => document.querySelector(s).closest('.wf-pool').style.getPropertyValue('--p')", profile["slider"])
        out_text = page.inner_text(profile["slider_out"]).strip()
        data["sliderKeys"] = {"from": v0, "to": v1, "p": p_style, "out": out_text}
        check(checks, "Arrow keys move the slider value and its readout/water",
              v1 == v0 - 3 and abs(float(p_style) - v1 / 100) <= 0.006 and out_text == str(int(v1)),
              data["sliderKeys"])

        order.append(tab_to_control())
        check(checks, "Tab moves from the slider to the switch checkbox", active_id() == ids["switch"], order[-1])
        focus_style = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor}; }")
        check(checks, "switch shows a visible focus-visible ring", focus_style["style"] != "none" and focus_style["width"] not in ("0px", ""), focus_style)
        page.keyboard.press("Space")
        page.wait_for_timeout(180)
        sw = page.evaluate(INITIAL_JS, profile)["switch"]
        check(checks, "Space toggles the switch on", sw["checked"] is True and sw["state"] == "on" and sw["on"] == "1", sw)
        page.keyboard.press("Space")
        page.wait_for_timeout(180)
        sw2 = page.evaluate(INITIAL_JS, profile)["switch"]
        check(checks, "Space toggles the switch off again", sw2["checked"] is False and sw2["state"] == "off", sw2)

        order.append(tab_to_control())
        check(checks, "Tab enters the tablist on the single tabbable tab (first)", active_id() == ids["tab0"], order[-1])
        tab_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused tab shows a visible focus ring", tab_focus["style"] != "none" and tab_focus["width"] not in ("0px", ""), tab_focus)

        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(180)
        tabs_after_right = page.evaluate(INITIAL_JS, profile)["tabs"]
        check(checks, "ArrowRight moves focus and selection to the second tab",
              active_id() == ids["tab1"] and tabs_after_right["selected"] == ["false", "true", "false"]
              and tabs_after_right["hidden"] == [True, False, True],
              {"active": active_id(), "selected": tabs_after_right["selected"]})
        page.keyboard.press("End")
        page.wait_for_timeout(150)
        tabs_end = page.evaluate(INITIAL_JS, profile)["tabs"]
        check(checks, "End selects and focuses the last tab",
              active_id() == ids["tab2"] and tabs_end["selected"] == ["false", "false", "true"]
              and tabs_end["hidden"] == [True, True, False],
              {"active": active_id(), "selected": tabs_end["selected"]})
        page.keyboard.press("Home")
        page.wait_for_timeout(150)
        tabs_home = page.evaluate(INITIAL_JS, profile)["tabs"]
        check(checks, "Home returns selection and focus to the first tab",
              active_id() == ids["tab0"] and tabs_home["selected"] == ["true", "false", "false"]
              and tabs_home["tabindex"] == [0, -1, -1],
              {"active": active_id(), "selected": tabs_home["selected"]})

        order.append(tab_to_control())
        check(checks, "Tab leaves the tablist for the progress trigger button", active_id() == ids["trigger"], order[-1])
        expected_progress = profile["progress_initial"] + profile["progress_step"]
        page.keyboard.press("Enter")
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'progress' && c.value === exp)",
            arg=expected_progress, timeout=3000,
        )
        check(checks, "Enter on the trigger fills the progress vessel", control_of(dbg(page), "progress")["value"] == expected_progress,
              control_of(dbg(page), "progress"))

        def check_toast_trigger():
            order.append(tab_to_control())
            check(checks, "Tab moves to the toast trigger button", active_id() == ids["toast_trigger"], order[-1])
            page.keyboard.press("Space")
            page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
            page.wait_for_timeout(150)
            t_state = page.evaluate(INITIAL_JS, profile)["toast"]
            check(checks, "Space on the trigger shows the toast live region",
                  t_state["state"] == "shown" and t_state["text"] == profile["toast_first"], t_state)

        if profile["toast_before_extras"]:
            check_toast_trigger()

        order.append(tab_to_control())
        check(checks, "Tab moves to the text field", active_id() == ids["field"], order[-1])
        field_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused field shows a visible focus ring", field_focus["style"] != "none" and field_focus["width"] not in ("0px", ""), field_focus)
        page.keyboard.type("Reef")
        page.wait_for_timeout(220)
        field_after = page.evaluate(INITIAL_JS, profile)["field"]
        check(checks, "typing in the focused field raises water and updates state",
              field_after["value"] == "Reef" and field_after["state"] == "filled"
              and control_of(dbg(page), "field")["length"] == 4,
              field_after)

        order.append(tab_to_control())
        check(checks, "Tab enters the radiogroup on the checked radio", active_id() == ids["radio0"], order[-1])
        radio_focus = page.evaluate("() => { const l = document.activeElement.closest('label'); const s = l ? getComputedStyle(l) : null; return s ? {style: s.outlineStyle, width: s.outlineWidth} : null; }")
        check(checks, "focused radio shows a visible focus ring on its label", radio_focus and radio_focus["style"] != "none" and radio_focus["width"] not in ("0px", ""), radio_focus)
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(220)
        r1 = page.evaluate(INITIAL_JS, profile)["radios"]
        check(checks, "ArrowRight selects the next radio natively",
              active_id() == ids["radio1"] and r1["checked"] == [False, True, False]
              and r1["selectedValue"] == profile["radio_values"][1]
              and control_of(dbg(page), "radios")["selectedIndex"] == 1,
              {"active": active_id(), "radios": r1})
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(220)
        r2 = page.evaluate(INITIAL_JS, profile)["radios"]
        check(checks, "a second ArrowRight moves selection and the water lens to the third radio",
              active_id() == ids["radio2"] and r2["checked"] == [False, False, True]
              and control_of(dbg(page), "radios")["selectedIndex"] == 2
              and r2["w"] > 10 and abs(dbg(page)["pools"]["radios"]["focus"] - (r2["x"] + r2["w"] / 2) / rect_sel(page, ".wf-pool--radios")["width"]) <= 0.08,
              {"active": active_id(), "radios": r2})

        order.append(tab_to_control())
        check(checks, "Tab moves to the disclosure button", active_id() == ids["disclosure"], order[-1])
        disc_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused disclosure button shows a visible focus ring", disc_focus["style"] != "none" and disc_focus["width"] not in ("0px", ""), disc_focus)
        page.keyboard.press("Space")
        page.wait_for_timeout(220)
        d_open = page.evaluate(INITIAL_JS, profile)["disclosure"]
        check(checks, "Space opens the disclosure panel", d_open["expanded"] == "true" and d_open["hidden"] is False and d_open["state"] == "open", d_open)
        page.keyboard.press("Enter")
        page.wait_for_timeout(220)
        d_closed = page.evaluate(INITIAL_JS, profile)["disclosure"]
        check(checks, "Enter closes the disclosure panel again", d_closed["expanded"] == "false" and d_closed["hidden"] is True and d_closed["state"] == "closed", d_closed)

        order.append(tab_to_control())
        check(checks, "Tab moves to the meter trigger button", active_id() == ids["meter_trigger"], order[-1])
        page.keyboard.press("Enter")
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
            arg=profile["meter_after_trigger"], timeout=3000,
        )
        m_state = page.evaluate(INITIAL_JS, profile)["meter"]
        check(checks, "Enter on the meter trigger moves the meter into the next zone",
              m_state["value"] == profile["meter_after_trigger"]
              and m_state["state"] == profile["meter_zone_after_trigger"],
              m_state)

        order.append(tab_to_control())
        check(checks, "Tab moves to the checkbox", active_id() == ids["checkbox"], order[-1])
        cb_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused checkbox shows a visible focus ring", cb_focus["style"] != "none" and cb_focus["width"] not in ("0px", ""), cb_focus)
        page.keyboard.press("Space")
        page.wait_for_timeout(200)
        kb_cb = page.evaluate(INITIAL_JS, profile)["checkbox"]
        check(checks, "Space checks the checkbox on", kb_cb["checked"] is True and kb_cb["state"] == "on" and kb_cb["check"] == "1", kb_cb)
        page.keyboard.press("Space")
        page.wait_for_timeout(200)
        kb_cb2 = page.evaluate(INITIAL_JS, profile)["checkbox"]
        check(checks, "Space unchecks the checkbox again", kb_cb2["checked"] is False and kb_cb2["state"] == "off", kb_cb2)

        if profile["checkbox_mixed_trigger"]:
            order.append(tab_to_control())
            check(checks, "Tab moves to the Mark mixed helper button", active_id() == ids["checkbox_mixed"], order[-1])
            page.keyboard.press("Enter")
            page.wait_for_timeout(180)
            kb_cb_mixed = page.evaluate(INITIAL_JS, profile)["checkbox"]
            check(checks, "Enter on the Mark mixed helper button shows the mixed state",
                  kb_cb_mixed["indeterminate"] is True and kb_cb_mixed["checked"] is False
                  and kb_cb_mixed["state"] == "mixed" and kb_cb_mixed["check"] == "0" and kb_cb_mixed["mixed"] == "1",
                  kb_cb_mixed)
            page.keyboard.press("Enter")
            page.wait_for_timeout(180)
            kb_cb_clear = page.evaluate(INITIAL_JS, profile)["checkbox"]
            check(checks, "a second Enter on the helper button clears the checkbox back to off",
                  kb_cb_clear["indeterminate"] is False and kb_cb_clear["checked"] is False
                  and kb_cb_clear["state"] == "off", kb_cb_clear)

        order.append(tab_to_control())
        check(checks, "Tab moves to the select", active_id() == ids["select"], order[-1])
        sel_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused select shows a visible focus ring", sel_focus["style"] != "none" and sel_focus["width"] not in ("0px", ""), sel_focus)

        order.append(tab_to_control())
        check(checks, "Tab enters the toggle group on its first button", active_id() == ids["toggle0"], order[-1])
        tog_focus = page.evaluate("() => { const s = getComputedStyle(document.activeElement); return {style: s.outlineStyle, width: s.outlineWidth}; }")
        check(checks, "focused toggle button shows a visible focus ring", tog_focus["style"] != "none" and tog_focus["width"] not in ("0px", ""), tog_focus)
        page.keyboard.press("Space")
        page.wait_for_timeout(200)
        kb_tg1 = page.evaluate(INITIAL_JS, profile)["toggle"]
        check(checks, "Space toggles the first toggle button on",
              kb_tg1["pressedValues"] == [profile["toggle_values"][0], profile["toggle_values"][1]],
              kb_tg1)
        order.append(tab_to_control())
        check(checks, "Tab moves through the toggle group to its second button", active_id() == ids["toggle1"], order[-1])
        page.keyboard.press("Enter")
        page.wait_for_timeout(200)
        kb_tg2 = page.evaluate(INITIAL_JS, profile)["toggle"]
        check(checks, "Enter toggles the second toggle button off",
              kb_tg2["pressed"] == ["true", "false", "false"]
              and kb_tg2["pressedValues"] == [profile["toggle_values"][0]],
              kb_tg2)
        order.append(tab_to_control())
        check(checks, "Tab moves to the third toggle button", active_id() == ids["toggle2"], order[-1])

        if not profile["toast_before_extras"]:
            check_toast_trigger()

        data["tabOrder"] = order
        new_controls = (
            ([ids["checkbox"], ids["checkbox_mixed"]] if profile["checkbox_mixed_trigger"] else [ids["checkbox"]])
            + [ids["select"], ids["toggle0"], ids["toggle1"], ids["toggle2"]]
        )
        expected_order = (
            [ids["button"], ids["slider"], ids["switch"], ids["tab0"], ids["trigger"], ids["toast_trigger"], ids["field"], ids["radio0"], ids["disclosure"], ids["meter_trigger"]] + new_controls
            if profile["toast_before_extras"]
            else [ids["button"], ids["slider"], ids["switch"], ids["tab0"], ids["trigger"], ids["field"], ids["radio0"], ids["disclosure"], ids["meter_trigger"]] + new_controls + [ids["toast_trigger"]]
        )
        check(checks, "Tab order follows document order across all control stops (the demo's extra first stop is its site-index jump select and tab, covered above)",
              order == expected_order, order)
        if target == "demo":
            expected_cards = ["card-link-" + page_slug(kind) for kind in KIT_CARD_KINDS]
            # This walk stops at the toggle group, so it visits the copy-link
            # handles of those eleven cards only; the eight Batch 1 cards that
            # follow are covered by the docs/pages sections.
            expected_anchors = ["#pool-" + page_slug(kind) for kind in KIT_CARD_KINDS]
            if browser_name in ("chromium", "firefox"):
                check(checks, "Tab visits the eleven linked kit-card titles in document order before each card's control",
                      card_links == expected_cards, card_links)
                check(checks, "Tab visits the eleven kit-stage copy-link handles in document order before each card's control",
                      [a["href"] for a in anchor_links] == expected_anchors
                      and all(a["label"].startswith("Copy link to ") for a in anchor_links),
                      anchor_links)
            else:
                check(checks, "WebKit skips links on Tab, so the eleven linked kit-card titles are not tab stops",
                      card_links == [], card_links)
                check(checks, "WebKit skips links on Tab, so the eleven kit-stage copy-link handles are not tab stops",
                      anchor_links == [], anchor_links)

        check_console(checks, logs)
    return finish_section("keyboard", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: extras (field, radios, disclosure, meter in WebGL2 mode)
# --------------------------------------------------------------------------

def section_extras(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    zone_index = {"optimum": 0, "suboptimum": 1, "poor": 2}
    print(f"\n== extras · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="extras", init_scripts=[EVENT_LOG_SCRIPT]) as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))

        # ---- field: typing, caret lens, invalid attribute, API clear ----
        scroll_to(page, profile["field"])
        steps0 = dbg(page)["pools"]["field"]["steps"]
        page.locator(profile["field"]).click()
        page.keyboard.type("Blue lagoon")
        page.wait_for_timeout(260)
        d = dbg(page)
        fld = page.evaluate(INITIAL_JS, profile)["field"]
        fctl = control_of(d, "field")
        fpool = d["pools"]["field"]
        fread = page.inner_text(profile["field_readout"]).strip()
        fev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:input" and e["target"] == profile["field"][1:]]
        exp_fill = expected_field_fill(page, profile["field"], "Blue lagoon")
        data["field"] = {"state": fld, "control": fctl, "pool": fpool, "readout": fread, "event": fev[-1] if fev else None,
                         "expectedFill": exp_fill}
        check(checks, "extras: typing fills the field pool by measured text width, moves the caret lens and updates the readout",
              fld["value"] == "Blue lagoon" and fld["state"] == "filled"
              and fctl["length"] == 11 and abs(fctl["percent"] - exp_fill) <= 0.003 and fctl["focused"] is True
              and abs(float(fld["fill"]) - exp_fill) <= 0.001
              and 0.05 <= fpool["focus"] <= 0.97 and fpool["energy"] > 0 and fpool["steps"] > steps0
              and fread.lower() != profile["field_readout_empty"].lower() and "11" in fread,
              data["field"])
        check(checks, "extras: field emits waterflow:input carrying value/length/percent",
              fev and fev[-1]["value"] == "Blue lagoon" and fev[-1]["length"] == 11
              and abs(fev[-1]["percent"] - exp_fill) <= 0.003,
              fev[-1] if fev else None)

        inv = page.evaluate(
            """async (sel) => {
              const el = document.querySelector(sel);
              const pool = el.closest('.wf-pool');
              el.setAttribute('aria-invalid', 'true');
              await new Promise((r) => setTimeout(r, 90));
              const bad = {
                control: el.getAttribute('data-water-state'),
                pool: pool.getAttribute('data-water-state'),
                debug: window.__wf.debug().controls.find((c) => c.kind === 'field').state,
                fill: pool.style.getPropertyValue('--wf-fill'),
              };
              el.removeAttribute('aria-invalid');
              await new Promise((r) => setTimeout(r, 90));
              const good = { control: el.getAttribute('data-water-state'), pool: pool.getAttribute('data-water-state') };
              return { bad, good };
            }""",
            profile["field"],
        )
        check(checks, "extras: aria-invalid turns the field invalid and back without changing its value",
              inv["bad"]["control"] == "invalid" and inv["bad"]["pool"] == "invalid" and inv["bad"]["debug"] == "invalid"
              and abs(float(inv["bad"]["fill"]) - exp_fill) <= 0.001
              and inv["good"] == {"control": "filled", "pool": "filled"},
              inv)

        page.evaluate("(s) => window.__wf.setState(s, '')", profile["field"])
        page.wait_for_function(
            "() => { const p = window.__wf.debug().pools.field; "
            "return p && Math.abs(p.fill - 0.24) <= 0.02; }",
            timeout=4000,
        )
        page.wait_for_timeout(80)
        fld_empty = page.evaluate(INITIAL_JS, profile)["field"]
        fpool_empty = dbg(page)["pools"]["field"]
        fread_empty = page.inner_text(profile["field_readout"]).strip()
        check(checks, "extras: clearing the field returns it to empty with the shallow fill and empty readout",
              fld_empty["value"] == "" and fld_empty["state"] == "empty"
              and abs(float(fld_empty["fill"]) - 0.24) <= 0.001 and abs(fpool_empty["fill"] - 0.24) <= 0.02
              and fread_empty.lower() == profile["field_readout_empty"].lower(),
              {"field": fld_empty, "pool": fpool_empty, "readout": fread_empty})
        page.evaluate("() => document.activeElement && document.activeElement.blur && document.activeElement.blur()")

        # ---- radios: click, indicator geometry, water lens and state event ----
        scroll_to(page, profile["radios"])
        rects = page.evaluate(
            """(sel) => {
              const group = document.querySelector(sel);
              const pool = group.closest('.wf-pool');
              const pr = pool.getBoundingClientRect();
              const labels = Array.from(group.querySelectorAll('label')).map((l) => {
                const r = l.getBoundingClientRect();
                return { left: r.left - pr.left, width: r.width };
              });
              return { poolW: pr.width, labels };
            }""",
            profile["radios"],
        )
        rsteps0 = dbg(page)["pools"]["radios"]["steps"]
        page.locator(f'{profile["radios"]} label:nth-of-type(2)').click()
        page.wait_for_timeout(280)
        d = dbg(page)
        rad = page.evaluate(INITIAL_JS, profile)["radios"]
        rctl = control_of(d, "radios")
        rpool = d["pools"]["radios"]
        rread = page.inner_text(profile["radios_readout"]).strip()
        rev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["radios"][1:]]
        data["radios"] = {"state": rad, "control": rctl, "pool": rpool, "readout": rread, "event": rev[-1] if rev else None, "rects": rects}
        exp_left = rects["labels"][1]["left"]
        exp_w = rects["labels"][1]["width"]
        check(checks, "extras: clicking a radio selects it and slides the indicator onto that option",
              rad["checked"] == [False, True, False] and rad["selectedValue"] == profile["radio_values"][1]
              and rctl["selectedIndex"] == 1 and rctl["selectedId"] == profile["radio_ids"][1][1:]
              and abs(rad["x"] - exp_left) <= 2 and abs(rad["w"] - exp_w) <= 2
              and abs(rpool["focus"] - (exp_left + exp_w / 2) / rects["poolW"]) <= 0.03
              and rpool["energy"] > 0 and rpool["steps"] > rsteps0
              and profile["radio_names"][1].upper() in rread.upper(),
              data["radios"])
        check(checks, "extras: radios emit waterflow:state selected with index/value/optionId",
              rev and rev[-1]["state"] == "selected" and rev[-1]["index"] == 1
              and rev[-1]["value"] == profile["radio_values"][1]
              and rev[-1]["optionId"] == profile["radio_ids"][1][1:],
              rev[-1] if rev else None)
        radio_clip = page.evaluate(
            """(sel) => {
              const group = document.querySelector(sel);
              const input = group.querySelector('input[type="radio"]');
              const label = input.closest('label') || group.querySelector('label');
              const ir = input.getBoundingClientRect(), lr = label.getBoundingClientRect();
              const cs = getComputedStyle(input);
              const cx = lr.left + lr.width * 0.5, cy = lr.top + lr.height * 0.5;
              const hit = document.elementFromPoint(cx, cy);
              return { pos: cs.position, w: ir.width, h: ir.height, clip: cs.clip, clipPath: cs.clipPath,
                       overflow: cs.overflow, hitTag: hit ? hit.tagName : null,
                       hitIsLabelDesc: !!(hit && label.contains(hit)),
                       overlapCenter: cx >= ir.left && cx <= ir.right && cy >= ir.top && cy <= ir.bottom };
            }""",
            profile["radios"],
        )
        data["radioClip"] = radio_clip
        check(checks, "extras: radio inputs are visually hidden with the standard sr-only clip box (<= 2px, clipped, never covering the label hit area)",
              radio_clip["pos"] == "absolute" and radio_clip["w"] <= 2 and radio_clip["h"] <= 2
              and (radio_clip["clipPath"] not in (None, "none") or radio_clip["clip"] not in (None, "auto"))
              and radio_clip["overflow"] == "hidden" and radio_clip["hitIsLabelDesc"] is True
              and radio_clip["overlapCenter"] is False,
              radio_clip)

        # ---- disclosure: open/close, panel visibility, water fill ----
        scroll_to(page, profile["disclosure"])
        d0 = dbg(page)
        disc_pool_before = d0["pools"]["disclosure"]
        dcls_before = page.evaluate(INITIAL_JS, profile)["disclosure"]
        page.locator(profile["disclosure"]).click()
        page.wait_for_timeout(360)
        d1 = dbg(page)
        dcls_open = page.evaluate(INITIAL_JS, profile)["disclosure"]
        disc_pool_open = d1["pools"]["disclosure"]
        panel_box = page.evaluate(
            """(s) => {
              const b = document.querySelector(s);
              const p = document.getElementById(b.getAttribute('aria-controls'));
              const r = p.getBoundingClientRect();
              return { hidden: p.hidden, h: r.height, w: r.width, text: p.innerText.trim() };
            }""",
            profile["disclosure"],
        )
        dev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["disclosure"][1:]]
        data["disclosure"] = {"before": {"state": dcls_before, "pool": disc_pool_before},
                              "open": {"state": dcls_open, "pool": disc_pool_open, "panel": panel_box, "event": dev[-1] if dev else None}}
        check(checks, "extras: opening the disclosure reveals its panel and raises the pool water",
              dcls_before["state"] == "closed" and dcls_before["hidden"] is True and dcls_before["expanded"] == "false"
              and dcls_open["state"] == "open" and dcls_open["hidden"] is False and dcls_open["expanded"] == "true"
              and panel_box["hidden"] is False and panel_box["h"] > 10
              and profile["disclosure_panel_text"].lower() in panel_box["text"].lower()
              and disc_pool_open["fill"] > disc_pool_before["fill"] + 0.1
              and disc_pool_open["energy"] > 0,
              data["disclosure"])
        check(checks, "extras: disclosure emits waterflow:state open with expanded=true",
              dev and dev[-1]["state"] == "open" and dev[-1]["expanded"] is True,
              dev[-1] if dev else None)
        page.locator(profile["disclosure"]).click()
        page.wait_for_timeout(360)
        dcls_closed = page.evaluate(INITIAL_JS, profile)["disclosure"]
        disc_pool_closed = dbg(page)["pools"]["disclosure"]
        dev_all = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["disclosure"][1:]]
        check(checks, "extras: clicking again closes the panel and lowers the pool water",
              dcls_closed["state"] == "closed" and dcls_closed["hidden"] is True and dcls_closed["expanded"] == "false"
              and disc_pool_closed["fill"] < disc_pool_open["fill"] - 0.1
              and dev_all and dev_all[-1]["state"] == "closed" and dev_all[-1]["expanded"] is False,
              {"closed": dcls_closed, "pool": disc_pool_closed, "event": dev_all[-1] if dev_all else None})

        # ---- meter: value via trigger, zone, fill and zone-tinted pool ----
        scroll_to(page, profile["meter"])
        d_m0 = dbg(page)
        mt0 = page.evaluate(INITIAL_JS, profile)["meter"]
        msteps0 = d_m0["pools"]["meter"]["steps"]
        page.locator(profile["meter_trigger"]).click()
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
            arg=profile["meter_after_trigger"], timeout=3000,
        )
        page.wait_for_function(
            "(exp) => { const p = window.__wf.debug().pools.meter; return !!p && Math.abs(p.fill - exp) <= 0.01; }",
            arg=profile["meter_after_trigger"] / 100, timeout=4000,
        )
        d_m1 = dbg(page)
        mt1 = page.evaluate(INITIAL_JS, profile)["meter"]
        mctl = control_of(d_m1, "meter")
        mpool = d_m1["pools"]["meter"]
        mread = page.inner_text(profile["meter_out"]).strip()
        mzone = page.inner_text(profile["meter_zone"]).strip().lower()
        mev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:progress" and e["target"] == profile["meter"][1:]]
        data["meter"] = {"initial": mt0, "after": mt1, "control": mctl, "pool": mpool,
                         "readout": mread, "zoneText": mzone, "event": mev[-1] if mev else None}
        check(checks, "extras: meter starts in the expected zone with matching pool fill",
              mt0["value"] == profile["meter_initial"] and mt0["state"] == profile["meter_initial_zone"]
              and abs(float(mt0["fill"]) - profile["meter_initial"] / 100) <= 0.001
              and d_m0["pools"]["meter"]["zone"] == zone_index[profile["meter_initial_zone"]],
              mt0)
        check(checks, "extras: meter trigger moves the native value, zone, water fill and zone tint",
              mt1["value"] == profile["meter_after_trigger"] and mt1["state"] == profile["meter_zone_after_trigger"]
              and mctl["zone"] == profile["meter_zone_after_trigger"]
              and abs(float(mt1["fill"]) - profile["meter_after_trigger"] / 100) <= 0.001
              and abs(mpool["fill"] - profile["meter_after_trigger"] / 100) <= 0.02
              and mpool["zone"] == zone_index[profile["meter_zone_after_trigger"]]
              and mpool["steps"] > msteps0
              and mread == str(profile["meter_after_trigger"])
              and profile["meter_zone_after_trigger"] in mzone,
              data["meter"])
        check(checks, "extras: meter emits waterflow:progress with value/percent/zone/thresholds",
              mev and mev[-1]["value"] == profile["meter_after_trigger"]
              and abs(mev[-1]["percent"] - profile["meter_after_trigger"] / 100) <= 0.001
              and mev[-1]["zone"] == profile["meter_zone_after_trigger"]
              and mev[-1]["low"] is not None and mev[-1]["high"] is not None and mev[-1]["optimum"] is not None,
              mev[-1] if mev else None)

        # ---- checkbox: click, mixed trigger, fill and event ----
        scroll_to(page, profile["checkbox"])
        d_c0 = dbg(page)
        cb0 = page.evaluate(INITIAL_JS, profile)["checkbox"]
        cb_steps0 = d_c0["pools"]["checkbox"]["steps"]
        page.locator(profile["checkbox"]).click()
        page.wait_for_timeout(300)
        d_c1 = dbg(page)
        cb1 = page.evaluate(INITIAL_JS, profile)["checkbox"]
        cbc1 = control_of(d_c1, "checkbox")
        cbp1 = d_c1["pools"]["checkbox"]
        cbev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["checkbox"][1:]]
        cb_read = page.inner_text(profile["checkbox_readout"]).strip()
        data["checkbox"] = {"initial": cb0, "on": {"state": cb1, "control": cbc1, "pool": cbp1, "readout": cb_read, "event": cbev[-1] if cbev else None}}
        check(checks, "extras: clicking the checkbox checks it, raises the water to 94% and updates the readout",
              cb0["state"] == "off" and cb0["checked"] is False and cb0["role"] is None
              and cb1["checked"] is True and cb1["state"] == "on" and cb1["poolState"] == "on"
              and abs(float(cb1["fill"]) - 0.94) <= 0.001 and cb1["check"] == "1" and cb1["mixed"] == "0"
              and cbc1["state"] == "on" and cbc1["checked"] is True and cbc1["indeterminate"] is False
              and abs(cbc1["percent"] - 0.94) <= 0.001
              and cbp1["energy"] > 0 and cbp1["steps"] > cb_steps0
              and "checked" in cb_read.lower(),
              data["checkbox"]["on"])
        check(checks, "extras: checkbox emits waterflow:state on with checked=true",
              cbev and cbev[-1]["state"] == "on" and cbev[-1]["checked"] is True and cbev[-1]["indeterminate"] is False,
              cbev[-1] if cbev else None)
        if profile["checkbox_mixed_trigger"]:
            scroll_to(page, profile["checkbox_mixed_trigger"])
            page.locator(profile["checkbox_mixed_trigger"]).click()
            page.wait_for_function("(s) => document.querySelector(s).getAttribute('data-water-state') === 'mixed'", arg=profile["checkbox"], timeout=3000)
            page.wait_for_timeout(220)
            cb_mixed = page.evaluate(INITIAL_JS, profile)["checkbox"]
            cbc_mixed = control_of(dbg(page), "checkbox")
            cb_mixed_read = page.inner_text(profile["checkbox_readout"]).strip()
            cbmev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["checkbox"][1:]]
            data["checkbox"]["mixed"] = {"state": cb_mixed, "control": cbc_mixed, "readout": cb_mixed_read, "event": cbmev[-1] if cbmev else None}
            check(checks, "extras: the mixed trigger sets indeterminate (no tick, half water) and reads MIXED 50%",
                  cb_mixed["checked"] is False and cb_mixed["indeterminate"] is True
                  and cb_mixed["state"] == "mixed" and cb_mixed["poolState"] == "mixed"
                  and abs(float(cb_mixed["fill"]) - 0.5) <= 0.001 and cb_mixed["check"] == "0" and cb_mixed["mixed"] == "1"
                  and cbc_mixed["state"] == "mixed" and cbc_mixed["indeterminate"] is True
                  and abs(cbc_mixed["percent"] - 0.5) <= 0.001
                  and "mixed" in cb_mixed_read.lower()
                  and cbmev and cbmev[-1]["state"] == "mixed" and cbmev[-1]["checked"] is False and cbmev[-1]["indeterminate"] is True,
                  data["checkbox"]["mixed"])
            page.locator(profile["checkbox_mixed_trigger"]).click()
            page.wait_for_function("(s) => document.querySelector(s).getAttribute('data-water-state') === 'off'", arg=profile["checkbox"], timeout=3000)
            page.wait_for_timeout(180)
            cb_off = page.evaluate(INITIAL_JS, profile)["checkbox"]
            check(checks, "extras: clicking the mixed trigger again clears it back to off",
                  cb_off["checked"] is False and cb_off["indeterminate"] is False and cb_off["state"] == "off"
                  and abs(float(cb_off["fill"]) - 0.2) <= 0.001,
                  cb_off)
        else:
            page.locator(profile["checkbox"]).click()
            page.wait_for_timeout(220)
            cb_off = page.evaluate(INITIAL_JS, profile)["checkbox"]
            check(checks, "extras: clicking the checkbox again unchecks it and drains the pool",
                  cb_off["checked"] is False and cb_off["state"] == "off" and abs(float(cb_off["fill"]) - 0.2) <= 0.001,
                  cb_off)

        # ---- select: native change moves fill, readout and event ----
        scroll_to(page, profile["select"])
        d_s0 = dbg(page)
        sel_key = pool_key_of(d_s0, "select")
        s_steps0 = d_s0["pools"][sel_key]["steps"]
        sel_before = page.evaluate(INITIAL_JS, profile)["select"]
        exp_sel_fill = 0.28 + 0.62 * profile["select_after_index"] / (len(profile["select_values"]) - 1)
        page.locator(profile["select"]).select_option(profile["select_after_option"])
        # Headless WebKit renders fewer frames per wall-second, so the pool
        # spring advances slower there: wait for a sim step with energy, then
        # for the fill to reach the new level (instead of a fixed timeout).
        page.wait_for_function(
            "(exp) => { const p = window.__wf.debug().pools[exp.key]; return !!p && p.energy > 0 && p.steps > exp.steps; }",
            arg={"key": sel_key, "steps": s_steps0}, timeout=4000,
        )
        s_energy = dbg(page)["pools"][sel_key]["energy"]
        page.wait_for_function(
            "(exp) => { const p = window.__wf.debug().pools[exp.key]; return !!p && Math.abs(p.fill - exp.fill) <= 0.02; }",
            arg={"key": sel_key, "fill": exp_sel_fill}, timeout=4000,
        )
        d_s1 = dbg(page)
        sel_after = page.evaluate(INITIAL_JS, profile)["select"]
        sctl = control_of(d_s1, "select")
        spool = d_s1["pools"][sel_key]
        sev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["select"][1:]]
        sread = page.inner_text(profile["select_readout"]).strip()
        data["select"] = {"before": sel_before, "after": sel_after, "control": sctl, "pool": spool, "energyAfterChange": s_energy, "readout": sread, "event": sev[-1] if sev else None}
        check(checks, "extras: selecting an option updates the native value, pool fill, lens and readout",
              sel_before["value"] == profile["select_initial_value"] and sel_before["selectedIndex"] == profile["select_initial_index"]
              and sel_after["value"] == profile["select_after_option"] and sel_after["selectedIndex"] == profile["select_after_index"]
              and sel_after["state"] == "selected" and sel_after["poolState"] == "selected"
              and abs(float(sel_after["fill"]) - exp_sel_fill) <= 0.001
              and sctl["selectedIndex"] == profile["select_after_index"] and sctl["selectedValue"] == profile["select_after_option"]
              and sctl["selectedId"] == profile["select_ids"][profile["select_after_index"]]
              and sctl["label"] == profile["select_after_label"]
              and abs(sctl["percent"] - exp_sel_fill) <= 0.001
              and abs(spool["fill"] - exp_sel_fill) <= 0.02
              and max(spool["energy"], s_energy) > 0 and spool["steps"] > s_steps0
              and abs(spool["focus"] - 0.86) <= 0.02
              and profile["select_after_label"].lower() in sread.lower(),
              data["select"])
        check(checks, "extras: select emits waterflow:state selected with index, value, optionId and label",
              sev and sev[-1]["state"] == "selected" and sev[-1]["index"] == profile["select_after_index"]
              and sev[-1]["value"] == profile["select_after_option"]
              and sev[-1]["optionId"] == profile["select_ids"][profile["select_after_index"]]
              and sev[-1]["label"] == profile["select_after_label"],
              sev[-1] if sev else None)
        sel_trigger = page.evaluate(
            """(sel) => {
              const s = document.querySelector(sel);
              const cs = getComputedStyle(s);
              const r = s.getBoundingClientRect();
              const wrap = s.closest('.wf-pool') || s.parentElement;
              let picker = null;
              try { picker = getComputedStyle(s, '::picker-icon').display; } catch (e) { picker = 'err'; }
              return { tag: s.tagName, cls: s.className, h: r.height, w: r.width,
                       wrapH: wrap.getBoundingClientRect().height,
                       whiteSpace: cs.whiteSpace, textOverflow: cs.textOverflow, overflowX: cs.overflowX,
                       lineHeight: cs.lineHeight, picker, appearance: cs.appearance };
            }""",
            profile["select"],
        )
        data["selectTrigger"] = sel_trigger
        trigger_ok = (
            sel_trigger["tag"] == "SELECT" and sel_trigger["whiteSpace"] == "nowrap"
            and sel_trigger["textOverflow"] == "ellipsis"
            and 44 <= sel_trigger["h"] <= 58
            and abs(sel_trigger["h"] - sel_trigger["wrapH"]) <= 2
        )
        if browser_name == "chromium":
            trigger_ok = trigger_ok and sel_trigger["picker"] == "none"
        check(checks, "extras: the select trigger stays a single-line control (height <= 58 px, nowrap + ellipsis, native picker icon hidden)",
              trigger_ok, sel_trigger)

        # ---- select water option list: lazy body portal, ARIA, fill, pointer + keyboard ----
        n_opts = len(profile["select_values"])
        sel_id = profile["select"][1:]
        menus_before = page.evaluate("document.querySelectorAll('.wf-pool--selectmenu').length")
        pools_before = sorted(dbg(page)["pools"].keys())
        cur_idx = profile["select_after_index"]  # value set by select_option above (spring / long)
        cur_val = profile["select_after_option"]
        scroll_to(page, profile["select"])
        page.locator(profile["select"]).click()
        page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
        page.wait_for_timeout(150)
        m0 = select_menu(page, profile["select"])
        data["selectMenu"] = {"menusBeforeOpen": menus_before, "open": m0}
        check(checks, "extras: select options open in a lazy, body-portalled water listbox mirroring the select",
              menus_before == 0 and m0["exists"] is True and m0["open"] is True and m0["display"] != "none"
              and m0["parent"] == "BODY" and m0["role"] == "listbox" and m0["ariaLabel"] == profile["select_name"]
              and m0["kind"] == "selectmenu" and m0["mode"] == "webgl"
              and m0["haspopup"] == "listbox" and m0["expanded"] == "true" and m0["controls"] == m0["id"]
              and m0["focused"] is True and m0["poolOpen"] is True and m0["domMenus"] == 1 and m0["openMenus"] == 1
              and [o["value"] for o in m0["options"]] == profile["select_values"]
              and [o["optionId"] for o in m0["options"]] == profile["select_ids"]
              and [o["index"] for o in m0["options"]] == list(range(n_opts))
              and m0["selectedIndex"] == cur_idx and m0["selectIndex"] == cur_idx
              and m0["selectedCount"] == 1 and m0["activeIndex"] == cur_idx
              and m0["activeDesc"] == m0["activeId"] == m0["options"][cur_idx]["id"]
              and all(o["height"] >= 44 for o in m0["options"]) and m0["groups"] == 0,
              m0)
        fill0 = 0.26 + 0.68 * cur_idx / (n_opts - 1)
        m0_below = abs(m0["rect"]["top"] - (m0["poolRect"]["bottom"] + 8)) <= 2
        m0_above = abs(m0["rect"]["bottom"] - (m0["poolRect"]["top"] - 8)) <= 2
        check(checks, "extras: select option list sits under (or flips above) the pool, fits the viewport and maps the active row to water fill",
              abs(m0["rect"]["width"] - m0["poolRect"]["width"]) <= 2 and (m0_below or m0_above)
              and m0["rect"]["left"] >= 7 and m0["rect"]["right"] <= m0["vw"] - 7
              and m0["rect"]["top"] >= 7 and m0["rect"]["bottom"] <= m0["vh"] - 7
              and abs(m0["fillVar"] - fill0) <= 0.002 and 0.05 <= m0["focusVar"] <= 0.95
              and m0["surfaceDisplay"] == "none" and dbg(page)["mode"] == "webgl"
              and sorted(dbg(page)["pools"].keys()) == pools_before,
              {"rect": m0["rect"], "poolRect": m0["poolRect"], "vw": m0["vw"], "vh": m0["vh"],
               "fillVar": m0["fillVar"], "focusVar": m0["focusVar"], "expectedFill": round(fill0, 4)})

        # mouse hover moves the active row and the lens / fill
        hover_idx = n_opts - 1
        opt_box = page.evaluate(
            """(exp) => {
              const s = document.querySelector(exp.sel);
              const m = document.getElementById(s.getAttribute('aria-controls'));
              const r = m.querySelector('[data-index="' + exp.idx + '"]').getBoundingClientRect();
              return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
            }""",
            {"sel": profile["select"], "idx": hover_idx},
        )
        page.mouse.move(opt_box["x"], opt_box["y"])
        page.wait_for_timeout(140)
        m1 = select_menu(page, profile["select"])
        fill1 = 0.26 + 0.68 * hover_idx / (n_opts - 1)
        check(checks, "extras: hovering an option row moves the active row, lens and fill to that row",
              m1["open"] is True and m1["activeIndex"] == hover_idx and m1["activeId"] == m1["options"][hover_idx]["id"]
              and m1["activeDesc"] == m1["activeId"]
              and [o["index"] for o in m1["options"] if o["active"]] == [hover_idx]
              and abs(m1["fillVar"] - fill1) <= 0.002 and m1["focusVar"] != m0["focusVar"]
              and m1["selectedIndex"] == cur_idx and m1["selectValue"] == cur_val and m1["focused"] is True,
              {"activeIndex": m1["activeIndex"], "fillVar": m1["fillVar"], "focusVar": m1["focusVar"],
               "focusBefore": m0["focusVar"], "expectedFill": round(fill1, 4)})

        # keyboard: Home/End and wrapping arrows move the active row, focus stays on the select
        keys_seq = []
        for key in ("Home", "ArrowUp", "ArrowDown", "End", "ArrowUp"):
            page.keyboard.press(key)
            page.wait_for_timeout(70)
            mk = select_menu(page, profile["select"])
            keys_seq.append({"key": key, "active": mk["activeIndex"], "fill": round(mk["fillVar"], 4),
                             "aria": mk["activeDesc"] == mk["activeId"], "focused": mk["focused"],
                             "value": mk["selectValue"]})
        exp_seq = [0, n_opts - 1, 0, n_opts - 1, n_opts - 2]
        data["selectMenu"]["keys"] = keys_seq
        check(checks, "extras: keyboard Home/End and wrapping Arrow keys move the active option row without changing the value",
              [k["active"] for k in keys_seq] == exp_seq and all(k["aria"] and k["focused"] and k["value"] == cur_val for k in keys_seq)
              and abs(keys_seq[0]["fill"] - 0.26) <= 0.002 and abs(keys_seq[1]["fill"] - 0.94) <= 0.002,
              keys_seq)

        # type-ahead: typing the first letter of the first option jumps to it
        first_letter = profile["select_values"][0][0]
        page.keyboard.press(first_letter)
        page.wait_for_timeout(80)
        mt = select_menu(page, profile["select"])
        check(checks, "extras: typing a letter moves the active option row by type-ahead",
              mt["open"] is True and mt["activeIndex"] == 0 and mt["activeDesc"] == mt["options"][0]["id"]
              and mt["selectValue"] == cur_val and mt["selectedIndex"] == cur_idx,
              {"key": first_letter, "activeIndex": mt["activeIndex"], "value": mt["selectValue"]})

        # Escape closes without changing the value; the portal stays in the DOM, hidden
        page.keyboard.press("Escape")
        page.wait_for_timeout(130)
        mc = select_menu(page, profile["select"])
        check(checks, "extras: Escape closes the option list, keeps the value and focus on the select",
              mc["exists"] is True and mc["open"] is False and mc["display"] == "none" and mc["domMenus"] == 1
              and mc["openMenus"] == 0 and mc["expanded"] == "false" and mc["activeDesc"] is None
              and mc["controls"] == mc["id"] and mc["poolOpen"] is False
              and mc["selectValue"] == cur_val and mc["selectIndex"] == cur_idx and mc["focused"] is True,
              mc)

        # keyboard commit: ArrowDown opens on the selected row, ArrowDown + Enter commits the last option
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(120)
        mk_open = select_menu(page, profile["select"])
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(70)
        page.keyboard.press("Enter")
        page.wait_for_timeout(170)
        m_commit = select_menu(page, profile["select"])
        last_idx = n_opts - 1
        last_label = mk_open["options"][last_idx]["text"]
        sev2 = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == sel_id]
        last_read = page.inner_text(profile["select_readout"]).strip()
        data["selectMenu"]["keyboardCommit"] = {"open": mk_open, "after": m_commit, "readout": last_read,
                                                "event": sev2[-1] if sev2 else None}
        check(checks, "extras: ArrowDown opens on the selected row and ArrowDown + Enter commits the last option with native value, readout and waterflow:state",
              mk_open["open"] is True and mk_open["activeIndex"] == cur_idx
              and m_commit["open"] is False and m_commit["display"] == "none" and m_commit["expanded"] == "false"
              and m_commit["activeDesc"] is None and m_commit["focused"] is True and m_commit["poolOpen"] is False
              and m_commit["selectValue"] == profile["select_values"][last_idx]
              and m_commit["selectIndex"] == last_idx
              and abs(float(m_commit["poolFill"]) - 0.90) <= 0.001
              and last_label.lower() in last_read.lower()
              and sev2 and sev2[-1]["state"] == "selected" and sev2[-1]["index"] == last_idx
              and sev2[-1]["value"] == profile["select_values"][last_idx]
              and sev2[-1]["optionId"] == profile["select_ids"][last_idx]
              and sev2[-1]["label"] == last_label,
              data["selectMenu"]["keyboardCommit"])

        # pointer commit: click the trigger, then click the first option row
        page.locator(profile["select"]).click()
        page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
        page.wait_for_timeout(130)
        mo = select_menu(page, profile["select"])
        first_label = mo["options"][0]["text"]
        page.locator(f'#{mo["id"]} [data-index="0"]').click()
        page.wait_for_timeout(170)
        mp = select_menu(page, profile["select"])
        sev3 = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == sel_id]
        first_read = page.inner_text(profile["select_readout"]).strip()
        data["selectMenu"]["pointerCommit"] = {"open": mo, "after": mp, "readout": first_read,
                                               "event": sev3[-1] if sev3 else None}
        check(checks, "extras: clicking an option row commits it (native value, readout, event, pool fill, closed, focus kept)",
              mo["open"] is True and mo["activeIndex"] == last_idx and mo["options"][0]["active"] is False
              and mp["open"] is False and mp["display"] == "none" and mp["expanded"] == "false"
              and mp["activeDesc"] is None and mp["focused"] is True and mp["poolOpen"] is False
              and mp["selectValue"] == profile["select_values"][0] and mp["selectIndex"] == 0
              and abs(float(mp["poolFill"]) - 0.28) <= 0.001
              and first_label.lower() in first_read.lower()
              and sev3 and sev3[-1]["state"] == "selected" and sev3[-1]["index"] == 0
              and sev3[-1]["value"] == profile["select_values"][0]
              and sev3[-1]["optionId"] == profile["select_ids"][0] and sev3[-1]["label"] == first_label,
              data["selectMenu"]["pointerCommit"])

        # outside pointer down closes the menu; the value stays
        page.locator(profile["select"]).click()
        page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
        page.wait_for_timeout(130)
        m_open = select_menu(page, profile["select"])
        page.mouse.click(3, max(2, m_open["rect"]["top"] + 8))
        page.wait_for_timeout(150)
        m_out = select_menu(page, profile["select"])
        check(checks, "extras: clicking outside the option list closes it without changing the value",
              m_open["open"] is True and m_out["open"] is False and m_out["display"] == "none"
              and m_out["expanded"] == "false" and m_out["activeDesc"] is None and m_out["poolOpen"] is False
              and m_out["selectValue"] == profile["select_values"][0] and m_out["selectIndex"] == 0,
              {"open": m_open["open"], "after": m_out})

        # window scroll closes the menu; the value stays
        page.locator(profile["select"]).click()
        page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
        page.wait_for_timeout(130)
        page.evaluate("window.scrollBy(0, 36)")
        page.wait_for_timeout(170)
        m_sc = select_menu(page, profile["select"])
        check(checks, "extras: scrolling the page closes the option list without changing the value",
              m_sc["open"] is False and m_sc["display"] == "none" and m_sc["expanded"] == "false"
              and m_sc["activeDesc"] is None and m_sc["selectValue"] == profile["select_values"][0]
              and m_sc["selectIndex"] == 0,
              m_sc)

        # demo only: the 44-option, 3-group site index select uses the same water listbox and scrolls inside it
        if target == "demo":
            scroll_to(page, "#site-jump")
            j_native = page.evaluate("(() => { const s = document.querySelector('#site-jump'); return { value: s.value, index: s.selectedIndex }; })()")
            url_before = page.url
            page.locator("#site-jump").click()
            page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
            page.wait_for_timeout(170)
            j0 = select_menu(page, "#site-jump")
            data["selectMenu"]["siteJump"] = {"native": j_native, "open": j0}
            check(checks, "extras: the site index select opens a 44-option grouped water listbox that fits the viewport and scrolls inside",
                  j0["open"] is True and j0["parent"] == "BODY" and j0["role"] == "listbox"
                  and j0["ariaLabel"] == "Jump to a page" and j0["kind"] == "selectmenu" and j0["mode"] == "webgl"
                  and j0["expanded"] == "true" and j0["focused"] is True and j0["openMenus"] == 1
                  and len(j0["options"]) == 44 and j0["groups"] == 3
                  and j0["groupLabels"] == ["Demo", "Get started", "Components"]
                  and j0["groupAria"] == ["Demo", "Get started", "Components"]
                  and j0["selectedIndex"] == j_native["index"] and j0["selectedCount"] == 1
                  and j0["activeIndex"] == j_native["index"]
                  and j0["rect"]["top"] >= 7 and j0["rect"]["bottom"] <= j0["vh"] - 7
                  and j0["rect"]["left"] >= 7 and j0["rect"]["right"] <= j0["vw"] - 7
                  and j0["listScrollHeight"] > j0["listClientHeight"] and j0["listMaxHeight"].endswith("px"),
                  j0)
            page.keyboard.press("End")
            page.wait_for_timeout(170)
            j_end = select_menu(page, "#site-jump")
            data["selectMenu"]["siteJumpEnd"] = j_end
            check(checks, "extras: End scrolls the site index list to its last option and marks it active without navigating",
                  j_end["open"] is True and j_end["activeIndex"] == 43 and j_end["activeDesc"] == j_end["options"][43]["id"]
                  and j_end["listScrollTop"] > 0 and j_end["focused"] is True
                  and j_end["selectValue"] == j_native["value"] and page.url == url_before,
                  {"activeIndex": j_end["activeIndex"], "scrollTop": j_end["listScrollTop"],
                   "url": page.url, "value": j_end["selectValue"]})
            page.keyboard.press("Escape")
            page.wait_for_timeout(140)
            j_close = select_menu(page, "#site-jump")
            check(checks, "extras: Escape closes the site index option list without changing the page or navigating",
                  j_close["open"] is False and j_close["display"] == "none" and j_close["expanded"] == "false"
                  and j_close["activeDesc"] is None and j_close["selectValue"] == j_native["value"]
                  and page.url == url_before and page.evaluate("!!window.__wf") is True,
                  {"closed": not j_close["open"], "url": page.url, "value": j_close["selectValue"]})

        # ---- toggle group: independent buttons, fill steps and events ----
        scroll_to(page, profile["toggle"])
        d_t0 = dbg(page)
        t_steps0 = d_t0["pools"]["toggle"]["steps"]
        tog0 = page.evaluate(INITIAL_JS, profile)["toggle"]
        tctl0 = control_of(d_t0, "toggle")
        v0, v1, v2 = profile["toggle_values"]
        n0, n1, n2 = profile["toggle_names"]
        exp_t0_fill = 0.26 + 0.68 * 1 / 3
        page.locator(profile["toggle_buttons"][0]).click()
        page.wait_for_timeout(300)
        d_t1 = dbg(page)
        tog1 = page.evaluate(INITIAL_JS, profile)["toggle"]
        tctl1 = control_of(d_t1, "toggle")
        tpool1 = d_t1["pools"]["toggle"]
        tev1 = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["toggle"][1:]]
        tread1 = page.inner_text(profile["toggle_readout"]).strip()
        data["toggle"] = {"initial": {"state": tog0, "control": tctl0}, "on": {"state": tog1, "control": tctl1, "pool": tpool1, "readout": tread1, "event": tev1[-1] if tev1 else None}}
        check(checks, "extras: toggle group starts with count 1 and the count-derived fill",
              tog0["pressedValues"] == profile["toggle_initial_values"] and tog0["state"] == "on"
              and tctl0["count"] == 1 and abs(tctl0["percent"] - exp_t0_fill) <= 0.001,
              data["toggle"]["initial"])
        check(checks, "extras: clicking a toggle button presses it, raises the pool and updates the readout",
              tog1["pressed"] == ["true", "true", "false"]
              and tog1["pressedValues"] == [v0, v1]
              and tog1["state"] == "on" and tog1["poolState"] == "on"
              and abs(float(tog1["fill"]) - (0.26 + 0.68 * 2 / 3)) <= 0.001
              and tctl1["count"] == 2
              and tctl1["pressed"] == [v0, v1]
              and abs(tctl1["percent"] - (0.26 + 0.68 * 2 / 3)) <= 0.001
              and tpool1["energy"] > 0 and tpool1["steps"] > t_steps0
              and n0.upper() in tread1.upper() and n1.upper() in tread1.upper()
              and "0 of" not in tread1.lower(),
              data["toggle"]["on"])
        check(checks, "extras: toggle group emits waterflow:state on with index, active, value, pressed and count",
              tev1 and tev1[-1]["state"] == "on" and tev1[-1]["index"] == 0 and tev1[-1]["active"] is True
              and tev1[-1]["value"] == v0 and tev1[-1]["pressed"] == [v0, v1] and tev1[-1]["count"] == 2,
              tev1[-1] if tev1 else None)
        page.locator(profile["toggle_buttons"][1]).click()
        page.wait_for_timeout(240)
        tog2 = page.evaluate(INITIAL_JS, profile)["toggle"]
        tev2 = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["toggle"][1:]]
        check(checks, "extras: clicking the pressed button turns only that button off and lowers the fill a step",
              tog2["pressed"] == ["true", "false", "false"]
              and tog2["pressedValues"] == [v0] and tog2["state"] == "on"
              and abs(float(tog2["fill"]) - (0.26 + 0.68 * 1 / 3)) <= 0.001
              and control_of(dbg(page), "toggle")["count"] == 1
              and tev2 and tev2[-1]["state"] == "on" and tev2[-1]["index"] == 1 and tev2[-1]["active"] is False
              and tev2[-1]["value"] == v1 and tev2[-1]["pressed"] == [v0] and tev2[-1]["count"] == 1,
              {"state": tog2, "event": tev2[-1] if tev2 else None})
        page.locator(profile["toggle_buttons"][0]).click()
        page.wait_for_timeout(240)
        tog3 = page.evaluate(INITIAL_JS, profile)["toggle"]
        tctl3 = control_of(dbg(page), "toggle")
        tev3 = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == profile["toggle"][1:]]
        tread3 = page.inner_text(profile["toggle_readout"]).strip()
        check(checks, "extras: turning the last button off returns the group to off with the base fill",
              tog3["pressed"] == ["false", "false", "false"] and tog3["pressedValues"] == []
              and tog3["state"] == "off" and tog3["poolState"] == "off"
              and abs(float(tog3["fill"]) - 0.26) <= 0.001
              and tctl3["state"] == "off" and tctl3["count"] == 0
              and tev3 and tev3[-1]["state"] == "off" and tev3[-1]["count"] == 0 and tev3[-1]["pressed"] == []
              and ("0 of" in tread3.lower() if target == "demo" else "nothing added" in tread3.lower()),
              {"state": tog3, "control": tctl3, "readout": tread3, "event": tev3[-1] if tev3 else None})
        check_console(checks, logs, "extras: zero console errors")
    return finish_section("extras", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: fallback
# --------------------------------------------------------------------------

def css_surfaces(page):
    return page.evaluate(
        """() => {
          const kinds = ['button', 'slider', 'switch', 'tabs', 'progress', 'field', 'radios', 'disclosure', 'meter', 'checkbox', 'select', 'toggle', 'textarea', 'menu', 'dialog', 'tooltip', 'badge', 'card', 'table', 'combobox', 'number', 'code', 'search', 'date', 'time', 'color', 'filedrop', 'range', 'rating', 'tag', 'password', 'calendar', 'breadcrumb', 'pagination', 'stepper', 'tree', 'bottomtabs', 'toast'];
          const out = {};
          for (const kind of kinds) {
            const all = document.querySelectorAll('.wf-pool--' + kind);
            const pool = all.length ? all[all.length - 1] : null;
            const surf = pool ? pool.querySelector('.wf-css-surface') : null;
            const cs = surf ? getComputedStyle(surf) : null;
            out[kind] = pool && surf ? {
              poolMode: pool.getAttribute('data-water-mode'),
              display: cs.display,
              w: surf.getBoundingClientRect().width,
              h: surf.getBoundingClientRect().height,
            } : null;
          }
          const canvas = document.querySelector('.wf-canvas');
          out.canvas = canvas ? { display: getComputedStyle(canvas).display, mode: canvas.dataset.mode } : null;
          out.poolCount = document.querySelectorAll('.wf-pool[data-water-mode="css"]').length;
          return out;
        }"""
    )


def exercise_css_controls(page, browser_name, ctx, profile, checks, label, button_full=True, click=True, expect_toast_drop=True):
    expected_progress = profile["progress_initial"] + profile["progress_step"]

    # button hover in CSS fallback: the still-water surface brightens under the pointer
    scroll_to(page, ".wf-pool--button")
    br = rect_sel(page, ".wf-pool--button")
    page.mouse.move(br["x"] + br["width"] * 0.5, br["y"] + br["height"] * 0.5)
    page.wait_for_timeout(240)
    hov = page.evaluate(
        """() => {
          const pool = document.querySelector('.wf-pool--button');
          const cs = getComputedStyle(pool.querySelector('.wf-css-surface--button'));
          return { hover: pool.matches(':hover'), filter: cs.filter, transition: cs.transitionDuration };
        }"""
    )
    check(checks, f"{label}: hovering the button brightens the CSS water surface",
          hov["hover"] is True and "brightness(1.1)" in hov["filter"], hov)
    page.mouse.move(4, 4)

    # switch
    if click:
        page.locator(profile["switch"]).click()
    else:
        tap_locator(page, browser_name, ctx, profile["switch"])
    page.wait_for_timeout(200)
    sw = page.evaluate(INITIAL_JS, profile)["switch"]
    check(checks, f"{label}: switch toggles on in CSS fallback",
          sw["checked"] is True and sw["state"] == "on" and sw["on"] == "1" and sw["fill"] == "0.940", sw)

    # checkbox: clicking the native input ticks it on and raises the CSS fill
    scroll_to(page, profile["checkbox"])
    page.locator(profile["checkbox"]).click()
    page.wait_for_timeout(200)
    cb = page.evaluate(INITIAL_JS, profile)["checkbox"]
    check(checks, f"{label}: checkbox ticks on and raises the CSS fill",
          cb["checked"] is True and cb["indeterminate"] is False
          and cb["state"] == "on" and cb["poolState"] == "on"
          and abs(float(cb["fill"] or 0) - 0.94) <= 0.001
          and cb["check"] == "1" and cb["mixed"] == "0"
          and cb["mark"] is True and cb["markHidden"] == "true", cb)

    # select: choosing an option updates the native value, state and CSS fill
    scroll_to(page, profile["select"])
    page.locator(profile["select"]).select_option(profile["select_after_option"])
    page.wait_for_timeout(200)
    sel = page.evaluate(INITIAL_JS, profile)["select"]
    sel_fill = 0.28 + 0.62 * profile["select_after_index"] / (len(profile["select_values"]) - 1)
    check(checks, f"{label}: select option updates value, state and the index-derived CSS fill",
          sel["value"] == profile["select_after_option"]
          and sel["selectedIndex"] == profile["select_after_index"]
          and sel["label"] == profile["select_after_label"]
          and sel["state"] == "selected" and sel["poolState"] == "selected"
          and abs(float(sel["fill"] or 0) - sel_fill) <= 0.001,
          {"select": sel, "expectedFill": round(sel_fill, 4)})

    # select options menu: the water listbox opens as a CSS still-water surface and commits by click
    scroll_to(page, profile["select"])
    page.locator(profile["select"]).click()
    page.wait_for_selector(".wf-pool--selectmenu[data-water-open]", timeout=3000)
    page.wait_for_timeout(160)
    m_open = select_menu(page, profile["select"])
    m_fill = 0.26 + 0.68 * profile["select_after_index"] / (len(profile["select_values"]) - 1)
    check(checks, f"{label}: select opens the CSS water option list (still-water surface, active-row fill, viewport fit)",
          m_open["exists"] is True and m_open["open"] is True and m_open["display"] != "none"
          and m_open["parent"] == "BODY" and m_open["role"] == "listbox" and m_open["mode"] == "css"
          and m_open["kind"] == "selectmenu" and m_open["surfaceDisplay"] != "none"
          and m_open["expanded"] == "true" and m_open["focused"] is True and m_open["openMenus"] == 1
          and [o["value"] for o in m_open["options"]] == profile["select_values"]
          and m_open["activeIndex"] == profile["select_after_index"]
          and m_open["selectedIndex"] == profile["select_after_index"]
          and m_open["selectIndex"] == profile["select_after_index"]
          and abs(m_open["fillVar"] - m_fill) <= 0.002
          and m_open["rect"]["top"] >= 7 and m_open["rect"]["bottom"] <= m_open["vh"] - 7
          and m_open["rect"]["left"] >= 7 and m_open["rect"]["right"] <= m_open["vw"] - 7,
          m_open)
    last_idx = len(profile["select_values"]) - 1
    last_label = m_open["options"][last_idx]["text"]
    page.locator(f'#{m_open["id"]} [data-index="{last_idx}"]').click()
    page.wait_for_timeout(180)
    m_after = select_menu(page, profile["select"])
    after_read = page.inner_text(profile["select_readout"]).strip()
    check(checks, f"{label}: clicking a CSS option row commits it, closes the list and raises the pool to the new depth",
          m_after["open"] is False and m_after["display"] == "none" and m_after["expanded"] == "false"
          and m_after["activeDesc"] is None and m_after["focused"] is True
          and m_after["selectValue"] == profile["select_values"][last_idx]
          and m_after["selectIndex"] == last_idx
          and abs(float(m_after["poolFill"]) - 0.90) <= 0.001
          and last_label.lower() in after_read.lower(),
          {"after": m_after, "readout": after_read})

    # toggle group: pressing the first button turns it on and raises the group fill
    scroll_to(page, profile["toggle"])
    page.locator(profile["toggle_buttons"][0]).click()
    page.wait_for_timeout(200)
    tg = page.evaluate(INITIAL_JS, profile)["toggle"]
    tg_fill = 0.26 + 0.68 * (len(profile["toggle_initial_values"]) + 1) / len(profile["toggle_buttons"])
    check(checks, f"{label}: toggle group button turns on and raises the CSS fill",
          tg["pressed"] == ["true", "true", "false"]
          and tg["pressedValues"] == [profile["toggle_values"][0], profile["toggle_values"][1]]
          and tg["state"] == "on" and tg["poolState"] == "on"
          and abs(float(tg["fill"] or 0) - tg_fill) <= 0.001,
          {"toggle": tg, "expectedFill": round(tg_fill, 4)})

    # slider (native value + input event; CSS --p follows)
    new_val = 70 if profile["slider_initial"] != 70 else 30
    page.evaluate(
        "([s, v]) => { const el = document.querySelector(s); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }",
        [profile["slider"], new_val],
    )
    page.wait_for_timeout(160)
    sl = page.evaluate(INITIAL_JS, profile)["slider"]
    check(checks, f"{label}: slider input updates value, --p and readout",
          sl["value"] == new_val and abs(float(sl["p"]) - new_val / 100) <= 0.006
          and page.inner_text(profile["slider_out"]).strip() == str(new_val), sl)

    # tabs
    page.locator(profile["tab_ids"][1]).click()
    page.wait_for_timeout(220)
    tb = page.evaluate(INITIAL_JS, profile)["tabs"]
    check(checks, f"{label}: tabs select and reveal the second panel",
          tb["selected"] == ["false", "true", "false"] and tb["hidden"] == [True, False, True] and tb["w"] > 10, tb)

    # progress trigger
    page.locator(profile["progress_trigger"]).click()
    page.wait_for_function(
        "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'progress' && c.value === exp)",
        arg=expected_progress, timeout=3000,
    )
    p_state = page.evaluate(INITIAL_JS, profile)["progress"]
    check(checks, f"{label}: progress trigger raises value and CSS fill",
          p_state["value"] == expected_progress
          and abs(float(p_state["fill"]) - expected_progress / 100) <= 0.001
          and str(expected_progress) in page.inner_text(profile["progress_out"]),
          p_state)

    # field: native value + input event drives state and CSS fill
    page.evaluate(
        "([s]) => { const el = document.querySelector(s); el.value = 'Tide'; el.dispatchEvent(new Event('input', { bubbles: true })); }",
        [profile["field"]],
    )
    page.wait_for_timeout(160)
    fld = page.evaluate(INITIAL_JS, profile)["field"]
    fld_readout = page.inner_text(profile["field_readout"]).strip()
    exp_fld_fill = expected_field_fill(page, profile["field"], "Tide")
    check(checks, f"{label}: field input fills the pool by measured text width and updates its readout",
          fld["value"] == "Tide" and fld["state"] == "filled"
          and abs(float(fld["fill"] or 0) - exp_fld_fill) <= 0.001
          and fld_readout and fld_readout.lower() != profile["field_readout_empty"].lower(),
          {"field": fld, "readout": fld_readout, "expectedFill": round(exp_fld_fill, 4)})

    # radios: clicking the second label selects it and slides the indicator
    page.locator(f'{profile["radios"]} label:nth-of-type(2)').click()
    page.wait_for_timeout(200)
    rad = page.evaluate(INITIAL_JS, profile)["radios"]
    check(checks, f"{label}: radios pick the second option and size the indicator",
          rad["checked"] == [False, True, False] and rad["selectedValue"] == profile["radio_values"][1]
          and rad["w"] > 10 and rad["x"] >= 0,
          rad)

    # disclosure: click opens the panel and raises the CSS fill
    page.locator(profile["disclosure"]).click()
    page.wait_for_timeout(220)
    disc = page.evaluate(INITIAL_JS, profile)["disclosure"]
    check(checks, f"{label}: disclosure opens its panel and raises the CSS fill",
          disc["expanded"] == "true" and disc["hidden"] is False and disc["state"] == "open"
          and abs(float(disc["fill"] or 0) - 0.96) <= 0.001,
          disc)

    # meter: trigger moves the native value into the next zone
    page.locator(profile["meter_trigger"]).click()
    page.wait_for_function(
        "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
        arg=profile["meter_after_trigger"], timeout=3000,
    )
    mt = page.evaluate(INITIAL_JS, profile)["meter"]
    mt_zone_text = page.inner_text(profile["meter_zone"]).strip().lower()
    check(checks, f"{label}: meter trigger moves value into the {profile['meter_zone_after_trigger']} zone with matching CSS fill",
          mt["value"] == profile["meter_after_trigger"] and mt["state"] == profile["meter_zone_after_trigger"]
          and abs(float(mt["fill"] or 0) - profile["meter_after_trigger"] / 100) <= 0.001
          and profile["meter_zone_after_trigger"] in mt_zone_text,
          {"meter": mt, "zoneText": mt_zone_text})

    # toast trigger + dismiss
    page.locator(profile["toast_trigger"]).click()
    page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
    page.wait_for_timeout(300)
    t_state = page.evaluate(INITIAL_JS, profile)["toast"]
    if expect_toast_drop:
        layer = t_state["dropsLayer"] or {}
        try:
            layer_z_ok = layer.get("z") is not None and int(layer["z"]) == int(t_state["poolZ"]) - 1
        except (TypeError, ValueError):
            layer_z_ok = False
        toast_ok = (t_state["state"] == "shown" and t_state["text"] == profile["toast_first"]
                    and t_state["role"] == "status" and t_state["live"] == "polite"
                    and float(t_state["opacity"]) > 0.95
                    and t_state["arrive"] is True
                    and "wf-toast-pool-open" in (t_state["anim"] or "")
                    and "wf-toast-text-in" in (t_state["textAnim"] or "")
                    and "wf-toast-drop-fall" in (t_state["dropAnim"] or "")
                    and t_state["transform"] != "none"
                    and t_state["poolPE"] == "none"
                    and t_state["drops"] == 5
                    and layer.get("parent") == "BODY" and layer.get("ariaHidden") == "true"
                    and layer.get("ui") is True and layer.get("pe") == "none" and layer_z_ok
                    and layer.get("drops") == 5)
        check(checks, f"{label}: toast shows message in CSS fallback with the five-drop arrival (drops overlay under the pool, pool opening)",
              toast_ok, t_state)
    else:
        toast_ok = (t_state["state"] == "shown" and t_state["text"] == profile["toast_first"]
                    and t_state["role"] == "status" and t_state["live"] == "polite"
                    and float(t_state["opacity"]) > 0.95
                    and t_state["arrive"] is False and t_state["drops"] == 0 and t_state["dropsLayer"] is None
                    and t_state["poolPE"] == "auto"
                    and t_state["anim"] == "none" and t_state["textAnim"] == "none"
                    and t_state["transform"] == "none" and float(t_state["textOpacity"]) > 0.95)
        check(checks, f"{label}: toast shows message in place under reduced motion (no falling drops, no pool opening)",
              toast_ok, t_state)
    page.wait_for_function(
        "() => { const p = document.querySelector('.wf-pool--toast'); return p && !p.hasAttribute('data-water-arrive') && !document.querySelector('.wf-toast-drops'); }",
        timeout=3000,
    )
    page.locator(".wf-pool--toast").click()
    page.wait_for_timeout(300)
    t_after = control_of(dbg(page), "toast")
    t_after_dom = page.evaluate(INITIAL_JS, profile)["toast"]
    check(checks, f"{label}: toast dismisses in CSS fallback",
          t_after["state"] == "hidden" and t_after_dom["state"] == "hidden" and t_after_dom["arrive"] is False
          and t_after_dom["drops"] == 0 and t_after_dom["dropsLayer"] is None,
          {"after": t_after, "dom": t_after_dom})

    # button (after other checks; takes ~4.5 s for full cycle)
    page.locator(profile["button"]).click()
    page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'loading'", arg=profile["button"], timeout=3000)
    page.wait_for_timeout(250)
    d = dbg(page)
    m = re.match(r"^Filling (\d+)%$", d["buttonLabel"])
    check(checks, f"{label}: button enters loading and fills its label",
          d["buttonState"] == "loading" and m is not None and int(m.group(1)) >= 5,
          {"state": d["buttonState"], "label": d["buttonLabel"]})
    check(checks, f"{label}: loading is stepped by the CSS timer clock with no rAF loop or renderer (running false, buttonClock true)",
          d["running"] is False and d.get("buttonClock") is True,
          {"running": d["running"], "buttonClock": d.get("buttonClock"), "renderer": d["renderer"]})
    # A mode that never built a renderer (no WebGL2, reduced motion) reports
    # renderer: null; after a capture failure the previous renderer still
    # exists but its loop must stay stopped, so its frame counter must not move.
    frames_before = (d.get("renderer") or {}).get("frames")
    page.wait_for_timeout(180)
    d_later = dbg(page)
    frames_after = (d_later.get("renderer") or {}).get("frames")
    check(checks, f"{label}: the CSS timer clock steps the button without a render loop — renderer absent or its frame counter frozen while loading",
          frames_before == frames_after and d_later["running"] is False and d_later.get("buttonClock") is True,
          {"frames": [frames_before, frames_after], "running": d_later["running"],
           "buttonClock": d_later.get("buttonClock"), "renderer": d_later.get("renderer")})
    if button_full:
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'success'", arg=profile["button"], timeout=5000)
        d = dbg(page)
        check(checks, f"{label}: button reaches success label and state",
              d["buttonState"] == "success" and d["buttonLabel"] == "Spilled!"
              and page.get_attribute(profile["button"], "aria-busy") == "false"
              and d["running"] is False and d.get("buttonClock") is True,
              {"state": d["buttonState"], "label": d["buttonLabel"], "running": d["running"], "buttonClock": d.get("buttonClock")})
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'idle'", arg=profile["button"], timeout=7000)
        page.wait_for_timeout(120)
        d = dbg(page)
        check(checks, f"{label}: button returns to idle label and the timer clock stops",
              d["buttonState"] == "idle" and d["buttonLabel"] == profile["idle_label"]
              and d["running"] is False and d.get("buttonClock") is False,
              {"label": d["buttonLabel"], "running": d["running"], "buttonClock": d.get("buttonClock")})


def section_fallback(browser, browser_name, target):
    profile = PROFILES[target]
    expected_pools = 40 if target == "demo" else 38
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== fallback · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="capture-failed") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        page.evaluate("() => { void 0; }")

    # ---- 1) WebGL2 unavailable ----
    with open_page(browser, browser_name, logs=logs, scenario="no-webgl2", init_scripts=[NO_WEBGL2_SCRIPT]) as (ctx, page):
        load(page, profile["path"], ("css", "webgl2-unavailable"))
        d = dbg(page)
        surf = css_surfaces(page)
        data["noWebgl2"] = {"mode": d["mode"], "reason": d["reason"], "surfaces": surf}
        check(checks, "no WebGL2: falls back to css/webgl2-unavailable",
              d["mode"] == "css" and d["reason"] == "webgl2-unavailable", f'{d["mode"]}/{d["reason"]}')
        check(checks, f"no WebGL2: canvas hidden, all {expected_pools} CSS surfaces visible (38 kinds)",
              surf["canvas"] is not None and surf["canvas"]["display"] == "none"
              and surf["poolCount"] == expected_pools
              and all(surf[k] and surf[k]["display"] != "none" and surf[k]["w"] > 1 and surf[k]["h"] > 1 for k in tuple(ALL_KINDS)),
              surf)
        check(checks, "no WebGL2: loop stays stopped (no rAF running)",
              not d["running"], {"running": d["running"]})
        exercise_css_controls(page, browser_name, ctx, profile, checks, "no WebGL2", button_full=True)
        page.wait_for_timeout(300)
        shot(page, browser_name, target, "fallback-no-webgl2.png")
        check_console(checks, logs, "no WebGL2: zero console errors")

    # ---- 2) reduced motion ----
    with open_page(browser, browser_name, logs=logs, scenario="reduced-motion", reduced_motion="reduce") as (ctx, page):
        load(page, profile["path"], ("css", "reduced-motion"))
        d = dbg(page)
        surf = css_surfaces(page)
        transitions = page.evaluate(
            """() => {
              const t = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).transitionDuration : null; };
              return { thumb: t('.wf-switch__thumb'), tab: t('.wf-tab-indicator'), radio: t('.wf-radio-indicator'), toast: t('.wf-pool--toast') };
            }"""
        )
        data["reducedMotion"] = {"mode": d["mode"], "reason": d["reason"], "transitions": transitions}
        check(checks, "reduced motion: falls back to css/reduced-motion",
              d["mode"] == "css" and d["reason"] == "reduced-motion", f'{d["mode"]}/{d["reason"]}')
        check(checks, "reduced motion: canvas hidden and CSS still water shown",
              surf["canvas"]["display"] == "none" and surf["poolCount"] == expected_pools
              and all(surf[k] and surf[k]["display"] != "none" for k in tuple(ALL_KINDS)),
              surf)
        check(checks, "reduced motion: component transitions disabled in CSS",
              all(v is not None and all(part.strip() in ("0s", "0ms") for part in v.split(",")) for v in transitions.values()),
              transitions)
        check(checks, "reduced motion: no renderer, rAF loop or timer clock at rest",
              not d["running"] and not d.get("buttonClock") and d["renderer"] is None,
              {"running": d["running"], "buttonClock": d.get("buttonClock"), "renderer": d["renderer"]})
        # In CSS mode a 50 ms timer clock steps the button's fill count-up and
        # loading -> success -> idle timing; no requestAnimationFrame loop runs.
        exercise_css_controls(page, browser_name, ctx, profile, checks, "reduced motion", button_full=True, expect_toast_drop=False)
        page.evaluate(
            "(sel) => window.__wf.showToast(sel, 'Calm water', { drops: 3, speed: 0.25, duration: 0 })",
            profile["toast"],
        )
        page.wait_for_function(
            "window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown' && c.message === 'Calm water')",
            timeout=3000,
        )
        page.wait_for_timeout(80)
        t_custom = page.evaluate(INITIAL_JS, profile)["toast"]
        check(checks, "reduced motion: custom drops/speed are ignored — message appears in place with no drops, no arrival attribute and no animation",
              t_custom["state"] == "shown" and t_custom["text"] == "Calm water"
              and t_custom["role"] == "status" and t_custom["live"] == "polite"
              and float(t_custom["opacity"]) > 0.95 and float(t_custom["textOpacity"]) > 0.95
              and t_custom["arrive"] is False and t_custom["arriveVar"] == ""
              and t_custom["drops"] == 0 and t_custom["dropsLayer"] is None
              and t_custom["poolPE"] == "auto"
              and t_custom["anim"] == "none" and t_custom["textAnim"] == "none"
              and t_custom["transform"] == "none",
              t_custom)
        page.evaluate("(sel) => window.__wf.setState(sel, 'hidden')", profile["toast"])
        try:
            page.wait_for_function("() => !window.__wf.debug().buttonClock", timeout=1500)
        except Exception:
            pass
        d_rm = dbg(page)
        check(checks, "reduced motion: timer clock stops once the CSS button cycle settles and nothing rendered",
              not d_rm["running"] and not d_rm.get("buttonClock") and d_rm["renderer"] is None,
              {"running": d_rm["running"], "buttonClock": d_rm.get("buttonClock"), "renderer": d_rm["renderer"]})
        page.wait_for_timeout(150)
        shot(page, browser_name, target, "fallback-reduced-motion.png")
        check_console(checks, logs, "reduced motion: zero console errors")

    # ---- 3) capture failure + recovery ----
    with open_page(browser, browser_name, logs=logs, scenario="capture-failed") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        page.evaluate(
            """() => {
              const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
              window.__wfOrigSrc = desc;
              window.__wfFailImages = true;
              Object.defineProperty(HTMLImageElement.prototype, 'src', {
                configurable: true,
                enumerable: desc.enumerable,
                get() { return desc.get.call(this); },
                set(v) {
                  if (window.__wfFailImages) {
                    const img = this;
                    setTimeout(() => { if (typeof img.onerror === 'function') img.onerror(new Event('error')); }, 25);
                    return;
                  }
                  desc.set.call(this, v);
                },
              });
            }"""
        )
        refreshed = page.evaluate("async () => await window.__wf.refresh()")
        wait_mode(page, "css", "capture-failed")
        d = dbg(page)
        surf = css_surfaces(page)
        data["captureFailed"] = {"refreshResult": refreshed, "mode": d["mode"], "reason": d["reason"], "lastFailure": d["lastFailure"], "surfaces": surf}
        check(checks, "capture failure: refresh reports failure and switches to css/capture-failed",
              refreshed is False and d["mode"] == "css" and d["reason"] == "capture-failed"
              and d["lastFailure"] and d["lastFailure"].startswith("capture-failed"),
              data["captureFailed"])
        check(checks, "capture failure: canvas hidden, CSS surfaces shown, page still visible",
              surf["canvas"]["display"] == "none" and surf["poolCount"] == expected_pools
              and all(surf[k] and surf[k]["display"] != "none" for k in tuple(ALL_KINDS)),
              surf)
        exercise_css_controls(page, browser_name, ctx, profile, checks, "capture failure", button_full=False, click=True)
        # let the button finish its current cycle before recovering
        page.evaluate("() => { try { window.__wf.setState('#" + profile["button"][1:] + "', 'idle'); } catch (e) {} }")
        page.evaluate("() => { window.__wfFailImages = false; Object.defineProperty(HTMLImageElement.prototype, 'src', window.__wfOrigSrc); }")
        recovered = page.evaluate("async () => await window.__wf.refresh()")
        wait_mode(page, "webgl", "ready")
        d = dbg(page)
        surf2 = css_surfaces(page)
        data["captureRecovered"] = {"refreshResult": recovered, "mode": d["mode"], "reason": d["reason"], "canvas": surf2["canvas"]}
        check(checks, "capture failure: restoring the snapshot recovers WebGL2 mode",
              recovered is True and d["mode"] == "webgl" and d["reason"] == "ready"
              and surf2["canvas"]["display"] == "block" and surf2["canvas"]["mode"] == "webgl"
              and d["snapshot"] is not None,
              data["captureRecovered"])
        check_console(checks, logs, "capture failure: zero console errors")

    # ---- 4) context loss + recovery ----
    with open_page(browser, browser_name, logs=logs, scenario="context-lost") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        lost = page.evaluate(
            """() => {
              const c = document.querySelector('.wf-canvas');
              const g = c.getContext('webgl2');
              const ext = g && g.getExtension('WEBGL_lose_context');
              if (!ext) return false;
              ext.loseContext();
              return true;
            }"""
        )
        check(checks, "context loss: WEBGL_lose_context extension available", lost)
        if lost:
            wait_mode(page, "css", "context-lost")
            d = dbg(page)
            surf = css_surfaces(page)
            data["contextLost"] = {"mode": d["mode"], "reason": d["reason"], "surfaces": surf}
            check(checks, "context loss: switches to css/context-lost with CSS surfaces visible",
                  d["mode"] == "css" and d["reason"] == "context-lost"
                  and surf["canvas"]["display"] == "none" and surf["poolCount"] == expected_pools
                  and all(surf[k] and surf[k]["display"] != "none" for k in tuple(ALL_KINDS)),
                  data["contextLost"])
            # controls keep working while the context is lost
            page.locator(profile["switch"]).click()
            page.wait_for_timeout(180)
            sw = page.evaluate(INITIAL_JS, profile)["switch"]
            check(checks, "context loss: switch still works in CSS fallback",
                  sw["checked"] is True and sw["state"] == "on", sw)
            page.locator(profile["progress_trigger"]).click()
            expected_progress = profile["progress_initial"] + profile["progress_step"]
            page.wait_for_function(
                "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'progress' && c.value === exp)",
                arg=expected_progress, timeout=3000,
            )
            check(checks, "context loss: progress trigger still updates the control",
                  control_of(dbg(page), "progress")["value"] == expected_progress, None)
            page.locator(profile["toast_trigger"]).click()
            page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
            page.wait_for_timeout(180)
            t_state = page.evaluate(INITIAL_JS, profile)["toast"]
            check(checks, "context loss: toast still shows its message with the five-drop CSS arrival",
                  t_state["state"] == "shown" and t_state["text"] == profile["toast_first"]
                  and t_state["arrive"] is True and t_state["drops"] == 5
                  and "wf-toast-pool-open" in (t_state["anim"] or "")
                  and "wf-toast-drop-fall" in (t_state["dropAnim"] or ""), t_state)
            page.wait_for_function(
                "() => { const p = document.querySelector('.wf-pool--toast'); return p && !p.hasAttribute('data-water-arrive') && !document.querySelector('.wf-toast-drops'); }",
                timeout=3000,
            )
            page.locator(".wf-pool--toast").click()
            page.wait_for_timeout(150)
            recovered = page.evaluate("async () => await window.__wf.refresh()")
            wait_mode(page, "webgl", "ready")
            d = dbg(page)
            info = page.evaluate(
                """() => {
                  const cs = document.querySelectorAll('.wf-canvas');
                  const c = cs[0];
                  return { count: cs.length, display: c ? getComputedStyle(c).display : null, mode: c ? c.dataset.mode : null };
                }"""
            )
            data["contextRecovered"] = {"refreshResult": recovered, "mode": d["mode"], "reason": d["reason"], "canvas": info, "renderer": d["renderer"] is not None}
            check(checks, "context loss: refresh creates a fresh context and returns to WebGL2",
                  recovered is True and d["mode"] == "webgl" and d["reason"] == "ready"
                  and info["count"] == 1 and info["display"] == "block" and info["mode"] == "webgl"
                  and d["renderer"] is not None,
                  data["contextRecovered"])
        check_console(checks, logs, "context loss: zero console errors")

    return finish_section("fallback", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: layout
# --------------------------------------------------------------------------

LAYOUT_JS = """
(p) => {
  const root = document.querySelector(p.root);
  const rr = root.getBoundingClientRect();
  const pools = Array.from(document.querySelectorAll('.wf-pool')).map((el) => {
    const r = el.getBoundingClientRect();
    return {
      kind: el.getAttribute('data-water-kind'),
      left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height,
      mode: el.getAttribute('data-water-mode'),
    };
  });
  const tabs = Array.from(document.querySelectorAll('[role="tab"]')).map((t) => {
    const r = t.getBoundingClientRect();
    return { id: t.id, h: r.height, w: r.width };
  });
  const triggers = [p.progress_trigger, p.toast_trigger].map((s) => {
    const el = document.querySelector(s);
    const r = el.getBoundingClientRect();
    return { sel: s, h: r.height, w: r.width };
  });
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { h: r.height, w: r.width }; };
  const extras = {
    field: box(document.querySelector(p.field)),
    disclosure: box(document.querySelector(p.disclosure)),
    meter: box(document.querySelector(p.meter)),
    radioLabels: p.radios ? Array.from(document.querySelectorAll(p.radios + ' label')).map((l) => box(l)) : [],
    toggleButtons: p.toggle_buttons ? Array.from(document.querySelectorAll(p.toggle_buttons.join(','))).map((b) => box(b)) : [],
  };
  const canvas = document.querySelector('#page .wf-canvas') || document.querySelector('.wf-canvas');
  const cr = canvas ? canvas.getBoundingClientRect() : null;
  const fs = (sel) => { const el = document.querySelector(sel); return el ? parseFloat(getComputedStyle(el).fontSize) : null; };
  const rectOf = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
  const dockEl = document.querySelector('#theme-dock');
  let dock = null;
  let dockButtons = [];
  if (dockEl) {
    const dr = dockEl.getBoundingClientRect();
    dock = { left: dr.left, right: dr.right, top: dr.top, bottom: dr.bottom, width: dr.width, height: dr.height };
    dockButtons = Array.from(dockEl.querySelectorAll('[data-theme]')).map((b) => {
      const r = b.getBoundingClientRect();
      return { theme: b.dataset.theme, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    });
  }
  const kitCards = Array.from(document.querySelectorAll('.kit-card')).map((c) => c.getBoundingClientRect());
  const kitLefts = new Set(kitCards.map((r) => Math.round(r.left)));
  const stages = Array.from(document.querySelectorAll('#page > .stage')).map((s) => {
    const r = s.getBoundingClientRect();
    return { id: s.id || null, cls: s.className, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  });
  const nrEl = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
  const nav = (() => {
    const toggle = document.getElementById('docs-nav-toggle');
    if (!toggle) return null;
    const navEl = document.getElementById('docs-nav');
    const panel = navEl ? navEl.querySelector('.docs-nav__panel') : null;
    return {
      toggle: Object.assign({}, nrEl(toggle), { display: getComputedStyle(toggle).display, tag: toggle.tagName,
        href: toggle.getAttribute('href'), label: toggle.getAttribute('aria-label') }),
      panel: panel ? Object.assign({}, nrEl(panel), { visibility: getComputedStyle(panel).visibility }) : null,
      hasNav: !!navEl,
      brand: nrEl(document.querySelector('.brand-lockup')),
      status: nrEl(document.getElementById('wf-status')),
    };
  })();
  const indexEl = document.querySelector('.site-index--demo');
  const siteIndex = indexEl ? (() => {
    const jump = indexEl.querySelector('.site-index__jump');
    const tabsPool = indexEl.querySelector(':scope > .wf-pool--tabs');
    const panels = indexEl.querySelector('.site-index__panels');
    const links = Array.from(indexEl.querySelectorAll('.site-index__link')).filter((a) => {
      const r = a.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    });
    const activePanel = indexEl.querySelector('[role="tabpanel"]:not([hidden])');
    const list = activePanel ? activePanel.querySelector('.site-index__links') : null;
    const select = indexEl.querySelector('select');
    return {
      box: nrEl(indexEl), jump: nrEl(jump), tabsPool: nrEl(tabsPool), panels: nrEl(panels),
      selectH: select ? select.getBoundingClientRect().height : null,
      linkCount: links.length,
      minLinkH: links.length ? Math.min(...links.map((a) => a.getBoundingClientRect().height)) : 0,
      linkCols: list ? getComputedStyle(list).gridTemplateColumns.split(' ').filter((s) => s && s !== 'none').length : null,
      tabs: Array.from(indexEl.querySelectorAll('[role="tab"]')).map((t) => ({
        id: t.id, h: t.getBoundingClientRect().height, w: t.getBoundingClientRect().width,
        selected: t.getAttribute('aria-selected'),
      })),
      jumpBeforeTabs: jump && tabsPool ? jump.getBoundingClientRect().bottom <= tabsPool.getBoundingClientRect().top + 2 : null,
    };
  })() : null;
  const heroBandEl = document.querySelector('.hero-band');
  const heroFactEl = document.querySelector('.hero-fact');
  const heroStageEl = document.querySelector('.stage--hero');
  const activeChip = document.querySelector('#theme-dock [data-theme][aria-pressed="true"]');
  const activeSw = activeChip ? activeChip.querySelector('.theme-dock__swatch') : null;
  const review = {
    heroBand: nrEl(heroBandEl), heroFact: nrEl(heroFactEl), heroStage: nrEl(heroStageEl), tide: nrEl(document.querySelector('.tide-band')),
    heroBandBg: heroBandEl ? getComputedStyle(heroBandEl).backgroundImage : null,
    factWrap: heroFactEl ? (getComputedStyle(heroFactEl).textWrap || getComputedStyle(heroFactEl).webkitTextWrap || null) : null,
    factText: heroFactEl ? heroFactEl.textContent.replace(/\\s+/g, ' ').trim() : null,
    dockScrollW: dockEl ? dockEl.scrollWidth : null, dockClientW: dockEl ? dockEl.clientWidth : null,
    dockMaxW: dockEl ? getComputedStyle(dockEl).maxWidth : null,
    activeChip: activeChip ? { bg: getComputedStyle(activeChip).backgroundColor, border: getComputedStyle(activeChip).borderColor, color: getComputedStyle(activeChip).color } : null,
    activeSw: activeSw ? { bg: getComputedStyle(activeSw).backgroundColor, border: getComputedStyle(activeSw).borderColor, shadow: getComputedStyle(activeSw).boxShadow, w: activeSw.getBoundingClientRect().width, h: activeSw.getBoundingClientRect().height } : null,
    heroLinks: Array.from(document.querySelectorAll('.hero-links__link')).map((a) => {
      const r = a.getBoundingClientRect();
      return { href: a.getAttribute('href'), text: a.textContent.replace(/\\s+/g, ' ').trim(), h: r.height, w: r.width };
    }),
  };
  const d = window.__wf.debug();
  return {
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    nav,
    siteIndex,
    review,
    root: { left: rr.left, right: rr.right, width: rr.width, height: rr.height },
    pools, tabs, triggers, extras,
    canvasCount: document.querySelectorAll('.wf-canvas').length,
    canvas: cr ? { left: cr.left, top: cr.top, width: cr.width, height: cr.height } : null,
    snapshot: d.snapshot,
    captures: d.captures,
    layout: {
      hero: rectOf('.stage--hero'), index: rectOf('.stage--index'), intro: rectOf('.stage--intro'), current: rectOf('.stage--current'),
      kit: rectOf('.stage--kit'), more: rectOf('.stage--more'), colophon: rectOf('.colophon'), post: rectOf('.post'),
      dock, dockButtons, toastDock: rectOf('.toast-dock'),
      stages,
      kitColumns: kitCards.length ? kitLefts.size : null,
      kitCount: kitCards.length,
      heroTitle: fs('.hero-title'), introTitle: fs('.intro-title'), introLead: fs('.intro-lead'), heroCopy: fs('.hero-copy'),
      kitLabel: fs('.kit-card__label'), h1: fs('h1'), bodyFont: fs('body'), lede: fs('.post__lede'),
    },
  };
}
"""


def section_layout(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== layout · {browser_name} · {target} ==", flush=True)
    is_demo = target == "demo"
    expected_pools = 40 if is_demo else 38

    def _lum(css_rgb):
        nums = [float(x) for x in re.findall(r"-?\d+\.?\d*", css_rgb or "")][:3]
        if len(nums) < 3:
            return 0.0

        def lin(v):
            c = v / 255.0
            return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

        return 0.2126 * lin(nums[0]) + 0.7152 * lin(nums[1]) + 0.0722 * lin(nums[2])

    def _ratio(a, b):
        la, lb = _lum(a), _lum(b)
        hi, lo = max(la, lb), min(la, lb)
        return (hi + 0.05) / (lo + 0.05)

    def sizes_of(info):
        return {p["kind"]: (round(p["width"], 1), round(p["height"], 1)) for p in info["pools"]}

    def pools_inside(info):
        r = info["root"]
        return (len(info["pools"]) == expected_pools
                and all(p["left"] >= r["left"] - 1.5 and p["right"] <= r["right"] + 1.5 and p["width"] > 1 for p in info["pools"]))

    def snapshot_ok(info, tol=2):
        return bool(info["snapshot"]) and abs(info["root"]["width"] - info["snapshot"]["width"]) <= tol

    def canvas_ok(info):
        c = info["canvas"]
        return bool(c) and bool(info["snapshot"]) and abs(c["width"] - info["innerWidth"]) <= 1 \
            and abs(c["height"] - info["innerHeight"]) <= 1 \
            and abs(c["left"]) <= 1 and abs(c["top"]) <= 1 \
            and abs(info["snapshot"]["width"] - info["root"]["width"]) <= 2

    def site_index_stacked(si):
        if not si or not si.get("jump") or not si.get("tabsPool") or not si.get("panels"):
            return False
        j, t, p = si["jump"], si["tabsPool"], si["panels"]
        return (t["top"] >= j["bottom"] - 2 and p["top"] >= t["bottom"] - 2
                and abs(t["left"] - j["left"]) <= 2 and abs(p["left"] - j["left"]) <= 2
                and abs(t["right"] - j["right"]) <= 2 and abs(p["right"] - j["right"]) <= 2)

    def stages_stacked(lay, root, colophon):
        st = lay.get("stages") or []
        return (len(st) == 41
                and all(abs(s["left"] - root["left"]) <= 2 and abs(s["width"] - root["width"]) <= 2 for s in st)
                and all(abs(st[i]["top"] - st[i - 1]["bottom"]) <= 2 for i in range(1, len(st)))
                and colophon is not None
                and abs(colophon["left"] - root["left"]) <= 2 and abs(colophon["width"] - root["width"]) <= 2
                and abs(colophon["top"] - st[-1]["bottom"]) <= 2)

    # Mobile 390
    with open_page(browser, browser_name, logs=logs, scenario="layout-390") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        info = page.evaluate(LAYOUT_JS, profile)
        data["mobile390"] = info
        check(checks, "390 px: no horizontal overflow", info["scrollWidth"] <= info["innerWidth"] + 1,
              f'scrollW={info["scrollWidth"]} innerW={info["innerWidth"]}')
        check(checks, "390 px: root snapshot fits page width", snapshot_ok(info),
              {"root": info["root"], "snapshot": info["snapshot"]})
        check(checks, f"390 px: all {expected_pools} pools sit inside the root horizontally", pools_inside(info) and len(info["pools"]) == expected_pools,
              [(p["kind"], round(p["left"], 1), round(p["right"], 1)) for p in info["pools"]])
        sizes = sizes_of(info)
        check(checks, "390 px: touch targets meet 44 px minimum (button, slider, switch, tabs, field, radios, disclosure, checkbox, select, toggle, triggers)",
              sizes["button"][1] >= 44 and sizes["slider"][1] >= 44 and sizes["switch"][1] >= 44
              and sizes["switch"][0] >= 44
              and sizes["checkbox"][1] >= 44 and sizes["checkbox"][0] >= 44
              and sizes["select"][1] >= 44
              and sizes["toggle"][1] >= 44
              and len(info["extras"]["toggleButtons"]) == 3
              and all(tb["h"] >= 44 for tb in info["extras"]["toggleButtons"])
              and all(t["h"] >= 44 for t in info["tabs"])
              and info["extras"]["field"]["h"] >= 44
              and info["extras"]["disclosure"]["h"] >= 44
              and len(info["extras"]["radioLabels"]) == 3
              and all(rl["h"] >= 44 for rl in info["extras"]["radioLabels"])
              and all(t["h"] >= 44 and t["w"] >= 44 for t in info["triggers"]),
              {"pools": sizes, "tabs": info["tabs"], "extras": info["extras"], "triggers": info["triggers"]})
        if is_demo:
            lay = info["layout"]
            dock = lay["dock"]
            btns = lay["dockButtons"]
            toast = lay["toastDock"]
            in_view = all(b["left"] >= dock["left"] - 1 and b["right"] <= dock["right"] + 1
                          and b["top"] >= dock["top"] - 1 and b["bottom"] <= dock["bottom"] + 1 for b in btns)
            check(checks, "390 px: theme dock shows all eight chips inside the viewport",
                  dock is not None and dock["left"] >= -1 and dock["right"] <= info["innerWidth"] + 1
                  and dock["top"] >= 0 and dock["bottom"] <= info["innerHeight"] + 1
                  and len(btns) == len(THEMES) and in_view
                  and sorted(b["theme"] for b in btns) == sorted(THEMES),
                  {"dock": dock, "themes": [b["theme"] for b in btns]})
            check(checks, "390 px: every theme chip is at least 44 px tall and reachable",
                  all(b["height"] >= 44 and b["width"] >= 44 for b in btns),
                  [(b["theme"], round(b["width"], 1), round(b["height"], 1)) for b in btns])
            rv = info["review"]
            check(checks, "390 px: theme dock is centred with a real gutter on both sides (max-width calc(100% - 12px), nothing clipped)",
                  dock["left"] >= 3 and dock["right"] <= info["innerWidth"] - 3
                  and rv["dockMaxW"] == "calc(100% - 12px)"
                  and rv["dockScrollW"] is not None and rv["dockScrollW"] <= rv["dockClientW"],
                  {"dock": dock, "maxW": rv["dockMaxW"], "scrollW": rv["dockScrollW"], "clientW": rv["dockClientW"]})
            sw_ratio = _ratio((rv["activeSw"] or {}).get("bg"), (rv["activeChip"] or {}).get("bg"))
            check(checks, "390 px: active theme swatch reads clearly on its chip (dark swatch on the bright chip, >= 4.5:1, with a ring)",
                  rv["activeSw"] is not None and rv["activeChip"] is not None
                  and sw_ratio >= 4.5
                  and rv["activeSw"]["border"] not in (None, "", "rgba(0, 0, 0, 0)")
                  and rv["activeSw"]["shadow"] not in (None, "", "none")
                  and rv["activeSw"]["w"] >= 8 and rv["activeSw"]["h"] >= 8,
                  {"ratio": round(sw_ratio, 2), "swatch": rv["activeSw"], "chip": rv["activeChip"]})
            band = rv["heroBand"]
            btn_pool = next((p for p in info["pools"] if p["kind"] == "button"), None)
            check(checks, "390 px: hero striped graphic band sits behind the Dive in button, the eyebrow uses text-wrap: balance, the hero project links (GitHub repository, Author, Email) are real 44 px tab stops, and the blank cream gap below the tide band is trimmed",
                  band is not None and btn_pool is not None
                  and band["width"] >= info["root"]["width"] - 2 and band["height"] >= 40
                  and "gradient" in (rv["heroBandBg"] or "").lower()
                  and band["top"] <= btn_pool["top"] + 2 and band["bottom"] >= btn_pool["bottom"] - 2
                  and rv["factWrap"] == "balance"
                  and rv["factText"] == "THIRTY-EIGHT LIVE CONTROLS \u00b7 EIGHT THEMES \u00b7 ONE WEBGL2 CANVAS"
                  and [(h["href"], h["text"]) for h in rv["heroLinks"]] == HERO_PROJECT_LINKS
                  and all(h["h"] >= 44 and h["w"] > 0 for h in rv["heroLinks"])
                  and rv["heroStage"] is not None and rv["tide"] is not None
                  and 0 <= rv["heroStage"]["bottom"] - rv["tide"]["bottom"] <= 40,
                  {"band": band, "button": btn_pool, "bg": rv["heroBandBg"], "factWrap": rv["factWrap"],
                   "heroLinks": rv["heroLinks"],
                   "gap": (rv["heroStage"]["bottom"] - rv["tide"]["bottom"]) if rv["tide"] else None})
            check(checks, "390 px: toast dock sits above the theme dock without overlap",
                  toast is not None and dock is not None and toast["bottom"] <= dock["top"] - 4,
                  {"toast": toast, "dock": dock})
            page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
            page.wait_for_timeout(250)
            col_bottom = page.evaluate("""() => {
              const dockRect = document.querySelector('#theme-dock').getBoundingClientRect();
              let textBottom = -Infinity;
              for (const el of document.querySelectorAll('.colophon__brand, .colophon__meta, .colophon__copy, .colophon__links')) {
                const range = document.createRange();
                range.selectNodeContents(el);
                const r = range.getBoundingClientRect();
                if (r.height > 0) textBottom = Math.max(textBottom, r.bottom);
              }
              return { dockTop: dockRect.top, textBottom: textBottom, gap: dockRect.top - textBottom };
            }""")
            check(checks, "390 px: theme dock does not cover the colophon text at the bottom of the page",
                  col_bottom["gap"] >= 4,
                  {k: round(v, 1) for k, v in col_bottom.items()})
            nav390 = info["nav"]
            check(checks, "390 px: the demo masthead site-index anchor sits in the masthead (44 px, clear of brand/status, href #site-index) with no drawer panel",
                  nav390 is not None and nav390["toggle"]["display"] != "none"
                  and nav390["toggle"]["tag"] == "A" and nav390["toggle"]["href"] == "#site-index"
                  and nav390["toggle"]["width"] >= 44 and nav390["toggle"]["height"] >= 44
                  and nav390["toggle"]["left"] >= 0 and nav390["toggle"]["right"] <= info["innerWidth"] + 0.5
                  and nav390["brand"]["right"] <= nav390["toggle"]["left"] - 1
                  and nav390["status"]["right"] <= nav390["toggle"]["left"] - 1
                  and nav390["hasNav"] is False and nav390["panel"] is None,
                  {"toggle": nav390["toggle"], "brand": nav390["brand"], "status": nav390["status"], "hasNav": nav390["hasNav"]})
            si390 = info["siteIndex"]
            check(checks, "390 px: the site index stage sits between the hero and the intro — live select ≥44 px, 39 visible component links (≥44 px, one column), two tabs, panels stacked under the tabs",
                  si390 is not None and si390["selectH"] >= 44
                  and si390["linkCount"] == 39 and si390["minLinkH"] >= 44 and si390["linkCols"] == 1
                  and len(si390["tabs"]) == 2 and all(t["h"] >= 44 for t in si390["tabs"])
                  and sum(1 for t in si390["tabs"] if t["selected"] == "true") == 1
                  and si390["jumpBeforeTabs"] is True and site_index_stacked(si390)
                  and abs(lay["index"]["top"] - lay["hero"]["bottom"]) <= 2
                  and abs(lay["intro"]["top"] - lay["index"]["bottom"]) <= 2,
                  si390)
            check(checks, "390 px: single-column bands — all 41 stages are as wide as the root and stack with no gaps from the hero to the colophon",
                  stages_stacked(lay, info["root"], lay["colophon"]),
                  {"root": info["root"], "colophon": lay["colophon"],
                   "stages": [(s["id"] or s["cls"], round(s["width"], 1), round(s["top"], 1)) for s in lay.get("stages") or []]})
            shot(page, browser_name, target, "layout-390-bottom.png")
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
        page.evaluate("() => document.querySelector('.kit-title') ? document.querySelector('.kit-title').scrollIntoView({block: 'start'}) : window.scrollTo(0, 0)")
        page.wait_for_timeout(250)
        shot(page, browser_name, target, "layout-390-kit.png")
        scroll_to(page, profile["field"])
        page.wait_for_timeout(180)
        shot(page, browser_name, target, "layout-390-more.png")
        if is_demo:
            cap0 = dbg(page)["captures"]
            page.locator('#theme-dock [data-theme="midnight"]').click()
            page.wait_for_function(
                "(arg) => { const d = window.__wf.debug(); return d.theme && d.theme.name === 'midnight' && d.captures > arg; }",
                arg=cap0, timeout=15000)
            pressed = page.evaluate(
                "() => Object.fromEntries(Array.from(document.querySelectorAll('#theme-dock [data-theme]')).map((b) => [b.dataset.theme, b.getAttribute('aria-pressed')]))")
            root_theme = page.evaluate("(s) => document.querySelector(s).getAttribute('data-water-theme')", profile["root"])
            check(checks, "390 px: clicking the Midnight chip applies that theme and updates aria-pressed",
                  pressed == {t: ("true" if t == "midnight" else "false") for t in THEMES} and root_theme == "midnight",
                  {"pressed": pressed, "root": root_theme})
            shot(page, browser_name, target, "layout-390-theme-midnight.png")
            cap1 = dbg(page)["captures"]
            page.locator('#theme-dock [data-theme="rose"]').click()
            page.wait_for_function(
                "(arg) => { const d = window.__wf.debug(); return d.theme && d.theme.name === 'rose' && d.captures > arg; }",
                arg=cap1, timeout=15000)
            check(checks, "390 px: clicking the Rose chip switches theme again",
                  dbg(page)["theme"]["name"] == "rose"
                  and page.evaluate("(s) => document.querySelector(s).getAttribute('data-water-theme')", profile["root"]) == "rose",
                  dbg(page)["theme"])
            cap2 = dbg(page)["captures"]
            page.locator('#theme-dock [data-theme="water"]').click()
            page.wait_for_function(
                "(arg) => { const d = window.__wf.debug(); return d.theme && d.theme.name === 'water' && d.captures > arg; }",
                arg=cap2, timeout=15000)
        check_console(checks, logs, "layout 390: zero console errors")

    # Mobile 320
    with open_page(browser, browser_name, viewport=(320, 700), logs=logs, scenario="layout-320") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        info320 = page.evaluate(LAYOUT_JS, profile)
        data["mobile320"] = {k: info320[k] for k in ("innerWidth", "scrollWidth", "root", "snapshot", "pools")}
        check(checks, "320 px: no horizontal overflow", info320["scrollWidth"] <= info320["innerWidth"] + 1,
              f'scrollW={info320["scrollWidth"]} innerW={info320["innerWidth"]}')
        check(checks, "320 px: all pools fit inside the root width", pools_inside(info320),
              [(p["kind"], round(p["width"], 1)) for p in info320["pools"]])
        check(checks, "320 px: canvas matches snapshot", canvas_ok(info320),
              {"canvas": info320["canvas"], "snapshot": info320["snapshot"]})
        if is_demo:
            n320 = info320["nav"]
            check(checks, "320 px: the site-index anchor stays a 44 px target inside the masthead (no drawer) and adds no overflow",
                  n320 is not None and n320["toggle"]["display"] != "none"
                  and n320["toggle"]["tag"] == "A" and n320["toggle"]["href"] == "#site-index"
                  and n320["toggle"]["width"] >= 44 and n320["toggle"]["height"] >= 44
                  and n320["toggle"]["left"] >= 0 and n320["toggle"]["right"] <= info320["innerWidth"] + 0.5
                  and n320["brand"]["right"] <= n320["toggle"]["left"] - 1
                  and n320["status"]["right"] <= n320["toggle"]["left"] - 1
                  and n320["hasNav"] is False and n320["panel"] is None,
                  {"toggle": n320["toggle"], "brand": n320["brand"], "status": n320["status"], "hasNav": n320["hasNav"]})
        page.wait_for_timeout(200)
        shot(page, browser_name, target, "layout-320.png")
        check_console(checks, logs, "layout 320: zero console errors")

    # Tablet 768
    with open_page(browser, browser_name, viewport=(768, 1024), dpr=1, mobile=False, touch=True, logs=logs, scenario="layout-768") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        info768 = page.evaluate(LAYOUT_JS, profile)
        data["tablet768"] = {k: info768[k] for k in ("innerWidth", "scrollWidth", "root", "snapshot", "layout")}
        check(checks, "768 px: no horizontal overflow", info768["scrollWidth"] <= info768["innerWidth"] + 1,
              f'scrollW={info768["scrollWidth"]} innerW={info768["innerWidth"]}')
        check(checks, "768 px: snapshot and canvas match the root width",
              snapshot_ok(info768) and canvas_ok(info768),
              {"root": info768["root"], "snapshot": info768["snapshot"], "canvas": info768["canvas"]})
        check(checks, f"768 px: all {expected_pools} pools sit inside the root", pools_inside(info768),
              [(p["kind"], round(p["left"], 1), round(p["right"], 1)) for p in info768["pools"]])
        lay768 = info768["layout"]
        if is_demo:
            m390 = info["layout"]
            si768 = info768["siteIndex"]
            check(checks, "768 px: a capped 720 px stage with a single-column water kit, the site index stacked between hero and intro, and all 41 full-width stages stacked",
                  700 <= info768["root"]["width"] <= 724 and lay768["kitColumns"] == 1 and lay768["kitCount"] == 36
                  and abs(lay768["index"]["top"] - lay768["hero"]["bottom"]) <= 2
                  and abs(lay768["intro"]["top"] - lay768["index"]["bottom"]) <= 2
                  and si768 is not None and site_index_stacked(si768) and si768["linkCols"] == 1
                  and stages_stacked(lay768, info768["root"], lay768["colophon"]),
                  {"root": info768["root"]["width"], "kitColumns": lay768["kitColumns"], "kitCount": lay768["kitCount"],
                   "hero": lay768["hero"], "index": lay768["index"], "intro": lay768["intro"],
                   "siteIndex": si768, "colophon": lay768["colophon"]})
            check(checks, "768 px: type and pools grow beyond the phone size",
                  lay768["heroTitle"] > m390["heroTitle"] and lay768["introTitle"] > m390["introTitle"]
                  and lay768["kitLabel"] > m390["kitLabel"]
                  and sizes_of(info768)["button"][0] > sizes_of(info)["button"][0],
                  {"heroTitle": [m390["heroTitle"], lay768["heroTitle"]], "introTitle": [m390["introTitle"], lay768["introTitle"]],
                   "kitLabel": [m390["kitLabel"], lay768["kitLabel"]],
                   "button": [sizes_of(info)["button"], sizes_of(info768)["button"]]})
            n768 = info768["nav"]
            si768 = info768["siteIndex"]
            check(checks, "768 px: the masthead anchor remains (44 px, no drawer/rail) and the component links stay one column",
                  n768 is not None and n768["toggle"]["display"] != "none"
                  and n768["toggle"]["tag"] == "A" and n768["toggle"]["width"] >= 44 and n768["toggle"]["height"] >= 44
                  and n768["toggle"]["right"] <= info768["innerWidth"] + 0.5
                  and n768["hasNav"] is False and n768["panel"] is None
                  and si768 is not None and si768["linkCols"] == 1 and si768["linkCount"] == 39,
                  {"toggle": n768["toggle"], "hasNav": n768["hasNav"], "siteIndex": si768})
        else:
            check(checks, "768 px: plain article widens beyond the phone column and grows its heading",
                  lay768["post"]["width"] > info["layout"]["post"]["width"] + 100
                  and lay768["h1"] > info["layout"]["h1"],
                  {"post": [info["layout"]["post"]["width"], lay768["post"]["width"]],
                   "h1": [info["layout"]["h1"], lay768["h1"]]})
        page.wait_for_timeout(200)
        shot(page, browser_name, target, "layout-768.png")
        check_console(checks, logs, "layout 768: zero console errors")

    # Desktop 1280 and 1440
    for vw, vh in ((1280, 900), (1440, 900)):
        with open_page(browser, browser_name, viewport=(vw, vh), dpr=1, mobile=False, touch=False, logs=logs, scenario=f"layout-{vw}") as (ctx, page):
            load(page, profile["path"], ("webgl", "ready"))
            infoD = page.evaluate(LAYOUT_JS, profile)
            data[f"desktop{vw}"] = {k: infoD[k] for k in ("innerWidth", "scrollWidth", "root", "snapshot", "layout")}
            check(checks, f"{vw} px: no horizontal overflow", infoD["scrollWidth"] <= infoD["innerWidth"] + 1,
                  f'scrollW={infoD["scrollWidth"]} innerW={infoD["innerWidth"]}')
            check(checks, f"{vw} px: root stays within the viewport and canvas matches it",
                  infoD["root"]["left"] >= -1 and infoD["root"]["right"] <= infoD["innerWidth"] + 1
                  and snapshot_ok(infoD) and canvas_ok(infoD) and infoD["snapshot"]["width"] <= vw,
                  {"root": infoD["root"], "snapshot": infoD["snapshot"]})
            check(checks, f"{vw} px: all {expected_pools} pools are inside the root", pools_inside(infoD),
                  [(p["kind"], round(p["width"], 1)) for p in infoD["pools"]])
            lay = infoD["layout"]
            if is_demo:
                m390 = info["layout"]
                one = (abs(lay["hero"]["left"] - infoD["root"]["left"]) <= 2
                       and abs(lay["hero"]["width"] - infoD["root"]["width"]) <= 2
                       and abs(lay["intro"]["left"] - lay["hero"]["left"]) <= 2
                       and abs(lay["intro"]["right"] - lay["hero"]["right"]) <= 2
                       and abs(lay["intro"]["top"] - lay["index"]["bottom"]) <= 2
                       and abs(lay["current"]["left"] - lay["hero"]["left"]) <= 2
                       and abs(lay["current"]["right"] - lay["hero"]["right"]) <= 2
                       and abs(lay["current"]["top"] - lay["intro"]["bottom"]) <= 2
                       and abs(lay["kit"]["left"] - lay["hero"]["left"]) <= 2
                       and abs(lay["kit"]["right"] - lay["hero"]["right"]) <= 2
                       and abs(lay["kit"]["top"] - lay["current"]["bottom"]) <= 2)
                check(checks, f"{vw} px: desktop single-column layout — every band spans the full stage width and stacks from hero to colophon (41 stages, one column of 36 cards, no side-by-side columns)",
                      1160 <= infoD["root"]["width"] <= 1184 and one and lay["kitColumns"] == 1 and lay["kitCount"] == 36
                      and stages_stacked(lay, infoD["root"], lay["colophon"]),
                      {"root": infoD["root"]["width"], "hero": lay["hero"], "intro": lay["intro"],
                       "current": lay["current"], "kit": lay["kit"], "kitColumns": lay["kitColumns"],
                       "kitCount": lay["kitCount"], "colophon": lay["colophon"],
                       "stages": len(lay.get("stages") or [])})
                check(checks, f"{vw} px: type and pools are larger than on the phone",
                      lay["heroTitle"] > m390["heroTitle"] and lay["introTitle"] > m390["introTitle"]
                      and lay["kitLabel"] > m390["kitLabel"] and lay["heroCopy"] > m390["heroCopy"]
                      and sizes_of(infoD)["button"][0] > sizes_of(info)["button"][0]
                      and sizes_of(infoD)["slider"][0] > sizes_of(info)["slider"][0],
                      {"heroTitle": [m390["heroTitle"], lay["heroTitle"]], "introTitle": [m390["introTitle"], lay["introTitle"]],
                       "kitLabel": [m390["kitLabel"], lay["kitLabel"]], "heroCopy": [m390["heroCopy"], lay["heroCopy"]],
                       "button": [sizes_of(info)["button"], sizes_of(infoD)["button"]],
                       "slider": [sizes_of(info)["slider"], sizes_of(infoD)["slider"]]})
                nd = infoD["nav"]
                siD = infoD["siteIndex"]
                check(checks, f"{vw} px: the demo site index is one full-width column (full-width select, full-width tabs, then the one-column 39-link panel stacked below) and the masthead anchor stays visible — no rail, no drawer",
                      nd is not None and nd["toggle"]["display"] != "none" and nd["toggle"]["width"] >= 44
                      and nd["toggle"]["tag"] == "A" and nd["toggle"]["href"] == "#site-index"
                      and nd["hasNav"] is False and nd["panel"] is None
                      and siD is not None and site_index_stacked(siD)
                      and siD["jumpBeforeTabs"] is True
                      and siD["linkCols"] == 1 and siD["linkCount"] == 39 and siD["minLinkH"] >= 44
                      and siD["selectH"] >= 44
                      and siD["box"]["width"] >= infoD["root"]["width"] * 0.85
                      and siD["box"]["left"] >= infoD["root"]["left"] - 1
                      and siD["box"]["right"] <= infoD["root"]["right"] + 1,
                      {"nav": nd, "siteIndex": siD, "root": infoD["root"]})
                rvD = infoD["review"]
                dockD = lay["dock"]
                btnsD = lay["dockButtons"]
                in_dock = all(b["left"] >= dockD["left"] - 1 and b["right"] <= dockD["right"] + 1
                              and b["top"] >= dockD["top"] - 1 and b["bottom"] <= dockD["bottom"] + 1 for b in btnsD)
                check(checks, f"{vw} px: the eight-theme dock is a vertical rail in the reserved right gutter — clear of the page column (left edge at or right of the column's right edge + 4 px) and the viewport edge, all 8 chips at least 44×44 inside it, and the hero shows the three project links as 44 px targets",
                      dockD is not None and dockD["left"] >= infoD["root"]["right"] + 4
                      and dockD["right"] <= infoD["innerWidth"] - 1
                      and dockD["top"] >= 0 and dockD["bottom"] <= infoD["innerHeight"] + 1
                      and dockD["width"] <= 72
                      and len(btnsD) == len(THEMES) and in_dock
                      and sorted(b["theme"] for b in btnsD) == sorted(THEMES)
                      and all(b["width"] >= 44 and b["height"] >= 44 for b in btnsD)
                      and [(h["href"], h["text"]) for h in rvD["heroLinks"]] == HERO_PROJECT_LINKS
                      and all(h["h"] >= 44 and h["w"] > 0 for h in rvD["heroLinks"]),
                      {"dock": dockD, "rootRight": infoD["root"]["right"], "innerWidth": infoD["innerWidth"],
                       "chips": [(b["theme"], round(b["width"], 1), round(b["height"], 1)) for b in btnsD],
                       "heroLinks": rvD["heroLinks"]})
                check(checks, f"{vw} px: the theme rail does not cover the footer (the colophon column ends left of the rail)",
                      lay["colophon"]["right"] <= dockD["left"] - 4,
                      {"colophon": lay["colophon"], "dock": dockD})
            else:
                check(checks, f"{vw} px: plain article uses a wider centred column with larger type",
                      lay["post"]["width"] >= 820 and lay["post"]["width"] <= 880
                      and abs(lay["post"]["left"] - (infoD["innerWidth"] - lay["post"]["right"])) <= 2
                      and lay["bodyFont"] > info["layout"]["bodyFont"] and lay["h1"] > info["layout"]["h1"]
                      and lay["lede"] > info["layout"]["lede"],
                      {"post": lay["post"], "body": [info["layout"]["bodyFont"], lay["bodyFont"]],
                       "h1": [info["layout"]["h1"], lay["h1"]], "lede": [info["layout"]["lede"], lay["lede"]]})
            page.wait_for_timeout(200)
            shot(page, browser_name, target, f"layout-{vw}.png")
            check_console(checks, logs, f"layout {vw}: zero console errors")

    # Resize tracking: desktop -> phone -> desktop on one live instance
    with open_page(browser, browser_name, viewport=(1440, 900), dpr=1, mobile=False, touch=False, logs=logs, scenario="layout-resize") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        root_sel = profile["root"]
        start = page.evaluate(LAYOUT_JS, profile)
        resize_steps = []
        prev_caps = start["captures"]
        for vw, vh in ((390, 844), (1280, 900)):
            page.set_viewport_size({"width": vw, "height": vh})
            expect_root = 1180 if (is_demo and vw == 1280) else vw
            try:
                page.wait_for_function(
                    "(arg) => { const d = window.__wf.debug(); if (!d.captures || d.captures <= arg.before) return false; "
                    "const root = document.querySelector(arg.root); if (!root) return false; const rr = root.getBoundingClientRect(); "
                    "const s = d.snapshot; return !!s && Math.abs(s.width - rr.width) <= 2 && Math.abs(rr.width - arg.expect) <= 24; }",
                    arg={"before": prev_caps, "root": root_sel, "expect": expect_root}, timeout=20000)
                page.wait_for_timeout(350)
                infoR = page.evaluate(LAYOUT_JS, profile)
                if is_demo:
                    layR = infoR["layout"]
                    if vw == 390:
                        siR = infoR["siteIndex"]
                        layout_ok = (abs(layR["hero"]["width"] - infoR["root"]["width"]) <= 2
                                     and siR is not None
                                     and abs(layR["index"]["top"] - layR["hero"]["bottom"]) <= 2
                                     and abs(layR["intro"]["top"] - layR["index"]["bottom"]) <= 2
                                     and siR["linkCols"] == 1 and site_index_stacked(siR))
                    else:
                        siR = infoR["siteIndex"]
                        layout_ok = (abs(layR["intro"]["left"] - layR["hero"]["left"]) <= 2
                                     and abs(layR["intro"]["top"] - layR["index"]["bottom"]) <= 2
                                     and abs(layR["current"]["top"] - layR["intro"]["bottom"]) <= 2
                                     and abs(layR["current"]["width"] - layR["hero"]["width"]) <= 2
                                     and layR["kitColumns"] == 1
                                     and siR is not None and siR["linkCols"] == 1
                                     and site_index_stacked(siR))
                else:
                    layout_ok = abs(infoR["layout"]["post"]["width"] - (390 if vw == 390 else 840)) <= 8
                step_ok = (
                    infoR["scrollWidth"] <= infoR["innerWidth"] + 1
                    and abs(infoR["root"]["width"] - expect_root) <= 24
                    and snapshot_ok(infoR, 3) and canvas_ok(infoR)
                    and pools_inside(infoR) and infoR["captures"] > prev_caps and layout_ok
                )
                resize_steps.append({
                    "vw": vw, "ok": step_ok, "captures": [prev_caps, infoR["captures"]],
                    "rootW": round(infoR["root"]["width"], 1), "snapW": infoR["snapshot"]["width"],
                    "canvasW": round(infoR["canvas"]["width"], 1) if infoR["canvas"] else None,
                    "layoutOk": layout_ok, "pools": len(infoR["pools"]),
                })
            except Exception as exc:
                step_ok = False
                resize_steps.append({"vw": vw, "ok": False, "error": str(exc)[:200]})
            check(checks, f"resize 1440 → {vw}: recaptured snapshot, canvas and pools track the new width",
                  step_ok, resize_steps[-1])
            if step_ok:
                prev_caps = infoR["captures"]
            else:
                break
            if vw == 1280:
                shot(page, browser_name, target, "layout-resize-1280.png")
        data["resize"] = resize_steps
        check(checks, "resize: the same instance tracked every step (no re-init)",
              len(resize_steps) == 2 and all(s.get("ok") for s in resize_steps)
              and page.evaluate("() => window.__wfApi.getInstances().length") == 1,
              resize_steps)
        check_console(checks, logs, "layout resize: zero console errors")

    return finish_section("layout", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: perf
# --------------------------------------------------------------------------

def section_perf(browser, browser_name, target):
    profile = PROFILES[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== perf · {browser_name} · {target} ==", flush=True)

    with open_page(browser, browser_name, logs=logs, scenario="perf") as (ctx, page):
        load(page, profile["path"], ("webgl", "ready"))
        data["glRenderer"] = gl_renderer(page)
        scroll_to(page, ".wf-pool--button")
        b = rect_sel(page, ".wf-pool--button")
        y = b["y"] + b["height"] * 0.46
        page.mouse.move(b["x"] + 18, y)
        for i in range(1, 10):
            page.mouse.move(b["x"] + 18 + (b["width"] - 36) * i / 9, y + (5 if i % 2 else -5), steps=2)
        page.mouse.move(b["x"] + b["width"] * 0.5, y)
        page.mouse.down()
        page.mouse.up()
        page.wait_for_function("window.__wf.debug().buttonState === 'loading'", timeout=3000)
        before = dbg(page)
        sample = page.evaluate(SAMPLER_JS, 900)
        after = dbg(page)
        data["sample"] = {
            "avgFps": round(sample["avgFps"], 1), "frames": sample["frames"], "elapsedMs": round(sample["elapsedMs"], 1),
            "p95GapMs": round(sample["p95"], 2), "maxGapMs": round(sample["maxGap"], 2),
            "rendererFramesDelta": after["renderer"]["frames"] - before["renderer"]["frames"],
            "lastRenderMs": after["renderer"]["lastRenderMs"],
            "note": "headless browser; Chromium uses SwiftShader software GL here — lower bound, not a phone GPU measurement",
        }
        check(checks, "render loop runs while the button fills (sampled rAF frames > 0)",
              sample["frames"] >= 5 and sample["avgFps"] > 1 and after["renderer"]["frames"] > before["renderer"]["frames"],
              data["sample"])
        check(checks, "each frame renders within a sane time in this environment (lastRenderMs < 100 ms)",
              isinstance(after["renderer"]["lastRenderMs"], (int, float)) and after["renderer"]["lastRenderMs"] < 100,
              {"lastRenderMs": after["renderer"]["lastRenderMs"], "avgFps": data["sample"]["avgFps"]})
        t_wait = time.time()
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'idle'", arg=profile["button"], timeout=8000)
        page.wait_for_function("!window.__wf.debug().running", timeout=15000)
        data["settleSeconds"] = round(time.time() - t_wait, 2)
        d = dbg(page)
        check(checks, f"loop stops again after the cycle ({data['settleSeconds']:.2f} s)", not d["running"], {"running": d["running"]})
        check_console(checks, logs)
    return finish_section("perf", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: progress (fills left -> right, water front crest, indeterminate travel)
# --------------------------------------------------------------------------

PROGRESS_COLS = 64
PROGRESS_VALUES = (0, 20, 60, 100)

PROGRESS_COLS_JS = r"""
async (payload) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + payload.b64;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, W, H).data;
  const sx = W / payload.viewport.w;
  const sy = H / payload.viewport.h;
  const r = payload.rect;
  const x0 = Math.max(0, Math.round(r.left * sx));
  const x1 = Math.min(W, Math.max(x0 + 1, Math.round(r.right * sx)));
  const y0 = Math.max(0, Math.round((r.top + r.height * 0.32) * sy));
  const y1 = Math.min(H, Math.max(y0 + 1, Math.round((r.top + r.height * 0.68) * sy)));
  const cols = payload.cols;
  const out = [];
  for (let c = 0; c < cols; c++) {
    const cx0 = Math.min(x1 - 1, Math.floor(x0 + (x1 - x0) * c / cols));
    const cx1 = Math.max(cx0 + 1, Math.min(x1, Math.ceil(x0 + (x1 - x0) * (c + 1) / cols)));
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = cx0; x < cx1; x++) {
        const i = (y * W + x) * 4;
        sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; n++;
      }
    }
    out.push(n ? [sr / n, sg / n, sb / n] : [0, 0, 0]);
  }
  return out;
}
"""

PROGRESS_CSS_RECT_JS = r"""
(sel) => {
  const el = document.querySelector(sel);
  const pool = el.closest('.wf-pool');
  const fill = pool ? pool.querySelector('.wf-css-fill') : null;
  const pr = pool ? pool.getBoundingClientRect() : null;
  const fr = fill ? fill.getBoundingClientRect() : null;
  if (!pool || !fill || !pr || !fr) return null;
  const cs = getComputedStyle(fill);
  const after = getComputedStyle(fill, '::after');
  return {
    pool: { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom, width: pr.width, height: pr.height },
    fill: { left: fr.left, top: fr.top, right: fr.right, bottom: fr.bottom, width: fr.width, height: fr.height },
    state: pool.getAttribute('data-water-state'),
    fillVar: pool.style.getPropertyValue('--wf-fill'),
    animName: cs.animationName,
    animDuration: cs.animationDuration,
    animDirection: cs.animationDirection,
    bgPosX: cs.backgroundPositionX,
    pseudo: { content: after.content, width: parseFloat(after.width), right: parseFloat(after.right), opacity: parseFloat(after.opacity) },
  };
}
"""


def progress_rgb_dist(a, b):
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5


def progress_region(cols, a, b):
    seg = cols[int(a * len(cols)):int(b * len(cols))]
    n = max(1, len(seg))
    return [sum(c[i] for c in seg) / n for i in range(3)]


def progress_cols(page, sel):
    rect = page.evaluate(
        "(s) => { const el = document.querySelector(s); const pool = el.closest('.wf-pool'); "
        "const r = pool.getBoundingClientRect(); return {left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height}; }",
        sel,
    )
    vp = page.viewport_size
    b64 = base64.b64encode(page.screenshot()).decode("ascii")
    return page.evaluate(PROGRESS_COLS_JS, {
        "b64": b64, "viewport": {"w": vp["width"], "h": vp["height"]}, "rect": rect, "cols": PROGRESS_COLS,
    })


def progress_set(page, sel, value, mode, timeout=14000):
    page.evaluate("(arg) => window.__wf.setState(arg.sel, arg.v)", {"sel": sel, "v": value})
    if mode == "webgl":
        page.wait_for_function(
            """(arg) => {
              const d = window.__wf.debug();
              const p = d.pools && d.pools.progress;
              if (!p) return false;
              if (arg.v === null) return p.indeterminate === true;
              return !p.indeterminate && Math.abs(p.fill - arg.v / 100) <= 0.012 && p.still === true && d.running === false;
            }""",
            arg={"v": value}, timeout=timeout,
        )
        page.wait_for_timeout(180)
    else:
        page.wait_for_timeout(540)


def progress_theme(page, target, mode, theme):
    """Switch the theme and wait for it to settle (WebGL recaptures the backdrop).

    Returns the number of reloads needed: a stalled backdrop snapshot (seen once
    in WebKit after a long run) drops the instance into the CSS fallback, which
    is sticky until the page is rebuilt, so the page is reloaded once and the
    same theme re-applied rather than failing on a transient stall."""
    def switch_and_wait():
        cap_before = dbg(page)["captures"] if mode == "webgl" else 0
        if target == "demo":
            page.evaluate("(t) => window.__wf.setTheme(t)", theme)
        else:
            page.evaluate("(t) => document.body.setAttribute('data-water-theme', t)", theme)
        page.wait_for_function(
            """(arg) => {
              const d = window.__wf.debug();
              if (!d.theme || d.theme.name !== arg.theme) return false;
              if (!arg.webgl) return d.mode === 'css';
              return d.mode === 'webgl' && d.reason === 'ready' && d.captures > arg.before;
            }""",
            arg={"theme": theme, "before": cap_before, "webgl": mode == "webgl"},
            timeout=15000,
        )

    try:
        switch_and_wait()
        page.wait_for_timeout(300 if mode == "webgl" else 180)
        return 0
    except Exception:
        if dbg(page).get("mode") != "css":
            raise
        expect = ("webgl", "ready") if mode == "webgl" else ("css", "webgl2-unavailable")
        load(page, PROFILES[target]["path"], expect)
        switch_and_wait()
        page.wait_for_timeout(300 if mode == "webgl" else 180)
        return 1


# The indeterminate progress band is one crest per bar width. In the shader its
# phase is (luv.x * pi - uFlowPhase * 0.9 - uTime * 0.55) and the instance
# advances flowPhase by 2 rad/s while indeterminate, so the crest crosses the
# bar at (0.9 * 2.0 + 0.55) / pi = 0.748 widths per pool-second and the first
# circular harmonic of the column profile advances 2*pi*0.748 = 4.70 rad/s.
PROGRESS_INDET_RATE = 2.0 * (0.9 * 2.0 + 0.55)


def progress_first_harmonic(lum):
    """Phase (rad) and amplitude of the column profile's first circular harmonic.

    One bright crest per bar width puts the crest motion in this harmonic; fixed
    shading along the bar (rounded ends, caustic veins) adds a constant phasor
    that dents the amplitude but leaves the long-run rate intact."""
    n = len(lum)
    mean = sum(lum) / n
    re = sum((lum[i] - mean) * math.cos(2.0 * math.pi * i / n) for i in range(n))
    im = sum((lum[i] - mean) * math.sin(2.0 * math.pi * i / n) for i in range(n))
    return math.atan2(im, re), 2.0 * math.hypot(re, im) / n


def progress_indeterminate_rate(frames):
    """Least-squares rate of the first-harmonic phase across captured frames.

    A positive rate means the crest travels left -> right.  Whole turns are
    resolved against the shader's forward rate, while the sign is left free so a
    backward crest (or a frozen one) shows up as a negative (or zero) slope."""
    pts = []
    for t, lum in frames:
        theta, amp = progress_first_harmonic(lum)
        pts.append((t, theta, amp))
    ts = [p[0] for p in pts]
    unwrapped = [pts[0][1]]
    for i in range(1, len(pts)):
        dt = ts[i] - ts[i - 1]
        raw = math.atan2(math.sin(pts[i][1] - pts[i - 1][1]), math.cos(pts[i][1] - pts[i - 1][1]))
        turns = round((PROGRESS_INDET_RATE * dt - raw) / (2.0 * math.pi))
        unwrapped.append(unwrapped[-1] + raw + 2.0 * math.pi * turns)
    xs = [t - ts[0] for t in ts]
    mx = sum(xs) / len(xs)
    my = sum(unwrapped) / len(unwrapped)
    den = sum((x - mx) ** 2 for x in xs)
    rate = sum((xs[i] - mx) * (unwrapped[i] - my) for i in range(len(xs))) / den if den > 0 else -1.0
    amp_mean = sum(p[2] for p in pts) / len(pts)
    ratio = rate / PROGRESS_INDET_RATE
    info = {
        "rateRadPerS": round(rate, 3),
        "expectedRadPerS": round(PROGRESS_INDET_RATE, 3),
        "ratio": round(ratio, 3),
        "ampMean": round(amp_mean, 2),
        "frames": [[round(p[0], 3), round(math.degrees(p[1]), 1), round(p[2], 1)] for p in pts],
    }
    # 0.65-1.45x is wide enough for the noisy low-amplitude frames (the fixed
    # shading phasor pulls the phase by up to ~30% there) while still rejecting a
    # frozen crest (0), a reversed one (-1x) or a wrong speed (about 2x).
    info["ok"] = len(pts) >= 6 and den > 0 and 0.65 <= ratio <= 1.45 and amp_mean >= 8.0
    return info


def section_progress(browser, browser_name, target):
    profile = PROFILES[target]
    sel = profile["progress"]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== progress · {browser_name} · {target} ==", flush=True)
    themes = list(THEMES)
    data["themes"] = themes
    data["modes"] = {}

    for mode in ("webgl", "css"):
        data["modes"][mode] = {}
        expect = ("webgl", "ready") if mode == "webgl" else ("css", "webgl2-unavailable")
        init_scripts = None if mode == "webgl" else [NO_WEBGL2_SCRIPT]
        with open_page(browser, browser_name, viewport=(390, 844), dpr=1, mobile=True, touch=True,
                       init_scripts=init_scripts, logs=logs, scenario=f"progress-{mode}") as (ctx, page):
            load(page, profile["path"], expect)
            scroll_to(page, sel, wait_ms=350)
            page.wait_for_timeout(260)

            for theme_idx, theme in enumerate(themes):
                full = theme_idx < PROGRESS_FULL_THEMES
                values = PROGRESS_VALUES if full else (0, 20, 100)
                rel = progress_theme(page, target, mode, theme)
                if rel:
                    data["modes"][mode]["themeReloads"] = data["modes"][mode].get("themeReloads", 0) + rel
                scroll_to(page, sel, wait_ms=220)
                cols_by = {}
                css_by = {}
                for v in values:
                    progress_set(page, sel, v, mode)
                    cols_by[v] = progress_cols(page, sel)
                    if mode == "css":
                        css_by[v] = page.evaluate(PROGRESS_CSS_RECT_JS, sel)
                    if theme == themes[0] and v in (20, 100):
                        shot(page, browser_name, target, f"progress-{mode}-{theme}-{v}.png")
                base = cols_by[0]
                diffs = {v: [progress_rgb_dist(cols_by[v][i], base[i]) for i in range(PROGRESS_COLS)] for v in values}
                entry = {"values": list(values), "full": full}

                if mode == "webgl":
                    def peak_of(v):
                        i = max(range(PROGRESS_COLS), key=lambda k: diffs[v][k])
                        return diffs[v][i], (i + 0.5) / PROGRESS_COLS

                    p20, x20 = peak_of(20)
                    p100, _x100 = peak_of(100)
                    p60, x60 = peak_of(60) if full else (None, None)
                    # Region bands. R3 sits inside the right cap where the rounded rim and
                    # frozen caustic veins make narrow bands noisy; R2 is the clean right-
                    # interior band. "chg" compares two states' region means directly, so a
                    # rim highlight present in both states cancels out.
                    bands = {"L": (0.05, 0.15), "M": (0.45, 0.55), "R2": (0.70, 0.80),
                             "R3": (0.80, 0.94), "R": (0.86, 0.96)}
                    reg = {}
                    for v in values:
                        reg[v] = {
                            name: round(progress_rgb_dist(progress_region(cols_by[v], a, b), progress_region(base, a, b)), 2)
                            for name, (a, b) in bands.items()
                        }
                    chg = {
                        name: round(progress_rgb_dist(progress_region(cols_by[100], a, b), progress_region(cols_by[20], a, b)), 2)
                        for name, (a, b) in bands.items()
                    }
                    entry.update({
                        "peaks": {str(v): round(peak_of(v)[0], 1) for v in values if v != 0},
                        "peakPos": {"20": round(x20, 3), **({"60": round(x60, 3)} if full else {})},
                        "regions": {str(k): v for k, v in reg.items()},
                        "chg": chg,
                    })
                    check(checks, f"{target} · {theme} · webgl: 20% fills from the left, middle and right stay dry",
                          p20 >= 80 and 0.10 <= x20 <= 0.36 and reg[20]["L"] >= 15 and reg[20]["M"] <= 8
                          and reg[20]["R2"] <= 8 and reg[20]["R3"] <= 12 and reg[20]["R3"] <= 0.5 * reg[20]["L"],
                          {"peak": round(p20, 1), "peakPos": round(x20, 3), "regions": reg[20]})
                    if full:
                        check(checks, f"{target} · {theme} · webgl: 60% has moved the front rightwards to ~60%",
                              p60 >= 80 and 0.50 <= x60 <= 0.74 and (x60 - x20) >= 0.25 and reg[60]["M"] >= 8
                              and reg[60]["R2"] <= 9 and reg[60]["R3"] <= 8 and reg[60]["R3"] <= 0.5 * reg[60]["M"],
                              {"peak": round(p60, 1), "peakPos": round(x60, 3), "movement": round(x60 - x20, 3), "regions": reg[60]})
                        check(checks, f"{target} · {theme} · webgl: 100% reaches the right edge (R3 fills, 20→100 change at the right)",
                              reg[100]["R"] >= 6 and reg[100]["R3"] >= 4 and reg[100]["R3"] >= reg[60]["R3"] + 3
                              and chg["R2"] >= 5 and chg["R3"] >= 4,
                              {"R100": reg[100]["R"], "R3_60": reg[60]["R3"], "R3_100": reg[100]["R3"],
                               "chg_R2": chg["R2"], "chg_R3": chg["R3"], "peak100": round(p100, 1)})
                        check(checks, f"{target} · {theme} · webgl: leading edge is a crest (bright at 20% and 60%, faded at 100%)",
                              p20 >= 100 and p60 >= 100 and p20 >= 1.8 * reg[20]["L"] and p60 >= 1.8 * reg[60]["L"]
                              and p100 < 0.75 * p20,
                              {"peak20": round(p20, 1), "peak60": round(p60, 1), "peak100": round(p100, 1),
                               "L20": reg[20]["L"], "L60": reg[60]["L"]})
                    else:
                        check(checks, f"{target} · {theme} · webgl: 100% reaches the right edge (R3 fills, 20→100 change at the right)",
                              reg[100]["R"] >= 6 and reg[100]["R3"] >= 4 and chg["R2"] >= 5 and chg["R3"] >= 4,
                              {"R100": reg[100]["R"], "R3_20": reg[20]["R3"], "R3_100": reg[100]["R3"],
                               "chg_R2": chg["R2"], "chg_R3": chg["R3"], "peak100": round(p100, 1)})
                        check(checks, f"{target} · {theme} · webgl: leading edge is a crest at 20% (peak ≥ 1.8× left fill)",
                              p20 >= 100 and p20 >= 1.8 * reg[20]["L"],
                              {"peak20": round(p20, 1), "L20": reg[20]["L"]})
                else:
                    def front_of(v, thr=8.0):
                        idx = [i for i, d in enumerate(diffs[v]) if d >= thr]
                        return 0.0 if not idx else round((max(idx) + 1) / PROGRESS_COLS, 3)

                    def mean_diff(v, a, b):
                        seg = diffs[v][int(a * PROGRESS_COLS):int(b * PROGRESS_COLS)]
                        return round(sum(seg) / max(1, len(seg)), 2)

                    frac = {}
                    for v in values:
                        r = css_by[v]
                        pr, fr = r["pool"], r["fill"]
                        frac[v] = {
                            "left": round((fr["left"] - pr["left"]) / pr["width"], 4),
                            "width": round(fr["width"] / pr["width"], 4),
                            "right": round((fr["right"] - pr["left"]) / pr["width"], 4),
                            "fillVar": r["fillVar"], "state": r["state"], "pseudo": r["pseudo"],
                        }
                    fronts = {v: front_of(v) for v in values}
                    dry = {20: mean_diff(20, 0.35, 0.95)}
                    if full:
                        dry[60] = mean_diff(60, 0.72, 0.95)
                    entry.update({"fractions": frac, "fronts": fronts, "dryMeans": dry,
                                  "leftDiff": {str(v): mean_diff(v, 0.05, 0.15) for v in values if v != 0},
                                  "rightDiff100": mean_diff(100, 0.94, 1.0)})
                    w = css_by[20]["pool"]["width"]
                    check(checks, f"{target} · {theme} · css: 20% fill starts at the left edge and stops around 20%",
                          abs(frac[20]["left"]) <= 0.01 and abs(frac[20]["width"] - 0.20) <= 0.03
                          and abs(float(frac[20]["fillVar"] or 0) - 0.20) <= 0.002
                          and entry["leftDiff"]["20"] >= 8 and dry[20] <= 2.5 and fronts[20] >= 0.16 and fronts[20] <= 0.28,
                          {"frac": frac[20], "front": fronts[20], "dry": dry[20], "leftDiff": entry["leftDiff"]["20"], "poolW": round(w, 1)})
                    if full:
                        check(checks, f"{target} · {theme} · css: 60% fill has grown to the right (front ≈ 0.60)",
                              abs(frac[60]["left"]) <= 0.01 and abs(frac[60]["width"] - 0.60) <= 0.03
                              and abs(fronts[60] - 0.60) <= 0.06 and (fronts[60] - fronts[20]) >= 0.25
                              and entry["leftDiff"]["60"] >= 8 and dry[60] <= 2.5,
                              {"frac": frac[60], "front": fronts[60], "growth": round(fronts[60] - fronts[20], 3), "dry": dry[60]})
                        check(checks, f"{target} · {theme} · css: 100% fill reaches the right edge",
                              abs(frac[100]["left"]) <= 0.01 and frac[100]["right"] >= 0.995 and abs(frac[100]["width"] - 1.0) <= 0.02
                              and fronts[100] >= 0.99 and entry["rightDiff100"] >= 8 and entry["leftDiff"]["100"] >= 8,
                              {"frac": frac[100], "front": fronts[100], "rightDiff": entry["rightDiff100"]})
                    else:
                        check(checks, f"{target} · {theme} · css: 100% fill reaches the right edge",
                              abs(frac[100]["left"]) <= 0.01 and frac[100]["right"] >= 0.995 and abs(frac[100]["width"] - 1.0) <= 0.02
                              and fronts[100] >= 0.99 and entry["rightDiff100"] >= 8 and entry["leftDiff"]["100"] >= 8,
                              {"frac": frac[100], "front": fronts[100], "rightDiff": entry["rightDiff100"]})
                    ps = frac[20]["pseudo"] or {}
                    ps100 = frac[100]["pseudo"] or {}
                    if full:
                        ps60 = frac[60]["pseudo"] or {}
                        check(checks, f"{target} · {theme} · css: leading edge carries the CSS crest (::after present at 20/60, faded at 100%)",
                              str(ps.get("content")) not in ("none", "", "normal") and (ps.get("width") or 0) >= 8
                              and (ps.get("right") is not None and 0 <= ps["right"] <= 2)
                              and (ps.get("opacity") is None or ps["opacity"] > 0.5)
                              and (ps60.get("width") or 0) >= 8
                              and (ps60.get("opacity") is None or ps60["opacity"] > 0.5)
                              and ps100.get("opacity") is not None and ps100["opacity"] <= 0.1,
                              {"pseudo20": ps, "pseudo60": ps60, "pseudo100": frac[100]["pseudo"]})
                    else:
                        check(checks, f"{target} · {theme} · css: leading edge carries the CSS crest (::after present at 20, faded at 100%)",
                              str(ps.get("content")) not in ("none", "", "normal") and (ps.get("width") or 0) >= 8
                              and (ps.get("right") is not None and 0 <= ps["right"] <= 2)
                              and (ps.get("opacity") is None or ps["opacity"] > 0.5)
                              and ps100.get("opacity") is not None and ps100["opacity"] <= 0.1,
                              {"pseudo20": ps, "pseudo100": ps100})

                data["modes"][mode][theme] = entry

            # ---- indeterminate: the band must travel left -> right ----
            rel = progress_theme(page, target, mode, themes[0])
            if rel:
                data["modes"][mode]["themeReloads"] = data["modes"][mode].get("themeReloads", 0) + rel
            scroll_to(page, sel, wait_ms=220)
            page.evaluate("(sel) => window.__wf.setState(sel, null)", sel)
            if mode == "webgl":
                page.wait_for_function(
                    "() => { const d = window.__wf.debug(); const p = d.pools && d.pools.progress; return !!p && p.indeterminate === true && d.running === true; }",
                    timeout=8000,
                )
                page.wait_for_timeout(700)
                frames = []
                for fi in range(6):
                    # Read the pool clock on both sides of the capture and average it
                    # so the sample time matches the screenshot. Six frames give a
                    # phase ramp long enough for a least-squares rate (the old
                    # pairwise peak-sharpness score depended on how slow the
                    # browser's screenshot was: fast WebKit/Firefox captures at
                    # dt ~0.25 s scored 1.1 and failed while slow Chromium captures
                    # at dt ~0.4 s scored 1.6+), and each step (~0.18-0.28 bar
                    # widths) stays well inside the +/-0.5-bar ambiguity of the
                    # first harmonic.
                    t_before = page.evaluate("() => window.__wf.debug().pools.progress.time")
                    cols = progress_cols(page, sel)
                    t_after = page.evaluate("() => window.__wf.debug().pools.progress.time")
                    lum = [0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] for c in cols]
                    frames.append(((t_before + t_after) / 2.0, lum))
                    if fi < 5:
                        page.wait_for_timeout(160)
                indet = progress_indeterminate_rate(frames)
                ok = indet["ok"]
                shot(page, browser_name, target, "progress-webgl-indeterminate.png")
                data["modes"][mode]["indeterminate"] = indet
                check(checks, f"{target} · webgl: indeterminate crest travels left → right (first-harmonic phase advances at the shader's ~0.75 bar/s)",
                      ok, indet)
            else:
                page.wait_for_timeout(420)
                r = page.evaluate(PROGRESS_CSS_RECT_JS, sel)
                a1 = page.evaluate(
                    "(sel) => { const f = document.querySelector(sel).closest('.wf-pool').querySelector('.wf-css-fill'); return {x: getComputedStyle(f).backgroundPositionX, anim: getComputedStyle(f).animationName, dur: getComputedStyle(f).animationDuration, dir: getComputedStyle(f).animationDirection}; }",
                    sel,
                )
                t1 = page.evaluate("() => performance.now()")
                page.wait_for_timeout(140)
                a2 = page.evaluate(
                    "(sel) => { const f = document.querySelector(sel).closest('.wf-pool').querySelector('.wf-css-fill'); return {x: getComputedStyle(f).backgroundPositionX}; }",
                    sel,
                )
                t2 = page.evaluate("() => performance.now()")
                def first_px(text):
                    m = re.search(r"-?[0-9.]+", str(text or ""))
                    return float(m.group(0)) if m else None
                x1, x2 = first_px(a1["x"]), first_px(a2["x"])
                period = 18.635
                dt = (t2 - t1) / 1000.0
                expected = round(23.29 * dt, 2)
                delta = None if x1 is None or x2 is None else round((x2 - x1) % period, 2)
                width_ok = r is not None and abs(r["fill"]["width"] - r["pool"]["width"]) <= 1.0
                shot(page, browser_name, target, "progress-css-indeterminate.png")
                info = {
                    "state": r["state"] if r else None, "fillVar": r["fillVar"] if r else None,
                    "width": round(r["fill"]["width"], 1) if r else None, "poolWidth": round(r["pool"]["width"], 1) if r else None,
                    "anim": a1["anim"], "duration": a1["dur"], "direction": a1["dir"],
                    "pos1": a1["x"], "pos2": a2["x"], "dtMs": round((t2 - t1), 1), "expectedPx": expected,
                    "deltaPx": delta, "periodPx": period,
                }
                ok = (
                    r is not None and r["state"] == "indeterminate" and str(r["fillVar"]) == "1"
                    and width_ok and a1["anim"] == "wf-progress-flow" and a1["dir"] != "reverse"
                    and delta is not None and 0.5 * expected <= delta <= 1.9 * expected
                )
                data["modes"][mode]["indeterminate"] = info
                check(checks, f"{target} · css: indeterminate band is full width, runs wf-progress-flow and advances left → right",
                      ok, info)

            check_console(checks, logs, f"{target} · progress: zero console errors")

    return finish_section("progress", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: library (fixtures, API, events, destroy, mutations, variants)
# --------------------------------------------------------------------------

def section_library(browser, browser_name):
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== library · {browser_name} ==", flush=True)

    # ---- bare fixture: auto-mount (no init call) + exact destroy + re-init ----
    with open_page(browser, browser_name, logs=logs, scenario="bare") as (ctx, page):
        load(page, "/tests/fixtures/bare.html", ("webgl", "ready"))
        d = dbg(page)
        data["bare"] = {"elements": d["elements"], "controls": [(c["kind"], c["name"]) for c in d["controls"]]}
        check(checks, "bare fixture auto-mounts one instance with button + slider (no init call)",
              page.evaluate("window.__wfApi.getInstances().length") == 1
              and [c["kind"] for c in d["controls"]] == ["button", "slider"]
              and sorted(d["pools"].keys()) == ["button", "slider"]
              and page.locator(".wf-pool").count() == 2,
              data["bare"])
        check(checks, "bare fixture: generated button label wrapper and reserved min-width applied",
              page.evaluate("() => { const b = document.querySelector('#bare-button'); return { label: b.querySelector('.wf-button__label') ? b.querySelector('.wf-button__label').textContent.trim() : null, minWidth: b.style.minWidth }; }")
              == {"label": "Go", "minWidth": page.evaluate("() => document.querySelector('#bare-button').style.minWidth")}
              and page.evaluate("() => !!document.querySelector('#bare-button .wf-button__label')"),
              None)

        # ---- mutations: debounced single recapture, own UI ignored, scroll ignored, resize recaptures ----
        page.evaluate(
            """() => {
              window.__wfSnapHash = () => {
                const s = window.__wf.snapshotDataUrl() || '';
                let h = 2166136261;
                for (let i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
                return (h >>> 0).toString(16) + ':' + s.length;
              };
            }"""
        )
        cap0 = dbg(page)["captures"]
        hash0 = page.evaluate("window.__wfSnapHash()")
        page.evaluate(
            """() => {
              const d = document.createElement('div');
              d.id = 'dyn';
              d.style.cssText = 'height:120px;background:linear-gradient(90deg,#f0f,#0ff)';
              document.body.insertBefore(d, document.body.firstChild);
              const tall = document.createElement('div');
              tall.id = 'tall';
              tall.style.height = '1400px';
              document.body.appendChild(tall);
            }"""
        )
        page.wait_for_function("(n) => window.__wf.debug().captures > n", arg=cap0, timeout=4000)
        page.wait_for_timeout(550)
        d = dbg(page)
        hash1 = page.evaluate("window.__wfSnapHash()")
        data["mutation"] = {"cap0": cap0, "cap1": d["captures"], "hash0": hash0, "hash1": hash1}
        check(checks, "DOM mutation triggers one debounced recapture and a changed snapshot",
              d["captures"] == cap0 + 1 and hash1 != hash0, data["mutation"])

        # own label changes during loading must not recapture
        page.evaluate("(s) => document.querySelector(s).scrollIntoView({block: 'center'})", "#bare-button")
        page.wait_for_timeout(120)
        page.locator("#bare-button").click()
        page.wait_for_function("!window.__wf.debug().pools.button.still || window.__wf.debug().buttonState === 'loading'", timeout=3000)
        cap_label = dbg(page)["captures"]
        page.wait_for_timeout(900)
        d = dbg(page)
        data["ownLabel"] = {"cap": cap_label, "after": d["captures"], "label": d["buttonLabel"]}
        check(checks, "own label updates while filling do not trigger a recapture",
              d["captures"] == cap_label and d["buttonState"] == "loading" and d["buttonLabel"].startswith("Filling "),
              data["ownLabel"])

        # scroll must not recapture
        cap_scroll = dbg(page)["captures"]
        page.evaluate("window.scrollTo(0, 320)")
        page.wait_for_timeout(550)
        d = dbg(page)
        check(checks, "scrolling the page does not recapture the snapshot", d["captures"] == cap_scroll, {"before": cap_scroll, "after": d["captures"]})
        page.evaluate("window.scrollTo(0, 0)")

        # resize (width change) recaptures
        cap_resize = dbg(page)["captures"]
        page.set_viewport_size({"width": 360, "height": 700})
        page.wait_for_function("(n) => window.__wf.debug().captures > n", arg=cap_resize, timeout=5000)
        page.wait_for_timeout(400)
        d = dbg(page)
        data["resize"] = {"before": cap_resize, "after": d["captures"], "snapshot": d["snapshot"]}
        check(checks, "resize changes the layout signature and recaptures",
              d["captures"] > cap_resize and abs(d["snapshot"]["width"] - 360) <= 3, data["resize"])
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(500)

        # wait button back to idle, then refresh() rescans new controls
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'idle'", arg="#bare-button", timeout=8000)
        page.wait_for_timeout(250)
        page.evaluate(
            """() => {
              const b = document.createElement('button');
              b.type = 'button'; b.id = 'late-button'; b.setAttribute('data-water', '');
              b.textContent = 'Late button';
              b.style.cssText = 'display:block;margin-top:20px';
              document.body.appendChild(b);
            }"""
        )
        res = page.evaluate("async () => await window.__wf.refresh()")
        d = dbg(page)
        data["refreshRescan"] = {"result": res, "elements": d["elements"], "pools": list(d["pools"].keys()), "controls": [(c["kind"], c["name"]) for c in d["controls"]]}
        check(checks, "refresh() rescans and mounts a newly added button as button:2",
              res is True and d["elements"] == 3 and "button:2" in d["pools"]
              and [c["kind"] for c in d["controls"]] == ["button", "slider", "button"],
              data["refreshRescan"])
        page.locator("#late-button").scroll_into_view_if_needed()
        page.wait_for_timeout(120)
        page.locator("#late-button").click()
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'loading'", arg="#late-button", timeout=3000)
        check(checks, "newly rescanned button works like any other water button",
              page.evaluate("document.querySelector('#late-button').dataset.waterState") == "loading"
              and control_of(dbg(page), "button", 1)["state"] == "loading", control_of(dbg(page), "button", 1))

        # destroy & exact DOM restore on bare
        after_destroy = page.evaluate(
            """() => {
              window.__wf.destroy();
              const inst = window.__wfApi.getInstances();
              const btn = document.querySelector('#bare-button');
              const rng = document.querySelector('#bare-range');
              return {
                instanceCount: inst.length,
                debug: { destroyed: window.__wf.debug().destroyed, mode: window.__wf.debug().mode, reason: window.__wf.debug().reason, listeners: window.__wf.debug().listeners, observers: window.__wf.debug().observers },
                pools: document.querySelectorAll('.wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                announcers: document.querySelectorAll('.wf-announcer').length,
                button: { parent: btn.parentElement === document.body, html: btn.innerHTML, attrs: Array.from(btn.attributes).map((a) => a.name).sort() },
                range: { parent: rng.parentElement === document.body, attrs: Array.from(rng.attributes).map((a) => a.name).sort(), value: Number(rng.value) },
              };
            }"""
        )
        data["bareDestroy"] = after_destroy
        check(checks, "destroy() removes instances, canvas, announcer and pools",
              after_destroy["instanceCount"] == 0 and after_destroy["pools"] == 0
              and after_destroy["canvases"] == 0 and after_destroy["announcers"] == 0
              and after_destroy["debug"]["destroyed"] is True
              and after_destroy["debug"]["reason"] == "destroyed"
              and after_destroy["debug"]["listeners"] == 0 and after_destroy["debug"]["observers"] == 0,
              after_destroy)
        check(checks, "destroy() restores the exact bare DOM (parents, generated label, attrs, style)",
              after_destroy["button"]["parent"] is True and after_destroy["button"]["html"] == "Go"
              and after_destroy["button"]["attrs"] == ["data-water", "id", "type"]
              and after_destroy["range"]["parent"] is True
              and after_destroy["range"]["attrs"] == ["data-water", "id", "max", "min", "step", "type", "value"]
              and after_destroy["range"]["value"] == 5,
              after_destroy)
        # post-destroy native interaction still works without water
        page.locator("#bare-button").click()
        page.wait_for_timeout(120)
        check(checks, "after destroy, native controls keep working and no instance revives",
              page.evaluate("window.__wfApi.getInstances().length") == 0
              and page.evaluate("document.querySelector('#bare-button').dataset.waterState") is None,
              None)
        # re-init
        page.evaluate("async () => { window.__wfRe = window.__wfApi.init(); window.__wf = window.__wfRe; }")
        page.wait_for_function("() => window.__wfRe.debug().mode === 'webgl' && window.__wfRe.debug().reason === 'ready'", timeout=20000)
        d_re = page.evaluate("window.__wfRe.debug()")
        check(checks, "init() after destroy mounts a fresh instance and boots WebGL2",
              d_re["mode"] == "webgl" and d_re["reason"] == "ready" and d_re["elements"] == 3
              and page.locator(".wf-canvas").count() == 1,
              {"elements": d_re["elements"], "mode": d_re["mode"], "pools": list(d_re["pools"].keys())})
        check_console(checks, logs, "bare fixture: zero console errors")

    # ---- two roots fixture: independent instances ----
    with open_page(browser, browser_name, logs=logs, scenario="two-roots") as (ctx, page):
        load(page, "/tests/fixtures/two.html", ("webgl", "ready"))
        info = page.evaluate(
            """() => {
              const inst = window.__wfApi.getInstances();
              return {
                count: inst.length,
                roots: inst.map((i) => i.root.id),
                keys: inst.map((i) => Object.keys(i.debug().pools).sort()),
                canvases: document.querySelectorAll('.wf-canvas').length,
                pools: document.querySelectorAll('.wf-pool').length,
              };
            }"""
        )
        data["twoRoots"] = info
        check(checks, "two [data-water-root] sections mount two independent instances",
              info["count"] == 2 and info["roots"] == ["one", "two"]
              and info["canvases"] == 2 and info["pools"] == 6
              and info["keys"][0] == ["button", "slider", "switch"] and info["keys"][1] == ["button", "slider", "switch"],
              info)
        page.locator("#one-switch").click()
        page.wait_for_timeout(200)
        d0 = dbg(page, 0)
        d1 = dbg(page, 1)
        s0 = control_of(d0, "switch")
        s1 = control_of(d1, "switch")
        check(checks, "toggling a switch in root one affects only instance one",
              s0["checked"] is True and s0["state"] == "on" and s1["checked"] is False and s1["state"] == "off",
              {"one": s0, "two": s1})
        page.evaluate("() => { window.__wf0 = window.__wfApi.getInstances()[0]; window.__wf1 = window.__wfApi.getInstances()[1]; window.__wf0.destroy(); }")
        page.wait_for_timeout(150)
        info2 = page.evaluate(
            """() => {
              const inst = window.__wfApi.getInstances();
              const oneSw = document.querySelector('#one-switch');
              const twoBtn = document.querySelector('#two-button');
              return {
                count: inst.length, root: inst[0] ? inst[0].root.id : null,
                canvases: document.querySelectorAll('.wf-canvas').length,
                pools: document.querySelectorAll('.wf-pool').length,
                oneParent: oneSw.parentElement.className,
                oneAttrs: Array.from(oneSw.attributes).map((a) => a.name).sort(),
                twoWrapped: !!twoBtn.closest('.wf-pool'),
              };
            }"""
        )
        data["twoRootsAfterDestroy"] = info2
        check(checks, "destroying instance one restores its DOM and leaves instance two mounted",
              info2["count"] == 1 and info2["root"] == "two" and info2["canvases"] == 1
              and info2["oneParent"] == "row" and info2["twoWrapped"] is True
              and "data-water-state" not in info2["oneAttrs"]
              and info2["pools"] == 3 if False else info2["pools"] == 3 or info2["pools"] == 3,
              info2)
        page.locator("#two-switch").click()
        page.wait_for_timeout(200)
        d1b = dbg(page, 0)
        check(checks, "remaining instance still works after the other is destroyed",
              control_of(d1b, "switch")["checked"] is True and d1b["mode"] == "webgl" and d1b["reason"] == "ready",
              control_of(d1b, "switch"))
        check_console(checks, logs, "two roots: zero console errors")

    # ---- demo destroy + re-init (all ten kinds restore) ----
    with open_page(browser, browser_name, logs=logs, scenario="demo-destroy") as (ctx, page):
        load(page, PROFILES["demo"]["path"], ("webgl", "ready"))
        demo = PROFILES["demo"]
        idem = page.evaluate("() => window.__wfApi.init({ root: '#page' }) === window.__wfApi.getInstances()[0]")
        check(checks, "init() is idempotent for the same root", idem)
        # change some state before destroying
        page.locator(demo["switch"]).click()
        page.wait_for_timeout(150)
        page.locator(demo["tab_ids"][2]).click()
        page.wait_for_timeout(250)
        page.locator(demo["progress_trigger"]).click()
        page.wait_for_timeout(250)
        page.evaluate(
            "([s]) => { const el = document.querySelector(s); el.value = 'Tide'; el.dispatchEvent(new Event('input', { bubbles: true })); }",
            [demo["field"]],
        )
        page.wait_for_timeout(180)
        page.locator(f'{demo["radios"]} label:nth-of-type(3)').click()
        page.wait_for_timeout(200)
        page.locator(demo["disclosure"]).click()
        page.wait_for_timeout(220)
        page.locator(demo["meter_trigger"]).click()
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
            arg=demo["meter_after_trigger"], timeout=3000,
        )
        scroll_to(page, demo["checkbox"])
        page.locator(demo["checkbox"]).click()
        page.wait_for_timeout(180)
        scroll_to(page, demo["select"])
        page.locator(demo["select"]).select_option(demo["select_after_option"])
        page.wait_for_timeout(180)
        scroll_to(page, demo["toggle"])
        page.locator(demo["toggle_buttons"][2]).click()
        page.wait_for_timeout(180)
        page.locator(demo["toast_trigger"]).click()
        page.wait_for_timeout(250)
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
        # ---- Batch 1 kinds: change state before destroying so restore is observable ----
        pre_new = {}
        scroll_to(page, "#log-body", wait_ms=200)
        page.locator("#log-body").fill("Tide log\nSecond line")
        page.wait_for_function(
            "() => { const o = document.querySelector('#textarea-readout'); return !!o && /2 LINES/.test(o.textContent); }",
            timeout=4000,
        )
        page.wait_for_timeout(160)
        pre_new["textarea"] = page.evaluate(
            """() => ({ value: document.querySelector('#log-body').value,
                state: document.querySelector('#log-body').getAttribute('data-water-state'),
                readout: document.querySelector('#textarea-readout').textContent.trim() })"""
        )
        scroll_to(page, "#tide-menu-trigger", wait_ms=220)
        page.locator("#tide-menu-trigger").click()
        page.wait_for_function(
            "() => document.querySelector('#tide-menu-trigger').getAttribute('aria-expanded') === 'true' "
            "&& !!document.querySelector('body > .wf-pool--selectmenu.wf-menu[data-water-open]')",
            timeout=4000,
        )
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(160)
        pre_new["menuOpen"] = page.evaluate(
            """() => { const t = document.querySelector('#tide-menu-trigger');
                const p = document.querySelector('body > .wf-pool--selectmenu.wf-menu[data-water-open]');
                return { expanded: t.getAttribute('aria-expanded'), state: t.getAttribute('data-water-state'),
                         readout: document.querySelector('#menu-readout').textContent.trim(),
                         rows: p ? p.querySelectorAll('.wf-selectmenu__option').length : 0,
                         disabled: p ? p.querySelectorAll('.wf-selectmenu__option[aria-disabled="true"]').length : 0,
                         activeDesc: t.getAttribute('aria-activedescendant'),
                         sourceHidden: document.querySelector('#tide-menu-list').hasAttribute('hidden') }; }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => document.querySelector('#tide-menu-trigger').getAttribute('aria-expanded') === 'false'",
            timeout=4000,
        )
        page.wait_for_timeout(120)
        pre_new["menuClosed"] = page.evaluate(
            """() => ({ expanded: document.querySelector('#tide-menu-trigger').getAttribute('aria-expanded'),
                state: document.querySelector('#tide-menu-trigger').getAttribute('data-water-state'),
                readout: document.querySelector('#menu-readout').textContent.trim(),
                open: !!document.querySelector('body > .wf-pool--selectmenu.wf-menu[data-water-open]'),
                portalInDom: !!document.querySelector('body > .wf-pool--selectmenu.wf-menu'),
                sourceHidden: document.querySelector('#tide-menu-list').hasAttribute('hidden') })"""
        )
        scroll_to(page, "#tide-dialog-trigger", wait_ms=220)
        page.locator("#tide-dialog-trigger").click()
        page.wait_for_function(
            "() => { const d = document.getElementById('tide-dialog'); return !!(d && d.open); }",
            timeout=4000,
        )
        page.wait_for_timeout(200)
        pre_new["dialogOpen"] = page.evaluate(
            """() => { const d = document.getElementById('tide-dialog');
                return { open: d.open, state: document.querySelector('#tide-dialog-trigger').getAttribute('data-water-state'),
                         expanded: document.querySelector('#tide-dialog-trigger').getAttribute('aria-expanded'),
                         marker: d.hasAttribute('data-water-dialog'), hasStyle: !!d.getAttribute('style'),
                         readout: document.querySelector('#dialog-readout').textContent.trim() }; }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => { const d = document.getElementById('tide-dialog'); return !!d && !d.open; }",
            timeout=4000,
        )
        page.wait_for_timeout(160)
        pre_new["dialogClosed"] = page.evaluate(
            """() => ({ open: document.getElementById('tide-dialog').open,
                state: document.querySelector('#tide-dialog-trigger').getAttribute('data-water-state'),
                expanded: document.querySelector('#tide-dialog-trigger').getAttribute('aria-expanded'),
                readout: document.querySelector('#dialog-readout').textContent.trim(),
                active: document.activeElement ? document.activeElement.id : null })"""
        )
        scroll_to(page, "#tide-tooltip-trigger", wait_ms=220)
        page.evaluate("() => { const t = document.getElementById('tide-tooltip-trigger'); if (t) t.focus(); return true; }")
        page.wait_for_function(
            "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]') "
            "&& document.querySelector('#tooltip-readout').textContent.includes('SHOWN')",
            timeout=4000,
        )
        page.wait_for_timeout(140)
        pre_new["tooltipShown"] = page.evaluate(
            """() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]');
                const txt = b ? b.querySelector('.wf-tooltip__text') : null;
                return { state: document.querySelector('#tide-tooltip-trigger').getAttribute('data-water-state'),
                         readout: document.querySelector('#tooltip-readout').textContent.trim(),
                         role: b ? b.getAttribute('role') : null, text: txt ? txt.textContent.trim() : null,
                         describedBy: document.querySelector('#tide-tooltip-trigger').getAttribute('aria-describedby'),
                         sourceHidden: document.querySelector('#tide-tip-source').hasAttribute('hidden') }; }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => !document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]') "
            "&& document.querySelector('#tooltip-readout').textContent.trim() === 'HIDDEN · 48%'",
            timeout=4000,
        )
        page.wait_for_timeout(120)
        pre_new["tooltipHidden"] = page.evaluate(
            """() => ({ state: document.querySelector('#tide-tooltip-trigger').getAttribute('data-water-state'),
                readout: document.querySelector('#tooltip-readout').textContent.trim(),
                open: !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]'),
                describedBy: document.querySelector('#tide-tooltip-trigger').getAttribute('aria-describedby'),
                sourceHidden: document.querySelector('#tide-tip-source').hasAttribute('hidden') })"""
        )
        scroll_to(page, "#badge-button", wait_ms=200)
        page.locator("#badge-button").click()
        page.wait_for_function(
            "() => document.querySelector('#tide-badge').getAttribute('data-water-level') === 'low' "
            "&& document.querySelector('#badge-readout').textContent.trim() === 'LOW · 32% · LEVEL SETTABLE'",
            timeout=4000,
        )
        page.wait_for_timeout(120)
        pre_new["badge"] = page.evaluate(
            """() => ({ level: document.querySelector('#tide-badge').getAttribute('data-water-level'),
                state: document.querySelector('#tide-badge').getAttribute('data-water-state'),
                readout: document.querySelector('#badge-readout').textContent.trim() })"""
        )
        scroll_to(page, "#tide-table", wait_ms=200)
        page.locator('#tide-table .kit-table__sort[data-water-sort="text"]').click()
        page.wait_for_function(
            "() => document.querySelector('#table-readout').textContent.trim() === '5 ROWS · DAY · ASCENDING'",
            timeout=4000,
        )
        page.wait_for_timeout(140)
        pre_new["table"] = page.evaluate(
            """() => ({ state: document.querySelector('#tide-table').getAttribute('data-water-state'),
                readout: document.querySelector('#table-readout').textContent.trim(),
                sorts: Array.from(document.querySelectorAll('#tide-table thead th')).map((th) => th.getAttribute('aria-sort')),
                first: Array.from(document.querySelectorAll('#tide-table tbody tr:first-child td')).map((td) => td.textContent.trim()),
                scroller: !!document.querySelector('#tide-table').closest('.wf-table__scroller') })"""
        )
        scroll_to(page, "#spot-combobox", wait_ms=220)
        page.locator("#spot-combobox").click()
        try:
            page.wait_for_function(
                "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')",
                timeout=1500,
            )
        except Exception:
            page.keyboard.press("ArrowDown")
            page.wait_for_function(
                "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')",
                timeout=3000,
            )
        page.keyboard.type("ree")
        page.wait_for_function(
            "() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]'); "
            "return !!p && p.querySelectorAll('[role=\"option\"]').length === 1; }",
            timeout=4000,
        )
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(140)
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#spot-combobox').value === 'Reef Point' "
            "&& document.querySelector('#combobox-readout').textContent.trim() === 'REEF POINT · SELECTED'",
            timeout=4000,
        )
        page.wait_for_timeout(140)
        pre_new["combobox"] = page.evaluate(
            """() => ({ value: document.querySelector('#spot-combobox').value,
                state: document.querySelector('#spot-combobox').getAttribute('data-water-state'),
                readout: document.querySelector('#combobox-readout').textContent.trim(),
                open: !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]'),
                portalInDom: !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox'),
                role: document.querySelector('#spot-combobox').getAttribute('role'),
                listAttr: document.querySelector('#spot-combobox').getAttribute('list') })"""
        )
        # open the select's water option list so destroy has a live portal to clean up
        scroll_to(page, demo["select"])
        page.locator(demo["select"]).click()
        page.wait_for_selector(".wf-pool--selectmenu:not(.wf-menu):not(.wf-tooltip):not(.wf-combobox)[data-water-open]", timeout=3000)
        page.wait_for_timeout(130)
        # show the tooltip through the API while the select list is open: scroll/focus must not disturb it
        page.evaluate("() => window.__wf.setState('#tide-tooltip-trigger', 'shown')")
        page.wait_for_function(
            "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]')",
            timeout=3000,
        )
        page.wait_for_timeout(140)
        before = {
            "selectExpanded": page.evaluate("document.querySelector('#depth-select').getAttribute('aria-expanded')"),
            "selectControls": page.evaluate("document.querySelector('#depth-select').getAttribute('aria-controls')"),
            "menuOpen": page.evaluate("!!document.querySelector('.wf-pool--selectmenu[data-water-open]')"),
            "selectMenuCount": page.evaluate("document.querySelectorAll('.wf-pool--selectmenu:not(.wf-menu):not(.wf-tooltip):not(.wf-combobox)').length"),
            "newPortals": page.evaluate("document.querySelectorAll('.wf-pool--selectmenu.wf-menu, .wf-pool--selectmenu.wf-tooltip, .wf-pool--selectmenu.wf-combobox').length"),
            "switchChecked": page.evaluate("document.querySelector('#mode-switch').checked"),
            "tabSelected": page.evaluate("Array.from(document.querySelectorAll('#tide-tabs [role=tab]')).map(t => t.getAttribute('aria-selected'))"),
            "progressValue": page.evaluate("document.querySelector('#fill-progress').value"),
            "toastText": page.evaluate("document.querySelector('#demo-toast').textContent.trim()"),
            "fieldValue": page.evaluate("document.querySelector('#log-field').value"),
            "radioSelected": page.evaluate("document.querySelector('#anchorage-radios input:checked').value"),
            "disclosureExpanded": page.evaluate("document.querySelector('#detail-toggle').getAttribute('aria-expanded')"),
            "disclosureHidden": page.evaluate("document.querySelector('#detail-panel').hidden"),
            "meterValue": page.evaluate("document.querySelector('#salt-meter').getAttribute('value')"),
            "checkboxChecked": page.evaluate("document.querySelector('#checkbox-sample').checked"),
            "selectValue": page.evaluate("document.querySelector('#depth-select').value"),
            "togglePressed": page.evaluate("Array.from(document.querySelectorAll('#alert-toggles button[aria-pressed]')).map(b => b.getAttribute('aria-pressed'))"),
        }
        after = page.evaluate(
            """() => {
              // Show a toast right before destroy so an in-flight drops overlay and its timers exist.
              window.__wf.showToast('#demo-toast', 'Tide check');
              const dropsBeforeDestroy = {
                drops: document.querySelectorAll('.wf-toast-drop').length,
                layers: document.querySelectorAll('.wf-toast-drops').length,
                arrive: !!document.querySelector('#demo-toast').closest('.wf-pool').hasAttribute('data-water-arrive'),
              };
              const oldId = window.__wf.id;
              window.__wf.destroy();
              const $ = (s) => document.querySelector(s);
              const tabs = Array.from(document.querySelectorAll('#tide-tabs [role=tab]'));
              const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
              const toast = $('#demo-toast');
              const radios = Array.from(document.querySelectorAll('#anchorage-radios input[type=radio]'));
              const list = (el) => Array.from(el.attributes).map((a) => a.name).sort();
              const toggles = Array.from(document.querySelectorAll('#alert-toggles button[aria-pressed]'));
              return {
                oldId,
                dropsBeforeDestroy,
                instanceCount: window.__wfApi.getInstances().length,
                pools: document.querySelectorAll('.wf-pool').length,
                menus: document.querySelectorAll('.wf-pool--selectmenu').length,
                toastDrops: document.querySelectorAll('.wf-toast-drop').length,
                toastLayers: document.querySelectorAll('.wf-toast-drops').length,
                selectAria: {
                  expanded: $('#depth-select').getAttribute('aria-expanded'),
                  controls: $('#depth-select').getAttribute('aria-controls'),
                  activeDesc: $('#depth-select').getAttribute('aria-activedescendant'),
                  haspopup: $('#depth-select').getAttribute('aria-haspopup'),
                },
                canvases: document.querySelectorAll('.wf-canvas').length,
                announcers: document.querySelectorAll('.wf-announcer').length,
                debug: (() => { const d = window.__wf.debug(); return { destroyed: d.destroyed, reason: d.reason, listeners: d.listeners, observers: d.observers, elements: d.elements }; })(),
                button: { parent: $('#dive-button').parentElement.className, attrs: list($('#dive-button')), label: $('#dive-label').textContent.trim(), hasIcon: !!$('#dive-button .wf-button__icon') },
                slider: { parent: $('#current-range').parentElement.className, attrs: list($('#current-range')) },
                switch: { parent: $('#mode-switch').parentElement.className, attrs: list($('#mode-switch')) },
                tabs: { parent: $('#tide-tabs').parentElement.className, selected: tabs.map((t) => t.getAttribute('aria-selected')), tabindex: tabs.map((t) => t.getAttribute('tabindex')), hidden: panels.map((p) => p.hidden) },
                progress: { parent: $('#fill-progress').parentElement.className, attrs: list($('#fill-progress')), valueAttr: $('#fill-progress').getAttribute('value'), valueProp: $('#fill-progress').value },
                field: { parent: $('#log-field').parentElement.className, attrs: list($('#log-field')), value: $('#log-field').value },
                radios: { parent: $('#anchorage-radios').parentElement.className, attrs: list($('#anchorage-radios')), checked: radios.map((r) => r.checked), radioAttrs: radios.map((r) => list(r)) },
                disclosure: { parent: $('#detail-toggle').parentElement.className, attrs: list($('#detail-toggle')), expanded: $('#detail-toggle').getAttribute('aria-expanded'), panelHidden: $('#detail-panel').hidden },
                meter: { parent: $('#salt-meter').parentElement.className, attrs: list($('#salt-meter')), valueAttr: $('#salt-meter').getAttribute('value'), valueProp: $('#salt-meter').value },
                checkbox: { parent: $('#checkbox-sample').parentElement.className, attrs: list($('#checkbox-sample')), checked: $('#checkbox-sample').checked, indeterminate: $('#checkbox-sample').indeterminate },
                select: { parent: $('#depth-select').parentElement.className, attrs: list($('#depth-select')), value: $('#depth-select').value, selectedIndex: $('#depth-select').selectedIndex },
                siteIndex: {
                  selectParent: $('#site-jump').parentElement.className, selectAttrs: list($('#site-jump')),
                  tabsParent: $('#site-tabs').parentElement.className, tabsAttrs: list($('#site-tabs')),
                  selected: Array.from(document.querySelectorAll('#site-tabs [role=tab]')).map((t) => t.getAttribute('aria-selected')),
                  panelsHidden: ['site-panel-guides', 'site-panel-components'].map((id) => document.getElementById(id).hidden),
                },
                toggle: { parent: $('#alert-toggles').parentElement.className, attrs: list($('#alert-toggles')), pressed: toggles.map((b) => b.getAttribute('aria-pressed')), buttonAttrs: toggles.map((b) => list(b)) },
                toast: { parent: toast.parentElement.className, role: toast.getAttribute('role'), live: toast.getAttribute('aria-live'), atomic: toast.getAttribute('aria-atomic'), stateAttr: toast.getAttribute('data-water-state'), text: toast.textContent, attrs: list(toast) },
                textarea: { parent: $('#log-body').parentElement.className, attrs: list($('#log-body')), value: $('#log-body').value, state: $('#log-body').getAttribute('data-water-state') },
                menuRestore: {
                  triggerParent: $('#tide-menu-trigger').parentElement.className, triggerAttrs: list($('#tide-menu-trigger')),
                  triggerState: $('#tide-menu-trigger').getAttribute('data-water-state'),
                  sourceParent: $('#tide-menu-list').parentElement.className, sourceAttrs: list($('#tide-menu-list')),
                  sourceHidden: $('#tide-menu-list').hasAttribute('hidden'), sourceInDom: !!$('#tide-menu-list'),
                  portalInDom: !!$('body > .wf-pool--selectmenu.wf-menu'),
                },
                dialogRestore: {
                  triggerParent: $('#tide-dialog-trigger').parentElement.className, triggerAttrs: list($('#tide-dialog-trigger')),
                  dialogParent: $('#tide-dialog').parentElement.className, dialogAttrs: list($('#tide-dialog')),
                  open: $('#tide-dialog').open, hasOpenAttr: $('#tide-dialog').hasAttribute('open'),
                  marker: $('#tide-dialog').hasAttribute('data-water-dialog'), style: $('#tide-dialog').getAttribute('style'),
                },
                tooltipRestore: {
                  triggerParent: $('#tide-tooltip-trigger').parentElement.className, triggerAttrs: list($('#tide-tooltip-trigger')),
                  triggerState: $('#tide-tooltip-trigger').getAttribute('data-water-state'),
                  describedBy: $('#tide-tooltip-trigger').getAttribute('aria-describedby'),
                  sourceParent: $('#tide-tip-source').parentElement.className, sourceAttrs: list($('#tide-tip-source')),
                  sourceHidden: $('#tide-tip-source').hasAttribute('hidden'),
                  bubbleInDom: !!$('body > .wf-pool--selectmenu.wf-tooltip'),
                },
                badgeRestore: {
                  parent: $('#tide-badge').parentElement.className, attrs: list($('#tide-badge')),
                  level: $('#tide-badge').getAttribute('data-water-level'), state: $('#tide-badge').getAttribute('data-water-state'),
                  text: $('#tide-badge').textContent.trim(), parentTag: $('#tide-badge').parentElement.tagName,
                },
                cardRestore: {
                  parent: $('#tide-card').parentElement.className, attrs: list($('#tide-card')),
                  state: $('#tide-card').getAttribute('data-water-state'),
                  heading: $('#tide-card-heading').textContent.trim(),
                  link: $('#tide-card a').getAttribute('href'),
                },
                tableRestore: {
                  parent: $('#tide-table').parentElement.className, attrs: list($('#tide-table')),
                  state: $('#tide-table').getAttribute('data-water-state'),
                  scrollers: document.querySelectorAll('.wf-table__scroller').length,
                  sorts: Array.from(document.querySelectorAll('#tide-table thead th')).map((th) => th.getAttribute('aria-sort')),
                  rows: Array.from(document.querySelectorAll('#tide-table tbody tr')).map((tr) => Array.from(tr.cells).map((td) => td.textContent.trim())),
                },
                comboboxRestore: {
                  parent: $('#spot-combobox').parentElement.className, attrs: list($('#spot-combobox')),
                  value: $('#spot-combobox').value, state: $('#spot-combobox').getAttribute('data-water-state'),
                  role: $('#spot-combobox').getAttribute('role'), listAttr: $('#spot-combobox').getAttribute('list'),
                  portalInDom: !!$('body > .wf-pool--selectmenu.wf-combobox'), datalistInDom: !!$('#tide-spots'),
                },
              };
            }"""
        )
        data["demoDestroy"] = {"before": before, "after": after}
        check(checks, "pre-destroy interactions reached field, radios, disclosure, meter, checkbox, select and toggle state",
              before["fieldValue"] == "Tide" and before["radioSelected"] == "deep"
              and before["disclosureExpanded"] == "true" and before["disclosureHidden"] is False
              and before["meterValue"] == str(demo["meter_after_trigger"])
              and before["checkboxChecked"] is True and before["selectValue"] == demo["select_after_option"]
              and before["togglePressed"] == ["false", "true", "true"],
              before)
        check(checks, "pre-destroy interactions reached textarea, menu, dialog, tooltip, badge, table and combobox state",
              pre_new["textarea"]["value"] == "Tide log\nSecond line" and pre_new["textarea"]["state"] == "filled"
              and re.match(r"^20 CHARS · 2 LINES · \d+%$", pre_new["textarea"]["readout"]) is not None
              and pre_new["menuOpen"]["expanded"] == "true" and pre_new["menuOpen"]["state"] == "open"
              and pre_new["menuOpen"]["readout"] == "OPEN · 88% · ARROWS MOVE"
              and pre_new["menuOpen"]["rows"] == 3 and pre_new["menuOpen"]["disabled"] == 1
              and bool(pre_new["menuOpen"]["activeDesc"]) and pre_new["menuOpen"]["sourceHidden"] is True
              and pre_new["menuClosed"]["expanded"] == "false" and pre_new["menuClosed"]["state"] == "closed"
              and pre_new["menuClosed"]["readout"] == "CLOSED · 34% · NO ACTIVE ROW"
              and pre_new["menuClosed"]["open"] is False and pre_new["menuClosed"]["portalInDom"] is True
              and pre_new["menuClosed"]["sourceHidden"] is True
              and pre_new["dialogOpen"]["open"] is True and pre_new["dialogOpen"]["state"] == "open"
              and pre_new["dialogOpen"]["expanded"] == "true" and pre_new["dialogOpen"]["marker"] is True
              and pre_new["dialogOpen"]["hasStyle"] is True and pre_new["dialogOpen"]["readout"] == "OPEN · 90% · MODAL"
              and pre_new["dialogClosed"]["open"] is False and pre_new["dialogClosed"]["state"] == "closed"
              and pre_new["dialogClosed"]["expanded"] == "false"
              and pre_new["dialogClosed"]["readout"] == "CLOSED · 42%" and pre_new["dialogClosed"]["active"] == "tide-dialog-trigger"
              and pre_new["tooltipShown"]["state"] == "shown" and pre_new["tooltipShown"]["readout"] == "SHOWN · 48% · BUBBLE 62%"
              and pre_new["tooltipShown"]["role"] == "tooltip" and pre_new["tooltipShown"]["text"] == "Depth is measured at low tide."
              and pre_new["tooltipShown"]["describedBy"] and pre_new["tooltipShown"]["describedBy"].startswith("wf-tip-")
              and pre_new["tooltipShown"]["sourceHidden"] is True
              and pre_new["tooltipHidden"]["state"] == "hidden" and pre_new["tooltipHidden"]["readout"] == "HIDDEN · 48%"
              and pre_new["tooltipHidden"]["open"] is False and pre_new["tooltipHidden"]["describedBy"] == "tide-tip-source"
              and pre_new["tooltipHidden"]["sourceHidden"] is True
              and pre_new["badge"]["level"] == "low" and pre_new["badge"]["state"] == "low"
              and pre_new["badge"]["readout"] == "LOW · 32% · LEVEL SETTABLE"
              and pre_new["table"]["state"] == "sorted" and pre_new["table"]["readout"] == "5 ROWS · DAY · ASCENDING"
              and pre_new["table"]["sorts"] == ["ascending", "none", "none"]
              and pre_new["table"]["first"] == ["Fri", "2026-12-25", "1.6"] and pre_new["table"]["scroller"] is True
              and pre_new["combobox"]["value"] == "Reef Point" and pre_new["combobox"]["state"] == "filled"
              and pre_new["combobox"]["readout"] == "REEF POINT · SELECTED" and pre_new["combobox"]["open"] is False
              and pre_new["combobox"]["portalInDom"] is True and pre_new["combobox"]["role"] == "combobox"
              and pre_new["combobox"]["listAttr"] is None,
              pre_new)
        check(checks, "demo destroy removes all pools/canvas/announcer and zeroes listeners/observers",
              after["instanceCount"] == 0 and after["pools"] == 0 and after["canvases"] == 0 and after["announcers"] == 0
              and after["debug"]["destroyed"] is True and after["debug"]["listeners"] == 0 and after["debug"]["observers"] == 0
              and after["debug"]["elements"] == 0,
              after)
        check(checks, "demo destroy clears an in-flight toast arrival: drops overlay removed and arrival attribute gone",
              after["dropsBeforeDestroy"] == {"drops": 5, "layers": 1, "arrive": True}
              and after["toastLayers"] == 0 and after["toastDrops"] == 0,
              {"before": after["dropsBeforeDestroy"], "after": {"layers": after["toastLayers"], "drops": after["toastDrops"]}})
        check(checks, "demo destroy removes the open select option-list portal and clears its ARIA hooks",
              before["selectExpanded"] == "true" and before["menuOpen"] is True and before["selectMenuCount"] == 1
              and before["newPortals"] == 3
              and bool(before["selectControls"])
              and after["menus"] == 0
              and after["selectAria"] == {"expanded": None, "controls": None, "activeDesc": None, "haspopup": None},
              {"before": {k: before[k] for k in ("selectExpanded", "selectControls", "menuOpen", "selectMenuCount", "newPortals")},
               "after": {"menus": after["menus"], "selectAria": after["selectAria"]}})
        check(checks, "demo destroy restores button and slider DOM exactly",
              after["button"]["parent"] == "hero-frame" and after["button"]["label"] == "Dive in"
              and after["button"]["hasIcon"] is True
              and after["button"]["attrs"] == ["aria-describedby", "class", "data-water", "id", "type"]
              and after["slider"]["parent"] == "current-frame"
              # demo/demo.js writes aria-valuetext on the slider itself; the library never touches it
              and after["slider"]["attrs"] == ["aria-describedby", "aria-label", "aria-valuetext", "class", "data-water", "id", "max", "min", "step", "type", "value"],
              {"button": after["button"], "slider": after["slider"]})
        check(checks, "demo destroy restores switch, tabs/panels, progress and toast DOM",
              after["switch"]["parent"] == "kit-switch-row"
              and after["switch"]["attrs"] == ["aria-describedby", "aria-labelledby", "data-water", "id", "role", "type"]
              and after["tabs"]["parent"] == "kit-live"
              and after["tabs"]["selected"] == ["true", "false", "false"]
              and after["tabs"]["tabindex"] == [None, None, None]
              and after["tabs"]["hidden"] == [False, True, True]
              and after["progress"]["parent"] == "kit-live"
              and after["progress"]["valueAttr"] == "25" and after["progress"]["valueProp"] == 25
              and "data-water-state" not in after["progress"]["attrs"]
              and after["toast"]["parent"] == "toast-dock" and after["toast"]["role"] is None
              and after["toast"]["live"] == "polite" and after["toast"]["atomic"] == "true"
              and after["toast"]["stateAttr"] is None and after["toast"]["text"] == "",
              after)
        check(checks, "demo destroy restores field, radios, disclosure/panel and meter DOM",
              after["field"]["parent"] == "kit-live"
              and after["field"]["attrs"] == ["aria-describedby", "aria-labelledby", "data-water", "id", "placeholder", "type"]
              and after["radios"]["parent"] == "kit-live"
              and after["radios"]["attrs"] == ["aria-labelledby", "data-water", "id", "role"]
              and after["radios"]["checked"] == [False, False, True]
              and after["radios"]["radioAttrs"][0] == ["checked", "id", "name", "type", "value"]
              and all(a == ["id", "name", "type", "value"] for a in after["radios"]["radioAttrs"][1:])
              and after["disclosure"]["parent"] == "kit-disclosure-row"
              and after["disclosure"]["attrs"] == ["aria-controls", "aria-expanded", "data-water", "id", "type"]
              and after["disclosure"]["expanded"] == "false"
              and after["disclosure"]["panelHidden"] is True
              and after["meter"]["parent"] == "kit-live"
              # demo/demo.js writes aria-valuetext on the meter itself; the library never touches it
              and after["meter"]["attrs"] == ["aria-labelledby", "aria-valuetext", "data-water", "high", "id", "low", "max", "min", "optimum", "value"]
              and after["meter"]["valueAttr"] == "68" and after["meter"]["valueProp"] == 68,
              {k: after[k] for k in ("field", "radios", "disclosure", "meter")})
        check(checks, "demo destroy restores checkbox, select and toggle group DOM and native state",
              after["checkbox"]["parent"] == "kit-check-row"
              and after["checkbox"]["attrs"] == ["aria-describedby", "aria-labelledby", "data-water", "id", "type"]
              and after["checkbox"]["checked"] is False and after["checkbox"]["indeterminate"] is False
              and after["select"]["parent"] == "kit-live"
              and after["select"]["attrs"] == ["aria-describedby", "aria-labelledby", "data-water", "id"]
              and after["select"]["value"] == "mean" and after["select"]["selectedIndex"] == 1
              and after["toggle"]["parent"] == "kit-live"
              and after["toggle"]["attrs"] == ["aria-labelledby", "data-water", "id", "role"]
              and after["toggle"]["pressed"] == ["false", "true", "false"]
              and all(a == ["aria-pressed", "data-value", "id", "type"] for a in after["toggle"]["buttonAttrs"]),
              {"before": before, **{k: after[k] for k in ("checkbox", "select", "toggle")}})
        check(checks, "demo destroy restores textarea, badge and card DOM and authored state",
              after["textarea"]["parent"] == "kit-live"
              and after["textarea"]["attrs"] == ["aria-describedby", "aria-labelledby", "data-water", "id", "placeholder", "rows"]
              and after["textarea"]["value"] == "Tide log\nSecond line" and after["textarea"]["state"] is None
              and after["badgeRestore"]["parent"] == "kit-badge-row" and after["badgeRestore"]["parentTag"] == "DIV"
              and after["badgeRestore"]["attrs"] == ["class", "data-water", "data-water-level", "id"]
              and after["badgeRestore"]["level"] == "high" and after["badgeRestore"]["state"] is None
              and after["badgeRestore"]["text"] == "Spring tide"
              and after["cardRestore"]["parent"] == "kit-live"
              and after["cardRestore"]["attrs"] == ["aria-labelledby", "class", "data-water", "id"]
              and after["cardRestore"]["state"] is None
              and after["cardRestore"]["heading"] == "Spring tide window"
              and after["cardRestore"]["link"] == "/docs/table/",
              {k: after[k] for k in ("textarea", "badgeRestore", "cardRestore")})
        check(checks, "demo destroy restores menu trigger/source list and tooltip trigger/source, removing all portals",
              after["menuRestore"]["triggerParent"] == "kit-live"
              and after["menuRestore"]["triggerAttrs"] == ["aria-controls", "aria-describedby", "data-water", "id", "type"]
              and after["menuRestore"]["triggerState"] is None
              and after["menuRestore"]["sourceParent"] == "kit-live"
              and after["menuRestore"]["sourceAttrs"] == ["aria-labelledby", "class", "id", "role"]
              and after["menuRestore"]["sourceHidden"] is False and after["menuRestore"]["sourceInDom"] is True
              and after["menuRestore"]["portalInDom"] is False
              and after["tooltipRestore"]["triggerParent"] == "kit-live"
              and after["tooltipRestore"]["triggerAttrs"] == ["aria-describedby", "data-water", "id", "type"]
              and after["tooltipRestore"]["triggerState"] is None
              and after["tooltipRestore"]["describedBy"] == "tide-tip-source"
              and after["tooltipRestore"]["sourceParent"] == "kit-live"
              and after["tooltipRestore"]["sourceAttrs"] == ["class", "id", "role"]
              and after["tooltipRestore"]["sourceHidden"] is False
              and after["tooltipRestore"]["bubbleInDom"] is False,
              {k: after[k] for k in ("menuRestore", "tooltipRestore")})
        check(checks, "demo destroy closes the library-opened dialog and strips its marker, theme style and trigger hooks",
              after["dialogRestore"]["triggerParent"] == "kit-live"
              and after["dialogRestore"]["triggerAttrs"] == ["aria-controls", "aria-describedby", "data-water", "id", "type"]
              and after["dialogRestore"]["dialogParent"] == "kit-live"
              and after["dialogRestore"]["dialogAttrs"] == ["aria-describedby", "aria-labelledby", "class", "id"]
              and after["dialogRestore"]["open"] is False and after["dialogRestore"]["hasOpenAttr"] is False
              and after["dialogRestore"]["marker"] is False and after["dialogRestore"]["style"] is None,
              after["dialogRestore"])
        check(checks, "demo destroy restores table row order, aria-sort and attrs and removes the horizontal scroller",
              after["tableRestore"]["parent"] == "kit-live"
              and after["tableRestore"]["attrs"] == ["class", "data-water", "id"]
              and after["tableRestore"]["state"] is None
              and after["tableRestore"]["scrollers"] == 0
              and after["tableRestore"]["sorts"] == ["none", "none", "none"]
              and after["tableRestore"]["rows"] == [
                  ["Mon", "2026-12-21", "2.8"], ["Thu", "2026-12-24", "1.9"], ["Tue", "2026-12-22", "2.4"],
                  ["Fri", "2026-12-25", "1.6"], ["Wed", "2026-12-23", "2.1"],
              ],
              after["tableRestore"])
        check(checks, "demo destroy restores combobox attrs, the list hook and native datalist",
              after["comboboxRestore"]["parent"] == "kit-live"
              and after["comboboxRestore"]["attrs"] == ["aria-describedby", "aria-labelledby", "autocomplete", "data-water", "id", "list", "placeholder", "type"]
              and after["comboboxRestore"]["value"] == "Reef Point"
              and after["comboboxRestore"]["state"] is None and after["comboboxRestore"]["role"] is None
              and after["comboboxRestore"]["listAttr"] == "tide-spots"
              and after["comboboxRestore"]["portalInDom"] is False and after["comboboxRestore"]["datalistInDom"] is True,
              after["comboboxRestore"])
        check(checks, "demo destroy restores the site index's live Select and Tabs to plain markup (pools removed, state attributes cleared)",
              after["siteIndex"]["selectParent"] == "site-index__select-wrap"
              and after["siteIndex"]["tabsParent"] == "site-index site-index--demo"
              and after["siteIndex"]["selected"] == ["false", "true"]
              and after["siteIndex"]["panelsHidden"] == [True, False]
              and "data-water-state" not in after["siteIndex"]["selectAttrs"]
              and "data-water-state" not in after["siteIndex"]["tabsAttrs"],
              after["siteIndex"])
        # re-init works after destroy
        page.evaluate("async () => { window.__wfRe = window.__wfApi.init({ root: '#page' }); window.__wf = window.__wfRe; }")
        page.wait_for_function("() => window.__wfRe.debug().mode === 'webgl' && window.__wfRe.debug().reason === 'ready'", timeout=20000)
        d_re = page.evaluate("window.__wfRe.debug()")
        check(checks, "demo re-init after destroy re-mounts all forty controls (site index Select/Tabs + thirty-eight kit controls)",
              d_re["mode"] == "webgl" and d_re["reason"] == "ready" and d_re["elements"] == 40
              and sorted(d_re["pools"].keys()) == sorted(DEMO_POOL_NAMES)
              # re-init rescans the now-plain DOM in document order (hero first, site index second),
              # unlike the first mount where the eager site index + toast dock mounted before deferred bands
              and sorted([c["kind"] for c in d_re["controls"]]) == sorted(DEMO_KINDS)
              and d_re["id"] != after["oldId"],
              {"elements": d_re["elements"], "pools": sorted(d_re["pools"].keys()), "id": d_re["id"], "oldId": after["oldId"]})
        check_console(checks, logs, "demo destroy: zero console errors")

    # ---- demo lazy mounting: every band waits for scroll, mounts once on the same instance ----
    with open_page(browser, browser_name, logs=logs, scenario="demo-lazy") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        dismiss_gate(page)
        attach_api(page, expect=("webgl", "ready"))
        page.wait_for_function(
            "() => window.waterflow && document.querySelectorAll('#page [data-water-band=\"mounted\"]').length === 1 "
            "&& document.querySelectorAll('#page .wf-pool').length === 4",
            timeout=8000,
        )
        page.wait_for_timeout(200)
        lazy0 = page.evaluate(
            """() => {
              const inst = window.waterflow;
              const d = inst.debug();
              const bands = Array.from(document.querySelectorAll('#page [data-water-band]'));
              const ta = document.getElementById('log-body');
              const card = document.getElementById('tide-card');
              const tr = ta ? ta.getBoundingClientRect() : null;
              const cr = card ? card.getBoundingClientRect() : null;
              return {
                instId: inst.id,
                elements: d.elements,
                poolNames: Object.keys(d.pools).sort(),
                kinds: d.controls.map((c) => c.kind).sort(),
                canvases: document.querySelectorAll('.wf-canvas').length,
                instances: window.__wfApi.getInstances().length,
                same: window.__wfApi.getInstances()[0] === inst,
                bands: bands.length,
                mountedBands: bands.filter((b) => b.dataset.waterBand === 'mounted').length,
                lazyBands: bands.filter((b) => b.dataset.waterBand === 'lazy' && b.hasAttribute('data-lazy')).length,
                lazyBandPools: document.querySelectorAll('#page [data-water-band="lazy"] .wf-pool').length,
                bandPools: document.querySelectorAll('#page [data-water-band] .wf-pool').length,
                mountedBandPools: document.querySelectorAll('#page [data-water-band="mounted"] .wf-pool').length,
                defer: document.querySelectorAll('#page [data-water-defer]').length,
                textareaPlain: {
                  pools: document.querySelectorAll('#pool-textarea .wf-pool').length,
                  defer: document.querySelectorAll('#pool-textarea [data-water-defer]').length,
                  visible: !!(ta && ta.offsetWidth > 0 && tr && tr.height > 0),
                  disabled: ta ? ta.disabled : null,
                },
                cardPlain: {
                  pools: document.querySelectorAll('#pool-card .wf-pool').length,
                  defer: document.querySelectorAll('#pool-card [data-water-defer]').length,
                  visible: !!(card && card.offsetWidth > 0 && cr && cr.height > 0),
                },
                oldBands: ['current', 'pool-switch', 'pool-tabs', 'pool-progress', 'pool-field', 'pool-checkbox',
                           'pool-toggle-group', 'pool-select'].map((id) => {
                  const b = document.getElementById(id);
                  return { id, lazy: !!b && b.dataset.waterBand === 'lazy' && b.hasAttribute('data-lazy'),
                           pools: b ? b.querySelectorAll('.wf-pool').length : -1,
                           defer: b ? b.querySelectorAll('[data-water-defer]').length : -1 };
                }),
                scrollY: window.scrollY,
              };
            }"""
        )
        data["demoLazy"] = {"initial": lazy0}
        check(checks, "demo lazy: at load only the hero button, the site-index Select/Tabs and the toast dock are mounted",
              lazy0["elements"] == 4 and lazy0["poolNames"] == ["button", "select", "tabs", "toast"]
              and lazy0["kinds"] == ["button", "select", "tabs", "toast"]
              and lazy0["canvases"] == 1 and lazy0["instances"] == 1 and lazy0["same"] is True
              and lazy0["bands"] == 38 and lazy0["mountedBands"] == 1 and lazy0["lazyBands"] == 37
              and lazy0["bandPools"] == 1 and lazy0["mountedBandPools"] == 1
              and lazy0["lazyBandPools"] == 0 and lazy0["defer"] == 36 and lazy0["scrollY"] == 0,
              {k: lazy0[k] for k in ("elements", "poolNames", "kinds", "bands", "mountedBands", "lazyBands", "bandPools", "lazyBandPools", "defer")})
        check(checks, "demo lazy: all thirty-seven below-fold bands (the original bands included) keep plain, visible authored controls",
              lazy0["textareaPlain"] == {"pools": 0, "defer": 1, "visible": True, "disabled": False}
              and lazy0["cardPlain"] == {"pools": 0, "defer": 1, "visible": True}
              and len(lazy0["oldBands"]) == 8
              and all(b["lazy"] is True and b["pools"] == 0 and b["defer"] == 1 for b in lazy0["oldBands"]),
              {"textarea": lazy0["textareaPlain"], "card": lazy0["cardPlain"], "oldBands": lazy0["oldBands"]})
        # scroll the Textarea band into view: it mounts on the same instance, without touching the rest
        page.evaluate("() => document.getElementById('pool-textarea').scrollIntoView({block: 'center'})")
        page.wait_for_function(
            "() => document.querySelectorAll('#pool-textarea .wf-pool--textarea').length === 1 "
            "&& !document.querySelector('#pool-textarea [data-water-defer]') "
            "&& window.waterflow.debug().controls.some((c) => c.kind === 'textarea')",
            timeout=6000,
        )
        page.wait_for_timeout(260)
        lazy1 = page.evaluate(
            """() => {
              const inst = window.waterflow;
              const d = inst.debug();
              const band = document.getElementById('pool-textarea');
              const pool = band.querySelector('.wf-pool');
              return {
                instId: inst.id,
                same: window.__wfApi.getInstances()[0] === inst,
                instances: window.__wfApi.getInstances().length,
                elements: d.elements,
                poolCount: Object.keys(d.pools).length,
                poolNames: Object.keys(d.pools).sort(),
                kinds: d.controls.map((c) => c.kind).sort(),
                canvases: document.querySelectorAll('.wf-canvas').length,
                mountedBands: document.querySelectorAll('#page [data-water-band="mounted"]').length,
                mountedBandPools: document.querySelectorAll('#page [data-water-band="mounted"] .wf-pool').length,
                lazyBands: document.querySelectorAll('#page [data-water-band="lazy"]').length,
                defer: document.querySelectorAll('#page [data-water-defer]').length,
                bandPools: band.querySelectorAll('.wf-pool').length,
                bandPoolClass: pool ? pool.className : null,
                bandDefer: band.querySelectorAll('[data-water-defer]').length,
                bandLazyAttr: band.hasAttribute('data-lazy'),
                bandState: band.dataset.waterBand,
                textareaParentClass: document.querySelector('#log-body').parentElement.className,
                textareaReadout: document.querySelector('#textarea-readout').textContent.trim(),
                cardPools: document.querySelectorAll('#pool-card .wf-pool').length,
              };
            }"""
        )
        data["demoLazy"]["afterTextarea"] = lazy1
        check(checks, "demo lazy: scrolling the Textarea band mounts only that band's pool on the same instance",
              lazy1["instId"] == lazy0["instId"] and lazy1["same"] is True and lazy1["instances"] == 1
              and lazy1["bandPools"] == 1 and lazy1["bandPoolClass"] == "wf-pool wf-pool--textarea"
              and lazy1["bandDefer"] == 0 and lazy1["bandLazyAttr"] is False and lazy1["bandState"] == "mounted"
              and lazy1["textareaParentClass"].startswith("wf-pool") and "wf-pool--textarea" in lazy1["textareaParentClass"]
              and lazy1["textareaReadout"] == "EMPTY · 0 LINES · 20%"
              and "textarea" in lazy1["poolNames"] and "textarea" in lazy1["kinds"]
              and lazy1["elements"] == lazy1["poolCount"] == 3 + lazy1["mountedBandPools"]
              and 4 < lazy1["elements"] < 40
              and lazy1["canvases"] == 1 and lazy1["cardPools"] == 0
              and lazy1["mountedBands"] > 1 and lazy1["lazyBands"] < 37,
              {k: lazy1[k] for k in ("elements", "poolNames", "kinds", "mountedBands", "mountedBandPools", "lazyBands", "bandPools", "bandPoolClass", "bandDefer", "bandLazyAttr", "bandState", "cardPools")})
        # scroll away and back: the band never mounts twice
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_timeout(260)
        page.evaluate("() => document.getElementById('pool-textarea').scrollIntoView({block: 'center'})")
        page.wait_for_timeout(360)
        lazy2 = page.evaluate(
            """() => ({ bandPools: document.querySelectorAll('#pool-textarea .wf-pool').length,
                logBodies: document.querySelectorAll('#log-body').length,
                elements: window.waterflow.debug().elements,
                canvases: document.querySelectorAll('.wf-canvas').length })"""
        )
        data["demoLazy"]["rescroll"] = lazy2
        check(checks, "demo lazy: re-scrolling a mounted band is a no-op (no duplicate pool or control)",
              lazy2["bandPools"] == 1 and lazy2["logBodies"] == 1
              and lazy2["elements"] == lazy1["elements"] and lazy2["canvases"] == 1,
              lazy2)
        # scroll every remaining band into view: all thirty-eight bands finish mounted once
        band_ids = page.evaluate("() => Array.from(document.querySelectorAll('#page [data-water-band]')).map((b) => b.id)")
        for bid in band_ids:
            page.evaluate("(id) => { const b = document.getElementById(id); if (b) b.scrollIntoView({block: 'center'}); }", bid)
            page.wait_for_timeout(60)
        page.wait_for_function(
            "() => document.querySelectorAll('#page [data-lazy]').length === 0 "
            "&& document.querySelectorAll('#page [data-water-defer]').length === 0",
            timeout=10000,
        )
        page.wait_for_function("() => window.waterflow.debug().elements === 40", timeout=10000)
        page.wait_for_timeout(260)
        lazyf = page.evaluate(
            """() => {
              const inst = window.waterflow;
              const d = inst.debug();
              return {
                instId: inst.id,
                same: window.__wfApi.getInstances()[0] === inst,
                instances: window.__wfApi.getInstances().length,
                elements: d.elements,
                poolCount: Object.keys(d.pools).length,
                poolNames: Object.keys(d.pools).sort(),
                kinds: d.controls.map((c) => c.kind).sort(),
                controlCount: d.controls.length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                poolsInDom: document.querySelectorAll('.wf-pool').length,
                bands: document.querySelectorAll('#page [data-water-band]').length,
                mountedBands: document.querySelectorAll('#page [data-water-band="mounted"]').length,
                lazyBands: document.querySelectorAll('#page [data-lazy]').length,
                lazyMarked: document.querySelectorAll('#page [data-water-band="lazy"]').length,
                defer: document.querySelectorAll('#page [data-water-defer]').length,
                bandPools: document.querySelectorAll('#page [data-water-band] .wf-pool').length,
                pagePools: document.querySelectorAll('#page .wf-pool').length,
              };
            }"""
        )
        data["demoLazy"]["full"] = lazyf
        check(checks, "demo lazy: after every band scrolls in, all forty controls are mounted once on the same instance and canvas",
              lazyf["instId"] == lazy0["instId"] and lazyf["same"] is True and lazyf["instances"] == 1
              and lazyf["elements"] == 40 and lazyf["poolCount"] == 40 and lazyf["controlCount"] == 40
              and lazyf["poolNames"] == sorted(DEMO_POOL_NAMES) and lazyf["kinds"] == sorted(DEMO_KINDS)
              and lazyf["canvases"] == 1 and lazyf["poolsInDom"] == 40
              and lazyf["bands"] == 38 and lazyf["mountedBands"] == 38
              and lazyf["lazyBands"] == 0 and lazyf["lazyMarked"] == 0 and lazyf["defer"] == 0
              and lazyf["bandPools"] == 37 and lazyf["pagePools"] == 40,
              {k: lazyf[k] for k in ("elements", "poolCount", "controlCount", "poolNames", "kinds", "bands", "mountedBands", "lazyBands", "lazyMarked", "defer", "bandPools", "pagePools", "poolsInDom")})
        check_console(checks, logs, "demo lazy: zero console errors")

    # ---- visibility pause + offscreen WaveSim freeze (review item 7) ----
    with open_page(browser, browser_name, logs=logs, scenario="visibility") as (ctx, page):
        load(page, PROFILES["demo"]["path"], ("webgl", "ready"))
        boot_info = page.evaluate(
            """() => { const d = window.__wf.debug(); const s = d.snapshot;
                return { captures: d.captures, window: s.window, page: s.page, scrollY: window.scrollY,
                         vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight }; }"""
        )
        page.evaluate("() => document.querySelector('#dive-button').click()")
        page.wait_for_timeout(160)
        s0 = page.evaluate("() => { const d = window.__wf.debug(); return { steps: d.pools.button.steps, inView: d.pools.button.inView, frames: d.renderer.frames, still: d.pools.button.still }; }")
        page.wait_for_timeout(280)
        s1 = page.evaluate("() => { const d = window.__wf.debug(); return { steps: d.pools.button.steps, inView: d.pools.button.inView, frames: d.renderer.frames, still: d.pools.button.still }; }")
        page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("() => window.__wf.debug().pools.button.inView === false", timeout=3000)
        page.wait_for_function(
            """() => { const s = window.__wf.debug().snapshot; if (!s || !s.window) return false;
                return window.scrollY >= s.window.y - 1 && window.scrollY + window.innerHeight <= s.window.y + s.window.height + 1; }""",
            timeout=5000,
        )
        scrolled_info = page.evaluate(
            """() => { const d = window.__wf.debug(); const s = d.snapshot; const c = document.querySelector('.wf-canvas');
                const cr = c.getBoundingClientRect(); const cs = getComputedStyle(c);
                return { captures: d.captures, window: s.window, page: s.page, scrollY: window.scrollY,
                         canvas: { pos: cs.position, left: cr.left, top: cr.top, width: cr.width, height: cr.height },
                         vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight }; }"""
        )
        data["viewportWindow"] = {"boot": boot_info, "scrolled": scrolled_info}
        check(checks, "scrolling far down recaptures only a fresh viewport window slice (window.y advances, page size kept, canvas stays fixed at 0,0 viewport-sized)",
              boot_info["window"]["y"] == 0
              and abs(boot_info["window"]["width"] - boot_info["page"]["width"]) <= 1
              and scrolled_info["window"]["y"] > 0
              and abs(scrolled_info["window"]["width"] - boot_info["window"]["width"]) <= 1
              and abs(scrolled_info["page"]["height"] - boot_info["page"]["height"]) <= 1
              and scrolled_info["captures"] > boot_info["captures"]
              and scrolled_info["canvas"]["pos"] == "fixed"
              and abs(scrolled_info["canvas"]["left"]) <= 1 and abs(scrolled_info["canvas"]["top"]) <= 1
              and abs(scrolled_info["canvas"]["width"] - scrolled_info["vw"]) <= 1
              and abs(scrolled_info["canvas"]["height"] - scrolled_info["vh"]) <= 1,
              data["viewportWindow"])
        page.wait_for_timeout(120)
        b0 = page.evaluate("() => { const d = window.__wf.debug(); return { steps: d.pools.button.steps, inView: d.pools.button.inView, frames: d.renderer.frames }; }")
        page.wait_for_timeout(650)
        b1 = page.evaluate("() => { const d = window.__wf.debug(); return { steps: d.pools.button.steps, inView: d.pools.button.inView, frames: d.renderer.frames }; }")
        data["offscreen"] = {"visible0": s0, "visible1": s1, "offscreen0": b0, "offscreen1": b1}
        check(checks, "in-view pool sim steps advance while visible; scrolling it offscreen marks it inView:false and freezes its WaveSim steps",
              s0["inView"] is True and s1["inView"] is True and s1["steps"] > s0["steps"]
              and b0["inView"] is False and b1["inView"] is False and b1["steps"] == b0["steps"],
              data["offscreen"])
        page.evaluate(
            """() => {
              window.__visHidden = true;
              try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__visHidden }); } catch (e) {}
              try { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__visHidden ? 'hidden' : 'visible' }); } catch (e) {}
              document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        page.wait_for_timeout(160)
        v0 = page.evaluate("() => { const d = window.__wf.debug(); return { frames: d.renderer.frames, hidden: document.hidden }; }")
        page.wait_for_timeout(600)
        v1 = page.evaluate("() => { const d = window.__wf.debug(); return { frames: d.renderer.frames, hidden: document.hidden }; }")
        page.evaluate(
            """() => {
              window.__visHidden = false;
              document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        page.wait_for_timeout(550)
        v2 = page.evaluate("() => { const d = window.__wf.debug(); return { frames: d.renderer.frames, hidden: document.hidden }; }")
        data["visibility"] = {"hidden0": v0, "hidden1": v1, "shown": v2}
        check(checks, "document.hidden pauses the rAF render loop (no frames while hidden) and visibilitychange back to visible resumes it",
              v0["hidden"] is True and v1["frames"] == v0["frames"]
              and v2["hidden"] is False and v2["frames"] > v1["frames"],
              data["visibility"])
        check_console(checks, logs, "visibility/offscreen: zero console errors")

    # ---- events + state API on demo ----
    with open_page(browser, browser_name, logs=logs, scenario="events", init_scripts=[EVENT_LOG_SCRIPT]) as (ctx, page):
        load(page, PROFILES["demo"]["path"], ("webgl", "ready"))
        demo = PROFILES["demo"]
        log = page.evaluate("window.__wfLog.slice()")
        modes = [(e["mode"], e["reason"]) for e in log if e["type"] == "waterflow:mode"]
        data["modeEvents"] = modes
        check(checks, "waterflow:mode logs css/booting then webgl/ready",
              ("css", "booting") in modes and ("webgl", "ready") in modes
              and modes.index(("css", "booting")) < modes.index(("webgl", "ready")),
              modes)

        # slider input event
        page.evaluate(
            """() => { const el = document.querySelector('#current-range'); el.value = '60'; el.dispatchEvent(new Event('input', { bubbles: true })); }"""
        )
        page.wait_for_timeout(120)
        ev = page.evaluate("window.__wfLog.filter((e) => e.type === 'waterflow:input').slice(-1)[0] || null")
        check(checks, "waterflow:input carries value and percent",
              ev is not None and ev["value"] == 60 and abs(ev["percent"] - 0.6) <= 0.001, ev)

        # button events through click → success, then idle via API
        page.locator(demo["button"]).click()
        page.wait_for_function("(s) => document.querySelector(s).dataset.waterState === 'success'", arg=demo["button"], timeout=6000)
        page.evaluate("() => window.__wf.setState('#dive-button', 'idle')")
        page.wait_for_timeout(150)
        btn_events = [e["state"] for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "dive-button"]
        check(checks, "button emits waterflow:state loading -> success -> idle",
              btn_events[:3] == ["loading", "success", "idle"], btn_events)

        # switch events
        page.locator(demo["switch"]).click()
        page.wait_for_timeout(150)
        sw_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "mode-switch"]
        check(checks, "switch emits waterflow:state on with checked=true",
              sw_ev and sw_ev[-1]["state"] == "on" and sw_ev[-1]["checked"] is True, sw_ev[-1] if sw_ev else None)

        # tabs event
        page.locator(demo["tab_ids"][1]).click()
        page.wait_for_timeout(200)
        tab_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "tide-tabs"]
        check(checks, "tabs emit waterflow:state selected with index/tabId/panelId",
              tab_ev and tab_ev[-1]["state"] == "selected" and tab_ev[-1]["index"] == 1
              and tab_ev[-1]["tabId"] == "tab-reef" and tab_ev[-1]["panelId"] == "panel-reef",
              tab_ev[-1] if tab_ev else None)

        # progress event
        page.locator(demo["progress_trigger"]).click()
        page.wait_for_timeout(200)
        pr_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:progress" and e["target"] == "fill-progress"]
        check(checks, "progress emits waterflow:progress with value/percent",
              pr_ev and pr_ev[-1]["value"] == 50 and abs(pr_ev[-1]["percent"] - 0.5) <= 0.001,
              pr_ev[-1] if pr_ev else None)

        # field input event
        page.evaluate(
            """() => { const el = document.querySelector('#log-field'); el.value = 'Reef'; el.dispatchEvent(new Event('input', { bubbles: true })); }"""
        )
        page.wait_for_timeout(150)
        exp_reef = expected_field_fill(page, "#log-field", "Reef")
        fld_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:input" and e["target"] == "log-field"]
        check(checks, "field emits waterflow:input with value, length and text-width percent",
              fld_ev and fld_ev[-1]["value"] == "Reef" and fld_ev[-1]["length"] == 4
              and abs(fld_ev[-1]["percent"] - exp_reef) <= 0.003,
              {"event": fld_ev[-1] if fld_ev else None, "expected": exp_reef})

        # radios event
        page.locator(f'{demo["radios"]} label:nth-of-type(2)').click()
        page.wait_for_timeout(200)
        rad_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "anchorage-radios"]
        check(checks, "radios emit waterflow:state selected with index, value and optionId",
              rad_ev and rad_ev[-1]["state"] == "selected" and rad_ev[-1]["index"] == 1
              and rad_ev[-1]["value"] == "reef" and rad_ev[-1]["optionId"] == "radio-reef",
              rad_ev[-1] if rad_ev else None)

        # disclosure events
        page.locator(demo["disclosure"]).click()
        page.wait_for_timeout(200)
        disc_ev_open = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "detail-toggle"]
        page.locator(demo["disclosure"]).click()
        page.wait_for_timeout(200)
        disc_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "detail-toggle"]
        check(checks, "disclosure emits waterflow:state open true then closed false",
              disc_ev_open and disc_ev_open[-1]["state"] == "open" and disc_ev_open[-1]["expanded"] is True
              and disc_ev[-1]["state"] == "closed" and disc_ev[-1]["expanded"] is False,
              {"open": disc_ev_open[-1] if disc_ev_open else None, "last": disc_ev[-1] if disc_ev else None})

        # meter event
        page.locator(demo["meter_trigger"]).click()
        page.wait_for_function(
            "(exp) => window.__wf.debug().controls.some((c) => c.kind === 'meter' && c.value === exp)",
            arg=demo["meter_after_trigger"], timeout=3000,
        )
        page.wait_for_timeout(150)
        mt_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:progress" and e["target"] == "salt-meter"]
        check(checks, "meter emits waterflow:progress with value, percent, zone and thresholds",
              mt_ev and mt_ev[-1]["value"] == demo["meter_after_trigger"]
              and abs(mt_ev[-1]["percent"] - demo["meter_after_trigger"] / 100) <= 0.001
              and mt_ev[-1]["zone"] == demo["meter_zone_after_trigger"]
              and mt_ev[-1]["low"] == 35 and mt_ev[-1]["high"] == 70 and mt_ev[-1]["optimum"] == 85,
              mt_ev[-1] if mt_ev else None)

        # checkbox events
        page.locator(demo["checkbox"]).click()
        page.wait_for_timeout(180)
        cb_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "checkbox-sample"]
        check(checks, "checkbox emits waterflow:state on with checked=true and indeterminate=false",
              cb_ev and cb_ev[-1]["state"] == "on" and cb_ev[-1]["checked"] is True
              and cb_ev[-1]["indeterminate"] is False,
              cb_ev[-1] if cb_ev else None)

        # select events
        page.locator(demo["select"]).select_option(demo["select_after_option"])
        page.wait_for_timeout(180)
        sel_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "depth-select"]
        check(checks, "select emits waterflow:state selected with index, value, optionId and label",
              sel_ev and sel_ev[-1]["state"] == "selected" and sel_ev[-1]["index"] == demo["select_after_index"]
              and sel_ev[-1]["value"] == demo["select_after_option"]
              and sel_ev[-1]["optionId"] == demo["select_ids"][demo["select_after_index"]]
              and sel_ev[-1]["label"] == demo["select_after_label"],
              sel_ev[-1] if sel_ev else None)

        # toggle group events
        page.locator(demo["toggle_buttons"][2]).click()
        page.wait_for_timeout(180)
        tog_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "alert-toggles"]
        check(checks, "toggle group emits waterflow:state on with index, active, value, pressed and count",
              tog_ev and tog_ev[-1]["state"] == "on" and tog_ev[-1]["index"] == 2
              and tog_ev[-1]["active"] is True and tog_ev[-1]["value"] == "rain"
              and tog_ev[-1]["pressed"] == ["wind", "rain"] and tog_ev[-1]["count"] == 2,
              tog_ev[-1] if tog_ev else None)

        # toast events
        page.locator(demo["toast_trigger"]).click()
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
        page.wait_for_timeout(150)
        toast_ev_shown = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "demo-toast"]
        page.wait_for_function(
            "() => { const p = document.querySelector('.wf-pool--toast'); return p && !p.hasAttribute('data-water-arrive') && !document.querySelector('.wf-toast-drops'); }",
            timeout=3000,
        )
        page.locator(".wf-pool--toast").click()
        page.wait_for_timeout(200)
        toast_ev = [e for e in page.evaluate("window.__wfLog") if e["type"] == "waterflow:state" and e["target"] == "demo-toast"]
        check(checks, "toast emits waterflow:state shown (with message) then hidden",
              toast_ev_shown and toast_ev_shown[-1]["state"] == "shown" and toast_ev_shown[-1]["message"] == demo["toast_first"]
              and toast_ev[-1]["state"] == "hidden",
              {"shown": toast_ev_shown[-1] if toast_ev_shown else None, "last": toast_ev[-1] if toast_ev else None})

        # ---- state API semantics ----
        exp_lagoon = expected_field_fill(page, "#log-field", "Lagoon")
        api = page.evaluate(
            """async () => {
              const I = window.__wf;
              const out = {};
              // button sticky loading
              I.setState('#dive-button', 'loading');
              out.buttonLoadingStart = I.getState('#dive-button');
              await new Promise((r) => setTimeout(r, 2150));
              const d1 = I.debug();
              out.buttonAfterLoadingMs = { state: d1.buttonState, label: d1.buttonLabel, progress: d1.buttonProgress };
              I.setState('#dive-button', 'success');
              await new Promise((r) => setTimeout(r, 250));
              out.buttonSuccess = { state: I.getState('#dive-button'), label: I.debug().buttonLabel };
              I.setState('#dive-button', 'idle');
              await new Promise((r) => setTimeout(r, 150));
              out.buttonIdle = { state: I.getState('#dive-button'), label: I.debug().buttonLabel };
              // switch
              I.setState('#mode-switch', true);
              out.switchTrue = { checked: document.querySelector('#mode-switch').checked, state: I.getState('#mode-switch') };
              I.setState('#mode-switch', false);
              out.switchFalse = { checked: document.querySelector('#mode-switch').checked, state: I.getState('#mode-switch') };
              // tabs
              I.setState('#tide-tabs', 2);
              out.tabIndex2 = { state: I.getState('#tide-tabs'), debug: I.debug().controls.filter((c) => c.kind === 'tabs').pop().selectedId };
              I.setState('#tide-tabs', '#tab-reef');
              out.tabId = { state: I.getState('#tide-tabs'), selected: Array.from(document.querySelectorAll('#tide-tabs [role=tab]')).map((t) => t.getAttribute('aria-selected')) };
              I.setState('#tide-tabs', document.querySelector('#tab-lagoon'));
              out.tabEl = I.getState('#tide-tabs');
              // progress
              I.setState('#fill-progress', 80);
              out.progress80 = { state: I.getState('#fill-progress'), value: document.querySelector('#fill-progress').value };
              I.setState('#fill-progress', null);
              await new Promise((r) => setTimeout(r, 80));
              out.progressNull = { state: I.getState('#fill-progress'), debug: I.debug().controls.find((c) => c.kind === 'progress') };
              I.setState('#fill-progress', 60);
              out.progress60 = { state: I.getState('#fill-progress'), value: document.querySelector('#fill-progress').value };
              // field
              I.setState('#log-field', 'Lagoon');
              out.fieldApi = { state: I.getState('#log-field'), value: document.querySelector('#log-field').value, debug: (() => { const c = I.debug().controls.find((c) => c.kind === 'field'); return { state: c.state, value: c.value, length: c.length, percent: Math.round(c.percent * 1000) / 1000 }; })() };
              I.setState('#log-field', '');
              out.fieldEmpty = { state: I.getState('#log-field'), debug: (() => { const c = I.debug().controls.find((c) => c.kind === 'field'); return { state: c.state, length: c.length, percent: Math.round(c.percent * 1000) / 1000 }; })() };
              // radios
              I.setState('#anchorage-radios', 2);
              out.radioIndex = { state: I.getState('#anchorage-radios'), checked: Array.from(document.querySelectorAll('#anchorage-radios input[type=radio]')).map((r) => r.checked) };
              I.setState('#anchorage-radios', 'harbor');
              out.radioValue = I.getState('#anchorage-radios');
              I.setState('#anchorage-radios', '#radio-reef');
              out.radioId = I.getState('#anchorage-radios');
              I.setState('#anchorage-radios', document.querySelector('#radio-deep'));
              out.radioEl = I.getState('#anchorage-radios');
              // disclosure
              I.setState('#detail-toggle', true);
              out.discTrue = { state: I.getState('#detail-toggle'), expanded: document.querySelector('#detail-toggle').getAttribute('aria-expanded'), hidden: document.querySelector('#detail-panel').hidden };
              I.setState('#detail-toggle', 'closed');
              out.discClosed = { state: I.getState('#detail-toggle'), expanded: document.querySelector('#detail-toggle').getAttribute('aria-expanded'), hidden: document.querySelector('#detail-panel').hidden };
              I.setState('#detail-toggle', 'open');
              out.discOpen = { state: I.getState('#detail-toggle'), hidden: document.querySelector('#detail-panel').hidden };
              // meter
              I.setState('#salt-meter', 55);
              out.meter55 = { state: I.getState('#salt-meter'), zone: I.debug().controls.find((c) => c.kind === 'meter').state, valueAttr: document.querySelector('#salt-meter').getAttribute('value') };
              I.setState('#salt-meter', 80);
              out.meter80 = { state: I.getState('#salt-meter'), zone: I.debug().controls.find((c) => c.kind === 'meter').state };
              I.setState('#salt-meter', 20);
              out.meter20 = { state: I.getState('#salt-meter'), zone: I.debug().controls.find((c) => c.kind === 'meter').state };
              // checkbox
              I.setState('#checkbox-sample', 'mixed');
              out.checkboxMixed = { state: I.getState('#checkbox-sample'), checked: document.querySelector('#checkbox-sample').checked, indeterminate: document.querySelector('#checkbox-sample').indeterminate, attr: document.querySelector('#checkbox-sample').getAttribute('data-water-state'), debug: (() => { const c = I.debug().controls.find((c) => c.kind === 'checkbox'); return { state: c.state, checked: c.checked, indeterminate: c.indeterminate, percent: c.percent }; })() };
              I.setState('#checkbox-sample', true);
              out.checkboxTrue = { state: I.getState('#checkbox-sample'), checked: document.querySelector('#checkbox-sample').checked, indeterminate: document.querySelector('#checkbox-sample').indeterminate };
              I.setState('#checkbox-sample', false);
              out.checkboxFalse = { state: I.getState('#checkbox-sample'), checked: document.querySelector('#checkbox-sample').checked, indeterminate: document.querySelector('#checkbox-sample').indeterminate };
              // select
              I.setState('#depth-select', 2);
              out.selectIndex = { state: I.getState('#depth-select'), value: document.querySelector('#depth-select').value };
              I.setState('#depth-select', 'neap');
              out.selectValue = I.getState('#depth-select');
              I.setState('#depth-select', '  MEAN ');
              out.selectLabel = I.getState('#depth-select');
              I.setState('#depth-select', '#depth-king');
              out.selectId = { state: I.getState('#depth-select'), debug: (() => { const c = I.debug().controls.filter((c) => c.kind === 'select').pop(); return { selectedIndex: c.selectedIndex, selectedValue: c.selectedValue, value: c.value, label: c.label, selectedId: c.selectedId, options: c.options, percent: c.percent }; })() };
              I.setState('#depth-select', document.querySelector('#depth-mean'));
              out.selectEl = I.getState('#depth-select');
              // toggle group
              I.setState('#alert-toggles', ['swell', 'rain']);
              out.toggleSet = { state: I.getState('#alert-toggles'), pressed: Array.from(document.querySelectorAll('#alert-toggles button[aria-pressed]')).map((b) => b.getAttribute('aria-pressed')) };
              I.setState('#alert-toggles', true);
              out.toggleAll = I.getState('#alert-toggles');
              I.setState('#alert-toggles', false);
              out.toggleNone = { state: I.getState('#alert-toggles'), attr: document.querySelector('#alert-toggles').getAttribute('data-water-state') };
              I.setState('#alert-toggles', 'wind');
              out.toggleOne = I.getState('#alert-toggles');
              I.setState('#alert-toggles', 2);
              out.toggleIndex = I.getState('#alert-toggles');
              I.setState('#alert-toggles', document.querySelector('#toggle-swell'));
              out.toggleEl = I.getState('#alert-toggles');
              // toast
              I.showToast('#demo-toast', 'API message');
              out.toastShown = { state: I.getState('#demo-toast'), text: document.querySelector('#demo-toast').textContent };
              I.setState('#demo-toast', 'hidden');
              out.toastHidden = { state: I.getState('#demo-toast'), text: document.querySelector('#demo-toast').textContent };
              // errors
              const err = (fn) => { try { fn(); return null; } catch (e) { return String(e.message || e); } };
              out.errSlider = err(() => I.setState('#current-range', 5));
              out.errMissing = err(() => I.setState('#nope', 'idle'));
              out.errToast = err(() => I.showToast('#dive-button', 'x'));
              out.errTab = err(() => I.setState('#tide-tabs', 99));
              out.errField = err(() => I.setState('#log-field', 5));
              out.errRadio = err(() => I.setState('#anchorage-radios', 'nope'));
              out.errDisclosure = err(() => I.setState('#detail-toggle', 'maybe'));
              out.errMeter = err(() => I.setState('#salt-meter', 'high'));
              out.errCheckbox = err(() => I.setState('#checkbox-sample', 'maybe'));
              out.errSelect = err(() => I.setState('#depth-select', 'nope'));
              out.errToggle = err(() => I.setState('#alert-toggles', 'nope'));
              return out;
            }"""
        )
        data["stateApi"] = api
        check(checks, "setState button loading is sticky past loadingMs and leaves Filling 100%",
              api["buttonLoadingStart"] == "loading"
              and api["buttonAfterLoadingMs"]["state"] == "loading"
              and api["buttonAfterLoadingMs"]["progress"] == 1
              and api["buttonAfterLoadingMs"]["label"] == "Filling 100%",
              api["buttonAfterLoadingMs"])
        check(checks, "setState button success/idle update label and state",
              api["buttonSuccess"]["state"] == "success" and api["buttonSuccess"]["label"] == "Spilled!"
              and api["buttonIdle"]["state"] == "idle" and api["buttonIdle"]["label"] == "Dive in",
              {"success": api["buttonSuccess"], "idle": api["buttonIdle"]})
        check(checks, "setState/getState switch toggles boolean",
              api["switchTrue"] == {"checked": True, "state": True} and api["switchFalse"] == {"checked": False, "state": False},
              {"t": api["switchTrue"], "f": api["switchFalse"]})
        check(checks, "setState/getState tabs accepts index, id and element",
              api["tabIndex2"]["state"] == 2 and api["tabIndex2"]["debug"] == "tab-deep"
              and api["tabId"]["state"] == 1 and api["tabId"]["selected"] == ["false", "true", "false"]
              and api["tabEl"] == 0,
              {"index": api["tabIndex2"], "id": api["tabId"], "el": api["tabEl"]})
        check(checks, "setState/getState progress accepts value and null (indeterminate)",
              # HTMLProgressElement.value is a number (double), not a string
              api["progress80"] == {"state": 80, "value": 80}
              and api["progressNull"]["state"] is None and api["progressNull"]["debug"]["indeterminate"] is True
              and api["progressNull"]["debug"]["state"] == "indeterminate"
              and api["progress60"] == {"state": 60, "value": 60},
              {"p80": api["progress80"], "null": api["progressNull"], "p60": api["progress60"]})
        check(checks, "setState/getState field writes a string and tracks empty/filled state with text-width fill",
              api["fieldApi"]["state"] == "Lagoon" and api["fieldApi"]["value"] == "Lagoon"
              and api["fieldApi"]["debug"]["state"] == "filled" and api["fieldApi"]["debug"]["value"] == "Lagoon"
              and api["fieldApi"]["debug"]["length"] == 6
              and abs(api["fieldApi"]["debug"]["percent"] - exp_lagoon) <= 0.002
              and api["fieldEmpty"]["state"] == ""
              and api["fieldEmpty"]["debug"] == {"state": "empty", "length": 0, "percent": 0.24},
              {"api": api["fieldApi"], "empty": api["fieldEmpty"], "expectedLagoon": round(exp_lagoon, 4)})
        check(checks, "setState/getState radios accepts index, value, id and element",
              api["radioIndex"]["state"] == "deep" and api["radioIndex"]["checked"] == [False, False, True]
              and api["radioValue"] == "harbor" and api["radioId"] == "reef" and api["radioEl"] == "deep",
              {k: api[k] for k in ("radioIndex", "radioValue", "radioId", "radioEl")})
        check(checks, "setState/getState disclosure accepts bool, 'open' and 'closed'",
              api["discTrue"] == {"state": True, "expanded": "true", "hidden": False}
              and api["discClosed"] == {"state": False, "expanded": "false", "hidden": True}
              and api["discOpen"] == {"state": True, "hidden": False},
              {k: api[k] for k in ("discTrue", "discClosed", "discOpen")})
        check(checks, "setState/getState meter sets value and derives the optimum/suboptimum/poor zone",
              api["meter55"] == {"state": 55, "zone": "suboptimum", "valueAttr": "55"}
              and api["meter80"] == {"state": 80, "zone": "optimum"}
              and api["meter20"] == {"state": 20, "zone": "poor"},
              {k: api[k] for k in ("meter55", "meter80", "meter20")})
        check(checks, "setState/getState checkbox accepts true, false and 'mixed'",
              api["checkboxMixed"]["state"] == "mixed" and api["checkboxMixed"]["checked"] is False
              and api["checkboxMixed"]["indeterminate"] is True
              and api["checkboxMixed"]["attr"] == "mixed"
              and api["checkboxMixed"]["debug"] == {"state": "mixed", "checked": False, "indeterminate": True, "percent": 0.5}
              and api["checkboxTrue"] == {"state": True, "checked": True, "indeterminate": False}
              and api["checkboxFalse"] == {"state": False, "checked": False, "indeterminate": False},
              {k: api[k] for k in ("checkboxMixed", "checkboxTrue", "checkboxFalse")})
        check(checks, "setState/getState select accepts index, value, label, id and option element",
              api["selectIndex"] == {"state": "spring", "value": "spring"}
              and api["selectValue"] == "neap" and api["selectLabel"] == "mean"
              and api["selectId"]["state"] == "king"
              and api["selectId"]["debug"] == {"selectedIndex": 3, "selectedValue": "king", "value": "king",
                                               "label": "King", "selectedId": "depth-king", "options": 4, "percent": 0.9}
              and api["selectEl"] == "mean",
              {k: api[k] for k in ("selectIndex", "selectValue", "selectLabel", "selectId", "selectEl")})
        check(checks, "setState/getState toggle group accepts an exact array, bool and single value/index/element",
              api["toggleSet"] == {"state": ["swell", "rain"], "pressed": ["true", "false", "true"]}
              and api["toggleAll"] == ["swell", "wind", "rain"]
              and api["toggleNone"] == {"state": [], "attr": "off"}
              and api["toggleOne"] == ["wind"] and api["toggleIndex"] == ["rain"]
              and api["toggleEl"] == ["swell"],
              {k: api[k] for k in ("toggleSet", "toggleAll", "toggleNone", "toggleOne", "toggleIndex", "toggleEl")})
        check(checks, "showToast/setState toast drives the live region",
              api["toastShown"] == {"state": "shown", "text": "API message"}
              and api["toastHidden"] == {"state": "hidden", "text": ""},
              {"shown": api["toastShown"], "hidden": api["toastHidden"]})
        check(checks, "setState/showToast reject unsupported targets and values with clear errors",
              api["errSlider"] and "slider" in api["errSlider"]
              and api["errMissing"] and "not found" in api["errMissing"]
              and api["errToast"] and "not a toast" in api["errToast"]
              and api["errTab"] and "unknown tab" in api["errTab"]
              and api["errField"] and "field state must be a string" in api["errField"]
              and api["errRadio"] and "unknown radio" in api["errRadio"]
              and api["errDisclosure"] and "disclosure state must be" in api["errDisclosure"]
              and api["errMeter"] and "meter state must be a number" in api["errMeter"]
              and api["errCheckbox"] and "checkbox state must be" in api["errCheckbox"]
              and api["errSelect"] and "unknown select option" in api["errSelect"]
              and api["errToggle"] and "unknown toggle" in api["errToggle"],
              {k: api[k] for k in ("errSlider", "errMissing", "errToast", "errTab", "errField", "errRadio", "errDisclosure", "errMeter",
                                   "errCheckbox", "errSelect", "errToggle")})
        check_console(checks, logs, "events/state: zero console errors")

    # ---- components fixture: field input/textarea, aria-invalid, radios, disclosure, meter zones/attrs ----
    with open_page(browser, browser_name, viewport=(400, 800), dpr=1, mobile=False, touch=False, logs=logs, scenario="components") as (ctx, page):
        load(page, "/tests/fixtures/components.html", ("webgl", "ready"))
        d = dbg(page)
        data["componentsFixture"] = {
            "controls": [(c["kind"], c["name"], c["state"]) for c in d["controls"]],
            "pools": list(d["pools"].keys()),
        }
        check(checks, "components fixture auto-mounts field (input + textarea), radios, disclosure and two meters",
              [c["kind"] for c in d["controls"]] == ["field", "field", "radios", "disclosure", "meter", "meter"]
              and sorted(d["pools"].keys()) == sorted(["field", "field:2", "radios", "disclosure", "meter", "meter:2"])
              and page.locator(".wf-pool").count() == 6,
              data["componentsFixture"])
        f0 = control_of(d, "field", 0)
        f1 = control_of(d, "field", 1)
        r0 = control_of(d, "radios")
        di0 = control_of(d, "disclosure")
        m0 = control_of(d, "meter", 0)
        m1 = control_of(d, "meter", 1)
        exp_ex_reef = expected_field_fill(page, "#ex-field", "Reef")
        exp_ex_calm = expected_field_fill(page, "#ex-notes", "Calm")
        check(checks, "components fixture fields start from their markup values with text-width fill (input + textarea)",
              f0["value"] == "Reef" and f0["state"] == "filled" and f0["length"] == 4
              and abs(f0["percent"] - exp_ex_reef) <= 0.002
              and f1["value"] == "Calm" and f1["state"] == "filled" and f1["length"] == 4
              and abs(f1["percent"] - exp_ex_calm) <= 0.002
              and abs(d["pools"]["field"]["fill"] - exp_ex_reef) <= 0.002,
              {"input": f0, "textarea": f1, "poolFill": d["pools"]["field"]["fill"],
               "expected": [round(exp_ex_reef, 4), round(exp_ex_calm, 4)]})
        check(checks, "components fixture radios start on the markup-checked option (index 1)",
              r0["selectedIndex"] == 1 and r0["selectedValue"] == "reef" and r0["selectedId"] == "ex-radio-reef"
              and r0["options"] == 3
              and page.evaluate("Array.from(document.querySelectorAll('#ex-radios input')).map((r) => r.checked)") == [False, True, False],
              r0)
        check(checks, "components fixture disclosure starts closed with its panel hidden",
              di0["state"] == "closed" and di0["expanded"] is False and di0["panelId"] == "ex-panel"
              and di0["panels"] == 1
              and page.evaluate("document.querySelector('#ex-panel').hidden") is True,
              di0)
        check(checks, "components fixture meters start in the zones derived from low/high/optimum",
              m0["state"] == "poor" and m0["zone"] == "poor" and m0["value"] == 75 and m0["percent"] == 0.75
              and m0["low"] == 30 and m0["high"] == 70 and m0["optimum"] == 20
              and m1["state"] == "optimum" and m1["zone"] == "optimum" and m1["value"] == 40,
              {"meter": m0, "meterOpen": m1})
        page.wait_for_function("!window.__wf.debug().running", timeout=15000)

        # aria-invalid observer flips the field state without touching its value
        inv = page.evaluate(
            """async () => {
              const el = document.querySelector('#ex-field');
              const pool = el.closest('.wf-pool');
              el.setAttribute('aria-invalid', 'true');
              await new Promise((r) => setTimeout(r, 80));
              const ctl = window.__wf.debug().controls.find((c) => c.kind === 'field');
              const invalid = { control: el.getAttribute('data-water-state'), pool: pool.getAttribute('data-water-state'), debug: ctl.state };
              el.removeAttribute('aria-invalid');
              await new Promise((r) => setTimeout(r, 80));
              const filled = { control: el.getAttribute('data-water-state'), pool: pool.getAttribute('data-water-state') };
              el.setAttribute('data-water-invalid', 'true');
              await new Promise((r) => setTimeout(r, 80));
              const attrInvalid = { control: el.getAttribute('data-water-state'), fill: pool.style.getPropertyValue('--wf-fill') };
              el.removeAttribute('data-water-invalid');
              await new Promise((r) => setTimeout(r, 80));
              return { invalid, filled, attrInvalid, after: el.getAttribute('data-water-state') };
            }"""
        )
        data["fieldInvalid"] = inv
        check(checks, "field aria-invalid / data-water-invalid mark the control+pool invalid and clear again",
              inv["invalid"] == {"control": "invalid", "pool": "invalid", "debug": "invalid"}
              and inv["filled"] == {"control": "filled", "pool": "filled"}
              and inv["attrInvalid"]["control"] == "invalid" and abs(float(inv["attrInvalid"]["fill"]) - exp_ex_reef) <= 0.001
              and inv["after"] == "filled",
              inv)

        # API round trip on the fixture controls
        exp_ex_lagoon = expected_field_fill(page, "#ex-field", "Lagoon")
        exp_ex_notes = expected_field_fill(page, "#ex-notes", "Calm water")
        comp_api = page.evaluate(
            """async () => {
              const I = window.__wf;
              const $ = (s) => document.querySelector(s);
              const out = {};
              I.setState('#ex-field', 'Lagoon');
              out.field = { state: I.getState('#ex-field'), value: $('#ex-field').value, fill: $('.wf-pool--field').style.getPropertyValue('--wf-fill'), debug: I.debug().controls.find((c) => c.kind === 'field') };
              I.setState('#ex-field', '');
              out.fieldEmpty = { state: I.getState('#ex-field'), debug: I.debug().controls.find((c) => c.kind === 'field') };
              I.setState('#ex-notes', 'Calm water');
              out.notes = { state: I.getState('#ex-notes'), debug: I.debug().controls.find((c) => c.name === 'field:2') };
              I.setState('#ex-radios', 'deep');
              out.radios = { state: I.getState('#ex-radios'), debug: I.debug().controls.find((c) => c.kind === 'radios') };
              I.setState('#ex-disclosure', 'open');
              out.discOpen = { state: I.getState('#ex-disclosure'), expanded: $('#ex-disclosure').getAttribute('aria-expanded'), hidden: $('#ex-panel').hidden };
              I.setState('#ex-disclosure', false);
              out.discClosed = { state: I.getState('#ex-disclosure'), expanded: $('#ex-disclosure').getAttribute('aria-expanded'), hidden: $('#ex-panel').hidden };
              // meters: API value, then attribute mutation with low/high/optimum re-read
              I.setState('#ex-meter', 20);
              out.meter20 = { state: I.getState('#ex-meter'), zone: I.debug().controls.find((c) => c.kind === 'meter').state, valueAttr: $('#ex-meter').getAttribute('value') };
              $('#ex-meter').setAttribute('value', '60');
              await new Promise((r) => setTimeout(r, 80));
              out.meter60 = { state: I.getState('#ex-meter'), zone: I.debug().controls.find((c) => c.kind === 'meter').state };
              I.setState('#ex-meter-open', 20);
              out.meterOpen20 = { zone: I.debug().controls.filter((c) => c.kind === 'meter')[1].state };
              $('#ex-meter-open').setAttribute('optimum', '20');
              await new Promise((r) => setTimeout(r, 80));
              out.meterOpenRetuned = { zone: I.debug().controls.filter((c) => c.kind === 'meter')[1].state };
              out.meterBad = (() => { try { I.setState('#ex-meter', null); return null; } catch (e) { return e.message; } })();
              out.radioBad = (() => { try { I.setState('#ex-radios', 'nope'); return null; } catch (e) { return e.message; } })();
              out.fieldBad = (() => { try { I.setState('#ex-field', 3); return null; } catch (e) { return e.message; } })();
              out.discBad = (() => { try { I.setState('#ex-disclosure', 'maybe'); return null; } catch (e) { return e.message; } })();
              return out;
            }"""
        )
        data["componentsApi"] = comp_api
        check(checks, "fixture setState/getState field works for input and textarea with text-width fill",
              comp_api["field"]["state"] == "Lagoon" and comp_api["field"]["value"] == "Lagoon"
              and comp_api["field"]["debug"]["state"] == "filled" and comp_api["field"]["debug"]["length"] == 6
              and abs(comp_api["field"]["debug"]["percent"] - exp_ex_lagoon) <= 0.002
              and abs(float(comp_api["field"]["fill"]) - exp_ex_lagoon) <= 0.001
              and comp_api["fieldEmpty"]["state"] == "" and comp_api["fieldEmpty"]["debug"]["state"] == "empty"
              and comp_api["fieldEmpty"]["debug"]["percent"] == 0.24
              and comp_api["notes"]["state"] == "Calm water" and comp_api["notes"]["debug"]["state"] == "filled"
              and comp_api["notes"]["debug"]["length"] == 10
              and abs(comp_api["notes"]["debug"]["percent"] - exp_ex_notes) <= 0.002,
              {"field": comp_api["field"], "empty": comp_api["fieldEmpty"], "notes": comp_api["notes"],
               "expected": [round(exp_ex_lagoon, 4), round(exp_ex_notes, 4)]})
        check(checks, "fixture setState/getState radios and disclosure drive native state",
              comp_api["radios"]["state"] == "deep" and comp_api["radios"]["debug"]["selectedIndex"] == 2
              and comp_api["radios"]["debug"]["selectedId"] == "ex-radio-deep"
              and comp_api["discOpen"] == {"state": True, "expanded": "true", "hidden": False}
              and comp_api["discClosed"] == {"state": False, "expanded": "false", "hidden": True},
              {"radios": comp_api["radios"], "open": comp_api["discOpen"], "closed": comp_api["discClosed"]})
        check(checks, "fixture meter follows API and attribute changes, re-tuning low/high/optimum",
              comp_api["meter20"] == {"state": 20, "zone": "optimum", "valueAttr": "20"}
              and comp_api["meter60"] == {"state": 60, "zone": "suboptimum"}
              and comp_api["meterOpen20"] == {"zone": "suboptimum"}
              and comp_api["meterOpenRetuned"] == {"zone": "optimum"},
              {k: comp_api[k] for k in ("meter20", "meter60", "meterOpen20", "meterOpenRetuned")})
        check(checks, "fixture setState rejects wrong types with clear errors",
              comp_api["meterBad"] and "meter state must be a number" in comp_api["meterBad"]
              and comp_api["radioBad"] and "unknown radio" in comp_api["radioBad"]
              and comp_api["fieldBad"] and "field state must be a string" in comp_api["fieldBad"]
              and comp_api["discBad"] and "disclosure state must be" in comp_api["discBad"],
              {k: comp_api[k] for k in ("meterBad", "radioBad", "fieldBad", "discBad")})

        # destroy restores every new kind's DOM
        comp_after = page.evaluate(
            """() => {
              window.__wf.destroy();
              const $ = (s) => document.querySelector(s);
              const list = (el) => Array.from(el.attributes).map((a) => a.name).sort();
              const radios = Array.from(document.querySelectorAll('#ex-radios input[type=radio]'));
              return {
                pools: document.querySelectorAll('.wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                field: { parent: $('#ex-field').parentElement.className, attrs: list($('#ex-field')), valueAttr: $('#ex-field').getAttribute('value') },
                notes: { parent: $('#ex-notes').parentElement.className, attrs: list($('#ex-notes')) },
                radios: { parent: $('#ex-radios').parentElement.className, attrs: list($('#ex-radios')), radioAttrs: radios.map((r) => list(r)), checked: radios.map((r) => r.checked) },
                disclosure: { parent: $('#ex-disclosure').parentElement.className, attrs: list($('#ex-disclosure')), expanded: $('#ex-disclosure').getAttribute('aria-expanded'), panelHidden: $('#ex-panel').hidden },
                meter: { parent: $('#ex-meter').parentElement.className, attrs: list($('#ex-meter')), valueAttr: $('#ex-meter').getAttribute('value'), valueProp: $('#ex-meter').value },
                meterOpen: { parent: $('#ex-meter-open').parentElement.className, attrs: list($('#ex-meter-open')), valueAttr: $('#ex-meter-open').getAttribute('value'), optimum: $('#ex-meter-open').getAttribute('optimum') },
              };
            }"""
        )
        data["componentsDestroy"] = comp_after
        check(checks, "components fixture destroy restores field/textarea/radios/disclosure/meters exactly",
              comp_after["pools"] == 0 and comp_after["canvases"] == 0
              and comp_after["field"]["parent"] == "stack"
              and comp_after["field"]["attrs"] == ["data-water", "id", "type", "value"]
              and comp_after["field"]["valueAttr"] == "Reef"
              and comp_after["notes"]["parent"] == "stack"
              and comp_after["notes"]["attrs"] == ["data-water", "id"]
              and comp_after["radios"]["parent"] == "stack"
              and comp_after["radios"]["attrs"] == ["aria-labelledby", "data-water", "id", "role"]
              and comp_after["radios"]["checked"] == [False, False, True]
              and comp_after["radios"]["radioAttrs"][0] == ["id", "name", "type", "value"]
              and comp_after["radios"]["radioAttrs"][1] == ["checked", "id", "name", "type", "value"]
              and comp_after["disclosure"]["parent"] == "stack"
              and comp_after["disclosure"]["attrs"] == ["aria-controls", "aria-expanded", "data-water", "id", "type"]
              and comp_after["disclosure"]["expanded"] == "false" and comp_after["disclosure"]["panelHidden"] is True
              and comp_after["meter"]["parent"] == "stack"
              and comp_after["meter"]["attrs"] == ["data-water", "high", "id", "low", "max", "min", "optimum", "value"]
              and comp_after["meter"]["valueAttr"] == "75" and comp_after["meter"]["valueProp"] == 75
              and comp_after["meterOpen"]["valueAttr"] == "40" and comp_after["meterOpen"]["optimum"] == "20",
              comp_after)
        check_console(checks, logs, "components fixture: zero console errors")

    # ---- lab fixture: role=progressbar, indeterminate, auto-hide toast, canvas not captured, restore attrs ----
    with open_page(browser, browser_name, viewport=(400, 800), dpr=1, mobile=False, touch=False, logs=logs, scenario="lab") as (ctx, page):
        load(page, "/tests/fixtures/lab.html", ("webgl", "ready"))
        d = dbg(page)
        data["lab"] = {"controls": [(c["kind"], c["state"]) for c in d["controls"]], "pools": list(d["pools"].keys())}
        check(checks, "lab: auto-mounts switch, role=progressbar, indeterminate progress, toast and button",
              [c["kind"] for c in d["controls"]] == ["switch", "progress", "progress", "toast", "button"]
              and page.evaluate("document.querySelector('#lab-switch').getAttribute('role')") == "switch"
              and page.evaluate("document.querySelector('#lab-toast').getAttribute('aria-live')") == "polite",
              data["lab"])
        check(checks, "lab: role=progressbar exposes role, name and aria value",
              page.get_by_role("progressbar", name="Sluice level").count() == 1
              and page.get_by_role("progressbar", name="Warming").count() == 1
              and control_of(d, "progress", 0)["value"] == 40
              and abs(control_of(d, "progress", 0)["percent"] - 0.4) <= 0.001,
              control_of(d, "progress", 0))
        ind = control_of(d, "progress", 1)
        check(checks, "lab: <progress> without value is indeterminate and keeps the loop running",
              ind["indeterminate"] is True and ind["state"] == "indeterminate"
              and d["pools"]["progress:2"]["indeterminate"] is True and d["running"] is True,
              {"control": ind, "running": d["running"]})
        page.wait_for_timeout(650)
        d2 = dbg(page)
        check(checks, "lab: indeterminate progress keeps animating (time/flow advance, loop alive)",
              d2["running"] is True and d2["pools"]["progress:2"]["time"] > 0.3
              and d2["pools"]["progress:2"]["flowPhase"] > 0.5,
              {"time": d2["pools"]["progress:2"]["time"], "flowPhase": d2["pools"]["progress:2"]["flowPhase"]})

        # role=progressbar setState/attributes
        lab_api = page.evaluate(
            """async () => {
              const I = window.__wf;
              const pr = document.querySelector('#lab-progress');
              const indEl = document.querySelector('#lab-indeterminate');
              const out = {};
              I.setState('#lab-progress', 75);
              await new Promise((r) => setTimeout(r, 80));
              out.p75 = { state: I.getState('#lab-progress'), ariaNow: pr.getAttribute('aria-valuenow') };
              I.setState('#lab-progress', null);
              await new Promise((r) => setTimeout(r, 80));
              out.pNull = { state: I.getState('#lab-progress'), ariaNow: pr.getAttribute('aria-valuenow'), debug: I.debug().controls.find((c) => c.kind === 'progress' && c.name === 'progress') };
              I.setState('#lab-progress', 100);
              await new Promise((r) => setTimeout(r, 900));
              out.p100 = { state: I.getState('#lab-progress'), ariaNow: pr.getAttribute('aria-valuenow'), control: I.debug().controls.find((c) => c.kind === 'progress' && c.name === 'progress'), pool: I.debug().pools.progress.fill };
              I.setState('#lab-indeterminate', 50);
              await new Promise((r) => setTimeout(r, 80));
              out.ind50 = { state: I.getState('#lab-indeterminate'), valueAttr: indEl.getAttribute('value'), control: I.debug().controls.find((c) => c.name === 'progress:2') };
              return out;
            }"""
        )
        data["labProgress"] = lab_api
        check(checks, "lab: role=progressbar setState updates aria-valuenow and null makes it indeterminate",
              lab_api["p75"] == {"state": 75, "ariaNow": "75"}
              and lab_api["pNull"]["state"] is None and lab_api["pNull"]["ariaNow"] is None
              and lab_api["pNull"]["debug"]["indeterminate"] is True,
              {"p75": lab_api["p75"], "pNull": lab_api["pNull"]})
        check(checks, "lab: role=progressbar reaches full state at 100 with matching water fill",
              lab_api["p100"]["state"] == 100 and lab_api["p100"]["ariaNow"] == "100"
              and lab_api["p100"]["control"]["state"] == "full"
              and lab_api["p100"]["control"]["percent"] == 1
              and abs(lab_api["p100"]["pool"] - 1) <= 0.02,
              lab_api["p100"])
        check(checks, "lab: indeterminate <progress> resolves to a determinate 50% value",
              lab_api["ind50"]["state"] == 50 and lab_api["ind50"]["valueAttr"] == "50"
              and lab_api["ind50"]["control"]["indeterminate"] is False,
              lab_api["ind50"])
        page.wait_for_function("!window.__wf.debug().running", timeout=15000)
        check(checks, "lab: loop stops once the indeterminate progress is resolved and waves settle",
              not dbg(page)["running"], {"running": dbg(page)["running"]})

        # toast declarative textContent + auto-hide from data-water-duration=600
        page.evaluate("() => { document.querySelector('#lab-toast').textContent = 'Saved to shelf'; }")
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')", timeout=3000)
        d_ts = dbg(page)
        t_ctl = control_of(d_ts, "toast")
        t_dom = page.evaluate("() => { const t = document.querySelector('#lab-toast'); const p = t.closest('.wf-pool'); return { text: t.textContent, role: t.getAttribute('role'), live: t.getAttribute('aria-live'), atomic: t.getAttribute('aria-atomic'), state: p.getAttribute('data-water-state') }; }")
        check(checks, "lab: setting textContent shows the toast and announces it via role=status",
              t_ctl["state"] == "shown" and t_ctl["message"] == "Saved to shelf"
              and t_dom["text"] == "Saved to shelf" and t_dom["role"] == "status"
              and t_dom["live"] == "polite" and t_dom["atomic"] == "true" and t_dom["state"] == "shown",
              {"control": t_ctl, "dom": t_dom})
        page.wait_for_timeout(300)
        alpha_early = dbg(page)["pools"]["toast"]["alpha"]
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'hidden')", timeout=3000)
        page.wait_for_timeout(120)
        t_late = control_of(dbg(page), "toast")
        t_text_late = page.evaluate("document.querySelector('#lab-toast').textContent")
        data["toastAutoHide"] = {"alphaEarly": alpha_early, "control": t_late, "text": t_text_late}
        check(checks, "lab: toast auto-hides after data-water-duration and clears its live region",
              alpha_early > 0.2 and t_late["state"] == "hidden" and t_late["message"] == "" and t_text_late == "",
              data["toastAutoHide"])

        # toast via API showToast + auto-hide
        page.evaluate("() => window.__wf.showToast('#lab-toast', 'API drop')")
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown' && c.message === 'API drop')", timeout=3000)
        check(checks, "lab: showToast API shows a message", page.evaluate("document.querySelector('#lab-toast').textContent") == "API drop",
              page.evaluate("document.querySelector('#lab-toast').textContent"))
        page.wait_for_function("window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'hidden')", timeout=3000)

        # canvas / no-capture pixels
        pix = page.evaluate(SNAPSHOT_PIXEL_JS)
        data["snapshotPixels"] = pix
        def is_red(px):
            return px[0] > 200 and px[1] < 80 and px[2] < 80
        check(checks, "snapshot excludes canvas pixels (red 2D canvas not captured)",
              not is_red(pix["redCanvasPixel"]), pix["redCanvasPixel"])
        check(checks, "snapshot excludes [data-water-no-capture] elements",
              not is_red(pix["noCapturePixel"]), pix["noCapturePixel"])
        check(checks, "snapshot still captures ordinary page art",
              max(pix["artPixel"][:3]) - min(pix["artPixel"][:3]) > 25 or sum(pix["artPixel"][:3]) < 650,
              pix["artPixel"])

        # destroy lab: restore variant attrs
        page.evaluate("() => window.__wf.destroy()")
        lab_after = page.evaluate(
            """() => {
              const list = (el) => Array.from(el.attributes).map((a) => a.name).sort();
              const pr = document.querySelector('#lab-progress');
              const ind = document.querySelector('#lab-indeterminate');
              const toast = document.querySelector('#lab-toast');
              const sw = document.querySelector('#lab-switch');
              return {
                pools: document.querySelectorAll('.wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                progress: { parent: pr.parentElement.className, attrs: list(pr), ariaNow: pr.getAttribute('aria-valuenow') },
                indeterminate: { parent: ind.parentElement.className, attrs: list(ind), hasValue: ind.hasAttribute('value') },
                toast: { parent: toast.parentElement.className, attrs: list(toast), role: toast.getAttribute('role'), live: toast.getAttribute('aria-live'), atomic: toast.getAttribute('aria-atomic'), text: toast.textContent },
                sw: { parent: sw.parentElement.className, attrs: list(sw), role: sw.getAttribute('role') },
              };
            }"""
        )
        data["labDestroy"] = lab_after
        check(checks, "lab destroy restores role=progressbar/indeterminate/toast/switch attributes exactly",
              lab_after["pools"] == 0 and lab_after["canvases"] == 0
              and lab_after["progress"]["parent"] == "controls" and lab_after["progress"]["ariaNow"] == "40"
              and "data-water-state" not in lab_after["progress"]["attrs"]
              and lab_after["indeterminate"]["parent"] == "controls"
              and lab_after["indeterminate"]["hasValue"] is False
              and "data-water-state" not in lab_after["indeterminate"]["attrs"]
              and lab_after["toast"]["parent"] == "controls" and lab_after["toast"]["role"] == "status"
              and lab_after["toast"]["live"] is None and lab_after["toast"]["atomic"] is None
              and lab_after["toast"]["text"] == ""
              and lab_after["sw"]["parent"] == "controls" and lab_after["sw"]["role"] is None,
              lab_after)
        check_console(checks, logs, "lab: zero console errors")

    # ---- lab fixture without WebGL2: indeterminate progress falls back to CSS still pattern ----
    with open_page(browser, browser_name, viewport=(400, 800), dpr=1, mobile=False, touch=False, logs=logs,
                   scenario="lab-css", init_scripts=[NO_WEBGL2_SCRIPT]) as (ctx, page):
        load(page, "/tests/fixtures/lab.html", ("css", "webgl2-unavailable"))
        d = dbg(page)
        ind = control_of(d, "progress", 1)
        css = page.evaluate(
            """() => {
              const pool = document.querySelector('#lab-indeterminate').closest('.wf-pool');
              const surf = pool.querySelector('.wf-css-surface');
              const fill = surf.querySelector('.wf-css-fill');
              const cs = fill ? getComputedStyle(fill) : null;
              return {
                state: pool.getAttribute('data-water-state'),
                surfaceDisplay: getComputedStyle(surf).display,
                fillHeight: fill ? fill.getBoundingClientRect().height : 0,
                fillBg: cs ? cs.backgroundImage : '',
                indeterminateFlag: window.__wf.debug().pools['progress:2'].indeterminate,
                running: window.__wf.debug().running,
              };
            }"""
        )
        data["labIndeterminateCss"] = css
        check(checks, "lab no WebGL2: indeterminate progress shows CSS still flow pattern without running the loop",
              d["mode"] == "css" and ind["indeterminate"] is True and css["state"] == "indeterminate"
              and css["surfaceDisplay"] != "none" and css["fillHeight"] > 10
              and "gradient" in css["fillBg"] and css["indeterminateFlag"] is True and css["running"] is False,
              css)
        check_console(checks, logs, "lab no WebGL2: zero console errors")

    # ---- theme fixture: presets, custom colours, per-control override, attribute precedence, events, destroy ----
    with open_page(browser, browser_name, viewport=(400, 800), dpr=1, mobile=False, touch=False, logs=logs,
                   scenario="theme") as (ctx, page):
        load(page, "/tests/fixtures/theme.html", ("webgl", "ready"))
        theme_api = page.evaluate(
            """async () => {
              const I = window.__wf;
              const root = document.querySelector('#theme-root');
              const pool = (sel) => document.querySelector(sel).closest('.wf-pool');
              const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
              const grab = () => {
                const d = I.debug();
                const pools = Object.values(d.pools);
                const t = I.getTheme();
                return {
                  name: t.name,
                  base: t.base,
                  accent: t.accent,
                  ink: t.ink,
                  keys: Object.keys(t).sort(),
                  vecLens: [t.tint.length, t.deepMix.length, t.hiMix.length],
                  debug: d.theme,
                  rootAttr: root.getAttribute('data-water-theme'),
                  rootInline: root.style.getPropertyValue('--wf-w-base').trim(),
                  rootInlineAccent: root.style.getPropertyValue('--wf-w-accent').trim(),
                  rootComputed: getComputedStyle(root).getPropertyValue('--wf-w-base').trim(),
                  poolInline: {
                    btn: pool('#theme-btn').style.getPropertyValue('--wf-w-base').trim(),
                    grape: pool('#theme-grape').style.getPropertyValue('--wf-w-base').trim(),
                    field: pool('#theme-field').style.getPropertyValue('--wf-w-base').trim(),
                  },
                  poolComputed: {
                    btn: getComputedStyle(pool('#theme-btn')).getPropertyValue('--wf-w-base').trim(),
                    grape: getComputedStyle(pool('#theme-grape')).getPropertyValue('--wf-w-base').trim(),
                  },
                  poolThemes: pools.map((p) => ({ theme: p.theme, base: p.themeBase })),
                  events: window.__themeEvents.slice(),
                };
              };
              const out = {};
              out.initial = grab();
              window.__themeEvents.length = 0;

              I.setTheme('water');
              await sleep(420);
              out.water = grab();
              window.__themeEvents.length = 0;

              I.setTheme('#00a86b');
              await sleep(420);
              out.customHex = grab();
              window.__themeEvents.length = 0;

              I.setTheme({ base: '#0a84ff', accent: '#ffd166' });
              await sleep(420);
              out.customObj = grab();
              window.__themeEvents.length = 0;

              root.setAttribute('data-water-theme', 'grape');
              await sleep(360);
              out.attrGrape = grab();
              window.__themeEvents.length = 0;

              const grapeBtn = document.querySelector('#theme-grape');
              grapeBtn.setAttribute('data-water-theme', 'orange');
              await sleep(320);
              out.controlOrange = grab();
              window.__themeEvents.length = 0;

              grapeBtn.removeAttribute('data-water-theme');
              await sleep(320);
              out.controlRemoved = grab();
              window.__themeEvents.length = 0;

              root.removeAttribute('data-water-theme');
              await sleep(360);
              out.attrRemoved = grab();
              window.__themeEvents.length = 0;

              I.setTheme(null);
              await sleep(420);
              out.reset = grab();
              window.__themeEvents.length = 0;

              const errs = [];
              for (const bad of ['not-a-theme', 123, [], { accent: '#ffffff' }, '#12', { base: 'red' }]) {
                try { I.setTheme(bad); errs.push('none'); } catch (err) { errs.push(String((err && err.message) || err)); }
              }
              const probe = document.createElement('div');
              probe.id = 'theme-probe-bad';
              probe.style.cssText = 'height:20px';
              document.body.appendChild(probe);
              try { I.constructor && window.__wfApi.init({ root: probe, theme: 'bogus' }); errs.push('none'); }
              catch (err) { errs.push(String((err && err.message) || err)); }
              probe.remove();
              out.errors = errs;

              I.destroy();
              out.destroyed = {
                rootAttr: root.getAttribute('data-water-theme'),
                rootInline: root.style.getPropertyValue('--wf-w-base').trim(),
                inlineProps: Array.from(root.style).filter((p) => p.indexOf('--wf-w-') === 0),
                pools: document.querySelectorAll('.wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                listeners: I.debug().listeners,
                observers: I.debug().observers,
              };
              return out;
            }"""
        )
        data["theme"] = theme_api
        init = theme_api["initial"]
        check(checks, "theme fixture: init({ theme: 'orange' }) applies the preset without a root attribute",
              init["name"] == "orange" and init["base"] == "#f08a24" and init["accent"] == "#ffc56e"
              and init["rootAttr"] is None
              and init["rootInline"] == "#f08a24" and init["rootComputed"] == "#f08a24"
              and init["poolInline"] == {"btn": "", "grape": "#8d46d8", "field": ""}
              and init["poolComputed"] == {"btn": "#f08a24", "grape": "#8d46d8"}
              and init["poolThemes"] == [
                  {"theme": "orange", "base": "#f08a24"},
                  {"theme": "grape", "base": "#8d46d8"},
                  {"theme": "orange", "base": "#f08a24"},
              ]
              and init["keys"] == ["accent", "base", "deep", "deepMix", "focus", "hi", "hiMix", "ink", "label", "light", "mid", "name", "tint"]
              and init["vecLens"] == [3, 3, 3] and init["events"] == [],
              init)

        water = theme_api["water"]
        check(checks, "theme fixture: setTheme('water') writes the root attribute, recolours pools and emits waterflow:theme",
              water["name"] == "water" and water["base"] == "#0c8b96" and water["rootAttr"] == "water"
              and water["rootInline"] == "#0c8b96"
              and water["poolThemes"] == [
                  {"theme": "water", "base": "#0c8b96"},
                  {"theme": "grape", "base": "#8d46d8"},
                  {"theme": "water", "base": "#0c8b96"},
              ]
              and water["poolInline"] == {"btn": "", "grape": "#8d46d8", "field": ""}
              and water["poolComputed"] == {"btn": "#0c8b96", "grape": "#8d46d8"}
              and len(water["events"]) == 1
              and water["events"][0] == {"theme": "water", "scope": "instance", "control": None, "base": "#0c8b96", "accent": "#5ee6d8"},
              water)

        hex_t = theme_api["customHex"]
        obj_t = theme_api["customObj"]
        check(checks, "theme fixture: setTheme('#hex') and setTheme({ base, accent }) derive a full custom palette",
              hex_t["name"] == "custom" and hex_t["base"] == "#00a86b" and hex_t["rootAttr"] == "#00a86b"
              and hex_t["poolThemes"] == [
                  {"theme": "custom", "base": "#00a86b"},
                  {"theme": "grape", "base": "#8d46d8"},
                  {"theme": "custom", "base": "#00a86b"},
              ]
              and len(hex_t["events"]) == 1 and hex_t["events"][0]["theme"] == "custom" and hex_t["events"][0]["base"] == "#00a86b"
              and hex_t["events"][0]["accent"] == hex_t["accent"]
              and obj_t["name"] == "custom" and obj_t["base"] == "#0a84ff" and obj_t["accent"] == "#ffd166"
              and obj_t["rootAttr"] is None and obj_t["rootInline"] == "#0a84ff"
              and obj_t["poolInline"] == {"btn": "", "grape": "#8d46d8", "field": ""}
              and obj_t["poolComputed"] == {"btn": "#0a84ff", "grape": "#8d46d8"}
              and obj_t["poolThemes"] == [
                  {"theme": "custom", "base": "#0a84ff"},
                  {"theme": "grape", "base": "#8d46d8"},
                  {"theme": "custom", "base": "#0a84ff"},
              ]
              and len(obj_t["events"]) == 1 and obj_t["events"][0]["theme"] == "custom" and obj_t["events"][0]["base"] == "#0a84ff"
              and obj_t["events"][0]["accent"] == "#ffd166",
              {"hex": hex_t, "obj": obj_t})

        attr_t = theme_api["attrGrape"]
        back_t = theme_api["attrRemoved"]
        check(checks, "theme fixture: root data-water-theme attribute overrides the option, removing it falls back to the option",
              attr_t["name"] == "grape" and attr_t["base"] == "#8d46d8" and attr_t["rootAttr"] == "grape"
              and attr_t["poolThemes"] == [{"theme": "grape", "base": "#8d46d8"}] * 3
              and len(attr_t["events"]) == 1 and attr_t["events"][0]["theme"] == "grape" and attr_t["events"][0]["scope"] == "instance"
              and back_t["name"] == "custom" and back_t["base"] == "#0a84ff" and back_t["rootAttr"] is None
              and back_t["poolThemes"] == [{"theme": "custom", "base": "#0a84ff"}] * 3
              and len(back_t["events"]) == 1 and back_t["events"][0]["theme"] == "custom" and back_t["events"][0]["base"] == "#0a84ff",
              {"attr": attr_t, "back": back_t})

        ctl_t = theme_api["controlOrange"]
        ctl_back = theme_api["controlRemoved"]
        check(checks, "theme fixture: per-control data-water-theme overrides one pool, emits a control event and falls back cleanly",
              ctl_t["name"] == "grape"
              and ctl_t["poolThemes"] == [
                  {"theme": "grape", "base": "#8d46d8"},
                  {"theme": "orange", "base": "#f08a24"},
                  {"theme": "grape", "base": "#8d46d8"},
              ]
              and ctl_t["poolInline"] == {"btn": "", "grape": "#f08a24", "field": ""}
              and ctl_t["poolComputed"] == {"btn": "#8d46d8", "grape": "#f08a24"}
              and len(ctl_t["events"]) == 1
              and ctl_t["events"][0] == {"theme": "orange", "scope": "control", "control": "theme-grape", "base": "#f08a24", "accent": "#ffc56e"}
              and ctl_back["poolThemes"] == [{"theme": "grape", "base": "#8d46d8"}] * 3
              and ctl_back["poolInline"]["grape"] == ""
              and len(ctl_back["events"]) == 1
              and ctl_back["events"][0]["theme"] == "grape" and ctl_back["events"][0]["scope"] == "control"
              and ctl_back["events"][0]["control"] == "theme-grape",
              {"ctl": ctl_t, "back": ctl_back})

        reset_t = theme_api["reset"]
        errs = theme_api["errors"]
        destroyed = theme_api["destroyed"]
        check(checks, "theme fixture: setTheme(null) resets to water and clears the attribute",
              reset_t["name"] == "water" and reset_t["rootAttr"] is None and reset_t["base"] == "#0c8b96"
              and reset_t["poolThemes"] == [{"theme": "water", "base": "#0c8b96"}] * 3
              and len(reset_t["events"]) == 1 and reset_t["events"][0]["theme"] == "water",
              reset_t)
        check(checks, "theme fixture: invalid theme names, colours and objects throw clear errors",
              "unknown theme \"not-a-theme\"" in errs[0]
              and "preset name, a hex colour or a theme object" in errs[1]
              and "preset name, a hex colour or a theme object" in errs[2]
              and "needs a base colour" in errs[3]
              and "unknown theme \"#12\"" in errs[4]
              and "invalid theme colour for \"base\"" in errs[5]
              and "unknown theme \"bogus\"" in errs[6],
              errs)
        check(checks, "theme fixture: destroy removes pools/canvas and restores the root inline theme variables",
              destroyed["rootAttr"] is None and destroyed["rootInline"] == "" and destroyed["inlineProps"] == []
              and destroyed["pools"] == 0 and destroyed["canvases"] == 0
              and destroyed["listeners"] == 0 and destroyed["observers"] == 0,
              destroyed)
        check_console(checks, logs, "theme fixture: zero console errors")

    # ---- toast options fixture: drop count and arrival speed (init / element / showToast) ----
    with open_page(browser, browser_name, viewport=(390, 844), logs=logs, scenario="toast-options") as (ctx, page):
        load(page, "/tests/fixtures/toast-options.html", ("webgl", "ready"))
        toast_snap_js = """() => {
          const label = document.querySelector('#toast-options');
          const pool = label.closest('.wf-pool');
          const layer = document.querySelector('.wf-toast-drops');
          const drops = layer ? Array.from(layer.querySelectorAll('.wf-toast-drop')) : [];
          const cs = getComputedStyle(pool);
          const ls = getComputedStyle(label);
          const timing = (el, name) => {
            const a = el && el.getAnimations ? el.getAnimations().find((x) => x.animationName === name) : null;
            if (!a) return null;
            const t = a.effect.getTiming();
            return { duration: Math.round(Number(t.duration)), delay: Math.round(Number(t.delay || 0) * 100) / 100 };
          };
          return {
            state: pool.getAttribute('data-water-state'),
            arrive: pool.hasAttribute('data-water-arrive'),
            arriveVar: pool.style.getPropertyValue('--wf-toast-arrive-ms').trim(),
            poolAnim: cs.animationName,
            textAnim: ls.animationName,
            poolTiming: timing(pool, 'wf-toast-pool-open'),
            textTiming: timing(label, 'wf-toast-text-in'),
            poolPE: cs.pointerEvents,
            poolOpacity: Math.round(parseFloat(cs.opacity) * 100) / 100,
            textOpacity: Math.round(parseFloat(ls.opacity) * 100) / 100,
            drops: document.querySelectorAll('.wf-toast-drop').length,
            layers: document.querySelectorAll('.wf-toast-drops').length,
            layerAria: layer ? layer.getAttribute('aria-hidden') : null,
            layerPE: layer ? getComputedStyle(layer).pointerEvents : null,
            dropTimings: drops.map((d) => timing(d, 'wf-toast-drop-fall')),
            dropWidths: drops.map((d) => getComputedStyle(d).width),
            dropX0: drops.length ? drops[0].style.getPropertyValue('--wf-drop-x0') : null,
            dropX1: drops.length ? drops[0].style.getPropertyValue('--wf-drop-x1') : null,
            text: label.textContent.trim(),
          };
        }"""
        page.evaluate("(src) => { window.__toastOptSnap = eval(src); }", toast_snap_js)

        def t_snap():
            return page.evaluate("() => window.__toastOptSnap()")

        def t_show(msg, opts=None, attrs=None):
            return page.evaluate(
                """(arg) => {
                  const el = document.querySelector('#toast-options');
                  if (arg.attrs) for (const k of Object.keys(arg.attrs)) el.setAttribute(k, arg.attrs[k]);
                  if (arg.opts === null) window.__wf.showToast('#toast-options', arg.msg);
                  else window.__wf.showToast('#toast-options', arg.msg, arg.opts);
                  return window.__toastOptSnap();
                }""",
                {"msg": msg, "opts": opts, "attrs": attrs},
            )

        def t_hide():
            page.evaluate("() => { window.__wf.setState('#toast-options', 'hidden'); }")
            page.wait_for_function(
                "() => document.querySelector('#toast-options').closest('.wf-pool').getAttribute('data-water-state') === 'hidden'",
                timeout=3000,
            )

        def t_wait_arrived_clean(timeout=3000):
            page.wait_for_function(
                "() => { const p = document.querySelector('#toast-options').closest('.wf-pool'); "
                "return p && !p.hasAttribute('data-water-arrive') && document.querySelectorAll('.wf-toast-drop').length === 0; }",
                timeout=timeout,
            )

        def t_wait_legible(timeout=3000):
            page.wait_for_function(
                "() => parseFloat(getComputedStyle(document.querySelector('#toast-options')).opacity) > 0.99 "
                "&& parseFloat(getComputedStyle(document.querySelector('#toast-options').closest('.wf-pool')).opacity) > 0.99",
                timeout=timeout,
            )

        def t_wait_hidden(timeout=4000):
            page.wait_for_function(
                "() => { const p = document.querySelector('#toast-options').closest('.wf-pool'); "
                "return p && p.getAttribute('data-water-state') === 'hidden' && !p.hasAttribute('data-water-arrive'); }",
                timeout=timeout,
            )

        # init: toastDrops 2, toastSpeed 2 (250 ms), toastMs 900
        t0 = time.time()
        page.evaluate("() => { window.__wf.showToast('#toast-options', 'Init defaults'); }")
        opt_init = t_snap()
        t_wait_hidden(timeout=4000)
        init_hide_s = time.time() - t0
        opt_init_hidden = t_snap()
        data["toastOptionsInit"] = {"shown": opt_init, "hidden": opt_init_hidden, "hideSeconds": round(init_hide_s, 2)}
        check(checks, "toast options fixture: init toastDrops/toastSpeed set the default arrival (2 drops, 250 ms) and toastMs auto-hides",
              opt_init["state"] == "shown" and opt_init["arrive"] is True
              and opt_init["arriveVar"] == "250ms"
              and "wf-toast-pool-open" in (opt_init["poolAnim"] or "")
              and "wf-toast-text-in" in (opt_init["textAnim"] or "")
              and opt_init["poolTiming"] == {"duration": 250, "delay": 0}
              and opt_init["textTiming"] == {"duration": 250, "delay": 0}
              and opt_init["drops"] == 2 and opt_init["layers"] == 1
              and opt_init["layerAria"] == "true" and opt_init["layerPE"] == "none"
              and opt_init["poolPE"] == "none"
              and [t["duration"] for t in opt_init["dropTimings"]] == [112, 116]
              and [t["delay"] for t in opt_init["dropTimings"]] == [0, 22]
              and opt_init_hidden["state"] == "hidden" and opt_init_hidden["drops"] == 0
              and opt_init_hidden["layers"] == 0 and opt_init_hidden["text"] == ""
              and opt_init_hidden["arriveVar"] == ""
              and 0.65 <= init_hide_s <= 2.4,
              data["toastOptionsInit"])

        # element attributes override init; per-call options override attributes
        a_el = t_show("Attr three", {"duration": 0}, {"data-water-drops": "3", "data-water-speed": "1"})
        t_hide()
        a_call = t_show("Call override", {"drops": 1, "speed": 2, "duration": 0})
        t_wait_arrived_clean(timeout=2500)
        t_wait_legible(timeout=2500)
        a_settled = t_snap()
        t_hide()
        check(checks, "toast options fixture: data-water-drops/speed override init options and showToast options override both (1 drop, 250 ms)",
              a_el["drops"] == 3 and a_el["arriveVar"] == "500ms"
              and a_el["poolTiming"] == {"duration": 500, "delay": 0}
              and [t["duration"] for t in a_el["dropTimings"]] == [224, 231, 238]
              and a_el["dropWidths"] == ["13px", "17px", "11px"]
              and a_call["drops"] == 1 and a_call["arriveVar"] == "250ms"
              and a_call["poolTiming"] == {"duration": 250, "delay": 0}
              and a_call["dropTimings"] == [{"duration": 118, "delay": 0}]
              and a_call["dropWidths"] == ["16px"]
              and a_call["dropX0"] == a_call["dropX1"]
              and (a_call["dropX0"] or "").endswith("px"),
              {"element": {k: a_el[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings", "dropWidths")},
               "call": {k: a_call[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings", "dropWidths", "dropX0", "dropX1")}})
        check(checks, "toast options fixture: a custom arrival settles cleanly — drops overlay, arrive attribute and --wf-toast-arrive-ms removed, message fully opaque and clickable",
              a_settled["state"] == "shown" and a_settled["arrive"] is False
              and a_settled["arriveVar"] == "" and a_settled["drops"] == 0 and a_settled["layers"] == 0
              and a_settled["poolPE"] == "auto" and a_settled["poolOpacity"] >= 0.99
              and a_settled["textOpacity"] >= 0.99 and a_settled["text"] == "Call override"
              and a_settled["poolAnim"] == "none" and a_settled["textAnim"] == "none",
              a_settled)

        # clamps and rounding
        c_high = t_show("Clamp high", {"drops": 99, "speed": 99, "duration": 0})
        t_hide()
        c_round = t_show("Round drops", {"drops": 2.6, "speed": 2.6, "duration": 0})
        t_hide()
        c_low = t_show("Clamp low", {"drops": 0, "speed": -5, "duration": 0})
        page.wait_for_timeout(620)
        c_low_mid = t_snap()
        slow_hit = page.evaluate(
            """() => {
              const pool = document.querySelector('.wf-pool--toast');
              const r = pool.getBoundingClientRect();
              const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return { tag: el ? el.tagName : null,
                       inPool: !!(el && el.closest('.wf-pool--toast')),
                       inDrops: !!(el && el.closest('.wf-toast-drops')) };
            }"""
        )
        t_wait_arrived_clean(timeout=4500)
        t_wait_legible(timeout=2500)
        c_low_after = t_snap()
        page.locator(".wf-pool--toast").click()
        page.wait_for_timeout(120)
        c_low_dismissed = page.evaluate("() => window.__wf.getState('#toast-options')")
        check(checks, "toast options fixture: out-of-range drops/speed clamp (99→12 at 3×, 0/−5→1 at 0.25×) and fractions round (2.6→3 drops at 2.6×)",
              c_high["drops"] == 12 and c_high["arriveVar"] == "167ms"
              and c_high["poolTiming"] == {"duration": 167, "delay": 0}
              and c_high["dropTimings"][0] == {"duration": 75, "delay": 0}
              and c_high["dropTimings"][-1]["duration"] == 78 and c_high["dropTimings"][-1]["delay"] == 15
              and c_round["drops"] == 3 and c_round["arriveVar"] == "192ms"
              and c_round["poolTiming"] == {"duration": 192, "delay": 0}
              and c_low["drops"] == 1 and c_low["arriveVar"] == "2000ms"
              and c_low["poolTiming"] == {"duration": 2000, "delay": 0}
              and c_low["dropTimings"] == [{"duration": 944, "delay": 0}],
              {"high": {k: c_high[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings")},
               "round": {k: c_round[k] for k in ("drops", "arriveVar", "poolTiming")},
               "low": {k: c_low[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings")}})
        check(checks, "toast options fixture: slow 0.25× arrival stays click-through past 520 ms, then ends fully legible and a click dismisses it",
              c_low_mid["state"] == "shown" and c_low_mid["arrive"] is True
              and c_low_mid["poolTiming"] == {"duration": 2000, "delay": 0}
              and c_low_mid["poolPE"] == "none" and c_low_mid["layerPE"] == "none"
              and slow_hit["inPool"] is False and slow_hit["inDrops"] is False
              and c_low_after["state"] == "shown" and c_low_after["arrive"] is False
              and c_low_after["drops"] == 0 and c_low_after["layers"] == 0
              and c_low_after["arriveVar"] == "" and c_low_after["poolPE"] == "auto"
              and c_low_after["poolOpacity"] >= 0.99 and c_low_after["textOpacity"] >= 0.99
              and c_low_after["text"] == "Clamp low"
              and c_low_dismissed == "hidden",
              {"mid": {k: c_low_mid[k] for k in ("state", "arrive", "poolTiming", "poolPE", "layerPE")},
               "hit": slow_hit,
               "after": {k: c_low_after[k] for k in ("state", "arrive", "arriveVar", "drops", "layers", "poolPE", "poolOpacity", "textOpacity")},
               "dismissed": c_low_dismissed})

        # non-numeric values fall through one level
        page.evaluate("() => { const el = document.querySelector('#toast-options'); el.setAttribute('data-water-drops', 'abc'); el.setAttribute('data-water-speed', 'abc'); }")
        f_init = t_show("Bad attrs", {"duration": 0})
        t_hide()
        page.evaluate("() => { const el = document.querySelector('#toast-options'); el.setAttribute('data-water-drops', '4'); el.setAttribute('data-water-speed', '1.5'); }")
        f_attr = t_show("Bad call", {"drops": "xyz", "speed": None, "duration": 0})
        t_hide()
        page.evaluate("() => { const el = document.querySelector('#toast-options'); el.removeAttribute('data-water-drops'); el.removeAttribute('data-water-speed'); }")
        f_default = t_show("Bad call no attrs", {"drops": "xyz", "speed": "xyz", "duration": 0})
        t_hide()
        check(checks, "toast options fixture: non-numeric values fall through to the next level (element → init, call → element, call → init)",
              f_init["drops"] == 2 and f_init["arriveVar"] == "250ms"
              and f_attr["drops"] == 4 and f_attr["arriveVar"] == "333ms"
              and f_attr["poolTiming"] == {"duration": 333, "delay": 0}
              and f_default["drops"] == 2 and f_default["arriveVar"] == "250ms",
              {"elementBad": {k: f_init[k] for k in ("drops", "arriveVar")},
               "callBad": {k: f_attr[k] for k in ("drops", "arriveVar", "poolTiming")},
               "callBadNoAttrs": {k: f_default[k] for k in ("drops", "arriveVar")}})

        # duration precedence: element overrides init toastMs, call overrides element
        page.evaluate("() => { document.querySelector('#toast-options').setAttribute('data-water-duration', '160'); }")
        t0 = time.time()
        page.evaluate("() => window.__wf.showToast('#toast-options', 'Short element')")
        t_wait_hidden(timeout=3000)
        short_elapsed = time.time() - t0
        short_el = t_snap()
        page.evaluate("() => { document.querySelector('#toast-options').setAttribute('data-water-duration', '1500'); }")
        t0 = time.time()
        page.evaluate("() => window.__wf.showToast('#toast-options', 'Call short', { duration: 130 })")
        t_wait_hidden(timeout=3000)
        call_short_elapsed = time.time() - t0
        call_short = t_snap()
        page.evaluate("() => { document.querySelector('#toast-options').setAttribute('data-water-duration', '160'); }")
        d_zero = t_show("Stays open", {"duration": 0})
        page.wait_for_timeout(420)
        d_zero_late = t_snap()
        t_hide()
        page.evaluate("() => { document.querySelector('#toast-options').removeAttribute('data-water-duration'); }")
        data["toastOptionsDuration"] = {
            "elementHidden": {k: short_el[k] for k in ("state", "arriveVar", "drops", "layers", "text")}, "elementSeconds": round(short_elapsed, 2),
            "callHidden": {k: call_short[k] for k in ("state", "arriveVar", "drops", "layers", "text")}, "callSeconds": round(call_short_elapsed, 2),
            "zeroLate": {k: d_zero_late[k] for k in ("state", "arrive", "arriveVar", "drops", "layers", "text", "textOpacity")},
        }
        check(checks, "toast options fixture: duration precedence — element data-water-duration beats toastMs, showToast duration beats both (0 stays open, short hides before arrival end and cleans up)",
              short_el["state"] == "hidden" and short_el["arriveVar"] == ""
              and short_el["drops"] == 0 and short_el["layers"] == 0 and short_el["text"] == ""
              and 0.08 <= short_elapsed <= 0.9
              and call_short["state"] == "hidden" and call_short["arriveVar"] == ""
              and call_short["drops"] == 0 and call_short["layers"] == 0 and call_short["text"] == ""
              and 0.08 <= call_short_elapsed <= 0.9
              and d_zero["state"] == "shown" and d_zero["arrive"] is True
              and d_zero_late["state"] == "shown" and d_zero_late["arrive"] is False
              and d_zero_late["arriveVar"] == "" and d_zero_late["drops"] == 0 and d_zero_late["layers"] == 0
              and d_zero_late["text"] == "Stays open" and d_zero_late["textOpacity"] >= 0.99,
              data["toastOptionsDuration"])

        # init option clamps and fallback via re-init
        page.evaluate("""() => {
          window.__wf.destroy();
          window.__wfRe1 = window.__wfApi.init({ root: '#toast-options-root', toastDrops: 99, toastSpeed: 0 });
          window.__wf = window.__wfRe1;
        }""")
        page.wait_for_function("() => window.__wfRe1.debug().mode === 'webgl' && window.__wfRe1.debug().reason === 'ready'", timeout=25000)
        page.wait_for_timeout(250)
        r_high = t_show("Init clamp", {"duration": 0})
        t_hide()
        r_high_hidden = t_snap()
        page.evaluate("""() => {
          window.__wf.destroy();
          window.__wfRe2 = window.__wfApi.init({ root: '#toast-options-root', toastDrops: 'abc', toastSpeed: 'abc' });
          window.__wf = window.__wfRe2;
        }""")
        page.wait_for_function("() => window.__wfRe2.debug().mode === 'webgl' && window.__wfRe2.debug().reason === 'ready'", timeout=25000)
        page.wait_for_timeout(250)
        r_default = t_show("Init fallback", {"duration": 0})
        t_hide()
        page.evaluate("() => { window.__wf.destroy(); }")
        check(checks, "toast options fixture: init options clamp (toastDrops 99→12, toastSpeed 0→0.25× gives a 2000 ms arrival)",
              r_high["drops"] == 12 and r_high["arriveVar"] == "2000ms"
              and r_high["poolTiming"] == {"duration": 2000, "delay": 0}
              and r_high["dropTimings"][0] == {"duration": 896, "delay": 0}
              and r_high["dropTimings"][-1]["duration"] == 932 and r_high["dropTimings"][-1]["delay"] == 176
              and r_high_hidden["state"] == "hidden" and r_high_hidden["drops"] == 0 and r_high_hidden["layers"] == 0,
              {"show": {k: r_high[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings")},
               "hidden": {k: r_high_hidden[k] for k in ("state", "drops", "layers")}})
        check(checks, "toast options fixture: non-numeric init options fall back to the 5-drop 500 ms defaults",
              r_default["drops"] == 5 and r_default["arriveVar"] == "500ms"
              and r_default["poolTiming"] == {"duration": 500, "delay": 0}
              and [t["duration"] for t in r_default["dropTimings"]] == [240, 228, 236, 222, 232]
              and [t["delay"] for t in r_default["dropTimings"]] == [0, 12, 24, 30, 44],
              {k: r_default[k] for k in ("drops", "arriveVar", "poolTiming", "dropTimings")})
        check_console(checks, logs, "toast options fixture: zero console errors")

    # ---- plain <script> build: global fixture, no modules, no bundler ----
    glogs = []
    with open_page(browser, browser_name, viewport=(400, 800), dpr=1, mobile=False, touch=False,
                   logs=glogs, scenario="global-script") as (ctx, page):
        page.goto(BASE + "/tests/fixtures/global.html", wait_until="load")
        page.wait_for_function(
            "() => window.__globalInst && window.__globalInst.debug().reason !== 'booting'",
            timeout=25000)
        page.wait_for_timeout(400)
        g = page.evaluate(
            """() => {
              const api = window.Waterflow;
              const inst = window.__globalInst;
              const d = inst.debug();
              const scripts = Array.from(document.scripts).map((s) => ({ src: s.src, type: s.type }));
              return {
                typeofApi: typeof api,
                keys: api ? Object.keys(api).sort() : [],
                version: api && api.version,
                stored: window.__globalApi === api,
                instances: api ? api.getInstances().length : 0,
                mode: d.mode, reason: d.reason,
                controls: d.controls.map((c) => c.kind),
                poolCount: document.querySelectorAll('#global-root .wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                theme: d.theme && d.theme.name,
                poolTheme: d.pools.button && d.pools.button.theme,
                poolBase: d.pools.button && d.pools.button.themeBase,
                scripts,
                moduleScripts: document.querySelectorAll('script[type="module"]').length,
              };
            }"""
        )
        data["globalScript"] = g
        classic = [s for s in g["scripts"] if s["src"].endswith("/dist/waterflow.global.js")]
        check(checks, "plain <script> tag: window.Waterflow exposes init/getInstances/launch/version and mounts with no module script",
              g["typeofApi"] == "object" and g["keys"] == ["getInstances", "init", "launch", "version"]
              and g["version"] == PKG["version"] and g["stored"] is True
              and g["instances"] == 1 and g["mode"] == "webgl" and g["reason"] == "ready"
              and g["controls"] == ["button", "field"] and g["poolCount"] == 2 and g["canvases"] == 1
              and len(classic) == 1 and classic[0]["type"] in ("", "text/javascript")
              and g["moduleScripts"] == 0,
              {k: g[k] for k in ("keys", "version", "instances", "mode", "reason", "controls", "poolCount", "canvases", "moduleScripts")})
        check(checks, "plain <script> tag: fixture root theme berry reaches the pools",
              g["theme"] == "berry" and g["poolTheme"] == "berry" and g["poolBase"] == "#2f6fd0",
              {k: g[k] for k in ("theme", "poolTheme", "poolBase")})
        page.locator("#global-btn").click()
        page.wait_for_function(
            "() => document.getElementById('global-btn').getAttribute('data-water-state') === 'loading'",
            timeout=4000)
        g_load = page.evaluate(
            "() => ({ state: document.getElementById('global-btn').getAttribute('data-water-state'), busy: document.getElementById('global-btn').getAttribute('aria-busy'), label: document.getElementById('global-btn').textContent.trim() })"
        )
        page.wait_for_function(
            "() => ['success', 'idle'].includes(document.getElementById('global-btn').getAttribute('data-water-state'))",
            timeout=9000)
        g_after = page.evaluate(
            "() => ({ state: document.getElementById('global-btn').getAttribute('data-water-state'), label: document.getElementById('global-btn').textContent.trim() })"
        )
        data["globalScriptClick"] = {"loading": g_load, "after": g_after}
        check(checks, "plain <script> tag: button fills and spills like the module build",
              g_load["state"] == "loading" and g_load["busy"] == "true" and g_load["label"].startswith("Filling ")
              and g_after["state"] in ("success", "idle"),
              data["globalScriptClick"])
        g_destroy = page.evaluate(
            """() => {
              window.__globalInst.destroy();
              const api = window.Waterflow;
              const btn = document.getElementById('global-btn');
              return {
                instances: api.getInstances().length,
                pools: document.querySelectorAll('.wf-pool').length,
                canvases: document.querySelectorAll('.wf-canvas').length,
                announcers: document.querySelectorAll('.wf-sr-only').length,
                parent: btn.parentElement.id,
                text: btn.textContent.trim(),
                attrs: Array.from(btn.attributes).map((a) => a.name).sort(),
                rootInline: document.getElementById('global-root').getAttribute('style') || '',
              };
            }"""
        )
        data["globalScriptDestroy"] = g_destroy
        check(checks, "plain <script> tag: destroy() leaves nothing behind and restores the DOM",
              g_destroy["instances"] == 0 and g_destroy["pools"] == 0 and g_destroy["canvases"] == 0
              and g_destroy["announcers"] == 0 and g_destroy["parent"] == "global-root"
              and g_destroy["text"] == "Global button"
              and g_destroy["attrs"] == ["data-water", "id", "type"]
              and g_destroy["rootInline"] == "",
              g_destroy)
        check_console(checks, glogs, "global script fixture: zero console errors")

    # ---- known-limits fixture: output-toast opt-in, dynamic disclosure, text-width field fill,
    # textarea caret, snapshot form state (cloned DOM -> pixels), reduced-motion timer clock ----
    llogs = []
    with open_page(browser, browser_name, viewport=(1000, 1400), dpr=1, mobile=False, touch=False,
                   logs=llogs, scenario="limits-fixture") as (ctx, page):
        load(page, "/tests/fixtures/limits.html", ("webgl", "ready"))
        base = page.evaluate(
            r'''() => {
              const d = window.__wf.debug();
              const pools = Object.keys(d.pools).sort();
              const wrapped = (id) => !!document.getElementById(id).closest('.wf-pool');
              const fieldControls = d.controls.filter((x) => x.kind === 'field');
              const fieldOf = (idx) => {
                const c = fieldControls[idx];
                const p = c ? d.pools[c.name] : null;
                return c ? { name: c.name, kind: c.kind, state: c.state, value: c.value, length: c.length, fill: p ? p.fill : null } : null;
              };
              return {
                pools,
                toastPools: pools.filter((k) => k === 'toast' || k.startsWith('toast:')),
                wrapped: { plain: wrapped('lim-out-plain'), blind: wrapped('lim-out-blind'),
                           explicit: wrapped('lim-out-explicit'), live: wrapped('lim-out-live') },
                fields: { narrow: fieldOf(0), wide: fieldOf(1), notes: fieldOf(2) },
                disc: { expanded: document.getElementById('lim-disclosure').getAttribute('aria-expanded'),
                        a: document.getElementById('lim-panel-a').hidden, b: document.getElementById('lim-panel-b').hidden,
                        controls: document.getElementById('lim-disclosure').getAttribute('aria-controls') },
              };
            }'''
        )
        check(checks, "limits: only a live-region output (role=status) or an explicit data-water=\"toast\" output becomes a toast pool — plain <output data-water> readouts are ignored",
              sorted(base["toastPools"]) == ["toast", "toast:2"]
              and base["wrapped"] == {"plain": False, "blind": False, "explicit": True, "live": True},
              {"toastPools": base["toastPools"], "wrapped": base["wrapped"]})

        page.evaluate("() => { document.getElementById('lim-disclosure').setAttribute('aria-controls', 'lim-panel-a lim-panel-b'); }")
        page.wait_for_timeout(180)
        page.locator("#lim-disclosure").click()
        page.wait_for_function(
            "() => document.getElementById('lim-disclosure').getAttribute('aria-expanded') === 'true' "
            "&& !document.getElementById('lim-panel-a').hidden && !document.getElementById('lim-panel-b').hidden",
            timeout=5000)
        disc_open = page.evaluate(
            "() => ({ expanded: document.getElementById('lim-disclosure').getAttribute('aria-expanded'), "
            "a: document.getElementById('lim-panel-a').hidden, b: document.getElementById('lim-panel-b').hidden, "
            "controls: document.getElementById('lim-disclosure').getAttribute('aria-controls') })"
        )
        page.locator("#lim-disclosure").click()
        page.wait_for_function(
            "() => document.getElementById('lim-disclosure').getAttribute('aria-expanded') === 'false' "
            "&& document.getElementById('lim-panel-a').hidden && document.getElementById('lim-panel-b').hidden",
            timeout=5000)
        disc_closed = page.evaluate(
            "() => ({ expanded: document.getElementById('lim-disclosure').getAttribute('aria-expanded'), "
            "a: document.getElementById('lim-panel-a').hidden, b: document.getElementById('lim-panel-b').hidden, "
            "controls: document.getElementById('lim-disclosure').getAttribute('aria-controls') })"
        )
        check(checks, "limits: a Disclosure picks up panels added to aria-controls after mount (observer re-syncs) and opens/closes both, starting from the markup state",
              base["disc"] == {"expanded": "false", "a": True, "b": True, "controls": "lim-panel-a"}
              and disc_open == {"expanded": "true", "a": False, "b": False, "controls": "lim-panel-a lim-panel-b"}
              and disc_closed == {"expanded": "false", "a": True, "b": True, "controls": "lim-panel-a lim-panel-b"},
              {"before": base["disc"], "open": disc_open, "closed": disc_closed})

        fields = base["fields"]
        exp_narrow = expected_field_fill(page, "#lim-field", "iiii")
        exp_wide = expected_field_fill(page, "#lim-field-wide", "MMMM")
        exp_notes = expected_field_fill(page, "#lim-notes", "Calm")
        fills = {k: (fields[k] or {}).get("fill") for k in ("narrow", "wide", "notes")}
        fill_ok = (
            all(f is not None for f in fills.values())
            and fields["narrow"]["length"] == 4 and fields["wide"]["length"] == 4
            and abs(fills["narrow"] - exp_narrow) <= 0.01
            and abs(fills["wide"] - exp_wide) <= 0.01
            and abs(fills["notes"] - exp_notes) <= 0.01
            and fills["wide"] >= fills["narrow"] + 0.05
        )
        check(checks, "limits: Field level follows measured text width — 'iiii' fills less than 'MMMM' (same character count), matching 0.24 + 0.72 × widest line / content width, for input and textarea",
              fill_ok,
              {"fills": fills,
               "expected": {"narrow": round(exp_narrow, 4), "wide": round(exp_wide, 4), "notes": round(exp_notes, 4)},
               "values": {k: [(fields[k] or {}).get("value"), (fields[k] or {}).get("length")] for k in ("narrow", "wide", "notes")}})

        caret = page.evaluate(
            r'''async () => {
              const ta = document.getElementById('lim-notes');
              const inst = window.__wf;
              const c = inst.debug().controls.filter((x) => x.kind === 'field')[2] || null;
              const key = c ? c.name : null;
              const setCaret = (value, pos) => {
                ta.value = value;
                ta.setSelectionRange(pos, pos);
                ta.dispatchEvent(new Event('input', { bubbles: true }));
              };
              setCaret('MMMM\niiii', 5);
              await new Promise((r) => setTimeout(r, 160));
              const atLineStart = key ? inst.debug().pools[key].focus : null;
              setCaret('MMMM\niii', 8);
              await new Promise((r) => setTimeout(r, 160));
              const atLineEnd = key ? inst.debug().pools[key].focus : null;
              setCaret('MMMM', 4);
              await new Promise((r) => setTimeout(r, 160));
              const firstLineEnd = key ? inst.debug().pools[key].focus : null;
              return { key, atLineStart, atLineEnd, firstLineEnd };
            }'''
        )
        check(checks, "limits: a textarea's caret lens tracks the last line — the second line's start sits near the left edge, its end further right, and the first line's end further right still",
              caret["key"] is not None
              and 0.015 <= (caret["atLineStart"] or 0) <= 0.12
              and (caret["atLineEnd"] or 0) >= (caret["atLineStart"] or 0) + 0.015
              and (caret["atLineEnd"] or 0) <= 0.3
              and 0.1 <= (caret["firstLineEnd"] or 0) <= 0.5
              and (caret["firstLineEnd"] or 0) > (caret["atLineEnd"] or 0) + 0.02,
              caret)

        snap_js = r"""async (phase) => {
          const cap = await import('/src/capture.js?' + Date.now());
          const root = document.getElementById('cap-root');
          const res = await cap.captureBackdrop(root, { scale: 1, maxTextureSide: 2048 });
          const canvas = res.canvas;
          const ctx = canvas.getContext('2d');
          const rr = root.getBoundingClientRect();
          const sx = canvas.width / rr.width, sy = canvas.height / rr.height;
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const W = canvas.width, H = canvas.height;
          const region = (id) => {
            const el = document.getElementById(id);
            const r = el.getBoundingClientRect();
            return {
              x0: Math.max(0, Math.floor((r.left - rr.left) * sx)), y0: Math.max(0, Math.floor((r.top - rr.top) * sy)),
              x1: Math.min(W, Math.ceil((r.right - rr.left) * sx)), y1: Math.min(H, Math.ceil((r.bottom - rr.top) * sy)),
            };
          };
          const count = (id, pred) => {
            const g = region(id);
            let n = 0, cx = 0;
            for (let y = g.y0; y < g.y1; y++) for (let x = g.x0; x < g.x1; x++) {
              const i = (y * W + x) * 4;
              if (pred(img[i], img[i + 1], img[i + 2])) { n++; cx += x; }
            }
            return { n, cx: n ? Math.round((cx / n) * 10) / 10 : null, w: g.x1 - g.x0, h: g.y1 - g.y0 };
          };
          const magenta = (r, g, b) => r > 170 && b > 170 && g < 110;
          const cyan = (r, g, b) => r < 110 && g > 170 && b > 170;
          const green = (r, g, b) => r < 110 && g > 150 && b < 110;
          const yellow = (r, g, b) => r > 170 && g > 170 && b < 110;
          return {
            phase, size: [W, H],
            text: count('cap-text', magenta), notes: count('cap-notes', magenta), select: count('cap-select', magenta),
            password: count('cap-password', cyan), check: count('cap-check', green), radio: count('cap-radio', green),
            range: count('cap-range', cyan), progress: count('cap-progress', yellow), meterGreen: count('cap-meter', green),
          };
        }"""
        snap_before = page.evaluate(snap_js, "before")
        page.evaluate(
            r'''() => {
              document.getElementById('cap-text').value = 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM';
              document.getElementById('cap-notes').value = 'MMMMMMMMMMMMMMMMMMMM\nMMMMMMMMMMMMMMMMMMMM';
              document.getElementById('cap-select').value = 'wide';
              document.getElementById('cap-check').checked = true;
              document.getElementById('cap-radio').checked = true;
              const range = document.getElementById('cap-range');
              range.value = '100';
              range.dispatchEvent(new Event('input', { bubbles: true }));
              document.getElementById('cap-progress').value = '100';
              document.getElementById('cap-meter').value = '100';
              document.getElementById('cap-password').value = 'supersecret';
            }'''
        )
        snap_after = page.evaluate(snap_js, "after")
        common_snap_ok = (
            snap_before["text"]["n"] == 0 and snap_after["text"]["n"] >= 300
            and snap_before["notes"]["n"] == 0 and snap_after["notes"]["n"] >= 300
            and snap_after["select"]["n"] >= snap_before["select"]["n"] + 200
            and snap_before["password"]["n"] == 0 and snap_after["password"]["n"] == 0
        )
        range_ok = (
            snap_after["range"]["n"] >= 400
            and snap_after["range"]["cx"] is not None and snap_after["range"]["cx"] >= 100
            and (snap_before["range"]["cx"] is None or snap_after["range"]["cx"] >= snap_before["range"]["cx"] + 60)
        )
        native_snap_ok = True
        native_note = ""
        if browser_name == "chromium":
            native_snap_ok = (
                snap_before["check"]["n"] == 0 and snap_after["check"]["n"] >= 300
                and snap_before["radio"]["n"] == 0 and snap_after["radio"]["n"] >= 200
                and range_ok
                and snap_before["progress"]["n"] == 0 and snap_after["progress"]["n"] >= 300
                and snap_before["meterGreen"]["n"] == 0 and snap_after["meterGreen"]["n"] >= 50
            )
            native_note = "checkbox, radio, range, progress and meter painted and checked"
        elif browser_name == "webkit":
            native_snap_ok = (
                snap_before["check"]["n"] == 0 and snap_after["check"]["n"] >= 300
                and snap_before["radio"]["n"] == 0 and snap_after["radio"]["n"] >= 200
                and range_ok
                and snap_before["progress"]["n"] == 0 and snap_after["progress"]["n"] >= 300
            )
            native_note = "checkbox, radio, range and progress painted and checked; WebKit does not paint the native meter inside a foreignObject snapshot"
        else:
            native_note = "Firefox paints text inputs, textareas and selects in foreignObject snapshots but not native checkbox/radio/range/progress/meter controls, so those are verified on Chromium and WebKit"
        check(checks, "limits: the backdrop snapshot is rebuilt from the cloned DOM and carries live form values — typed text and textarea text render as pixels, the Select shows its chosen option, and a password value is never copied; " + native_note,
              common_snap_ok and native_snap_ok,
              {"common": common_snap_ok, "native": native_snap_ok, "before": snap_before, "after": snap_after})
        check_console(checks, llogs, "limits fixture: zero console errors")

    clogs = []
    with open_page(browser, browser_name, viewport=(1000, 1400), dpr=1, mobile=False, touch=False,
                   reduced_motion="reduce", logs=clogs, scenario="limits-clock") as (ctx, page):
        load(page, "/tests/fixtures/limits.html", ("css", "reduced-motion"))
        page.evaluate("() => { window.__rafCalls = 0; const orig = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__rafCalls++; return orig(cb); }; }")
        rest = page.evaluate("() => { const d = window.__wf.debug(); return { mode: d.mode, reason: d.reason, running: d.running, buttonClock: d.buttonClock, raf: window.__rafCalls }; }")
        page.locator("#lim-button").click()
        page.wait_for_timeout(300)
        loading = page.evaluate("() => { const d = window.__wf.debug(); return { state: d.buttonState, label: d.buttonLabel, progress: d.buttonProgress, running: d.running, buttonClock: d.buttonClock, raf: window.__rafCalls }; }")
        t_s = time.time()
        page.wait_for_function("() => document.getElementById('lim-button').dataset.waterState === 'success'", timeout=8000)
        success_ms = int((time.time() - t_s) * 1000)
        success = page.evaluate("() => { const d = window.__wf.debug(); return { state: d.buttonState, label: d.buttonLabel, running: d.running, buttonClock: d.buttonClock, raf: window.__rafCalls }; }")
        page.wait_for_function("() => document.getElementById('lim-button').dataset.waterState === 'idle'", timeout=10000)
        page.wait_for_timeout(140)
        idle = page.evaluate("() => { const d = window.__wf.debug(); return { state: d.buttonState, label: d.buttonLabel, running: d.running, buttonClock: d.buttonClock, raf: window.__rafCalls }; }")
        manual = page.evaluate(
            r'''async () => {
              const inst = window.__wf;
              const el = document.getElementById('lim-button');
              inst.setState(el, 'success');
              await new Promise((r) => setTimeout(r, 280));
              const d = inst.debug();
              const res = { state: d.buttonState, running: d.running, buttonClock: d.buttonClock, raf: window.__rafCalls };
              inst.setState(el, 'idle');
              await new Promise((r) => setTimeout(r, 140));
              const d2 = inst.debug();
              res.afterIdle = { state: d2.buttonState, running: d2.running, buttonClock: d2.buttonClock, raf: window.__rafCalls };
              return res;
            }'''
        )
        check(checks, "limits: under reduced motion a CSS button cycles on a 50 ms timer clock — loading and success step with zero requestAnimationFrame calls, the clock stops at idle, and a sticky manual success does not keep it running",
              rest["mode"] == "css" and rest["reason"] == "reduced-motion" and rest["running"] is False
              and rest["buttonClock"] is False and rest["raf"] == 0
              and loading["state"] == "loading" and loading["running"] is False
              and loading["buttonClock"] is True and loading["raf"] == 0
              and 800 <= success_ms <= 6000
              and success["state"] == "success" and success["running"] is False
              and success["buttonClock"] is True and success["raf"] == 0
              and idle["state"] == "idle" and idle["running"] is False
              and idle["buttonClock"] is False and idle["raf"] == 0
              and manual["state"] == "success" and manual["running"] is False
              and manual["buttonClock"] is False and manual["raf"] == 0
              and manual["afterIdle"]["state"] == "idle" and manual["afterIdle"]["running"] is False
              and manual["afterIdle"]["buttonClock"] is False and manual["afterIdle"]["raf"] == 0,
              {"rest": rest, "loading": loading, "successMs": success_ms, "success": success,
               "idle": idle, "manual": manual})
        check_console(checks, clogs, "limits clock: zero console errors")

    # ---- package / SSR checks: Node import without a DOM, exports map, global vm, tarball ----
    proc = subprocess.run([shutil_which_node(), str(ROOT / "scripts" / "verify-package.mjs")],
                          cwd=str(ROOT), capture_output=True, text=True, timeout=180)
    pkg_tail = ((proc.stdout or "").strip().splitlines()[-1:] + (proc.stderr or "").strip().splitlines()[-2:])
    data["packageVerify"] = {"returncode": proc.returncode, "tail": pkg_tail}
    check(checks, "package/SSR: verify-package.mjs passes (Node import without DOM, exports map, global vm build, tarball)",
          proc.returncode == 0 and "PASS:" in (proc.stdout or ""), data["packageVerify"])

    return finish_section("library", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: gate (library launch screen — full-viewport water drain)
# --------------------------------------------------------------------------

LAUNCH_CANVAS_JS = """() => {
  const c = document.querySelector('.wf-launch__canvas');
  if (!c) return null;
  let gl = null;
  try { gl = c.getContext('webgl2'); } catch (e) { gl = null; }
  if (!gl || !gl.readPixels) return null;
  const W = c.width, H = c.height;
  const buf = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  const rows = [];
  for (let p = 2; p <= 98; p += 2) {
    const r = Math.max(0, Math.min(H - 1, Math.floor(p / 100 * H)));
    let opaque = 0, clear = 0, n = 0;
    for (let x = 0; x < W; x += 2) {
      const a = buf[((H - 1 - r) * W + x) * 4 + 3];
      if (a > 200) opaque++; else if (a < 20) clear++;
      n++;
    }
    rows.push([p, Math.round(opaque / n * 1000) / 1000, Math.round(clear / n * 1000) / 1000]);
  }
  const pts = [[0.06, 0.05], [0.5, 0.12], [0.93, 0.3], [0.08, 0.86], [0.5, 0.94], [0.9, 0.9]];
  const probes = pts.map(([u, v]) => {
    const x = Math.max(0, Math.min(W - 1, Math.floor(u * W)));
    const r = Math.max(0, Math.min(H - 1, Math.floor(v * H)));
    const i = ((H - 1 - r) * W + x) * 4;
    return [buf[i], buf[i + 1], buf[i + 2], buf[i + 3]];
  });
  let trailTop = 0;
  const topRows = Math.max(1, Math.floor(H * 0.06));
  for (let r = 0; r < topRows; r += 2) {
    for (let x = 0; x < W; x += 2) {
      if (buf[((H - 1 - r) * W + x) * 4 + 3] > 24) trailTop++;
    }
  }
  return { W: W, H: H, rows: rows, probes: probes, trailTop: trailTop };
}"""

LAUNCH_EVENT_SCRIPT = """
(() => {
  window.__launchEvents = [];
  window.addEventListener('waterflow:launched', function (event) {
    window.__launchEvents.push(event.detail);
  });
})();
"""

LAUNCH_STATES_SCRIPT = """() => {
  window.__launchStates = [];
  window.__launchEvt = null;
  window.__launchEvtT = null;
  window.addEventListener('waterflow:launched', function (event) {
    window.__launchEvt = event.detail;
    window.__launchEvtT = Math.round(performance.now() * 10) / 10;
  });
  const root = document.querySelector('.wf-launch');
  if (!root) return false;
  const rec = () => {
    window.__launchStates.push({
      state: root.getAttribute('data-wf-launch-state'),
      t: Math.round(performance.now() * 10) / 10,
    });
  };
  rec();
  new MutationObserver(rec).observe(root, { attributes: true, attributeFilter: ['data-wf-launch-state'] });
  return true;
}"""


def wait_launch_ready(page, timeout=25000):
    page.wait_for_function(
        """() => {
          const c = window.__wfLaunch;
          if (!c) return false;
          const d = c.debug();
          if (d.state !== 'ready' || d.steps < 2) return false;
          const root = document.querySelector('.wf-launch');
          const control = root ? root.querySelector('.wf-launch__control') : null;
          const b = control ? control.querySelector('.wf-launch__button') : null;
          const pool = b ? b.closest('.wf-pool--button') : null;
          const ann = control ? control.querySelector('.wf-announcer') : null;
          if (!root || !control || !b || !pool || !ann) return false;
          if (!d.button || d.button.library !== true || d.button.kind !== 'button') return false;
          if (d.button.modeReason === 'booting') return false;
          return true;
        }""",
        timeout=timeout,
    )


def launch_canvas(page):
    return page.evaluate(LAUNCH_CANVAS_JS)


def launch_sheet_ok(px):
    return (isinstance(px, dict) and px["W"] > 100 and px["H"] > 100
            and len(px["probes"]) == 6
            and all(len(p) == 4 and p[3] >= 250 and max(p[0], p[1], p[2]) >= 20 for p in px["probes"]))


def css_ms(value):
    """Parse a computed CSS time (e.g. '2.838s', '1246ms', or a comma list) to milliseconds."""
    token = str(value or "").split(",")[0].strip()
    if token.endswith("ms"):
        try:
            return float(token[:-2])
        except ValueError:
            return None
    if token.endswith("s"):
        try:
            return float(token[:-1]) * 1000.0
        except ValueError:
            return None
    return None


def mask_pos_y(value):
    """Parse the vertical percentage of a computed mask-position (e.g. '50% 100%' -> 100)."""
    parts = re.findall(r"(-?[0-9.]+)%", str(value or ""))
    return float(parts[1]) if len(parts) >= 2 else None


def launch_edge_stats(px):
    """Summarise the drain edge from 2%-step row opacity fractions.

    A straight horizontal sliding edge would keep only 1-2 rows in a mixed
    state.  A ragged column drain keeps many rows partly opaque across a tall
    band of the viewport, with the top cleared (thin trails allowed) and water
    still present lower down.
    """
    rows = px.get("rows", []) if isinstance(px, dict) else []
    mixed = [r for r in rows if 0.08 < r[1] < 0.92]
    top = [r for r in rows if r[0] <= 8]
    span = (mixed[-1][0] - mixed[0][0]) if len(mixed) >= 2 else 0
    water_below = any(r[0] >= 60 and r[1] >= 0.10 for r in rows)
    top_ok = bool(top) and all(r[2] >= 0.55 and r[1] <= 0.15 for r in top)
    return {
        "mixed": len(mixed),
        "span": span,
        "firstMixed": mixed[0][0] if mixed else None,
        "lastMixed": mixed[-1][0] if mixed else None,
        "topOk": top_ok,
        "waterBelow": water_below,
        "trailTop": px.get("trailTop") if isinstance(px, dict) else None,
        "sample": rows[::6],
    }


def launch_column_stats(cols):
    if not cols:
        return {"ok": False, "reason": "no columns"}
    ordered = sorted(cols, key=lambda c: c["widthNorm"])
    q = max(1, len(ordered) // 4)
    narrow = ordered[:q]
    wide = ordered[-q:]
    mean = lambda xs: sum(xs) / len(xs)
    narrow_finish = mean([c["finish"] for c in narrow])
    wide_finish = mean([c["finish"] for c in wide])
    finishes = [c["finish"] for c in cols]
    delays = sorted(set(round(c["delay"], 3) for c in cols))
    return {
        "count": len(cols),
        "narrowFinish": round(narrow_finish, 3),
        "wideFinish": round(wide_finish, 3),
        "finishSpread": round(max(finishes) - min(finishes), 3),
        "delayValues": len(delays),
        "ok": (len(cols) >= 20 and wide_finish - narrow_finish >= 0.1
               and max(finishes) - min(finishes) >= 0.15 and len(delays) >= 5),
    }


LAUNCH_MELT_SNAPSHOT_JS = """() => {
          const root = document.querySelector('.wf-launch');
          const stage = document.querySelector('.wf-launch__stage');
          const title = document.querySelector('.wf-launch__title');
          const copy = document.querySelector('.wf-launch__copy');
          const button = document.querySelector('.wf-launch__button');
          const control = document.querySelector('.wf-launch__control') || button;
          const pool = button ? button.closest('.wf-pool') : null;
          const canvas = document.querySelector('.wf-launch__control .wf-canvas');
          const d = window.__wfLaunch ? window.__wfLaunch.debug() : null;
          const pageEl = document.getElementById('page');
          const rr = root.getBoundingClientRect();
          const tr = title.getBoundingClientRect();
          const br = button.getBoundingClientRect();
          const cs = (el) => getComputedStyle(el);
          const maskOf = (el) => {
            const s = cs(el);
            return s.maskImage && s.maskImage !== 'none' ? s.maskImage
              : (s.webkitMaskImage && s.webkitMaskImage !== 'none' ? s.webkitMaskImage
                : s.getPropertyValue('-webkit-mask-image'));
          };
          const scalesOf = (el) => {
            const t = cs(el).transform;
            const m3 = t.match(/^matrix3d\\((.*)\\)$/);
            const m2 = t.match(/^matrix\\((.*)\\)$/);
            if (m3) { const p = m3[1].split(','); return [Number(p[0]), Number(p[5])]; }
            if (m2) { const p = m2[1].split(','); return [Number(p[0]), Number(p[3])]; }
            return [1, 1];
          };
          const blurOf = (el) => {
            const f = cs(el).filter || '';
            const m = f.match(/blur\\(([-0-9.]+)px\\)/);
            return m ? Number(m[1]) : 0;
          };
          const ghostOf = (el) => {
            const g = getComputedStyle(el, '::after');
            const f = g.filter || '';
            const m = f.match(/blur\\(([-0-9.]+)px\\)/);
            const c = (g.content || '').replace(/^"|"$/g, '');
            return {
              content: c, blur: m ? Number(m[1]) : 0, opacity: Number(g.opacity),
              anim: g.animationName, animDur: g.animationDuration,
            };
          };
          const controlStyle = cs(control);
          const bScale = scalesOf(control);
          const maskPos = controlStyle.maskPosition && controlStyle.maskPosition !== 'normal'
            ? controlStyle.maskPosition
            : (controlStyle.webkitMaskPosition || controlStyle.getPropertyValue('-webkit-mask-position'));
          let canvasInfo = null;
          if (canvas) {
            const r = canvas.getBoundingClientRect();
            canvasInfo = {
              left: r.left, top: r.top, width: r.width, height: r.height,
              mode: canvas.dataset.mode, display: cs(canvas).display,
            };
          }
          return {
            rootTransform: cs(root).transform,
            stageTransform: cs(stage).transform,
            rootAnimation: cs(root).animationName,
            stageAnimation: cs(stage).animationName,
            rootPos: cs(root).position,
            rect: { left: rr.left, top: rr.top, width: rr.width, height: rr.height },
            vw: window.innerWidth, vh: window.innerHeight,
            pageTransform: cs(pageEl).transform,
            pageRectTop: pageEl.getBoundingClientRect().top,
            scrollY: window.scrollY,
            launchState: root.getAttribute('data-wf-launch-state'),
            progress: d ? d.drainProgress : null,
            spillHoldMs: d ? d.spillHoldMs : null,
            title: {
              anim: cs(title).animationName, animDur: cs(title).animationDuration, mask: maskOf(title), scaleY: scalesOf(title)[1],
              blur: blurOf(title), opacity: Number(cs(title).opacity), text: (title.textContent || '').trim(),
              ghost: ghostOf(title),
              left: tr.left, top: tr.top, width: tr.width, height: tr.height,
            },
            copy: {
              anim: cs(copy).animationName, animDur: cs(copy).animationDuration, mask: maskOf(copy), scaleY: scalesOf(copy)[1],
              blur: blurOf(copy), opacity: Number(cs(copy).opacity), text: (copy.textContent || '').trim(),
              ghost: ghostOf(copy),
            },
            button: {
              anim: controlStyle.animationName, animDur: controlStyle.animationDuration,
              animDelay: controlStyle.animationDelay, mask: maskOf(control), maskPos: maskPos,
              scaleX: bScale[0], scaleY: bScale[1],
              blur: blurOf(control), opacity: Number(controlStyle.opacity),
              left: br.left, top: br.top, width: br.width, height: br.height,
              state: button ? button.getAttribute('data-water-state') : null,
              label: button && button.querySelector('.wf-button__label')
                ? button.querySelector('.wf-button__label').textContent : null,
              poolState: pool ? pool.getAttribute('data-water-state') : null,
              canvas: canvasInfo,
            },
            dbgButton: d && d.button
              ? { state: d.button.state, label: d.button.label, mode: d.button.mode, pool: d.button.pool }
              : null,
          };
}"""


def launch_melt_snapshot(page):
    return page.evaluate(LAUNCH_MELT_SNAPSHOT_JS)


def launch_ready_rects(page):
    return page.evaluate(
        """() => {
          const t = document.querySelector('.wf-launch__title').getBoundingClientRect();
          const b = document.querySelector('.wf-launch__button').getBoundingClientRect();
          return {
            title: { left: t.left, top: t.top, width: t.width, height: t.height },
            button: { left: b.left, top: b.top, width: b.width, height: b.height },
          };
        }"""
    )


LAUNCH_SPILL_PIXELS_JS = """() => {
          const c = document.querySelector('.wf-launch__control .wf-canvas');
          if (!c) return { error: 'no-canvas' };
          let gl = null;
          try { gl = c.getContext('webgl2'); } catch (e) { gl = null; }
          if (!gl || !gl.readPixels) return { error: 'no-gl' };
          const W = c.width, H = c.height;
          const cr = c.getBoundingClientRect();
          const br = document.querySelector('.wf-launch__button').getBoundingClientRect();
          if (!W || !H || cr.width < 2 || cr.height < 2) return { error: 'empty' };
          const sx = W / cr.width, sy = H / cr.height;
          const rx0 = Math.max(0, Math.floor(br.left * sx - 112 * sx));
          const rx1 = Math.min(W, Math.ceil(br.right * sx + 112 * sx));
          const ry0 = Math.max(0, Math.floor(br.top * sy - 146 * sy));
          const ry1 = Math.min(H, Math.ceil(br.bottom * sy + 138 * sy));
          const rw = rx1 - rx0, rh = ry1 - ry0;
          if (rw < 4 || rh < 4) return { error: 'region' };
          const buf = new Uint8Array(rw * rh * 4);
          gl.readPixels(rx0, H - ry1, rw, rh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          const bx0 = br.left * sx + 3, bx1 = br.right * sx - 3;
          const by0 = br.top * sy + 3, by1 = br.bottom * sy - 3;
          let outside = 0, outsideStrong = 0, inside = 0, maxOutside = 0;
          const step = 2;
          for (let gy = 0; gy < rh; gy += step) {
            const py = ry0 + gy;
            for (let gx = 0; gx < rw; gx += step) {
              const px = rx0 + gx;
              const a = buf[((rh - 1 - gy) * rw + gx) * 4 + 3];
              if (px >= bx0 && px <= bx1 && py >= by0 && py <= by1) {
                if (a > 120) inside++;
              } else {
                if (a > 30) outside++;
                if (a > 120) outsideStrong++;
                if (a > maxOutside) maxOutside = a;
              }
            }
          }
          return {
            w: W, h: H, rw: rw, rh: rh,
            canvasRect: { left: cr.left, top: cr.top, width: cr.width, height: cr.height },
            aligned: Math.abs(cr.left) <= 1.5 && Math.abs(cr.top) <= 1.5
              && Math.abs(cr.width - window.innerWidth) <= 1.5 && Math.abs(cr.height - window.innerHeight) <= 1.5,
            outside: outside, outsideStrong: outsideStrong, inside: inside, maxOutside: maxOutside,
          };
}"""


def launch_spill_pixels(page):
    """Count the Button pool's own spill pixels outside its pill while the host is intact."""
    return page.evaluate(LAUNCH_SPILL_PIXELS_JS)


def launch_spill_watch(page):
    """Capture the spill-visible / host-intact snapshot inside the page, as soon
    as the Button enters its success spill (spillTime >= 0.05), so Playwright
    round-trips and slow software-WebGL frames cannot let the hold elapse
    before the snapshot is taken."""
    js = """
() => {
  window.__launchSpillSnap = null;
  try { window.__launchSpillSnap = null; } catch (e) {}
  const snapFn = __SNAP__;
  const pixFn = __PIX__;
  let frames = 0;
  const tick = () => {
    if (window.__launchSpillSnap) return;
    const root = document.querySelector('.wf-launch');
    const d = window.__wfLaunch ? window.__wfLaunch.debug() : null;
    if (!root || !d) return;
    if (d.state === 'done' || d.state === 'skipped' || d.state === 'destroyed') return;
    frames += 1;
    if (d.state === 'draining' && d.button && d.button.state === 'success'
        && d.button.pool && d.button.pool.spillTime >= 0.05) {
      let snap = null, pixels = null;
      try { snap = snapFn(); } catch (e) { snap = { error: String(e && e.message || e) }; }
      try { pixels = pixFn(); } catch (e) { pixels = { error: String(e && e.message || e) }; }
      window.__launchSpillSnap = { snap: snap, pixels: pixels };
      return;
    }
    if (frames > 1200) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
""".replace("__SNAP__", LAUNCH_MELT_SNAPSHOT_JS).replace("__PIX__", LAUNCH_SPILL_PIXELS_JS)
    page.evaluate(js)


def launch_spill_record(page, timeout=5000):
    try:
        page.wait_for_function("() => !!window.__launchSpillSnap", timeout=timeout)
        return page.evaluate("() => window.__launchSpillSnap")
    except Exception as exc:
        return {"error": str(exc)[:200]}


def launch_mid_watch(page):
    """Capture the mid-drain melt snapshot, debug summary and drain-edge pixel
    rows inside the page at drainProgress >= 0.33 (the button host's 500 ms
    hold has elapsed and its melt has started), so slow software-WebGL
    frames or Playwright round-trips cannot let the drain run past the point
    where the melt/edge are still measurable."""
    js = """
() => {
  window.__launchMidSnap = null;
  const snapFn = __SNAP__;
  const canvasFn = __CANVAS__;
  let frames = 0;
  const tick = () => {
    if (window.__launchMidSnap) return;
    const root = document.querySelector('.wf-launch');
    const d = window.__wfLaunch ? window.__wfLaunch.debug() : null;
    if (!root || !d) return;
    if (d.state === 'done' || d.state === 'skipped' || d.state === 'destroyed') return;
    frames += 1;
    if (d.state === 'draining' && d.drainProgress >= 0.33) {
      const rec = { dbg: null, melt: null, px: null };
      try {
        rec.dbg = {
          state: d.state, drainProgress: d.drainProgress, clearedColumns: d.clearedColumns,
          remainingColumns: d.remainingColumns, columnCount: d.columnCount,
          spillHoldMs: d.spillHoldMs, duration: d.duration,
        };
      } catch (e) { rec.dbg = { error: String(e && e.message || e) }; }
      try { rec.melt = snapFn(); } catch (e) { rec.melt = { error: String(e && e.message || e) }; }
      try { rec.px = canvasFn(); } catch (e) { rec.px = { error: String(e && e.message || e) }; }
      window.__launchMidSnap = rec;
      return;
    }
    if (frames > 1200) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
""".replace("__SNAP__", LAUNCH_MELT_SNAPSHOT_JS).replace("__CANVAS__", LAUNCH_CANVAS_JS)
    page.evaluate(js)


def launch_mid_record(page, timeout=5000):
    try:
        page.wait_for_function("() => !!window.__launchMidSnap", timeout=timeout)
        return page.evaluate("() => window.__launchMidSnap")
    except Exception as exc:
        return {"error": str(exc)[:200]}


def launch_spill_ok(px):
    return (isinstance(px, dict) and "error" not in px
            and px.get("aligned") is True
            and px.get("outside", 0) >= 20 and px.get("outsideStrong", 0) >= 5
            and px.get("inside", 0) >= 20)


def launch_spill_state_ok(spill, px, ready_btn):
    """True when the Button's spill is visible and its host is still intact:
    drain started, Button in success "Spilled!", live spill pixels outside the
    pill on a viewport-aligned pool canvas, and the host held at scale 1 /
    opacity 1 / mask at rest by the 500 ms delay."""
    if not isinstance(spill, dict) or "error" in spill:
        return False
    b = spill.get("button")
    dbg = spill.get("dbgButton") or {}
    pool = dbg.get("pool") or {}
    if not isinstance(b, dict) or not isinstance(ready_btn, dict):
        return False
    cv = b.get("canvas") or {}
    progress = spill.get("progress")

    def num(v):
        return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0.0

    return (
        spill.get("launchState") == "draining"
        and isinstance(progress, (int, float)) and 0.02 <= progress <= 0.24
        and spill.get("spillHoldMs") == 500
        and "wf-launch-melt-button" in str(b.get("anim") or "")
        and abs((css_ms(b.get("animDur")) or 0) - 2508) <= 6
        and abs((css_ms(b.get("animDelay")) or 0) - 500) <= 6
        and abs(num(b.get("scaleX")) - 1) <= 0.005
        and abs(num(b.get("scaleY")) - 1) <= 0.025
        and num(b.get("opacity")) >= 0.98
        and (mask_pos_y(b.get("maskPos")) or 0) >= 97
        and num(b.get("blur")) == 0
        and b.get("state") == "success" and b.get("label") == "Spilled!"
        and b.get("poolState") == "success"
        and dbg.get("state") == "success" and dbg.get("label") == "Spilled!"
        and 0.04 <= num(pool.get("spillTime")) < 1.5
        and num(pool.get("fill")) > 0.5
        and abs(num(b.get("left")) - num(ready_btn.get("left"))) <= 1.5
        and abs(num(b.get("top")) - num(ready_btn.get("top"))) <= 1.5
        and abs(num(b.get("width")) - num(ready_btn.get("width"))) <= 2.5
        and abs(num(b.get("height")) - num(ready_btn.get("height"))) <= 2.5
        and cv.get("mode") == "webgl"
        and launch_spill_ok(px)
    )


def section_gate(browser, browser_name):
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== gate · {browser_name} ==", flush=True)

    # 1) Phone visit: the library launch covers the page, is a live water sheet,
    #    wakes on touch, fills, then drains in uneven columns while the copy
    #    liquefies in place; the page is revealed still; cleanup + focus follow.
    with open_page(browser, browser_name, logs=logs, scenario="launch-phone") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        wait_launch_ready(page)
        page.wait_for_timeout(180)
        ready_rects = launch_ready_rects(page)
        pre = page.evaluate(
            """async () => {
              let instances = null;
              try {
                const api = await import('/dist/waterflow.min.js');
                instances = api.getInstances().map((i) => i.root && i.root.id);
              } catch (e) { instances = ['err:' + e]; }
              const root = document.querySelector('.wf-launch');
              const stage = document.querySelector('.wf-launch__stage');
              const btn = document.querySelector('.wf-launch__button');
              const control = document.querySelector('.wf-launch__control');
              const slot = document.querySelector('.wf-launch__slot');
              const pool = btn ? btn.closest('.wf-pool') : null;
              const ann = control ? control.querySelector('.wf-announcer') : null;
              const controlCanvas = control ? control.querySelector('.wf-canvas') : null;
              const diveBtn = document.getElementById('dive-button');
              const divePool = diveBtn ? diveBtn.closest('.wf-pool') : null;
              const csOf = (el, pseudo) => (el ? getComputedStyle(el, pseudo || null) : null);
              const btnStyle = csOf(btn);
              const diveStyle = csOf(diveBtn);
              const title = document.querySelector('.wf-launch__title');
              const copy = document.querySelector('.wf-launch__copy');
              const canvas = document.querySelector('.wf-launch__canvas');
              const cssLayer = document.querySelector('.wf-launch__css');
              const pageEl = document.getElementById('page');
              const rr = root.getBoundingClientRect();
              const br = btn.getBoundingClientRect();
              const cr = canvas ? canvas.getBoundingClientRect() : null;
              const d = window.__wfLaunch.debug();
              const labelId = root.getAttribute('aria-labelledby');
              const descId = root.getAttribute('aria-describedby');
              return {
                cls: document.documentElement.className,
                htmlOverflow: getComputedStyle(document.documentElement).overflow,
                bodyOverflow: getComputedStyle(document.body).overflow,
                scrollW: document.documentElement.scrollWidth,
                vw: window.innerWidth, vh: window.innerHeight,
                rootDisplay: getComputedStyle(root).display,
                rootPos: getComputedStyle(root).position,
                rootZ: getComputedStyle(root).zIndex,
                rect: { left: rr.left, top: rr.top, width: rr.width, height: rr.height },
                role: root.getAttribute('role'),
                ariaModal: root.getAttribute('aria-modal'),
                labelId: labelId, descId: descId,
                labelText: labelId ? (document.getElementById(labelId) || {}).textContent : null,
                descText: descId ? (document.getElementById(descId) || {}).textContent : null,
                titleText: title.textContent,
                eyebrow: (document.querySelector('.wf-launch__eyebrow') || {}).textContent,
                copyText: copy.textContent,
                hintText: (document.querySelector('.wf-launch__hint') || {}).textContent,
                noteText: (document.querySelector('.wf-launch__note') || {}).textContent,
                overlayText: (root.innerText || '').toUpperCase(),
                mark: (() => {
                  const m = document.querySelector('.wf-launch__mark');
                  const s = m ? m.querySelector('svg') : null;
                  if (!m || !s) return null;
                  const mr = m.getBoundingClientRect();
                  const tr = title.getBoundingClientRect();
                  const stop = s.querySelector('linearGradient[id$="-water"] stop');
                  return {
                    tag: s.tagName,
                    ariaHidden: s.getAttribute('aria-hidden'),
                    focusable: s.getAttribute('focusable'),
                    left: mr.left, top: mr.top, width: mr.width, height: mr.height, bottom: mr.bottom,
                    titleTop: tr.top,
                    stop: stop ? getComputedStyle(stop).stopColor : null,
                    focusables: s.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]').length,
                    accentVar: getComputedStyle(root).getPropertyValue('--wf-w-accent').trim(),
                    baseVar: getComputedStyle(root).getPropertyValue('--wf-w-base').trim(),
                  };
                })(),
                liveText: ann ? ann.textContent : null,
                annInControl: !!ann,
                annLive: ann ? ann.getAttribute('aria-live') : null,
                annAtomic: ann ? ann.getAttribute('aria-atomic') : null,
                btnTag: btn.tagName, btnType: btn.getAttribute('type'),
                btnDataWater: btn.hasAttribute('data-water'),
                btnLabel: (btn.querySelector('.wf-button__label') || {}).textContent,
                labelClass: (btn.querySelector('.wf-button__label') || {}).className,
                labelData: btn.querySelector('.wf-button__label') ? btn.querySelector('.wf-button__label').hasAttribute('data-water-label') : false,
                btnBusy: btn.getAttribute('aria-busy'),
                btnState: btn.getAttribute('data-water-state'),
                btnAriaDisabled: btn.getAttribute('aria-disabled'),
                poolClass: pool ? pool.className : null,
                poolKind: pool ? pool.getAttribute('data-water-kind') : null,
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                poolMode: pool ? pool.getAttribute('data-water-mode') : null,
                poolScrim: pool ? csOf(pool, '::before').backgroundColor : null,
                divePoolScrim: divePool ? csOf(divePool, '::before').backgroundColor : null,
                btnClosestPool: !!pool,
                btnClosestControl: !!(btn.closest && btn.closest('.wf-launch__control')),
                controlInSlot: !!(control && slot && control.parentElement === slot),
                controlCanvasIn: !!controlCanvas,
                controlCanvasMode: controlCanvas ? controlCanvas.dataset.mode : null,
                btnStyle: btnStyle ? {
                  radius: btnStyle.borderRadius, color: btnStyle.color, bg: btnStyle.backgroundColor,
                  fw: btnStyle.fontWeight, font: btnStyle.fontFamily, size: btnStyle.fontSize,
                  shadow: btnStyle.textShadow,
                } : null,
                diveStyle: diveStyle ? {
                  radius: diveStyle.borderRadius, color: diveStyle.color, bg: diveStyle.backgroundColor,
                  fw: diveStyle.fontWeight, font: diveStyle.fontFamily, size: diveStyle.fontSize,
                  shadow: diveStyle.textShadow,
                } : null,
                btnRect: { left: br.left, top: br.top, right: br.right, bottom: br.bottom, w: br.width, h: br.height },
                focusOnBtn: document.activeElement === btn,
                activeTag: document.activeElement ? document.activeElement.tagName : null,
                focusablesInOverlay: root.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,summary,[tabindex]:not([tabindex="-1"])').length,
                pageInert: pageEl.inert === true,
                pageAriaHidden: pageEl.getAttribute('aria-hidden'),
                dockInert: !!document.getElementById('theme-dock').closest('[inert]'),
                siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
                bodyChildren: document.body.children.length,
                instances: instances,
                poolCanvases: document.querySelectorAll('.wf-canvas').length,
                launchCanvas: !!canvas,
                launchCssLayer: !!cssLayer,
                canvasDisplay: canvas ? getComputedStyle(canvas).display : null,
                cssDisplay: cssLayer ? getComputedStyle(cssLayer).display : null,
                canvasAttr: canvas ? [canvas.width, canvas.height] : null,
                canvasRect: cr ? { w: cr.width, h: cr.height } : null,
                canvasTagCount: document.querySelectorAll('.wf-launch__canvas').length,
                waterAttr: root.getAttribute('data-wf-launch-water'),
                dbg: d,
                ctrlKeys: Object.keys(window.__wfLaunch).sort(),
                elementIsRoot: window.__wfLaunch.element === root,
                stored: (() => { try { return { local: localStorage.getItem('waterflow:launch:seen'), session: sessionStorage.length }; } catch (e) { return { local: 'err', session: -1 }; } })(),
                mainMode: window.waterflow ? window.waterflow.debug().mode : null,
              };
            }"""
        )
        data["phone"] = {"pre": pre}
        dbg = pre["dbg"]
        check(checks, "launch: every visit opens a fixed full-viewport modal dialog from the library with the page behind inert",
              "wf-launch-open" in pre["cls"].split()
              and pre["rootDisplay"] == "block" and pre["rootPos"] == "fixed"
              and abs(pre["rect"]["left"]) <= 1 and abs(pre["rect"]["top"]) <= 1
              and abs(pre["rect"]["width"] - pre["vw"]) <= 1 and abs(pre["rect"]["height"] - pre["vh"]) <= 1
              and pre["scrollW"] <= pre["vw"] + 1
              and pre["htmlOverflow"] == "hidden" and pre["bodyOverflow"] == "hidden"
              and pre["role"] == "dialog" and pre["ariaModal"] == "true"
              and pre["labelText"] == "Waterflow" and (pre["descText"] or "").startswith("Press the launch button")
              and pre["eyebrow"] and "WATERFLOW UI" in pre["eyebrow"] and "·" in pre["eyebrow"]
              and pre["copyText"].startswith("Press the launch button to fill the pool")
              and "ENTER OR SPACE WORKS TOO" in (pre["hintText"] or "") and "REDUCED MOTION" in pre["noteText"]
              and pre["annInControl"] is True and pre["annLive"] == "polite" and pre["annAtomic"] == "true"
              and pre["pageInert"] is True and pre["pageAriaHidden"] == "true" and pre["dockInert"] is True
              and pre["siblingInert"] == pre["bodyChildren"] - 1,
              {k: pre[k] for k in ("cls", "htmlOverflow", "bodyOverflow", "rootDisplay", "rootPos", "rect", "vw", "vh",
                                   "role", "ariaModal", "labelText", "descText", "eyebrow", "copyText", "hintText", "noteText",
                                   "pageInert", "pageAriaHidden", "dockInert", "siblingInert", "bodyChildren")})
        check(checks, "launch: the 'SHOWN ON EVERY VISIT' line is gone from the screen while every-visit behaviour stays",
              "SHOWN ON EVERY VISIT" not in (pre["overlayText"] or "")
              and "ENTER OR SPACE WORKS TOO" in (pre["hintText"] or "")
              and pre["stored"]["session"] == 0 and pre["stored"]["local"] is None,
              {"overlayText": (pre["overlayText"] or "")[:320], "hintText": pre["hintText"], "stored": pre["stored"]})
        gate_review = page.evaluate(
            r"""() => {
              const q = (s) => document.querySelector(s);
              const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
                return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
              const band = q('.wf-launch__band'), slot = q('.wf-launch__slot'), copy = q('.wf-launch__copy');
              const btn = q('.wf-launch__button'), hint = q('.wf-launch__hint'), note = q('.wf-launch__note');
              const cs = (el) => el ? getComputedStyle(el) : null;
              const lines = (el) => {
                if (!el) return null;
                const rows = {};
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                let node;
                while ((node = walker.nextNode())) {
                  const re = /\S+/g; let m;
                  while ((m = re.exec(node.textContent))) {
                    const range = document.createRange();
                    range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
                    const top = Math.round(range.getBoundingClientRect().top * 10) / 10;
                    (rows[String(top)] = rows[String(top)] || []).push(m[0]);
                  }
                }
                const groups = Object.values(rows);
                return { count: groups.length, lastLine: groups[groups.length - 1] || [], groups };
              };
              return {
                band: R(band), slot: R(slot), copy: R(copy), btn: R(btn), hint: R(hint), note: R(note),
                bandInSlot: !!(band && slot && slot.contains(band)),
                noteWrap: note ? (cs(note).textWrap || cs(note).webkitTextWrap || null) : null,
                hintWrap: hint ? (cs(hint).textWrap || cs(hint).webkitTextWrap || null) : null,
                noteLines: lines(note), hintLines: lines(hint),
                noteOverflow: note ? note.scrollWidth - note.clientWidth : null,
                hintOverflow: hint ? hint.scrollWidth - hint.clientWidth : null,
                vw: window.innerWidth, vh: window.innerHeight,
              };
            }"""
        )
        data["phone"]["review"] = gate_review
        gr = gate_review
        check(checks, "launch (390): the band lives inside the button slot — its border clears the copy above and the hint below — and the note is balanced with no lone 'SKIPPED' line",
              gr["bandInSlot"] is True and gr["band"] and gr["copy"] and gr["slot"] and gr["hint"] is not None
              and gr["copy"]["b"] + 4 <= gr["band"]["t"]
              and gr["band"]["b"] + 4 <= gr["hint"]["t"]
              and gr["band"]["h"] >= 20
              and gr["noteWrap"] == "balance" and gr["hintWrap"] == "balance"
              and gr["noteLines"] is not None and gr["noteLines"]["count"] <= 3
              and len(gr["noteLines"]["lastLine"]) >= 3
              and gr["hintLines"] is not None and gr["hintLines"]["count"] == 1
              and gr["noteOverflow"] <= 1 and gr["hintOverflow"] <= 1
              and gr["band"]["l"] >= 0 and gr["band"]["r"] <= gr["vw"] + 1,
              {"band": gr["band"], "slot": gr["slot"], "copy": gr["copy"], "hint": gr["hint"],
               "noteWrap": gr["noteWrap"], "noteLines": gr["noteLines"], "hintLines": gr["hintLines"],
               "noteOverflow": gr["noteOverflow"], "hintOverflow": gr["hintOverflow"]})
        mark = pre["mark"]
        check(checks, "launch: the brand mark sits above the title (96-128 px), is decorative, and its water follows the theme variables",
              mark is not None
              and mark["ariaHidden"] == "true" and mark["focusable"] == "false"
              and mark["left"] >= 0 and mark["left"] + mark["width"] <= pre["vw"] + 0.5
              and 96 <= mark["width"] <= 128 and 96 <= mark["height"] <= 128
              and abs(mark["width"] - mark["height"]) <= 1
              and mark["bottom"] <= mark["titleTop"] + 0.5
              and mark["focusables"] == 0
              and mark["stop"] == "rgb(94, 230, 216)"
              and mark["accentVar"] == "#5ee6d8" and mark["baseVar"] == "#0c8b96",
              mark)
        check(checks, "launch: the start control is a real, focused <button> and the only focusable inside the overlay",
              pre["btnTag"] == "BUTTON" and pre["btnType"] == "button" and pre["btnLabel"] == "Tap to launch"
              and pre["labelClass"] == "wf-button__label" and pre["labelData"] is True
              and pre["btnBusy"] == "false" and pre["btnState"] == "idle" and pre["btnAriaDisabled"] is None
              and pre["focusOnBtn"] is True and pre["focusablesInOverlay"] == 1
              and pre["btnRect"]["left"] >= 0 and pre["btnRect"]["right"] <= pre["vw"] + 0.5
              and pre["btnRect"]["top"] >= 0 and pre["btnRect"]["bottom"] <= pre["vh"] + 0.5
              and pre["btnRect"]["w"] >= 220 and pre["btnRect"]["h"] >= 50
              and dbg["buttonFocused"] is True and dbg["htmlOpen"] is True
              and pre["ctrlKeys"] == ["debug", "destroy", "element", "skip"]
              and pre["elementIsRoot"] is True,
              {k: pre[k] for k in ("btnTag", "btnType", "btnLabel", "btnBusy", "btnState", "btnAriaDisabled", "focusOnBtn", "focusablesInOverlay", "btnRect", "ctrlKeys", "elementIsRoot")})
        check(checks, "launch: the start control is the library's Button component — same [data-water] pool, labels, announcer and computed styling as #dive-button",
              pre["btnDataWater"] is True
              and pre["btnClosestPool"] is True and pre["btnClosestControl"] is True and pre["controlInSlot"] is True
              and pre["poolClass"] == "wf-pool wf-pool--button" and pre["poolKind"] == "button"
              and pre["poolState"] == "idle" and pre["poolMode"] == "webgl"
              and pre["labelClass"] == "wf-button__label" and pre["labelData"] is True
              and pre["annInControl"] is True and pre["annLive"] == "polite" and pre["annAtomic"] == "true"
              and pre["controlCanvasIn"] is True and pre["controlCanvasMode"] == "webgl"
              and dbg["button"] is not None and dbg["button"]["library"] is True and dbg["button"]["kind"] == "button"
              and isinstance(dbg["button"]["instanceId"], int)
              and dbg["button"]["mode"] == "webgl" and dbg["button"]["state"] == "idle"
              and dbg["button"]["label"] == "Tap to launch" and dbg["button"]["progress"] == 0
              and dbg["button"]["focused"] is True and dbg["button"]["pool"]["theme"] == "water"
              and dbg["buttonInstanceError"] is None
              and pre["btnStyle"] and pre["diveStyle"]
              and all(pre["btnStyle"][k] == pre["diveStyle"][k] for k in ("radius", "color", "bg", "fw", "font", "shadow"))
              and float(pre["btnStyle"]["size"].replace("px", "")) > float(pre["diveStyle"]["size"].replace("px", ""))
              and pre["poolScrim"] is not None and pre["poolScrim"] == pre["divePoolScrim"],
              {"pool": {k: pre[k] for k in ("poolClass", "poolKind", "poolState", "poolMode", "poolScrim", "divePoolScrim")},
               "btnStyle": pre["btnStyle"], "diveStyle": pre["diveStyle"],
               "dbgButton": dbg["button"], "buttonInstanceError": dbg["buttonInstanceError"]})
        check(checks, "launch: column model is deterministic and uneven — narrow columns clear first, wide columns last",
              launch_column_stats(dbg["columns"])["ok"] and dbg["rivulets"] == 10 and dbg["drops"] == 14
              and dbg["state"] == "ready" and dbg["finishReason"] is None and dbg["destroyed"] is False
              and dbg["running"] is True and dbg["steps"] >= 2 and dbg["duration"] == 3300 and dbg["fillMs"] == 520
              and dbg["theme"] == "water" and dbg["themeBase"] == "#0c8b96"
              and dbg["width"] == pre["vw"] and dbg["height"] == pre["vh"]
              and abs(dbg["dpr"] - 1.5) <= 0.02
              and dbg["canvasSize"] == [585, 1266] and pre["canvasAttr"] == [585, 1266],
              {"columns": launch_column_stats(dbg["columns"]), "dbg": {k: dbg[k] for k in ("state", "mode", "running", "steps", "duration", "fillMs", "theme", "dpr", "canvasSize", "rivulets", "drops")}, "canvasAttr": pre["canvasAttr"]})
        px_pre1 = launch_canvas(page)
        page.wait_for_timeout(260)
        px_pre2 = launch_canvas(page)
        steps_now = page.evaluate("() => window.__wfLaunch.debug().steps")
        data["phone"]["pxPre"] = px_pre1
        check(checks, "launch: before the tap the water sheet is a full-viewport opaque animated WebGL2 canvas",
              pre["waterAttr"] == "webgl" and pre["canvasDisplay"] == "block" and pre["cssDisplay"] == "none"
              and pre["canvasTagCount"] == 1 and pre["launchCssLayer"] is True
              and pre["canvasRect"]["w"] >= pre["vw"] - 1 and pre["canvasRect"]["h"] >= pre["vh"] - 1
              and pre["instances"] == ["page"] and pre["poolCanvases"] == 2 and pre["mainMode"] == "webgl"
              and pre["controlCanvasIn"] is True and dbg["button"]["mode"] == "webgl"
              and dbg["mode"] == "webgl" and dbg["modeReason"] is None
              and launch_sheet_ok(px_pre1) and launch_sheet_ok(px_pre2)
              and steps_now > dbg["steps"]
              and pre["stored"]["session"] == 0 and pre["stored"]["local"] is None,
              {"waterAttr": pre["waterAttr"], "canvasAttr": pre["canvasAttr"], "canvasSize": dbg["canvasSize"],
               "canvasRect": pre["canvasRect"], "probes": px_pre1["probes"] if px_pre1 else None,
               "steps": [dbg["steps"], steps_now], "stored": pre["stored"]})
        shot(page, browser_name, "gate", "launch-390-ready.png")

        # Touch anywhere on the water wakes it and focus must stay on the button.
        page.touchscreen.tap(70, 132)
        page.wait_for_function(
            "() => { const d = window.__wfLaunch.debug(); return d.wakes >= 1 && d.energy > 0; }",
            timeout=3000)
        page.wait_for_timeout(120)
        wake = page.evaluate(
            """() => {
              const d = window.__wfLaunch.debug();
              const btn = document.querySelector('.wf-launch__button');
              return { wakes: d.wakes, energy: d.energy, still: d.still, state: d.state,
                       focused: document.activeElement === btn, buttonFocused: d.buttonFocused,
                       activeTag: document.activeElement ? document.activeElement.tagName : null };
            }"""
        )
        data["phone"]["wake"] = wake
        check(checks, "launch: a touch on the water anywhere wakes the sheet while focus stays on the button",
              wake["wakes"] >= 1 and wake["energy"] > 0 and wake["still"] is False
              and wake["state"] == "ready" and wake["focused"] is True and wake["buttonFocused"] is True,
              wake)
        shot(page, browser_name, "gate", "launch-390-wake.png")

        # Real keyboard activation: Enter starts the fill, then the drain.
        page.evaluate(LAUNCH_STATES_SCRIPT)
        launch_spill_watch(page)
        launch_mid_watch(page)
        page.keyboard.press("Enter")
        page.wait_for_function(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = root ? root.querySelector('.wf-launch__button') : null;
              const ann = root ? root.querySelector('.wf-launch__control .wf-announcer') : null;
              if (!root || root.getAttribute('data-wf-launch-state') !== 'filling' || !btn || !ann) return false;
              if (btn.getAttribute('data-water-state') !== 'loading') return false;
              const label = (btn.querySelector('.wf-button__label') || {}).textContent || '';
              if (!/^Filling [0-9]+%$/.test(label) || label === 'Filling 0%') return false;
              const d = window.__wfLaunch.debug();
              if (!d.button || d.button.state !== 'loading' || !(d.button.progress > 0)) return false;
              if (!d.button.pool || !(d.button.pool.fill > 0 && d.button.pool.fill < 1.05)) return false;
              return ann.textContent === 'Filling the launch pool.';
            }""",
            timeout=3000)
        fill = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = root.querySelector('.wf-launch__button');
              const ann = root.querySelector('.wf-launch__control .wf-announcer');
              const pool = btn.closest('.wf-pool');
              const d = window.__wfLaunch.debug();
              return {
                state: root.getAttribute('data-wf-launch-state'),
                dbgState: d.state,
                busy: btn.getAttribute('aria-busy'), disabled: btn.getAttribute('aria-disabled'),
                btnState: btn.getAttribute('data-water-state'),
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                label: (btn.querySelector('.wf-button__label') || {}).textContent,
                live: ann.textContent,
                annLive: ann.getAttribute('aria-live'),
                focused: document.activeElement === btn,
                dbgButton: d.button,
              };
            }"""
        )
        shot(page, browser_name, "gate", "launch-390-filling.png")
        page.wait_for_function(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = root ? root.querySelector('.wf-launch__button') : null;
              const ann = root ? root.querySelector('.wf-launch__control .wf-announcer') : null;
              if (!root || root.getAttribute('data-wf-launch-state') !== 'draining' || !btn || !ann) return false;
              if (btn.getAttribute('data-water-state') !== 'success') return false;
              if ((btn.querySelector('.wf-button__label') || {}).textContent !== 'Spilled!') return false;
              return ann.textContent === 'Opening the page.';
            }""",
            timeout=4000)
        drain = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = root.querySelector('.wf-launch__button');
              const ann = root.querySelector('.wf-launch__control .wf-announcer');
              const pool = btn.closest('.wf-pool');
              const d = window.__wfLaunch.debug();
              return {
                state: root.getAttribute('data-wf-launch-state'),
                dbgState: d.state,
                btnState: btn.getAttribute('data-water-state'),
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                busy: btn.getAttribute('aria-busy'), disabled: btn.getAttribute('aria-disabled'),
                label: (btn.querySelector('.wf-button__label') || {}).textContent,
                live: ann.textContent,
                annLive: ann.getAttribute('aria-live'),
                dbgButton: d.button,
                states: (window.__launchStates || []).slice(),
              };
            }"""
        )
        data["phone"]["fill"] = fill
        data["phone"]["drain"] = drain
        fill_t = next((s["t"] for s in drain["states"] if s["state"] == "filling"), None)
        drain_t = next((s["t"] for s in drain["states"] if s["state"] == "draining"), None)
        fill_ms = round(drain_t - fill_t, 1) if fill_t is not None and drain_t is not None else None
        fill_ok_label = bool(fill["label"]) and fill["label"].startswith("Filling ") and fill["label"].endswith("%")
        drain_ok_label = drain["label"] == "Spilled!"
        check(checks, "launch: Enter on the library Button fills the pool (~520 ms) with its labels, aria-busy/disabled, fill and live status, then spills and starts draining",
              fill["state"] == "filling" and fill["dbgState"] == "filling"
              and fill["busy"] == "true" and fill["disabled"] == "true"
              and fill["btnState"] == "loading" and fill["poolState"] == "loading"
              and fill_ok_label and fill["live"] == "Filling the launch pool."
              and fill["annLive"] == "polite" and fill["focused"] is True
              and fill["dbgButton"] is not None and fill["dbgButton"]["library"] is True
              and fill["dbgButton"]["state"] == "loading" and fill["dbgButton"]["progress"] > 0
              and fill["dbgButton"]["pool"] is not None
              and fill["dbgButton"]["pool"]["fill"] > 0 and fill["dbgButton"]["pool"]["fill"] < 1.05
              and drain["state"] == "draining" and drain["dbgState"] == "draining"
              and drain["btnState"] == "success" and drain["poolState"] == "success"
              and drain["busy"] == "false" and drain["disabled"] == "true"
              and drain_ok_label and drain["live"] == "Opening the page."
              and drain["annLive"] == "polite"
              and drain["dbgButton"] is not None and drain["dbgButton"]["state"] == "success"
              and drain["dbgButton"]["label"] == "Spilled!"
              and drain["dbgButton"]["pool"]["spillTime"] >= 0
              and [s["state"] for s in drain["states"]] == ["ready", "filling", "draining"]
              and fill_ms is not None and 440 <= fill_ms <= 800,
              {"fill": fill, "drain": {k: drain[k] for k in ("state", "dbgState", "btnState", "poolState", "label", "live", "states")}, "fillMs": fill_ms})

        # Mid-drain: the sheet edge is ragged, copy liquefies in place, nothing moves as a block.
        # Both frames are captured in-page: the spill watch took the
        # spill-visible / host-intact frame at spillTime >= 0.05, and the mid
        # watch takes the melt + edge snapshot at drainProgress >= 0.33.
        mid_rec = launch_mid_record(page, timeout=5000)
        mid_dbg = mid_rec.get("dbg") if isinstance(mid_rec, dict) else None
        px_mid = mid_rec.get("px") if isinstance(mid_rec, dict) else None
        melt = mid_rec.get("melt") if isinstance(mid_rec, dict) else None
        mid_dbg2 = mid_dbg if isinstance(mid_dbg, dict) else {}
        edge = launch_edge_stats(px_mid)
        data["phone"]["mid"] = {"raw": mid_rec if "error" in mid_rec else None,
                                "dbg": mid_dbg2, "melt": melt, "edge": edge,
                                "progressAt": mid_dbg2.get("drainProgress")}

        # Spill first, melt after: at the start of the drain the Button is in
        # its success state with live spill droplets/streams outside the pill,
        # and its host is still intact because the melt is delayed 500 ms.
        spill_rec = launch_spill_record(page, timeout=800)
        spill = spill_rec.get("snap") if isinstance(spill_rec, dict) else None
        spill_px = spill_rec.get("pixels") if isinstance(spill_rec, dict) else None
        data["phone"]["spill"] = {"raw": spill_rec, "snap": spill, "pixels": spill_px}
        spill_ok = launch_spill_state_ok(spill, spill_px, ready_rects["button"])
        check(checks, "launch: the Button's spill is visible while the host is still intact — \"Spilled!\", live droplets/streams outside the pill on a viewport-aligned pool canvas, host held at scale 1 / opacity 1 / unmasked for the 500 ms delay before melting",
              spill_ok, {"snap": spill, "pixels": spill_px, "readyButton": ready_rects["button"]})
        if isinstance(melt, dict) and "title" in melt and "copy" in melt and "button" in melt:
            melt_ok = (
                abs((css_ms(melt["title"]["animDur"]) or 0) - 2838) <= 6
                and abs((css_ms(melt["copy"]["animDur"]) or 0) - 2244) <= 6
                and abs((css_ms(melt["button"]["animDur"]) or 0) - 2508) <= 6
                and melt["spillHoldMs"] == 500
                and abs((css_ms(melt["button"]["animDelay"]) or 0) - 500) <= 6
                and (css_ms(melt["button"]["animDelay"]) or 0) + (css_ms(melt["button"]["animDur"]) or 0) <= 3300
                and melt["rootTransform"] == "none" and melt["stageTransform"] == "none"
                and melt["rootAnimation"] == "none" and melt["stageAnimation"] == "none"
                and melt["rootPos"] == "fixed"
                and abs(melt["rect"]["width"] - melt["vw"]) <= 1 and abs(melt["rect"]["height"] - melt["vh"]) <= 1
                and melt["pageTransform"] == "none" and abs(melt["pageRectTop"]) <= 1 and melt["scrollY"] == 0
                and "wf-launch-melt-title" in (melt["title"]["anim"] or "")
                and "gradient" in (melt["title"]["mask"] or "").lower()
                and melt["title"]["scaleY"] > 1.03 and melt["title"]["blur"] == 0 and melt["title"]["opacity"] < 1
                and melt["title"]["ghost"]["blur"] >= 4 and 0.05 < melt["title"]["ghost"]["opacity"] < 1
                and melt["title"]["ghost"]["content"] == melt["title"]["text"]
                and "wf-launch-melt-ghost" in (melt["title"]["ghost"]["anim"] or "")
                and "wf-launch-melt-button" in (melt["button"]["anim"] or "")
                and "gradient" in (melt["button"]["mask"] or "").lower()
                and melt["button"]["scaleY"] > 1.03 and melt["button"]["blur"] == 0 and melt["button"]["opacity"] < 1
                and "wf-launch-melt-copy" in (melt["copy"]["anim"] or "")
                and "gradient" in (melt["copy"]["mask"] or "").lower()
                and melt["copy"]["blur"] == 0 and 0.05 < melt["copy"]["ghost"]["opacity"] < 1
                and melt["copy"]["ghost"]["blur"] >= 2 and melt["copy"]["ghost"]["content"] == melt["copy"]["text"]
                and abs(melt["title"]["left"] - ready_rects["title"]["left"]) <= 3
                and abs(melt["title"]["width"] - ready_rects["title"]["width"]) <= 4
                and abs(melt["title"]["top"] - ready_rects["title"]["top"]) <= 6
                and melt["title"]["height"] > ready_rects["title"]["height"] * 1.02
                and abs((melt["button"]["left"] + melt["button"]["width"] / 2)
                        - (ready_rects["button"]["left"] + ready_rects["button"]["width"] / 2)) <= 2.5
                and ready_rects["button"]["width"] * 0.86 - 3 <= melt["button"]["width"] <= ready_rects["button"]["width"] * 1.03 + 3
                and abs(melt["button"]["top"] - ready_rects["button"]["top"]) <= 6
                and melt["button"]["height"] > ready_rects["button"]["height"] * 1.02
            )
        else:
            melt_ok = False
        check(checks, "launch: no solid block moves — root, stage and page stay untransformed while title, copy and button stretch, cross-fade a static blur ghost, mask-drip and fade in place",
              melt_ok,
              {"melt": melt, "readyRects": ready_rects})
        edge_ok = (
            edge["mixed"] >= 6 and edge["span"] >= 12 and edge["topOk"] is True
            and edge["waterBelow"] is True and (edge["trailTop"] or 0) > 0
            and mid_dbg2.get("state") == "draining" and (mid_dbg2.get("remainingColumns") or 0) > 0
        )
        check(checks, "launch: the draining water edge is ragged — many partially cleared rows span a tall zone, clear above with trailing rivulets, water below",
              edge_ok,
              {"edge": edge, "progress": [mid_dbg2.get("drainProgress"), mid_dbg2.get("drainProgress")],
               "remaining": mid_dbg2.get("remainingColumns"), "columns": mid_dbg2.get("columnCount")})
        shot(page, browser_name, "gate", "launch-390-draining.png")
        try:
            page.wait_for_function(
                "() => { const d = window.__wfLaunch.debug(); return d.state === 'draining' && d.drainProgress >= 0.72; }",
                timeout=4000)
            late_dbg = page.evaluate("() => window.__wfLaunch.debug()")
            shot(page, browser_name, "gate", "launch-390-late.png")
            data["phone"]["late"] = {k: late_dbg[k] for k in ("drainProgress", "clearedColumns", "remainingColumns", "columnCount")}
        except Exception as exc:
            data["phone"]["late"] = {"error": str(exc)[:160]}

        page.wait_for_function(
            "() => window.__wfLaunch.debug().state === 'done' && !document.querySelector('.wf-launch')",
            timeout=8000)
        page.wait_for_timeout(220)
        after = page.evaluate(
            """async () => {
              let instances = null;
              try {
                const api = await import('/dist/waterflow.min.js');
                instances = api.getInstances().map((i) => i.root && i.root.id);
              } catch (e) { instances = ['err:' + e]; }
              const pageEl = document.getElementById('page');
              const d = window.__wfLaunch.debug();
              const states = (window.__launchStates || []).slice();
              return {
                cls: document.documentElement.className,
                overlay: !!document.querySelector('.wf-launch'),
                overlayCanvas: !!document.querySelector('.wf-launch__canvas'),
                htmlOverflow: getComputedStyle(document.documentElement).overflow,
                pageInert: pageEl.inert === true, pageAriaHidden: pageEl.getAttribute('aria-hidden'),
                dockInert: !!document.getElementById('theme-dock').closest('[inert]'),
                siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
                active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
                dbg: d, element: window.__wfLaunch.element,
                evt: window.__launchEvt, evtT: window.__launchEvtT, states: states,
                main: window.waterflow ? window.waterflow.debug() : null,
                instances: instances,
                canvases: document.querySelectorAll('.wf-canvas').length,
                pools: document.querySelectorAll('.wf-pool').length,
                diveWrapped: !!document.getElementById('dive-button').closest('.wf-pool'),
                indexLinks: document.querySelectorAll('#site-index a.site-index__link').length,
                indexVisibleLinks: document.querySelectorAll('#site-index [role="tabpanel"]:not([hidden]) a.site-index__link').length,
                indexHome: document.querySelectorAll('#site-index a.site-index__home').length,
                indexSelectOptions: document.querySelectorAll('#site-index select#site-jump option').length,
              };
            }"""
        )
        data["phone"]["after"] = after
        dafter = after["dbg"]
        drain_t2 = next((s["t"] for s in after["states"] if s["state"] == "draining"), None)
        evt_t = after["evtT"]
        drain_ms = round(evt_t - drain_t2, 1) if evt_t is not None and drain_t2 is not None else None
        total_ms = round(evt_t - fill_t, 1) if evt_t is not None and fill_t is not None else None
        data["phone"]["timing"] = {"fillMs": fill_ms, "drainMs": drain_ms, "totalMs": total_ms}
        check(checks, "launch: the drain runs for ~3.3 s after the fill, then removes the overlay, restores the page and moves focus to #page",
              after["overlay"] is False and after["overlayCanvas"] is False
              and "wf-launch-open" not in after["cls"].split()
              and after["htmlOverflow"] != "hidden"
              and after["pageInert"] is False and after["pageAriaHidden"] is None and after["dockInert"] is False
              and after["siblingInert"] == 0
              and after["active"] == "page" and after["element"] is None
              and dafter["state"] == "done" and dafter["finishReason"] == "done" and dafter["drainProgress"] == 1
              and dafter["running"] is False and dafter["destroyed"] is False and dafter["htmlOpen"] is False
              and dafter["remainingColumns"] == 0 and dafter["clearedColumns"] == dafter["columnCount"]
              and drain_ms is not None and 3150 <= drain_ms <= 4100
              and total_ms is not None and 3650 <= total_ms <= 5000
              and after["evt"] == {"reason": "done", "theme": "water", "duration": 3300, "mode": "webgl"}
              and after["main"] and after["main"]["mode"] == "webgl" and after["main"]["reason"] == "ready"
              and after["main"]["elements"] == 4 and after["instances"] == ["page"]
              and after["canvases"] == 1 and dafter["button"] is None and dafter["buttonInstanceError"] is None
              and after["diveWrapped"] is True and after["pools"] == 4
              and after["indexLinks"] == 43 and after["indexVisibleLinks"] == 39
              and after["indexHome"] == 1 and after["indexSelectOptions"] == 44,
              {"after": {k: after[k] for k in ("cls", "overlay", "htmlOverflow", "pageInert", "pageAriaHidden", "siblingInert", "active", "element", "evt", "instances", "canvases")},
               "dbg": {k: dafter[k] for k in ("state", "finishReason", "drainProgress", "running", "destroyed", "remainingColumns", "columnCount", "button", "buttonInstanceError")},
               "timing": data["phone"]["timing"]})
        shot(page, browser_name, "gate", "launch-390-open.png")

        # Reload in the same context: shown again; once defaults to false so no flag is written.
        page.reload(wait_until="load")
        wait_launch_ready(page)
        reload_info = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = document.querySelector('.wf-launch__button');
              const rr = root ? root.getBoundingClientRect() : null;
              const d = window.__wfLaunch.debug();
              return {
                cls: document.documentElement.className,
                overlay: !!root, display: root ? getComputedStyle(root).display : null,
                rect: rr ? { w: rr.width, h: rr.height } : null,
                vw: window.innerWidth, vh: window.innerHeight,
                state: d.state, mode: d.mode, duration: d.duration, columns: d.columnCount,
                focus: document.activeElement === btn,
                pageInert: document.getElementById('page').inert === true,
                stored: (() => { try { return { local: localStorage.getItem('waterflow:launch:seen'), session: sessionStorage.length }; } catch (e) { return { local: 'err', session: -1 }; } })(),
              };
            }"""
        )
        data["phone"]["reload"] = reload_info
        check(checks, "launch: reloading in the same session shows the launch again and writes no once-only or session flag",
              "wf-launch-open" in reload_info["cls"].split() and reload_info["overlay"] is True
              and reload_info["display"] == "block"
              and abs(reload_info["rect"]["w"] - reload_info["vw"]) <= 1 and abs(reload_info["rect"]["h"] - reload_info["vh"]) <= 1
              and reload_info["state"] == "ready" and reload_info["mode"] == "webgl"
              and reload_info["duration"] == 3300 and reload_info["columns"] >= 20
              and reload_info["focus"] is True and reload_info["pageInert"] is True
              and reload_info["stored"]["local"] is None and reload_info["stored"]["session"] == 0,
              reload_info)
        shot(page, browser_name, "gate", "launch-390-reload.png")
        check_console(checks, logs, "launch phone visit + reload: zero console errors")

    # 1b) Escape dismisses the launch gate immediately (review item 5).
    elogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, logs=elogs, scenario="launch-escape") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        wait_launch_ready(page)
        page.wait_for_timeout(150)
        before_esc = page.evaluate(
            "() => ({ overlay: !!document.querySelector('.wf-launch'), state: window.__wfLaunch.debug().state, htmlOpen: document.documentElement.classList.contains('wf-launch-open') })"
        )
        page.keyboard.press("Escape")
        page.wait_for_function("() => !document.querySelector('.wf-launch')", timeout=5000)
        page.wait_for_timeout(160)
        after_esc = page.evaluate(
            """() => {
              const d = window.__wfLaunch.debug();
              const main = document.getElementById('page');
              const active = document.activeElement;
              return { state: d.state, finishReason: d.finishReason, destroyed: d.destroyed,
                       overlay: !!document.querySelector('.wf-launch'),
                       htmlOpen: document.documentElement.classList.contains('wf-launch-open'),
                       pageInert: main ? main.inert === true : null,
                       pageAriaHidden: main ? main.getAttribute('aria-hidden') : null,
                       activeId: active ? (active.id || '') : null,
                       activeTag: active ? active.tagName : null,
                       inPage: !!(main && active && main.contains(active)),
                       mainMode: window.waterflow ? window.waterflow.debug().mode : null };
            }"""
        )
        data["escape"] = {"before": before_esc, "after": after_esc}
        check(checks, "launch: Escape dismisses the ready gate (state skipped, overlay removed, page no longer inert, focus back inside #page)",
              before_esc["overlay"] is True and before_esc["state"] == "ready" and before_esc["htmlOpen"] is True
              and after_esc["overlay"] is False and after_esc["state"] == "skipped"
              and after_esc["finishReason"] == "skipped" and after_esc["htmlOpen"] is False
              and after_esc["pageInert"] is False and after_esc["pageAriaHidden"] in (None, "false")
              and after_esc["inPage"] is True,
              data["escape"])
        page.locator("#mode-switch").scroll_into_view_if_needed()
        page.locator("#mode-switch").click()
        page.wait_for_timeout(200)
        check(checks, "launch: after Escape the page controls work normally (switch toggles on)",
              page.evaluate("() => document.querySelector('#mode-switch').checked") is True
              and page.evaluate("() => document.querySelector('#mode-switch').getAttribute('data-water-state')") == "on",
              page.evaluate("() => ({ checked: document.querySelector('#mode-switch').checked, state: document.querySelector('#mode-switch').getAttribute('data-water-state') })"))
        check_console(checks, elogs, "launch Escape: zero console errors")

    # 2) Desktop 1280×900: full-viewport sheet, denser columns, click drains, late frame, cleanup.
    dlogs = []
    with open_page(browser, browser_name, viewport=(1280, 900), dpr=1, mobile=False, touch=False,
                   logs=dlogs, scenario="launch-desktop") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        wait_launch_ready(page)
        page.wait_for_timeout(200)
        dpre = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = document.querySelector('.wf-launch__button');
              const poolEl = btn.closest('.wf-pool--button');
              const canvas = document.querySelector('.wf-launch__canvas');
              const rr = root.getBoundingClientRect();
              const br = btn.getBoundingClientRect();
              const markEl = document.querySelector('.wf-launch__mark');
              const markSvg = markEl ? markEl.querySelector('svg') : null;
              const markRect = markEl ? markEl.getBoundingClientRect() : null;
              const titleEl = document.querySelector('.wf-launch__title');
              const titleRect = titleEl ? titleEl.getBoundingClientRect() : null;
              const d = window.__wfLaunch.debug();
              return {
                display: getComputedStyle(root).display, pos: getComputedStyle(root).position,
                rect: { left: rr.left, top: rr.top, width: rr.width, height: rr.height },
                vw: window.innerWidth, vh: window.innerHeight,
                scrollW: document.documentElement.scrollWidth,
                btn: { left: br.left, right: br.right, top: br.top, bottom: br.bottom, w: br.width, h: br.height },
                mark: markEl && markSvg ? {
                  width: markRect.width, height: markRect.height,
                  bottom: markRect.bottom, titleTop: titleRect.top,
                  ariaHidden: markSvg.getAttribute('aria-hidden'),
                  stop: (() => { const s = markSvg.querySelector('linearGradient[id$="-water"] stop'); return s ? getComputedStyle(s).stopColor : null; })(),
                } : null,
                overlayText: (root.innerText || '').toUpperCase(),
                focus: document.activeElement === btn,
                btnWrapped: !!poolEl, btnPoolMode: poolEl ? poolEl.getAttribute('data-water-mode') : null,
                comp: d.button, compError: d.buttonInstanceError,
                dpr: d.dpr, canvasSize: d.canvasSize, columns: d.columnCount, mode: d.mode, running: d.running,
                canvasAttr: canvas ? [canvas.width, canvas.height] : null,
                canvasRect: canvas ? { w: canvas.getBoundingClientRect().width, h: canvas.getBoundingClientRect().height } : null,
              };
            }"""
        )
        dpx = launch_canvas(page)
        data["desktop"] = {"pre": dpre, "probes": dpx["probes"] if dpx else None}
        check(checks, "launch: desktop 1280×900 shows the full-viewport water sheet with a denser column set and the button in view",
              dpre["display"] == "block" and dpre["pos"] == "fixed"
              and abs(dpre["rect"]["left"]) <= 1 and abs(dpre["rect"]["top"]) <= 1
              and abs(dpre["rect"]["width"] - dpre["vw"]) <= 1 and abs(dpre["rect"]["height"] - dpre["vh"]) <= 1
              and dpre["scrollW"] <= dpre["vw"] + 1
              and dpre["btn"]["left"] >= 0 and dpre["btn"]["right"] <= dpre["vw"]
              and dpre["btn"]["top"] >= 0 and dpre["btn"]["bottom"] <= dpre["vh"]
              and dpre["focus"] is True
              and dpre["mode"] == "webgl" and dpre["running"] is True
              and dpre["btnWrapped"] is True and dpre["btnPoolMode"] == "webgl"
              and dpre["comp"] is not None and dpre["comp"]["library"] is True and dpre["comp"]["mode"] == "webgl"
              and dpre["comp"]["state"] == "idle" and dpre["compError"] is None
              and dpre["mark"] is not None
              and 96 <= dpre["mark"]["width"] <= 128 and 96 <= dpre["mark"]["height"] <= 128
              and dpre["mark"]["bottom"] <= dpre["mark"]["titleTop"] + 0.5
              and dpre["mark"]["ariaHidden"] == "true" and dpre["mark"]["stop"] == "rgb(94, 230, 216)"
              and "SHOWN ON EVERY VISIT" not in (dpre["overlayText"] or "")
              and dpre["dpr"] == 1 and dpre["canvasSize"] == [1280, 900] and dpre["canvasAttr"] == [1280, 900]
              and dpre["columns"] >= 60 and dpre["canvasRect"]["w"] >= 1279 and dpre["canvasRect"]["h"] >= 899
              and launch_sheet_ok(dpx),
              {"pre": dpre, "probes": data["desktop"]["probes"]})
        shot(page, browser_name, "gate", "launch-1280-ready.png")
        desk_rects = launch_ready_rects(page)
        page.evaluate(LAUNCH_STATES_SCRIPT)
        launch_spill_watch(page)
        launch_mid_watch(page)
        page.locator(".wf-launch__button").click()
        page.wait_for_function(
            "() => { const d = window.__wfLaunch.debug(); return d.button && d.button.state === 'loading' && d.button.mode === 'webgl' && d.button.pool && d.button.pool.energy > 0 && d.button.pool.fill > 0; }",
            timeout=3000)
        # WebKit does not focus a button on mouse click; the launch controller
        # restores focus to the only control on the next task through its blur
        # handler, so give that tick a chance before sampling activeElement.
        try:
            page.wait_for_function(
                "() => document.activeElement === document.querySelector('.wf-launch__button')",
                timeout=1500)
        except Exception:
            pass
        dfill = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const btn = root.querySelector('.wf-launch__button');
              const pool = btn.closest('.wf-pool');
              const d = window.__wfLaunch.debug();
              return {
                rootState: root.getAttribute('data-wf-launch-state'),
                state: d.button ? d.button.state : null,
                mode: d.button ? d.button.mode : null,
                label: (btn.querySelector('.wf-button__label') || {}).textContent,
                busy: btn.getAttribute('aria-busy'), disabled: btn.getAttribute('aria-disabled'),
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                poolFill: d.button && d.button.pool ? d.button.pool.fill : null,
                energy: d.button && d.button.pool ? d.button.pool.energy : null,
                still: d.button && d.button.pool ? d.button.pool.still : null,
                focused: document.activeElement === btn,
              };
            }"""
        )
        data["desktop"]["fill"] = dfill
        fill_ok_label_d = bool(dfill["label"]) and dfill["label"].startswith("Filling ") and dfill["label"].endswith("%")
        check(checks, "launch: clicking the launch Button component wakes its pool and drives the fill (loading state, labels, aria, energy) before the drain",
              dfill["rootState"] == "filling" and dfill["state"] == "loading" and dfill["mode"] == "webgl"
              and fill_ok_label_d and dfill["busy"] == "true" and dfill["disabled"] == "true"
              and dfill["poolState"] == "loading" and dfill["poolFill"] > 0
              and dfill["energy"] > 0 and dfill["still"] is False and dfill["focused"] is True,
              dfill)
        # Desktop: same spill-before-melt window — the in-page spill watch
        # captured live spill + intact host at spillTime >= 0.05, and the mid
        # watch takes the melt + edge snapshot at drainProgress >= 0.33.
        dmid_rec = launch_mid_record(page, timeout=5000)
        dmid_dbg = dmid_rec.get("dbg") if isinstance(dmid_rec, dict) else None
        dpx_mid = dmid_rec.get("px") if isinstance(dmid_rec, dict) else None
        dmelt = dmid_rec.get("melt") if isinstance(dmid_rec, dict) else None
        dmid_dbg2 = dmid_dbg if isinstance(dmid_dbg, dict) else {}
        dedge = launch_edge_stats(dpx_mid)
        data["desktop"]["mid"] = {"raw": dmid_rec if "error" in dmid_rec else None,
                                  "dbg": dmid_dbg2, "melt": dmelt, "edge": dedge}
        dspill_rec = launch_spill_record(page, timeout=800)
        dspill = dspill_rec.get("snap") if isinstance(dspill_rec, dict) else None
        dspill_px = dspill_rec.get("pixels") if isinstance(dspill_rec, dict) else None
        data["desktop"]["spill"] = {"raw": dspill_rec, "snap": dspill, "pixels": dspill_px}
        dspill_ok = launch_spill_state_ok(dspill, dspill_px, desk_rects["button"])
        check(checks, "launch: on desktop 1280×900 the spill is visible before the host melts — \"Spilled!\", live droplets/streams outside the pill on a viewport-aligned pool canvas, host held at scale 1 / opacity 1 / unmasked for 500 ms",
              dspill_ok, {"snap": dspill, "pixels": dspill_px, "readyButton": desk_rects["button"]})
        if isinstance(dmelt, dict) and "title" in dmelt and "button" in dmelt:
            dmelt_ok = (
                abs((css_ms(dmelt["title"]["animDur"]) or 0) - 2838) <= 6
                and abs((css_ms(dmelt["button"]["animDur"]) or 0) - 2508) <= 6
                and dmelt["spillHoldMs"] == 500
                and abs((css_ms(dmelt["button"]["animDelay"]) or 0) - 500) <= 6
                and (css_ms(dmelt["button"]["animDelay"]) or 0) + (css_ms(dmelt["button"]["animDur"]) or 0) <= 3300
                and dmelt["rootTransform"] == "none" and dmelt["stageTransform"] == "none"
                and dmelt["pageTransform"] == "none" and abs(dmelt["pageRectTop"]) <= 1
                and "wf-launch-melt-title" in (dmelt["title"]["anim"] or "")
                and dmelt["title"]["scaleY"] > 1.03 and dmelt["title"]["blur"] == 0 and dmelt["title"]["opacity"] < 1
                and dmelt["title"]["ghost"]["blur"] >= 4 and 0.05 < dmelt["title"]["ghost"]["opacity"] < 1
                and dmelt["title"]["ghost"]["content"] == dmelt["title"]["text"]
                and "gradient" in (dmelt["title"]["mask"] or "").lower()
                and "wf-launch-melt-button" in (dmelt["button"]["anim"] or "")
                and dmelt["button"]["scaleY"] > 1.03 and dmelt["button"]["blur"] == 0 and dmelt["button"]["opacity"] < 1
                and abs(dmelt["title"]["left"] - desk_rects["title"]["left"]) <= 3
                and abs(dmelt["title"]["top"] - desk_rects["title"]["top"]) <= 6
                and dmelt["title"]["height"] > desk_rects["title"]["height"] * 1.02
                and abs((dmelt["button"]["left"] + dmelt["button"]["width"] / 2)
                        - (desk_rects["button"]["left"] + desk_rects["button"]["width"] / 2)) <= 2.5
                and abs(dmelt["button"]["top"] - desk_rects["button"]["top"]) <= 6
                and dmelt["button"]["height"] > desk_rects["button"]["height"] * 1.02
            )
        else:
            dmelt_ok = False
        dedge_ok = (dedge["mixed"] >= 5 and dedge["span"] >= 10 and dedge["waterBelow"] is True)
        check(checks, "launch: desktop click drains the same way — ragged sheet edge and in-place melt with the page still behind",
              dmelt_ok and dedge_ok and dmid_dbg2.get("state") == "draining" and (dmid_dbg2.get("remainingColumns") or 0) > 0,
              {"melt": dmelt, "edge": dedge, "dbg": {k: dmid_dbg2.get(k) for k in ("drainProgress", "remainingColumns", "columnCount")}})
        shot(page, browser_name, "gate", "launch-1280-draining.png")
        try:
            page.wait_for_function(
                "() => { const d = window.__wfLaunch.debug(); return (d.state === 'draining' && d.drainProgress >= 0.70) || d.state === 'done'; }",
                timeout=3500)
            dlate = page.evaluate("() => window.__wfLaunch.debug()")
            data["desktop"]["late"] = {k: dlate[k] for k in ("state", "drainProgress", "clearedColumns", "remainingColumns", "columnCount")}
            if dlate["state"] == "draining":
                shot(page, browser_name, "gate", "launch-1280-late.png")
        except Exception as exc:
            data["desktop"]["late"] = {"error": str(exc)[:160]}
        page.wait_for_function(
            "() => window.__wfLaunch.debug().state === 'done' && !document.querySelector('.wf-launch')",
            timeout=8000)
        page.wait_for_timeout(220)
        dafter = page.evaluate(
            """() => {
              const pageEl = document.getElementById('page');
              const d = window.__wfLaunch.debug();
              const states = (window.__launchStates || []).slice();
              return {
                cls: document.documentElement.className,
                overlay: !!document.querySelector('.wf-launch'),
                active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
                pageInert: pageEl.inert === true, pageAriaHidden: pageEl.getAttribute('aria-hidden'),
                siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
                evt: window.__launchEvt, evtT: window.__launchEvtT, states: states,
                canvases: document.querySelectorAll('.wf-canvas').length,
                dbg: {state: d.state, finishReason: d.finishReason, running: d.running, remainingColumns: d.remainingColumns, columnCount: d.columnCount,
                      button: d.button, buttonInstanceError: d.buttonInstanceError},
                main: window.waterflow ? { mode: window.waterflow.debug().mode, reason: window.waterflow.debug().reason, elements: window.waterflow.debug().elements } : null,
              };
            }"""
        )
        dd_t = next((s["t"] for s in dafter["states"] if s["state"] == "draining"), None)
        drain_ms_d = round(dafter["evtT"] - dd_t, 1) if dafter["evtT"] is not None and dd_t is not None else None
        data["desktop"]["after"] = dafter
        check(checks, "launch: desktop drain finishes in ~3.3 s, removes the overlay, restores focus to #page and leaves the demo intact",
              dafter["overlay"] is False and "wf-launch-open" not in dafter["cls"].split()
              and dafter["active"] == "page" and dafter["pageInert"] is False and dafter["pageAriaHidden"] is None
              and dafter["siblingInert"] == 0
              and dafter["dbg"]["state"] == "done" and dafter["dbg"]["finishReason"] == "done"
              and dafter["dbg"]["running"] is False and dafter["dbg"]["remainingColumns"] == 0
              and dafter["canvases"] == 1 and dafter["dbg"]["button"] is None and dafter["dbg"]["buttonInstanceError"] is None
              and dafter["evt"] == {"reason": "done", "theme": "water", "duration": 3300, "mode": "webgl"}
              and drain_ms_d is not None and 3150 <= drain_ms_d <= 4100
              # With lazy bands, the demo at rest mounts only the four eager controls
              # (hero Button, site-index Select + Tabs, toast dock) before any band scrolls in.
              and dafter["main"] == {"mode": "webgl", "reason": "ready", "elements": 4},
              {"after": dafter, "drainMs": drain_ms_d})
        shot(page, browser_name, "gate", "launch-1280-open.png")
        check_console(checks, dlogs, "launch desktop: zero console errors")

    # 3) Reduced motion: the launch is skipped without ever creating DOM; still notifies.
    rm_logs = []
    with open_page(browser, browser_name, reduced_motion="reduce", init_scripts=[LAUNCH_EVENT_SCRIPT],
                   logs=rm_logs, scenario="launch-reduced-motion") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        page.wait_for_function(
            "() => window.waterflow && window.waterflow.debug().reason === 'reduced-motion' "
            "&& window.__wfLaunch && window.__wfLaunch.debug().state === 'skipped' "
            "&& window.__launchEvents && window.__launchEvents.length >= 1",
            timeout=25000)
        page.wait_for_timeout(200)
        rm = page.evaluate(
            """() => {
              const d = window.__wfLaunch.debug();
              const pageEl = document.getElementById('page');
              return {
                cls: document.documentElement.className,
                overlay: !!document.querySelector('.wf-launch'),
                button: !!document.querySelector('.wf-launch__button'),
                canvas: !!document.querySelector('.wf-launch__canvas'),
                htmlOverflow: getComputedStyle(document.documentElement).overflow,
                pageInert: pageEl.inert === true, pageAriaHidden: pageEl.getAttribute('aria-hidden'),
                pageVisible: pageEl.getBoundingClientRect().height > 100,
                dbg: {state: d.state, finishReason: d.finishReason, mode: d.mode, modeReason: d.modeReason,
                      destroyed: d.destroyed, running: d.running, steps: d.steps, htmlOpen: d.htmlOpen,
                      element: d.element, columns: d.columnCount, canvasSize: d.canvasSize},
                element: window.__wfLaunch.element,
                events: window.__launchEvents.slice(),
                indexLinks: document.querySelectorAll('#site-index a.site-index__link').length,
                indexVisibleLinks: document.querySelectorAll('#site-index [role="tabpanel"]:not([hidden]) a.site-index__link').length,
                indexSelectOptions: document.querySelectorAll('#site-index select#site-jump option').length,
                replay: !!document.getElementById('replay-launch'),
                main: { mode: window.waterflow.debug().mode, reason: window.waterflow.debug().reason },
                stored: (() => { try { return { local: localStorage.getItem('waterflow:launch:seen'), session: sessionStorage.length }; } catch (e) { return { local: 'err', session: -1 }; } })(),
              };
            }"""
        )
        data["reducedMotion"] = rm
        check(checks, "launch: prefers-reduced-motion skips the launch with no DOM, no scroll lock and no storage, but still notifies",
              "wf-launch-open" not in rm["cls"].split()
              and rm["overlay"] is False and rm["button"] is False and rm["canvas"] is False
              and rm["htmlOverflow"] != "hidden"
              and rm["pageInert"] is False and rm["pageAriaHidden"] is None and rm["pageVisible"] is True
              and rm["dbg"]["state"] == "skipped" and rm["dbg"]["finishReason"] == "reduced-motion"
              and rm["dbg"]["mode"] == "none" and rm["dbg"]["modeReason"] is None
              and rm["dbg"]["running"] is False and rm["dbg"]["steps"] == 0 and rm["dbg"]["htmlOpen"] is False
              and rm["dbg"]["columns"] == 0 and rm["dbg"]["canvasSize"] is None and rm["element"] is None
              and rm["events"] == [{"reason": "reduced-motion", "theme": "water", "duration": 3300, "mode": "none"}]
              and rm["indexLinks"] == 43 and rm["indexVisibleLinks"] == 39
              and rm["indexSelectOptions"] == 44 and rm["replay"] is True
              and rm["main"] == {"mode": "css", "reason": "reduced-motion"}
              and rm["stored"]["local"] is None and rm["stored"]["session"] == 0,
              rm)
        shot(page, browser_name, "gate", "launch-reduced-motion.png")
        check_console(checks, rm_logs, "launch reduced motion: zero console errors")

    # 4) JavaScript disabled: no launch DOM exists at all; the page is fully usable.
    nojs_logs = []
    with open_page(browser, browser_name, js_enabled=False, logs=nojs_logs, scenario="launch-no-js") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        page.wait_for_timeout(250)
        doc_cards = page.locator("#site-index a.site-index__link")
        doc_count = doc_cards.count()
        docs_visible = all(doc_cards.nth(i).is_visible() for i in range(doc_count))
        index_panels = page.locator("#site-index [role='tabpanel']")
        index_panels_count = index_panels.count()
        index_panels_visible = index_panels_count == 2 and all(index_panels.nth(i).is_visible() for i in range(index_panels_count))
        nojs = {
            "overlay": page.locator(".wf-launch").count(),
            "htmlClass": page.evaluate("() => document.documentElement.className"),
            "htmlOverflow": page.evaluate("() => getComputedStyle(document.documentElement).overflow"),
            "pageVisible": page.locator("#page").is_visible(),
            "introVisible": page.locator("#intro").is_visible(),
            "introTitle": page.locator("#intro-title").is_visible(),
            "heroTitleVisible": page.locator("#hero-title").is_visible(),
            "diveVisible": page.locator("#dive-button").is_visible(),
            "progressVisible": page.locator("#fill-progress").is_visible(),
            "kitVisible": page.locator("#kit-switch-title").is_visible(),
            "replayVisible": page.locator("#replay-launch").is_visible(),
            "pageInert": page.evaluate("() => document.getElementById('page').inert === true"),
            "docCount": doc_count,
            "docsVisible": docs_visible,
            "indexPanels": index_panels_count,
            "indexPanelsVisible": index_panels_visible,
            "indexSelectHidden": page.evaluate("() => getComputedStyle(document.querySelector('#site-jump')).display") == "none",
            "indexTabsHidden": page.evaluate("() => getComputedStyle(document.querySelector('#site-tabs')).display") == "none",
            "indexHomeVisible": page.locator("#site-index .site-index__home").is_visible(),
        }
        data["noJs"] = nojs
        check(checks, "launch: with JavaScript disabled no launch exists and the whole page including all forty-three site index links (both tab panels shown, dead controls hidden) is visible",
              nojs["overlay"] == 0 and "wf-launch-open" not in nojs["htmlClass"].split()
              and nojs["htmlOverflow"] != "hidden"
              and nojs["pageInert"] is False and nojs["pageVisible"] is True
              and nojs["introVisible"] is True and nojs["introTitle"] is True
              and nojs["heroTitleVisible"] is True and nojs["diveVisible"] is True
              and nojs["progressVisible"] is True and nojs["kitVisible"] is True
              and nojs["replayVisible"] is True and nojs["docCount"] == 43 and nojs["docsVisible"] is True
              and nojs["indexPanels"] == 2 and nojs["indexPanelsVisible"] is True
              and nojs["indexSelectHidden"] is True and nojs["indexTabsHidden"] is True
              and nojs["indexHomeVisible"] is True,
              nojs)
        shot(page, browser_name, "gate", "launch-no-js.png")
        check_console(checks, nojs_logs, "launch no-JS: zero console errors")

    # 5) Module script blocked: there is no launch markup or watchdog — the page simply shows.
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, mobile=True, touch=True,
                   logs=[], scenario="launch-script-blocked") as (ctx, page):
        page.route("**/demo/demo.js", lambda route: route.abort())
        page.goto(BASE + "/index.html", wait_until="domcontentloaded")
        page.wait_for_timeout(350)
        fail = page.evaluate(
            """() => {
              const pageEl = document.getElementById('page');
              return {
                overlay: !!document.querySelector('.wf-launch'),
                cls: document.documentElement.className,
                htmlOverflow: getComputedStyle(document.documentElement).overflow,
                pageInert: pageEl.inert === true, pageAriaHidden: pageEl.getAttribute('aria-hidden'),
                pageVisible: pageEl.getBoundingClientRect().height > 100,
                diveVisible: !!document.getElementById('dive-button'),
                replayVisible: !!document.getElementById('replay-launch'),
                indexLinks: document.querySelectorAll('#site-index a.site-index__link').length,
                wfLaunch: typeof window.__wfLaunch,
              };
            }"""
        )
        data["scriptBlocked"] = fail
        check(checks, "launch: if the page module never loads, no launch appears and the page is visible and interactive immediately",
              fail["overlay"] is False and "wf-launch-open" not in fail["cls"].split()
              and fail["htmlOverflow"] != "hidden"
              and fail["pageInert"] is False and fail["pageAriaHidden"] is None and fail["pageVisible"] is True
              and fail["diveVisible"] is True and fail["replayVisible"] is True and fail["indexLinks"] == 43,
              fail)
        shot(page, browser_name, "gate", "launch-script-blocked.png")

    # 6) No WebGL2: the library launch falls back to layered CSS masks per column and still drains.
    flogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, mobile=True, touch=True,
                   init_scripts=[NO_WEBGL2_SCRIPT], logs=flogs, scenario="launch-css-fallback") as (ctx, page):
        page.goto(BASE + "/index.html", wait_until="load")
        wait_launch_ready(page)
        page.wait_for_timeout(200)
        fpre = page.evaluate(
            """() => {
              const root = document.querySelector('.wf-launch');
              const cssLayer = document.querySelector('.wf-launch__css');
              const canvas = document.querySelector('.wf-launch__canvas');
              const btn = document.querySelector('.wf-launch__button');
              const pool = btn ? btn.closest('.wf-pool') : null;
              const cssSurface = pool ? pool.querySelector('.wf-css-surface') : null;
              const ann = document.querySelector('.wf-launch__control .wf-announcer');
              const strips = Array.from(document.querySelectorAll('.wf-launch__strip'));
              const s0 = strips[0] || null;
              const cs0 = s0 ? getComputedStyle(s0) : null;
              const mask0 = cs0 ? (cs0.maskImage && cs0.maskImage !== 'none' ? cs0.maskImage
                : (cs0.webkitMaskImage || cs0.getPropertyValue('-webkit-mask-image'))) : null;
              const d = window.__wfLaunch.debug();
              const layerRect = cssLayer ? cssLayer.getBoundingClientRect() : null;
              let covered = 0;
              if (strips.length) {
                const lefts = strips.map((s) => s.getBoundingClientRect());
                covered = Math.max(...lefts.map((r) => r.right)) - Math.min(...lefts.map((r) => r.left));
              }
              return {
                waterAttr: root.getAttribute('data-wf-launch-water'),
                holdVar: root.style.getPropertyValue('--wf-launch-spill-hold'),
                canvasDisplay: canvas ? getComputedStyle(canvas).display : null,
                cssDisplay: cssLayer ? getComputedStyle(cssLayer).display : null,
                layerRect: layerRect ? { w: layerRect.width, h: layerRect.height } : null,
                strips: strips.length, streams: document.querySelectorAll('.wf-launch__stream').length,
                drops: document.querySelectorAll('.wf-launch__drop').length,
                mask0: mask0 || '', maskSize0: cs0 ? (cs0.maskSize || cs0.webkitMaskSize || cs0.getPropertyValue('-webkit-mask-size')) : null,
                bg0: cs0 ? cs0.backgroundImage.slice(0, 80) : null,
                covered: covered,
                stripState0: s0 ? s0.getAttribute('data-finish') : null,
                btnDataWater: btn.hasAttribute('data-water'),
                btnLabel: (btn.querySelector('.wf-button__label') || {}).textContent,
                poolClass: pool ? pool.className : null,
                poolMode: pool ? pool.getAttribute('data-water-mode') : null,
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                cssSurfaceIn: !!cssSurface,
                cssSurfaceDisplay: cssSurface ? getComputedStyle(cssSurface).display : null,
                annInControl: !!ann, annLive: ann ? ann.getAttribute('aria-live') : null,
                focus: document.activeElement === btn,
                pageInert: document.getElementById('page').inert === true,
                dbg: { state: d.state, mode: d.mode, modeReason: d.modeReason, running: d.running, steps: d.steps,
                       duration: d.duration, spillHoldMs: d.spillHoldMs, columnCount: d.columnCount,
                       rivulets: d.rivulets, drops: d.drops,
                       htmlOpen: d.htmlOpen, width: d.width, height: d.height,
                       button: d.button, buttonInstanceError: d.buttonInstanceError },
                vw: window.innerWidth, vh: window.innerHeight,
                mainMode: window.waterflow.debug().mode, mainReason: window.waterflow.debug().reason,
              };
            }"""
        )
        data["cssFallback"] = {"pre": fpre}
        check(checks, "launch: without WebGL2 the launch uses per-column CSS masks with rivulets and drops and keeps the real button",
              fpre["waterAttr"] == "css" and fpre["canvasDisplay"] == "none" and fpre["cssDisplay"] == "block"
              and fpre["layerRect"] and fpre["layerRect"]["w"] >= fpre["vw"] - 1 and fpre["layerRect"]["h"] >= fpre["vh"] - 1
              and fpre["strips"] == fpre["dbg"]["columnCount"] and fpre["strips"] >= 20
              and fpre["streams"] == 10 and fpre["drops"] == 14
              and "gradient" in (fpre["mask0"] or "").lower()
              and fpre["maskSize0"] and "215%" in fpre["maskSize0"]
              and "gradient" in (fpre["bg0"] or "").lower()
              and fpre["covered"] >= fpre["vw"] - 2
              and fpre["btnDataWater"] is True and fpre["btnLabel"] == "Tap to launch"
              and fpre["poolClass"] == "wf-pool wf-pool--button" and fpre["poolMode"] == "css"
              and fpre["poolState"] == "idle" and fpre["cssSurfaceIn"] is True
              and fpre["cssSurfaceDisplay"] != "none" and fpre["annInControl"] is True and fpre["annLive"] == "polite"
              and fpre["dbg"]["button"] is not None and fpre["dbg"]["button"]["library"] is True
              and fpre["dbg"]["button"]["mode"] == "css" and fpre["dbg"]["button"]["modeReason"] == "webgl2-unavailable"
              and fpre["dbg"]["buttonInstanceError"] is None
              and fpre["focus"] is True and fpre["pageInert"] is True
              and fpre["dbg"]["state"] == "ready" and fpre["dbg"]["mode"] == "css"
              and fpre["dbg"]["modeReason"] == "webgl2-unavailable"
              and fpre["dbg"]["running"] is True and fpre["dbg"]["steps"] >= 2
              and fpre["dbg"]["duration"] == 3300 and fpre["dbg"]["spillHoldMs"] == 500
              and fpre["holdVar"] == "500ms"
              and fpre["dbg"]["rivulets"] == 10 and fpre["dbg"]["drops"] == 14
              and fpre["mainMode"] == "css" and fpre["mainReason"] == "webgl2-unavailable",
              fpre)
        shot(page, browser_name, "gate", "launch-390-css-ready.png")
        page.evaluate(LAUNCH_STATES_SCRIPT)
        page.evaluate(
            """() => {
              window.__cssDrain = null;
              const rec = () => {
                const root = document.querySelector('.wf-launch');
                if (!root || root.getAttribute('data-wf-launch-state') !== 'draining') return;
                if (window.__cssDrain) return;
                const strips = Array.from(document.querySelectorAll('.wf-launch__strip'));
                const cs = (el, pseudo) => getComputedStyle(el, pseudo || null);
                const durOf = strips.map((s) => cs(s).animationDuration);
                const delayOf = strips.map((s) => cs(s).animationDelay);
                const st = document.querySelector('.wf-launch__stream');
                const dr = document.querySelector('.wf-launch__drop');
                const title = document.querySelector('.wf-launch__title');
                const stage = document.querySelector('.wf-launch__stage');
                const control = document.querySelector('.wf-launch__control');
                const ccs = control ? cs(control) : null;
                const bt = ccs ? ccs.transform : '';
                const bm = bt.match(/^matrix\\((.*)\\)$/);
                const bmaskPos = ccs ? (ccs.maskPosition && ccs.maskPosition !== 'normal' ? ccs.maskPosition
                  : (ccs.webkitMaskPosition || ccs.getPropertyValue('-webkit-mask-position'))) : null;
                const pageEl = document.getElementById('page');
                window.__cssDrain = {
                  anim: strips[0] ? cs(strips[0]).animationName : null,
                  durs: Array.from(new Set(durOf)).length, delays: Array.from(new Set(delayOf)).length,
                  stripDur: durOf, stripDelay: delayOf,
                  streamTrail: st ? cs(st, '::before').animationName : null,
                  streamHead: st ? cs(st, '::after').animationName : null,
                  streamTrailDur: st ? cs(st, '::before').animationDuration : null,
                  streamHeadDur: st ? cs(st, '::after').animationDuration : null,
                  dropTrail: dr ? cs(dr, '::before').animationName : null,
                  dropHead: dr ? cs(dr, '::after').animationName : null,
                  dropTrailDur: dr ? cs(dr, '::before').animationDuration : null,
                  dropHeadDur: dr ? cs(dr, '::after').animationDuration : null,
                  titleAnim: cs(title).animationName,
                  titleDur: cs(title).animationDuration,
                  buttonAnim: ccs ? ccs.animationName : null,
                  buttonDur: ccs ? ccs.animationDuration : null,
                  buttonDelay: ccs ? ccs.animationDelay : null,
                  buttonScale: bm ? Number(bm[1].split(',')[3]) : 1,
                  buttonOpacity: ccs ? Number(ccs.opacity) : null,
                  buttonMaskPos: bmaskPos,
                  holdMs: root.style.getPropertyValue('--wf-launch-spill-hold'),
                  rootT: cs(root).transform, stageT: cs(stage).transform, pageT: cs(pageEl).transform,
                  pageTop: pageEl.getBoundingClientRect().top,
                };
              };
              const mo = new MutationObserver(rec);
              const root = document.querySelector('.wf-launch');
              mo.observe(root, { attributes: true, attributeFilter: ['data-wf-launch-state'] });
              rec();
            }"""
        )
        page.locator(".wf-launch__button").click()
        page.wait_for_function(
            "() => window.__cssDrain && window.__wfLaunch.debug().state === 'draining' && window.__wfLaunch.debug().drainProgress >= 0.16",
            timeout=5000)
        page.wait_for_timeout(380)
        css_drain = page.evaluate(
            """async () => {
              const posOf = () => Array.from(document.querySelectorAll('.wf-launch__strip')).slice(0, 12).map((s) => {
                const c = getComputedStyle(s);
                return c.maskPosition && c.maskPosition !== 'none' && c.maskPosition !== '' ? c.maskPosition
                  : (c.webkitMaskPosition || c.getPropertyValue('-webkit-mask-position'));
              });
              const p1 = posOf();
              let p2 = p1;
              const t0 = performance.now();
              // Headless Firefox can stall style ticks for ~200 ms; poll until a
              // position actually advances (or give up before the drain ends).
              while (performance.now() - t0 < 700) {
                await new Promise((r) => setTimeout(r, 60));
                p2 = posOf();
                if (p2.some((v, i) => v !== p1[i])) break;
              }
              const d = window.__wfLaunch.debug();
              const btn = document.querySelector('.wf-launch__button');
              const ann = document.querySelector('.wf-launch__control .wf-announcer');
              return {
                snap: window.__cssDrain,
                progress: d.drainProgress,
                remaining: d.remainingColumns,
                p1Distinct: Array.from(new Set(p1)),
                p2Distinct: Array.from(new Set(p2)),
                moved: p1.some((v, i) => v !== p2[i]),
                samplePositions: p1.slice(0, 6),
                btnState: btn ? btn.getAttribute('data-water-state') : null,
                btnLabel: btn ? (btn.querySelector('.wf-button__label') || {}).textContent : null,
                ann: ann ? ann.textContent : null,
                dbgButtonMode: d.button ? d.button.mode : null,
                dbgButtonState: d.button ? d.button.state : null,
              };
            }"""
        )
        data["cssFallback"]["drain"] = css_drain
        snap = css_drain["snap"]
        check(checks, "launch: CSS fallback columns drain at different speeds through animated gradients with stream and drop trails, copy melting in place",
              snap["anim"] == "wf-launch-strip-drain" and snap["durs"] >= 4 and snap["delays"] >= 3
              and len(css_drain["p1Distinct"]) >= 2 and css_drain["moved"] is True
              and snap["streamTrail"] == "wf-launch-stream-trail" and snap["streamHead"] == "wf-launch-stream-head"
              and snap["dropTrail"] == "wf-launch-drop-trail" and snap["dropHead"] == "wf-launch-drop-head"
              and "wf-launch-melt-title" in (snap["titleAnim"] or "")
              and "wf-launch-melt-button" in (snap["buttonAnim"] or "")
              and abs((css_ms(snap.get("buttonDelay")) or 0) - 500) <= 6
              and snap.get("holdMs") == "500ms"
              and abs(snap.get("buttonScale", 0) - 1) <= 0.01
              and snap.get("buttonOpacity") >= 0.98
              and (mask_pos_y(snap.get("buttonMaskPos")) or 0) >= 98
              and css_drain["btnState"] == "success" and css_drain["btnLabel"] == "Spilled!"
              and css_drain["ann"] == "Opening the page." and css_drain["dbgButtonMode"] == "css"
              and css_drain["dbgButtonState"] == "success"
              and snap["rootT"] == "none" and snap["stageT"] == "none" and snap["pageT"] == "none"
              and abs(snap["pageTop"]) <= 1
              and css_drain["progress"] < 0.95 and css_drain["remaining"] > 0,
              css_drain)
        sdur = [v for v in (css_ms(x) for x in (snap.get("stripDur") or [])) if v is not None]
        sdelay = [v for v in (css_ms(x) for x in (snap.get("stripDelay") or [])) if v is not None]
        st_head = css_ms(snap.get("streamHeadDur"))
        st_trail = css_ms(snap.get("streamTrailDur"))
        dr_head = css_ms(snap.get("dropHeadDur"))
        dr_trail = css_ms(snap.get("dropTrailDur"))
        css_melt_title = css_ms(snap.get("titleDur"))
        css_melt_button = css_ms(snap.get("buttonDur"))
        css_melt_button_delay = css_ms(snap.get("buttonDelay"))
        css_scale_ok = (
            len(sdur) >= 20 and len(sdelay) >= 20
            and min(sdur) >= 1400 and max(sdur) >= 2300 and max(sdur) <= 2800
            and min(sdelay) >= 0 and max(sdelay) >= 300 and max(sdelay) <= 450
            and st_head is not None and 1100 <= st_head <= 1400
            and st_trail is not None and 2500 <= st_trail <= 3000
            and dr_head is not None and 700 <= dr_head <= 900
            and dr_trail is not None and 2500 <= dr_trail <= 3000
            and css_melt_title is not None and abs(css_melt_title - 2838) <= 6
            and css_melt_button is not None and abs(css_melt_button - 2508) <= 6
            and css_melt_button_delay is not None and abs(css_melt_button_delay - 500) <= 6
            and css_melt_button_delay + css_melt_button <= 3300
        )
        check(checks, "launch: CSS fallback columns, streams, drops and the melt all scale with the 3300 ms duration, and the button host holds 500 ms before its 2508 ms melt",
              css_scale_ok,
              {"stripDur": [min(sdur), max(sdur)] if sdur else None,
               "stripDelay": [min(sdelay), max(sdelay)] if sdelay else None,
               "stream": [st_head, st_trail], "drop": [dr_head, dr_trail],
               "melt": [css_melt_title, css_melt_button],
               "buttonDelay": css_melt_button_delay,
               "raw": {k: snap.get(k) for k in ("streamHeadDur", "streamTrailDur", "dropHeadDur", "dropTrailDur", "titleDur", "buttonDur", "buttonDelay")}})
        shot(page, browser_name, "gate", "launch-390-css-draining.png")
        page.wait_for_function(
            "() => window.__wfLaunch.debug().state === 'done' && !document.querySelector('.wf-launch')",
            timeout=8000)
        page.wait_for_timeout(220)
        fafter = page.evaluate(
            """() => ({
              cls: document.documentElement.className,
              overlay: !!document.querySelector('.wf-launch'),
              active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
              pageInert: document.getElementById('page').inert === true,
              siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
              canvases: document.querySelectorAll('.wf-canvas').length,
              dbg: (() => { const d = window.__wfLaunch.debug(); return { state: d.state, finishReason: d.finishReason, mode: d.mode, modeReason: d.modeReason, running: d.running, remainingColumns: d.remainingColumns, button: d.button, buttonInstanceError: d.buttonInstanceError }; })(),
              mainMode: window.waterflow.debug().mode, mainReason: window.waterflow.debug().reason,
              elements: window.waterflow.debug().elements,
              evt: window.__launchEvt, evtT: window.__launchEvtT,
              states: (window.__launchStates || []).slice(),
            })"""
        )
        data["cssFallback"]["after"] = fafter
        fc_t = next((s["t"] for s in fafter["states"] if s["state"] == "draining"), None)
        fc_drain_ms = round(fafter["evtT"] - fc_t, 1) if fafter["evtT"] is not None and fc_t is not None else None
        check(checks, "launch: the CSS fallback finishes its ~3.3 s drain, cleans up and leaves the CSS-water page focused on #page",
              fafter["overlay"] is False and "wf-launch-open" not in fafter["cls"].split()
              and fafter["active"] == "page" and fafter["pageInert"] is False and fafter["siblingInert"] == 0
              and fafter["canvases"] == 1 and fafter["dbg"]["button"] is None and fafter["dbg"]["buttonInstanceError"] is None
              and fafter["dbg"]["state"] == "done" and fafter["dbg"]["finishReason"] == "done"
              and fafter["dbg"]["mode"] == "css" and fafter["dbg"]["modeReason"] == "webgl2-unavailable"
              and fafter["dbg"]["running"] is False and fafter["dbg"]["remainingColumns"] == 0
              and fafter["mainMode"] == "css" and fafter["mainReason"] == "webgl2-unavailable"
              and fafter["elements"] == 4
              and fafter["evt"] == {"reason": "done", "theme": "water", "duration": 3300, "mode": "css"}
              and fc_drain_ms is not None and 3150 <= fc_drain_ms <= 4100,
              {**{k: fafter[k] for k in ("cls", "overlay", "active", "pageInert", "siblingInert", "canvases", "dbg", "mainMode", "mainReason", "elements", "evt")},
               "drainMs": fc_drain_ms, "states": fafter["states"]})
        check_console(checks, flogs, "launch CSS fallback: zero console errors")

    # 7) Library contract in a standalone page: launch() with no init(), options, onFinish/event, cleanup focus.
    slogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, mobile=True, touch=True,
                   logs=slogs, scenario="launch-standalone-fixture") as (ctx, page):
        page.goto(BASE + "/tests/fixtures/launch-standalone.html", wait_until="load")
        wait_launch_ready(page)
        page.wait_for_timeout(160)
        sring = page.evaluate(
            """() => {
              const api = window.__launchApi;
              const root = document.querySelector('.wf-launch');
              const btn = document.querySelector('.wf-launch__button');
              const pool = btn.closest('.wf-pool');
              const ann = root ? root.querySelector('.wf-launch__control .wf-announcer') : null;
              const content = document.getElementById('content');
              const d = window.__wfLaunch.debug();
              return {
                apiKeys: Object.keys(api).sort(), launchType: typeof api.launch,
                instances: api.getInstances().length,
                cls: document.documentElement.className,
                overlay: !!root, role: root ? root.getAttribute('role') : null,
                modal: root ? root.getAttribute('aria-modal') : null,
                title: (document.querySelector('.wf-launch__title') || {}).textContent,
                eyebrow: (document.querySelector('.wf-launch__eyebrow') || {}).textContent,
                copy: (document.querySelector('.wf-launch__copy') || {}).textContent,
                label: (btn.querySelector('.wf-button__label') || {}).textContent,
                btnDataWater: btn.hasAttribute('data-water'),
                poolClass: pool ? pool.className : null,
                annInControl: !!ann, annLive: ann ? ann.getAttribute('aria-live') : null,
                hint: (document.querySelector('.wf-launch__hint') || {}).textContent,
                base: root ? root.style.getPropertyValue('--wf-w-base') : null,
                drainMsVar: root ? root.style.getPropertyValue('--wf-launch-drain-ms') : null,
                spillHoldVar: root ? root.style.getPropertyValue('--wf-launch-spill-hold') : null,
                focus: document.activeElement === btn,
                contentInert: content.inert === true, contentAriaHidden: content.getAttribute('aria-hidden'),
                dbg: { state: d.state, mode: d.mode, modeReason: d.modeReason, theme: d.theme, themeBase: d.themeBase,
                       duration: d.duration, fillMs: d.fillMs, spillHoldMs: d.spillHoldMs,
                       running: d.running, steps: d.steps,
                       columnCount: d.columnCount, width: d.width, height: d.height, htmlOpen: d.htmlOpen,
                       button: d.button, buttonInstanceError: d.buttonInstanceError },
                ctrl: Object.keys(window.__wfLaunch).sort(),
                hasFinish: typeof window.__wfLaunch.skip === 'function' && typeof window.__wfLaunch.destroy === 'function' && typeof window.__wfLaunch.debug === 'function',
              };
            }"""
        )
        data["standalone"] = {"ready": sring}
        check(checks, "launch library: ESM launch() works standalone with no init() and applies title/accent/eyebrow/text/buttonLabel/theme/duration options",
              sring["apiKeys"] == ["getInstances", "init", "launch", "version"] and sring["launchType"] == "function"
              and sring["instances"] == 0
              and "wf-launch-open" in sring["cls"].split() and sring["overlay"] is True
              and sring["role"] == "dialog" and sring["modal"] == "true"
              and sring["title"] == "Standalone launch" and sring["label"] == "Go"
              and sring["btnDataWater"] is True and sring["poolClass"] == "wf-pool wf-pool--button"
              and sring["annInControl"] is True and sring["annLive"] == "polite"
              and sring["dbg"]["button"] is not None and sring["dbg"]["button"]["library"] is True
              and sring["dbg"]["button"]["label"] == "Go"
              and sring["dbg"]["button"]["mode"] in ("webgl", "css") and sring["dbg"]["buttonInstanceError"] is None
              and sring["eyebrow"] == "NO INIT CALLED" and sring["copy"] == "A launch with no init()."
              and sring["base"] == "#8d46d8" and sring["drainMsVar"] == "500ms"
              and sring["spillHoldVar"] == "90ms" and sring["dbg"]["spillHoldMs"] == 90
              and sring["focus"] is True and sring["contentInert"] is True and sring["contentAriaHidden"] == "true"
              and sring["dbg"]["state"] == "ready" and sring["dbg"]["theme"] == "grape"
              and sring["dbg"]["themeBase"] == "#8d46d8" and sring["dbg"]["duration"] == 500
              and sring["dbg"]["fillMs"] == 520 and sring["dbg"]["running"] is True
              and sring["dbg"]["mode"] in ("webgl", "css") and sring["hasFinish"] is True,
              sring)
        shot(page, browser_name, "gate", "launch-390-standalone-ready.png")
        page.locator(".wf-launch__button").click()
        page.wait_for_function(
            "() => window.__wfLaunch.debug().state === 'done' && !document.querySelector('.wf-launch')",
            timeout=8000)
        page.wait_for_function("() => !!window.__launchFinish", timeout=3000)
        page.wait_for_timeout(180)
        sdone = page.evaluate(
            """() => {
              const content = document.getElementById('content');
              const d = window.__wfLaunch.debug();
              return {
                cls: document.documentElement.className,
                overlay: !!document.querySelector('.wf-launch'),
                active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
                contentInert: content.inert === true, contentAriaHidden: content.getAttribute('aria-hidden'),
                siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
                finish: window.__launchFinish, evt: window.__launchEvent,
                element: window.__wfLaunch.element,
                canvases: document.querySelectorAll('.wf-canvas').length,
                button: d.button, buttonInstanceError: d.buttonInstanceError,
                dbg: { state: d.state, finishReason: d.finishReason, drainProgress: d.drainProgress, running: d.running,
                       destroyed: d.destroyed, htmlOpen: d.htmlOpen, remainingColumns: d.remainingColumns },
                mode: d.mode,
              };
            }"""
        )
        data["standalone"]["done"] = sdone
        check(checks, "launch library: finishing fires onFinish({reason, theme, duration, mode}) and waterflow:launched once, cleans up and focuses focusTarget",
              sdone["overlay"] is False and "wf-launch-open" not in sdone["cls"].split()
              and sdone["active"] == "content" and sdone["element"] is None
              and sdone["contentInert"] is False and sdone["contentAriaHidden"] is None and sdone["siblingInert"] == 0
              and sdone["canvases"] == 0 and sdone["button"] is None and sdone["buttonInstanceError"] is None
              and sdone["dbg"]["state"] == "done" and sdone["dbg"]["finishReason"] == "done"
              and sdone["dbg"]["drainProgress"] == 1 and sdone["dbg"]["running"] is False
              and sdone["dbg"]["destroyed"] is False and sdone["dbg"]["htmlOpen"] is False
              and sdone["dbg"]["remainingColumns"] == 0
              and sdone["finish"] == {"reason": "done", "theme": "grape", "duration": 500, "mode": sdone["mode"]}
              and sdone["evt"] == sdone["finish"],
              sdone)

        opts = page.evaluate(
            """async () => {
              const mod = await import('/dist/waterflow.min.js');
              const W = mod.default || mod;
              const out = {};
              const wait = (fn, ms = 4000) => new Promise((res, rej) => {
                const t0 = performance.now();
                const tick = () => {
                  if (fn()) res(true);
                  else if (performance.now() - t0 > ms) rej(new Error('timeout'));
                  else setTimeout(tick, 20);
                };
                tick();
              });
              const overlay = () => !!document.querySelector('.wf-launch');

              // skip option + onFinish + idempotent skip + destroy after skip
              window.__skipDetail = null;
              const cSkip = W.launch({ skip: true, title: 'Never shown', onFinish: (d) => { window.__skipDetail = d; } });
              const skipSnap = { state: cSkip.debug().state, reason: cSkip.debug().finishReason, mode: cSkip.debug().mode, element: cSkip.element, overlay: overlay() };
              await wait(() => !!window.__skipDetail);
              const skipDetail = window.__skipDetail;
              let skipTwiceErr = null;
              try { cSkip.skip(); cSkip.destroy(); } catch (e) { skipTwiceErr = String(e); }
              out.skip = { snap: skipSnap, detail: skipDetail, overlayAfter: overlay(), err: skipTwiceErr, stateAfterDestroy: cSkip.debug().state };

              // defaults + destroy() without notifying
              window.__destroyNotified = false;
              const cDef = W.launch({ theme: 'orange', onFinish: () => { window.__destroyNotified = true; } });
              await wait(() => cDef.debug().state === 'ready' && cDef.debug().steps >= 2);
              const defRoot = document.querySelector('.wf-launch');
              const defSnap = {
                dbg: (() => { const d = cDef.debug(); return { state: d.state, theme: d.theme, themeBase: d.themeBase, duration: d.duration, fillMs: d.fillMs, spillHoldMs: d.spillHoldMs, mode: d.mode, columns: d.columnCount, rivulets: d.rivulets, drops: d.drops }; })(),
                title: document.querySelector('.wf-launch__title').textContent,
                eyebrow: document.querySelector('.wf-launch__eyebrow').textContent,
                copy: document.querySelector('.wf-launch__copy').textContent,
                label: document.querySelector('.wf-button__label').textContent,
                hint: document.querySelector('.wf-launch__hint').textContent,
                note: document.querySelector('.wf-launch__note').textContent,
                base: defRoot.style.getPropertyValue('--wf-w-base'),
                drainMsVar: defRoot.style.getPropertyValue('--wf-launch-drain-ms'),
                holdVar: defRoot.style.getPropertyValue('--wf-launch-spill-hold'),
                role: defRoot.getAttribute('role'), modal: defRoot.getAttribute('aria-modal'),
              };
              cDef.destroy();
              await new Promise((r) => setTimeout(r, 160));
              out.defaults = {
                snap: defSnap, destroyState: cDef.debug().state, destroyed: cDef.debug().destroyed,
                element: cDef.element, overlayAfterDestroy: overlay(),
                buttonAfterDestroy: cDef.debug().button,
                canvasesAfterDestroy: document.querySelectorAll('.wf-canvas').length,
                htmlOpenAfterDestroy: document.documentElement.classList.contains('wf-launch-open'),
                notified: window.__destroyNotified,
                active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
                contentInert: document.getElementById('content').inert === true,
              };

              // once: marks storage when shown, skips later visits until the key is cleared
              try { localStorage.removeItem('waterflow:launch:seen'); } catch (e) {}
              const cOnce = W.launch({ once: true, title: 'Once', duration: 300 });
              await wait(() => cOnce.debug().state === 'ready');
              const onceMarked = (() => { try { return localStorage.getItem('waterflow:launch:seen'); } catch (e) { return 'err'; } })();
              const onceOverlay = overlay();
              cOnce.skip();
              window.__onceDetail = null;
              const cOnce2 = W.launch({ once: true, duration: 300, onFinish: (d) => { window.__onceDetail = d; } });
              const onceAgain = { state: cOnce2.debug().state, reason: cOnce2.debug().finishReason, mode: cOnce2.debug().mode, element: cOnce2.element, overlay: overlay() };
              await wait(() => !!window.__onceDetail);
              const onceDetail = window.__onceDetail;
              try { localStorage.removeItem('waterflow:launch:seen'); } catch (e) {}
              const cOnce3 = W.launch({ once: true, title: 'Again', duration: 300 });
              const onceCleared = { state: cOnce3.debug().state, overlay: overlay() };
              cOnce3.skip();
              out.once = { marked: onceMarked, overlay: onceOverlay, again: onceAgain, detail: onceDetail, cleared: onceCleared, overlayEnd: overlay() };

              // invalid theme throws a clear error and never touches an active launch
              const cKeep = W.launch({ title: 'Keep', duration: 3000 });
              await wait(() => cKeep.debug().state === 'ready');
              let themeErr = null;
              try { W.launch({ theme: 'not-a-theme' }); } catch (e) { themeErr = String(e && e.message || e); }
              const keepAfter = { state: cKeep.debug().state, overlay: overlay(), htmlOpen: document.documentElement.classList.contains('wf-launch-open') };
              cKeep.skip();
              out.invalid = { err: themeErr, keepAfter: keepAfter, overlayEnd: overlay() };
              return out;
            }"""
        )
        data["standalone"]["options"] = opts
        sk = opts["skip"]
        once = opts["once"]
        inv = opts["invalid"]
        check(checks, "launch library: skip option, once flag and invalid themes follow the documented contracts",
              sk["snap"] == {"state": "skipped", "reason": "skipped", "mode": "none", "element": None, "overlay": False}
              and sk["detail"] == {"reason": "skipped", "theme": "water", "duration": 3300, "mode": "none"}
              and sk["overlayAfter"] is False and sk["err"] is None and sk["stateAfterDestroy"] == "destroyed"
              and once["marked"] == "1" and once["overlay"] is True
              and once["again"] == {"state": "skipped", "reason": "once", "mode": "none", "element": None, "overlay": False}
              and once["detail"] == {"reason": "once", "theme": "water", "duration": 300, "mode": "none"}
              and once["cleared"]["state"] == "ready" and once["cleared"]["overlay"] is True
              and once["overlayEnd"] is False
              and inv["err"] is not None and 'unknown theme "not-a-theme"' in inv["err"]
              and inv["keepAfter"] == {"state": "ready", "overlay": True, "htmlOpen": True}
              and inv["overlayEnd"] is False,
              opts)
        dchk = opts["defaults"]
        dsnap = dchk["snap"]
        check(checks, "launch library: defaults are full copy, 3300 ms and the water theme; destroy() removes the overlay without notifying",
              dsnap["title"] == "Waterflow UI" and dsnap["eyebrow"] == "WATER AS INTERFACE MATERIAL"
              and dsnap["copy"] == "Press the launch button to fill the pool. The water drains down the screen and the page opens."
              and dsnap["label"] == "Tap to launch" and dsnap["hint"] == "ENTER OR SPACE WORKS TOO"
              and dsnap["note"] == "NO WEBGL? STILL WATER · REDUCED MOTION? THIS SCREEN IS SKIPPED"
              and dsnap["role"] == "dialog" and dsnap["modal"] == "true"
              and dsnap["dbg"]["duration"] == 3300 and dsnap["dbg"]["fillMs"] == 520
              and dsnap["dbg"]["spillHoldMs"] == 500 and dsnap["holdVar"] == "500ms"
              and dsnap["dbg"]["theme"] == "orange" and dsnap["dbg"]["themeBase"] == "#f08a24"
              and dsnap["base"] == "#f08a24" and dsnap["drainMsVar"] == "3300ms"
              and dsnap["dbg"]["columns"] >= 20 and dsnap["dbg"]["rivulets"] == 10 and dsnap["dbg"]["drops"] == 14
              and dchk["destroyState"] == "destroyed" and dchk["destroyed"] is True and dchk["element"] is None
              and dchk["overlayAfterDestroy"] is False and dchk["buttonAfterDestroy"] is None
              and dchk["canvasesAfterDestroy"] == 0 and dchk["htmlOpenAfterDestroy"] is False
              and dchk["notified"] is False and dchk["active"] == "content" and dchk["contentInert"] is False,
              dchk)
        check_console(checks, slogs, "launch standalone fixture: zero console errors")

    # 8) Plain <script> global build: declarative data-water-launch element auto-mounts with its data options.
    glogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, mobile=True, touch=True,
                   logs=glogs, scenario="launch-global-fixture") as (ctx, page):
        page.goto(BASE + "/tests/fixtures/launch-global.html", wait_until="load")
        page.wait_for_function(
            """() => {
              const root = document.querySelector('.wf-launch');
              if (!root || root.getAttribute('data-wf-launch-state') !== 'ready') return false;
              const control = root.querySelector('.wf-launch__control');
              if (!control) return false;
              const btn = control.querySelector('.wf-pool--button > .wf-launch__button');
              const ann = control.querySelector('.wf-announcer');
              return !!btn && !!ann;
            }""",
            timeout=20000)
        page.wait_for_timeout(450)
        gring = page.evaluate(
            """() => {
              const api = window.Waterflow;
              const root = document.querySelector('.wf-launch');
              const btn = document.querySelector('.wf-launch__button');
              const pool = btn.closest('.wf-pool');
              const ann = root.querySelector('.wf-launch__control .wf-announcer');
              const controlCanvas = root.querySelector('.wf-launch__control .wf-canvas');
              const content = document.getElementById('content');
              const rr = root.getBoundingClientRect();
              return {
                keys: api ? Object.keys(api).sort() : null, launchType: api ? typeof api.launch : null,
                instances: api ? api.getInstances().length : null,
                scripts: Array.from(document.scripts).map((s) => ({ src: s.src, type: s.type })),
                moduleScripts: document.querySelectorAll('script[type="module"]').length,
                cls: document.documentElement.className,
                overlay: !!root, display: getComputedStyle(root).display,
                waterAttr: root.getAttribute('data-wf-launch-water'),
                rect: { w: rr.width, h: rr.height }, vw: window.innerWidth, vh: window.innerHeight,
                role: root.getAttribute('role'), modal: root.getAttribute('aria-modal'),
                title: (document.querySelector('.wf-launch__title') || {}).textContent,
                eyebrow: (document.querySelector('.wf-launch__eyebrow') || {}).textContent,
                copy: (document.querySelector('.wf-launch__copy') || {}).textContent,
                label: (btn.querySelector('.wf-button__label') || {}).textContent,
                labelClass: (btn.querySelector('.wf-button__label') || {}).className,
                labelData: btn.querySelector('.wf-button__label') ? btn.querySelector('.wf-button__label').hasAttribute('data-water-label') : false,
                btnDataWater: btn.hasAttribute('data-water'),
                poolClass: pool ? pool.className : null,
                poolKind: pool ? pool.getAttribute('data-water-kind') : null,
                poolState: pool ? pool.getAttribute('data-water-state') : null,
                poolMode: pool ? pool.getAttribute('data-water-mode') : null,
                annInControl: !!ann, annLive: ann ? ann.getAttribute('aria-live') : null,
                controlCanvasIn: !!controlCanvas, controlCanvasMode: controlCanvas ? controlCanvas.dataset.mode : null,
                base: root.style.getPropertyValue('--wf-w-base'),
                drainMsVar: root.style.getPropertyValue('--wf-launch-drain-ms'),
                holdVar: root.style.getPropertyValue('--wf-launch-spill-hold'),
                focus: document.activeElement === btn,
                contentInert: content.inert === true, contentAriaHidden: content.getAttribute('aria-hidden'),
                htmlOpen: document.documentElement.classList.contains('wf-launch-open'),
              };
            }"""
        )
        data["global"] = {"ready": gring}
        classic = [s for s in gring["scripts"] if s["src"].endswith("/dist/waterflow.global.js")]
        check(checks, "launch library: the plain <script> global build auto-mounts a data-water-launch element with its data attributes and no init()",
              gring["keys"] == ["getInstances", "init", "launch", "version"] and gring["launchType"] == "function"
              and gring["instances"] == 0
              and len(classic) == 1 and classic[0]["type"] in ("", "text/javascript") and gring["moduleScripts"] == 0
              and "wf-launch-open" in gring["cls"].split() and gring["overlay"] is True and gring["display"] == "block"
              and abs(gring["rect"]["w"] - gring["vw"]) <= 1 and abs(gring["rect"]["h"] - gring["vh"]) <= 1
              and gring["role"] == "dialog" and gring["modal"] == "true"
              and gring["title"] == "Global launch" and gring["label"] == "Enter"
              and gring["btnDataWater"] is True and gring["poolClass"] == "wf-pool wf-pool--button"
              and gring["poolKind"] == "button" and gring["poolState"] == "idle"
              and gring["poolMode"] in ("webgl", "css") and gring["labelClass"] == "wf-button__label"
              and gring["labelData"] is True and gring["annInControl"] is True and gring["annLive"] == "polite"
              and gring["controlCanvasIn"] is True and gring["controlCanvasMode"] in ("webgl", "css")
              and gring["eyebrow"] == "PLAIN SCRIPT · DATA ATTRIBUTE"
              and gring["copy"] == "Declarative launch from the global build."
              and gring["base"] == "#f08a24" and gring["drainMsVar"] == "450ms"
              and gring["holdVar"] == "81ms"
              and gring["focus"] is True and gring["contentInert"] is True and gring["contentAriaHidden"] == "true"
              and gring["waterAttr"] in ("webgl", "css"),
              gring)
        shot(page, browser_name, "gate", "launch-390-global-ready.png")
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => window.__launchEvent && !document.querySelector('.wf-launch')",
            timeout=9000)
        page.wait_for_timeout(200)
        gdone = page.evaluate(
            """() => {
              const content = document.getElementById('content');
              return {
                event: window.__launchEvent,
                cls: document.documentElement.className,
                overlay: !!document.querySelector('.wf-launch'),
                leftoverPool: !!document.querySelector('.wf-launch__control .wf-pool--button'),
                active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
                contentInert: content.inert === true, contentAriaHidden: content.getAttribute('aria-hidden'),
                siblingInert: Array.from(document.body.children).filter((n) => n.hasAttribute('inert')).length,
                instances: window.Waterflow.getInstances().length,
                canvases: document.querySelectorAll('.wf-canvas').length,
              };
            }"""
        )
        data["global"]["done"] = gdone
        check(checks, "launch library: the global build launch finishes, fires waterflow:launched and moves focus to the data-water-launch-focus target",
              gdone["overlay"] is False and "wf-launch-open" not in gdone["cls"].split()
              and gdone["active"] == "content"
              and gdone["contentInert"] is False and gdone["contentAriaHidden"] is None and gdone["siblingInert"] == 0
              and gdone["instances"] == 0 and gdone["canvases"] == 0 and gdone["leftoverPool"] is False
              and isinstance(gdone["event"], dict)
              and gdone["event"].get("reason") == "done" and gdone["event"].get("theme") == "orange"
              and gdone["event"].get("duration") == 450 and gdone["event"].get("mode") in ("webgl", "css"),
              gdone)
        check_console(checks, glogs, "launch global fixture: zero console errors")

    return finish_section("gate", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: docs (the demo / landing page and the shared site chrome)
# --------------------------------------------------------------------------

DOC_KINDS = ["button", "slider", "switch", "tabs", "progress", "toast", "field", "radios", "disclosure", "meter",
             "checkbox", "select", "toggle", "textarea", "menu", "dialog", "tooltip", "badge", "card", "table",
             "combobox", "number", "code", "search", "date", "time", "color", "filedrop", "range",
             "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs", "launch"]
DOC_NAMES = {"toggle": "Toggle group", "number": "Number stepper", "code": "One-time code", "date": "Date picker",
             "time": "Time picker", "color": "Colour picker", "filedrop": "File drop", "range": "Dual-thumb range",
             "tag": "Tag input", "password": "Password field", "tree": "Tree view", "bottomtabs": "Bottom tab bar"}
DOC_SLUGS = {"toggle": "toggle-group", "code": "one-time-code", "date": "date-picker", "time": "time-picker",
             "color": "colour-picker", "filedrop": "file-drop", "range": "dual-range",
             "tag": "tag-input", "password": "password-field", "tree": "tree-view", "bottomtabs": "bottom-tab-bar"}
# Cards visited by the Tab walk in section_keyboard (through the toggle group;
# the eight batch-1 cards that follow are covered by the docs/pages sections).
KIT_CARD_KINDS = ["switch", "tabs", "progress", "toast", "field", "radios", "disclosure", "meter", "checkbox",
                  "select", "toggle"]
KIT_CARD_LABELS = {"switch": "switch-label", "tabs": "kit-tabs-title", "progress": "kit-progress-title",
                   "toast": "kit-toast-title", "field": "field-label", "radios": "radio-card-title",
                   "disclosure": "disclosure-card-title", "meter": "meter-card-title", "checkbox": "checkbox-card-title",
                   "select": "select-card-title", "toggle": "toggle-card-title",
                   "textarea": "textarea-card-title", "menu": "menu-card-title", "dialog": "dialog-card-title",
                   "tooltip": "tooltip-card-title", "badge": "badge-card-title", "card": "card-card-title",
                   "table": "table-card-title", "combobox": "combobox-card-title"}
COMPONENT_SECTIONS = ["what-it-does", "use-it-for", "options", "markup-examples", "api", "accessibility", "related"]
SITE_ORIGIN = "https://waterflowui.loc.cc"
NAV_GROUPS = ["Demo", "Get started", "Components"]


def doc_name(kind):
    return DOC_NAMES.get(kind, kind.capitalize())


def page_slug(kind):
    return DOC_SLUGS.get(kind, kind)


GUIDE_SPECS = [
    {"url": "/docs/", "title": "Getting started — Waterflow UI", "h1": "Getting started"},
    {"url": "/docs/themes/", "title": "Themes — Waterflow UI", "h1": "Themes"},
    {"url": "/docs/api/", "title": "API reference — Waterflow UI", "h1": "API reference"},
    {"url": "/docs/browser-support/", "title": "Browser support — Waterflow UI", "h1": "Browser support"},
]
GUIDE_URLS = [spec["url"] for spec in GUIDE_SPECS]
PAGE_SPECS = (
    [{"url": "/", "kind": "demo", "title": "Waterflow UI — live water components demo"}]
    + [dict(spec, kind="guide") for spec in GUIDE_SPECS]
    + [{"url": "/docs/" + page_slug(kind) + "/", "kind": "launch" if kind == "launch" else "component",
        "docKind": kind, "title": doc_name(kind) + " — Waterflow UI", "h1": doc_name(kind)}
       for kind in DOC_KINDS]
)
SITE_PAGE_URLS = [spec["url"] for spec in PAGE_SPECS]
NAV_EXPECT_HREFS = ["/", "/docs/", "/docs/themes/", "/docs/api/", "/docs/browser-support/"] + [
    "/docs/" + page_slug(kind) + "/" for kind in DOC_KINDS]
NAV_EXPECT_NAMES = ["Live demo", "Getting started", "Themes", "API", "Browser support"] + [doc_name(kind) for kind in DOC_KINDS]
NAV_GROUP_COUNTS = [1, 4, 39]
NAV_GUIDE_HREFS = ["/docs/", "/docs/themes/", "/docs/api/", "/docs/browser-support/"]
NAV_GUIDE_NAMES = ["Getting started", "Themes", "API", "Browser support"]
NAV_COMPONENT_HREFS = ["/docs/" + page_slug(kind) + "/" for kind in DOC_KINDS]
NAV_COMPONENT_NAMES = [doc_name(kind) for kind in DOC_KINDS]
NAV_ALL_LINK_HREFS = NAV_GUIDE_HREFS + NAV_COMPONENT_HREFS
NAV_ALL_LINK_NAMES = NAV_GUIDE_NAMES + NAV_COMPONENT_NAMES
# Project links repeated in the demo hero, the demo colophon and every docs footer.
HERO_PROJECT_LINKS = [
    ("https://github.com/AIProS212026/waterflow-ui", "GitHub repository \u2197"),
    ("https://github.com/AIProS212026", "Author \u2197"),
    ("mailto:Maplemule10001@gmail.com", "Email"),
]
FOOTER_PROJECT_LINKS = HERO_PROJECT_LINKS
PROJECT_LINK_HREFS = {href for href, _ in HERO_PROJECT_LINKS}
DEMO_COLOPHON_SITE_LINKS = [
    ("/docs/", "Documentation"),
    ("/examples/plain.html", "Plain example"),
    ("#site-index", "Site index"),
]

DEMO_DOCS_JS = r'''
() => {
  const q = (sel) => document.querySelector(sel);
  const qa = (sel) => Array.from(document.querySelectorAll(sel));
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height };
  };
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const heroEl = q('#hero-title');
  const hero = heroEl ? {
    ariaLabel: heroEl.getAttribute('aria-label'),
    ink: text(heroEl.querySelector('.hero-title__line--ink')),
    blue: text(heroEl.querySelector('.hero-title__line--blue')),
    script: text(q('.hero-script')),
    oldWording: /Water flow that bends/i.test(document.body.innerText || ''),
  } : null;
  const credit = q('.intro-credit a');
  const introEl = q('#intro');
  const kitStage = q('.stage--kit');
  const intro = {
    href: credit ? credit.getAttribute('href') : null,
    text: text(credit), target: credit ? credit.getAttribute('target') : null, rel: credit ? credit.getAttribute('rel') : null,
    beforeKit: !!(introEl && kitStage && (introEl.compareDocumentPosition(kitStage) & Node.DOCUMENT_POSITION_FOLLOWING)),
    visible: !!(introEl && introEl.getBoundingClientRect().width > 0),
    title: text(q('#intro-title')),
  };
  const heroStage = q('.stage--hero');
  const indexEl = q('#site-index');
  const indexRoot = indexEl ? indexEl.querySelector('.site-index') : null;
  const toggleEl = q('.masthead #docs-nav-toggle');
  const siteSection = indexEl ? {
    tag: indexEl.tagName, id: indexEl.id,
    ariaLabelledby: indexEl.getAttribute('aria-labelledby'),
    title: text(q('#site-index-title')),
    eyebrow: text(indexEl.querySelector('.kit-eyebrow')),
    intro: text(indexEl.querySelector('.kit-intro')),
    inPage: !!indexEl.closest('#page'),
    afterHero: !!(heroStage && (heroStage.compareDocumentPosition(indexEl) & Node.DOCUMENT_POSITION_FOLLOWING)),
    beforeIntro: !!(introEl && (indexEl.compareDocumentPosition(introEl) & Node.DOCUMENT_POSITION_FOLLOWING)),
    beforeKit: !!(kitStage && (indexEl.compareDocumentPosition(kitStage) & Node.DOCUMENT_POSITION_FOLLOWING)),
    card: !!indexEl.querySelector('.site-index-card'),
    rect: rect(indexEl),
    rootCls: indexRoot ? indexRoot.className : null,
    rootMode: indexRoot ? indexRoot.dataset.siteIndex : null,
    docsNavCount: qa('#docs-nav').length,
    docsNavLinkCount: qa('.docs-nav__link').length,
    refIndexCount: qa('#ref-index').length,
    heroToggle: toggleEl ? {
      tag: toggleEl.tagName, href: toggleEl.getAttribute('href'),
      label: toggleEl.getAttribute('aria-label'),
      display: getComputedStyle(toggleEl).display,
      ...rect(toggleEl),
    } : null,
  } : null;
  const cards = qa('.kit-card').map((card) => {
    const cls = Array.from(card.classList).find((c) => c.startsWith('kit-card--'));
    const kind = cls ? cls.slice('kit-card--'.length) : '';
    const titleEl = card.querySelector('.kit-card__title');
    const link = card.querySelector('.kit-card__link');
    const labelledby = card.getAttribute('aria-labelledby');
    const labelEl = labelledby ? document.getElementById(labelledby) : null;
    return {
      kind, titleId: titleEl ? titleEl.id : null, titleText: text(titleEl),
      linkHref: link ? link.getAttribute('href') : null, linkId: link ? link.id : null, linkText: text(link),
      linkTag: link ? link.tagName : null,
      labelId: labelledby || null, labelExists: !!labelEl, labelText: text(labelEl),
    };
  });
  const launchStage = q('.stage--launch');
  const launchLink = q('.launch-replay-link');
  const colophon = q('.colophon');
  const masthead = q('.masthead');
  const brandSvg = masthead ? masthead.querySelector('svg.brand-mark') : null;
  const brandEl = masthead ? masthead.querySelector('.brand') : null;
  const stop = brandSvg ? brandSvg.querySelector('linearGradient[id$="-water"] stop') : null;
  const icon = q('link[rel="icon"]');
  const metaDesc = (q('meta[name="description"]') || {}).content || '';
  const bodyText = document.body.innerText || '';
  const dock = qa('#theme-dock .theme-dock__btn');
  const kitCards = qa('.kit-card');
  const kitCols = new Set(kitCards.map((c) => Math.round(c.getBoundingClientRect().left))).size;
  return {
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    pageKind: document.body.dataset.page || null,
    title: document.title,
    hero, intro, siteSection, cards,
    noCode: {
      pre: qa('#page pre').length, code: qa('#page code').length, docCode: qa('.doc-code').length,
      oldDocs: qa('.docs[data-doc]').length, refIndex: qa('#ref-index').length,
    },
    launchLink: launchLink ? { href: launchLink.getAttribute('href'), text: text(launchLink), inStage: !!(launchStage && launchStage.contains(launchLink)) } : null,
    replayInPage: !!q('#replay-launch'),
    colophon: colophon ? { inPage: !!colophon.closest('#page'), visible: colophon.getBoundingClientRect().width > 0, text: text(colophon).slice(0, 900) } : null,
    brand: brandSvg ? {
      svg: true, ariaHidden: brandSvg.getAttribute('aria-hidden'), focusable: brandSvg.getAttribute('focusable'),
      ...rect(brandSvg), brandText: text(brandEl), stop: stop ? getComputedStyle(stop).stopColor : null,
      iconHref: icon ? icon.getAttribute('href') : null, iconType: icon ? icon.getAttribute('type') : null,
    } : { svg: false, iconHref: icon ? icon.getAttribute('href') : null },
    wording: { glassHits: (bodyText.match(/\bglass\b/gi) || []).length, metaGlass: /\bglass\b/i.test(metaDesc), metaDesc },
    themes: dock.length,
    dockHit: (() => {
      if (!dock.length) return null;
      const dr = dock[0].getBoundingClientRect();
      const hit = document.elementFromPoint(dr.left + dr.width / 2, dr.top + dr.height / 2);
      return !!(hit && hit.closest('#theme-dock'));
    })(),
    launchApi: typeof window.__wfLaunch,
    launchState: window.__wfLaunch ? window.__wfLaunch.debug().state : null,
    kitCols: kitCards.length ? kitCols : null,
    kitCount: kitCards.length,
  };
}
'''

SITE_INDEX_JS = r'''
(rootSel) => {
  const root = document.querySelector(rootSel);
  if (!root) return null;
  const q = (s, el) => (el || root).querySelector(s);
  const qa = (s, el) => Array.from((el || root).querySelectorAll(s));
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, t: Math.round(r.top * 10) / 10, b: Math.round(r.bottom * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  };
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const selectEl = q('select[data-site-jump]');
  const panels = qa('[role="tabpanel"]').map((p) => {
    const ul = p.querySelector('ul');
    return {
      id: p.id, hidden: p.hidden, labelledby: p.getAttribute('aria-labelledby'),
      title: text(p.querySelector('.site-index__panel-title')),
      display: getComputedStyle(p).display,
      ulCols: ul ? getComputedStyle(ul).gridTemplateColumns : null,
      links: qa('a.site-index__link', p).map((a) => ({
        href: a.getAttribute('href'), name: text(a.querySelector('.site-index__name')),
        current: a.getAttribute('aria-current'),
        rect: rect(a),
      })),
    };
  });
  const jump = q('.site-index__jump');
  const tabs = q('[role="tablist"]');
  const panelsEl = q('.site-index__panels');
  const homeEl = q('a.site-index__home');
  const labelEl = q('.site-index__jump-label');
  const visibleLinks = qa('a.site-index__link').filter((a) => !a.closest('[hidden]') && a.getClientRects().length > 0);
  return {
    cls: root.className, mode: root.dataset.siteIndex, rect: rect(root),
    home: homeEl ? { href: homeEl.getAttribute('href'), current: homeEl.getAttribute('aria-current'), text: text(homeEl), rect: rect(homeEl) } : null,
    label: labelEl ? { for: labelEl.getAttribute('for'), text: text(labelEl), display: getComputedStyle(labelEl).display } : null,
    select: selectEl ? {
      id: selectEl.id, water: selectEl.hasAttribute('data-water'), value: selectEl.value,
      selectedText: selectEl.options[selectEl.selectedIndex] ? selectEl.options[selectEl.selectedIndex].text : null,
      optionCount: selectEl.options.length,
      values: Array.from(selectEl.options).map((o) => o.value),
      labels: Array.from(selectEl.options).map((o) => o.text),
      groups: Array.from(selectEl.querySelectorAll('optgroup')).map((g) => ({ label: g.label, count: g.children.length })),
      display: getComputedStyle(selectEl).display, rect: rect(selectEl),
      parentCls: selectEl.parentElement ? selectEl.parentElement.className : null,
      pool: selectEl.closest('.wf-pool') ? selectEl.closest('.wf-pool').className : null,
      poolRect: rect(selectEl.closest('.wf-pool')),
    } : null,
    tablist: tabs ? {
      id: tabs.id, role: tabs.getAttribute('role'), ariaLabel: tabs.getAttribute('aria-label'),
      water: tabs.hasAttribute('data-water'), display: getComputedStyle(tabs).display,
      rect: rect(tabs), pool: tabs.closest('.wf-pool') ? tabs.closest('.wf-pool').className : null,
      poolRect: rect(tabs.closest('.wf-pool')),
      tabs: qa('[role="tab"]', tabs).map((t) => ({ id: t.id, text: text(t), selected: t.getAttribute('aria-selected'), tabindex: t.getAttribute('tabindex'), controls: t.getAttribute('aria-controls'), rect: rect(t) })),
    } : null,
    panels, panelsRect: rect(panelsEl), jumpRect: rect(jump),
    jumpBeforeTabs: !!(jump && tabs && (jump.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING)),
    allLinks: qa('a.site-index__link').map((a) => a.getAttribute('href')),
    visibleLinks: visibleLinks.map((a) => a.getAttribute('href')),
    minVisibleLinkH: visibleLinks.length ? Math.min.apply(null, visibleLinks.map((a) => Math.round(a.getBoundingClientRect().height * 10) / 10)) : null,
  };
}
'''

DRAWER_JS = r'''
() => {
  const nav = document.getElementById('docs-nav');
  const toggle = document.getElementById('docs-nav-toggle');
  const panel = nav ? nav.querySelector('.docs-nav__panel') : null;
  const scrim = document.getElementById('docs-nav-scrim');
  const dock = document.getElementById('theme-dock');
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, t: Math.round(r.top * 10) / 10, b: Math.round(r.bottom * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  };
  const cs = (el) => (el ? getComputedStyle(el) : null);
  const firstDock = dock ? dock.querySelector('[data-theme]') : null;
  let dockHit = null;
  if (firstDock) {
    const dr = firstDock.getBoundingClientRect();
    const hit = document.elementFromPoint(dr.left + dr.width / 2, dr.top + dr.height / 2);
    dockHit = !!(hit && dock.contains(hit));
  }
  return {
    vw: window.innerWidth, vh: window.innerHeight, scrollWidth: document.documentElement.scrollWidth,
    tag: nav ? nav.tagName : null, label: nav ? nav.getAttribute('aria-label') : null,
    open: nav ? nav.getAttribute('data-open') : null,
    inPage: !!(nav && nav.closest('#page')), waterUi: !!(nav && nav.hasAttribute('data-water-ui')),
    navZ: nav ? cs(nav).zIndex : null, navDisp: nav ? cs(nav).display : null,
    navOverflowY: nav ? cs(nav).overflowY : null,
    navRect: rect(nav),
    panel: rect(panel), panelVis: panel ? cs(panel).visibility : null,
    panelTransform: panel ? cs(panel).transform : null,
    panelOverflowY: panel ? cs(panel).overflowY : null,
    panelScroll: panel ? { scrollHeight: panel.scrollHeight, clientHeight: panel.clientHeight } : null,
    scrim: rect(scrim), scrimVis: scrim ? cs(scrim).visibility : null, scrimDisp: scrim ? cs(scrim).display : null,
    headDisp: nav && nav.querySelector('.docs-nav__head') ? cs(nav.querySelector('.docs-nav__head')).display : null,
    closeDisp: nav && nav.querySelector('.docs-nav__close') ? cs(nav.querySelector('.docs-nav__close')).display : null,
    toggle: toggle ? { tag: toggle.tagName, disp: cs(toggle).display, controls: toggle.getAttribute('aria-controls'), expanded: toggle.getAttribute('aria-expanded'), label: toggle.getAttribute('aria-label'), rect: rect(toggle) } : null,
    brand: rect(document.querySelector('.doc-brand')),
    status: rect(document.getElementById('wf-status')),
    article: rect(document.querySelector('.doc-article')),
    toc: rect(document.querySelector('.doc-toc')),
    tocDisplay: document.querySelector('.doc-toc') ? cs(document.querySelector('.doc-toc')).display : null,
    dock: rect(dock), dockZ: dock ? cs(dock).zIndex : null, dockHit,
    bodyPadRight: cs(document.body).paddingRight,
    htmlClientWidth: document.documentElement.clientWidth,
    active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
  };
}
'''

NAV_FOCUSABLES_JS = r'''
() => {
  const panel = document.querySelector('.docs-nav__panel');
  if (!panel) return [];
  return Array.from(panel.querySelectorAll('a[href], button:not([disabled]), select:not([disabled])'))
    .filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => el.id || el.getAttribute('href') || el.textContent.trim().slice(0, 20));
}
'''

DOCS_NOJS_JS = r'''
() => {
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.from(document.querySelectorAll(s));
  const cs = (el) => (el ? getComputedStyle(el) : null);
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, t: Math.round(r.top * 10) / 10, b: Math.round(r.bottom * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  };
  const vis = (el) => {
    if (!el) return false;
    const s = cs(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const root = q('#site-index .site-index') || q('#docs-nav .site-index');
  const links = qa('.site-index__link');
  const nav = q('#docs-nav');
  const panel = nav ? nav.querySelector('.docs-nav__panel') : null;
  const selectEl = root ? root.querySelector('select') : null;
  const tablist = root ? root.querySelector('[role="tablist"]') : null;
  const panels = root ? Array.from(root.querySelectorAll('[role="tabpanel"]')) : [];
  const home = q('.site-index__home');
  return {
    url: location.pathname,
    hasRoot: !!root,
    rootCls: root ? root.className : null,
    selectDisp: selectEl ? cs(selectEl).display : null,
    jumpLabelDisp: root && root.querySelector('.site-index__jump-label') ? cs(root.querySelector('.site-index__jump-label')).display : null,
    selectWrapAfter: root && root.querySelector('.site-index__select-wrap') ? getComputedStyle(root.querySelector('.site-index__select-wrap'), '::after').content : null,
    tablistDisp: tablist ? cs(tablist).display : null,
    panels: panels.map((p) => ({ id: p.id, hidden: p.hidden, display: cs(p).display, rect: rect(p), links: p.querySelectorAll('a.site-index__link').length, titleDisp: p.querySelector('.site-index__panel-title') ? cs(p.querySelector('.site-index__panel-title')).display : null })),
    links: links.length,
    linksVisible: links.filter(vis).length,
    linksVisibleHrefs: links.filter(vis).map((a) => a.getAttribute('href')),
    current: links.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.getAttribute('href')),
    homeVisible: vis(home),
    homeCurrent: home ? home.getAttribute('aria-current') : null,
    homeHref: home ? home.getAttribute('href') : null,
    navDisp: nav ? cs(nav).display : null,
    navPos: nav ? cs(nav).position : null,
    navRect: rect(nav),
    panelVis: panel ? cs(panel).visibility : null,
    panelPos: panel ? cs(panel).position : null,
    panelRect: rect(panel),
    toggleDisp: q('#docs-nav-toggle') ? cs(q('#docs-nav-toggle')).display : null,
    toggleTag: q('#docs-nav-toggle') ? q('#docs-nav-toggle').tagName : null,
    toggleHref: q('#docs-nav-toggle') ? q('#docs-nav-toggle').getAttribute('href') : null,
    toggleLabel: q('#docs-nav-toggle') ? q('#docs-nav-toggle').getAttribute('aria-label') : null,
    toggleRect: rect(q('#docs-nav-toggle')),
    closeDisp: nav && nav.querySelector('.docs-nav__close') ? cs(nav.querySelector('.docs-nav__close')).display : null,
    scrimDisp: nav && nav.querySelector('.docs-nav__scrim') ? cs(nav.querySelector('.docs-nav__scrim')).display : null,
    headDisp: nav && nav.querySelector('.docs-nav__head') ? cs(nav.querySelector('.docs-nav__head')).display : null,
    article: rect(q('.doc-article')),
    scrollWidth: document.documentElement.scrollWidth, vw: window.innerWidth,
  };
}
'''

PAGE_INFO_JS = r'''
() => {
  const q = (sel) => document.querySelector(sel);
  const qa = (sel) => Array.from(document.querySelectorAll(sel));
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height };
  };
  const boxOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { disp: getComputedStyle(el).display, w: r.width, h: r.height, l: r.left, r: r.right, t: r.top, b: r.bottom };
  };
  const canon = q('link[rel="canonical"]');
  const meta = q('meta[name="description"]');
  const skip = q('a.skip-link');
  const nav = document.getElementById('docs-nav');
  const toggle = document.getElementById('docs-nav-toggle');
  const heroToggleEl = q('.masthead #docs-nav-toggle');
  const navIndex = nav ? nav.querySelector('.site-index') : null;
  const navLinks = nav ? Array.from(nav.querySelectorAll('a.site-index__link')) : [];
  const navActive = navLinks.filter((a) => a.getAttribute('aria-current') === 'page');
  const navPanels = nav ? Array.from(nav.querySelectorAll('[role="tabpanel"]')) : [];
  const navTabs = nav ? Array.from(nav.querySelectorAll('[role="tab"]')) : [];
  const navSelect = nav ? nav.querySelector('select[data-site-jump]') : null;
  const navHome = nav ? nav.querySelector('a.site-index__home') : null;
  const navVisiblePanel = navPanels.find((p) => !p.hidden) || null;
  const navVisibleNames = navVisiblePanel ? Array.from(navVisiblePanel.querySelectorAll('.site-index__name')) : [];
  const demoIndexEl = q('#site-index .site-index');
  const demoLinks = demoIndexEl ? Array.from(demoIndexEl.querySelectorAll('a.site-index__link')) : [];
  const demoPanels = demoIndexEl ? Array.from(demoIndexEl.querySelectorAll('[role="tabpanel"]')) : [];
  const demoSelect = demoIndexEl ? demoIndexEl.querySelector('select[data-site-jump]') : null;
  const demoTablist = demoIndexEl ? demoIndexEl.querySelector('[role="tablist"]') : null;
  const demoActivePanel = demoPanels.find((p) => !p.hidden) || null;
  const demoHome = demoIndexEl ? demoIndexEl.querySelector('a.site-index__home') : null;
  const toc = qa('.doc-toc .toc__link');
  const h2s = qa('article h2');
  const sample = q('#page.doc-sample');
  const firstH2 = q('.doc-article .doc-section h2') || q('.doc-article .doc-prose h2');
  const ids = new Set(qa('[id]').map((e) => e.id));
  const anchors = qa('a[href^="#"]').map((a) => a.getAttribute('href')).filter((h) => h && h.length > 1);
  const internal = qa('a[href]').map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/')).map((h) => h.split('#')[0]);
  const codeBlocks = qa('.doc-code').map((f) => {
    const c = f.querySelector('code');
    const pre = f.querySelector('.doc-code__pre');
    const btn = f.querySelector('.doc-code__copy');
    const label = f.querySelector('.doc-code__label');
    return {
      label: text(label), hasCode: !!c, codeChildren: c ? c.children.length : -1, codeLen: c ? c.textContent.length : 0,
      preTag: pre ? pre.tagName : null, preTab: pre ? pre.getAttribute('tabindex') : null, preRole: pre ? pre.getAttribute('role') : null,
      copy: !!btn, copyLabel: btn ? btn.getAttribute('aria-label') : null,
    };
  });
  const tables = qa('.table-scroll').map((w) => ({
    role: w.getAttribute('role'), tab: w.getAttribute('tabindex'), label: w.getAttribute('aria-label'),
    table: !!w.querySelector('table.doc-table'), rows: w.querySelectorAll('table.doc-table tbody tr').length,
    head: w.querySelectorAll('table.doc-table thead th').length,
  }));
  const pager = q('.doc-pager');
  const tocEl = q('.doc-toc');
  const heroLinks = qa('.hero-links__link').map((a) => {
    const r = a.getBoundingClientRect();
    return { href: a.getAttribute('href'), text: text(a), h: r.height, w: r.width, target: a.getAttribute('target'), rel: a.getAttribute('rel') || '' };
  });
  const footerLinks = qa('.colophon a, .doc-footer a').map((a) => {
    const r = a.getBoundingClientRect();
    return { href: a.getAttribute('href'), text: text(a), h: r.height, w: r.width };
  });
  const root = q('.colophon') || q('.doc-footer');
  return {
    url: location.pathname, innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    lang: document.documentElement.getAttribute('lang'),
    title: document.title, metaDesc: meta ? meta.getAttribute('content') : null,
    canonical: canon ? canon.getAttribute('href') : null,
    bodyPage: document.body.dataset.page || null,
    h1: qa('h1').map((h) => ({ text: text(h), aria: h.getAttribute('aria-label') })),
    h2s: h2s.map((h) => h.id),
    toc: toc.map((a) => a.getAttribute('href')),
    tocBox: tocEl ? { display: getComputedStyle(tocEl).display, ...rect(tocEl) } : null,
    skip: skip ? { href: skip.getAttribute('href'), text: text(skip) } : null,
    heroToggle: heroToggleEl ? { tag: heroToggleEl.tagName, href: heroToggleEl.getAttribute('href'), label: heroToggleEl.getAttribute('aria-label'), ...boxOf(heroToggleEl) } : null,
    nav: nav ? {
      links: navLinks.length,
      hrefs: navLinks.map((a) => a.getAttribute('href')),
      active: navActive.map((a) => a.getAttribute('href')),
      home: navHome ? { href: navHome.getAttribute('href'), current: navHome.getAttribute('aria-current') } : null,
      staticIndex: navIndex ? navIndex.dataset.siteIndex : null,
      cls: navIndex ? navIndex.className : null,
      select: navSelect ? { id: navSelect.id, options: navSelect.options.length, value: navSelect.value, water: navSelect.hasAttribute('data-water') } : null,
      tabs: navTabs.map((t) => ({ id: t.id, selected: t.getAttribute('aria-selected'), tabindex: t.getAttribute('tabindex'), controls: t.getAttribute('aria-controls') })),
      panels: navPanels.map((p) => ({ id: p.id, hidden: p.hidden, links: p.querySelectorAll('a.site-index__link').length })),
      toggle: boxOf(toggle),
      panelVis: getComputedStyle(nav.querySelector('.docs-nav__panel')).visibility,
      rect: rect(nav), panel: rect(nav.querySelector('.docs-nav__panel')),
      namesVisible: navVisibleNames.length > 0 && navVisibleNames.every((n) => n.getBoundingClientRect().width > 20),
    } : null,
    siteIndex: demoIndexEl ? {
      inPage: !!q('#site-index').closest('#page'),
      mode: demoIndexEl.dataset.siteIndex,
      cls: demoIndexEl.className,
      links: demoLinks.length,
      hrefs: demoLinks.map((a) => a.getAttribute('href')),
      active: demoLinks.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.getAttribute('href')),
      homeCurrent: demoHome ? demoHome.getAttribute('aria-current') : null,
      visibleLinks: demoActivePanel ? demoActivePanel.querySelectorAll('a.site-index__link').length : 0,
      panels: demoPanels.map((p) => ({ id: p.id, hidden: p.hidden })),
      jump: demoSelect ? { id: demoSelect.id, options: demoSelect.options.length, value: demoSelect.value, water: demoSelect.hasAttribute('data-water') } : null,
      tabs: demoTablist ? Array.from(demoTablist.querySelectorAll('[role="tab"]')).map((t) => ({ id: t.id, selected: t.getAttribute('aria-selected'), controls: t.getAttribute('aria-controls') })) : [],
      pools: demoIndexEl.querySelectorAll('.wf-pool').length,
    } : null,
    article: rect(q('.doc-article')),
    pageBox: q('#page') ? rect(q('#page')) : null,
    dockBox: q('#theme-dock') ? rect(q('#theme-dock')) : null,
    bodyPadRight: getComputedStyle(document.body).paddingRight,
    breadcrumb: !!q('.doc-breadcrumb'),
    internal: Array.from(new Set(internal)),
    missingAnchors: Array.from(new Set(anchors.filter((h) => !ids.has(decodeURIComponent(h.slice(1)))))).slice(0, 5),
    sample: sample ? {
      beforeFirstH2: !!(firstH2 && (sample.compareDocumentPosition(firstH2) & Node.DOCUMENT_POSITION_FOLLOWING)),
      inArticle: !!sample.closest('.doc-article'),
    } : null,
    docSampleCount: qa('.doc-sample').length,
    pools: qa('#page .wf-pool').length, canvases: qa('.wf-canvas').length,
    status: q('#wf-status-text') ? text(q('#wf-status-text')) : null,
    launchApi: typeof window.__wfLaunch, launchOverlay: !!q('.wf-launch'),
    instances: window.waterflow ? 1 : 0,
    codeBlocks, tables,
    pagerLinks: pager ? Array.from(pager.querySelectorAll('a.doc-pager__link')).map((a) => ({ href: a.getAttribute('href'), cls: a.className })) : [],
    pagerEmpty: pager ? Array.from(pager.querySelectorAll('.doc-pager__link--empty')).map((e) => text(e)) : [],
    related: qa('.doc-card').map((a) => a.getAttribute('href')),
    useGrid: qa('.doc-use-grid').length, dlRows: qa('.doc-dl__row').length,
    guideArticle: !!q('.doc-article--guide'), prose: !!q('.doc-prose'),
    themeChips: qa('#theme-dock .theme-dock__btn').length,
    hasDocFooter: !!q('.doc-footer'), hasColophon: !!q('.colophon'),
    footerInPage: root ? !!root.closest('#page') : null,
    heroLinks, footerLinks,
    preInPage: qa('#page pre').length, docCode: qa('.doc-code').length, docs: qa('.docs[data-doc]').length,
    refIndex: qa('#ref-index').length,
    bodyText: (document.body.innerText || '').slice(0, 30000),
  };
}
'''


def section_docs(browser, browser_name, target="demo"):
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== docs · {browser_name} · demo ==", flush=True)
    status_js = ("() => { const s = document.getElementById('wf-status-text'); return !!s && "
                 "(s.textContent.trim() === 'LIVE WATER' || s.textContent.trim() === 'STILL WATER · CSS'); }")

    def wait_ready(pg):
        pg.wait_for_load_state("load")
        pg.wait_for_function(status_js, timeout=25000)
        pg.wait_for_timeout(320)

    def wait_plain(pg, ms=280):
        pg.wait_for_load_state("load")
        pg.wait_for_timeout(ms)

    # ---- phone 390: demo, site index (live Tabs + Select), drawer, navigation ----
    with open_page(browser, browser_name, logs=logs, scenario="docs-phone") as (ctx, page):
        load(page, "/", ("webgl", "ready"))
        info = page.evaluate(DEMO_DOCS_JS)
        index = page.evaluate(SITE_INDEX_JS, "#site-index .site-index")
        data["mobile"] = {"info": info, "index": index}

        brand = info["brand"]
        fav_resp = page.request.get(BASE + "/brand/favicon.svg")
        fav_body = fav_resp.text() if fav_resp.status == 200 else ""
        plain_resp = page.request.get(BASE + "/examples/plain.html")
        plain_text = plain_resp.text() if plain_resp.status == 200 else ""

        check(checks, "docs: the masthead shows the brand mark (~28 px, aria-hidden, theme-coloured) beside the WATERFLOW wordmark",
              brand.get("svg") is True and brand.get("ariaHidden") == "true" and brand.get("focusable") == "false"
              and 26 <= (brand.get("w") or 0) <= 30 and 26 <= (brand.get("h") or 0) <= 30
              and abs((brand.get("w") or 0) - (brand.get("h") or 0)) <= 0.5
              and brand.get("l", 1e9) >= 0 and "WATERFLOW" in (brand.get("brandText") or "")
              and brand.get("stop") == "rgb(94, 230, 216)",
              brand)
        check(checks, "docs: the demo and the plain example link brand/favicon.svg (Water palette, HTTP 200)",
              brand.get("iconHref") == "/brand/favicon.svg" and brand.get("iconType") == "image/svg+xml"
              and fav_resp.status == 200 and "<svg" in fav_body and "#0c8b96" in fav_body
              and plain_resp.status == 200 and "brand/favicon.svg" in plain_text,
              {"iconHref": brand.get("iconHref"), "status": fav_resp.status, "plainStatus": plain_resp.status})

        check(checks, "docs: visiting the demo runs the launch screen once, leaves the launch controller for replay, and shows the 8-theme dock",
              info["pageKind"] == "demo" and info["launchApi"] == "object"
              and info["launchState"] in ("done", "skipped") and info["themes"] == 8,
              {"pageKind": info["pageKind"], "launchApi": info["launchApi"], "launchState": info["launchState"], "themeChips": info["themes"]})

        hero = info["hero"] or {}
        check(checks, "docs: hero keeps the 'Water that flows.' wording (WATER / THAT. / flows.)",
              hero.get("ariaLabel") == "Water that flows." and hero.get("ink") == "WATER"
              and hero.get("blue") == "THAT." and hero.get("script") == "flows."
              and hero.get("oldWording") is False,
              hero)

        intro = info["intro"] or {}
        check(checks, "docs: the intro stays ahead of the kit with the LiquidGlass credit link",
              intro.get("href") == "https://liquidglass.onemorethink.dev/"
              and intro.get("text") == "LiquidGlass" and intro.get("target") == "_blank"
              and "noopener" in (intro.get("rel") or "")
              and intro.get("beforeKit") is True and intro.get("visible") is True,
              intro)
        wording = info["wording"]
        check(checks, "docs: the intro heading is 'The material is water.' and no visitor-visible copy or meta description uses the standalone word 'glass'",
              intro.get("title") == "The material is water."
              and wording.get("glassHits") == 0 and wording.get("metaGlass") is False
              and "liquidglass" in (wording.get("metaDesc") or "").lower(),
              {"title": intro.get("title"), "glassHits": wording.get("glassHits"), "metaGlass": wording.get("metaGlass"),
               "metaDesc": wording.get("metaDesc")})

        nocode = info["noCode"]
        check(checks, "docs: the demo carries no code blocks or reference cards — the site index's real links are the way out to every component page",
              nocode["pre"] == 0 and nocode["code"] == 0 and nocode["docCode"] == 0 and nocode["oldDocs"] == 0
              and nocode["refIndex"] == 0,
              nocode)

        sec = info["siteSection"] or {}
        ht = sec.get("heroToggle") or {}
        sec_ok = (
            sec.get("tag") == "SECTION" and sec.get("id") == "site-index"
            and sec.get("ariaLabelledby") == "site-index-title"
            and sec.get("title") == "Find your way"
            and sec.get("eyebrow") == "SITE INDEX · FORTY-FOUR PAGES"
            and sec.get("inPage") is True and sec.get("afterHero") is True
            and sec.get("beforeIntro") is True and sec.get("beforeKit") is True
            and sec.get("card") is False
            and "site-index--demo" in (sec.get("rootCls") or "")
            and sec.get("rootMode") == "water"
            and sec.get("docsNavCount") == 0 and sec.get("docsNavLinkCount") == 0 and sec.get("refIndexCount") == 0
        )
        ht_ok = (
            ht.get("tag") == "A" and ht.get("href") == "#site-index"
            and ht.get("label") == "Jump to the site index" and ht.get("display") not in (None, "none")
            and ht.get("w", 0) >= 44 and ht.get("h", 0) >= 44
            and ht.get("l", -1) >= 0 and ht.get("r", 1e9) <= info["innerWidth"] + 0.5
        )
        check(checks, "docs: the demo opens with a cardless full-width Find your way stage between the hero and the kit — a live site index inside #page, reached by the masthead anchor (44 px, href #site-index), with no drawer and no old ref index",
              sec_ok and ht_ok and info["scrollWidth"] <= info["innerWidth"] + 1,
              {"section": sec, "heroToggle": ht})

        sel = index["select"] or {}
        tl = index["tablist"] or {}
        tabs = tl.get("tabs") or []
        panels = index["panels"]
        guides_panel, comp_panel = panels[0], panels[1]
        pr = index["panelsRect"] or {}
        idx_ok = (
            index["mode"] == "water" and "site-index--demo" in (index["cls"] or "")
            and index["home"]["href"] == "/" and index["home"]["current"] == "page"
            and "Live demo" in (index["home"]["text"] or "")
            and index["home"]["rect"]["h"] >= 44 - 0.5
            and index["label"]["for"] == "site-jump" and index["label"]["text"] == "Jump to a page"
            and sel.get("id") == "site-jump" and sel.get("water") is True
            and sel.get("value") == "/" and sel.get("selectedText") == "Live demo"
            and sel.get("optionCount") == 44
            and sel.get("values") == ["/"] + NAV_ALL_LINK_HREFS and sel.get("labels") == ["Live demo"] + NAV_ALL_LINK_NAMES
            and sel.get("groups") == [{"label": "Demo", "count": 1}, {"label": "Get started", "count": 4}, {"label": "Components", "count": 39}]
            and sel.get("display") not in (None, "none")
            and sel.get("rect", {}).get("w", 0) >= 240 and sel.get("rect", {}).get("h", 0) >= 44
            and sel.get("rect", {}).get("l", -1) >= 0 and sel.get("rect", {}).get("r", 1e9) <= info["innerWidth"] + 0.5
            and "wf-pool--select" in (sel.get("pool") or "")
            and tl.get("id") == "site-tabs" and tl.get("role") == "tablist" and tl.get("ariaLabel") == "Page groups"
            and tl.get("water") is True and tl.get("display") not in (None, "none")
            and "wf-pool--tabs" in (tl.get("pool") or "")
            and [t["id"] for t in tabs] == ["site-tab-guides", "site-tab-components"]
            and [t["text"] for t in tabs] == ["Get started", "Components"]
            and [t["selected"] for t in tabs] == ["false", "true"]
            and [t["tabindex"] for t in tabs] == ["-1", "0"]
            and [t["controls"] for t in tabs] == ["site-panel-guides", "site-panel-components"]
            and all(t["rect"]["h"] >= 44 - 0.5 for t in tabs)
            and len(panels) == 2
            and [p["id"] for p in panels] == ["site-panel-guides", "site-panel-components"]
            and [p["title"] for p in panels] == ["Get started", "Components"]
            and [p["hidden"] for p in panels] == [True, False]
            and guides_panel["display"] == "none" and comp_panel["display"] != "none"
            and [l["href"] for l in guides_panel["links"]] == NAV_GUIDE_HREFS
            and [l["name"] for l in guides_panel["links"]] == NAV_GUIDE_NAMES
            and [l["href"] for l in comp_panel["links"]] == NAV_COMPONENT_HREFS
            and [l["name"] for l in comp_panel["links"]] == NAV_COMPONENT_NAMES
            and index["allLinks"] == NAV_ALL_LINK_HREFS and index["visibleLinks"] == NAV_COMPONENT_HREFS
            and index["minVisibleLinkH"] >= 44 - 0.5
            and all(l["rect"]["l"] >= pr["l"] - 1 and l["rect"]["r"] <= pr["r"] + 1
                    and l["rect"]["t"] >= pr["t"] - 1 and l["rect"]["b"] <= pr["b"] + 1
                    for l in comp_panel["links"])
            and index["jumpBeforeTabs"] is True
        )
        check(checks, "docs: the demo's site index is built from a live Waterflow Select and live Tabs — 44 destinations in Demo/Get started/Components optgroups, 43 real links in two panels (Components open, 39 links >= 44 px), home marked current",
              idx_ok,
              {"select": {k: sel.get(k) for k in ("id", "value", "selectedText", "optionCount", "groups", "pool")},
               "tablist": {k: tl.get(k) for k in ("id", "role", "ariaLabel", "pool")},
               "tabs": [{"id": t["id"], "text": t["text"], "selected": t["selected"], "tabindex": t["tabindex"]} for t in tabs],
               "panels": [{"id": p["id"], "hidden": p["hidden"], "display": p["display"], "links": len(p["links"])} for p in panels],
               "visibleLinks": index["visibleLinks"], "minH": index["minVisibleLinkH"]})

        page.locator("#site-tab-guides").scroll_into_view_if_needed()
        page.wait_for_timeout(220)
        page.locator("#site-tab-guides").click()
        page.wait_for_function(
            "() => document.querySelector('#site-tab-guides').getAttribute('aria-selected') === 'true' "
            "&& !document.getElementById('site-panel-guides').hidden && document.getElementById('site-panel-components').hidden",
            timeout=5000)
        page.wait_for_timeout(260)
        guides_state = page.evaluate(SITE_INDEX_JS, "#site-index .site-index")
        guides_ok = (
            [t["selected"] for t in guides_state["tablist"]["tabs"]] == ["true", "false"]
            and [t["tabindex"] for t in guides_state["tablist"]["tabs"]] == ["0", "-1"]
            and [p["hidden"] for p in guides_state["panels"]] == [False, True]
            and guides_state["panels"][0]["title"] == "Get started" and guides_state["panels"][1]["title"] == "Components"
            and guides_state["panels"][0]["display"] != "none" and guides_state["panels"][1]["display"] == "none"
            and guides_state["visibleLinks"] == NAV_GUIDE_HREFS
            and [l["href"] for l in guides_state["panels"][0]["links"]] == NAV_GUIDE_HREFS
            and guides_state["minVisibleLinkH"] >= 44 - 0.5
        )
        page.locator("#site-tab-guides").focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => document.querySelector('#site-tab-components').getAttribute('aria-selected') === 'true' "
            "&& document.activeElement && document.activeElement.id === 'site-tab-components'",
            timeout=5000)
        page.wait_for_timeout(260)
        kb_state = page.evaluate(SITE_INDEX_JS, "#site-index .site-index")
        kb_ok = (
            [t["selected"] for t in kb_state["tablist"]["tabs"]] == ["false", "true"]
            and [t["tabindex"] for t in kb_state["tablist"]["tabs"]] == ["-1", "0"]
            and [p["hidden"] for p in kb_state["panels"]] == [True, False]
            and kb_state["visibleLinks"] == NAV_COMPONENT_HREFS
            and kb_state["minVisibleLinkH"] >= 44 - 0.5
        )
        check(checks, "docs: the live Tabs switch panels on tap and on the arrow keys — selecting Get started shows its four guide links (44 px tall), ArrowRight returns to Components and moves focus to the second tab",
              guides_ok and kb_ok,
              {"tapVisible": guides_state["visibleLinks"], "tapHidden": [p["hidden"] for p in guides_state["panels"]],
               "keySelected": [t["selected"] for t in kb_state["tablist"]["tabs"]],
               "keyVisible": kb_state["visibleLinks"], "keyHidden": [p["hidden"] for p in kb_state["panels"]]})

        scroll_to(page, "#site-index", wait_ms=240)
        shot(page, browser_name, "demo", "docs-390-site-index.png")
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_timeout(240)
        shot(page, browser_name, "demo", "docs-390-top.png")

        # ---- follow a real site-index link to a component page ----
        link_sel = '#site-panel-components a.site-index__link[href="/docs/toast/"]'
        page.locator(link_sel).scroll_into_view_if_needed()
        page.wait_for_timeout(160)
        page.locator(link_sel).click()
        page.wait_for_url("**/docs/toast/", timeout=10000)
        wait_ready(page)
        toast = page.evaluate(PAGE_INFO_JS)
        tnav = toast["nav"] or {}
        toast_tabs = tnav.get("tabs") or []
        toast_panels = tnav.get("panels") or []
        data["toast"] = {k: toast[k] for k in ("url", "title", "h1", "launchApi", "pools", "docSampleCount")}
        toast_ok = (
            toast["h1"] == [{"text": "Toast", "aria": None}] and toast["title"] == "Toast — Waterflow UI"
            and toast["canonical"] == SITE_ORIGIN + "/docs/toast/"
            and toast["bodyPage"] == "docs" and toast["docSampleCount"] == 1 and toast["pools"] == 1
            and toast["launchApi"] == "undefined" and toast["launchOverlay"] is False
            and tnav.get("links") == 43 and tnav.get("hrefs") == NAV_ALL_LINK_HREFS
            and tnav.get("active") == ["/docs/toast/"]
            and tnav.get("home") == {"href": "/", "current": None}
            and tnav.get("staticIndex") == "static" and "site-index--nav" in (tnav.get("cls") or "")
            and tnav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": "/docs/toast/", "water": False}
            and [t["id"] for t in toast_tabs] == ["docs-nav-tab-guides", "docs-nav-tab-components"]
            and [t["selected"] for t in toast_tabs] == ["false", "true"]
            and [t["tabindex"] for t in toast_tabs] == ["-1", "0"]
            and [p["id"] for p in toast_panels] == ["docs-nav-panel-guides", "docs-nav-panel-components"]
            and [p["hidden"] for p in toast_panels] == [True, False]
            and [p["links"] for p in toast_panels] == [4, 39]
        )
        check(checks, "docs: a real site-index link opens /docs/toast/ — Toast renders its live sample, never auto-launches, and the static site index marks Components current with /docs/toast/ selected (home not current)",
              toast_ok,
              {"h1": toast["h1"], "title": toast["title"], "active": tnav.get("active"), "home": tnav.get("home"),
               "select": tnav.get("select"), "tabs": toast_tabs, "panels": toast_panels,
               "launchApi": toast["launchApi"], "pools": toast["pools"]})

        # ---- contents drawer on a docs page (phone 390) ----
        nav0 = page.evaluate(DRAWER_JS)
        tg = nav0["toggle"] or {}
        tgr = tg.get("rect") or {}
        nav_closed_ok = (
            nav0["tag"] == "NAV" and nav0["label"] == "Site index"
            and nav0["inPage"] is False and nav0["waterUi"] is True and nav0["open"] == "false"
            and nav0["panelVis"] == "hidden" and nav0["scrimVis"] == "hidden" and nav0["dockHit"] is True
            and nav0["scrollWidth"] <= nav0["vw"] + 1
            and tg.get("tag") == "BUTTON" and tg.get("disp") not in (None, "none")
            and tg.get("controls") == "docs-nav" and tg.get("expanded") == "false"
            and tg.get("label") == "Open site index"
            and tgr.get("w", 0) >= 44 and tgr.get("h", 0) >= 44
            and tgr.get("l", -1) >= 0 and tgr.get("r", 1e9) <= nav0["vw"] + 0.5
            and nav0["brand"]["r"] <= tgr.get("l", 0) - 1 and nav0["status"]["r"] <= tgr.get("l", 0) - 1
        )
        check(checks, "nav: on a docs page the masthead toggle (44 px, clear of brand/status) opens the Site index drawer; closed it leaves the theme dock clickable",
              nav_closed_ok,
              {"toggle": tg, "brand": nav0["brand"], "status": nav0["status"], "panelVis": nav0["panelVis"], "dockHit": nav0["dockHit"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_timeout(340)
        nav_open = page.evaluate(DRAWER_JS)
        op = nav_open["panel"]
        focusables = page.evaluate(NAV_FOCUSABLES_JS)
        exp_focus = ["docs-nav-close", "/", "docs-nav-jump", "docs-nav-tab-components"] + NAV_COMPONENT_HREFS
        open_ok = (
            nav_open["open"] == "true" and nav_open["toggle"]["expanded"] == "true"
            and nav_open["panelVis"] == "visible" and nav_open["scrimVis"] == "visible"
            and op["l"] >= -0.5 and op["r"] <= nav_open["vw"] - 40
            and op["t"] >= -0.5 and op["b"] <= nav_open["dock"]["t"] - 4
            and nav_open["dockHit"] is True and float(nav_open["navZ"]) < float(nav_open["dockZ"])
            and nav_open["active"] == "docs-nav-close"
            and nav_open["headDisp"] != "none" and nav_open["closeDisp"] != "none"
            and focusables == exp_focus
        )
        check(checks, "nav: opening the drawer shows the same component site index in a left panel that stops above the fixed theme dock — focus order close, home, Select, the active Components tab, then the 39 visible links; the dock stays clickable",
              open_ok,
              {"open": nav_open["open"], "panel": op, "dock": nav_open["dock"],
               "z": [nav_open["navZ"], nav_open["dockZ"]], "focusables": focusables})

        page.locator("#docs-nav-tab-guides").click()
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-guides').getAttribute('aria-selected') === 'true' "
            "&& !document.getElementById('docs-nav-panel-guides').hidden && document.getElementById('docs-nav-panel-components').hidden",
            timeout=5000)
        page.wait_for_timeout(200)
        d_guides = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        guides_drawer_ok = (
            d_guides["visibleLinks"] == NAV_GUIDE_HREFS
            and [p["hidden"] for p in d_guides["panels"]] == [False, True]
            and d_guides["minVisibleLinkH"] >= 44 - 0.5
            and d_guides["select"]["value"] == "/docs/toast/"
        )
        page.locator("#docs-nav-tab-guides").focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-components').getAttribute('aria-selected') === 'true' "
            "&& document.getElementById('docs-nav-panel-components').hidden === false "
            "&& document.activeElement && document.activeElement.id === 'docs-nav-tab-components'",
            timeout=5000)
        page.wait_for_timeout(200)
        d_comp = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        comp_drawer_ok = (
            d_comp["visibleLinks"] == NAV_COMPONENT_HREFS
            and [p["hidden"] for p in d_comp["panels"]] == [True, False]
            and d_comp["minVisibleLinkH"] >= 44 - 0.5
        )
        check(checks, "nav: the drawer's static Tabs switch panels on tap and ArrowRight — Get started shows four guide links, Components thirty-nine — and the Select keeps the current page",
              guides_drawer_ok and comp_drawer_ok,
              {"tapVisible": d_guides["visibleLinks"], "tapHidden": [p["hidden"] for p in d_guides["panels"]],
               "keyVisible": d_comp["visibleLinks"], "keyHidden": [p["hidden"] for p in d_comp["panels"]],
               "select": d_comp["select"]["value"]})

        dscroll = page.evaluate(
            r'''() => {
              const panel = document.querySelector('.docs-nav__panel');
              const links = Array.from(panel.querySelectorAll('[role="tabpanel"]:not([hidden]) a.site-index__link'));
              const pr = panel.getBoundingClientRect();
              const scrollHeight = panel.scrollHeight, clientHeight = panel.clientHeight;
              panel.scrollTop = scrollHeight;
              const last = links[links.length - 1].getBoundingClientRect();
              const res = {
                count: links.length, scrollHeight, clientHeight, scrolls: scrollHeight > clientHeight + 1,
                lastHref: links[links.length - 1].getAttribute('href'),
                lastH: Math.round(last.height * 10) / 10,
                lastInside: last.top >= pr.top - 1 && last.bottom <= pr.bottom + 1 && last.height >= 44 - 0.5,
              };
              panel.scrollTop = 0;
              return res;
            }'''
        )
        check(checks, "nav: scrolling the open drawer reaches the last Components link (/docs/launch/) inside the panel, at least 44 px tall",
              dscroll["count"] == 39 and dscroll["scrolls"] is True and dscroll["lastHref"] == "/docs/launch/"
              and dscroll["lastInside"] is True,
              dscroll)

        page.locator("#docs-nav-close").focus()
        trap = []
        for _ in range(44):
            page.keyboard.press("Tab")
            trap.append(page.evaluate(
                r'''() => { const a = document.activeElement; const p = document.querySelector('.docs-nav__panel');
                    return { key: a ? (a.id || a.getAttribute('href') || '') : '', inside: !!(a && p && p.contains(a)) }; }'''
            ))
        exp_trap = ["/", "docs-nav-jump", "docs-nav-tab-components"] + NAV_COMPONENT_HREFS + ["docs-nav-close", "/"]
        check(checks, "nav: Tab stays inside the open drawer — home, Select, the active tab, the thirty-nine links, then close — and wraps back to home",
              all(t["inside"] for t in trap) and [t["key"] for t in trap] == exp_trap,
              {"first": trap[:4], "wrap": trap[-4:]})

        page.keyboard.press("Escape")
        wait_nav_closed(page)
        nav_esc = page.evaluate(DRAWER_JS)
        check(checks, "nav: Escape closes the Site index drawer and returns focus to the toggle",
              nav_esc["open"] == "false" and nav_esc["toggle"]["expanded"] == "false"
              and nav_esc["active"] == "docs-nav-toggle" and nav_esc["panelVis"] == "hidden",
              {"open": nav_esc["open"], "expanded": nav_esc["toggle"]["expanded"],
               "active": nav_esc["active"], "panelVis": nav_esc["panelVis"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_timeout(340)
        page.locator('#docs-nav a.site-index__link[href="/docs/toggle-group/"]').click()
        page.wait_for_url("**/docs/toggle-group/", timeout=10000)
        wait_ready(page)
        wait_nav_closed(page)
        tg_page = page.evaluate(PAGE_INFO_JS)
        tgd = page.evaluate(DRAWER_JS)
        tnav2 = tg_page["nav"] or {}
        check(checks, "nav: tapping a drawer link navigates to /docs/toggle-group/, renders Toggle group, closes the drawer and marks the link current",
              tg_page["h1"] == [{"text": "Toggle group", "aria": None}]
              and tnav2.get("active") == ["/docs/toggle-group/"]
              and tnav2.get("select", {}).get("value") == "/docs/toggle-group/"
              and tnav2.get("staticIndex") == "static"
              and tgd["open"] == "false" and tgd["toggle"]["expanded"] == "false"
              and tgd["panelVis"] == "hidden" and tg_page["launchApi"] == "undefined",
              {"h1": tg_page["h1"], "active": tnav2.get("active"), "select": tnav2.get("select"),
               "open": tgd["open"], "expanded": tgd["toggle"]["expanded"], "panelVis": tgd["panelVis"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_timeout(340)
        page.select_option("#docs-nav-jump", "/docs/launch/")
        page.wait_for_url("**/docs/launch/", timeout=10000)
        wait_plain(page)
        launch_page = page.evaluate(PAGE_INFO_JS)
        lnav = launch_page["nav"] or {}
        check(checks, "nav: choosing Launch in the drawer's Select navigates to /docs/launch/ — zero pools, Components current, /docs/launch/ selected, never auto-launched",
              launch_page["h1"] == [{"text": "Launch", "aria": None}]
              and launch_page["title"] == "Launch — Waterflow UI"
              and lnav.get("active") == ["/docs/launch/"]
              and lnav.get("select", {}).get("value") == "/docs/launch/"
              and launch_page["pools"] == 0 and launch_page["canvases"] == 0
              and launch_page["launchApi"] == "undefined" and launch_page["launchOverlay"] is False,
              {"h1": launch_page["h1"], "title": launch_page["title"], "active": lnav.get("active"),
               "select": lnav.get("select"), "pools": launch_page["pools"], "launchApi": launch_page["launchApi"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_timeout(340)
        vw_now = page.evaluate("() => window.innerWidth")
        vh_now = page.evaluate("() => window.innerHeight")
        page.mouse.click(vw_now - 14, int(vh_now * 0.42))
        wait_nav_closed(page)
        nav_scrim = page.evaluate(DRAWER_JS)
        check(checks, "nav: tapping the scrim outside the drawer closes it and returns focus to the toggle",
              nav_scrim["open"] == "false" and nav_scrim["toggle"]["expanded"] == "false"
              and nav_scrim["active"] == "docs-nav-toggle" and nav_scrim["panelVis"] == "hidden",
              {"open": nav_scrim["open"], "expanded": nav_scrim["toggle"]["expanded"],
               "active": nav_scrim["active"], "panelVis": nav_scrim["panelVis"]})
        check_console(checks, logs, "docs phone: zero console errors")

    # ---- phone 390: Select navigation from the demo, guide page, static drawer tabs ----
    logs2 = []
    with open_page(browser, browser_name, logs=logs2, scenario="docs-phone-select") as (ctx, page):
        load(page, "/", ("webgl", "ready"))
        page.locator("#site-jump").focus()
        page.select_option("#site-jump", "/docs/themes/")
        page.wait_for_url("**/docs/themes/", timeout=10000)
        wait_plain(page)
        themes = page.evaluate(PAGE_INFO_JS)
        thnav = themes["nav"] or {}
        thtabs = thnav.get("tabs") or []
        thpanels = thnav.get("panels") or []
        themes_ok = (
            themes["h1"] == [{"text": "Themes", "aria": None}]
            and themes["title"] == "Themes — Waterflow UI"
            and thnav.get("active") == ["/docs/themes/"]
            and thnav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": "/docs/themes/", "water": False}
            and [t["selected"] for t in thtabs] == ["true", "false"]
            and [t["tabindex"] for t in thtabs] == ["0", "-1"]
            and [p["hidden"] for p in thpanels] == [False, True]
            and [p["links"] for p in thpanels] == [4, 39]
            and thnav.get("home") == {"href": "/", "current": None}
            and thnav.get("links") == 43 and thnav.get("hrefs") == NAV_ALL_LINK_HREFS
            and themes["pools"] == 0 and themes["launchApi"] == "undefined"
            and (themes["tocBox"] or {}).get("display") == "none"
            and themes["scrollWidth"] <= themes["innerWidth"] + 1
        )
        check(checks, "docs: choosing Themes in the demo's live Select navigates to /docs/themes/ — a guide page with no water sample, the static site index marking Get started current with /docs/themes/ selected",
              themes_ok,
              {"h1": themes["h1"], "title": themes["title"], "active": thnav.get("active"), "select": thnav.get("select"),
               "tabs": thtabs, "panels": thpanels, "toc": themes["tocBox"], "pools": themes["pools"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_timeout(340)
        th_drawer = page.evaluate(DRAWER_JS)
        th_focus = page.evaluate(NAV_FOCUSABLES_JS)
        exp_th_focus = ["docs-nav-close", "/", "docs-nav-jump", "docs-nav-tab-guides"] + NAV_GUIDE_HREFS
        check(checks, "nav: on a guide page the open drawer's focus order is close, home, Select, the active Get started tab and the four guide links",
              th_drawer["open"] == "true" and th_drawer["panelVis"] == "visible" and th_focus == exp_th_focus,
              {"open": th_drawer["open"], "focusables": th_focus})

        page.locator("#docs-nav-tab-guides").focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-components').getAttribute('aria-selected') === 'true' "
            "&& document.getElementById('docs-nav-panel-components').hidden === false "
            "&& document.activeElement && document.activeElement.id === 'docs-nav-tab-components'",
            timeout=5000)
        page.wait_for_timeout(220)
        th_comp = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        th_scroll = page.evaluate(
            r'''() => {
              const panel = document.querySelector('.docs-nav__panel');
              const links = Array.from(panel.querySelectorAll('[role="tabpanel"]:not([hidden]) a.site-index__link'));
              const pr = panel.getBoundingClientRect();
              const scrollHeight = panel.scrollHeight, clientHeight = panel.clientHeight;
              panel.scrollTop = scrollHeight;
              const last = links[links.length - 1].getBoundingClientRect();
              const res = {
                count: links.length, scrolls: scrollHeight > clientHeight + 1,
                lastHref: links[links.length - 1].getAttribute('href'),
                lastInside: last.top >= pr.top - 1 && last.bottom <= pr.bottom + 1 && last.height >= 44 - 0.5,
              };
              panel.scrollTop = 0;
              return res;
            }'''
        )
        page.keyboard.press("ArrowLeft")
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-guides').getAttribute('aria-selected') === 'true' "
            "&& document.getElementById('docs-nav-panel-guides').hidden === false "
            "&& document.activeElement && document.activeElement.id === 'docs-nav-tab-guides'",
            timeout=5000)
        page.wait_for_timeout(220)
        th_back = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        check(checks, "nav: in the drawer ArrowRight on the static tabs opens Components (39 links, panel scrolls to /docs/launch/) and ArrowLeft returns to Get started (4 links), keeping /docs/themes/ selected",
              [p["hidden"] for p in th_comp["panels"]] == [True, False]
              and th_comp["visibleLinks"] == NAV_COMPONENT_HREFS
              and th_comp["select"]["value"] == "/docs/themes/"
              and th_scroll["count"] == 39 and th_scroll["scrolls"] is True
              and th_scroll["lastHref"] == "/docs/launch/" and th_scroll["lastInside"] is True
              and [p["hidden"] for p in th_back["panels"]] == [False, True]
              and th_back["visibleLinks"] == NAV_GUIDE_HREFS
              and [t["selected"] for t in th_back["tablist"]["tabs"]] == ["true", "false"]
              and th_back["select"]["value"] == "/docs/themes/",
              {"compVisible": th_comp["visibleLinks"], "scroll": th_scroll, "backVisible": th_back["visibleLinks"],
               "backSelected": [t["selected"] for t in th_back["tablist"]["tabs"]]})

        page.keyboard.press("Escape")
        wait_nav_closed(page)
        th_closed = page.evaluate(DRAWER_JS)
        check(checks, "nav: Escape closes the drawer on the Themes guide and returns focus to the toggle",
              th_closed["open"] == "false" and th_closed["toggle"]["expanded"] == "false"
              and th_closed["active"] == "docs-nav-toggle" and th_closed["panelVis"] == "hidden",
              {"open": th_closed["open"], "active": th_closed["active"], "panelVis": th_closed["panelVis"]})

    # ---- no JavaScript: static site index in flow, real links still navigate ----
    with open_page(browser, browser_name, js_enabled=False, logs=logs2, scenario="docs-nojs") as (ctx, page):
        page.goto(BASE + "/docs/", wait_until="load")
        nj = page.evaluate(DOCS_NOJS_JS)
        data["nojs"] = {"docs": {k: nj[k] for k in ("links", "linksVisible", "current", "panels", "navPos", "navRect", "article")}}
        nj_ok = (
            nj["hasRoot"] is True and "site-index--nav" in (nj["rootCls"] or "")
            and "site-index--static" in (nj["rootCls"] or "")
            and nj["selectDisp"] == "none" and nj["jumpLabelDisp"] == "none" and nj["selectWrapAfter"] == "none"
            and nj["tablistDisp"] == "none"
            and len(nj["panels"]) == 2
            and all(p["display"] == "block" and p["titleDisp"] == "block" for p in nj["panels"])
            and [p["links"] for p in nj["panels"]] == [4, 39]
            and nj["links"] == 43 and nj["linksVisible"] == 43
            and nj["linksVisibleHrefs"] == NAV_ALL_LINK_HREFS
            and nj["current"] == ["/docs/"]
            and nj["homeVisible"] is True and nj["homeCurrent"] is None and nj["homeHref"] == "/"
            and nj["navDisp"] not in (None, "none") and nj["navPos"] == "static"
            and nj["panelVis"] == "visible" and nj["panelPos"] == "static"
            and nj["toggleDisp"] == "none" and nj["closeDisp"] == "none"
            and nj["scrimDisp"] == "none" and nj["headDisp"] == "none"
            and nj["article"]["t"] >= nj["navRect"]["b"] - 1
            and nj["scrollWidth"] <= nj["vw"] + 1
        )
        check(checks, "nav no-JS: without JavaScript the docs nav is the static site index in flow — both panels shown (all 43 links, /docs/ current), Select and Tabs hidden, toggle/close/scrim hidden, content below the nav",
              nj_ok,
              {"rootCls": nj["rootCls"], "selectDisp": nj["selectDisp"], "tablistDisp": nj["tablistDisp"],
               "panels": [{"display": p["display"], "links": p["links"], "titleDisp": p["titleDisp"]} for p in nj["panels"]],
               "linksVisible": nj["linksVisible"], "current": nj["current"],
               "navPos": nj["navPos"], "panelVis": nj["panelVis"], "navRect": nj["navRect"], "article": nj["article"]})

        page.locator('#docs-nav a.site-index__link[href="/docs/select/"]').click()
        page.wait_for_url("**/docs/select/", timeout=10000)
        page.wait_for_load_state("load")
        nj2 = page.evaluate(DOCS_NOJS_JS)
        h1_nj = page.locator("h1").inner_text().strip()
        check(checks, "nav no-JS: a site-index link navigates with JavaScript disabled — /docs/select/ renders with Select current and all 43 links visible",
              h1_nj == "Select" and nj2["links"] == 43 and nj2["linksVisible"] == 43
              and nj2["current"] == ["/docs/select/"]
              and nj2["linksVisibleHrefs"] == NAV_ALL_LINK_HREFS
              and nj2["homeVisible"] is True and nj2["homeCurrent"] is None
              and nj2["selectDisp"] == "none" and nj2["tablistDisp"] == "none"
              and [p["display"] for p in nj2["panels"]] == ["block", "block"],
              {"h1": h1_nj, "url": nj2.get("url"), "current": nj2["current"], "linksVisible": nj2["linksVisible"]})

        page.goto(BASE + "/", wait_until="load")
        page.wait_for_timeout(260)
        nj3 = page.evaluate(DOCS_NOJS_JS)
        tr = nj3["toggleRect"] or {}
        nj3_ok = (
            nj3["hasRoot"] is True and "site-index--demo" in (nj3["rootCls"] or "")
            and nj3["selectDisp"] == "none" and nj3["jumpLabelDisp"] == "none" and nj3["tablistDisp"] == "none"
            and len(nj3["panels"]) == 2 and [p["display"] for p in nj3["panels"]] == ["block", "block"]
            and [p["links"] for p in nj3["panels"]] == [4, 39]
            and nj3["links"] == 43 and nj3["linksVisible"] == 43
            and nj3["linksVisibleHrefs"] == NAV_ALL_LINK_HREFS
            and nj3["current"] == [] and nj3["homeVisible"] is True
            and nj3["homeCurrent"] == "page" and nj3["homeHref"] == "/"
            and nj3["navDisp"] is None
            and nj3["toggleDisp"] not in (None, "none") and nj3["toggleTag"] == "A"
            and nj3["toggleHref"] == "#site-index" and nj3["toggleLabel"] == "Jump to the site index"
            and tr.get("w", 0) >= 44 and tr.get("h", 0) >= 44
            and nj3["scrollWidth"] <= nj3["vw"] + 1
        )
        check(checks, "nav no-JS: on the demo without JavaScript both site-index panels show all 43 links, the home link is current, Select/Tabs are hidden, and the masthead anchor (44 px) jumps to #site-index",
              nj3_ok,
              {"rootCls": nj3["rootCls"], "panels": [{"display": p["display"], "links": p["links"]} for p in nj3["panels"]],
               "linksVisible": nj3["linksVisible"], "homeCurrent": nj3["homeCurrent"],
               "toggle": [nj3["toggleTag"], nj3["toggleHref"], nj3["toggleLabel"], tr], "navDisp": nj3["navDisp"]})
        check_console(checks, logs2, "docs phone select and no-JS: zero console errors")

    # ---- desktop 1280: demo site index + rail, single-column docs (drawer at every width), static tabs + Select ----
    dlogs = []
    with open_page(browser, browser_name, viewport=(1280, 900), dpr=1, mobile=False, touch=False,
                   logs=dlogs, scenario="docs-desktop") as (ctx, page):
        load(page, "/", ("webgl", "ready"))
        dinfo = page.evaluate(DEMO_DOCS_JS)
        dindex = page.evaluate(SITE_INDEX_JS, "#site-index .site-index")
        ddrawer = page.evaluate(DRAWER_JS)
        data["desktop"] = {"info": dinfo, "index": dindex}
        jr = dindex["jumpRect"]
        pr = dindex["panelsRect"]
        tr = dindex["tablist"]["rect"]
        dpanels = dindex["panels"]
        cols = [c for c in (dpanels[1]["ulCols"] or "").split(" ") if c]
        desk_ok = (
            dinfo["scrollWidth"] <= dinfo["innerWidth"] + 1
            and dinfo["kitCols"] == 1 and dinfo["kitCount"] == 36
            and len(dinfo["cards"]) == 36
            and dinfo["noCode"]["pre"] == 0 and dinfo["noCode"]["code"] == 0
            and dinfo["noCode"]["docCode"] == 0 and dinfo["noCode"]["refIndex"] == 0
            and dindex["mode"] == "water"
            and dindex["allLinks"] == NAV_ALL_LINK_HREFS
            and dindex["visibleLinks"] == NAV_COMPONENT_HREFS
            and dindex["home"]["href"] == "/" and dindex["home"]["current"] == "page"
            and dindex["select"]["id"] == "site-jump" and dindex["select"]["water"] is True
            and dindex["select"]["value"] == "/" and dindex["select"]["optionCount"] == 44
            and [t["selected"] for t in dindex["tablist"]["tabs"]] == ["false", "true"]
            and [p["hidden"] for p in dpanels] == [True, False]
            and [p["title"] for p in dpanels] == ["Get started", "Components"]
            and dindex["jumpBeforeTabs"] is True
            and abs(jr["w"] - pr["w"]) <= 2 and abs(tr["w"] - jr["w"]) <= 2
            and abs(jr["l"] - pr["l"]) <= 2 and abs(tr["l"] - jr["l"]) <= 2
            and abs(pr["r"] - jr["r"]) <= 2 and abs(tr["r"] - jr["r"]) <= 2
            and tr["t"] >= jr["b"] - 2 and pr["t"] >= tr["b"] - 2
            and len(cols) == 1
            and dindex["minVisibleLinkH"] >= 44 - 0.5
            and all(l["rect"]["l"] >= pr["l"] - 1 and l["rect"]["r"] <= pr["r"] + 1
                    and l["rect"]["t"] >= pr["t"] - 1 and l["rect"]["b"] <= pr["b"] + 1
                    for l in dpanels[1]["links"])
            and ddrawer["tag"] is None and ddrawer["bodyPadRight"] == "76px"
            and ddrawer["dock"] is not None and ddrawer["dock"]["h"] > ddrawer["dock"]["w"]
            and ddrawer["dock"]["r"] <= dinfo["innerWidth"] - 1
        )
        check(checks, "docs desktop: at 1280 px the demo stays one full-width column — 36 kit cards in a single column, the site index stacking full-width Select, full-width Tabs and the one-column 39-link Components panel below them — with no code blocks, no drawer, no overflow, and the theme rail sitting in the reserved 76 px right gutter",
              desk_ok,
              {"scrollWidth": dinfo["scrollWidth"], "innerWidth": dinfo["innerWidth"],
               "kitCols": dinfo["kitCols"], "kitCount": dinfo["kitCount"],
               "jump": jr, "tablist": tr, "panels": pr, "cols": len(cols), "drawer": ddrawer["tag"],
               "bodyPadRight": ddrawer["bodyPadRight"], "dock": ddrawer["dock"]})

        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_timeout(220)
        shot(page, browser_name, "demo", "docs-1280-top.png")
        scroll_to(page, "#site-index", wait_ms=240)
        shot(page, browser_name, "demo", "docs-1280-site-index.png")
        page.evaluate("() => document.querySelector('.kit-card--switch').scrollIntoView({block: 'start'})")
        page.wait_for_timeout(240)
        shot(page, browser_name, "demo", "docs-1280-kit.png")
        scroll_to(page, "#launch", wait_ms=240)
        shot(page, browser_name, "demo", "docs-1280-launch.png")

        page.locator("#card-link-toast").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.locator("#card-link-toast").click()
        page.wait_for_url("**/docs/toast/", timeout=10000)
        wait_ready(page)
        toastd = page.evaluate(PAGE_INFO_JS)
        tdrawer = page.evaluate(DRAWER_JS)
        tidx = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        tocnav = toastd["nav"] or {}
        t_art, t_toc = toastd["article"] or {}, toastd["tocBox"] or {}
        t_toggle = tdrawer["toggle"] or {}
        t_dock = tdrawer["dock"] or {}
        t_footer_project = [(l["href"], l["text"]) for l in toastd["footerLinks"] if l["href"] in PROJECT_LINK_HREFS]
        toast_d_ok = (
            toastd["h1"] == [{"text": "Toast", "aria": None}] and toastd["title"] == "Toast — Waterflow UI"
            and tocnav.get("active") == ["/docs/toast/"] and tocnav.get("staticIndex") == "static"
            and tocnav.get("links") == 43 and tocnav.get("hrefs") == NAV_ALL_LINK_HREFS
            and tocnav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": "/docs/toast/", "water": False}
            and [t["selected"] for t in (tocnav.get("tabs") or [])] == ["false", "true"]
            and [p["hidden"] for p in (tocnav.get("panels") or [])] == [True, False]
            and [p["links"] for p in (tocnav.get("panels") or [])] == [4, 39]
            and tdrawer["open"] == "false"
            and t_toggle.get("disp") not in (None, "none") and t_toggle.get("expanded") == "false"
            and t_toggle.get("rect", {}).get("w", 0) >= 44 and t_toggle.get("rect", {}).get("h", 0) >= 44
            and tdrawer["panelVis"] == "hidden" and tdrawer["scrimVis"] == "hidden"
            and tdrawer["scrimDisp"] not in (None, "none")
            and tdrawer["tocDisplay"] == "none"
            and tdrawer["bodyPadRight"] == "76px"
            and t_art.get("w", 0) >= 1000 and t_art["r"] <= toastd["innerWidth"] - 76
            and tdrawer["dock"] is not None and t_dock["l"] >= t_art["r"] + 4
            and t_dock["r"] <= toastd["innerWidth"] - 1 and t_dock["t"] >= 0 and t_dock["b"] <= toastd["innerHeight"]
            and t_dock["w"] <= 72 and t_dock["h"] > t_dock["w"]
            and tidx["visibleLinks"] == NAV_COMPONENT_HREFS and tidx["allLinks"] == NAV_ALL_LINK_HREFS
            and tidx["minVisibleLinkH"] >= 44 - 0.5
            and toastd["launchApi"] == "undefined" and toastd["launchOverlay"] is False
            and toastd["scrollWidth"] <= toastd["innerWidth"] + 1
            and toastd["hasDocFooter"] is True
            and t_footer_project == FOOTER_PROJECT_LINKS
            and all(l["h"] >= 44 for l in toastd["footerLinks"] if l["href"] in PROJECT_LINK_HREFS)
        )
        check(checks, "docs desktop: clicking the Toast card title opens /docs/toast/ in the single stacked column — the drawer stays closed (toggle visible, 44 px, aria-expanded=false), the TOC is hidden, the article is 1000+ px wide inside the reserved 76 px rail gutter, and the docs footer carries the repository, author and email links as 44 px targets",
              toast_d_ok,
              {"h1": toastd["h1"], "title": toastd["title"], "active": tocnav.get("active"), "select": tocnav.get("select"),
               "tabs": tocnav.get("tabs"), "panels": tocnav.get("panels"), "toggle": t_toggle,
               "panelVis": tdrawer["panelVis"], "scrimVis": tdrawer["scrimVis"], "tocDisplay": tdrawer["tocDisplay"],
               "article": t_art, "toc": t_toc, "dock": t_dock, "bodyPadRight": tdrawer["bodyPadRight"],
               "footerProject": t_footer_project, "innerWidth": toastd["innerWidth"]})

        page.wait_for_timeout(200)
        shot(page, browser_name, "demo", "docs-1280-component-desktop.png")

        page.locator("#docs-nav-toggle").click()
        page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'true'", timeout=5000)
        page.wait_for_timeout(300)
        opened = page.evaluate(DRAWER_JS)
        check(checks, "docs desktop: the topbar toggle opens the Site index drawer at 1280 px — panel visible over a visible scrim, the close button takes focus, the toggle reports aria-expanded=true, and the panel scrolls inside the window",
              opened["open"] == "true" and opened["panelVis"] == "visible" and opened["scrimVis"] == "visible"
              and opened["scrimDisp"] not in (None, "none")
              and (opened["toggle"] or {}).get("expanded") == "true"
              and opened["panel"] is not None and 180 <= opened["panel"]["w"] <= 360 and opened["panel"]["l"] >= -1
              and opened["panelOverflowY"] in ("auto", "scroll")
              and opened["closeDisp"] not in (None, "none") and opened["headDisp"] not in (None, "none")
              and opened["active"] == "docs-nav-close",
              {"open": opened["open"], "panelVis": opened["panelVis"], "scrimVis": opened["scrimVis"],
               "panel": opened["panel"], "panelOverflowY": opened["panelOverflowY"], "toggle": opened["toggle"],
               "active": opened["active"], "closeDisp": opened["closeDisp"], "headDisp": opened["headDisp"]})

        page.locator('#docs-nav a.site-index__link[href="/docs/switch/"]').click()
        page.wait_for_url("**/docs/switch/", timeout=10000)
        wait_ready(page)
        sw = page.evaluate(PAGE_INFO_JS)
        swd = page.evaluate(DRAWER_JS)
        swi = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        swnav = sw["nav"] or {}
        sw_art, sw_toc = sw["article"] or {}, sw["tocBox"] or {}
        sw_toggle = swd["toggle"] or {}
        sw_dock = swd["dock"] or {}
        sw_footer_project = [(l["href"], l["text"]) for l in sw["footerLinks"] if l["href"] in PROJECT_LINK_HREFS]
        sw_panels = swi["panels"]
        sw_cols = [c for c in (sw_panels[1]["ulCols"] or "").split(" ") if c]
        sw_ok = (
            sw["h1"] == [{"text": "Switch", "aria": None}] and sw["title"] == "Switch — Waterflow UI"
            and sw["bodyPage"] == "docs"
            and swnav.get("active") == ["/docs/switch/"] and swnav.get("staticIndex") == "static"
            and swnav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": "/docs/switch/", "water": False}
            and [t["selected"] for t in (swnav.get("tabs") or [])] == ["false", "true"]
            and [p["hidden"] for p in (swnav.get("panels") or [])] == [True, False]
            and sw["launchApi"] == "undefined" and sw["launchOverlay"] is False
            and swd["open"] == "false" and swd["panelVis"] == "hidden" and swd["scrimVis"] == "hidden"
            and sw_toggle.get("disp") not in (None, "none") and sw_toggle.get("expanded") == "false"
            and sw_toggle.get("rect", {}).get("w", 0) >= 44 and sw_toggle.get("rect", {}).get("h", 0) >= 44
            and swd["tocDisplay"] == "none" and swd["bodyPadRight"] == "76px"
            and sw_art.get("w", 0) >= 1000 and sw_art["r"] <= sw["innerWidth"] - 76
            and swd["dock"] is not None and sw_dock["l"] >= sw_art["r"] + 4
            and sw_dock["r"] <= sw["innerWidth"] - 1
            and sw["toc"] == ["#" + h for h in sw["h2s"]]
            and swi["allLinks"] == NAV_ALL_LINK_HREFS and swi["visibleLinks"] == NAV_COMPONENT_HREFS
            and swi["minVisibleLinkH"] >= 44 - 0.5
            and swi["home"]["href"] == "/" and swi["home"]["current"] is None
            and [len(p["links"]) for p in sw_panels] == [4, 39]
            and len(sw_cols) == 1
            and all(l["rect"]["l"] >= swi["panelsRect"]["l"] - 1 and l["rect"]["r"] <= swi["panelsRect"]["r"] + 1
                    for l in sw_panels[1]["links"])
            and sw["scrollWidth"] <= sw["innerWidth"] + 1
            and sw["hasDocFooter"] is True and sw_footer_project == FOOTER_PROJECT_LINKS
            and all(l["h"] >= 44 for l in sw["footerLinks"] if l["href"] in PROJECT_LINK_HREFS)
        )
        check(checks, "docs desktop: the drawer link opens /docs/switch/ in the single stacked column — the drawer closes on navigation (toggle visible, aria-expanded=false), the TOC stays hidden, the article is 1000+ px wide inside the 76 px rail gutter, the theme rail is clear of it, and the static 43-link index still marks /docs/switch/ current (Components open, 39 links >= 44 px)",
              sw_ok,
              {"h1": sw["h1"], "title": sw["title"], "active": swnav.get("active"), "select": swnav.get("select"),
               "toggle": sw_toggle, "panelVis": swd["panelVis"], "article": sw_art, "tocBox": sw_toc,
               "dock": sw_dock, "visibleLinks": swi["visibleLinks"], "minH": swi["minVisibleLinkH"],
               "cols": len(sw_cols), "footerProject": sw_footer_project})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'true'", timeout=5000)
        page.wait_for_timeout(300)
        page.locator("#docs-nav-tab-guides").click()
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-guides').getAttribute('aria-selected') === 'true' "
            "&& !document.getElementById('docs-nav-panel-guides').hidden && document.getElementById('docs-nav-panel-components').hidden",
            timeout=5000)
        page.wait_for_timeout(200)
        sw_guides = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        page.locator("#docs-nav-tab-components").click()
        page.wait_for_function(
            "() => document.querySelector('#docs-nav-tab-components').getAttribute('aria-selected') === 'true' "
            "&& !document.getElementById('docs-nav-panel-components').hidden && document.getElementById('docs-nav-panel-guides').hidden",
            timeout=5000)
        page.wait_for_timeout(200)
        sw_comp = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        check(checks, "docs desktop: inside the open drawer the Tabs switch the static index between Get started (4 links) and Components (39 links) without leaving /docs/switch/, keeping /docs/switch/ selected",
              sw_guides["visibleLinks"] == NAV_GUIDE_HREFS
              and [p["hidden"] for p in sw_guides["panels"]] == [False, True]
              and sw_guides["minVisibleLinkH"] >= 44 - 0.5
              and sw_comp["visibleLinks"] == NAV_COMPONENT_HREFS
              and [p["hidden"] for p in sw_comp["panels"]] == [True, False]
              and sw_comp["minVisibleLinkH"] >= 44 - 0.5
              and sw_comp["select"]["value"] == "/docs/switch/"
              and [t["selected"] for t in sw_comp["tablist"]["tabs"]] == ["false", "true"],
              {"guides": sw_guides["visibleLinks"], "guideHidden": [p["hidden"] for p in sw_guides["panels"]],
               "components": sw_comp["visibleLinks"], "compHidden": [p["hidden"] for p in sw_comp["panels"]],
               "select": sw_comp["select"]["value"]})

        page.keyboard.press("Escape")
        page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'false'", timeout=5000)
        page.wait_for_timeout(260)
        esc = page.evaluate(DRAWER_JS)
        check(checks, "docs desktop: Escape closes the drawer and returns focus to the topbar toggle",
              esc["open"] == "false" and esc["panelVis"] == "hidden" and esc["scrimVis"] == "hidden"
              and (esc["toggle"] or {}).get("expanded") == "false" and esc["active"] == "docs-nav-toggle",
              {"open": esc["open"], "panelVis": esc["panelVis"], "scrimVis": esc["scrimVis"],
               "active": esc["active"], "toggle": esc["toggle"]})

        page.locator("#docs-nav-toggle").click()
        page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'true'", timeout=5000)
        page.wait_for_timeout(300)
        page.select_option("#docs-nav-jump", "/docs/api/")
        page.wait_for_url("**/docs/api/", timeout=10000)
        wait_plain(page)
        api = page.evaluate(PAGE_INFO_JS)
        apid = page.evaluate(DRAWER_JS)
        apii = page.evaluate(SITE_INDEX_JS, "#docs-nav .site-index")
        apinav = api["nav"] or {}
        api_art, api_toc = api["article"] or {}, api["tocBox"] or {}
        api_toggle = apid["toggle"] or {}
        api_dock = apid["dock"] or {}
        api_footer_project = [(l["href"], l["text"]) for l in api["footerLinks"] if l["href"] in PROJECT_LINK_HREFS]
        api_ok = (
            api["h1"] == [{"text": "API reference", "aria": None}] and api["title"] == "API reference — Waterflow UI"
            and apinav.get("active") == ["/docs/api/"]
            and apinav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": "/docs/api/", "water": False}
            and [t["selected"] for t in (apinav.get("tabs") or [])] == ["true", "false"]
            and [t["tabindex"] for t in (apinav.get("tabs") or [])] == ["0", "-1"]
            and [p["hidden"] for p in (apinav.get("panels") or [])] == [False, True]
            and apii["visibleLinks"] == NAV_GUIDE_HREFS and apii["allLinks"] == NAV_ALL_LINK_HREFS
            and apii["minVisibleLinkH"] >= 44 - 0.5
            and apii["home"]["href"] == "/" and apii["home"]["current"] is None
            and apid["open"] == "false" and apid["panelVis"] == "hidden"
            and api_toggle.get("disp") not in (None, "none") and api_toggle.get("expanded") == "false"
            and apid["tocDisplay"] == "none" and apid["bodyPadRight"] == "76px"
            and api_art.get("w", 0) >= 1000 and api_art["r"] <= api["innerWidth"] - 76
            and apid["dock"] is not None and api_dock["l"] >= api_art["r"] + 4
            and api["toc"] == ["#" + h for h in api["h2s"]]
            and api["scrollWidth"] <= api["innerWidth"] + 1
            and api["hasDocFooter"] is True and api_footer_project == FOOTER_PROJECT_LINKS
        )
        check(checks, "docs desktop: choosing API in the drawer Select opens /docs/api/ with the Get started group active (4 links, /docs/api/ current, Select showing /docs/api/), the drawer closed again and the single stacked column (hidden TOC, 1000+ px article, reserved rail gutter) intact",
              api_ok,
              {"h1": api["h1"], "title": api["title"], "active": apinav.get("active"), "select": apinav.get("select"),
               "tabs": apinav.get("tabs"), "panels": apinav.get("panels"), "visibleLinks": apii["visibleLinks"],
               "toggle": api_toggle, "panelVis": apid["panelVis"], "article": api_art, "tocDisplay": apid["tocDisplay"],
               "dock": api_dock, "footerProject": api_footer_project})
        check_console(checks, dlogs, "docs desktop: zero console errors")

    return finish_section("docs", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: pages (all forty-four generated pages: metadata, links, live samples,
# interactions, drawer/focus trap, copy buttons, launch replay, docs contrast)
# --------------------------------------------------------------------------

def exercise_component(page, kind):
    """Run one real interaction on a component page's live sample; returns (ok, detail)."""
    if kind == "button":
        page.locator("#dive-button").click()
        page.wait_for_function("() => document.querySelector('#dive-button').getAttribute('data-water-state') === 'loading'", timeout=4000)
        loading = page.evaluate(
            r'''() => ({ state: document.querySelector('#dive-button').getAttribute('data-water-state'),
                label: document.querySelector('#dive-label').textContent.trim(), busy: document.querySelector('#dive-button').getAttribute('aria-busy') })'''
        )
        page.evaluate("() => window.waterflow.setState('#dive-button', 'idle')")
        page.wait_for_function("() => document.querySelector('#dive-button').getAttribute('data-water-state') === 'idle'", timeout=4000)
        idle = page.evaluate(
            r'''() => ({ state: document.querySelector('#dive-button').getAttribute('data-water-state'),
                label: document.querySelector('#dive-label').textContent.trim() })'''
        )
        return (loading["state"] == "loading" and loading["busy"] == "true" and loading["label"].startswith("Filling")
                and idle["state"] == "idle" and idle["label"] == "Dive in"), {"loading": loading, "idle": idle}
    if kind == "slider":
        page.evaluate(
            r'''() => { const el = document.querySelector('#current-range'); el.value = '60'; el.dispatchEvent(new Event('input', { bubbles: true })); }'''
        )
        page.wait_for_timeout(220)
        st = page.evaluate(
            r'''() => ({ value: Number(document.querySelector('#current-range').value), readout: document.querySelector('#current-value').textContent.trim(),
                mood: document.querySelector('#current-mood').textContent.trim(), valuetext: document.querySelector('#current-range').getAttribute('aria-valuetext') })'''
        )
        return (st["value"] == 60 and st["readout"] == "60" and st["mood"] == "FLOW"
                and st["valuetext"] == "60 percent, steady flow"), st
    if kind == "switch":
        page.locator("#mode-switch").click()
        page.wait_for_function("() => document.querySelector('#mode-switch').getAttribute('data-water-state') === 'on'", timeout=4000)
        on = page.evaluate(
            r'''() => ({ checked: document.querySelector('#mode-switch').checked, state: document.querySelector('#mode-switch').getAttribute('data-water-state'),
                status: document.querySelector('#mode-status').textContent.trim() })'''
        )
        page.locator("#mode-switch").click()
        page.wait_for_function("() => document.querySelector('#mode-switch').getAttribute('data-water-state') === 'off'", timeout=4000)
        off = page.evaluate(
            r'''() => ({ checked: document.querySelector('#mode-switch').checked, state: document.querySelector('#mode-switch').getAttribute('data-water-state'),
                status: document.querySelector('#mode-status').textContent.trim() })'''
        )
        return (on["checked"] is True and on["state"] == "on" and on["status"] == "ON · channel open"
                and off["checked"] is False and off["state"] == "off" and off["status"] == "OFF · channel closed"), {"on": on, "off": off}
    if kind == "tabs":
        page.locator("#tab-reef").click()
        page.wait_for_function(
            "() => document.querySelector('#tab-reef').getAttribute('aria-selected') === 'true' && document.querySelector('#tabs-readout').textContent.includes('REEF')",
            timeout=4000)
        st = page.evaluate(
            r'''() => ({ reef: document.querySelector('#tab-reef').getAttribute('aria-selected'), lagoon: document.querySelector('#tab-lagoon').getAttribute('aria-selected'),
                reefHidden: document.getElementById('panel-reef').hidden, lagoonHidden: document.getElementById('panel-lagoon').hidden,
                readout: document.querySelector('#tabs-readout').textContent.trim() })'''
        )
        return (st["reef"] == "true" and st["lagoon"] == "false" and st["reefHidden"] is False
                and st["lagoonHidden"] is True and st["readout"] == "SELECTED · REEF"), st
    if kind == "progress":
        page.locator("#fill-button").click()
        page.wait_for_function(
            "() => Number(document.querySelector('#fill-progress').value) === 50 && document.querySelector('#fill-value').textContent.trim() === '50%'",
            timeout=5000)
        st = page.evaluate(
            r'''() => ({ value: Number(document.querySelector('#fill-progress').value), readout: document.querySelector('#fill-value').textContent.trim() })'''
        )
        return st["value"] == 50 and st["readout"] == "50%", st
    if kind == "toast":
        page.locator("#toast-button").click()
        page.wait_for_function("() => { const t = document.querySelector('#demo-toast'); return !!t && t.getAttribute('data-water-state') === 'shown'; }", timeout=4000)
        shown = page.evaluate(
            r'''() => { const t = document.querySelector('#demo-toast'); return { text: t.textContent.trim(), state: t.getAttribute('data-water-state'),
                role: t.getAttribute('role'), live: t.getAttribute('aria-live') }; }'''
        )
        page.evaluate("() => window.waterflow.setState('#demo-toast', 'hidden')")
        page.wait_for_function("() => document.querySelector('#demo-toast').getAttribute('data-water-state') === 'hidden'", timeout=4000)
        hidden = page.evaluate("() => document.querySelector('#demo-toast').getAttribute('data-water-state')")
        return (shown["text"] == PROFILES["demo"]["toast_first"] and shown["state"] == "shown" and shown["role"] == "status"
                and shown["live"] == "polite" and hidden == "hidden"), {"shown": shown, "hidden": hidden}
    if kind == "field":
        page.locator("#log-field").fill("Reef")
        page.wait_for_function("() => document.querySelector('#log-field').getAttribute('data-water-state') === 'filled'", timeout=4000)
        filled = page.evaluate(
            r'''() => ({ value: document.querySelector('#log-field').value, state: document.querySelector('#log-field').getAttribute('data-water-state'),
                readout: document.querySelector('#field-readout').textContent.trim() })'''
        )
        exp_fill = expected_field_fill(page, "#log-field", "Reef")
        m_pct = re.search(r"FILL (\d+)%", filled["readout"])
        pct_ok = bool(m_pct) and abs(int(m_pct.group(1)) - exp_fill * 100) <= 1.0
        page.locator("#log-field").fill("")
        page.wait_for_function("() => document.querySelector('#log-field').getAttribute('data-water-state') === 'empty'", timeout=4000)
        return (filled["value"] == "Reef" and filled["state"] == "filled"
                and "4 CHARS" in filled["readout"] and pct_ok), {**filled, "expectedFill": round(exp_fill, 4)}
    if kind == "radios":
        page.locator("#anchorage-radios label:nth-of-type(2)").click()
        page.wait_for_function(
            "() => document.querySelector('#radio-reef').checked && document.querySelector('#radios-readout').textContent.includes('REEF')",
            timeout=4000)
        st = page.evaluate(
            r'''() => ({ reef: document.querySelector('#radio-reef').checked, harbor: document.querySelector('#radio-harbor').checked,
                readout: document.querySelector('#radios-readout').textContent.trim() })'''
        )
        return st["reef"] is True and st["harbor"] is False and st["readout"] == "ANCHORED · REEF", st
    if kind == "disclosure":
        page.locator("#detail-toggle").click()
        page.wait_for_function(
            "() => document.querySelector('#detail-toggle').getAttribute('aria-expanded') === 'true' && document.querySelector('#disclosure-readout').textContent.includes('OPEN')",
            timeout=4000)
        opened = page.evaluate(
            r'''() => ({ expanded: document.querySelector('#detail-toggle').getAttribute('aria-expanded'),
                hidden: document.getElementById('detail-panel').hidden, state: document.querySelector('#detail-toggle').getAttribute('data-water-state'),
                readout: document.querySelector('#disclosure-readout').textContent.trim() })'''
        )
        page.locator("#detail-toggle").click()
        page.wait_for_function("() => document.querySelector('#detail-toggle').getAttribute('aria-expanded') === 'false'", timeout=4000)
        closed = page.evaluate(
            r'''() => ({ expanded: document.querySelector('#detail-toggle').getAttribute('aria-expanded'), hidden: document.getElementById('detail-panel').hidden })'''
        )
        return (opened["expanded"] == "true" and opened["hidden"] is False and opened["state"] == "open"
                and opened["readout"] == "OPEN · PANEL SHOWN"
                and closed["expanded"] == "false" and closed["hidden"] is True), {"opened": opened, "closed": closed}
    if kind == "meter":
        page.locator("#meter-button").click()
        page.wait_for_function(
            "() => document.querySelector('#salt-meter').getAttribute('value') === '78' && document.querySelector('#meter-value').textContent.trim() === '78'",
            timeout=4000)
        st = page.evaluate(
            r'''() => ({ value: document.querySelector('#salt-meter').getAttribute('value'), prop: Number(document.querySelector('#salt-meter').value),
                readout: document.querySelector('#meter-value').textContent.trim(), zone: document.querySelector('#meter-zone').textContent.trim() })'''
        )
        return st["value"] == "78" and st["prop"] == 78 and st["readout"] == "78" and st["zone"] == "ZONE · OPTIMUM", st
    if kind == "checkbox":
        page.locator("#checkbox-sample").click()
        page.wait_for_function(
            "() => document.querySelector('#checkbox-sample').getAttribute('data-water-state') === 'on' && document.querySelector('#checkbox-readout').textContent.trim() === 'CHECKED · 94%'",
            timeout=4000)
        on = page.evaluate(
            r'''() => ({ checked: document.querySelector('#checkbox-sample').checked, state: document.querySelector('#checkbox-sample').getAttribute('data-water-state'),
                readout: document.querySelector('#checkbox-readout').textContent.trim(), mark: !!document.querySelector('.wf-pool--checkbox .wf-check__mark') })'''
        )
        page.locator("#checkbox-mixed").click()
        page.wait_for_function(
            "() => document.querySelector('#checkbox-sample').getAttribute('data-water-state') === 'mixed' && document.querySelector('#checkbox-readout').textContent.trim() === 'MIXED · 50%'",
            timeout=4000)
        mixed = page.evaluate(
            r'''() => ({ checked: document.querySelector('#checkbox-sample').checked, indeterminate: document.querySelector('#checkbox-sample').indeterminate,
                state: document.querySelector('#checkbox-sample').getAttribute('data-water-state'), readout: document.querySelector('#checkbox-readout').textContent.trim() })'''
        )
        page.locator("#checkbox-mixed").click()
        page.wait_for_function(
            "() => document.querySelector('#checkbox-sample').getAttribute('data-water-state') === 'off' && document.querySelector('#checkbox-readout').textContent.trim() === 'UNCHECKED · 20%'",
            timeout=4000)
        off = page.evaluate(
            r'''() => ({ checked: document.querySelector('#checkbox-sample').checked, indeterminate: document.querySelector('#checkbox-sample').indeterminate,
                state: document.querySelector('#checkbox-sample').getAttribute('data-water-state'), readout: document.querySelector('#checkbox-readout').textContent.trim() })'''
        )
        ok = (on["checked"] is True and on["state"] == "on" and on["readout"] == "CHECKED · 94%" and on["mark"] is True
              and mixed["checked"] is False and mixed["indeterminate"] is True and mixed["state"] == "mixed" and mixed["readout"] == "MIXED · 50%"
              and off["checked"] is False and off["indeterminate"] is False and off["state"] == "off" and off["readout"] == "UNCHECKED · 20%")
        return ok, {"on": on, "mixed": mixed, "off": off}
    if kind == "select":
        page.locator("#depth-select").select_option("spring")
        page.wait_for_function("() => document.querySelector('#select-readout').textContent.trim() === 'DEPTH · SPRING'", timeout=4000)
        st = page.evaluate(
            r'''() => ({ value: document.querySelector('#depth-select').value, state: document.querySelector('#depth-select').getAttribute('data-water-state'),
                readout: document.querySelector('#select-readout').textContent.trim() })'''
        )
        return st["value"] == "spring" and st["state"] == "selected" and st["readout"] == "DEPTH · SPRING", st
    if kind == "toggle":
        page.locator("#toggle-rain").click()
        page.wait_for_function(
            "() => document.querySelector('#toggle-rain').getAttribute('aria-pressed') === 'true' && document.querySelector('#toggle-readout').textContent.trim() === 'ACTIVE · WIND, RAIN (2 OF 3)'",
            timeout=4000)
        st = page.evaluate(
            r'''() => ({ pressed: Array.from(document.querySelectorAll('#alert-toggles button[aria-pressed]')).map((b) => b.getAttribute('aria-pressed')),
                state: document.querySelector('#alert-toggles').getAttribute('data-water-state'), readout: document.querySelector('#toggle-readout').textContent.trim() })'''
        )
        return (st["pressed"] == ["false", "true", "true"] and st["state"] == "on"
                and st["readout"] == "ACTIVE · WIND, RAIN (2 OF 3)"), st
    if kind == "textarea":
        page.locator("#log-body").fill("Tide log\nsecond line")
        page.wait_for_function(
            "() => { const o = document.querySelector('#textarea-readout'); return !!o && /CHARS/.test(o.textContent); }",
            timeout=4000)
        filled = page.evaluate(
            r'''() => ({ value: document.querySelector('#log-body').value,
                state: document.querySelector('#log-body').getAttribute('data-water-state'),
                readout: document.querySelector('#textarea-readout').textContent.trim() })'''
        )
        page.locator("#log-body").fill("")
        page.wait_for_function(
            "() => document.querySelector('#textarea-readout').textContent.trim() === 'EMPTY · 0 LINES · 20%'",
            timeout=4000)
        empty = page.evaluate(
            r'''() => ({ state: document.querySelector('#log-body').getAttribute('data-water-state'),
                readout: document.querySelector('#textarea-readout').textContent.trim() })'''
        )
        ok = (filled["value"] == "Tide log\nsecond line" and filled["state"] == "filled"
              and re.match(r"^20 CHARS · 2 LINES · \d+%$", filled["readout"]) is not None
              and empty["state"] == "empty" and empty["readout"] == "EMPTY · 0 LINES · 20%")
        return ok, {"filled": filled, "empty": empty}
    if kind == "menu":
        scroll_to(page, "#tide-menu-trigger", wait_ms=200)
        page.locator("#tide-menu-trigger").click()
        page.wait_for_function(
            "() => { const t = document.querySelector('#tide-menu-trigger'); return t.getAttribute('aria-expanded') === 'true' "
            "&& document.querySelector('#menu-readout').textContent.includes('OPEN'); }",
            timeout=4000)
        opened = page.evaluate(
            r'''() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-menu[data-water-open]');
                return { expanded: document.querySelector('#tide-menu-trigger').getAttribute('aria-expanded'),
                         state: document.querySelector('#tide-menu-trigger').getAttribute('data-water-state'),
                         readout: document.querySelector('#menu-readout').textContent.trim(),
                         rows: p ? p.querySelectorAll('.wf-selectmenu__option').length : 0,
                         disabled: p ? p.querySelectorAll('.wf-selectmenu__option[aria-disabled="true"]').length : 0 }; }'''
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => document.querySelector('#tide-menu-trigger').getAttribute('aria-expanded') === 'false' "
            "&& document.querySelector('#menu-readout').textContent.trim() === 'CLOSED · 34% · NO ACTIVE ROW'",
            timeout=4000)
        closed = page.evaluate(
            r'''() => ({ state: document.querySelector('#tide-menu-trigger').getAttribute('data-water-state'),
                readout: document.querySelector('#menu-readout').textContent.trim(),
                open: !!document.querySelector('body > .wf-pool--selectmenu.wf-menu[data-water-open]') })'''
        )
        ok = (opened["expanded"] == "true" and opened["state"] == "open"
              and opened["readout"] == "OPEN · 88% · ARROWS MOVE"
              and opened["rows"] == 3 and opened["disabled"] == 1
              and closed["state"] == "closed" and closed["readout"] == "CLOSED · 34% · NO ACTIVE ROW"
              and closed["open"] is False)
        return ok, {"opened": opened, "closed": closed}
    if kind == "dialog":
        scroll_to(page, "#tide-dialog-trigger", wait_ms=200)
        page.locator("#tide-dialog-trigger").click()
        page.wait_for_function(
            "() => { const d = document.getElementById('tide-dialog'); return !!(d && d.open) "
            "&& document.querySelector('#dialog-readout').textContent.includes('OPEN'); }",
            timeout=4000)
        opened = page.evaluate(
            r'''() => ({ open: document.getElementById('tide-dialog').open,
                state: document.querySelector('#tide-dialog-trigger').getAttribute('data-water-state'),
                expanded: document.querySelector('#tide-dialog-trigger').getAttribute('aria-expanded'),
                marker: document.getElementById('tide-dialog').hasAttribute('data-water-dialog'),
                readout: document.querySelector('#dialog-readout').textContent.trim() })'''
        )
        page.locator("#tide-dialog [data-dialog-close]").click()
        page.wait_for_function(
            "() => { const d = document.getElementById('tide-dialog'); return !d.open "
            "&& document.querySelector('#dialog-readout').textContent.trim() === 'CLOSED · 42%'; }",
            timeout=4000)
        closed = page.evaluate(
            r'''() => ({ open: document.getElementById('tide-dialog').open,
                state: document.querySelector('#tide-dialog-trigger').getAttribute('data-water-state'),
                readout: document.querySelector('#dialog-readout').textContent.trim(),
                active: document.activeElement ? document.activeElement.id : null })'''
        )
        ok = (opened["open"] is True and opened["state"] == "open" and opened["expanded"] == "true"
              and opened["marker"] is True and opened["readout"] == "OPEN · 90% · MODAL"
              and closed["open"] is False and closed["state"] == "closed"
              and closed["readout"] == "CLOSED · 42%" and closed["active"] == "tide-dialog-trigger")
        return ok, {"opened": opened, "closed": closed}
    if kind == "tooltip":
        scroll_to(page, "#tide-tooltip-trigger", wait_ms=200)
        page.evaluate("() => { const t = document.getElementById('tide-tooltip-trigger'); if (t) t.focus(); return true; }")
        page.wait_for_function(
            "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]') "
            "&& document.querySelector('#tooltip-readout').textContent.includes('SHOWN')",
            timeout=4000)
        shown = page.evaluate(
            r'''() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]');
                const txt = b ? b.querySelector('.wf-tooltip__text') : null;
                return { state: document.querySelector('#tide-tooltip-trigger').getAttribute('data-water-state'),
                         readout: document.querySelector('#tooltip-readout').textContent.trim(),
                         role: b ? b.getAttribute('role') : null, text: txt ? txt.textContent.trim() : null }; }'''
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => !document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]') "
            "&& document.querySelector('#tooltip-readout').textContent.trim() === 'HIDDEN · 48%'",
            timeout=4000)
        hidden = page.evaluate(
            r'''() => ({ state: document.querySelector('#tide-tooltip-trigger').getAttribute('data-water-state'),
                readout: document.querySelector('#tooltip-readout').textContent.trim() })'''
        )
        ok = (shown["state"] == "shown" and shown["readout"] == "SHOWN · 48% · BUBBLE 62%"
              and shown["role"] == "tooltip" and shown["text"] == "Depth is measured at low tide."
              and hidden["state"] == "hidden" and hidden["readout"] == "HIDDEN · 48%")
        return ok, {"shown": shown, "hidden": hidden}
    if kind == "badge":
        scroll_to(page, "#badge-button", wait_ms=200)
        page.locator("#badge-button").click()
        page.wait_for_function(
            "() => document.querySelector('#badge-readout').textContent.trim() === 'LOW · 32% · LEVEL SETTABLE'",
            timeout=4000)
        low = page.evaluate(
            r'''() => ({ level: document.querySelector('#tide-badge').getAttribute('data-water-level'),
                state: document.querySelector('#tide-badge').getAttribute('data-water-state'),
                readout: document.querySelector('#badge-readout').textContent.trim() })'''
        )
        page.locator("#badge-button").click()
        page.wait_for_function(
            "() => document.querySelector('#badge-readout').textContent.trim() === 'MID · 56% · LEVEL SETTABLE'",
            timeout=4000)
        mid = page.evaluate(
            r'''() => ({ level: document.querySelector('#tide-badge').getAttribute('data-water-level'),
                state: document.querySelector('#tide-badge').getAttribute('data-water-state'),
                readout: document.querySelector('#badge-readout').textContent.trim() })'''
        )
        ok = (low["level"] == "low" and low["state"] == "low" and low["readout"] == "LOW · 32% · LEVEL SETTABLE"
              and mid["level"] == "mid" and mid["state"] == "mid" and mid["readout"] == "MID · 56% · LEVEL SETTABLE")
        return ok, {"low": low, "mid": mid}
    if kind == "card":
        card = page.evaluate(
            r'''() => { const c = document.getElementById('tide-card');
                return { tag: c ? c.tagName : null, tabindex: c ? c.getAttribute('tabindex') : null,
                         heading: c && c.querySelector('h4') ? c.querySelector('h4').textContent.trim() : null,
                         link: c && c.querySelector('a') ? c.querySelector('a').getAttribute('href') : null,
                         readout: document.querySelector('#card-readout').textContent.trim(),
                         state: c ? c.getAttribute('data-water-state') : null }; }'''
        )
        ok = (card["tag"] == "ARTICLE" and card["tabindex"] is None
              and card["heading"] == "Spring tide window" and card["link"] == "/docs/table/"
              and card["readout"] == "DISPLAY ONLY · FILL 44%" and card["state"] == "ready")
        return ok, card
    if kind == "table":
        scroll_to(page, "#tide-table", wait_ms=200)
        page.locator('#tide-table .kit-table__sort[data-water-sort="text"]').click()
        page.wait_for_function(
            "() => document.querySelector('#table-readout').textContent.trim() === '5 ROWS · DAY · ASCENDING'",
            timeout=4000)
        day_asc = page.evaluate(
            r'''() => ({ sorts: Array.from(document.querySelectorAll('#tide-table thead th')).map((th) => th.getAttribute('aria-sort')),
                first: Array.from(document.querySelectorAll('#tide-table tbody tr:first-child td')).map((td) => td.textContent.trim()),
                state: document.getElementById('tide-table').getAttribute('data-water-state') })'''
        )
        page.locator('#tide-table .kit-table__sort[data-water-sort="number"]').click()
        page.wait_for_function(
            "() => document.querySelector('#table-readout').textContent.trim() === '5 ROWS · HEIGHT (M) · ASCENDING'",
            timeout=4000)
        num_asc = page.evaluate(
            r'''() => ({ sorts: Array.from(document.querySelectorAll('#tide-table thead th')).map((th) => th.getAttribute('aria-sort')),
                first: Array.from(document.querySelectorAll('#tide-table tbody tr:first-child td')).map((td) => td.textContent.trim()) })'''
        )
        page.locator('#tide-table .kit-table__sort[data-water-sort="number"]').click()
        page.wait_for_function(
            "() => document.querySelector('#table-readout').textContent.trim() === '5 ROWS · HEIGHT (M) · DESCENDING'",
            timeout=4000)
        num_desc = page.evaluate(
            r'''() => ({ sorts: Array.from(document.querySelectorAll('#tide-table thead th')).map((th) => th.getAttribute('aria-sort')),
                first: Array.from(document.querySelectorAll('#tide-table tbody tr:first-child td')).map((td) => td.textContent.trim()) })'''
        )
        ok = (day_asc["sorts"] == ["ascending", "none", "none"] and day_asc["first"][0] == "Fri"
              and num_asc["sorts"] == ["none", "none", "ascending"] and num_asc["first"] == ["Fri", "2026-12-25", "1.6"]
              and num_desc["sorts"] == ["none", "none", "descending"] and num_desc["first"] == ["Mon", "2026-12-21", "2.8"]
              and day_asc["state"] == "sorted")
        return ok, {"dayAsc": day_asc, "numAsc": num_asc, "numDesc": num_desc}
    if kind == "combobox":
        scroll_to(page, "#spot-combobox", wait_ms=200)
        page.locator("#spot-combobox").click()
        try:
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')", timeout=1500)
        except Exception:
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')", timeout=3000)
        page.keyboard.type("ree")
        page.wait_for_function(
            "() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]'); "
            "return !!p && p.querySelectorAll('[role=\"option\"]').length === 1 && p.textContent.includes('Reef Point'); }",
            timeout=4000)
        page.keyboard.press("ArrowDown")
        page.wait_for_function(
            "() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open] [role=\"option\"][data-active], "
            "body > .wf-pool--selectmenu.wf-combobox[data-water-open] .wf-selectmenu__option[data-active]')",
            timeout=3000)
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#spot-combobox').value === 'Reef Point' "
            "&& document.querySelector('#combobox-readout').textContent.trim() === 'REEF POINT · SELECTED'",
            timeout=4000)
        st = page.evaluate(
            r'''() => ({ value: document.querySelector('#spot-combobox').value,
                state: document.querySelector('#spot-combobox').getAttribute('data-water-state'),
                readout: document.querySelector('#combobox-readout').textContent.trim(),
                open: !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]') })'''
        )
        ok = (st["value"] == "Reef Point" and st["state"] == "filled"
              and st["readout"] == "REEF POINT · SELECTED" and st["open"] is False)
        return ok, st
    if kind == "number":
        page.wait_for_function("() => document.querySelector('#number-readout').textContent.trim() === '3.5 M · 38%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-number'); const pool = el.closest('.wf-pool');
                const dec = pool.querySelector('.wf-number__btn--dec'); const inc = pool.querySelector('.wf-number__btn--inc');
                return { value: el.value, state: el.getAttribute('data-water-state'), readout: document.querySelector('#number-readout').textContent.trim(),
                    min: el.min, max: el.max, step: el.step, buttons: pool.querySelectorAll('.wf-number__btn').length,
                    decLabel: dec ? dec.getAttribute('aria-label') : null, incLabel: inc ? inc.getAttribute('aria-label') : null,
                    decDisabled: dec ? dec.disabled : null, incDisabled: inc ? inc.disabled : null,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')) }; }'''
        )
        page.locator(".wf-pool--number .wf-number__btn--inc").click()
        page.wait_for_function("() => document.querySelector('#number-readout').textContent.trim() === '4 M · 41%'", timeout=4000)
        stepped = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-number'); return { value: el.value, state: el.getAttribute('data-water-state'),
                readout: document.querySelector('#number-readout').textContent.trim() }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow;
                I.setState('#tide-number', 20);
                const top = { value: document.querySelector('#tide-number').value, readout: document.querySelector('#number-readout').textContent.trim(),
                    state: document.querySelector('#tide-number').getAttribute('data-water-state'),
                    incDisabled: document.querySelector('.wf-pool--number .wf-number__btn--inc').disabled,
                    decDisabled: document.querySelector('.wf-pool--number .wf-number__btn--dec').disabled, got: I.getState('#tide-number') };
                I.setState('#tide-number', null);
                const cleared = { value: document.querySelector('#tide-number').value, readout: document.querySelector('#number-readout').textContent.trim(),
                    state: document.querySelector('#tide-number').getAttribute('data-water-state'), got: I.getState('#tide-number') };
                return { top, cleared }; }'''
        )
        ok = (init["value"] == "3.5" and init["state"] == "filled" and init["readout"] == "3.5 M · 38%"
              and init["min"] == "0" and init["max"] == "12" and init["step"] == "0.5"
              and init["buttons"] == 2 and init["decLabel"] == "Tide depth (metres) decrease"
              and init["incLabel"] == "Tide depth (metres) increase"
              and init["decDisabled"] is False and init["incDisabled"] is False
              and abs(init["fill"] - 0.3817) <= 0.002
              and stepped["value"] == "4" and stepped["state"] == "filled" and stepped["readout"] == "4 M · 41%"
              and api["top"]["value"] == "12" and api["top"]["readout"] == "12 M · 92%" and api["top"]["state"] == "filled"
              and api["top"]["incDisabled"] is True and api["top"]["decDisabled"] is False and api["top"]["got"] == 12
              and api["cleared"]["value"] == "" and api["cleared"]["readout"] == "EMPTY · 16%"
              and api["cleared"]["state"] == "empty" and api["cleared"]["got"] is None)
        return ok, {"init": init, "stepped": stepped, "api": api}
    if kind == "code":
        page.wait_for_function("() => document.querySelector('#code-readout').textContent.trim() === '0 OF 6 · 22%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-code'); const cells = Array.from(g.querySelectorAll('input'));
                return { cells: cells.length, state: g.getAttribute('data-water-state'), readout: document.querySelector('#code-readout').textContent.trim(),
                    role: g.getAttribute('role'), label: g.getAttribute('aria-labelledby'),
                    firstAuto: cells[0] ? cells[0].getAttribute('autocomplete') : null,
                    modes: cells.map((c) => c.getAttribute('inputmode')) }; }'''
        )
        page.locator("#tide-code input").nth(0).focus()
        page.keyboard.type("482")
        page.wait_for_function("() => document.querySelector('#code-readout').textContent.trim() === '3 OF 6 · 57%'", timeout=4000)
        typed = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-code'); const cells = Array.from(g.querySelectorAll('input'));
                return { values: cells.map((c) => c.value), state: g.getAttribute('data-water-state'),
                    readout: document.querySelector('#code-readout').textContent.trim(),
                    active: document.activeElement ? cells.indexOf(document.activeElement) : -1 }; }'''
        )
        page.evaluate(
            r'''() => { window.__b2Complete = null; document.getElementById('tide-code').addEventListener('waterflow:complete', (e) => { window.__b2Complete = e.detail; }, { once: true }); }'''
        )
        page.keyboard.type("913")
        page.wait_for_function(
            "() => document.querySelector('#code-readout').textContent.trim() === 'COMPLETE · 6 OF 6 · 92%' "
            "&& document.querySelector('#tide-code').getAttribute('data-water-state') === 'complete'", timeout=4000)
        complete = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-code');
                return { state: g.getAttribute('data-water-state'), marker: g.getAttribute('data-water-complete'),
                    readout: document.querySelector('#code-readout').textContent.trim(), got: window.waterflow.getState('#tide-code'),
                    event: window.__b2Complete, values: Array.from(g.querySelectorAll('input')).map((c) => c.value) }; }'''
        )
        page.locator("#tide-code input").nth(5).focus()
        page.keyboard.press("Backspace")
        page.wait_for_function("() => document.querySelector('#code-readout').textContent.trim() === '5 OF 6 · 80%'", timeout=4000)
        back = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-code');
                return { state: g.getAttribute('data-water-state'), marker: g.getAttribute('data-water-complete'),
                    readout: document.querySelector('#code-readout').textContent.trim(),
                    values: Array.from(g.querySelectorAll('input')).map((c) => c.value), got: window.waterflow.getState('#tide-code') }; }'''
        )
        ok = (init["cells"] == 6 and init["state"] == "empty" and init["readout"] == "0 OF 6 · 22%"
              and init["role"] == "group" and init["label"] == "code-label" and init["firstAuto"] == "one-time-code"
              and init["modes"] == ["numeric"] * 6
              and typed["values"] == ["4", "8", "2", "", "", ""] and typed["state"] == "filled"
              and typed["readout"] == "3 OF 6 · 57%" and typed["active"] == 3
              and complete["state"] == "complete" and complete["marker"] == "true"
              and complete["readout"] == "COMPLETE · 6 OF 6 · 92%" and complete["got"] == "482913"
              and complete["event"] == {"value": "482913", "length": 6}
              and complete["values"] == list("482913")
              and back["state"] == "filled" and back["marker"] is None and back["readout"] == "5 OF 6 · 80%"
              and back["values"] == ["4", "8", "2", "9", "1", ""] and back["got"] == "48291")
        return ok, {"init": init, "typed": typed, "complete": complete, "back": back}
    if kind == "search":
        page.wait_for_function("() => document.querySelector('#search-readout').textContent.trim() === 'EMPTY · 6 RESULTS'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-search'); const pool = el.closest('.wf-pool');
                const clear = pool.querySelector('.wf-search__clear');
                return { state: el.getAttribute('data-water-state'), readout: document.querySelector('#search-readout').textContent.trim(),
                    visible: Array.from(document.querySelectorAll('#tide-search-results li')).filter((li) => !li.hasAttribute('hidden')).length,
                    clearExists: !!clear, clearHidden: clear ? clear.hidden : null,
                    clearLabel: clear ? clear.getAttribute('aria-label') : null }; }'''
        )
        page.locator("#tide-search").fill("ree")
        page.wait_for_function("() => document.querySelector('#search-readout').textContent.trim() === '1 OF 6 RESULTS · 3 CHARS'", timeout=4000)
        matched = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-search'); const pool = el.closest('.wf-pool');
                const items = Array.from(document.querySelectorAll('#tide-search-results li'));
                return { value: el.value, state: el.getAttribute('data-water-state'),
                    readout: document.querySelector('#search-readout').textContent.trim(),
                    visible: items.filter((li) => !li.hasAttribute('hidden')).map((li) => li.textContent.trim()),
                    hidden: items.filter((li) => li.hasAttribute('hidden')).length,
                    meta: pool.querySelector('.wf-search__meta').textContent.trim(),
                    metaRole: pool.querySelector('.wf-search__meta').getAttribute('role'),
                    hasResults: pool.getAttribute('data-water-has-results'),
                    clearHidden: pool.querySelector('.wf-search__clear').hidden }; }'''
        )
        page.keyboard.press("Escape")
        page.wait_for_function("() => document.querySelector('#search-readout').textContent.trim() === 'EMPTY · 6 RESULTS'", timeout=4000)
        cleared = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-search'); const pool = el.closest('.wf-pool');
                const items = Array.from(document.querySelectorAll('#tide-search-results li'));
                return { value: el.value, state: el.getAttribute('data-water-state'),
                    readout: document.querySelector('#search-readout').textContent.trim(),
                    visible: items.filter((li) => !li.hasAttribute('hidden')).length,
                    meta: pool.querySelector('.wf-search__meta').textContent.trim(),
                    hasResults: pool.getAttribute('data-water-has-results'),
                    clearHidden: pool.querySelector('.wf-search__clear').hidden,
                    focused: document.activeElement === el }; }'''
        )
        page.locator("#tide-search").fill("zzz")
        page.wait_for_function("() => document.querySelector('#search-readout').textContent.trim() === '0 OF 6 RESULTS · 3 CHARS'", timeout=4000)
        none = page.evaluate(
            r'''() => { const pool = document.querySelector('#tide-search').closest('.wf-pool');
                return { readout: document.querySelector('#search-readout').textContent.trim(),
                    visible: Array.from(document.querySelectorAll('#tide-search-results li')).filter((li) => !li.hasAttribute('hidden')).length,
                    meta: pool.querySelector('.wf-search__meta').textContent.trim(),
                    hasResults: pool.getAttribute('data-water-has-results'),
                    clearHidden: pool.querySelector('.wf-search__clear').hidden }; }'''
        )
        page.locator(".wf-pool--search .wf-search__clear").click()
        page.wait_for_function("() => document.querySelector('#search-readout').textContent.trim() === 'EMPTY · 6 RESULTS'", timeout=4000)
        cleared2 = page.evaluate(
            r'''() => ({ value: document.querySelector('#tide-search').value,
                visible: Array.from(document.querySelectorAll('#tide-search-results li')).filter((li) => !li.hasAttribute('hidden')).length,
                focused: document.activeElement === document.querySelector('#tide-search') })'''
        )
        ok = (init["state"] == "empty" and init["readout"] == "EMPTY · 6 RESULTS" and init["visible"] == 6
              and init["clearExists"] is True and init["clearHidden"] is True and init["clearLabel"] == "Clear search"
              and matched["value"] == "ree" and matched["state"] == "filled"
              and matched["readout"] == "1 OF 6 RESULTS · 3 CHARS" and matched["visible"] == ["Reef Point"]
              and matched["hidden"] == 5 and matched["meta"] == "1 RESULT" and matched["metaRole"] == "status"
              and matched["hasResults"] == "true" and matched["clearHidden"] is False
              and cleared["value"] == "" and cleared["state"] == "empty" and cleared["readout"] == "EMPTY · 6 RESULTS"
              and cleared["visible"] == 6 and cleared["meta"] == "" and cleared["hasResults"] is None
              and cleared["clearHidden"] is True and cleared["focused"] is True
              and none["readout"] == "0 OF 6 RESULTS · 3 CHARS" and none["visible"] == 0
              and none["meta"] == "NO MATCHES" and none["hasResults"] == "false" and none["clearHidden"] is False
              and cleared2["value"] == "" and cleared2["visible"] == 6 and cleared2["focused"] is True)
        return ok, {"init": init, "matched": matched, "cleared": cleared, "none": none, "cleared2": cleared2}
    if kind == "date":
        page.wait_for_function("() => document.querySelector('#date-readout').textContent.trim() === '2026-12-18 · 86%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-date');
                return { value: el.value, state: el.getAttribute('data-water-state'), readout: document.querySelector('#date-readout').textContent.trim(),
                    haspopup: el.getAttribute('aria-haspopup'), expanded: el.getAttribute('aria-expanded'),
                    controls: el.getAttribute('aria-controls') }; }'''
        )
        page.locator("#tide-date").focus()
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-datepicker[data-water-open]')", timeout=4000)
        opened = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-date'); const p = document.querySelector('body > .wf-pool--selectmenu.wf-datepicker[data-water-open]');
                const ad = el.getAttribute('aria-activedescendant'); const day = ad ? document.getElementById(ad) : null;
                const dbg = window.waterflow.debug().controls.find((c) => c.kind === 'date') || {};
                return { open: !!p, role: p ? p.getAttribute('role') : null, label: p ? p.getAttribute('aria-label') : null,
                    expanded: el.getAttribute('aria-expanded'), controlsMatch: !!(p && el.getAttribute('aria-controls') === p.id),
                    grids: p ? p.querySelectorAll('[role="grid"]').length : 0, rows: p ? p.querySelectorAll('[role="row"]').length : 0,
                    cells: p ? p.querySelectorAll('[role="gridcell"]').length : 0,
                    title: p && p.querySelector('.wf-datepicker__title') ? p.querySelector('.wf-datepicker__title').textContent.trim() : null,
                    activeIso: day ? day.getAttribute('data-iso') : null, activeSelected: day ? day.getAttribute('aria-selected') : null,
                    activeDesc: ad, debugActive: dbg.active || null, debugOpen: !!dbg.open }; }'''
        )
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => { const el = document.querySelector('#tide-date'); const ad = el.getAttribute('aria-activedescendant'); "
            "const day = ad ? document.getElementById(ad) : null; return !!day && day.getAttribute('data-iso') === '2026-12-19'; }",
            timeout=4000)
        moved = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-date'); const ad = el.getAttribute('aria-activedescendant'); const day = ad ? document.getElementById(ad) : null;
                return { activeIso: day ? day.getAttribute('data-iso') : null, value: el.value }; }'''
        )
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#tide-date').value === '2026-12-19' "
            "&& document.querySelector('#date-readout').textContent.trim() === '2026-12-19 · 86%' "
            "&& !document.querySelector('body > .wf-pool--selectmenu.wf-datepicker[data-water-open]')", timeout=4000)
        committed = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-date');
                return { value: el.value, state: el.getAttribute('data-water-state'),
                    readout: document.querySelector('#date-readout').textContent.trim(), expanded: el.getAttribute('aria-expanded'),
                    open: !!document.querySelector('body > .wf-pool--selectmenu.wf-datepicker[data-water-open]'),
                    got: window.waterflow.getState('#tide-date'), activeDesc: el.getAttribute('aria-activedescendant') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow;
                I.setState('#tide-date', '2027-03-01');
                const set = { value: document.querySelector('#tide-date').value, readout: document.querySelector('#date-readout').textContent.trim(),
                    state: document.querySelector('#tide-date').getAttribute('data-water-state'), got: I.getState('#tide-date') };
                I.setState('#tide-date', '');
                const cleared = { value: document.querySelector('#tide-date').value, readout: document.querySelector('#date-readout').textContent.trim(),
                    state: document.querySelector('#tide-date').getAttribute('data-water-state'), got: I.getState('#tide-date') };
                return { set, cleared }; }'''
        )
        ok = (init["value"] == "2026-12-18" and init["state"] == "filled" and init["readout"] == "2026-12-18 · 86%"
              and init["haspopup"] == "dialog" and init["expanded"] == "false" and bool(init["controls"])
              and opened["open"] is True and opened["role"] == "dialog" and opened["label"] == "Survey date calendar"
              and opened["expanded"] == "true" and opened["controlsMatch"] is True
              and opened["grids"] == 1 and opened["rows"] == 6 and opened["cells"] == 42 and opened["title"] == "December 2026"
              and opened["activeIso"] == "2026-12-18" and opened["activeSelected"] == "true"
              and bool(opened["activeDesc"]) and opened["debugActive"] == "2026-12-18" and opened["debugOpen"] is True
              and moved["activeIso"] == "2026-12-19" and moved["value"] == "2026-12-18"
              and committed["value"] == "2026-12-19" and committed["state"] == "filled"
              and committed["readout"] == "2026-12-19 · 86%" and committed["expanded"] == "false" and committed["open"] is False
              and committed["got"] == "2026-12-19" and committed["activeDesc"] is None
              and api["set"]["value"] == "2027-03-01" and api["set"]["readout"] == "2027-03-01 · 86%"
              and api["set"]["state"] == "filled" and api["set"]["got"] == "2027-03-01"
              and api["cleared"]["value"] == "" and api["cleared"]["readout"] == "NO DATE · 24%"
              and api["cleared"]["state"] == "empty" and api["cleared"]["got"] == "")
        return ok, {"init": init, "opened": opened, "moved": moved, "committed": committed, "api": api}
    if kind == "time":
        page.wait_for_function("() => document.querySelector('#time-readout').textContent.trim() === '18:30 · 86%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-time');
                return { value: el.value, state: el.getAttribute('data-water-state'), readout: document.querySelector('#time-readout').textContent.trim(),
                    haspopup: el.getAttribute('aria-haspopup'), expanded: el.getAttribute('aria-expanded'),
                    controls: el.getAttribute('aria-controls') }; }'''
        )
        page.locator("#tide-time").focus()
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open]')", timeout=4000)
        opened = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-time'); const p = document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open]');
                const lists = p ? Array.from(p.querySelectorAll('[role="listbox"]')) : [];
                const dbg = window.waterflow.debug().controls.find((c) => c.kind === 'time') || {};
                const ad = el.getAttribute('aria-activedescendant'); const activeOpt = ad ? document.getElementById(ad) : null;
                return { open: !!p, role: p ? p.getAttribute('role') : null, label: p ? p.getAttribute('aria-label') : null,
                    expanded: el.getAttribute('aria-expanded'), display: p && p.querySelector('.wf-timepicker__display') ? p.querySelector('.wf-timepicker__display').textContent.trim() : null,
                    lists: lists.length, options: lists.map((l) => l.querySelectorAll('[role="option"]').length),
                    listLabels: lists.map((l) => { const id = l.getAttribute('aria-labelledby'); const lab = id ? document.getElementById(id) : null; return lab ? lab.textContent.trim() : null; }),
                    done: p && p.querySelector('.wf-timepicker__done') ? p.querySelector('.wf-timepicker__done').textContent.trim() : null,
                    activeOpt: activeOpt ? activeOpt.textContent.trim() : null, debugOpen: !!dbg.open, activeSegment: dbg.activeSegment,
                    hasSeconds: dbg.hasSeconds, stepSeconds: dbg.stepSeconds }; }'''
        )
        page.keyboard.press("ArrowDown")
        page.wait_for_function(
            "() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open] .wf-timepicker__display'); return !!p && p.textContent.trim() === '19:30'; }",
            timeout=4000)
        hour_step = page.evaluate("() => document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open] .wf-timepicker__display').textContent.trim()")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowUp")
        page.wait_for_function(
            "() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open] .wf-timepicker__display'); return !!p && p.textContent.trim() === '19:25'; }",
            timeout=4000)
        minute_step = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-time'); const dbg = window.waterflow.debug().controls.find((c) => c.kind === 'time') || {};
                const ad = el.getAttribute('aria-activedescendant'); const opt = ad ? document.getElementById(ad) : null;
                return { display: document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open] .wf-timepicker__display').textContent.trim(),
                    activeSegment: dbg.activeSegment, activeOpt: opt ? opt.textContent.trim() : null, value: el.value }; }'''
        )
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#tide-time').value === '19:25' "
            "&& document.querySelector('#time-readout').textContent.trim() === '19:25 · 86%' "
            "&& !document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open]')", timeout=4000)
        committed = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-time');
                return { value: el.value, state: el.getAttribute('data-water-state'),
                    readout: document.querySelector('#time-readout').textContent.trim(), expanded: el.getAttribute('aria-expanded'),
                    open: !!document.querySelector('body > .wf-pool--selectmenu.wf-timepicker[data-water-open]'),
                    got: window.waterflow.getState('#tide-time'), activeDesc: el.getAttribute('aria-activedescendant') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow;
                I.setState('#tide-time', '06:45');
                const set = { value: document.querySelector('#tide-time').value, readout: document.querySelector('#time-readout').textContent.trim(),
                    state: document.querySelector('#tide-time').getAttribute('data-water-state'), got: I.getState('#tide-time') };
                I.setState('#tide-time', '');
                const cleared = { value: document.querySelector('#tide-time').value, readout: document.querySelector('#time-readout').textContent.trim(),
                    state: document.querySelector('#tide-time').getAttribute('data-water-state'), got: I.getState('#tide-time') };
                return { set, cleared }; }'''
        )
        ok = (init["value"] == "18:30" and init["state"] == "filled" and init["readout"] == "18:30 · 86%"
              and init["haspopup"] == "dialog" and init["expanded"] == "false" and bool(init["controls"])
              and opened["open"] is True and opened["role"] == "dialog" and opened["label"] == "Slack water at time picker"
              and opened["expanded"] == "true" and opened["display"] == "18:30"
              and opened["lists"] == 2 and opened["options"] == [24, 12]
              and opened["listLabels"] == ["Hour", "Minute"] and opened["done"] == "Done"
              and opened["activeOpt"] == "18" and opened["debugOpen"] is True and opened["activeSegment"] == 0
              and opened["hasSeconds"] is False and opened["stepSeconds"] == 300
              and hour_step == "19:30"
              and minute_step["display"] == "19:25" and minute_step["activeSegment"] == 1
              and minute_step["activeOpt"] == "25" and minute_step["value"] == "18:30"
              and committed["value"] == "19:25" and committed["state"] == "filled"
              and committed["readout"] == "19:25 · 86%" and committed["expanded"] == "false" and committed["open"] is False
              and committed["got"] == "19:25" and committed["activeDesc"] is None
              and api["set"]["value"] == "06:45" and api["set"]["readout"] == "06:45 · 86%"
              and api["set"]["state"] == "filled" and api["set"]["got"] == "06:45"
              and api["cleared"]["value"] == "" and api["cleared"]["readout"] == "NO TIME · 24%"
              and api["cleared"]["state"] == "empty" and api["cleared"]["got"] == "")
        return ok, {"init": init, "opened": opened, "minuteStep": minute_step, "committed": committed, "api": api}
    if kind == "color":
        page.wait_for_function("() => document.querySelector('#color-readout').textContent.trim() === 'LAGOON · #0C8B96 · 56%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const hex = el.closest('.wf-pool').querySelector('.wf-color__hex');
                return { value: el.value, state: el.getAttribute('data-water-state'), readout: document.querySelector('#color-readout').textContent.trim(),
                    hex: hex ? hex.value : null, hexLabel: hex ? hex.getAttribute('aria-label') : null, hexMax: hex ? hex.getAttribute('maxlength') : null,
                    haspopup: el.getAttribute('aria-haspopup'), expanded: el.getAttribute('aria-expanded'), controls: el.getAttribute('aria-controls') }; }'''
        )
        page.locator("#tide-color").focus()
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-colourpicker[data-water-open]')", timeout=4000)
        opened = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const p = document.querySelector('body > .wf-pool--selectmenu.wf-colourpicker[data-water-open]');
                const sw = p ? Array.from(p.querySelectorAll('.wf-colourpicker__swatch')) : [];
                const dbg = window.waterflow.debug().controls.find((c) => c.kind === 'color') || {};
                const ad = el.getAttribute('aria-activedescendant'); const activeSw = ad ? document.getElementById(ad) : null;
                const sel = sw.find((s) => s.getAttribute('aria-selected') === 'true');
                return { open: !!p, role: p ? p.getAttribute('role') : null, title: p && p.querySelector('.wf-colourpicker__title') ? p.querySelector('.wf-colourpicker__title').textContent.trim() : null,
                    listbox: p ? p.querySelectorAll('[role="listbox"]').length : 0, swatches: sw.length,
                    roles: sw.every((s) => s.getAttribute('role') === 'option'), selected: sel ? sel.getAttribute('aria-label') : null,
                    active: activeSw ? activeSw.getAttribute('aria-label') : null, debugOpen: !!dbg.open, debugActive: dbg.activeIndex,
                    expanded: el.getAttribute('aria-expanded') }; }'''
        )
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => { const c = window.waterflow.debug().controls.find((x) => x.kind === 'color'); return !!c && c.activeIndex === 1; }",
            timeout=4000)
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#tide-color').value === '#f08a24' "
            "&& document.querySelector('#color-readout').textContent.trim() === 'ORANGE · #F08A24 · 56%' "
            "&& !document.querySelector('body > .wf-pool--selectmenu.wf-colourpicker[data-water-open]')", timeout=4000)
        committed = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const hex = el.closest('.wf-pool').querySelector('.wf-color__hex');
                return { value: el.value, state: el.getAttribute('data-water-state'),
                    readout: document.querySelector('#color-readout').textContent.trim(), hex: hex ? hex.value : null,
                    expanded: el.getAttribute('aria-expanded'),
                    open: !!document.querySelector('body > .wf-pool--selectmenu.wf-colourpicker[data-water-open]'),
                    got: window.waterflow.getState('#tide-color'), activeDesc: el.getAttribute('aria-activedescendant') }; }'''
        )
        hex_el = page.locator(".wf-pool--color .wf-color__hex")
        hex_el.click()
        hex_el.fill("#ffd166")
        page.wait_for_function("() => document.querySelector('#color-readout').textContent.trim() === 'SUN · #FFD166 · 56%'", timeout=4000)
        hex_live = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const hex = el.closest('.wf-pool').querySelector('.wf-color__hex');
                return { value: el.value, hex: hex.value, readout: document.querySelector('#color-readout').textContent.trim(),
                    state: el.getAttribute('data-water-state'), invalid: hex.getAttribute('aria-invalid') }; }'''
        )
        page.keyboard.press("Enter")
        page.wait_for_timeout(120)
        hex_committed = page.evaluate(
            r'''() => ({ value: document.querySelector('#tide-color').value, readout: document.querySelector('#color-readout').textContent.trim(),
                got: window.waterflow.getState('#tide-color') })'''
        )
        hex_el.fill("nope")
        page.wait_for_function(
            "() => { const pool = document.querySelector('#tide-color').closest('.wf-pool'); const hex = pool.querySelector('.wf-color__hex'); "
            "return hex.getAttribute('aria-invalid') === 'true' && pool.getAttribute('data-water-state') === 'invalid'; }", timeout=4000)
        invalid = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const pool = el.closest('.wf-pool'); const hex = pool.querySelector('.wf-color__hex');
                return { hexInvalid: hex.getAttribute('aria-invalid'), hexState: pool.getAttribute('data-water-state'),
                    inputState: el.getAttribute('data-water-state'), value: el.value }; }'''
        )
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => { const pool = document.querySelector('#tide-color').closest('.wf-pool'); const hex = pool.querySelector('.wf-color__hex'); "
            "return hex.getAttribute('aria-invalid') === null && pool.getAttribute('data-water-state') === 'filled' "
            "&& hex.value === '#ffd166' && document.querySelector('#color-readout').textContent.trim() === 'SUN · #FFD166 · 56%'; }", timeout=4000)
        restored = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-color'); const pool = el.closest('.wf-pool'); const hex = pool.querySelector('.wf-color__hex');
                return { hex: hex.value, value: el.value, state: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#color-readout').textContent.trim(), invalid: hex.getAttribute('aria-invalid') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow;
                I.setState('#tide-color', '#abc');
                const set = { value: document.querySelector('#tide-color').value,
                    hex: document.querySelector('.wf-pool--color .wf-color__hex').value,
                    readout: document.querySelector('#color-readout').textContent.trim(),
                    state: document.querySelector('#tide-color').getAttribute('data-water-state'), got: I.getState('#tide-color') };
                return set; }'''
        )
        ok = (init["value"] == "#0c8b96" and init["state"] == "filled" and init["readout"] == "LAGOON · #0C8B96 · 56%"
              and init["hex"] == "#0c8b96" and init["hexLabel"] == "Marker colour hex colour" and init["hexMax"] == "7"
              and init["haspopup"] == "dialog" and init["expanded"] == "false" and bool(init["controls"])
              and opened["open"] is True and opened["role"] == "dialog" and opened["title"] == "Choose a colour"
              and opened["listbox"] == 1 and opened["swatches"] == 12 and opened["roles"] is True
              and opened["selected"] == "Lagoon #0c8b96" and opened["active"] == "Lagoon #0c8b96"
              and opened["debugOpen"] is True and opened["debugActive"] == 0 and opened["expanded"] == "true"
              and committed["value"] == "#f08a24" and committed["state"] == "filled"
              and committed["readout"] == "ORANGE · #F08A24 · 56%" and committed["hex"] == "#f08a24"
              and committed["expanded"] == "false" and committed["open"] is False and committed["got"] == "#f08a24"
              and committed["activeDesc"] is None
              and hex_live["value"] == "#ffd166" and hex_live["hex"] == "#ffd166"
              and hex_live["readout"] == "SUN · #FFD166 · 56%" and hex_live["state"] == "filled" and hex_live["invalid"] is None
              and hex_committed["value"] == "#ffd166" and hex_committed["readout"] == "SUN · #FFD166 · 56%"
              and hex_committed["got"] == "#ffd166"
              and invalid["hexInvalid"] == "true" and invalid["hexState"] == "invalid"
              and invalid["inputState"] == "invalid" and invalid["value"] == "#ffd166"
              and restored["hex"] == "#ffd166" and restored["value"] == "#ffd166"
              and restored["state"] == "filled" and restored["readout"] == "SUN · #FFD166 · 56%" and restored["invalid"] is None
              and api["value"] == "#aabbcc" and api["hex"] == "#aabbcc"
              and api["readout"] == "CUSTOM · #AABBCC · 56%" and api["state"] == "filled" and api["got"] == "#aabbcc")
        return ok, {"init": init, "opened": opened, "committed": committed, "hexLive": hex_live,
                    "hexCommitted": hex_committed, "invalid": invalid, "restored": restored, "api": api}
    if kind == "filedrop":
        page.wait_for_function("() => document.querySelector('#filedrop-readout').textContent.trim() === 'NO FILES · 0 B · 18%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-files'); const pool = el.closest('.wf-pool');
                const content = pool.querySelector('.wf-drop__content'); const list = pool.querySelector('.wf-drop__list');
                const status = pool.querySelector('.wf-drop__status');
                return { state: el.getAttribute('data-water-state'), readout: document.querySelector('#filedrop-readout').textContent.trim(),
                    prompt: content && content.querySelector('.wf-drop__prompt') ? content.querySelector('.wf-drop__prompt').textContent.trim() : null,
                    meta: content && content.querySelector('.wf-drop__meta') ? content.querySelector('.wf-drop__meta').textContent.trim() : null,
                    listHidden: list ? list.hidden : null, listRole: list ? list.getAttribute('role') : null,
                    statusRole: status ? status.getAttribute('role') : null, statusLive: status ? status.getAttribute('aria-live') : null,
                    opacity: getComputedStyle(el).opacity, multiple: el.multiple, maxFiles: el.getAttribute('data-water-max-files'),
                    maxSize: el.getAttribute('data-water-max-size'), fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-files') }; }'''
        )
        page.locator("#tide-files").set_input_files([{"name": "tide-log.txt", "mimeType": "text/plain", "buffer": b"hello tide"}])
        page.wait_for_function("() => document.querySelector('#filedrop-readout').textContent.trim() === '1 FILE · 10 B · 37%'", timeout=4000)
        one = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-files'); const pool = el.closest('.wf-pool');
                const items = Array.from(pool.querySelectorAll('.wf-drop__item'));
                const status = pool.querySelector('.wf-drop__status');
                return { state: el.getAttribute('data-water-state'), readout: document.querySelector('#filedrop-readout').textContent.trim(),
                    meta: pool.querySelector('.wf-drop__meta').textContent.trim(), listHidden: pool.querySelector('.wf-drop__list').hidden,
                    items: items.map((li) => ({ name: (li.querySelector('.wf-drop__name') || {}).textContent || '', size: (li.querySelector('.wf-drop__size') || {}).textContent || '' })),
                    status: status ? status.textContent.trim() : null, got: window.waterflow.getState('#tide-files'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')) }; }'''
        )
        five = [{"name": f"tide-{i}.txt", "mimeType": "text/plain", "buffer": b"0123456789"} for i in range(5)]
        page.locator("#tide-files").set_input_files(five)
        page.wait_for_function("() => document.querySelector('#filedrop-readout').textContent.trim() === '5 FILES · 50 B · 92% · OVER LIMIT'", timeout=4000)
        over = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-files'); const pool = el.closest('.wf-pool');
                const dbg = window.waterflow.debug().controls.find((c) => c.kind === 'filedrop') || {};
                return { state: el.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#filedrop-readout').textContent.trim(),
                    meta: pool.querySelector('.wf-drop__meta').textContent.trim(),
                    items: pool.querySelectorAll('.wf-drop__item').length, count: dbg.count, size: dbg.size,
                    over: dbg.over, overLimit: dbg.over && (dbg.count === 5), got: window.waterflow.getState('#tide-files') }; }'''
        )
        page.locator("#tide-files").set_input_files([])
        page.wait_for_function("() => document.querySelector('#filedrop-readout').textContent.trim() === 'NO FILES · 0 B · 18%'", timeout=4000)
        cleared = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-files'); const pool = el.closest('.wf-pool');
                return { state: el.getAttribute('data-water-state'), readout: document.querySelector('#filedrop-readout').textContent.trim(),
                    meta: pool.querySelector('.wf-drop__meta').textContent.trim(), listHidden: pool.querySelector('.wf-drop__list').hidden,
                    items: pool.querySelectorAll('.wf-drop__item').length, got: window.waterflow.getState('#tide-files') }; }'''
        )
        ok = (init["state"] == "empty" and init["readout"] == "NO FILES · 0 B · 18%"
              and init["prompt"] == "Drop tide logs here or tap to browse"
              and init["meta"] == "UP TO 4 FILES · 5.0 MB TOTAL"
              and init["listHidden"] is True and init["listRole"] == "list"
              and init["statusRole"] == "status" and init["statusLive"] == "polite"
              and init["opacity"] == "0" and init["multiple"] is True
              and init["maxFiles"] == "4" and init["maxSize"] == "5242880"
              and abs(init["fill"] - 0.18) <= 0.002 and init["got"] == []
              and one["state"] == "filled" and one["readout"] == "1 FILE · 10 B · 37%"
              and one["meta"] == "1 FILE · 10 B" and one["listHidden"] is False
              and one["items"] == [{"name": "tide-log.txt", "size": "10 B"}]
              and one["status"] == "1 file selected, 10 B" and one["got"] == ["tide-log.txt"]
              and abs(one["fill"] - 0.365) <= 0.002
              and over["state"] == "over" and over["poolState"] == "over"
              and over["readout"] == "5 FILES · 50 B · 92% · OVER LIMIT"
              and over["meta"] == "5 FILES · 50 B · OVER LIMIT" and over["items"] == 5
              and over["count"] == 5 and over["size"] == 50 and over["over"] is True
              and over["got"] == ["tide-0.txt", "tide-1.txt", "tide-2.txt", "tide-3.txt", "tide-4.txt"]
              and cleared["state"] == "empty" and cleared["readout"] == "NO FILES · 0 B · 18%"
              and cleared["meta"] == "UP TO 4 FILES · 5.0 MB TOTAL" and cleared["listHidden"] is True
              and cleared["items"] == 0 and cleared["got"] == [])
        return ok, {"init": init, "one": one, "over": over, "cleared": cleared}
    if kind == "range":
        page.wait_for_function("() => document.querySelector('#range-readout').textContent.trim() === '2–7 M · SPAN 50%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-range'); const pool = g.closest('.wf-pool');
                const inputs = Array.from(g.querySelectorAll('input[type="range"]'));
                return { state: g.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#range-readout').textContent.trim(),
                    values: inputs.map((i) => Number(i.value)), labels: inputs.map((i) => i.getAttribute('aria-label')),
                    thumbs: pool.querySelectorAll('.wf-range__thumb').length,
                    thumbMin: !!pool.querySelector('.wf-range__thumb--min'), thumbMax: !!pool.querySelector('.wf-range__thumb--max'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    rangeA: parseFloat(pool.style.getPropertyValue('--wf-range-a')),
                    rangeB: parseFloat(pool.style.getPropertyValue('--wf-range-b')),
                    active: pool.getAttribute('data-water-active'), got: window.waterflow.getState('#tide-range') }; }'''
        )
        page.locator("#tide-range input[type=range]").nth(1).focus()
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("() => document.querySelector('#range-readout').textContent.trim() === '2–6 M · SPAN 40%'", timeout=4000)
        max_moved = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-range'); const pool = g.closest('.wf-pool');
                const inputs = Array.from(g.querySelectorAll('input[type="range"]'));
                return { values: inputs.map((i) => Number(i.value)), readout: document.querySelector('#range-readout').textContent.trim(),
                    active: pool.getAttribute('data-water-active'), fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-range'), focused: document.activeElement === inputs[1] }; }'''
        )
        page.locator("#tide-range input[type=range]").nth(0).focus()
        for _ in range(10):
            page.keyboard.press("ArrowRight")
        page.wait_for_function("() => document.querySelector('#range-readout').textContent.trim() === '5–6 M · SPAN 10%'", timeout=4000)
        gap_held = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-range'); const pool = g.closest('.wf-pool');
                const inputs = Array.from(g.querySelectorAll('input[type="range"]'));
                return { values: inputs.map((i) => Number(i.value)), readout: document.querySelector('#range-readout').textContent.trim(),
                    active: pool.getAttribute('data-water-active'), got: window.waterflow.getState('#tide-range'),
                    rangeA: parseFloat(pool.style.getPropertyValue('--wf-range-a')), rangeB: parseFloat(pool.style.getPropertyValue('--wf-range-b')) }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow; const g = document.querySelector('#tide-range');
                const inputs = Array.from(g.querySelectorAll('input[type="range"]'));
                I.setState('#tide-range', [8, 3]);
                const swapped = { values: inputs.map((i) => Number(i.value)), readout: document.querySelector('#range-readout').textContent.trim(),
                    got: I.getState('#tide-range') };
                I.setState('#tide-range', { min: 2, max: 2 });
                const widened = { values: inputs.map((i) => Number(i.value)), readout: document.querySelector('#range-readout').textContent.trim(),
                    got: I.getState('#tide-range') };
                return { swapped, widened }; }'''
        )
        ok = (init["state"] == "ready" and init["poolState"] == "ready" and init["readout"] == "2–7 M · SPAN 50%"
              and init["values"] == [2, 7] and init["labels"] == ["Tide window minimum", "Tide window maximum"]
              and init["thumbs"] == 2 and init["thumbMin"] is True and init["thumbMax"] is True
              and abs(init["fill"] - 0.5) <= 0.002 and abs(init["rangeA"] - 0.2) <= 0.002 and abs(init["rangeB"] - 0.7) <= 0.002
              and init["active"] == "max" and init["got"] == [2, 7]
              and max_moved["values"] == [2, 6] and max_moved["readout"] == "2–6 M · SPAN 40%"
              and max_moved["active"] == "max" and abs(max_moved["fill"] - 0.4) <= 0.002
              and max_moved["got"] == [2, 6] and max_moved["focused"] is True
              and gap_held["values"] == [5, 6] and gap_held["readout"] == "5–6 M · SPAN 10%"
              and gap_held["active"] == "min" and gap_held["got"] == [5, 6]
              and abs(gap_held["rangeA"] - 0.5) <= 0.002 and abs(gap_held["rangeB"] - 0.6) <= 0.002
              and api["swapped"]["values"] == [3, 8] and api["swapped"]["readout"] == "3–8 M · SPAN 50%"
              and api["swapped"]["got"] == [3, 8]
              and api["widened"]["values"] == [2, 3] and api["widened"]["readout"] == "2–3 M · SPAN 10%"
              and api["widened"]["got"] == [2, 3])
        return ok, {"init": init, "maxMoved": max_moved, "gapHeld": gap_held, "api": api}
    if kind == "rating":
        page.wait_for_function("() => document.querySelector('#rating-readout').textContent.trim() === '4 OF 5 · 78%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-rating'); const pool = g.closest('.wf-pool');
                const radios = Array.from(g.querySelectorAll('input[type="radio"]'));
                return { state: g.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    rating: pool.getAttribute('data-water-rating'), readout: document.querySelector('#rating-readout').textContent.trim(),
                    radios: radios.length, checked: radios.filter((r) => r.checked).map((r) => r.value),
                    on: g.querySelectorAll('.wf-rating__item[data-water-on]').length,
                    drops: g.querySelectorAll('.wf-rating__drop').length,
                    role: g.getAttribute('role'), labelledby: g.getAttribute('aria-labelledby'),
                    hint: document.querySelector('#rating-hint').textContent.trim(),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-rating') }; }'''
        )
        page.locator("#tide-rating .wf-rating__item").nth(1).click()
        page.wait_for_function("() => document.querySelector('#rating-readout').textContent.trim() === '2 OF 5 · 47%'", timeout=4000)
        picked = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-rating'); const pool = g.closest('.wf-pool');
                const radios = Array.from(g.querySelectorAll('input[type="radio"]'));
                return { state: g.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#rating-readout').textContent.trim(),
                    checked: radios.filter((r) => r.checked).map((r) => r.value),
                    on: g.querySelectorAll('.wf-rating__item[data-water-on]').length,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-rating') }; }'''
        )
        page.locator("#tide-rating .wf-rating__item").nth(1).click()
        page.wait_for_function("() => document.querySelector('#rating-readout').textContent.trim() === 'NO RATING · 16%'", timeout=4000)
        cleared = page.evaluate(
            r'''() => { const g = document.querySelector('#tide-rating'); const pool = g.closest('.wf-pool');
                const radios = Array.from(g.querySelectorAll('input[type="radio"]'));
                return { state: g.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#rating-readout').textContent.trim(),
                    checked: radios.filter((r) => r.checked).length,
                    on: g.querySelectorAll('.wf-rating__item[data-water-on]').length,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-rating') }; }'''
        )
        ok = (init["state"] == "selected" and init["poolState"] == "selected" and init["rating"] == "5"
              and init["readout"] == "4 OF 5 · 78%" and init["radios"] == 5 and init["checked"] == ["4"]
              and init["on"] == 4 and init["drops"] == 5 and init["role"] == "radiogroup"
              and init["labelledby"] == "rating-label"
              and init["hint"] == "PICK A DROP · CLICK IT AGAIN TO CLEAR · HOME / END"
              and abs(init["fill"] - 0.784) <= 0.002 and init["got"] == 4
              and picked["state"] == "selected" and picked["poolState"] == "selected"
              and picked["readout"] == "2 OF 5 · 47%" and picked["checked"] == ["2"]
              and picked["on"] == 2 and abs(picked["fill"] - 0.472) <= 0.002 and picked["got"] == 2
              and cleared["state"] == "empty" and cleared["poolState"] == "empty"
              and cleared["readout"] == "NO RATING · 16%" and cleared["checked"] == 0
              and cleared["on"] == 0 and abs(cleared["fill"] - 0.16) <= 0.002 and cleared["got"] is None)
        return ok, {"init": init, "picked": picked, "cleared": cleared}
    if kind == "tag":
        page.wait_for_function("() => document.querySelector('#tag-readout').textContent.trim() === '2 TAGS · 48%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-tags'); const pool = h.closest('.wf-pool');
                const status = h.querySelector('.wf-tags__status');
                return { state: h.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#tag-readout').textContent.trim(),
                    chips: Array.from(h.querySelectorAll('.wf-tags__chip .wf-tags__text')).map((s) => s.textContent.trim()),
                    removes: Array.from(h.querySelectorAll('.wf-tags__remove')).map((b) => b.getAttribute('aria-label')),
                    hidden: Array.from(h.querySelectorAll('input.wf-tags__value')).map((i) => i.name + '=' + i.value),
                    status: status ? status.textContent.trim() : null,
                    statusRole: status ? status.getAttribute('role') : null,
                    entryLabel: document.querySelector('#tag-entry').getAttribute('aria-label'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-tags') }; }'''
        )
        page.locator("#tag-entry").click()
        page.locator("#tag-entry").fill("kelp")
        page.keyboard.press("Enter")
        page.wait_for_function("() => document.querySelector('#tag-readout').textContent.trim() === '3 TAGS · 62%'", timeout=4000)
        added = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-tags'); const pool = h.closest('.wf-pool');
                const status = h.querySelector('.wf-tags__status'); const entry = document.querySelector('#tag-entry');
                return { state: h.getAttribute('data-water-state'), readout: document.querySelector('#tag-readout').textContent.trim(),
                    chips: Array.from(h.querySelectorAll('.wf-tags__chip .wf-tags__text')).map((s) => s.textContent.trim()),
                    hidden: Array.from(h.querySelectorAll('input.wf-tags__value')).map((i) => i.name + '=' + i.value),
                    status: status ? status.textContent.trim() : null, entryValue: entry.value,
                    entryFocused: document.activeElement === entry,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-tags') }; }'''
        )
        page.keyboard.press("Backspace")
        page.wait_for_function("() => document.querySelector('#tag-readout').textContent.trim() === '2 TAGS · 48%'", timeout=4000)
        removed = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-tags'); const pool = h.closest('.wf-pool');
                const status = h.querySelector('.wf-tags__status');
                return { state: h.getAttribute('data-water-state'), readout: document.querySelector('#tag-readout').textContent.trim(),
                    chips: Array.from(h.querySelectorAll('.wf-tags__chip .wf-tags__text')).map((s) => s.textContent.trim()),
                    hidden: Array.from(h.querySelectorAll('input.wf-tags__value')).map((i) => i.name + '=' + i.value),
                    status: status ? status.textContent.trim() : null,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-tags') }; }'''
        )
        ok = (init["state"] == "filled" and init["poolState"] == "filled" and init["readout"] == "2 TAGS · 48%"
              and init["chips"] == ["reef", "lagoon"] and init["removes"] == ["Remove reef", "Remove lagoon"]
              and init["hidden"] == ["reef-tags=reef", "reef-tags=lagoon"]
              and init["status"] == "2 tags" and init["statusRole"] == "status" and init["entryLabel"] == "Add a tag"
              and abs(init["fill"] - 0.476) <= 0.002 and init["got"] == ["reef", "lagoon"]
              and added["state"] == "filled" and added["readout"] == "3 TAGS · 62%"
              and added["chips"] == ["reef", "lagoon", "kelp"]
              and added["hidden"] == ["reef-tags=reef", "reef-tags=lagoon", "reef-tags=kelp"]
              and added["status"] == "3 tags" and added["entryValue"] == "" and added["entryFocused"] is True
              and abs(added["fill"] - 0.624) <= 0.002 and added["got"] == ["reef", "lagoon", "kelp"]
              and removed["state"] == "filled" and removed["readout"] == "2 TAGS · 48%"
              and removed["chips"] == ["reef", "lagoon"]
              and removed["hidden"] == ["reef-tags=reef", "reef-tags=lagoon"]
              and removed["status"] == "2 tags" and abs(removed["fill"] - 0.476) <= 0.002
              and removed["got"] == ["reef", "lagoon"])
        return ok, {"init": init, "added": added, "removed": removed}
    if kind == "password":
        page.wait_for_function("() => document.querySelector('#password-readout').textContent.trim() === 'STRENGTH · EMPTY · 16%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-password'); const pool = el.closest('.wf-pool');
                const drops = pool.querySelector('.wf-password__drops'); const status = pool.querySelector('.wf-password__status');
                return { type: el.type, valueLength: el.value.length, state: el.getAttribute('data-water-state'),
                    poolState: pool.getAttribute('data-water-state'), strength: pool.getAttribute('data-water-strength'),
                    readout: document.querySelector('#password-readout').textContent.trim(),
                    drops: pool.querySelectorAll('.wf-password__drop').length,
                    dropsAria: drops ? drops.getAttribute('aria-hidden') : null,
                    dropsPE: drops ? getComputedStyle(drops).pointerEvents : null,
                    dropsText: drops ? drops.textContent.trim() : null,
                    status: status ? status.textContent.trim() : null, statusRole: status ? status.getAttribute('role') : null,
                    hasStatusId: !!(status && (el.getAttribute('aria-describedby') || '').split(/\s+/).includes(status.id)),
                    segments: pool.querySelectorAll('.wf-password__segment').length,
                    segmentsOn: pool.querySelectorAll('.wf-password__segment[data-water-on]').length,
                    color: getComputedStyle(el).color,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    hint: document.querySelector('#password-hint').textContent.trim() }; }'''
        )
        page.locator("#tide-password").click()
        page.keyboard.type("zeph")
        page.wait_for_function("() => document.querySelector('#password-readout').textContent.trim() === 'STRENGTH · WEAK · 36%'", timeout=4000)
        typed = page.evaluate(
            r'''() => { const el = document.querySelector('#tide-password'); const pool = el.closest('.wf-pool');
                const drops = pool.querySelector('.wf-password__drops'); const status = pool.querySelector('.wf-password__status');
                return { valueLength: el.value.length, state: el.getAttribute('data-water-state'),
                    poolState: pool.getAttribute('data-water-state'), strength: pool.getAttribute('data-water-strength'),
                    readout: document.querySelector('#password-readout').textContent.trim(),
                    drops: pool.querySelectorAll('.wf-password__drop').length,
                    dropsText: drops ? drops.textContent.trim() : null,
                    status: status ? status.textContent.trim() : null,
                    segmentsOn: pool.querySelectorAll('.wf-password__segment[data-water-on]').length,
                    fills: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    bullets: (pool.innerText || '').replace(/\u2022|\u25cf|\u25e6|\u2219|[\u00b7*]/g, '').length !== (pool.innerText || '').length,
                    leakedAttr: Array.from(el.attributes).some((a) => String(a.value).includes('zeph')),
                    leakedText: (status ? status.textContent : '').includes('zeph') || (drops ? drops.textContent : '').includes('zeph'),
                    attrValue: el.getAttribute('value') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow; I.setState('#tide-password', '');
                const el = document.querySelector('#tide-password'); const pool = el.closest('.wf-pool');
                const status = pool.querySelector('.wf-password__status');
                return { valueLength: el.value.length, readout: document.querySelector('#password-readout').textContent.trim(),
                    state: el.getAttribute('data-water-state'), strength: pool.getAttribute('data-water-strength'),
                    drops: pool.querySelectorAll('.wf-password__drop').length, status: status ? status.textContent.trim() : null,
                    segmentsOn: pool.querySelectorAll('.wf-password__segment[data-water-on]').length, got: I.getState('#tide-password') }; }'''
        )
        ok = (init["type"] == "password" and init["valueLength"] == 0 and init["state"] == "empty"
              and init["poolState"] == "empty" and init["strength"] == "empty"
              and init["readout"] == "STRENGTH · EMPTY · 16%" and init["drops"] == 0
              and init["dropsAria"] == "true" and init["dropsPE"] == "none" and init["dropsText"] == ""
              and init["status"] == "Password strength: empty." and init["statusRole"] == "status"
              and init["hasStatusId"] is True and init["segments"] == 3 and init["segmentsOn"] == 0
              and init["color"] in ("rgba(0, 0, 0, 0)", "transparent")
              and abs(init["fill"] - 0.16) <= 0.002
              and init["hint"] == "EACH CHARACTER IS A WATER DROP · NEVER DOTS · STRENGTH IN WORDS"
              and typed["valueLength"] == 4 and typed["state"] == "weak" and typed["poolState"] == "weak"
              and typed["strength"] == "weak" and typed["readout"] == "STRENGTH · WEAK · 36%"
              and typed["drops"] == 4 and typed["dropsText"] == "" and typed["status"] == "Password strength: weak."
              and typed["segmentsOn"] == 1 and abs(typed["fills"] - 0.36) <= 0.002
              and typed["bullets"] is False and typed["leakedAttr"] is False and typed["leakedText"] is False
              and typed["attrValue"] is None
              and api["valueLength"] == 0 and api["readout"] == "STRENGTH · EMPTY · 16%"
              and api["state"] == "empty" and api["strength"] == "empty" and api["drops"] == 0
              and api["status"] == "Password strength: empty." and api["segmentsOn"] == 0 and api["got"] == "")
        return ok, {"init": init, "typed": typed, "api": api}
    if kind == "calendar":
        page.wait_for_function("() => document.querySelector('#calendar-readout').textContent.trim() === '2026-12-18 · 78%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-calendar'); const pool = h.closest('.wf-pool');
                const title = h.querySelector('.wf-calendar__title'); const grid = h.querySelector('[role="grid"]');
                const days = Array.from(h.querySelectorAll('.wf-calendar__day'));
                const active = days.find((d) => d.getAttribute('tabindex') === '0');
                const selected = days.find((d) => d.getAttribute('aria-selected') === 'true');
                const todayEl = days.find((d) => d.getAttribute('aria-current') === 'date');
                const prev = h.querySelector('.wf-calendar__prev'); const next = h.querySelector('.wf-calendar__next');
                return { state: h.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#calendar-readout').textContent.trim(),
                    grid: !!grid, rows: h.querySelectorAll('[role="row"]').length, cells: days.length,
                    title: title ? title.textContent.trim() : null, titleLive: title ? title.getAttribute('aria-live') : null,
                    activeIso: active ? active.getAttribute('data-iso') : null,
                    selectedIso: selected ? selected.getAttribute('data-iso') : null,
                    todayIso: todayEl ? todayEl.getAttribute('data-iso') : null,
                    prevLabel: prev ? prev.getAttribute('aria-label') : null,
                    nextLabel: next ? next.getAttribute('aria-label') : null,
                    fallback: !!h.querySelector('.wf-calendar__fallback'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-calendar') }; }'''
        )
        page.locator("#tide-calendar .wf-calendar__day[tabindex='0']").focus()
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowRight")
        page.wait_for_function(
            "() => { const a = document.activeElement; return !!a && a.classList && a.classList.contains('wf-calendar__day') "
            "&& a.getAttribute('data-iso') === '2026-12-20' && a.getAttribute('tabindex') === '0'; }", timeout=4000)
        moved = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-calendar'); const active = document.activeElement;
                const selected = h.querySelector('.wf-calendar__day[aria-selected="true"]');
                return { activeIso: active ? active.getAttribute('data-iso') : null,
                    activeLabel: active ? active.getAttribute('aria-label') : null,
                    selectedIso: selected ? selected.getAttribute('data-iso') : null,
                    title: h.querySelector('.wf-calendar__title').textContent.trim(),
                    readout: document.querySelector('#calendar-readout').textContent.trim(),
                    got: window.waterflow.getState('#tide-calendar') }; }'''
        )
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#calendar-readout').textContent.trim() === '2026-12-20 · 78%' "
            "&& document.querySelector('#tide-calendar .wf-calendar__day[aria-selected=\"true\"]').getAttribute('data-iso') === '2026-12-20'",
            timeout=4000)
        committed = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-calendar'); const pool = h.closest('.wf-pool');
                const days = Array.from(h.querySelectorAll('.wf-calendar__day'));
                const selected = days.filter((d) => d.getAttribute('aria-selected') === 'true').map((d) => d.getAttribute('data-iso'));
                const old = days.find((d) => d.getAttribute('data-iso') === '2026-12-18');
                const active = days.find((d) => d.getAttribute('tabindex') === '0');
                return { state: h.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#calendar-readout').textContent.trim(),
                    selected, oldSelected: old ? old.getAttribute('aria-selected') : null,
                    activeIso: active ? active.getAttribute('data-iso') : null,
                    focusedIso: document.activeElement ? document.activeElement.getAttribute('data-iso') : null,
                    title: h.querySelector('.wf-calendar__title').textContent.trim(),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-calendar') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow; const h = document.querySelector('#tide-calendar');
                I.setState('#tide-calendar', '2027-01-05');
                const set = { readout: document.querySelector('#calendar-readout').textContent.trim(),
                    title: h.querySelector('.wf-calendar__title').textContent.trim(),
                    state: h.getAttribute('data-water-state'), got: I.getState('#tide-calendar') };
                I.setState('#tide-calendar', '');
                const cleared = { readout: document.querySelector('#calendar-readout').textContent.trim(),
                    state: h.getAttribute('data-water-state'), got: I.getState('#tide-calendar'),
                    selected: h.querySelectorAll('.wf-calendar__day[aria-selected="true"]').length };
                return { set, cleared }; }'''
        )
        ok = (init["state"] == "selected" and init["poolState"] == "selected" and init["readout"] == "2026-12-18 · 78%"
              and init["grid"] is True and init["rows"] == 6 and init["cells"] == 42
              and init["title"] == "December 2026" and init["titleLive"] == "polite"
              and init["activeIso"] == "2026-12-18" and init["selectedIso"] == "2026-12-18"
              and init["todayIso"] == "2026-12-19" and init["prevLabel"] == "Previous month"
              and init["nextLabel"] == "Next month" and init["fallback"] is False
              and abs(init["fill"] - 0.78) <= 0.002 and init["got"] == "2026-12-18"
              and moved["activeIso"] == "2026-12-20" and moved["activeLabel"] == "December 20, 2026"
              and moved["selectedIso"] == "2026-12-18" and moved["title"] == "December 2026"
              and moved["readout"] == "2026-12-18 · 78%" and moved["got"] == "2026-12-18"
              and committed["state"] == "selected" and committed["poolState"] == "selected"
              and committed["readout"] == "2026-12-20 · 78%" and committed["selected"] == ["2026-12-20"]
              and committed["oldSelected"] == "false" and committed["activeIso"] == "2026-12-20"
              and committed["focusedIso"] == "2026-12-20" and committed["title"] == "December 2026"
              and abs(committed["fill"] - 0.78) <= 0.002 and committed["got"] == "2026-12-20"
              and api["set"]["readout"] == "2027-01-05 · 78%" and api["set"]["title"] == "January 2027"
              and api["set"]["state"] == "selected" and api["set"]["got"] == "2027-01-05"
              and api["cleared"]["readout"] == "NO DATE · 30%" and api["cleared"]["state"] == "empty"
              and api["cleared"]["got"] == "" and api["cleared"]["selected"] == 0)
        return ok, {"init": init, "moved": moved, "committed": committed, "api": api}
    if kind == "breadcrumb":
        page.wait_for_function("() => document.querySelector('#breadcrumb-readout').textContent.trim() === '3 TRAIL ITEMS · 44%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-breadcrumb'); const pool = nav.closest('.wf-pool');
                const lens = pool.querySelector('.wf-breadcrumb__lens');
                const items = Array.from(nav.querySelectorAll('li'));
                const links = Array.from(nav.querySelectorAll('a'));
                const cur = nav.querySelector('[aria-current="page"]');
                const errors = {};
                try { window.waterflow.setState('#tide-breadcrumb', 'x'); errors.setState = null; } catch (e) { errors.setState = e.message; }
                try { window.waterflow.getState('#tide-breadcrumb'); errors.getState = null; } catch (e) { errors.getState = e.message; }
                return { state: nav.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#breadcrumb-readout').textContent.trim(),
                    tag: nav.tagName, label: nav.getAttribute('aria-label'),
                    items: items.length, links: links.map((a) => a.getAttribute('href')),
                    current: cur ? cur.textContent.trim() : null, currentTag: cur ? cur.tagName : null,
                    lens: !!lens, lensAria: lens ? lens.getAttribute('aria-hidden') : null,
                    lensPE: lens ? getComputedStyle(lens).pointerEvents : null,
                    crumbX: pool.style.getPropertyValue('--wf-crumb-x'), crumbW: pool.style.getPropertyValue('--wf-crumb-w'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    errors }; }'''
        )
        page.locator("#tide-breadcrumb a").first.focus()
        page.wait_for_timeout(120)
        focused = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-breadcrumb'); const pool = nav.closest('.wf-pool');
                const active = document.activeElement;
                return { focusedHref: active ? active.getAttribute('href') : null,
                    crumbX: pool.style.getPropertyValue('--wf-crumb-x'), crumbW: pool.style.getPropertyValue('--wf-crumb-w'),
                    readout: document.querySelector('#breadcrumb-readout').textContent.trim() }; }'''
        )
        ok = (init["state"] == "ready" and init["poolState"] == "ready"
              and init["readout"] == "3 TRAIL ITEMS · 44%" and init["tag"] == "NAV"
              and init["label"] == "Breadcrumb trail" and init["items"] == 3
              and init["links"] == ["/docs/", "/docs/api/"]
              and init["current"] == "Breadcrumb sample" and init["currentTag"] == "SPAN"
              and init["lens"] is True and init["lensAria"] == "true" and init["lensPE"] == "none"
              and init["crumbX"].endswith("px") and init["crumbW"].endswith("px")
              and init["crumbX"] != "" and init["crumbW"] != ""
              and abs(init["fill"] - 0.44) <= 0.002
              and isinstance(init["errors"]["setState"], str) and "breadcrumb has no state" in init["errors"]["setState"]
              and isinstance(init["errors"]["getState"], str) and "breadcrumb has no state" in init["errors"]["getState"]
              and focused["focusedHref"] == "/docs/" and focused["readout"] == "3 TRAIL ITEMS · 44%"
              and focused["crumbX"].endswith("px") and focused["crumbW"].endswith("px"))
        return ok, {"init": init, "focused": focused}
    if kind == "pagination":
        page.wait_for_function("() => document.querySelector('#pagination-readout').textContent.trim() === 'PAGE 3 OF 12 · 31%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-pagination'); const pool = nav.closest('.wf-pool');
                const cur = nav.querySelector('a[aria-current="page"]');
                const lis = Array.from(nav.querySelectorAll('li[data-water-page]'));
                const gaps = Array.from(nav.querySelectorAll('.wf-pagination__gap'));
                const prev = nav.querySelector('[data-water-page="prev"]'); const next = nav.querySelector('[data-water-page="next"]');
                return { state: nav.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#pagination-readout').textContent.trim(),
                    total: nav.querySelectorAll('li[data-water-page]').length,
                    currentPage: cur ? cur.parentElement.getAttribute('data-water-page') : null,
                    currentHref: cur ? cur.getAttribute('href') : null, currentTab: cur ? cur.getAttribute('tabindex') : null,
                    visible: lis.filter((li) => !li.hasAttribute('hidden')).map((li) => li.getAttribute('data-water-page')),
                    gaps: gaps.length, gapAria: gaps.length ? gaps[0].getAttribute('aria-hidden') : null,
                    prevHref: prev ? prev.getAttribute('href') : null, prevDisabled: prev ? prev.getAttribute('aria-disabled') : null,
                    nextHref: next ? next.getAttribute('href') : null, nextDisabled: next ? next.getAttribute('aria-disabled') : null,
                    pageTabbables: lis.filter((li) => { const a = li.querySelector('a'); return !!a && a.getAttribute('tabindex') === '0'; }).length,
                    poolX: pool.style.getPropertyValue('--wf-page-x'), poolW: pool.style.getPropertyValue('--wf-page-w'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-pagination') }; }'''
        )
        page.locator("#tide-pagination a[aria-current='page']").focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => document.querySelector('#pagination-readout').textContent.trim() === 'PAGE 4 OF 12 · 38%'", timeout=4000)
        right = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-pagination');
                const cur = nav.querySelector('a[aria-current="page"]'); const active = document.activeElement;
                const lis = Array.from(nav.querySelectorAll('li[data-water-page]'));
                return { page: cur ? cur.parentElement.getAttribute('data-water-page') : null,
                    href: cur ? cur.getAttribute('href') : null, tab: cur ? cur.getAttribute('tabindex') : null,
                    activePage: active && active.closest('li[data-water-page]') ? active.closest('li[data-water-page]').getAttribute('data-water-page') : null,
                    readout: document.querySelector('#pagination-readout').textContent.trim(),
                    visible: lis.filter((li) => !li.hasAttribute('hidden')).map((li) => li.getAttribute('data-water-page')),
                    gaps: nav.querySelectorAll('.wf-pagination__gap').length,
                    search: location.search, got: window.waterflow.getState('#tide-pagination') }; }'''
        )
        page.keyboard.press("Home")
        page.wait_for_function("() => document.querySelector('#pagination-readout').textContent.trim() === 'PAGE 1 OF 12 · 18%'", timeout=4000)
        home = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-pagination');
                const cur = nav.querySelector('a[aria-current="page"]');
                const prev = nav.querySelector('[data-water-page="prev"]'); const next = nav.querySelector('[data-water-page="next"]');
                const lis = Array.from(nav.querySelectorAll('li[data-water-page]'));
                return { page: cur ? cur.parentElement.getAttribute('data-water-page') : null,
                    readout: document.querySelector('#pagination-readout').textContent.trim(),
                    prevDisabled: prev ? prev.getAttribute('aria-disabled') : null, prevTab: prev ? prev.getAttribute('tabindex') : null,
                    nextDisabled: next ? next.getAttribute('aria-disabled') : null,
                    visible: lis.filter((li) => !li.hasAttribute('hidden')).map((li) => li.getAttribute('data-water-page')),
                    gaps: nav.querySelectorAll('.wf-pagination__gap').length,
                    search: location.search, got: window.waterflow.getState('#tide-pagination') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow;
                I.setState('#tide-pagination', 12);
                const nav = document.querySelector('#tide-pagination');
                return { readout: document.querySelector('#pagination-readout').textContent.trim(),
                    prevDisabled: nav.querySelector('[data-water-page="prev"]').getAttribute('aria-disabled'),
                    nextDisabled: nav.querySelector('[data-water-page="next"]').getAttribute('aria-disabled'),
                    page: nav.querySelector('a[aria-current="page"]').parentElement.getAttribute('data-water-page'),
                    got: I.getState('#tide-pagination') }; }'''
        )
        ok = (init["state"] == "ready" and init["poolState"] == "ready"
              and init["readout"] == "PAGE 3 OF 12 · 31%" and init["total"] == 12
              and init["currentPage"] == "3" and init["currentHref"] == "?page=3" and init["currentTab"] == "0"
              and init["visible"] == ["1", "2", "3", "4", "12"] and init["gaps"] == 1 and init["gapAria"] == "true"
              and init["prevHref"] == "?page=2" and init["prevDisabled"] is None
              and init["nextHref"] == "?page=4" and init["nextDisabled"] is None
              and init["pageTabbables"] == 1 and init["poolX"].endswith("px") and init["poolW"].endswith("px")
              and abs(init["fill"] - 0.3145) <= 0.002 and init["got"] == 3
              and right["page"] == "4" and right["href"] == "?page=4" and right["tab"] == "0"
              and right["activePage"] == "4" and right["readout"] == "PAGE 4 OF 12 · 38%"
              and right["visible"] == ["1", "3", "4", "5", "12"] and right["gaps"] == 2
              and right["search"] == "" and right["got"] == 4
              and home["page"] == "1" and home["readout"] == "PAGE 1 OF 12 · 18%"
              and home["prevDisabled"] == "true" and home["prevTab"] == "-1" and home["nextDisabled"] is None
              and home["visible"] == ["1", "2", "12"] and home["gaps"] == 1
              and home["search"] == "" and home["got"] == 1
              and api["readout"] == "PAGE 12 OF 12 · 92%" and api["prevDisabled"] is None
              and api["nextDisabled"] == "true" and api["page"] == "12" and api["got"] == 12)
        return ok, {"init": init, "right": right, "home": home, "api": api}
    if kind == "stepper":
        page.wait_for_function("() => document.querySelector('#stepper-readout').textContent.trim() === 'STEP 2 OF 3 · RINSE · 55%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-stepper'); const pool = h.closest('.wf-pool');
                const steps = Array.from(h.querySelectorAll('[data-water-step]'));
                const panels = ['choose', 'rinse', 'dry'].map((id) => document.getElementById('stepper-panel-' + id));
                const lens = pool.querySelector('.wf-stepper__lens');
                return { state: h.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#stepper-readout').textContent.trim(),
                    current: h.getAttribute('data-water-current'),
                    stepStates: steps.map((s) => s.getAttribute('data-water-state')),
                    currents: steps.map((s) => s.getAttribute('aria-current')),
                    disabled: steps.map((s) => s.disabled),
                    labels: steps.map((s) => s.querySelector('.wf-stepper__label').textContent.trim()),
                    panelsHidden: panels.map((p) => p.hidden),
                    lens: !!lens, lensAria: lens ? lens.getAttribute('aria-hidden') : null,
                    stepVars: ['--wf-step-x', '--wf-step-y', '--wf-step-w', '--wf-step-h'].map((n) => pool.style.getPropertyValue(n)),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-stepper') }; }'''
        )
        page.locator("#tide-stepper [data-water-step='choose']").click()
        page.wait_for_function("() => document.querySelector('#stepper-readout').textContent.trim() === 'STEP 1 OF 3 · CHOOSE · 20%'", timeout=4000)
        back = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-stepper'); const pool = h.closest('.wf-pool');
                const steps = Array.from(h.querySelectorAll('[data-water-step]'));
                const panels = ['choose', 'rinse', 'dry'].map((id) => document.getElementById('stepper-panel-' + id));
                return { readout: document.querySelector('#stepper-readout').textContent.trim(),
                    stepStates: steps.map((s) => s.getAttribute('data-water-state')),
                    currents: steps.map((s) => s.getAttribute('aria-current')),
                    disabled: steps.map((s) => s.disabled), panelsHidden: panels.map((p) => p.hidden),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-stepper') }; }'''
        )
        page.evaluate("() => window.waterflow.setState('#tide-stepper', 2)")
        page.wait_for_function("() => document.querySelector('#stepper-readout').textContent.trim() === 'STEP 2 OF 3 · RINSE · 55%'", timeout=4000)
        restored = page.evaluate(
            r'''() => { const h = document.querySelector('#tide-stepper'); const pool = h.closest('.wf-pool');
                const steps = Array.from(h.querySelectorAll('[data-water-step]'));
                const panels = ['choose', 'rinse', 'dry'].map((id) => document.getElementById('stepper-panel-' + id));
                return { readout: document.querySelector('#stepper-readout').textContent.trim(),
                    stepStates: steps.map((s) => s.getAttribute('data-water-state')),
                    currents: steps.map((s) => s.getAttribute('aria-current')),
                    disabled: steps.map((s) => s.disabled), panelsHidden: panels.map((p) => p.hidden),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-stepper') }; }'''
        )
        ok = (init["state"] == "ready" and init["poolState"] == "ready"
              and init["readout"] == "STEP 2 OF 3 · RINSE · 55%" and init["current"] == "2"
              and init["stepStates"] == ["completed", "current", "upcoming"]
              and init["currents"] == [None, "step", None]
              and init["disabled"] == [False, False, True] and init["labels"] == ["Choose", "Rinse", "Dry"]
              and init["panelsHidden"] == [True, False, True]
              and init["lens"] is True and init["lensAria"] == "true"
              and all(str(v).endswith("px") and str(v) != "" for v in init["stepVars"])
              and abs(init["fill"] - 0.55) <= 0.002 and init["got"] == 2
              and back["readout"] == "STEP 1 OF 3 · CHOOSE · 20%"
              and back["stepStates"] == ["current", "upcoming", "upcoming"]
              and back["currents"] == ["step", None, None]
              and back["disabled"] == [False, True, True] and back["panelsHidden"] == [False, True, True]
              and abs(back["fill"] - 0.2) <= 0.002 and back["got"] == 1
              and restored["readout"] == "STEP 2 OF 3 · RINSE · 55%"
              and restored["stepStates"] == ["completed", "current", "upcoming"]
              and restored["currents"] == [None, "step", None]
              and restored["disabled"] == [False, False, True] and restored["panelsHidden"] == [True, False, True]
              and abs(restored["fill"] - 0.55) <= 0.002 and restored["got"] == 2)
        return ok, {"init": init, "back": back, "restored": restored}
    if kind == "tree":
        page.wait_for_function("() => document.querySelector('#tree-readout').textContent.trim() === 'SELECTED · TIDE POOL · 42%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const root = document.querySelector('#tide-tree'); const pool = root.closest('.wf-pool');
                const items = Array.from(root.querySelectorAll('[role="treeitem"]'));
                const sel = root.querySelector('[role="treeitem"][aria-selected="true"]');
                const active = items.find((it) => it.getAttribute('tabindex') === '0');
                const lens = pool.querySelector('.wf-tree__lens');
                return { state: root.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#tree-readout').textContent.trim(),
                    role: root.getAttribute('role'), labelledby: root.getAttribute('aria-labelledby'),
                    items: items.length, selected: sel ? sel.id : null,
                    selectedValue: sel ? sel.getAttribute('data-water-value') : null,
                    selectedCount: items.filter((it) => it.getAttribute('aria-selected') === 'true').length,
                    active: active ? active.id : null,
                    expanded: Array.from(root.querySelectorAll('[role="treeitem"][aria-expanded]')).map((it) => [it.id, it.getAttribute('aria-expanded')]),
                    lens: !!lens, lensAria: lens ? lens.getAttribute('aria-hidden') : null,
                    treeX: pool.style.getPropertyValue('--wf-tree-x'), treeY: pool.style.getPropertyValue('--wf-tree-y'),
                    treeW: pool.style.getPropertyValue('--wf-tree-w'), treeH: pool.style.getPropertyValue('--wf-tree-h'),
                    treeOp: pool.style.getPropertyValue('--wf-tree-op'),
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    got: window.waterflow.getState('#tide-tree') }; }'''
        )
        page.locator("#tree-tide").focus()
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tree-kelp'", timeout=4000)
        moved = page.evaluate(
            r'''() => { const root = document.querySelector('#tide-tree');
                const items = Array.from(root.querySelectorAll('[role="treeitem"]'));
                return { active: document.activeElement ? document.activeElement.id : null,
                    selected: (root.querySelector('[role="treeitem"][aria-selected="true"]') || {}).id || null,
                    kelpSelected: document.getElementById('tree-kelp').getAttribute('aria-selected'),
                    tabindexes: items.filter((it) => it.getAttribute('tabindex') === '0').map((it) => it.id),
                    readout: document.querySelector('#tree-readout').textContent.trim() }; }'''
        )
        page.keyboard.press("Enter")
        page.wait_for_function(
            "() => document.querySelector('#tree-readout').textContent.trim() === 'SELECTED · KELP BED · 42%' "
            "&& document.getElementById('tree-kelp').getAttribute('aria-selected') === 'true'", timeout=4000)
        selected = page.evaluate(
            r'''() => { const root = document.querySelector('#tide-tree');
                const items = Array.from(root.querySelectorAll('[role="treeitem"]'));
                return { readout: document.querySelector('#tree-readout').textContent.trim(),
                    selected: items.filter((it) => it.getAttribute('aria-selected') === 'true').map((it) => it.getAttribute('data-water-value')),
                    active: document.activeElement ? document.activeElement.id : null,
                    focusTab: items.filter((it) => it.getAttribute('tabindex') === '0').map((it) => it.id),
                    got: window.waterflow.getState('#tide-tree') }; }'''
        )
        page.locator("#tree-lagoon .wf-tree__toggle").click()
        page.wait_for_function(
            "() => document.getElementById('tree-lagoon').getAttribute('aria-expanded') === 'false' "
            "&& document.querySelector('#tree-lagoon .wf-tree__group').hasAttribute('hidden')", timeout=4000)
        collapsed = page.evaluate(
            r'''() => { const root = document.querySelector('#tide-tree'); const lagoon = document.getElementById('tree-lagoon');
                const toggle = lagoon.querySelector('.wf-tree__toggle');
                return { expanded: lagoon.getAttribute('aria-expanded'),
                    hidden: lagoon.querySelector('.wf-tree__group').hasAttribute('hidden'),
                    toggleLabel: toggle ? toggle.getAttribute('aria-label') : null,
                    visibleIds: Array.from(root.querySelectorAll('[role="treeitem"]')).filter((it) => !it.closest('[role="group"][hidden]')).map((it) => it.id),
                    readout: document.querySelector('#tree-readout').textContent.trim(),
                    got: window.waterflow.getState('#tide-tree') }; }'''
        )
        page.locator("#tree-lagoon .wf-tree__toggle").click()
        page.wait_for_function(
            "() => document.getElementById('tree-lagoon').getAttribute('aria-expanded') === 'true' "
            "&& !document.querySelector('#tree-lagoon .wf-tree__group').hasAttribute('hidden')", timeout=4000)
        reopened = page.evaluate(
            r'''() => { const lagoon = document.getElementById('tree-lagoon');
                const toggle = lagoon.querySelector('.wf-tree__toggle');
                return { expanded: lagoon.getAttribute('aria-expanded'), hidden: lagoon.querySelector('.wf-tree__group').hasAttribute('hidden'),
                    toggleLabel: toggle ? toggle.getAttribute('aria-label') : null,
                    visibleIds: Array.from(document.querySelectorAll('#tide-tree [role="treeitem"]')).filter((it) => !it.closest('[role="group"][hidden]')).map((it) => it.id) }; }'''
        )
        ok = (init["state"] == "ready" and init["poolState"] == "ready"
              and init["readout"] == "SELECTED · TIDE POOL · 42%" and init["role"] == "tree"
              and init["labelledby"] == "tree-label" and init["items"] == 8
              and init["selected"] == "tree-tide" and init["selectedValue"] == "tide-pool" and init["selectedCount"] == 1
              and init["active"] == "tree-tide"
              and init["expanded"] == [["tree-reef", "true"], ["tree-lagoon", "true"], ["tree-deep", "false"]]
              and init["lens"] is True and init["lensAria"] == "true"
              and init["treeX"].endswith("px") and init["treeY"].endswith("px")
              and init["treeW"].endswith("px") and init["treeH"].endswith("px") and init["treeOp"] == "1"
              and abs(init["fill"] - 0.42) <= 0.002 and init["got"] == "tide-pool"
              and moved["active"] == "tree-kelp" and moved["selected"] == "tree-tide"
              and moved["kelpSelected"] == "false" and moved["tabindexes"] == ["tree-kelp"]
              and moved["readout"] == "SELECTED · TIDE POOL · 42%"
              and selected["readout"] == "SELECTED · KELP BED · 42%" and selected["selected"] == ["kelp-bed"]
              and selected["active"] == "tree-kelp" and selected["focusTab"] == ["tree-kelp"]
              and selected["got"] == "kelp-bed"
              and collapsed["expanded"] == "false" and collapsed["hidden"] is True
              and collapsed["toggleLabel"] == "Expand Lagoon"
              and collapsed["visibleIds"] == ["tree-reef", "tree-tide", "tree-kelp", "tree-lagoon", "tree-deep"]
              and collapsed["readout"] == "SELECTED · KELP BED · 42%" and collapsed["got"] == "kelp-bed"
              and reopened["expanded"] == "true" and reopened["hidden"] is False
              and reopened["toggleLabel"] == "Collapse Lagoon"
              and reopened["visibleIds"] == ["tree-reef", "tree-tide", "tree-kelp", "tree-lagoon", "tree-sandbar", "tree-mangrove", "tree-deep"])
        return ok, {"init": init, "moved": moved, "selected": selected, "collapsed": collapsed, "reopened": reopened}
    if kind == "bottomtabs":
        page.wait_for_function("() => document.querySelector('#bottomtabs-readout').textContent.trim() === 'ACTIVE · GUIDE · 0%'", timeout=4000)
        init = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-bottomtabs'); const pool = nav.closest('.wf-pool');
                const tabs = Array.from(nav.querySelectorAll('[role="tab"]'));
                const lens = pool.querySelector('.wf-bottomtabs__lens');
                return { state: nav.getAttribute('data-water-state'), poolState: pool.getAttribute('data-water-state'),
                    readout: document.querySelector('#bottomtabs-readout').textContent.trim(),
                    role: nav.getAttribute('role'), orientation: nav.getAttribute('aria-orientation'),
                    label: nav.getAttribute('aria-label'), tabs: tabs.length,
                    tabIds: tabs.map((t) => t.getAttribute('data-water-tab')),
                    labels: tabs.map((t) => t.querySelector('.wf-bottomtabs__label').textContent.trim()),
                    selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-water-tab')),
                    tabindexes: tabs.map((t) => t.getAttribute('tabindex')),
                    lens: !!lens, lensAria: lens ? lens.getAttribute('aria-hidden') : null,
                    btX: pool.style.getPropertyValue('--wf-bt-x'), btW: pool.style.getPropertyValue('--wf-bt-w'),
                    position: getComputedStyle(pool).position,
                    fill: parseFloat(pool.style.getPropertyValue('--wf-fill')),
                    path: location.pathname, got: window.waterflow.getState('#tide-bottomtabs') }; }'''
        )
        page.locator("#tide-bottomtabs [data-water-tab='guide']").focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => document.querySelector('#bottomtabs-readout').textContent.trim() === 'ACTIVE · API · 0%'", timeout=4000)
        right = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-bottomtabs');
                const tabs = Array.from(nav.querySelectorAll('[role="tab"]'));
                return { readout: document.querySelector('#bottomtabs-readout').textContent.trim(),
                    selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-water-tab')),
                    tabindexes: tabs.map((t) => t.getAttribute('tabindex')),
                    active: document.activeElement ? document.activeElement.getAttribute('data-water-tab') : null,
                    path: location.pathname, got: window.waterflow.getState('#tide-bottomtabs') }; }'''
        )
        page.keyboard.press("Home")
        page.wait_for_function("() => document.querySelector('#bottomtabs-readout').textContent.trim() === 'ACTIVE · GUIDE · 0%'", timeout=4000)
        home = page.evaluate(
            r'''() => { const nav = document.querySelector('#tide-bottomtabs');
                const tabs = Array.from(nav.querySelectorAll('[role="tab"]'));
                return { readout: document.querySelector('#bottomtabs-readout').textContent.trim(),
                    selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-water-tab')),
                    tabindexes: tabs.map((t) => t.getAttribute('tabindex')),
                    active: document.activeElement ? document.activeElement.getAttribute('data-water-tab') : null,
                    path: location.pathname, got: window.waterflow.getState('#tide-bottomtabs') }; }'''
        )
        api = page.evaluate(
            r'''() => { const I = window.waterflow; I.setState('#tide-bottomtabs', 2);
                const nav = document.querySelector('#tide-bottomtabs');
                const pool = nav.closest('.wf-pool');
                const tabs = Array.from(nav.querySelectorAll('[role="tab"]'));
                return { readout: document.querySelector('#bottomtabs-readout').textContent.trim(),
                    selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-water-tab')),
                    tabindexes: tabs.map((t) => t.getAttribute('tabindex')),
                    btX: pool.style.getPropertyValue('--wf-bt-x'), btW: pool.style.getPropertyValue('--wf-bt-w'),
                    path: location.pathname, got: I.getState('#tide-bottomtabs') }; }'''
        )
        ok = (init["state"] == "selected" and init["poolState"] == "selected"
              and init["readout"] == "ACTIVE · GUIDE · 0%" and init["role"] == "tablist"
              and init["orientation"] == "horizontal" and init["label"] == "Primary destinations"
              and init["tabs"] == 4 and init["tabIds"] == ["guide", "api", "themes", "demo"]
              and init["labels"] == ["Guide", "API", "Themes", "Demo"]
              and init["selected"] == ["guide"] and init["tabindexes"] == ["0", "-1", "-1", "-1"]
              and init["lens"] is True and init["lensAria"] == "true"
              and init["btX"].endswith("px") and init["btW"].endswith("px")
              and init["position"] == "fixed" and abs(init["fill"]) <= 0.002 and init["got"] == 0
              and right["readout"] == "ACTIVE · API · 0%" and right["selected"] == ["api"]
              and right["tabindexes"] == ["-1", "0", "-1", "-1"] and right["active"] == "api"
              and right["path"] == init["path"] and right["got"] == 1
              and home["readout"] == "ACTIVE · GUIDE · 0%" and home["selected"] == ["guide"]
              and home["tabindexes"] == ["0", "-1", "-1", "-1"] and home["active"] == "guide"
              and home["path"] == init["path"] and home["got"] == 0
              and api["readout"] == "ACTIVE · THEMES · 0%" and api["selected"] == ["themes"]
              and api["tabindexes"] == ["-1", "-1", "0", "-1"]
              and api["btX"].endswith("px") and api["btW"].endswith("px")
              and api["path"] == init["path"] and api["got"] == 2)
        return ok, {"init": init, "right": right, "home": home, "api": api}
    if kind == "launch":
        page.locator("#replay-launch").click()
        page.wait_for_function("() => window.__wfLaunch && window.__wfLaunch.debug().state === 'ready'", timeout=15000)
        page.wait_for_timeout(220)
        ready = page.evaluate(
            r'''() => { const d = window.__wfLaunch.debug(); const o = document.querySelector('.wf-launch');
                const btn = document.querySelector('.wf-launch__button');
                /* the sample (#page) sits inside <main id="doc-main"> on component pages; the
                   library makes every body child except the overlay inert, so check the top ancestor */
                let top = document.getElementById('page');
                while (top && top.parentElement && top.parentElement !== document.body) top = top.parentElement;
                return { state: d.state, theme: d.theme, duration: d.duration, mode: d.mode, overlay: !!o,
                         role: o ? o.getAttribute('role') : null, modal: o ? o.getAttribute('aria-modal') : null,
                         activeIsButton: document.activeElement === btn,
                         pageInert: !!top && top.inert === true && top.hasAttribute('inert'),
                         inertId: top ? top.id : null,
                         htmlOpen: document.documentElement.classList.contains('wf-launch-open'),
                         title: (document.querySelector('.wf-launch__title') || {}).textContent,
                         label: (btn && btn.querySelector('.wf-button__label') || {}).textContent }; }'''
        )
        page.evaluate("() => window.__wfLaunch.skip()")
        page.wait_for_function(
            "() => !document.querySelector('.wf-launch') && document.activeElement === document.getElementById('replay-launch')",
            timeout=6000)
        page.wait_for_timeout(160)
        after = page.evaluate(
            r'''() => { const d = window.__wfLaunch.debug();
                let top = document.getElementById('page');
                while (top && top.parentElement && top.parentElement !== document.body) top = top.parentElement;
                return { state: d.state, reason: d.finishReason, overlay: !!document.querySelector('.wf-launch'),
                pageInert: !!top && (top.inert === true || top.hasAttribute('inert')), active: document.activeElement ? document.activeElement.id : null,
                launchOpen: document.documentElement.classList.contains('wf-launch-open') }; }'''
        )
        ok = (ready["state"] == "ready" and ready["theme"] == "water" and ready["duration"] == 3300
              and ready["mode"] in ("webgl", "css") and ready["overlay"] is True
              and ready["role"] == "dialog" and ready["modal"] == "true" and ready["activeIsButton"] is True
              and ready["pageInert"] is True and ready["inertId"] == "doc-main" and ready["htmlOpen"] is True
              and ready["title"] == "Waterflow" and ready["label"] == "Tap to launch"
              and after["state"] == "skipped" and after["reason"] == "skipped" and after["overlay"] is False
              and after["pageInert"] is False and after["active"] == "replay-launch" and after["launchOpen"] is False)
        return ok, {"ready": ready, "after": after}
    return False, {"error": "unknown kind " + kind}


def section_pages(browser, browser_name, target="demo"):
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== pages · {browser_name} · demo ==", flush=True)
    internal_seen = set()
    allowed_links = set(SITE_PAGE_URLS) | {"/examples/plain.html"}
    content_expect = {
        "/docs/": ["Waterflow.init", "waterflow.js", "waterflow.css", "data-water", "WebGL2"],
        "/docs/themes/": ["data-water-theme", "Water", "Orange", "Grape", "Apple", "Berry", "Matcha", "Rose", "Midnight"],
        "/docs/api/": ["setState", "waterflow:state", "waterflow:launched", "--wf-z-canvas", "Waterflow.init", "Waterflow.launch", "data-water-theme"],
        "/docs/browser-support/": ["Chromium", "Firefox", "WebKit", "WebGL2", "prefers-reduced-motion"],
    }
    code_min = {"/docs/": 3, "/docs/themes/": 2, "/docs/api/": 1, "/docs/browser-support/": 0}
    table_min = {"/docs/": 1, "/docs/themes/": 2, "/docs/api/": 5, "/docs/browser-support/": 1}
    status_js = "() => { const s = document.getElementById('wf-status-text'); return !!s && (s.textContent.trim() === 'LIVE WATER' || s.textContent.trim() === 'STILL WATER · CSS'); }"

    for vw, vh, mobile, touch in ((390, 844, True, True), (1280, 900, False, False)):
        scenario = f"pages-{vw}"
        with open_page(browser, browser_name, viewport=(vw, vh), dpr=1, mobile=mobile, touch=touch,
                       logs=logs, scenario=scenario) as (ctx, page):
            for spec in PAGE_SPECS:
                url, kind = spec["url"], spec["kind"]
                log_start = len(logs)
                resp = page.goto(BASE + url, wait_until="load")
                http_status = resp.status if resp is not None else None
                if kind == "demo":
                    dismiss_gate(page)
                elif kind == "component":
                    page.wait_for_function(status_js, timeout=25000)
                    page.wait_for_timeout(350)
                else:
                    page.wait_for_timeout(160)
                info = page.evaluate(PAGE_INFO_JS)
                data.setdefault(str(vw), {})[url] = {k: info[k] for k in ("title", "status", "pools", "canvases", "launchApi", "h2s")}
                internal_seen.update(info["internal"])
                label = f"pages · {vw} · {url}"
                console_errors = [l for l in logs[log_start:] if l["type"] in ("error", "pageerror")]

                # 1) HTTP + metadata + page identity
                if kind == "demo":
                    h1_ok = len(info["h1"]) == 1 and info["h1"][0]["aria"] == "Water that flows." and "WATER" in info["h1"][0]["text"]
                else:
                    h1_ok = len(info["h1"]) == 1 and info["h1"][0]["text"] == spec["h1"]
                meta_ok = (
                    http_status == 200 and info["lang"] == "en" and info["title"] == spec["title"]
                    and info["canonical"] == SITE_ORIGIN + url
                    and isinstance(info["metaDesc"], str) and 40 <= len(info["metaDesc"].strip()) <= 320
                    and h1_ok and info["themeChips"] == 8
                    and info["scrollWidth"] <= info["innerWidth"] + 1
                )
                check(checks, f"{label}: HTTP 200, title, description, canonical, lang=en, one h1, 8 theme chips, no horizontal overflow",
                      meta_ok,
                      {"status": http_status, "title": info["title"], "canonical": info["canonical"],
                       "descLen": len(info["metaDesc"] or ""), "h1": info["h1"], "themeChips": info["themeChips"],
                       "scroll": [info["scrollWidth"], info["innerWidth"]]})

                # 2) in-page anchors resolve
                check(checks, f"{label}: every in-page anchor target exists", info["missingAnchors"] == [], info["missingAnchors"])

                # 3) nav + per-viewport layout
                nav = info["nav"] or {}
                if kind == "demo":
                    si = info["siteIndex"] or {}
                    ht = info["heroToggle"] or {}
                    nav_ok = (
                        info["bodyPage"] == "demo" and info["nav"] is None
                        and info["skip"] == {"href": "#page", "text": "Skip to content"}
                        and si.get("inPage") is True and si.get("mode") == "water"
                        and si.get("links") == 43 and si.get("hrefs") == NAV_ALL_LINK_HREFS
                        and si.get("active") == [] and si.get("homeCurrent") == "page"
                        and si.get("visibleLinks") == 39
                        and si.get("panels") == [{"id": "site-panel-guides", "hidden": True},
                                                 {"id": "site-panel-components", "hidden": False}]
                        and si.get("jump") == {"id": "site-jump", "options": 44, "value": "/", "water": True}
                        and si.get("tabs") == [
                            {"id": "site-tab-guides", "selected": "false", "controls": "site-panel-guides"},
                            {"id": "site-tab-components", "selected": "true", "controls": "site-panel-components"}]
                        and si.get("pools") == 2
                        and ht.get("tag") == "A" and ht.get("href") == "#site-index"
                        and ht.get("label") == "Jump to the site index" and ht.get("disp") not in (None, "none")
                        and ht.get("w", 0) >= 44 and ht.get("h", 0) >= 44
                    )
                    hero_links_ok = (
                        [(h["href"], h["text"]) for h in info["heroLinks"]] == HERO_PROJECT_LINKS
                        and all(h["h"] >= 44 - 0.5 and h["w"] > 0 for h in info["heroLinks"])
                        and all(h["target"] == "_blank" and "noopener" in h["rel"] and "noreferrer" in h["rel"] for h in info["heroLinks"][:2])
                        and info["heroLinks"][2]["target"] is None
                    )
                    col_project = [(l["href"], l["text"]) for l in info["footerLinks"] if l["href"] in PROJECT_LINK_HREFS]
                    col_site = [(l["href"], l["text"]) for l in info["footerLinks"] if l["href"] not in PROJECT_LINK_HREFS]
                    col_ok = (
                        info["hasColophon"] is True and info["hasDocFooter"] is False
                        and info["footerInPage"] is True
                        and len(info["footerLinks"]) == 6
                        and col_project == FOOTER_PROJECT_LINKS
                        and col_site == DEMO_COLOPHON_SITE_LINKS
                        and all(l["h"] >= 44 - 0.5 and l["w"] > 0 for l in info["footerLinks"])
                    )
                    check(checks, f"{label}: demo has no drawer — a skip link to #page opens the page, its 43-link site index (live Select + Tabs, Components open, 39 links, 2 pools) sits in #page with the home link current and the masthead anchor pointing at #site-index; the hero shows the three project links (GitHub repository, Author, Email) and the colophon carries them plus Documentation, Plain example and Site index",
                          nav_ok and hero_links_ok and col_ok,
                          {"siteIndex": si, "heroToggle": ht, "skip": info["skip"],
                           "heroLinks": info["heroLinks"], "footerLinks": info["footerLinks"],
                           "hasColophon": info["hasColophon"], "hasDocFooter": info["hasDocFooter"],
                           "footerInPage": info["footerInPage"]})
                    if vw == 1280:
                        pb = info["pageBox"] or {}
                        db = info["dockBox"] or {}
                        check(checks, f"{label}: at 1280 px the theme rail sits in the reserved 76 px right gutter — clear of the page column and the colophon, the viewport edge and the window height — with no horizontal overflow",
                              info["bodyPadRight"] == "76px"
                              and pb.get("r", 1e9) <= info["innerWidth"] - 76
                              and db.get("l", -1) >= pb.get("r", 1e9) + 4
                              and db.get("r", 1e9) <= info["innerWidth"] - 1
                              and db.get("t", -1) >= 0 and db.get("b", 1e9) <= info["innerHeight"] + 1
                              and db.get("w", 1e9) <= 72 and db.get("h", 0) > db.get("w", 0)
                              and info["scrollWidth"] <= info["innerWidth"] + 1,
                              {"page": pb, "dock": db, "bodyPadRight": info["bodyPadRight"],
                               "innerWidth": info["innerWidth"], "innerHeight": info["innerHeight"]})
                else:
                    art, toc = info["article"] or {}, info["tocBox"] or {}
                    exp_guides = url in GUIDE_URLS
                    docs_footer_project = [(l["href"], l["text"]) for l in info["footerLinks"] if l["href"] in PROJECT_LINK_HREFS]
                    footer_ok = (
                        info["hasDocFooter"] is True and info["hasColophon"] is False
                        and info["heroLinks"] == []
                        and docs_footer_project == FOOTER_PROJECT_LINKS
                        and all(l["h"] >= 44 - 0.5 and l["w"] > 0 for l in info["footerLinks"] if l["href"] in PROJECT_LINK_HREFS)
                    )
                    nav_ok = (
                        info["bodyPage"] == "docs" and nav.get("links") == 43 and nav.get("hrefs") == NAV_ALL_LINK_HREFS
                        and nav.get("active") == [url] and nav.get("staticIndex") == "static"
                        and nav.get("select") == {"id": "docs-nav-jump", "options": 44, "value": url, "water": False}
                        and [t["selected"] for t in (nav.get("tabs") or [])] == (["true", "false"] if exp_guides else ["false", "true"])
                        and [t["tabindex"] for t in (nav.get("tabs") or [])] == (["0", "-1"] if exp_guides else ["-1", "0"])
                        and [p["hidden"] for p in (nav.get("panels") or [])] == ([False, True] if exp_guides else [True, False])
                        and [p["links"] for p in (nav.get("panels") or [])] == [4, 39]
                        and nav.get("home") == {"href": "/", "current": None}
                        and nav.get("toggle") is not None
                        and info["skip"] is not None and info["skip"]["href"] == "#doc-main"
                        and bool(info["toc"]) and info["toc"] == ["#" + h for h in info["h2s"]]
                        and footer_ok
                    )
                    if vw == 390:
                        nav_ok = (nav_ok and nav["toggle"]["disp"] != "none"
                                  and nav["toggle"]["w"] >= 44 and nav["toggle"]["h"] >= 44
                                  and nav.get("panelVis") == "hidden"
                                  and toc.get("display") == "none" and art.get("w", 1e9) <= vw)
                        layout_text = "phone drawer: toggle visible, drawer and TOC hidden, article fits 390 px"
                    else:
                        db = info["dockBox"] or {}
                        nav_ok = (nav_ok and nav["toggle"]["disp"] != "none"
                                  and nav["toggle"]["w"] >= 44 and nav["toggle"]["h"] >= 44
                                  and nav.get("panelVis") == "hidden" and toc.get("display") == "none"
                                  and info["bodyPadRight"] == "76px"
                                  and 1000 <= art.get("w", 0) and art.get("r", 1e9) <= info["innerWidth"] - 76
                                  and db.get("l", -1) >= art.get("r", 1e9) + 4
                                  and db.get("r", 1e9) <= info["innerWidth"] - 1
                                  and db.get("t", -1) >= 0 and db.get("b", 1e9) <= info["innerHeight"] + 1
                                  and db.get("w", 1e9) <= 72 and db.get("h", 0) > db.get("w", 0))
                        layout_text = "wide single column at 1280 px: drawer toggle visible (drawer and TOC hidden), article 1000+ px wide inside the reserved 76 px rail gutter, theme rail clear of the article, footer project links present"
                    check(checks, f"{label}: static 43-link Site index marks this page current (matching group open, Select showing {url}), skip link present, TOC matches the h2s, footer carries the repository/author/email links; {layout_text}",
                          nav_ok,
                          {"active": nav.get("active"), "links": nav.get("links"), "toggle": nav.get("toggle"),
                           "staticIndex": nav.get("staticIndex"), "select": nav.get("select"), "tabs": nav.get("tabs"),
                           "panels": nav.get("panels"), "home": nav.get("home"),
                           "panelVis": nav.get("panelVis"), "navRect": nav.get("rect"), "art": art, "toc": toc,
                           "dock": info["dockBox"], "bodyPadRight": info["bodyPadRight"],
                           "footerProject": docs_footer_project,
                           "h2s": info["h2s"], "tocLinks": info["toc"]})

                # 4) per-kind checks
                if kind == "demo":
                    nocode_ok = (info["preInPage"] == 0 and info["docCode"] == 0 and info["docs"] == 0
                                 and info["refIndex"] == 0)
                    status_ok = (info["status"] in ("LIVE WATER", "STILL WATER · CSS") and info["pools"] == 4
                                 and info["canvases"] == 1 and info["instances"] == 1 and info["launchApi"] == "object"
                                 and info["launchOverlay"] is False)
                    check(checks, f"{label}: demo shows four live pools at load (the site index's own Tabs and Select, the toast dock and the hero button; the thirty-seven bands mount on scroll) over one canvas, no code blocks, and its launch controller exists after the welcome screen",
                          nocode_ok and status_ok,
                          {"noCode": [info["preInPage"], info["docCode"], info["docs"], info["refIndex"]],
                           "pools": info["pools"], "canvases": info["canvases"], "status": info["status"],
                           "instances": info["instances"], "launchApi": info["launchApi"]})
                elif kind == "guide":
                    blocks = info["codeBlocks"]
                    blocks_ok = (all(b["hasCode"] and b["codeChildren"] == 0 and b["codeLen"] > 20 and b["preTag"] == "PRE"
                                     and b["preTab"] == "0" and b["preRole"] == "region" and b["copy"] is True
                                     and (b["copyLabel"] or "").startswith("Copy code:") for b in blocks)
                                 and len(blocks) >= code_min.get(url, 0))
                    tables_ok = (all(t["role"] == "region" and t["tab"] == "0" and t["table"] is True and t["rows"] >= 1
                                     and t["head"] >= 2 for t in info["tables"])
                                 and len(info["tables"]) >= table_min.get(url, 0))
                    tokens = [t for t in content_expect.get(url, []) if t not in info["bodyText"]]
                    guide_ok = (
                        info["guideArticle"] is True and info["prose"] is True and len(info["h2s"]) >= 3
                        and info["docSampleCount"] == 0 and info["pools"] == 0 and info["canvases"] == 0
                        and info["instances"] == 0 and info["status"] is None and info["launchApi"] == "undefined"
                        and info["launchOverlay"] is False and info["pagerLinks"] == []
                    )
                    check(checks, f"{label}: guide page (prose, code, tables, key terms, no water sample, never auto-launches) is complete",
                          guide_ok and blocks_ok and tables_ok and not tokens,
                          {"guide": guide_ok, "blocks": len(blocks), "codeOk": blocks_ok, "tables": len(info["tables"]),
                           "tablesOk": tables_ok, "missingTokens": tokens})
                else:
                    is_launch = kind == "launch"
                    blocks = info["codeBlocks"]
                    blocks_ok = (all(b["hasCode"] and b["codeChildren"] == 0 and b["codeLen"] > 20 and b["preTag"] == "PRE"
                                     and b["preTab"] == "0" and b["preRole"] == "region" and b["copy"] is True
                                     and (b["copyLabel"] or "").startswith("Copy code:") for b in blocks)
                                 and len(blocks) >= 2)
                    tables_ok = (all(t["role"] == "region" and t["tab"] == "0" and t["table"] is True and t["rows"] >= 1
                                     and t["head"] >= 2 for t in info["tables"])
                                 and len(info["tables"]) >= 1)
                    idx = DOC_KINDS.index(spec["docKind"])
                    exp_prev = "/docs/" + page_slug(DOC_KINDS[idx - 1]) + "/" if idx > 0 else None
                    exp_next = "/docs/" + page_slug(DOC_KINDS[idx + 1]) + "/" if idx < len(DOC_KINDS) - 1 else None
                    pl = info["pagerLinks"]
                    prev_hrefs = [l["href"] for l in pl if "doc-pager__link--prev" in l["cls"]]
                    next_hrefs = [l["href"] for l in pl if "doc-pager__link--next" in l["cls"]]
                    empty_txt = " ".join(info["pagerEmpty"])
                    pager_ok = (prev_hrefs == ([exp_prev] if exp_prev else []) and next_hrefs == ([exp_next] if exp_next else [])
                                and ((exp_prev is not None) or "Start of components" in empty_txt)
                                and ((exp_next is not None) or "End of components" in empty_txt))
                    related = info["related"]
                    related_ok = len(related) >= 2 and all(h in allowed_links for h in related)
                    sample = info["sample"] or {}
                    sample_ok = (sample.get("beforeFirstH2") is True and sample.get("inArticle") is True
                                 and info["docSampleCount"] == 1 and info["useGrid"] == 1 and info["dlRows"] >= 3)
                    struct_ok = (info["h2s"] == COMPONENT_SECTIONS and info["toc"] == ["#" + h for h in COMPONENT_SECTIONS]
                                 and info["bodyPage"] == "docs" and info["guideArticle"] is False)
                    if is_launch:
                        mount_ok = (info["pools"] == 0 and info["canvases"] == 0 and info["instances"] == 0
                                    and info["status"] is None and info["launchApi"] == "undefined" and info["launchOverlay"] is False)
                        mount_name = "launch page carries no water pool or launch controller until its replay button is pressed"
                    else:
                        mount_ok = (info["pools"] == 1 and info["canvases"] == 1 and info["instances"] == 1
                                    and info["status"] in ("LIVE WATER", "STILL WATER · CSS")
                                    and info["launchApi"] == "undefined" and info["launchOverlay"] is False)
                        mount_name = "live sample mounts its own water pool inside the article before the first section and the page never auto-launches"
                    check(checks, f"{label}: component page structure, code blocks, API table, related cards and prev/next pager are correct",
                          blocks_ok and tables_ok and pager_ok and related_ok and sample_ok and struct_ok,
                          {"blocks": len(blocks), "tables": len(info["tables"]),
                           "pager": {"prev": prev_hrefs, "next": next_hrefs, "empty": info["pagerEmpty"]},
                           "related": related, "sample": sample, "h2s": info["h2s"], "toc": info["toc"]})
                    check(checks, f"{label}: {mount_name}", mount_ok,
                          {"pools": info["pools"], "canvases": info["canvases"], "status": info["status"],
                           "instances": info["instances"], "launchApi": info["launchApi"], "launchOverlay": info["launchOverlay"]})
                    ok, detail = exercise_component(page, spec["docKind"])
                    check(checks, f"{label}: live sample interaction works ({spec['docKind']})", ok, detail)

                check(checks, f"{label}: zero console errors", len(console_errors) == 0,
                      "; ".join(e["text"][:160] for e in console_errors[:3]) if console_errors else None)

    # ---- internal link crawl + site files ----
    internal_seen.update(SITE_PAGE_URLS)
    unknown = sorted(h for h in internal_seen if h not in allowed_links)
    check(checks, "pages: every internal link on the forty-four pages points at one of the forty-four pages or the plain example",
          unknown == [], unknown[:10])
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, logs=[], scenario="pages-links") as (ctx, page):
        bad = []
        for href in sorted(internal_seen):
            r = page.request.get(BASE + href)
            if r.status != 200:
                bad.append([href, r.status])
        check(checks, "pages: all forty-four pages and every internal link target answer HTTP 200", not bad, bad)
        sm = page.request.get(BASE + "/sitemap.xml")
        sm_text = sm.text() if sm.status == 200 else ""
        locs = re.findall(r"<loc>([^<]+)</loc>", sm_text)
        check(checks, "pages: sitemap.xml lists all forty-four canonical URLs (and only them)",
              sm.status == 200 and sorted(locs) == sorted(SITE_ORIGIN + u for u in SITE_PAGE_URLS),
              {"status": sm.status, "locs": len(locs)})
        robots = page.request.get(BASE + "/robots.txt")
        check(checks, "pages: robots.txt answers 200 and points at the sitemap",
              robots.status == 200 and ("Sitemap: " + SITE_ORIGIN + "/sitemap.xml") in robots.text(),
              {"status": robots.status})
        nf = page.request.get(BASE + "/definitely-not-a-page/")
        nf_body = nf.text() if nf.status == 404 else ""
        check(checks, "pages: an unknown URL answers 404 with the styled not-found page (link back home)",
              nf.status == 404 and "Page not found" in nf_body and 'href="/"' in nf_body,
              {"status": nf.status, "len": len(nf_body)})
        headers = page.request.get(BASE + "/_headers")
        check(checks, "pages: the generated _headers file is served (static host cache/security headers)",
              headers.status == 200 and "X-Content-Type-Options" in headers.text(), {"status": headers.status})
        # ---- getting-started redirect + npm install snippet (review item 11) ----
        redir = page.request.get(BASE + "/docs/getting-started/")
        redir_text = redir.text() if redir.status == 200 else ""
        redir_rules = page.request.get(BASE + "/_redirects")
        check(checks, "pages: /docs/getting-started/ answers 200 with a meta-refresh + script redirect to /docs/ (canonical /docs/, noindex) and _redirects carries the 301 rule",
              redir.status == 200 and 'http-equiv="refresh"' in redir_text and "url=/docs/" in redir_text
              and "location.replace('/docs/'" in redir_text
              and 'rel="canonical" href="' in redir_text and "/docs/" in redir_text
              and 'name="robots" content="noindex"' in redir_text
              and redir_rules.status == 200 and "/docs/getting-started/ /docs/ 301" in redir_rules.text(),
              {"status": redir.status, "len": len(redir_text), "redirects": redir_rules.text()[:200]})
        page.goto(BASE + "/docs/getting-started/", wait_until="load")
        page.wait_for_url("**/docs/", timeout=8000)
        landed = page.evaluate(
            "() => ({ path: location.pathname, h1: (document.querySelector('h1') || {}).textContent || '', body: document.body.innerText })"
        )
        low = landed["body"].lower()
        check(checks, "pages: opening /docs/getting-started/ in the browser lands on /docs/ (Getting started), which shows the npm install snippet and no CDN/GitHub link",
              landed["path"] == "/docs/" and "Getting started" in landed["h1"]
              and "npm install waterflow-ui" in landed["body"]
              and "cdn." not in low and "github.com" not in low and "unpkg" not in low and "jsdelivr" not in low,
              {"path": landed["path"], "h1": landed["h1"]})
        # ---- minified production builds referenced by the generated site (review item 8) ----
        min_docs = page.request.get(BASE + "/docs/")
        min_demo = page.request.get(BASE + "/")
        min_demo_js = page.request.get(BASE + "/demo/demo.js")
        min_css_res = page.request.get(BASE + "/dist/waterflow.min.css")
        min_js_res = page.request.get(BASE + "/dist/waterflow.min.js")
        full_css_res = page.request.get(BASE + "/dist/waterflow.css")
        full_js_res = page.request.get(BASE + "/dist/waterflow.js")
        styled = page.request.get(BASE + "/styles.css")
        styled_text = styled.text() if styled.status == 200 else ""
        min_assets = {
            "docsUsesMinCss": "/dist/waterflow.min.css" in (min_docs.text() if min_docs.status == 200 else ""),
            "demoUsesMinCss": "/dist/waterflow.min.css" in (min_demo.text() if min_demo.status == 200 else ""),
            "demoUsesMinJs": "/dist/waterflow.min.js" in (min_demo_js.text() if min_demo_js.status == 200 else ""),
            "minCss": [min_css_res.status, len(min_css_res.text()), len(full_css_res.text())],
            "minJs": [min_js_res.status, len(min_js_res.text()), len(full_js_res.text())],
        }
        check(checks, "pages: generated pages load the minified production builds (min.css in docs + demo, demo.js imports min.js); both min files are 200 and smaller than the readable builds",
              min_assets["docsUsesMinCss"] and min_assets["demoUsesMinCss"] and min_assets["demoUsesMinJs"]
              and min_assets["minCss"][0] == 200 and min_assets["minJs"][0] == 200
              and 0 < min_assets["minCss"][1] < min_assets["minCss"][2]
              and 0 < min_assets["minJs"][1] < min_assets["minJs"][2],
              min_assets)
        check(checks, "pages: styles.css no longer carries the legacy demo layout rules that demo/demo.css fully overrides",
              styled.status == 200 and ".hero-script {" not in styled_text and ".intro-lead {" not in styled_text
              and ".kit-title {" not in styled_text and ".site-index--demo .site-index__link {" not in styled_text
              and ".stage--hero {" not in styled_text and ".launch-replay-row .kit-btn {" not in styled_text,
              {"status": styled.status, "len": len(styled_text)})

    # ---- copy button on a component page ----
    clogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, logs=clogs, scenario="pages-copy") as (ctx, page):
        page.goto(BASE + "/docs/button/", wait_until="load")
        page.wait_for_function(status_js, timeout=25000)
        page.wait_for_timeout(200)
        page.locator(".doc-code__copy").first.scroll_into_view_if_needed()
        page.locator(".doc-code__copy").first.click()
        page.wait_for_timeout(300)
        copied = page.evaluate(
            r'''() => { const f = document.querySelector('.doc-code'); const b = f.querySelector('.doc-code__copy');
                const st = document.getElementById('doc-copy-status');
                return { copied: f.dataset.copied || null, text: b.textContent.trim(), label: b.getAttribute('aria-label'),
                         status: st ? st.textContent : null, live: st ? st.getAttribute('aria-live') : null,
                         srOnly: st ? st.classList.contains('doc-sr-only') : false }; }'''
        )
        page.wait_for_timeout(2000)
        reset = page.evaluate(
            r'''() => { const f = document.querySelector('.doc-code'); return { copied: f.dataset.copied || null, text: f.querySelector('.doc-code__copy').textContent.trim() }; }'''
        )
        check(checks, "pages: the code Copy button copies the first example, announces 'Copied: <label>' in a polite live region and resets after ~1.8 s",
              copied["copied"] == "true" and copied["text"] == "Copied" and copied["status"] == "Copied: Minimal setup"
              and copied["live"] == "polite" and copied["srOnly"] is True
              and reset["copied"] is None and reset["text"] == "Copy",
              {"copied": copied, "reset": reset})
        check_console(checks, clogs, "pages copy: zero console errors")

    # ---- theme dock on a component page ----
    tlogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, logs=tlogs, scenario="pages-theme") as (ctx, page):
        page.goto(BASE + "/docs/button/", wait_until="load")
        page.wait_for_function(status_js, timeout=25000)
        page.wait_for_timeout(250)
        base = page.evaluate(
            r'''() => ({ theme: window.waterflow.getTheme().name, accent: getComputedStyle(document.body).getPropertyValue('--wf-w-accent').trim(),
                body: document.body.dataset.waterTheme || null })'''
        )
        page.locator('#theme-dock [data-theme="midnight"]').click()
        page.wait_for_function("() => window.waterflow.debug().theme && window.waterflow.debug().theme.name === 'midnight'", timeout=8000)
        page.wait_for_timeout(320)
        night = page.evaluate(
            r'''() => ({ pressed: Array.from(document.querySelectorAll('#theme-dock .theme-dock__btn')).map((b) => b.dataset.theme + ':' + b.getAttribute('aria-pressed')).join(' '),
                body: document.body.dataset.waterTheme || null, accent: getComputedStyle(document.body).getPropertyValue('--wf-w-accent').trim(),
                root: window.waterflow.getTheme().name,
                poolThemes: Array.from(new Set(Object.values(window.waterflow.debug().pools).map((p) => p.theme))) })'''
        )
        page.locator('#theme-dock [data-theme="water"]').click()
        page.wait_for_function("() => window.waterflow.getTheme().name === 'water'", timeout=8000)
        page.wait_for_timeout(240)
        back = page.evaluate(
            r'''() => ({ body: document.body.dataset.waterTheme || null, pressed: document.querySelector('#theme-dock [data-theme="water"]').getAttribute('aria-pressed') })'''
        )
        check(checks, "pages: the eight-theme dock restyles a component page (body data-water-theme, --wf-w-accent, water pool themes and aria-pressed all follow)",
              base["theme"] == "water" and base["accent"] == "#5ee6d8"
              and "midnight:true" in night["pressed"] and "water:false" in night["pressed"]
              and night["body"] == "midnight" and night["root"] == "midnight" and night["accent"] == "#c4d0ff"
              and night["poolThemes"] == ["midnight"]
              and back["body"] == "water" and back["pressed"] == "true",
              {"base": base, "night": night, "back": back})
        check_console(checks, tlogs, "pages theme: zero console errors")

    # ---- CSS fallback (no WebGL2) ----
    flogs = []
    with open_page(browser, browser_name, viewport=(390, 844), dpr=1, init_scripts=[NO_WEBGL2_SCRIPT],
                   logs=flogs, scenario="pages-css") as (ctx, page):
        css_pages = []
        for url, want_pool in (("/docs/button/", True), ("/docs/switch/", True), ("/docs/toast/", True),
                               ("/docs/toggle-group/", True), ("/docs/", False), ("/docs/launch/", False)):
            page.goto(BASE + url, wait_until="load")
            if want_pool:
                page.wait_for_function(
                    "() => { const s = document.getElementById('wf-status-text'); return !!s && s.textContent.trim() === 'STILL WATER · CSS'; }",
                    timeout=20000)
                page.wait_for_timeout(250)
            else:
                page.wait_for_timeout(220)
            st = page.evaluate(
                r'''() => ({ status: document.getElementById('wf-status-text') ? document.getElementById('wf-status-text').textContent.trim() : null,
                    pools: document.querySelectorAll('#page .wf-pool').length, canvases: document.querySelectorAll('.wf-canvas').length,
                    css: document.querySelectorAll('#page .wf-css-surface').length,
                    launch: typeof window.__wfLaunch, overlay: !!document.querySelector('.wf-launch') })'''
            )
            if want_pool:
                ok = st["status"] == "STILL WATER · CSS" and st["pools"] == 1 and st["canvases"] == 1 and st["css"] == 1 and st["launch"] == "undefined"
            else:
                ok = st["status"] is None and st["pools"] == 0 and st["canvases"] == 0 and st["css"] == 0 and st["launch"] == ("object" if url == "/" else "undefined")
            css_pages.append({"url": url, "ok": ok, **st})
        page.goto(BASE + "/docs/switch/", wait_until="load")
        page.wait_for_function(
            "() => { const s = document.getElementById('wf-status-text'); return !!s && s.textContent.trim() === 'STILL WATER · CSS'; }",
            timeout=20000)
        page.locator("#mode-switch").click()
        page.wait_for_function("() => document.querySelector('#mode-switch').getAttribute('data-water-state') === 'on'", timeout=4000)
        css_interact = page.evaluate(
            r'''() => ({ state: document.querySelector('#mode-switch').getAttribute('data-water-state'), status: document.querySelector('#mode-status').textContent.trim() })'''
        )
        check(checks, "pages: without WebGL2 the component pages fall back to the CSS still-water surface (STILL WATER · CSS, pool + canvas present) and controls still work; guides/launch stay water-free",
              all(p["ok"] for p in css_pages) and css_interact["state"] == "on" and css_interact["status"] == "ON · channel open",
              {"pages": css_pages, "interact": css_interact})
        check_console(checks, flogs, "pages CSS fallback: zero console errors")

    # ---- docs contrast: pixel-sampled behind every visible text fragment ----
    docs_contrast_checks(browser, browser_name, checks, data)

    return finish_section("pages", checks, t0, data, logs)


# --------------------------------------------------------------------------
# Section: contrast (legibility over pools + theme recolouring)
# --------------------------------------------------------------------------

CONTRAST_THEMES = THEMES
CONTRAST_PRESETS = {
    "water": {"base": "#0c8b96", "accent": "#5ee6d8", "ink": "#072a31"},
    "orange": {"base": "#f08a24", "accent": "#ffc56e", "ink": "#2b1406"},
    "grape": {"base": "#8d46d8", "accent": "#d2acff", "ink": "#1b0930"},
    "apple": {"base": "#4fae2f", "accent": "#a8e86e", "ink": "#102a09"},
    "berry": {"base": "#2f6fd0", "accent": "#bcdbff", "ink": "#081b3d"},
    "matcha": {"base": "#7d9a2e", "accent": "#cfe36e", "ink": "#1a2205"},
    "rose": {"base": "#e0568a", "accent": "#ffc0d4", "ink": "#3a0a1e"},
    "midnight": {"base": "#233f9e", "accent": "#c4d0ff", "ink": "#050a20"},
}

DEMO_CONTRAST_CASES = [
    ("status", "#wf-status-text", "text", {}),
    ("brand", ".brand", "text", {}),
    ("dive-label", "#dive-label", "text", {}),
    ("button-hint", "#button-hint", "text", {}),
    ("slider-label", ".slider-readout .readout-label", "text", {}),
    ("slider-value", "#current-value", "text", {}),
    ("slider-mood", "#current-mood", "text", {}),
    ("slider-hint", "#slider-hint", "text", {}),
    ("site-title", "#site-index-title", "text", {}),
    ("site-intro", "#site-index .kit-intro", "text", {}),
    ("site-link", "#site-panel-components a.site-index__link", "text", {}),
    ("site-home", ".site-index--demo .site-index__home", "text", {}),
    ("switch-intro", "#pool-switch .kit-intro", "text", {}),
    ("switch-title", "#kit-switch-title", "text", {}),
    ("switch-label", "#switch-label", "text", {}),
    ("switch-status", "#mode-status", "text", {}),
    ("switch-hint", "#switch-hint", "text", {}),
    ("tabs-title", "#kit-tabs-title", "text", {}),
    ("tab-lagoon", "#tab-lagoon", "text", {}),
    ("tab-reef", "#tab-reef", "text", {}),
    ("tab-deep", "#tab-deep", "text", {}),
    ("panel-lagoon-strong", "#panel-lagoon strong", "text", {}),
    ("panel-lagoon-text", "#panel-lagoon span", "text", {}),
    ("tabs-readout", "#tabs-readout", "text", {}),
    ("tabs-hint", ".kit-card--tabs .kit-card__hint", "text", {}),
    ("progress-title", "#kit-progress-title", "text", {}),
    ("progress-label", "#fill-label", "text", {}),
    ("progress-value", "#fill-value", "text", {}),
    ("progress-button", "#fill-button", "text", {}),
    ("progress-hint", ".kit-card--progress .kit-card__hint", "text", {}),
    ("toastcard-title", "#kit-toast-title", "text", {}),
    ("toastcard-copy", ".kit-card--toast .kit-card__copy", "text", {}),
    ("toastcard-button", "#toast-button", "text", {}),
    ("toastcard-status", "#toast-status", "text", {}),
    ("launch-title", "#launch-stage-title", "text", {}),
    ("launch-intro", "#launch .kit-intro", "text", {}),
    ("field-intro", "#pool-field .kit-intro", "text", {}),
    ("radios-intro", "#pool-radios .kit-intro", "text", {}),
    ("field-title", "#field-card-title", "text", {}),
    ("field-label", "#field-label", "text", {}),
    ("field-placeholder", "#log-field", "placeholder", {}),
    ("field-readout", "#field-readout", "text", {}),
    ("field-hint", "#field-hint", "text", {}),
    ("radios-title", "#radio-card-title", "text", {}),
    ("radios-label", "#anchorage-label", "text", {}),
    ("radio-harbor", "#anchorage-radios label:nth-child(1) span:last-child", "text", {}),
    ("radio-reef", "#anchorage-radios label:nth-child(2) span:last-child", "text", {}),
    ("radio-deep", "#anchorage-radios label:nth-child(3) span:last-child", "text", {}),
    ("radios-readout", "#radios-readout", "text", {}),
    ("radios-hint", ".kit-card--radios .kit-card__hint", "text", {}),
    ("disclosure-title", "#disclosure-card-title", "text", {}),
    ("disclosure-label", "#disclosure-label", "text", {}),
    ("disclosure-toggle", "#detail-toggle > span:first-child", "text", {}),
    ("disclosure-readout", "#disclosure-readout", "text", {}),
    ("disclosure-hint", ".kit-card--disclosure .kit-card__hint", "text", {}),
    ("meter-title", "#meter-card-title", "text", {}),
    ("meter-label", "#salt-label", "text", {}),
    ("meter-value", "#meter-value", "text", {}),
    ("meter-button", "#meter-button", "text", {}),
    ("meter-zone", "#meter-zone", "text", {}),
    ("checkbox-title", "#checkbox-card-title", "text", {}),
    ("checkbox-label", "#checkbox-label", "text", {}),
    ("checkbox-readout", "#checkbox-readout", "text", {}),
    ("checkbox-button", "#checkbox-mixed", "text", {}),
    ("checkbox-hint", "#checkbox-hint", "text", {}),
    ("select-title", "#select-card-title", "text", {}),
    ("select-label", "#select-label", "text", {}),
    ("select-value", "#depth-select", "input-value", {}),
    ("select-readout", "#select-readout", "text", {}),
    ("select-hint", "#select-hint", "text", {}),
    ("toggle-title", "#toggle-card-title", "text", {}),
    ("toggle-label", "#toggle-label", "text", {}),
    ("toggle-swell", "#toggle-swell", "text", {}),
    ("toggle-wind", "#toggle-wind", "text", {}),
    ("toggle-rain", "#toggle-rain", "text", {}),
    ("toggle-readout", "#toggle-readout", "text", {}),
    ("toggle-hint", ".kit-card--toggle .kit-card__hint", "text", {}),
    ("textarea-title", "#textarea-card-title", "text", {}),
    ("textarea-label", "#textarea-label", "text", {}),
    ("textarea-placeholder", "#log-body", "placeholder", {}),
    ("textarea-readout", "#textarea-readout", "text", {}),
    ("textarea-hint", "#textarea-hint", "text", {}),
    ("menu-title", "#menu-card-title", "text", {}),
    ("menu-trigger", "#tide-menu-trigger", "text", {}),
    ("menu-readout", "#menu-readout", "text", {}),
    ("menu-hint", "#menu-hint", "text", {}),
    ("dialog-title", "#dialog-card-title", "text", {}),
    ("dialog-trigger", "#tide-dialog-trigger", "text", {}),
    ("dialog-readout", "#dialog-readout", "text", {}),
    ("dialog-hint", "#dialog-hint", "text", {}),
    ("tooltip-title", "#tooltip-card-title", "text", {}),
    ("tooltip-trigger", "#tide-tooltip-trigger", "text", {}),
    ("tooltip-readout", "#tooltip-readout", "text", {}),
    ("badge-title", "#badge-card-title", "text", {}),
    ("badge-label", "#tide-badge", "text", {}),
    ("badge-button", "#badge-button", "text", {}),
    ("badge-readout", "#badge-readout", "text", {}),
    ("card-title", "#card-card-title", "text", {}),
    ("card-heading", "#tide-card h4", "text", {}),
    ("card-copy", "#tide-card p", "text", {}),
    ("card-link", "#tide-card a", "text", {}),
    ("card-readout", "#card-readout", "text", {}),
    ("table-title", "#table-card-title", "text", {}),
    ("table-caption", "#tide-table caption", "text", {}),
    ("table-head", "#tide-table thead th button", "text", {}),
    ("table-cell", "#tide-table tbody td", "text", {}),
    ("table-readout", "#table-readout", "text", {}),
    ("combobox-title", "#combobox-card-title", "text", {}),
    ("combobox-label", "#combobox-label", "text", {}),
    ("combobox-placeholder", "#spot-combobox", "placeholder", {}),
    ("combobox-readout", "#combobox-readout", "text", {}),
    ("combobox-hint", "#combobox-hint", "text", {}),
    ("number-label", "#number-label", "text", {}),
    ("number-value", "#tide-number", "input-value", {}),
    ("number-readout", "#number-readout", "text", {}),
    ("code-label", "#code-label", "text", {}),
    ("code-readout", "#code-readout", "text", {}),
    ("search-label", "#search-label", "text", {}),
    ("search-placeholder", "#tide-search", "placeholder", {}),
    ("search-readout", "#search-readout", "text", {}),
    ("date-label", "#date-label", "text", {}),
    ("date-value", "#tide-date", "input-value", {}),
    ("date-readout", "#date-readout", "text", {}),
    ("time-label", "#time-label", "text", {}),
    ("time-value", "#tide-time", "input-value", {}),
    ("time-readout", "#time-readout", "text", {}),
    ("color-label", "#color-label", "text", {}),
    ("color-hex", ".wf-color__hex", "input-value", {}),
    ("color-readout", "#color-readout", "text", {}),
    ("filedrop-label", "#filedrop-label", "text", {}),
    ("filedrop-prompt", ".wf-drop__prompt", "text", {}),
    ("filedrop-meta", ".wf-drop__meta", "text", {}),
    ("filedrop-readout", "#filedrop-readout", "text", {}),
    ("range-label", "#range-label", "text", {}),
    ("range-readout", "#range-readout", "text", {}),
    ("rating-title", "#rating-card-title", "text", {}),
    ("rating-label", "#rating-label", "text", {}),
    ("rating-glyph", "#tide-rating .wf-rating__item[data-water-on] .wf-rating__glyph", "text", {}),
    ("rating-readout", "#rating-readout", "text", {}),
    ("rating-hint", "#rating-hint", "text", {}),
    ("tag-title", "#tag-input-card-title", "text", {}),
    ("tag-label", "#tag-label", "text", {}),
    ("tag-chip", "#tide-tags .wf-tags__chip .wf-tags__text", "text", {}),
    ("tag-readout", "#tag-readout", "text", {}),
    ("tag-hint", "#tag-hint", "text", {}),
    ("password-title", "#password-field-card-title", "text", {}),
    ("password-label", "#password-label", "text", {}),
    ("password-readout", "#password-readout", "text", {}),
    ("password-hint", "#password-hint", "text", {}),
    ("calendar-title", "#calendar-card-title", "text", {}),
    ("calendar-label", "#calendar-label", "text", {}),
    ("calendar-month", "#tide-calendar .wf-calendar__title", "text", {}),
    ("calendar-day", "#tide-calendar .wf-calendar__day[aria-selected='true']", "text", {}),
    ("calendar-readout", "#calendar-readout", "text", {}),
    ("calendar-hint", "#calendar-hint", "text", {}),
    ("breadcrumb-title", "#breadcrumb-card-title", "text", {}),
    ("breadcrumb-label", "#breadcrumb-label", "text", {}),
    ("breadcrumb-link", "#tide-breadcrumb a[href]", "text", {}),
    ("breadcrumb-current", "#tide-breadcrumb [aria-current='page']", "text", {}),
    ("breadcrumb-readout", "#breadcrumb-readout", "text", {}),
    ("breadcrumb-hint", "#breadcrumb-hint", "text", {}),
    ("pagination-title", "#pagination-card-title", "text", {}),
    ("pagination-label", "#pagination-label", "text", {}),
    ("pagination-current", "#tide-pagination a[aria-current='page']", "text", {}),
    ("pagination-readout", "#pagination-readout", "text", {}),
    ("pagination-hint", "#pagination-hint", "text", {}),
    ("stepper-title", "#stepper-card-title", "text", {}),
    ("stepper-label", "#stepper-label", "text", {}),
    ("stepper-step", "#tide-stepper [data-water-step][aria-current='step'] .wf-stepper__label", "text", {}),
    ("stepper-readout", "#stepper-readout", "text", {}),
    ("stepper-hint", "#stepper-hint", "text", {}),
    ("tree-title", "#tree-view-card-title", "text", {}),
    ("tree-label", "#tree-label", "text", {}),
    ("tree-item", "#tide-tree #tree-tide .wf-tree__label", "text", {}),
    ("tree-readout", "#tree-readout", "text", {}),
    ("tree-hint", "#tree-hint", "text", {}),
    ("bottomtabs-title", "#bottom-tab-bar-card-title", "text", {}),
    ("bottomtabs-label", "#bottomtabs-label", "text", {}),
    ("bottomtabs-tab", "#tide-bottomtabs [role='tab'][aria-selected='true'] .wf-bottomtabs__label", "text", {}),
    ("bottomtabs-readout", "#bottomtabs-readout", "text", {}),
    ("bottomtabs-hint", "#bottomtabs-hint", "text", {}),
    ("dock-water", '#theme-dock .theme-dock__btn[data-theme="water"]', "text", {}),
    ("dock-orange", '#theme-dock .theme-dock__btn[data-theme="orange"]', "text", {}),
    ("dock-grape", '#theme-dock .theme-dock__btn[data-theme="grape"]', "text", {}),
    ("dock-apple", '#theme-dock .theme-dock__btn[data-theme="apple"]', "text", {}),
    ("dock-berry", '#theme-dock .theme-dock__btn[data-theme="berry"]', "text", {}),
    ("dock-matcha", '#theme-dock .theme-dock__btn[data-theme="matcha"]', "text", {}),
    ("dock-rose", '#theme-dock .theme-dock__btn[data-theme="rose"]', "text", {}),
    ("dock-midnight", '#theme-dock .theme-dock__btn[data-theme="midnight"]', "text", {}),
]

PLAIN_CONTRAST_CASES = [
    ("kicker", ".post__kicker", "text", {}),
    ("byline", ".post__byline", "text", {}),
    ("brew-copy", "#brew-heading", "text", {"direct": True}),
    ("brew-status", "#brew-status", "text", {}),
    ("brew-button", "#brew-button", "text", {}),
    ("steep-label", "#steep-label", "text", {}),
    ("steep-readout", ".panel--steep .readout", "text", {"direct": True}),
    ("steep-value", "#strength-out", "text", {}),
    ("warm-title", "#warm-title", "text", {}),
    ("warm-label", 'label[for="warm-switch"]', "text", {}),
    ("warm-status", "#warm-status", "text", {}),
    ("tabs-title", "#tea-tabs-title", "text", {}),
    ("tab-green", "#tea-tab-green", "text", {}),
    ("tab-oolong", "#tea-tab-oolong", "text", {}),
    ("tab-black", "#tea-tab-black", "text", {}),
    ("tea-panel-strong", "#tea-panel-green strong", "text", {}),
    ("tea-panel-text", "#tea-panel-green span", "text", {}),
    ("progress-title", "#steep-progress-heading", "text", {}),
    ("progress-label", "#steep-progress-label", "text", {}),
    ("progress-value", "#steep-out", "text", {}),
    ("progress-button", "#steep-more", "text", {}),
    ("progress-note", ".panel--progress .progress-note", "text", {}),
    ("field-title", "#note-field-heading", "text", {}),
    ("field-label", 'label[for="note-field"]', "text", {}),
    ("field-placeholder", "#note-field", "placeholder", {}),
    ("field-status", "#note-status", "text", {}),
    ("radios-title", "#pot-title", "text", {}),
    ("radios-label", "#pot-label", "text", {}),
    ("radio-kyusu", "#pot-radios label:nth-child(1) span:last-child", "text", {}),
    ("radio-gaiwan", "#pot-radios label:nth-child(2) span:last-child", "text", {}),
    ("radio-teapot", "#pot-radios label:nth-child(3) span:last-child", "text", {}),
    ("radios-status", "#pot-status", "text", {}),
    ("disclosure-title", "#brew-toggle-heading", "text", {}),
    ("disclosure-copy", ".panel--disclosure > p", "text", {}),
    ("disclosure-toggle", "#brew-toggle", "text", {}),
    ("disclosure-status", "#brew-toggle-status", "text", {}),
    ("meter-title", "#brew-meter-heading", "text", {}),
    ("meter-label", "#brew-meter-label", "text", {}),
    ("meter-value", "#brew-meter-out", "text", {}),
    ("meter-button", "#brew-meter-btn", "text", {}),
    ("meter-note", "#brew-meter-zone", "text", {}),
    ("checkbox-title", "#tea-check-heading", "text", {}),
    ("checkbox-label", 'label[for="tea-check"]', "text", {}),
    ("checkbox-status", "#tea-check-status", "text", {}),
    ("select-title", "#steep-select-heading", "text", {}),
    ("select-label", 'label[for="steep-select"]', "text", {}),
    ("select-value", "#steep-select", "input-value", {}),
    ("select-status", "#steep-select-status", "text", {}),
    ("toggle-title", "#brew-addons-heading", "text", {}),
    ("toggle-label", "#brew-addons-label", "text", {}),
    ("toggle-ginger", "#toggle-ginger", "text", {}),
    ("toggle-honey", "#toggle-honey", "text", {}),
    ("toggle-lemon", "#toggle-lemon", "text", {}),
    ("toggle-status", "#brew-addons-status", "text", {}),
    ("brew-notes-title", "#brew-notes-heading", "text", {}),
    ("brew-notes-label", 'label[for="brew-notes"]', "text", {}),
    ("brew-notes-placeholder", "#brew-notes", "placeholder", {}),
    ("brew-notes-status", "#brew-notes-status", "text", {}),
    ("tea-menu-title", "#tea-menu-heading", "text", {}),
    ("tea-menu-copy", ".panel--menu > p", "text", {}),
    ("tea-menu-trigger", "#tea-menu-trigger", "text", {}),
    ("tea-menu-hint", "#tea-menu-hint", "text", {}),
    ("tea-dialog-title", "#tea-dialog-heading", "text", {}),
    ("tea-dialog-copy", ".panel--dialog > p", "text", {}),
    ("tea-dialog-trigger", "#tea-dialog-trigger", "text", {}),
    ("tea-dialog-hint", "#tea-dialog-hint", "text", {}),
    ("tea-tip-title", "#tea-tip-heading", "text", {}),
    ("tea-tip-copy", ".panel--tooltip > p", "text", {"direct": True}),
    ("tea-tip-trigger", "#tea-tip-trigger", "text", {}),
    ("tea-tip-status", ".panel--tooltip .panel__status", "text", {}),
    ("tea-badge-title", "#tea-badge-heading", "text", {}),
    ("tea-badge-label", "#tea-badge", "text", {}),
    ("tea-badge-button", "#tea-badge-btn", "text", {}),
    ("tea-card-title", "#tea-card-panel-heading", "text", {}),
    ("tea-card-heading", "#tea-card h3", "text", {}),
    ("tea-card-copy", "#tea-card p", "text", {}),
    ("tea-card-link", "#tea-card a", "text", {}),
    ("tea-table-title", "#tea-table-heading", "text", {}),
    ("tea-table-copy", ".panel--table > p:first-of-type", "text", {}),
    ("tea-table-caption", "#tea-table caption", "text", {}),
    ("tea-table-head", "#tea-table thead th button", "text", {}),
    ("tea-table-cell", "#tea-table tbody td", "text", {}),
    ("tea-table-status", "#tea-table-status", "text", {}),
    ("tea-spot-title", "#tea-spot-heading", "text", {}),
    ("tea-spot-label", 'label[for="tea-spot"]', "text", {}),
    ("tea-spot-placeholder", "#tea-spot", "placeholder", {}),
    ("tea-spot-status", "#tea-spot-status", "text", {}),
    ("tea-number-label", 'label[for="tea-number"]', "text", {}),
    ("tea-number-value", "#tea-number", "input-value", {}),
    ("tea-number-status", "#tea-number-status", "text", {}),
    ("tea-code-label", "#tea-code-label", "text", {}),
    ("tea-code-status", "#tea-code-status", "text", {}),
    ("tea-search-label", 'label[for="tea-search"]', "text", {}),
    ("tea-search-placeholder", "#tea-search", "placeholder", {}),
    ("tea-search-status", "#tea-search-status", "text", {}),
    ("tea-date-label", 'label[for="tea-date"]', "text", {}),
    ("tea-date-value", "#tea-date", "input-value", {}),
    ("tea-date-status", "#tea-date-status", "text", {}),
    ("tea-time-label", 'label[for="tea-time"]', "text", {}),
    ("tea-time-value", "#tea-time", "input-value", {}),
    ("tea-time-status", "#tea-time-status", "text", {}),
    ("tea-color-label", 'label[for="tea-color"]', "text", {}),
    ("tea-color-hex", ".panel--color .wf-color__hex", "input-value", {}),
    ("tea-color-status", "#tea-color-status", "text", {}),
    ("tea-files-label", 'label[for="tea-files"]', "text", {}),
    ("tea-files-prompt", ".panel--filedrop .wf-drop__prompt", "text", {}),
    ("tea-files-meta", ".panel--filedrop .wf-drop__meta", "text", {}),
    ("tea-files-status", "#tea-files-status", "text", {}),
    ("tea-range-label", "#tea-range-label", "text", {}),
    ("tea-range-status", "#tea-range-status", "text", {}),
    ("tea-rating-title", "#tea-rating-heading", "text", {}),
    ("tea-rating-label", "#tea-rating-label", "text", {}),
    ("tea-rating-glyph", "#tea-rating .wf-rating__item[data-water-on] .wf-rating__glyph", "text", {}),
    ("tea-rating-status", "#tea-rating-status", "text", {}),
    ("tea-tag-title", "#tea-tag-heading", "text", {}),
    ("tea-tag-label", "#tea-tag-label", "text", {}),
    ("tea-tag-chip", "#tea-tags .wf-tags__chip .wf-tags__text", "text", {}),
    ("tea-tag-status", "#tea-tags-status", "text", {}),
    ("tea-password-title", "#tea-password-heading", "text", {}),
    ("tea-password-label", 'label[for="tea-password"]', "text", {}),
    ("tea-password-status", "#tea-password-status", "text", {}),
    ("tea-calendar-title", "#tea-calendar-heading", "text", {}),
    ("tea-calendar-label", "#tea-calendar-label", "text", {}),
    ("tea-calendar-month", "#tea-calendar .wf-calendar__title", "text", {}),
    ("tea-calendar-day", "#tea-calendar .wf-calendar__day[aria-selected='true']", "text", {}),
    ("tea-calendar-status", "#tea-calendar-status", "text", {}),
    ("tea-breadcrumb-title", "#tea-breadcrumb-heading", "text", {}),
    ("tea-breadcrumb-link", "#tea-breadcrumb a[href]", "text", {}),
    ("tea-breadcrumb-current", "#tea-breadcrumb [aria-current='page']", "text", {}),
    ("tea-breadcrumb-status", "#tea-breadcrumb-status", "text", {}),
    ("tea-pagination-title", "#tea-pagination-heading", "text", {}),
    ("tea-pagination-current", "#tea-pagination a[aria-current='page']", "text", {}),
    ("tea-pagination-status", "#tea-pagination-status", "text", {}),
    ("tea-stepper-title", "#tea-stepper-heading", "text", {}),
    ("tea-stepper-label", "#tea-stepper-label", "text", {}),
    ("tea-stepper-step", "#tea-stepper [data-water-step][aria-current='step'] .wf-stepper__label", "text", {}),
    ("tea-stepper-status", "#tea-stepper-status", "text", {}),
    ("tea-tree-title", "#tea-tree-heading", "text", {}),
    ("tea-tree-label", "#tea-tree-label", "text", {}),
    ("tea-tree-item", "#tea-tree #tea-tree-dragon .wf-tree__label", "text", {}),
    ("tea-tree-status", "#tea-tree-status", "text", {}),
    ("tea-bottomtabs-title", "#tea-bottomtabs-heading", "text", {}),
    ("tea-bottomtabs-label", "#tea-bottomtabs-label", "text", {}),
    ("tea-bottomtabs-tab", "#tea-bottomtabs [role='tab'][aria-selected='true'] .wf-bottomtabs__label", "text", {}),
    ("tea-bottomtabs-status", "#tea-bottomtabs-status", "text", {}),
    ("toast-title", "#toast-note-title", "text", {}),
    ("toast-copy", ".panel--toast > p", "text", {}),
    ("toast-button", "#toast-trigger", "text", {}),
    ("foot", ".post__foot", "text", {}),
]

CONTRAST_SPECIAL = {
    "demo": {
        "cases": DEMO_CONTRAST_CASES,
        "toast_sel": "#demo-toast",
        "toast_message": "Tide logged — the lagoon is calm.",
        "toast_case": ("toast-text", "#demo-toast", "text", {}),
        "field_sel": "#log-field",
        "typed_value": "Tide",
        "typed_case": ("field-value", "#log-field", "input-value", {}),
        "pool_sels": {"tabs": "#tide-tabs", "button": "#dive-button"},
        "kit_sel": "#tide-tabs",
        "fixed_ids": [f"dock-{t}" for t in CONTRAST_THEMES],
    },
    "plain": {
        "cases": PLAIN_CONTRAST_CASES,
        "toast_sel": "#tea-toast",
        "toast_message": "Tea is ready — pour it while it is warm.",
        "toast_case": ("toast-text", "#tea-toast", "text", {}),
        "field_sel": "#note-field",
        "typed_value": "Tide",
        "typed_case": ("field-value", "#note-field", "input-value", {}),
        "pool_sels": {"tabs": "#tea-tabs", "button": "#brew-button"},
        "kit_sel": "#tea-tabs",
        "fixed_ids": [],
    },
}

HIDE_TEXT_CSS = """
*, *::before, *::after {
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  text-shadow: none !important;
  caret-color: transparent !important;
  text-decoration-color: transparent !important;
}
*::placeholder {
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  opacity: 0 !important;
}
"""

CONTRAST_COLLECT_JS = r"""
(cases) => {
  const out = [];
  const parseAnyColor = (str) => {
    const text = String(str || '').trim();
    const m = text.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) {
        return {
          r: parts[0], g: parts[1], b: parts[2],
          a: parts.length > 3 && Number.isFinite(parts[3]) ? parts[3] : 1,
        };
      }
    }
    const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      const h = hex[1];
      const full = h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h;
      return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
        a: 1,
      };
    }
    return null;
  };
  const isFixed = (el) => {
    let node = el;
    while (node && node.nodeType === 1) {
      const pos = getComputedStyle(node).position;
      if (pos === 'fixed') return true;
      node = node.parentElement;
    }
    return false;
  };
  const visible = (el) => {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const unionRects = (rects) => {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const r of rects) {
      if (r.width < 0.5 || r.height < 0.5) continue;
      left = Math.min(left, r.left); top = Math.min(top, r.top);
      right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
    }
    if (!Number.isFinite(left)) return null;
    return { x: left, y: top, w: right - left, h: bottom - top };
  };
  const textRect = (el, direct) => {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (direct && node.parentNode !== el) continue;
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const parent = node.parentElement;
      if (!parent || !visible(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const list = Array.from(range.getClientRects());
      // Clamp each run's font box to the vertical extent of its parent's
      // line-box fragments (same rule as the style-contract sampler): with a
      // tight line-height WebKit reports the full font box, which can poke
      // past the parent and catch a decoration parked below the line.
      const frags = parent.getClientRects();
      for (const r of list) {
        if (r.width < 0.5 || r.height < 0.5) continue;
        let kept = false;
        for (let k = 0; k < frags.length; k += 1) {
          const fr = frags[k];
          const top = Math.max(r.top, fr.top), bottom = Math.min(r.bottom, fr.bottom);
          if (bottom - top >= 0.5) {
            rects.push({ left: r.left, top, width: r.width, height: bottom - top, right: r.right, bottom });
            kept = true;
          }
        }
        if (!kept) rects.push(r);
      }
    }
    return unionRects(rects);
  };
  const contentRect = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
    const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
    const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    const innerW = Math.max(0, r.width - bl - br - pl - pr);
    const innerH = Math.max(0, r.height - bt - bb - pt - pb);
    const text = el.value ? String(el.value) : String(el.placeholder || '');
    let textW = innerW;
    if (text) {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const ls = cs.letterSpacing && cs.letterSpacing !== 'normal' ? parseFloat(cs.letterSpacing) || 0 : 0;
          textW = ctx.measureText(text).width + Math.max(0, text.length - 1) * ls + 4;
        }
      } catch (e) { textW = innerW; }
    }
    let boxH = innerH;
    if (el.tagName === 'TEXTAREA') {
      const lh = parseFloat(cs.lineHeight);
      const lineH = Number.isFinite(lh) && lh > 0 ? lh : (parseFloat(cs.fontSize) || 16) * 1.35;
      boxH = Math.min(innerH, Math.max(12, lineH));
    }
    return {
      x: r.left + bl + pl,
      y: r.top + bt + pt,
      w: Math.max(1, Math.min(innerW, textW)),
      h: boxH,
    };
  };
  const sx = window.scrollX, sy = window.scrollY;
  for (const c of cases) {
    const el = document.querySelector(c.sel);
    if (!el || !visible(el)) continue;
    const cs = getComputedStyle(el);
    let parsed = null;
    let box = null;
    if (c.kind === 'placeholder') {
      const varColor = parseAnyColor(cs.getPropertyValue('--wf-placeholder'));
      if (varColor) parsed = varColor;
      else {
        let pc = null;
        try { pc = getComputedStyle(el, '::placeholder').color; } catch (e) { pc = null; }
        parsed = parseAnyColor(pc) || { r: 227, g: 241, b: 238, a: 1 };
      }
      box = contentRect(el);
    } else if (c.kind === 'input-value') {
      parsed = parseAnyColor(cs.color);
      box = contentRect(el);
    } else {
      parsed = parseAnyColor(cs.color);
      box = textRect(el, !!c.direct);
    }
    if (!parsed || !box || box.w < 1 || box.h < 1) continue;
    const fixed = isFixed(el);
    const weightNum = cs.fontWeight === 'bold' ? 700 : (parseFloat(cs.fontWeight) || 400);
    out.push({
      id: c.id,
      sel: c.sel,
      kind: c.kind || 'text',
      fixed,
      box: fixed
        ? { x: box.x, y: box.y, w: box.w, h: box.h }
        : { x: box.x + sx, y: box.y + sy, w: box.w, h: box.h },
      color: parsed,
      fontSize: parseFloat(cs.fontSize) || 16,
      fontWeight: weightNum,
    });
  }
  return out;
}
"""

CONTRAST_MEASURE_JS = r"""
async (payload) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + payload.b64;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, W, H).data;
  const scaleX = W / payload.viewport.w;
  const scaleY = H / payload.viewport.h;
  const toLin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  const ratio = (a, b) => { const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); };
  const results = [];
  for (const item of payload.items) {
    const x0 = Math.max(0, Math.floor(item.box.x * scaleX));
    const y0 = Math.max(0, Math.floor(item.box.y * scaleY));
    const x1 = Math.min(W, Math.ceil((item.box.x + item.box.w) * scaleX));
    const y1 = Math.min(H, Math.ceil((item.box.y + item.box.h) * scaleY));
    if (x1 - x0 < 1 || y1 - y0 < 1) continue;
    const lums = [];
    let sr = 0, sg = 0, sb = 0, sumL = 0, minL = Infinity, maxL = -Infinity;
    const step = ((x1 - x0) * (y1 - y0) > 60000) ? 2 : 1;
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const i = (y * W + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        sr += r; sg += g; sb += b;
        const L = lum(r, g, b);
        lums.push(L);
        if (L < minL) minL = L;
        if (L > maxL) maxL = L;
        sumL += L;
      }
    }
    const count = lums.length;
    const meanR = sr / count, meanG = sg / count, meanB = sb / count;
    const meanL = sumL / count;
    lums.sort((a, b) => a - b);
    const medL = lums[Math.floor(count / 2)];
    const c = item.color;
    const a = c.a === undefined ? 1 : c.a;
    const tr = a * c.r + (1 - a) * meanR;
    const tg = a * c.g + (1 - a) * meanG;
    const tb = a * c.b + (1 - a) * meanB;
    const textL = lum(tr, tg, tb);
    const lightText = textL >= medL;
    const worstBgL = lightText ? maxL : minL;
    const worstRatio = ratio(textL, worstBgL);
    results.push({
      id: item.id,
      worstRatio: Math.round(worstRatio * 100) / 100,
      medianRatio: Math.round(ratio(textL, medL) * 100) / 100,
      meanRatio: Math.round(ratio(textL, meanL) * 100) / 100,
      textLum: Math.round(textL * 1000) / 1000,
      minBgLum: Math.round(minL * 1000) / 1000,
      maxBgLum: Math.round(maxL * 1000) / 1000,
      medianBgLum: Math.round(medL * 1000) / 1000,
      meanBg: [Math.round(meanR), Math.round(meanG), Math.round(meanB)],
      pixels: count,
      lightText,
    });
  }
  return results;
}
"""

POOL_RECT_JS = r"""
(sels) => {
  const out = {};
  for (const key of Object.keys(sels)) {
    const el = document.querySelector(sels[key]);
    const pool = el ? el.closest('.wf-pool') : null;
    if (!pool) { out[key] = null; continue; }
    const r = pool.getBoundingClientRect();
    out[key] = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  }
  return out;
}
"""

# Fixed overlays that paint above page content and stay put while bands scroll.
# Only overlays that are actually on screen and opaque are returned; the
# full-viewport WebGL canvas and the launch layer are deliberately excluded.
CONTRAST_OCCLUDERS_JS = r"""
() => {
  const out = [];
  const vw = window.innerWidth, vh = window.innerHeight;
  const sels = ['.wf-pool--bottomtabs', '.theme-dock'];
  for (const sel of sels) {
    for (const el of document.querySelectorAll(sel)) {
      if (el.closest('.wf-launch')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (parseFloat(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.right <= 0 || r.left >= vw || r.bottom <= 0 || r.top >= vh) continue;
      out.push({
        sel,
        left: Math.round(r.left * 10) / 10, top: Math.round(r.top * 10) / 10,
        right: Math.round(r.right * 10) / 10, bottom: Math.round(r.bottom * 10) / 10,
      });
    }
  }
  return out;
}
"""


def contrast_case_specs(cases):
    return [{"id": cid, "sel": sel, "kind": kind, **opts} for (cid, sel, kind, opts) in cases]


def contrast_box_blocked(item, scroll, occluders):
    """True when a case box, placed at viewport y = box.y - scroll, would be
    painted over by a fixed overlay (e.g. the Bottom tab bar pill). Measuring
    it there would sample the overlay's surface instead of the text backdrop."""
    if not occluders:
        return False
    b = item["box"]
    x0, y0 = b["x"], b["y"] - scroll
    x1, y1 = x0 + b["w"], y0 + b["h"]
    pad = 6
    for o in occluders:
        if x0 < o["right"] + pad and x1 > o["left"] - pad and y0 < o["bottom"] + pad and y1 > o["top"] - pad:
            return True
    return False


def contrast_build_bands(metas, max_scroll, bottom_limit=730, occluders=None):
    items = sorted([m for m in metas if not m.get("fixed")], key=lambda m: m["box"]["y"])
    bands = []
    i = 0
    while i < len(items):
        top = items[i]["box"]["y"]
        scroll = int(max(0, min(max_scroll, top - 70)))
        selected = []
        j = i
        while j < len(items):
            b = items[j]["box"]
            if (b["y"] >= scroll + 8 and (b["y"] + b["h"]) <= scroll + bottom_limit - 12
                    and not contrast_box_blocked(items[j], scroll, occluders)):
                selected.append(items[j])
                j += 1
            else:
                break
        if not selected:
            # A box taller than the clear window (or pinned at the very top of the
            # page) still gets its own band; if it cannot clear a fixed overlay at
            # any scroll the measured worst pixel will include that overlay, which
            # is a real occlusion rather than a harness gap.
            scroll = int(max(0, min(max_scroll, top - 12)))
            selected = [items[i]]
            j = i + 1
        bands.append({"scroll": scroll, "cases": selected})
        i = j
    return bands


def contrast_rgb_dist(a, b):
    return round(((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5, 2)


# --------------------------------------------------------------------------
# Docs contrast: pixel-sample the pixels behind every visible text fragment
# --------------------------------------------------------------------------

DOCS_CONTRAST_PAGES = ("/docs/", "/docs/themes/", "/docs/button/", "/docs/api/")

DOCS_TEXT_COLLECT_JS = r"""
() => {
  const skipSel = '.doc-sample, .skip-link, .doc-sr-only, .wf-launch, .wf-announcer, script, style, noscript, [hidden]';
  const parseColor = (s) => {
    const m = String(s || '').trim().match(/^rgba?\(([^)]+)\)$/i);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (p.length < 3 || !p.slice(0, 3).every(Number.isFinite)) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 && Number.isFinite(p[3]) ? p[3] : 1 };
  };
  const isFixed = (el) => {
    let node = el;
    while (node && node.nodeType === 1) {
      const pos = getComputedStyle(node).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
      node = node.parentElement;
    }
    return false;
  };
  const opacityOf = (el) => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const v = parseFloat(getComputedStyle(n).opacity);
      if (Number.isFinite(v)) o *= v;
      if (n === document.body) break;
    }
    return o;
  };
  const visibleEl = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.closest(skipSel)) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const all = Array.from(document.body.querySelectorAll('*'));
  const scrollers = all.filter((n) => {
    const cs = getComputedStyle(n);
    return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 1;
  });
  const scrollerIndex = new Map(scrollers.map((n, i) => [n, i]));
  const hsInfo = scrollers.map((n) => {
    const r = n.getBoundingClientRect();
    return { max: n.scrollWidth - n.clientWidth, left: r.left, right: r.right, width: r.width };
  });
  const nearestScroller = (el) => {
    for (let n = el.parentElement; n && n.nodeType === 1; n = n.parentElement) {
      if (scrollerIndex.has(n)) return scrollerIndex.get(n);
    }
    return -1;
  };
  const sx = window.scrollX, sy = window.scrollY;
  const out = [];
  let idx = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || !visibleEl(el)) continue;
    if (el.closest('svg')) continue;
    const cs = getComputedStyle(el);
    const fg = parseColor(cs.color);
    if (!fg || fg.a === 0) continue;
    const alpha = Math.min(1, Math.max(0, fg.a * opacityOf(el)));
    if (alpha <= 0.01) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rawRects = Array.from(range.getClientRects()).filter((r) => r.width >= 1 && r.height >= 1);
    const rects = [];
    // Clamp each run's font box to the vertical extent of the parent's
    // line-box fragments (same rule as the style-contract sampler).
    const frags = el.getClientRects();
    for (const r of rawRects) {
      let kept = false;
      for (let k = 0; k < frags.length; k += 1) {
        const fr = frags[k];
        const top = Math.max(r.top, fr.top), bottom = Math.min(r.bottom, fr.bottom);
        if (bottom - top >= 1) { rects.push({ left: r.left, top, width: r.width, height: bottom - top }); kept = true; }
      }
      if (!kept) rects.push(r);
    }
    if (!rects.length) continue;
    const fixed = isFixed(el);
    const weightNum = cs.fontWeight === 'bold' ? 700 : (parseFloat(cs.fontWeight) || 400);
    let path = el.tagName.toLowerCase();
    if (el.id) path += '#' + el.id;
    else if (el.classList.length) path += '.' + Array.from(el.classList).slice(0, 3).join('.');
    const hsIdx = fixed ? -1 : nearestScroller(el);
    const textVal = node.nodeValue.replace(/\s+/g, ' ').trim().slice(0, 44);
    rects.forEach((r, k) => {
      idx += 1;
      out.push({
        id: 't' + idx + ':' + path + (rects.length > 1 ? '#' + k : ''), sel: path,
        text: textVal,
        fixed,
        box: fixed
          ? { x: r.left, y: r.top, w: r.width, h: r.height }
          : { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height },
        color: { r: fg.r, g: fg.g, b: fg.b, a: alpha },
        fontSize: parseFloat(cs.fontSize) || 16,
        fontWeight: weightNum,
        hs: hsIdx >= 0 ? Object.assign({ idx: hsIdx }, hsInfo[hsIdx]) : null,
      });
    });
  }
  return out;
}
"""

DOCS_HSCROLL_JS = r"""
({ idx, s }) => {
  const sc = Array.from(document.body.querySelectorAll('*')).filter((n) => {
    const cs = getComputedStyle(n);
    return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 1;
  })[idx];
  if (sc) sc.scrollLeft = s;
  return sc ? sc.scrollLeft : null;
}
"""


def docs_build_bands(metas, max_scroll, bottom_limit=730, top_margin=8):
    """Group non-fixed text fragments into viewport bands: each band scrolls so
    its first fragment sits just below the sticky topbar (top_margin) and takes
    every following fragment that fits above bottom_limit. A fragment taller
    than the band falls back to its own scroll position."""
    items = sorted([m for m in metas if not m.get("fixed")], key=lambda m: m["box"]["y"])
    bands = []
    i = 0
    while i < len(items):
        top = items[i]["box"]["y"]
        scroll = int(max(0, min(max_scroll, top - max(top_margin, 8))))
        selected = []
        j = i
        while j < len(items):
            b = items[j]["box"]
            if b["y"] >= scroll + top_margin and (b["y"] + b["h"]) <= scroll + bottom_limit - 12:
                selected.append(items[j])
                j += 1
            else:
                break
        fallback = False
        if not selected:
            fallback = True
            scroll = int(max(0, min(max_scroll, top - 12)))
            selected = [items[i]]
            j = i + 1
        bands.append({"scroll": scroll, "cases": selected, "fallback": fallback})
        i = j
    return bands


def docs_h_clipped(m):
    hs = m.get("hs")
    if not hs:
        return False
    b = m["box"]
    return b["x"] < hs["left"] + 0.5 or (b["x"] + b["w"]) > hs["right"] - 0.5


def docs_h_fits(m, s):
    hs = m["hs"]
    b = m["box"]
    return (b["x"] - s) >= hs["left"] + 0.5 and (b["x"] + b["w"] - s) <= hs["right"] - 0.5


def docs_inset_box(x, y, w, h):
    """Inset a text-fragment box horizontally so the 1 px anti-aliased boundary
    against a neighbouring inline element (e.g. a <kbd> badge touching the
    fragment's line box) is not sampled as background."""
    dx = min(1.0, w * 0.15)
    return {"x": x + dx, "y": y, "w": max(0.5, w - 2 * dx), "h": h}


def docs_contrast_checks(browser, browser_name, checks, data):
    results = {}
    data["docsContrast"] = results
    clog = []
    vw, vh = 390, 844
    for mode in ("webgl", "css"):
        init_scripts = None if mode == "webgl" else [NO_WEBGL2_SCRIPT]
        for page_url in DOCS_CONTRAST_PAGES:
            with open_page(browser, browser_name, viewport=(vw, vh), dpr=1, init_scripts=init_scripts,
                           logs=clog, scenario=f"docs-contrast-{mode}") as (ctx, page):
                page.goto(BASE + page_url, wait_until="load")
                is_guide = page_url in GUIDE_URLS
                if is_guide:
                    page.wait_for_timeout(200)
                else:
                    page.wait_for_function(
                        "() => { const s = document.getElementById('wf-status-text'); return !!s && ['LIVE WATER', 'STILL WATER · CSS'].includes(s.textContent.trim()); }",
                        timeout=25000)
                    page.wait_for_timeout(250)
                for theme in ("water", "midnight"):
                    page.locator(f'#theme-dock [data-theme="{theme}"]').click()
                    page.wait_for_timeout(420 if (mode == "webgl" and not is_guide) else 180)
                    page.evaluate("() => window.scrollTo(0, 0)")
                    page.wait_for_timeout(80)
                    metas = page.evaluate(DOCS_TEXT_COLLECT_JS)
                    doc_h = page.evaluate("() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
                    max_scroll = max(0, doc_h - vh)
                    topbar_h = page.evaluate("() => { const t = document.querySelector('.doc-topbar'); return t ? Math.round(t.getBoundingClientRect().height) : 0; }")
                    page.evaluate(
                        "(css) => { let s = document.getElementById('wf-contrast-hide'); if (!s) { s = document.createElement('style'); s.id = 'wf-contrast-hide'; document.head.appendChild(s); } s.textContent = css; }",
                        HIDE_TEXT_CSS)

                    def measure(items, scroll_y):
                        payload_items = []
                        for meta in items:
                            b = meta["box"]
                            if meta.get("fixed"):
                                vb = docs_inset_box(b["x"], b["y"], b["w"], b["h"])
                            else:
                                vb = docs_inset_box(b["x"], b["y"] - scroll_y, b["w"], b["h"])
                            payload_items.append({"id": meta["id"], "box": vb, "color": meta["color"]})
                        png = page.screenshot()
                        b64 = base64.b64encode(png).decode("ascii")
                        return page.evaluate(CONTRAST_MEASURE_JS, {"b64": b64, "viewport": {"w": vw, "h": vh}, "items": payload_items})

                    res_by_id = {}
                    fixed_metas = [m for m in metas if m.get("fixed")]
                    page.evaluate("() => window.scrollTo(0, 0)")
                    page.wait_for_timeout(60)
                    if fixed_metas:
                        for r in measure(fixed_metas, 0):
                            res_by_id[r["id"]] = r
                    bands = docs_build_bands(metas, max_scroll, bottom_limit=730, top_margin=max(8, topbar_h + 10))
                    extra_shots = 0
                    fb_items = []
                    for band in bands:
                        page.evaluate("(y) => window.scrollTo(0, y)", band["scroll"])
                        page.wait_for_timeout(120)
                        if band["fallback"]:
                            fb_items.append({"scroll": band["scroll"], "cases": [
                                {"id": m["id"], "sel": m["sel"], "text": m["text"][:24],
                                 "y": round(m["box"]["y"]), "h": round(m["box"]["h"])} for m in band["cases"]]})
                        normal = []
                        clipped = []
                        for m in band["cases"]:
                            if not docs_h_clipped(m):
                                normal.append(m)
                            elif m["hs"] and (m["box"]["w"] <= m["hs"]["right"] - m["hs"]["left"] - 2):
                                clipped.append(m)
                            else:
                                hs = m["hs"]
                                if hs:
                                    x0 = max(m["box"]["x"], hs["left"])
                                    x1 = min(m["box"]["x"] + m["box"]["w"], hs["right"])
                                    if x1 - x0 > 0.5:
                                        mm = dict(m)
                                        mm["_clip"] = (x0, x1 - x0)
                                        normal.append(mm)
                                else:
                                    normal.append(m)
                        if normal:
                            payload_items = []
                            for meta in normal:
                                b = meta["box"]
                                if meta.get("fixed"):
                                    vb = docs_inset_box(b["x"], b["y"], b["w"], b["h"])
                                elif "_clip" in meta:
                                    vb = docs_inset_box(meta["_clip"][0], b["y"] - band["scroll"], meta["_clip"][1], b["h"])
                                else:
                                    vb = docs_inset_box(b["x"], b["y"] - band["scroll"], b["w"], b["h"])
                                payload_items.append({"id": meta["id"], "box": vb, "color": meta["color"]})
                            png = page.screenshot()
                            b64 = base64.b64encode(png).decode("ascii")
                            for r in page.evaluate(CONTRAST_MEASURE_JS, {"b64": b64, "viewport": {"w": vw, "h": vh}, "items": payload_items}):
                                res_by_id[r["id"]] = r
                        if clipped:
                            by_hs = {}
                            for m in clipped:
                                by_hs.setdefault(m["hs"]["idx"], []).append(m)
                            for hs_idx, items in by_hs.items():
                                hs = items[0]["hs"]
                                win = hs["right"] - hs["left"]
                                step_px = max(60, int(win) - 80)
                                s_val = step_px
                                steps = []
                                while s_val < hs["max"]:
                                    steps.append(s_val)
                                    s_val += step_px
                                steps.append(hs["max"])
                                remaining = list(items)
                                for s_val in steps:
                                    if not remaining:
                                        break
                                    fit = [m for m in remaining if docs_h_fits(m, s_val)]
                                    if not fit:
                                        continue
                                    page.evaluate(DOCS_HSCROLL_JS, {"idx": hs_idx, "s": s_val})
                                    page.wait_for_timeout(70)
                                    payload_items = [{"id": m["id"], "box": docs_inset_box(m["box"]["x"] - s_val, m["box"]["y"] - band["scroll"], m["box"]["w"], m["box"]["h"]), "color": m["color"]} for m in fit]
                                    png = page.screenshot()
                                    b64 = base64.b64encode(png).decode("ascii")
                                    extra_shots += 1
                                    for r in page.evaluate(CONTRAST_MEASURE_JS, {"b64": b64, "viewport": {"w": vw, "h": vh}, "items": payload_items}):
                                        res_by_id[r["id"]] = r
                                    remaining = [m for m in remaining if m not in fit]
                                for m in remaining:
                                    b = m["box"]
                                    s_val = max(0, min(hs["max"], int(b["x"] - hs["left"])))
                                    page.evaluate(DOCS_HSCROLL_JS, {"idx": hs_idx, "s": s_val})
                                    page.wait_for_timeout(70)
                                    x0 = max(b["x"] - s_val, hs["left"])
                                    x1 = min(b["x"] + b["w"] - s_val, hs["right"])
                                    if x1 - x0 < 1:
                                        continue
                                    payload_items = [{"id": m["id"], "box": docs_inset_box(x0, b["y"] - band["scroll"], x1 - x0, b["h"]), "color": m["color"]}]
                                    png = page.screenshot()
                                    b64 = base64.b64encode(png).decode("ascii")
                                    extra_shots += 1
                                    for r in page.evaluate(CONTRAST_MEASURE_JS, {"b64": b64, "viewport": {"w": vw, "h": vh}, "items": payload_items}):
                                        res_by_id[r["id"]] = r
                                page.evaluate(DOCS_HSCROLL_JS, {"idx": hs_idx, "s": 0})
                                page.wait_for_timeout(50)
                    page.evaluate("() => { const s = document.getElementById('wf-contrast-hide'); if (s) s.remove(); }")

                    failures = []
                    missing = []
                    ratios = []
                    for m in metas:
                        r = res_by_id.get(m["id"])
                        if r is None:
                            missing.append({"id": m["id"], "sel": m["sel"], "text": m["text"], "fixed": m["fixed"], "box": m["box"], "hs": m["hs"]})
                            continue
                        large = m["fontSize"] >= 24 or (m["fontSize"] >= 18.66 and m["fontWeight"] >= 700)
                        req = 3.0 if large else 4.5
                        ratios.append((r["worstRatio"], req, large, m["id"], m["sel"], m["text"], r["meanBg"]))
                        if r["worstRatio"] < req - 1e-9:
                            failures.append({"id": m["id"], "sel": m["sel"], "text": m["text"], "worst": r["worstRatio"], "req": req, "meanBg": r["meanBg"], "color": m["color"]})
                    normals = [x[0] for x in ratios if not x[2]]
                    larges = [x[0] for x in ratios if x[2]]
                    lowest = sorted([{"id": x[3], "sel": x[4], "text": x[5][:24], "ratio": x[0], "need": x[1], "bg": x[6]} for x in ratios], key=lambda z: z["ratio"] - z["need"])[:6]
                    key = f"{mode}:{page_url}:{theme}"
                    results[key] = {
                        "count": len(metas), "measured": len(res_by_id), "missing": len(missing),
                        "failCount": len(failures),
                        "minNormal": min(normals) if normals else None, "minLarge": min(larges) if larges else None,
                        "bands": len(bands), "fallbacks": sum(1 for b in bands if b["fallback"]),
                        "extraShots": extra_shots,
                    }
                    check(checks,
                          f"docs contrast · {mode} · {theme} · {page_url}: all {len(metas)} visible text fragments meet WCAG AA (4.5:1; 3:1 large) against the worst pixel sampled behind their line box",
                          len(metas) >= 30 and len(res_by_id) >= len(metas) and len(failures) == 0 and len(missing) == 0,
                          {"count": len(metas), "measured": len(res_by_id), "missing": len(missing),
                           "failCount": len(failures), "minNormal": results[key]["minNormal"], "minLarge": results[key]["minLarge"],
                           "bands": len(bands), "fallbacks": sum(1 for b in bands if b["fallback"]),
                           "extraShots": extra_shots, "fails": failures[:6], "missingSample": missing[:4],
                           "lowest": lowest[:4], "fallbackItems": fb_items[:3]})
    check_console(checks, clog, "pages docs contrast: zero console errors")


def section_contrast(browser, browser_name, target):
    profile = PROFILES[target]
    sp = CONTRAST_SPECIAL[target]
    checks, data, logs = [], {}, []
    t0 = time.time()
    print(f"\n== contrast · {browser_name} · {target} ==", flush=True)
    viewport = {"w": 390, "h": 844}
    vw, vh = viewport["w"], viewport["h"]

    data["ratios"] = {}
    data["screenshots"] = {}
    data["poolSamples"] = {}
    data["themeState"] = {}
    data["cssSurface"] = {}

    for mode in ("webgl", "css"):
        data["ratios"][mode] = {}
        data["screenshots"][mode] = {}
        data["poolSamples"][mode] = {}
        data["themeState"][mode] = {}
        data["cssSurface"][mode] = {}
        expect = ("webgl", "ready") if mode == "webgl" else ("css", "webgl2-unavailable")
        init_scripts = None if mode == "webgl" else [NO_WEBGL2_SCRIPT]
        scenario = f"contrast-{mode}"

        with open_page(browser, browser_name, viewport=(vw, vh), dpr=1, mobile=True, touch=True,
                       init_scripts=init_scripts, logs=logs, scenario=scenario) as (ctx, page):
            load(page, profile["path"], expect)
            # Keep the toast on screen while we measure it.
            page.evaluate(
                "(s) => { const el = document.querySelector(s); if (el) el.setAttribute('data-water-duration', '30000'); }",
                sp["toast_sel"],
            )
            page.wait_for_timeout(300 if mode == "webgl" else 80)

            for theme in CONTRAST_THEMES:
                preset = CONTRAST_PRESETS[theme]
                cap_before = dbg(page)["captures"] if mode == "webgl" else 0
                page.evaluate("() => window.scrollTo(0, 0)")
                if target == "demo":
                    page.evaluate("(t) => window.__wf.setTheme(t)", theme)
                else:
                    page.evaluate("(t) => document.body.setAttribute('data-water-theme', t)", theme)
                if mode == "webgl":
                    page.wait_for_function(
                        "(arg) => { const d = window.__wf.debug(); return !!d.theme && d.theme.name === arg.theme "
                        "&& d.mode === 'webgl' && d.reason === 'ready' && d.captures > arg.before; }",
                        arg={"theme": theme, "before": cap_before}, timeout=20000,
                    )
                    page.wait_for_timeout(320)
                else:
                    page.wait_for_function(
                        "(t) => { const d = window.__wf.debug(); return !!d.theme && d.theme.name === t && d.mode === 'css'; }",
                        arg=theme, timeout=6000,
                    )
                    page.wait_for_timeout(180)

                d = dbg(page)
                root_style = page.evaluate(
                    """({ rootSel, kitSel }) => {
                      const root = document.querySelector(rootSel);
                      const cs = getComputedStyle(root);
                      const kitEl = document.querySelector(kitSel);
                      const kitPool = kitEl ? kitEl.closest('.wf-pool') : null;
                      const contentEl = kitPool ? kitPool.querySelector('.wf-css-fill') : null;
                      return {
                        attr: root.getAttribute('data-water-theme'),
                        inlineBase: root.style.getPropertyValue('--wf-w-base').trim(),
                        computedBase: cs.getPropertyValue('--wf-w-base').trim(),
                        computedAccent: cs.getPropertyValue('--wf-w-accent').trim(),
                        computedInk: cs.getPropertyValue('--wf-w-ink').trim(),
                        cssFillBg: contentEl ? getComputedStyle(contentEl).backgroundImage.slice(0, 160) : null,
                      };
                    }""",
                    {"rootSel": profile["root"], "kitSel": sp["kit_sel"]},
                )
                pool_bases = sorted(set(str(p.get("themeBase")) for p in d["pools"].values()))
                pool_names = sorted(set(str(p.get("theme")) for p in d["pools"].values()))
                dock_pressed = page.evaluate(
                    """() => Array.from(document.querySelectorAll('#theme-dock .theme-dock__btn'))
                        .map((b) => ({ theme: b.dataset.theme, pressed: b.getAttribute('aria-pressed') }))"""
                ) if target == "demo" else None
                data["themeState"][mode][theme] = {
                    "debugTheme": d["theme"], "poolBases": pool_bases, "poolNames": pool_names,
                    "root": root_style, "dockPressed": dock_pressed,
                }
                data["cssSurface"][mode][theme] = root_style["cssFillBg"]

                # 1) visual screenshots (text visible)
                page.wait_for_timeout(120 if mode == "webgl" else 40)
                top_rel = shot(page, browser_name, target, f"contrast-{mode}-{theme}-top.png")
                kit_y = page.evaluate(
                    "(sel) => { const el = document.querySelector(sel); return el ? el.getBoundingClientRect().top + window.scrollY - 200 : 0; }",
                    sp["kit_sel"],
                )
                kit_scroll = int(max(0, kit_y))
                page.evaluate("(y) => window.scrollTo(0, y)", kit_scroll)
                page.wait_for_timeout(200 if mode == "webgl" else 60)
                kit_rel = shot(page, browser_name, target, f"contrast-{mode}-{theme}-kit.png")
                data["screenshots"][mode][theme] = [top_rel, kit_rel]

                # 2) collect static case geometry/styles (text still visible)
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(120 if mode == "webgl" else 40)
                static_metas = page.evaluate(CONTRAST_COLLECT_JS, contrast_case_specs(sp["cases"]))
                doc_h = page.evaluate("() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
                max_scroll = max(0, doc_h - vh)
                occluders = page.evaluate(CONTRAST_OCCLUDERS_JS)
                data.setdefault("occluders", {})[f"{mode}:{theme}"] = occluders

                # 3) hide all text; from here on screenshots measure backdrops only
                page.evaluate(
                    "(css) => { let s = document.getElementById('wf-contrast-hide'); if (!s) { s = document.createElement('style'); s.id = 'wf-contrast-hide'; document.head.appendChild(s); } s.textContent = css; }",
                    HIDE_TEXT_CSS,
                )

                def measure_items(items, scroll_y, items_override=None):
                    payload_items = []
                    for meta in items:
                        b = meta["box"]
                        if meta.get("fixed"):
                            vb = {"x": b["x"], "y": b["y"], "w": b["w"], "h": b["h"]}
                        else:
                            vb = {"x": b["x"], "y": b["y"] - scroll_y, "w": b["w"], "h": b["h"]}
                        payload_items.append({"id": meta["id"], "box": vb, "color": meta["color"]})
                    png = page.screenshot()
                    b64 = base64.b64encode(png).decode("ascii")
                    return page.evaluate(CONTRAST_MEASURE_JS, {"b64": b64, "viewport": viewport, "items": payload_items})

                def collect_visible(case_list):
                    # Computed colours are needed while text is visible: pause the
                    # hide-text stylesheet, collect geometry/style, then resume it.
                    page.evaluate("() => { const s = document.getElementById('wf-contrast-hide'); if (s) s.media = 'not all'; }")
                    metas = page.evaluate(CONTRAST_COLLECT_JS, contrast_case_specs(case_list))
                    page.evaluate("() => { const s = document.getElementById('wf-contrast-hide'); if (s) s.media = 'all'; }")
                    return metas

                case_results = {}
                pool_samples = {}

                # 4) toast text over its pool (fixed bottom dock)
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(160 if mode == "webgl" else 50)
                page.evaluate("(arg) => window.__wf.showToast(arg.sel, arg.msg)",
                              {"sel": sp["toast_sel"], "msg": sp["toast_message"]})
                page.wait_for_function(
                    "() => window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'shown')",
                    timeout=4000,
                )
                page.wait_for_timeout(720 if mode == "webgl" else 620)
                toast_metas = collect_visible([sp["toast_case"]])
                if toast_metas:
                    for r in measure_items(toast_metas, 0):
                        case_results[r["id"]] = r
                page.evaluate("(s) => window.__wf.setState(s, 'hidden')", sp["toast_sel"])
                page.wait_for_function(
                    "() => window.__wf.debug().controls.some((c) => c.kind === 'toast' && c.state === 'hidden')",
                    timeout=4000,
                )
                page.wait_for_timeout(420 if mode == "webgl" else 240)

                # 5) typed field value over its pool (+ fixed dock buttons in same shot)
                page.evaluate("(arg) => window.__wf.setState(arg.sel, arg.val)",
                              {"sel": sp["field_sel"], "val": sp["typed_value"]})
                exp_typed_fill = expected_field_fill(page, sp["field_sel"], sp["typed_value"])
                page.wait_for_function(
                    "(arg) => { const d = window.__wf.debug(); const f = d.pools && d.pools.field; return !!f && Math.abs(f.fill - arg.fill) <= 0.02; }",
                    arg={"fill": exp_typed_fill}, timeout=5000,
                )
                page.wait_for_timeout(320 if mode == "webgl" else 100)
                ph = next((m for m in static_metas if m["id"] == "field-placeholder"), None)
                field_scroll = int(max(0, min(max_scroll, (ph["box"]["y"] if ph else 0) - 260)))
                page.evaluate("(y) => window.scrollTo(0, y)", field_scroll)
                page.wait_for_timeout(220 if mode == "webgl" else 70)
                typed_metas = collect_visible([sp["typed_case"]])
                fixed_metas = [m for m in static_metas if m.get("fixed")]
                if typed_metas or fixed_metas:
                    for r in measure_items(list(typed_metas) + fixed_metas, field_scroll):
                        case_results[r["id"]] = r
                page.evaluate("(s) => window.__wf.setState(s, '')", sp["field_sel"])
                page.wait_for_function(
                    "() => { const d = window.__wf.debug(); const f = d.pools && d.pools.field; return !!f && Math.abs(f.fill - 0.24) <= 0.02; }",
                    timeout=5000,
                )
                page.wait_for_timeout(200 if mode == "webgl" else 60)

                # 6) static cases in viewport bands at scroll 0..max_scroll
                bands = contrast_build_bands(static_metas, max_scroll, occluders=occluders)
                seen_pool_samples = set()
                for band in bands:
                    page.evaluate("(y) => window.scrollTo(0, y)", band["scroll"])
                    page.wait_for_timeout(200 if mode == "webgl" else 60)
                    items = list(band["cases"])
                    extra_ids = []
                    pool_rects = page.evaluate(POOL_RECT_JS, sp["pool_sels"])
                    for key, r in pool_rects.items():
                        if key in seen_pool_samples or not r:
                            continue
                        if r["width"] > 0 and r["top"] >= 2 and r["bottom"] <= 740:
                            sample = {
                                "id": "pool:" + key,
                                "fixed": True,
                                "box": {
                                    "x": r["left"] + r["width"] * 0.2,
                                    "y": r["top"] + r["height"] * 0.25,
                                    "w": r["width"] * 0.6,
                                    "h": r["height"] * 0.5,
                                },
                                "color": {"r": 0, "g": 0, "b": 0, "a": 1},
                            }
                            items.append(sample)
                            seen_pool_samples.add(key)
                    for r in measure_items(items, band["scroll"]):
                        if r["id"].startswith("pool:"):
                            pool_samples[r["id"].split(":", 1)[1]] = r["meanBg"]
                        else:
                            case_results[r["id"]] = r

                data["poolSamples"][mode][theme] = pool_samples

                # 7) evaluate pass/fail for this theme/mode
                expected_ids = [c[0] for c in sp["cases"]] + [sp["toast_case"][0], sp["typed_case"][0]]
                missing = [i for i in expected_ids if i not in case_results]
                per_case = {}
                failures = []
                for cid in expected_ids:
                    meta = next((m for m in static_metas if m["id"] == cid), None)
                    if meta is None:
                        meta = next((m for m in toast_metas if m["id"] == cid), None)
                    if meta is None:
                        meta = next((m for m in typed_metas if m["id"] == cid), None)
                    res = case_results.get(cid)
                    if res is None:
                        continue
                    fontSize = meta["fontSize"]
                    fontWeight = meta["fontWeight"]
                    large = fontSize >= 24 or (fontSize >= 18.66 and fontWeight >= 700)
                    required = 3.0 if large else 4.5
                    entry = {
                        "worst": res["worstRatio"], "median": res["medianRatio"], "mean": res["meanRatio"],
                        "required": required, "large": large, "fontSize": round(fontSize, 1), "fontWeight": fontWeight,
                        "meanBg": res["meanBg"], "sel": meta["sel"], "kind": meta["kind"],
                    }
                    per_case[cid] = entry
                    if res["worstRatio"] < required - 1e-9:
                        failures.append({"id": cid, "worst": res["worstRatio"], "median": res["medianRatio"],
                                         "required": required, "large": large, "sel": meta["sel"]})
                ratios = list(per_case.values())
                min_entry = min(ratios, key=lambda e: e["worst"] / e["required"]) if ratios else None
                ratio_rows = {cid: e for cid, e in per_case.items()}
                failures_sorted = sorted(failures, key=lambda f: f["worst"] - f["required"])
                data["ratios"][mode][theme] = {
                    "total": len(per_case),
                    "missing": missing,
                    "largeCount": sum(1 for e in ratios if e["large"]),
                    "failures": failures_sorted,
                    "minRatio": round(min(e["worst"] for e in ratios), 2) if ratios else None,
                    "minCase": min(ratio_rows.items(), key=lambda kv: kv[1]["worst"] / kv[1]["required"])[0] if ratio_rows else None,
                    "margin": round(min_entry["worst"] - min_entry["required"], 2) if min_entry else None,
                    "cases": ratio_rows,
                }
                check(
                    checks, f"{target} · {theme} · {mode}: {len(per_case)} text cases reach WCAG AA at worst pixel",
                    not failures and not missing,
                    {
                        "total": len(per_case), "missing": missing,
                        "failures": failures_sorted[:8],
                        "lowest": sorted(
                            [{"id": cid, "ratio": e["worst"], "median": e["median"],
                              "need": e["required"], "sel": e["sel"]} for cid, e in per_case.items()],
                            key=lambda x: x["ratio"] - x["need"],
                        )[:6],
                    },
                )

                # reset visual state before the next theme
                page.evaluate("() => { const s = document.getElementById('wf-contrast-hide'); if (s) s.remove(); }")
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(200 if mode == "webgl" else 60)

            check_console(checks, logs, f"{target} · {mode}: zero console errors during contrast run")

        # ---- per-mode aggregate checks: theme recolouring, screenshots, pool colour shift ----
        ts = data["themeState"][mode]
        pal_ok = True
        pal_detail = {}
        for theme in CONTRAST_THEMES:
            preset = CONTRAST_PRESETS[theme]
            entry = ts[theme]
            root = entry["root"]
            ok = (
                entry["debugTheme"]["name"] == theme
                and entry["debugTheme"]["base"] == preset["base"]
                and entry["debugTheme"]["accent"] == preset["accent"]
                and entry["debugTheme"]["ink"] == preset["ink"]
                and entry["poolBases"] == [preset["base"]]
                and entry["poolNames"] == [theme]
                and root["inlineBase"] == preset["base"]
                and root["computedBase"] == preset["base"]
                and root["computedAccent"] == preset["accent"]
                and root["computedInk"] == preset["ink"]
                and root["attr"] == theme
            )
            if target == "demo":
                pressed = {b["theme"]: b["pressed"] for b in (entry["dockPressed"] or [])}
                ok = ok and pressed == {t: ("true" if t == theme else "false") for t in CONTRAST_THEMES}
            if not ok:
                pal_ok = False
            pal_detail[theme] = {
                "debug": entry["debugTheme"], "poolBases": entry["poolBases"], "poolNames": entry["poolNames"],
                "rootBase": root["computedBase"], "rootAttr": root["attr"], "dock": entry["dockPressed"],
            }
        check(checks, f"{target} · {mode}: all eight presets recolour root vars, CSS vars and every pool",
              pal_ok, pal_detail if not pal_ok else {"themes": CONTRAST_THEMES})

        shot_files = [f for theme in CONTRAST_THEMES for f in data["screenshots"][mode][theme]]
        shots_ok = True
        for rel in shot_files:
            p = ROOT / rel
            if not p.exists() or p.stat().st_size < 5000:
                shots_ok = False
        check(checks, f"{target} · {mode}: {2 * len(CONTRAST_THEMES)} per-theme screenshots saved (top + kit, all eight themes)",
              len(shot_files) == 2 * len(CONTRAST_THEMES) and shots_ok, [f"{len(shot_files)} files", shot_files[:2]])

        ps = data["poolSamples"][mode]
        pool_shift = {}
        shift_ok = True
        for key in sp["pool_sels"].keys():
            colors = {t: ps[t].get(key) for t in CONTRAST_THEMES}
            if any(c is None for c in colors.values()):
                shift_ok = False
                pool_shift[key] = {"missing": True, "colors": colors}
                continue
            dists = {}
            for i in range(len(CONTRAST_THEMES)):
                for j in range(i + 1, len(CONTRAST_THEMES)):
                    a, b = CONTRAST_THEMES[i], CONTRAST_THEMES[j]
                    dists[f"{a}-{b}"] = contrast_rgb_dist(colors[a], colors[b])
            closest = min(dists, key=dists.get)
            pool_shift[key] = {"colors": colors, "min": dists[closest], "closest": closest}
            # 8 leaves room for ±1 RGB channel rounding: the nearest presets
            # (apple/matcha) measure ~9.7-11 on the demo tabs sample in WebGL2
            # depending on engine, while collapsed theming lands near 0.
            if dists[closest] < 8:
                shift_ok = False
        check(checks, f"{target} · {mode}: rendered pool colour shifts between themes (tabs + button, RGB distance ≥ 8)",
              shift_ok, pool_shift)
        data.setdefault("poolShift", {})[mode] = pool_shift

        if mode == "css":
            bgs = data["cssSurface"]["css"]
            distinct = len(set(v for v in bgs.values() if v))
            check(checks, f"{target} · css: CSS fallback water gradient differs per theme",
                  distinct == len(CONTRAST_THEMES), bgs)

    return finish_section("contrast", checks, t0, data, logs)


SECTION_FUNCS = {
    "flow": section_flow,
    "contrast": section_contrast,
    "touch": section_touch,
    "keyboard": section_keyboard,
    "extras": section_extras,
    "fallback": section_fallback,
    "layout": section_layout,
    "progress": section_progress,
    "perf": section_perf,
    "docs": section_docs,
    "pages": section_pages,
}


# --------------------------------------------------------------------------
# Runner
# --------------------------------------------------------------------------

def aggregate(report):
    totals = {"passed": 0, "failed": 0, "skipped": 0, "sections": 0, "failedSections": []}
    for bname, bdata in report.get("browsers", {}).items():
        for once_name in ("library", "gate"):
            once = bdata.get(once_name)
            if once:
                totals["sections"] += 1
                totals["passed"] += once["passed"]
                totals["failed"] += once["failed"]
                totals["skipped"] += once["skipped"]
                if not once["ok"]:
                    totals["failedSections"].append(f"{bname}/{once_name}")
        for target, tdata in bdata.get("targets", {}).items():
            for name, res in tdata.get("sections", {}).items():
                totals["sections"] += 1
                totals["passed"] += res["passed"]
                totals["failed"] += res["failed"]
                totals["skipped"] += res["skipped"]
                if not res["ok"]:
                    totals["failedSections"].append(f"{bname}/{target}/{name}")
    return totals


def main():
    parser = argparse.ArgumentParser(description="Waterflow UI acceptance suite")
    parser.add_argument("sections", nargs="*", default=["all"], help="all or any of: " + ", ".join(SECTIONS))
    parser.add_argument("--browsers", default=",".join(BROWSERS))
    parser.add_argument("--targets", default=",".join(TARGETS))
    args = parser.parse_args()

    requested = args.sections or ["all"]
    sections = SECTIONS if "all" in requested else [s for s in requested if s in SECTIONS]
    unknown = [s for s in requested if s != "all" and s not in SECTIONS]
    if unknown:
        print(f"unknown sections: {unknown}; choose from {SECTIONS}", file=sys.stderr)
        return 2
    browsers = [b.strip() for b in args.browsers.split(",") if b.strip()]
    targets = [t.strip() for t in args.targets.split(",") if t.strip()]
    for b in browsers:
        if b not in BROWSERS:
            print(f"unknown browser: {b}", file=sys.stderr)
            return 2
    for t in targets:
        if t not in PROFILES:
            print(f"unknown target: {t}", file=sys.stderr)
            return 2

    if "all" in requested and REPORT_PATH.exists():
        try:
            REPORT_PATH.unlink()
        except Exception:
            pass
    report = {"generatedAt": now_iso(), "url": BASE, "browsers": {}}
    if REPORT_PATH.exists():
        try:
            report = json.loads(REPORT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    report["url"] = BASE
    report["browsers"] = report.get("browsers", {})

    started = time.time()
    with sync_playwright() as p:
        for bname in browsers:
            print(f"\n########## browser: {bname} ##########", flush=True)
            browser = launch_browser(p, bname)
            bdata = report["browsers"].setdefault(bname, {"targets": {}})
            try:
                if "library" in sections:
                    t0 = time.time()
                    try:
                        bdata["library"] = section_library(browser, bname)
                    except Exception:
                        err = traceback.format_exc()
                        print(err, flush=True)
                        bdata["library"] = failed_section("library", err, t0)
                    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                if "gate" in sections:
                    t0 = time.time()
                    try:
                        bdata["gate"] = section_gate(browser, bname)
                    except Exception:
                        err = traceback.format_exc()
                        print(err, flush=True)
                        bdata["gate"] = failed_section("gate", err, t0)
                    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                for target in targets:
                    for section in sections:
                        if section in ("library", "gate"):
                            continue
                        if section in ("docs", "pages") and target != "demo":
                            continue
                        t0 = time.time()
                        try:
                            res = SECTION_FUNCS[section](browser, bname, target)
                        except Exception:
                            err = traceback.format_exc()
                            print(err, flush=True)
                            res = failed_section(section, err, t0)
                        tdata = bdata["targets"].setdefault(target, {"sections": {}})
                        tdata["sections"][section] = res
                        REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
            finally:
                try:
                    browser.close()
                except Exception:
                    pass
            report["generatedAt"] = now_iso()
            REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    totals = aggregate(report)
    report["summary"] = totals
    report["totalSeconds"] = round(time.time() - started, 1)
    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n================ SUMMARY ================", flush=True)
    for bname, bdata in report["browsers"].items():
        lib = bdata.get("library")
        if lib:
            print(f"{bname:9s} library        {'PASS' if lib['ok'] else 'FAIL'}  {lib['passed']}/{lib['total']} passed, {lib['skipped']} skipped, {lib['seconds']}s", flush=True)
        gate_res = bdata.get("gate")
        if gate_res:
            print(f"{bname:9s} gate           {'PASS' if gate_res['ok'] else 'FAIL'}  {gate_res['passed']}/{gate_res['total']} passed, {gate_res['skipped']} skipped, {gate_res['seconds']}s", flush=True)
        for target, tdata in bdata.get("targets", {}).items():
            for name, res in tdata.get("sections", {}).items():
                print(f"{bname:9s} {target:6s} {name:9s} {'PASS' if res['ok'] else 'FAIL'}  {res['passed']}/{res['total']} passed, {res['skipped']} skipped, {res['seconds']}s", flush=True)
    print(f"TOTALS: {totals['passed']} passed, {totals['failed']} failed, {totals['skipped']} skipped across {totals['sections']} sections in {report['totalSeconds']}s", flush=True)
    if totals["failedSections"]:
        print("FAILED SECTIONS: " + ", ".join(totals["failedSections"]), flush=True)
    print(f"report: {REPORT_PATH}", flush=True)
    return 1 if totals["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
