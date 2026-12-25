#!/usr/bin/env python
"""Waterflow UI style-contract drift check.

Implements the drift-check design in docs/style-contract.md section 11.

Usage:
    python tests/verify_style_contract.py [--browsers chromium,firefox,webkit]
                                          [--base-url http://127.0.0.1:8100]
                                          [--static-only]

Static/source assertions always run (manifest, kind registries, shaders, theme
tokens, CSS structure, docs modules, generated site, roadmap consistency,
contract tables, owner-frozen Launch constants, password static guard).
Browser assertions run in Chromium, Firefox and WebKit unless --static-only is
given; they need the docs site served at --base-url or WATERFLOW_URL (default
http://127.0.0.1:8100; point either one at another address for a remote host).

Exit code is non-zero when any assertion fails. The report is written to
verification/contract/report.json with every assertion's observed value,
expected value and pass/fail state. This script is read-only against the
project: it never edits source, docs, dist or site files.

IMPORTANT: EXPECTED_* constants below are a literal mirror of
docs/style-contract.md. A deliberate contract change must update the contract
and this block together.
"""

from __future__ import annotations

import argparse
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import traceback
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "verification" / "contract"
REPORT_PATH = OUT / "report.json"
# Default is loopback; set WATERFLOW_URL or --base-url to point at another address.
DEFAULT_BASE_URL = os.environ.get("WATERFLOW_URL", "http://127.0.0.1:8100").rstrip("/")
NODE = shutil.which("node") or "node"

try:
    from playwright.sync_api import sync_playwright
except Exception:  # pragma: no cover - static-only runs do not need Playwright
    sync_playwright = None

try:
    from PIL import Image
except Exception:  # pragma: no cover
    Image = None

# ===========================================================================
# Contract mirror — keep in step with docs/style-contract.md
# ===========================================================================

EXPECTED_COMPONENTS = [
    ("button", "01", "Button"),
    ("slider", "02", "Slider"),
    ("switch", "03", "Switch"),
    ("tabs", "04", "Tabs"),
    ("progress", "05", "Progress"),
    ("toast", "06", "Toast"),
    ("field", "07", "Field"),
    ("radios", "08", "Radios"),
    ("disclosure", "09", "Disclosure"),
    ("meter", "10", "Meter"),
    ("checkbox", "11", "Checkbox"),
    ("select", "12", "Select"),
    ("toggle-group", "13", "Toggle group"),
    ("textarea", "14", "Textarea"),
    ("menu", "15", "Menu"),
    ("dialog", "16", "Dialog"),
    ("tooltip", "17", "Tooltip"),
    ("badge", "18", "Badge"),
    ("card", "19", "Card"),
    ("table", "20", "Table"),
    ("combobox", "21", "Combobox"),
    ("number", "22", "Number stepper"),
    ("one-time-code", "23", "One-time code"),
    ("search", "24", "Search"),
    ("date-picker", "25", "Date picker"),
    ("time-picker", "26", "Time picker"),
    ("colour-picker", "27", "Colour picker"),
    ("file-drop", "28", "File drop"),
    ("dual-range", "29", "Dual-thumb range"),
    ("rating", "30", "Rating"),
    ("tag-input", "31", "Tag input"),
    ("password-field", "32", "Password field"),
    ("calendar", "33", "Calendar"),
    ("breadcrumb", "34", "Breadcrumb"),
    ("pagination", "35", "Pagination"),
    ("stepper", "36", "Stepper"),
    ("tree-view", "37", "Tree view"),
    ("bottom-tab-bar", "38", "Bottom tab bar"),
    ("command-palette", "39", "Command palette"),
    ("table-of-contents", "40", "Table of contents"),
    ("notification-centre", "41", "Notification centre"),
    ("drawer", "42", "Drawer"),
    ("popover", "43", "Popover"),
    ("alert-banner", "44", "Alert banner"),
    ("skeleton", "45", "Skeleton loader"),
    ("spinner", "46", "Spinner"),
    ("empty-state", "47", "Empty state"),
    ("avatar", "48", "Avatar"),
    ("progress-ring", "49", "Progress ring"),
    ("data-grid", "50", "Data grid"),
    ("accordion", "51", "Accordion"),
    ("list", "52", "List"),
    ("timeline", "53", "Timeline"),
    ("stat-tile", "54", "Stat tile"),
    ("sparkline", "55", "Sparkline"),
    ("code-block", "56", "Code block"),
    ("carousel", "57", "Carousel"),
    ("image-zoom", "58", "Image with zoom"),
    ("divider", "59", "Divider"),
    ("scroll-area", "60", "Scroll area"),
    ("split-panels", "61", "Resizable split panels"),
    ("back-to-top", "62", "Back to top"),
    ("sticky-header", "63", "Sticky header"),
    ("wave-divider", "64", "Wave divider"),
    ("water-level-gauge", "65", "Water-level gauge"),
    ("bubble-loader", "66", "Bubble loader"),
    ("drip-tooltip", "67", "Drip tooltip"),
    ("fountain-menu", "68", "Fountain menu"),
    ("stream-list", "69", "Stream list"),
    ("puddle-dialog", "70", "Puddle dialog"),
    ("frozen-state", "71", "Frozen (disabled) state"),
    ("rain-layer", "72", "Rain layer"),
    ("tide-chart", "73", "Tide chart"),
]
EXPECTED_LAUNCH = ("launch", "74", "Launch")
EXPECTED_GUIDES = [
    ("getting-started", "/docs/", "Introduction"),
    ("themes", "/docs/themes/", "Themes"),
    ("api", "/docs/api/", "API reference"),
    ("browser-support", "/docs/browser-support/", "Browser support"),
]
EXPECTED_SIDEBAR_GROUPS = ["Get started", "Forms", "Overlays", "Navigation", "Feedback", "Display", "Resources"]
EXPECTED_SIDEBAR_GROUP_COUNTS = [4, 23, 11, 11, 11, 18, 3]
EXPECTED_RESOURCES = [
    ("Plain example", "/examples/plain.html", False),
    ("GitHub repository", "https://github.com/AIProS212026/waterflow-ui", True),
    ("Author", "https://github.com/AIProS212026", True),
]
# Site project links (no email on the site; the email lives only in the
# kept demo fixture template and never in README/package metadata).
SITE_PROJECT_LINKS = (
    ("https://github.com/AIProS212026/waterflow-ui", "GitHub repository"),
    ("https://github.com/AIProS212026", "Author"),
)
# Kept demo template rendered by `node scripts/build-docs.mjs --fixture`.
DEMO_FIXTURE = "/tests/fixtures/demo.html"
# Display-only kinds that intentionally have no hover response (style-contract §9.6).
EXPECTED_NO_HOVER_KINDS = ["progress", "meter", "toast", "badge", "skeleton", "spinner", "avatar", "progressring", "stat", "sparkline", "divider", "wave", "gauge", "bubbles", "tidechart", "rain", "frozen"]
SLUG_KIND = {
    "toggle-group": "toggle",
    "one-time-code": "code",
    "date-picker": "date",
    "time-picker": "time",
    "colour-picker": "color",
    "file-drop": "filedrop",
    "dual-range": "range",
    "tag-input": "tag",
    "password-field": "password",
    "tree-view": "tree",
    "bottom-tab-bar": "bottomtabs",
    "command-palette": "commandpalette",
    "table-of-contents": "toc",
    "notification-centre": "notifications",
    "alert-banner": "alert",
    "empty-state": "empty",
    "progress-ring": "progressring",
    "data-grid": "datagrid",
    "stat-tile": "stat",
    "code-block": "codeblock",
    "image-zoom": "imagezoom",
    "scroll-area": "scrollarea",
    "split-panels": "split",
    "back-to-top": "backtotop",
    "sticky-header": "sticky",
    "wave-divider": "wave",
    "water-level-gauge": "gauge",
    "bubble-loader": "bubbles",
    "drip-tooltip": "driptooltip",
    "fountain-menu": "fountainmenu",
    "stream-list": "streamlist",
    "puddle-dialog": "puddledialog",
    "frozen-state": "frozen",
    "rain-layer": "rain",
    "tide-chart": "tidechart",
}


def kind_of(slug: str) -> str:
    return SLUG_KIND.get(slug, slug)


CONTROL_KINDS = [kind_of(s) for s, _, _ in EXPECTED_COMPONENTS]
PORTAL_KIND = "selectmenu"
REGISTRY_KINDS = CONTROL_KINDS + [PORTAL_KIND]
# Shader kind indices run in registration order (disclosure 7 before radios 8),
# which differs from the docs manifest order; never derive these from manifest order.
KIND_INDEX = {
    "button": 0, "slider": 1, "switch": 2, "tabs": 3, "progress": 4, "toast": 5,
    "field": 6, "disclosure": 7, "radios": 8, "meter": 9, "checkbox": 10,
    "select": 11, "toggle": 12, PORTAL_KIND: 13,
    "textarea": 14, "menu": 15, "dialog": 16, "tooltip": 17, "badge": 18,
    "card": 19, "table": 20, "combobox": 21,
    "number": 22, "code": 23, "search": 24, "date": 25, "time": 26,
    "color": 27, "filedrop": 28, "range": 29,
    "rating": 30, "tag": 31, "password": 32, "calendar": 33, "breadcrumb": 34,
    "pagination": 35, "stepper": 36, "tree": 37, "bottomtabs": 38,
    "commandpalette": 39, "toc": 40, "notifications": 41, "drawer": 42,
    "popover": 43, "alert": 44, "skeleton": 45, "spinner": 46,
    "empty": 47, "avatar": 48, "progressring": 49, "datagrid": 50,
    "accordion": 51, "list": 52, "timeline": 53, "stat": 54,
    "sparkline": 55, "codeblock": 56, "carousel": 57, "imagezoom": 58,
    "divider": 59, "scrollarea": 60, "split": 61, "backtotop": 62,
    "sticky": 63, "wave": 64, "gauge": 65, "bubbles": 66, "driptooltip": 67,
    "fountainmenu": 68, "streamlist": 69, "puddledialog": 70, "frozen": 71,
    "rain": 72, "tidechart": 73,
}
INDEX_KIND = {v: k for k, v in KIND_INDEX.items()}

EXPECTED_DOCS_FIELDS = ["live", "what", "useFor", "notFor", "options", "code", "api", "a11y"]
EXPECTED_TOC_IDS = [
    "live-sample",
    "what-it-does",
    "use-it-for",
    "usage",
    "examples",
    "api",
    "accessibility",
]

EXPECTED_THEMES = ["water", "orange", "grape", "apple", "berry", "matcha", "rose", "midnight"]
EXPECTED_THEME_LABELS = ["Water", "Orange", "Grape", "Apple", "Berry", "Matcha", "Rose", "Midnight"]
THEME_TOKEN_ORDER = ["base", "mid", "deep", "light", "hi", "accent", "ink", "focus"]
THEME_CSS_VARS = [
    "--wf-w-base",
    "--wf-w-mid",
    "--wf-w-deep",
    "--wf-w-light",
    "--wf-w-hi",
    "--wf-w-accent",
    "--wf-w-ink",
    "--wf-w-focus",
]
EXPECTED_THEME_HEX = {
    "water": ["#0c8b96", "#27b0b3", "#04505f", "#9ef2e8", "#b8fff4", "#5ee6d8", "#072a31", "#fffdf4"],
    "orange": ["#f08a24", "#ffa844", "#7c3305", "#ffd9a3", "#ffe7bd", "#ffc56e", "#2b1406", "#fff8ec"],
    "grape": ["#8d46d8", "#a566ef", "#37105e", "#ddc0ff", "#ead4ff", "#d2acff", "#1b0930", "#fbf5ff"],
    "apple": ["#4fae2f", "#77cc48", "#1d4d12", "#cbefb0", "#dcf7c8", "#a8e86e", "#102a09", "#f7fef0"],
    "berry": ["#2f6fd0", "#4f92f0", "#0e2a63", "#b7d6ff", "#d0e4ff", "#bcdbff", "#081b3d", "#f4f9ff"],
    "matcha": ["#7d9a2e", "#9ab947", "#2d3d0c", "#dbe7a8", "#e9f2c2", "#cfe36e", "#1a2205", "#fafcef"],
    "rose": ["#e0568a", "#f4749f", "#7a1c3f", "#ffd0df", "#ffe1ea", "#ffc0d4", "#3a0a1e", "#fff5f8"],
    "midnight": ["#233f9e", "#3a5bc4", "#0a1238", "#9fb6ff", "#bccbff", "#c4d0ff", "#050a20", "#f2f5ff"],
}

# Section 3.3 / 5.3
EXPECTED_SCRIMS = {
    "button": 66,
    "disclosure": 66,
    "field": 66,
    "tabs": 57,
    "radios": 56,
    "toast": 58,
    "select": 62,
    "toggle": 58,
    "selectmenu": 66,
    "textarea": 66,
    "menu": 68,
    "dialog": 66,
    "tooltip": 68,
    "badge": 64,
    "card": 62,
    "table": 62,
    "combobox": 66,
    "number": 66,
    "code": 66,
    "search": 66,
    "date": 66,
    "time": 66,
    "color": 66,
    "filedrop": 66,
    "rating": 58,
    "tag": 66,
    "password": 66,
    "calendar": 66,
    "breadcrumb": 64,
    "pagination": 64,
    "stepper": 64,
    "tree": 62,
    "bottomtabs": 68,
    "commandpalette": 66,
    "toc": 64,
    "notifications": 66,
    "drawer": 66,
    "popover": 66,
    "alert": 66,
    "skeleton": 62,
    "spinner": 62,
    "empty": 64, "avatar": 60, "progressring": 62, "datagrid": 64,
    "accordion": 66, "list": 62, "timeline": 64, "stat": 66,
    "sparkline": 64, "codeblock": 66, "carousel": 62, "imagezoom": 62,
    "divider": 62, "scrollarea": 64, "split": 62, "backtotop": 62,
    "sticky": 66, "driptooltip": 66, "fountainmenu": 68, "streamlist": 62,
    "puddledialog": 66, "frozen": 64, "tidechart": 64,
}
TEXT_KINDS = set(EXPECTED_SCRIMS)
FOCUS_KINDS = {
    "button", "slider", "switch", "tabs", "field", "disclosure", "radios", "checkbox",
    "select", "toggle", "textarea", "menu", "dialog", "tooltip", "combobox", "table", "card",
    "number", "code", "search", "date", "time", "color", "filedrop", "range",
    "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs",
    "commandpalette", "toc", "notifications", "drawer", "popover", "alert",
    "empty", "datagrid", "accordion", "list", "timeline",
    "codeblock", "carousel", "imagezoom", "scrollarea", "split", "backtotop",
    "driptooltip", "fountainmenu", "streamlist", "puddledialog", "frozen",
}
CSS_FILL_KINDS = [
    "switch", "tabs", "progress", "toast", "field", "disclosure",
    "radios", "meter", "checkbox", "select", "toggle", "selectmenu",
    "textarea", "menu", "dialog", "tooltip", "badge", "card", "table", "combobox",
    "number", "code", "search", "date", "time", "color", "filedrop", "range",
    "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs",
    "commandpalette", "toc", "notifications", "drawer", "popover", "alert", "skeleton", "spinner",
    "empty", "avatar", "progressring", "datagrid", "accordion", "list", "timeline", "stat",
    "sparkline", "codeblock", "carousel", "imagezoom", "divider", "scrollarea", "split", "backtotop",
    "sticky", "wave", "gauge", "bubbles", "driptooltip", "fountainmenu", "streamlist", "puddledialog",
    "frozen", "rain", "tidechart",
]
INTERACTIVE_KINDS = {
    "button", "slider", "switch", "tabs", "field", "radios", "disclosure", "checkbox",
    "select", "toggle", "textarea", "menu", "dialog", "tooltip", "combobox", "table",
    "number", "code", "search", "date", "time", "color", "filedrop", "range",
    "rating", "tag", "password", "calendar", "breadcrumb", "pagination", "stepper", "tree", "bottomtabs",
    "commandpalette", "toc", "notifications", "drawer", "popover", "alert",
    "empty", "datagrid", "accordion", "list", "timeline",
    "codeblock", "carousel", "imagezoom", "scrollarea", "split", "backtotop",
    "driptooltip", "fountainmenu", "streamlist", "puddledialog", "frozen",
}
SHADER_ACCENT_INDICES = list(range(0, 10)) + list(range(11, 74))
SHADER_PLAIN_INDICES = [10]  # checkbox keeps the plain shape/tint path

EXPECTED_FILL_CONST = {
    "WF_SWITCH_FILL": {"off": 0.2, "on": 0.94},
    "WF_DISCLOSURE_FILL": {"closed": 0.3, "open": 0.96},
    "WF_CHECKBOX_FILL": {"off": 0.2, "mixed": 0.5, "on": 0.94},
    "WF_SELECT_FILL": {"base": 0.28, "span": 0.62},
    "WF_SELECTMENU_FILL": {"base": 0.26, "span": 0.68},
    "WF_TOGGLE_FILL": {"base": 0.26, "span": 0.68},
    "WF_FIELD_FILL": {"empty": 0.24, "minLen": 0, "fullLen": 24, "span": 0.72},
    "WF_METER_ZONE_INDEX": {"optimum": 0, "suboptimum": 1, "poor": 2},
    "WF_RADIOS_FILL": 0.62,
    "WF_TEXTAREA_FILL": {"empty": 0.20, "span": 0.72},
    "WF_BADGE_FILL": {"low": 0.32, "mid": 0.56, "high": 0.84},
    "WF_CARD_FILL": 0.44,
    "WF_TABLE_FILL": 0.34,
    "WF_MENU_FILL": {"closed": 0.34, "open": 0.88},
    "WF_DIALOG_FILL": {"closed": 0.42, "open": 0.90},
    "WF_TOOLTIP_FILL": {"trigger": 0.48, "bubble": 0.62},
    "WF_COMBOBOX_FILL": {"empty": 0.24, "minLen": 0, "fullLen": 24, "span": 0.72},
    "WF_NUMBER_FILL": {"base": 0.16, "span": 0.76},
    "WF_CODE_FILL": {"base": 0.22, "span": 0.70},
    "WF_SEARCH_FILL": {"empty": 0.24, "minLen": 0, "fullLen": 24, "span": 0.72},
    "WF_DATE_FILL": {"empty": 0.24, "span": 0.62},
    "WF_TIME_FILL": {"empty": 0.24, "span": 0.62},
    "WF_COLOR_FILL": 0.56,
    "WF_FILEDROP_FILL": {"base": 0.18, "span": 0.74},
    "WF_RANGE_FILL": {"min": 0.0, "max": 1.0},
    "WF_RATING_FILL": {"empty": 0.16, "span": 0.78},
    "WF_TAG_FILL": {"base": 0.18, "span": 0.74, "fullCount": 5},
    "WF_PASSWORD_FILL": {"empty": 0.16, "weak": 0.36, "fair": 0.64, "strong": 0.92},
    "WF_CALENDAR_FILL": {"empty": 0.30, "selected": 0.78},
    "WF_BREADCRUMB_FILL": 0.44,
    "WF_PAGINATION_FILL": {"base": 0.18, "span": 0.74},
    "WF_STEPPER_FILL": {"base": 0.20, "span": 0.70},
    "WF_TREE_FILL": 0.42,
    "WF_BOTTOMTABS_FILL": 0.0,
    "WF_COMMANDPALETTE_FILL": {"closed": 0.40, "open": 0.88},
    "WF_TOC_FILL": {"base": 0.24, "span": 0.60},
    "WF_NOTIFICATIONS_FILL": {"closed": 0.30, "open": 0.84},
    "WF_DRAWER_FILL": {"closed": 0.42, "open": 0.90},
    "WF_POPOVER_FILL": {"closed": 0.38, "open": 0.86, "panel": 0.66},
    "WF_ALERT_FILL": {"info": 0.46, "success": 0.54, "warning": 0.60, "error": 0.68},
    "WF_SKELETON_FILL": 0.40,
    "WF_SPINNER_FILL": 0.56,
    "WF_EMPTY_FILL": 0.24,
    "WF_AVATAR_FILL": {"online": 0.70, "away": 0.48, "offline": 0.28},
    "WF_AVATAR_ZONE": {"offline": 0, "away": 1, "online": 2},
    "WF_DATAGRID_FILL": 0.38,
    "WF_ACCORDION_FILL": {"closed": 0.30, "open": 0.96},
    "WF_LIST_FILL": 0.44,
    "WF_TIMELINE_FILL": {"base": 0.26, "span": 0.62},
    "WF_STAT_FILL": {"neutral": 0.54, "positive": 0.60, "negative": 0.58},
    "WF_STAT_ZONE": {"neutral": 0, "positive": 1, "negative": 2},
    "WF_SPARKLINE_FILL": 0.46,
    "WF_CODEBLOCK_FILL": 0.46,
    "WF_CAROUSEL_FILL": {"base": 0.26, "span": 0.62},
    "WF_IMAGEZOOM_FILL": {"closed": 0.42, "open": 0.88},
    "WF_DIVIDER_FILL": 0.56,
    "WF_SCROLLAREA_FILL": 0.34,
    "WF_SPLIT_FILL": 0.30,
    "WF_BACKTOTOP_FILL": {"base": 0.12, "span": 0.88},
    "WF_STICKY_FILL": {"expanded": 0.22, "condensed": 0.86},
    "WF_WAVE_FILL": 0.52,
    "WF_GAUGE_FILL": {"min": 0.0, "max": 1.0},
    "WF_BUBBLES_FILL": 0.58,
    "WF_DRIPTOOLTIP_FILL": {"trigger": 0.44, "bubble": 0.66},
    "WF_FOUNTAINMENU_FILL": {"closed": 0.30, "open": 0.92},
    "WF_STREAMLIST_FILL": 0.42,
    "WF_PUDDLEDIALOG_FILL": {"closed": 0.38, "open": 0.92},
    "WF_FROZEN_FILL": {"frozen": 0.18, "active": 0.62},
    "WF_RAIN_FILL": 0.50,
    "WF_TIDECHART_FILL": 0.44,
}

# Browser fill math mirror (docs/style-contract.md section 5.3).
FILLS = {
    "button": {"idle": 0.0, "loadingEnd": 1.0},
    "slider": None,
    "switch": {"off": 0.20, "on": 0.94},
    "checkbox": {"off": 0.20, "mixed": 0.50, "on": 0.94},
    "disclosure": {"closed": 0.30, "open": 0.96},
    "radios": 0.62,
    "select": {"base": 0.28, "span": 0.62},
    "selectmenu": {"base": 0.26, "span": 0.68},
    "toggle": {"base": 0.26, "span": 0.68},
    "field": {"empty": 0.24, "fullLen": 24, "span": 0.72},
    "toast": {"hidden": 0.0, "shown": 1.0},
    "progress": {"min": 0.0, "max": 1.0},
    "meter": {"min": 0.0, "max": 1.0},
    "card": {"fill": 0.44},
    "badge": {"low": 0.32, "mid": 0.56, "high": 0.84},
    "textarea": {"empty": 0.20, "span": 0.72},
    "menu": {"closed": 0.34, "open": 0.88},
    "dialog": {"closed": 0.42, "open": 0.90},
    "tooltip": {"trigger": 0.48, "bubble": 0.62},
    "table": {"fill": 0.34},
    "combobox": {"empty": 0.24, "fullLen": 24, "span": 0.72},
    "number": {"base": 0.16, "span": 0.76},
    "code": {"base": 0.22, "span": 0.70},
    "search": {"empty": 0.24, "fullLen": 24, "span": 0.72},
    "date": {"empty": 0.24, "span": 0.62},
    "time": {"empty": 0.24, "span": 0.62},
    "color": 0.56,
    "filedrop": {"base": 0.18, "span": 0.74},
    "range": {"min": 0.0, "max": 1.0},
    "rating": {"empty": 0.16, "span": 0.78},
    "tag": {"base": 0.18, "span": 0.74, "fullCount": 5},
    "password": {"empty": 0.16, "weak": 0.36, "fair": 0.64, "strong": 0.92},
    "calendar": {"empty": 0.30, "selected": 0.78},
    "breadcrumb": 0.44,
    "pagination": {"base": 0.18, "span": 0.74},
    "stepper": {"base": 0.20, "span": 0.70},
    "tree": 0.42,
    "bottomtabs": 0.0,
    "commandpalette": {"closed": 0.40, "open": 0.88},
    "toc": {"base": 0.24, "span": 0.60},
    "notifications": {"closed": 0.30, "open": 0.84},
    "drawer": {"closed": 0.42, "open": 0.90},
    "popover": {"closed": 0.38, "open": 0.86, "panel": 0.66},
    "alert": {"info": 0.46, "success": 0.54, "warning": 0.60, "error": 0.68},
    "skeleton": 0.40,
    "spinner": 0.56,
    "empty": 0.24,
    "avatar": {"online": 0.70, "away": 0.48, "offline": 0.28},
    "progressring": {"min": 0.0, "max": 1.0},
    "datagrid": {"fill": 0.38},
    "accordion": {"closed": 0.30, "open": 0.96},
    "list": 0.44,
    "timeline": {"base": 0.26, "span": 0.62},
    "stat": {"neutral": 0.54, "positive": 0.60, "negative": 0.58},
    "sparkline": 0.46,
    "codeblock": 0.46,
    "carousel": {"base": 0.26, "span": 0.62},
    "imagezoom": {"closed": 0.42, "open": 0.88},
    "divider": 0.56,
    "scrollarea": 0.34,
    "split": 0.30,
    "backtotop": {"base": 0.12, "span": 0.88},
    "sticky": {"expanded": 0.22, "condensed": 0.86},
    "wave": 0.52,
    "gauge": {"min": 0.0, "max": 1.0},
    "bubbles": 0.58,
    "driptooltip": {"trigger": 0.44, "bubble": 0.66},
    "fountainmenu": {"closed": 0.30, "open": 0.92},
    "streamlist": 0.42,
    "puddledialog": {"closed": 0.38, "open": 0.92},
    "frozen": {"frozen": 0.18, "active": 0.62},
    "rain": 0.50,
    "tidechart": 0.44,
}

# Owner-frozen decisions (docs/style-contract.md section 9.5) — do not retune.
EXPECTED_LAUNCH_FROZEN = {"demoDuration": 3300, "fillMs": 520, "spillHoldMs": 500}
EXPECTED_ROADMAP_CANDIDATES = 60
EXPECTED_ROADMAP_BATCHES = 8
# Activated in batch 3: the password kind ships, so the browser sentinel guard below runs.
PASSWORD_KIND = "password"

AXE_EXPECTED_TAGS = {
    "button": "BUTTON",
    "slider": "INPUT",
    "switch": "INPUT",
    "tabs": "DIV",
    "progress": "PROGRESS",
    "toast": "OUTPUT",
    "field": "INPUT",
    "radios": "DIV",
    "disclosure": "BUTTON",
    "meter": "METER",
    "checkbox": "INPUT",
    "select": "SELECT",
    "toggle": "DIV",
    "textarea": "TEXTAREA",
    "menu": "BUTTON",
    "dialog": "BUTTON",
    "tooltip": "BUTTON",
    "badge": "SPAN",
    "card": "ARTICLE",
    "table": "TABLE",
    "combobox": "INPUT",
    "number": "INPUT",
    "code": "DIV",
    "search": "INPUT",
    "date": "INPUT",
    "time": "INPUT",
    "color": "INPUT",
    "filedrop": "INPUT",
    "range": "DIV",
    "rating": "DIV",
    "tag": "DIV",
    "password": "INPUT",
    "calendar": "DIV",
    "breadcrumb": "NAV",
    "pagination": "NAV",
    "stepper": "DIV",
    "tree": "UL",
    "bottomtabs": "NAV",
    "commandpalette": "BUTTON",
    "toc": "NAV",
    "notifications": "DIV",
    "drawer": "BUTTON",
    "popover": "BUTTON",
    "alert": "DIV",
    "skeleton": "DIV",
    "spinner": "DIV",
    "empty": "DIV",
    "avatar": "DIV",
    "progressring": "PROGRESS",
    "datagrid": "TABLE",
    "accordion": "BUTTON",
    "list": "UL",
    "timeline": "OL",
    "stat": "ARTICLE",
    "sparkline": "FIGURE",
    "codeblock": "FIGURE",
    "carousel": "SECTION",
    "imagezoom": "FIGURE",
    "divider": "DIV",
    "scrollarea": "DIV",
    "split": "DIV",
    "backtotop": "BUTTON",
    "sticky": "HEADER",
    "wave": "DIV",
    "gauge": "DIV",
    "bubbles": "DIV",
    "driptooltip": "BUTTON",
    "fountainmenu": "BUTTON",
    "streamlist": "UL",
    "puddledialog": "BUTTON",
    "frozen": "BUTTON",
    "rain": "DIV",
    "tidechart": "FIGURE",
}

UA_ANDROID = (
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
)
GL_ARGS = ["--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
DEFAULT_BROWSERS = ["chromium", "firefox", "webkit"]


# ===========================================================================
# Recorder and small utilities
# ===========================================================================


class Recorder:
    def __init__(self):
        self.checks = []
        self.started = time.time()

    @staticmethod
    def _sink(value):
        if isinstance(value, str):
            return value if len(value) <= 600 else value[:600] + "…"
        if value is None or isinstance(value, (bool, int, float)):
            return value
        try:
            s = json.dumps(value, ensure_ascii=False, default=str)
        except Exception:
            return str(value)[:600]
        if len(s) > 1200:
            return s[:1200] + "…"
        return value

    def add(self, group, name, ok, observed=None, expected=None, detail=None, skipped=False, reason=None):
        item = {
            "group": group,
            "name": name,
            "ok": bool(ok) if not skipped else True,
            "skipped": bool(skipped),
            "observed": self._sink(observed),
            "expected": self._sink(expected),
            "detail": detail or (reason if skipped else None),
        }
        self.checks.append(item)
        if skipped:
            print(f"  [SKIP] {group} · {name} — {reason}")
        elif ok:
            print(f"  [PASS] {group} · {name}")
        else:
            obs = json.dumps(item["observed"], ensure_ascii=False, default=str)
            exp = json.dumps(item["expected"], ensure_ascii=False, default=str)
            print(f"  [FAIL] {group} · {name}\n         observed: {obs[:420]}\n         expected: {exp[:420]}")
            if detail:
                print(f"         detail: {str(detail)[:420]}")
        return bool(ok)

    def check(self, group, name, cond, observed=None, expected=None, detail=None):
        return self.add(group, name, bool(cond), observed=observed, expected=expected, detail=detail)

    def eq(self, group, name, observed, expected, detail=None):
        return self.add(group, name, observed == expected, observed=observed, expected=expected, detail=detail)

    def close(self, group, name, observed, expected, tol, detail=None):
        try:
            ok = abs(float(observed) - float(expected)) <= tol
        except (TypeError, ValueError):
            ok = False
        return self.add(group, name, ok, observed=observed, expected=f"{expected} ± {tol}", detail=detail)

    def skip(self, group, name, reason):
        return self.add(group, name, True, skipped=True, reason=reason)

    def failures(self):
        return [c for c in self.checks if not c["ok"]]

    def summarize(self, checks=None):
        pool = self.checks if checks is None else checks
        return {
            "total": len(pool),
            "passed": sum(1 for c in pool if c["ok"] and not c["skipped"]),
            "failed": sum(1 for c in pool if not c["ok"]),
            "skipped": sum(1 for c in pool if c["skipped"]),
        }


def read_text(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def run_node(script: str, *args, timeout=90):
    cmd = [NODE, "--input-type=module", "-e", script, *[str(a) for a in args]]
    proc = subprocess.run(
        cmd, cwd=str(ROOT), capture_output=True, text=True,
        encoding="utf-8", errors="replace", timeout=timeout,
    )
    if proc.returncode != 0:
        raise RuntimeError((proc.stderr or proc.stdout or "node probe failed").strip()[:2000])
    return proc.stdout


def node_json(script: str, *args, timeout=90):
    out = run_node(script, *args, timeout=timeout)
    marker = "__JSON__"
    idx = out.rfind(marker)
    if idx < 0:
        raise RuntimeError("node probe produced no JSON: " + out[:500])
    return json.loads(out[idx + len(marker):].strip())


def strip_css_comments(css: str) -> str:
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def css_rules(css: str):
    """Return (selector_text, body) pairs for innermost CSS blocks."""
    return re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def extract_brace_block(text: str, open_idx: int) -> str:
    depth = 0
    for k in range(open_idx, len(text)):
        ch = text[k]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[open_idx + 1:k]
    return text[open_idx + 1:]


def extract_js_method(src: str, signature: str) -> str:
    i = src.find(signature)
    if i < 0:
        return ""
    j = src.find("{", i)
    if j < 0:
        return ""
    return extract_brace_block(src, j)


_NUM_WORDS_ONES = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
]
_NUM_WORDS_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def number_word(n: int) -> str:
    if n < 20:
        return _NUM_WORDS_ONES[n]
    if n < 100:
        tens, ones = divmod(n, 10)
        return _NUM_WORDS_TENS[tens] + (("-" + _NUM_WORDS_ONES[ones]) if ones else "")
    return str(n)


def word_number(word: str):
    w = word.strip().lower().replace("-", " ")
    words = {"zero": 0}
    for i, name in enumerate(_NUM_WORDS_ONES):
        words[name] = i
    for i, name in enumerate(_NUM_WORDS_TENS):
        if name:
            words[name] = i * 10
    if w in words:
        return words[w]
    parts = w.split()
    if len(parts) == 2 and parts[0] in words and parts[1] in words:
        return words[parts[0]] + words[parts[1]]
    if w.isdigit():
        return int(w)
    return None


# ===========================================================================
# Static/source assertions (section 11.1)
# ===========================================================================

MANIFEST_JS = """
const m = await import(process.argv[1]);
const pick = (c) => ({ slug: c.slug, num: c.num, name: c.name });
console.log('__JSON__' + JSON.stringify({
  components: m.COMPONENTS.map(pick),
  launch: pick(m.LAUNCH),
  componentPages: m.COMPONENT_PAGES.map((c) => c.slug),
  guides: m.GUIDES.map((g) => ({ slug: g.slug, url: g.url, name: g.name, nav: g.nav })),
  allPages: m.ALL_PAGES.map((p) => ({ kind: p.kind, slug: p.slug, num: p.num ?? null, url: p.url, out: p.out, name: p.name ?? null })),
  sidebar: m.SIDEBAR.map((g) => ({ title: g.title, items: g.items.map((i) => ({ label: i.label, href: i.href, external: !!i.external })) })),
}));
"""

PAGES_JS = """
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const slugs = JSON.parse(process.argv[1]);
const out = {};
for (const slug of slugs) {
  const mod = await import(pathToFileURL(path.join(process.cwd(), 'docs', 'pages', slug + '.mjs')).href);
  out[slug] = mod.default;
}
console.log('__JSON__' + JSON.stringify(out));
"""

THEME_JS = """
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const url = (rel) => pathToFileURL(path.join(process.cwd(), rel)).href;
const t = await import(url('src/theme.js'));
const s = await import(url('docs/templates/shell.mjs'));
console.log('__JSON__' + JSON.stringify({
  presets: Object.keys(t.WF_THEME_PRESETS).map((k) => {
    const p = t.WF_THEME_PRESETS[k];
    return { key: k, name: p.name, label: p.label, base: p.base, mid: p.mid, deep: p.deep, light: p.light,
             hi: p.hi, accent: p.accent, ink: p.ink, focus: p.focus,
             tint: p.tint, deepMix: p.deepMix, hiMix: p.hiMix };
  }),
  cssVars: t.WF_THEME_CSS_VARS,
  docsThemes: s.THEMES,
}));
"""


def static_manifest(rec: Recorder, probe):
    g = "static.manifest"
    comps = probe.get("components", [])
    rec.eq(g, "component slugs in manifest order", [c["slug"] for c in comps], [s for s, _, _ in EXPECTED_COMPONENTS])
    rec.eq(g, "component numbers", [c["num"] for c in comps], [n for _, n, _ in EXPECTED_COMPONENTS])
    rec.eq(g, "component names", [c["name"] for c in comps], [nm for _, _, nm in EXPECTED_COMPONENTS])
    rec.eq(g, "launch entry", probe.get("launch"), {"slug": EXPECTED_LAUNCH[0], "num": EXPECTED_LAUNCH[1], "name": EXPECTED_LAUNCH[2]})
    guides = probe.get("guides", [])
    rec.eq(g, "guide slugs/urls/names", [(x["slug"], x["url"], x["name"]) for x in guides],
           [(s, u, nm) for s, u, nm in EXPECTED_GUIDES])
    comp_pages = probe.get("componentPages", [])
    rec.eq(g, "COMPONENT_PAGES = components + launch", comp_pages, [s for s, _, _ in EXPECTED_COMPONENTS] + [EXPECTED_LAUNCH[0]])
    all_pages = probe.get("allPages", [])
    expected_total = 1 + len(EXPECTED_COMPONENTS) + 1 + len(EXPECTED_GUIDES)
    rec.eq(g, "ALL_PAGES count = 1 + components + launch + guides", len(all_pages), expected_total)
    kinds = [p["kind"] for p in all_pages]
    rec.eq(g, "ALL_PAGES kind totals", (kinds.count("launch"), kinds.count("component"), kinds.count("guide")),
           (1, len(EXPECTED_COMPONENTS) + 1, len(EXPECTED_GUIDES)))
    launch_entry = next((p for p in all_pages if p["kind"] == "launch"), None)
    rec.check(g, "`/` is the launch page (index.html) and nothing else sits behind it",
              launch_entry is not None and launch_entry["url"] == "/" and launch_entry["out"] == "index.html",
              launch_entry, {"kind": "launch", "url": "/", "out": "index.html"})
    slugs = [p["slug"] for p in all_pages]
    rec.eq(g, "no duplicate page slugs", len(slugs), len(set(slugs)))
    nums = [p["num"] for p in all_pages if p["num"] is not None]
    rec.eq(g, "no duplicate page numbers", len(nums), len(set(nums)))
    outs = [p["out"] for p in all_pages]
    rec.eq(g, "no duplicate page output paths", len(outs), len(set(outs)))
    urls = [p["url"] for p in all_pages]
    rec.eq(g, "no duplicate page urls", len(urls), len(set(urls)))
    launch_num_ok = probe.get("launch", {}).get("num") == f"{len(comps) + 1:02d}"
    rec.check(g, "launch number is zero-padded len(components)+1", launch_num_ok,
              probe.get("launch", {}).get("num"), f"{len(comps) + 1:02d}")
    # Output paths follow the documented pattern.
    bad_outs = []
    for p in all_pages:
        if p["kind"] == "launch":
            want = "index.html"
        elif p["slug"] == "getting-started":
            want = "docs/index.html"
        else:
            want = f"docs/{p['slug']}/index.html"
        if p["out"] != want:
            bad_outs.append((p["slug"], p["out"], want))
        if p["kind"] == "component" and p["url"] != f"/docs/{p['slug']}/":
            bad_outs.append((p["slug"], p["url"], f"/docs/{p['slug']}/"))
    rec.eq(g, "page output paths follow the docs pattern", bad_outs, [])
    sidebar = probe.get("sidebar", [])
    rec.eq(g, "sidebar group order", [x["title"] for x in sidebar], EXPECTED_SIDEBAR_GROUPS)
    sb_items = [item for grp in sidebar for item in grp["items"]]
    resource_items = [(i["label"], i["href"], bool(i.get("external"))) for i in sidebar[-1]["items"]] if len(sidebar) >= 2 else []
    rec.eq(g, "sidebar Resources group = Plain example + GitHub repository, Author (external; no Email)",
           resource_items, EXPECTED_RESOURCES)
    rec.eq(g, "sidebar link count = guides + components/launch + Resources", len(sb_items),
           len(EXPECTED_GUIDES) + len(EXPECTED_COMPONENTS) + 1 + len(EXPECTED_RESOURCES))
    internal_sidebar = [i["href"] for grp in sidebar[:-1] for i in grp["items"]]
    internal_urls = [u for u in urls if u != "/"]
    rec.eq(g, "sidebar internal hrefs = docs URLs (launch page at / is not in the sidebar)",
           sorted(set(internal_sidebar)), sorted(internal_urls))
    rec.eq(g, "sidebar has no duplicate hrefs", len([i["href"] for i in sb_items]), len({i["href"] for i in sb_items}))
    group_counts = [len(grp["items"]) for grp in sidebar]
    rec.eq(g, "sidebar group item counts (Get started, Forms, Overlays, Navigation, Feedback, Display, Resources)",
           group_counts, EXPECTED_SIDEBAR_GROUP_COUNTS)
    rec.eq(g, "sidebar carries no email link", [i["href"] for i in sb_items if "mailto:" in (i.get("href") or "").lower()], [])
    pkg = json.loads(read_text("package.json"))
    rec.check(g, "package version 0.2.1 and counts (73 controls, 74 pages, 4 guides, 79 all pages)",
              pkg.get("version") == "0.2.1" and len(comps) == 73 and len(comp_pages) == 74
              and len(guides) == 4 and len(all_pages) == 79,
              {"version": pkg.get("version"), "components": len(comps), "componentPages": len(comp_pages),
               "guides": len(guides), "allPages": len(all_pages)},
              {"version": "0.2.1", "components": 73, "componentPages": 74, "guides": 4, "allPages": 79})


def static_source(rec: Recorder):
    g = "static.source"
    instance = read_text("src/instance.js")
    renderer = read_text("src/water-renderer.js")
    shaders = read_text("src/shaders.js")
    capture = read_text("src/capture.js")

    def object_map(src, pattern):
        m = re.search(pattern, src)
        if not m:
            return None
        pairs = re.findall(r"([A-Za-z_$][\w$]*)\s*:\s*(-?\d+)", m.group(1))
        return {k: int(v) for k, v in pairs}

    inst_map = object_map(instance, r"const WF_KIND_INDEX = \{([^}]*)\};")
    rend_map = object_map(renderer, r"const KIND_INDEX = Object\.freeze\(\{([^}]*)\}\);")
    rec.eq(g, "instance WF_KIND_INDEX matches contract", inst_map, KIND_INDEX)
    rec.eq(g, "renderer KIND_INDEX matches contract", rend_map, KIND_INDEX)
    rec.check(g, "WF_KIND_INDEX and renderer KIND_INDEX are identical", inst_map is not None and inst_map == rend_map,
              inst_map, rend_map)
    rec.check(g, "every index 0..13 is used exactly once", inst_map is not None and len(set(inst_map.values())) == len(KIND_INDEX)
              and sorted(inst_map.values()) == list(range(len(KIND_INDEX))), inst_map, list(range(len(KIND_INDEX))))
    extras = sorted(set((inst_map or {}).keys()) - set(CONTROL_KINDS))
    rec.eq(g, "selectmenu is the only portal kind", extras, [PORTAL_KIND])
    rec.eq(g, "selectmenu maps to index 13", (inst_map or {}).get(PORTAL_KIND), 13)

    m = re.search(r"const WF_POOL_SIMS = \{([^}]*)\};", instance)
    sims_keys = re.findall(r"^\s*([A-Za-z_$][\w$]*)\s*:", m.group(1), re.M) if m else []
    rec.eq(g, "WF_POOL_SIMS keys = registry kinds", sorted(sims_keys), sorted(REGISTRY_KINDS))
    m = re.search(r"const WF_CONTROL_ATTRS = \{([^}]*)\};", instance)
    attrs_keys = re.findall(r"^\s*([A-Za-z_$][\w$]*)\s*:\s*\[", m.group(1), re.M) if m else []
    rec.eq(g, "WF_CONTROL_ATTRS keys = control kinds", sorted(attrs_keys), sorted(CONTROL_KINDS))

    dispatch = dict(re.findall(r"(?:else )?if \(kind === '([a-z-]+)'\) this\.(_setup[A-Z]\w*)\(control\);", instance))
    wanted_dispatch = {k: "_setup" + "".join(p.title() for p in k.split("-")) for k in CONTROL_KINDS}
    rec.eq(g, "setup dispatch covers every kind once", dispatch, wanted_dispatch)
    missing_methods = []
    for kind, method in wanted_dispatch.items():
        if not re.search(rf"\n  {method}\(control\) \{{", instance):
            missing_methods.append(method)
    rec.eq(g, "every _setup method is defined", missing_methods, [])

    # Fill constants.
    problems = []
    for name, expected in EXPECTED_FILL_CONST.items():
        if isinstance(expected, dict):
            m = re.search(rf"const {name} = \{{([^}}]*)\}};", instance)
            got = {k: float(v) for k, v in re.findall(r"(\w+)\s*:\s*(-?[0-9.]+)", m.group(1))} if m else None
            if got != expected:
                problems.append((name, got, expected))
        else:
            m = re.search(rf"const {name} = (-?[0-9.]+);", instance)
            got = float(m.group(1)) if m else None
            if got != expected:
                problems.append((name, got, expected))
    rec.eq(g, "fill constants match the contract table", problems, [])

    m = re.search(r"const WF_FIELD_TYPES = new Set\(\[([^\]]*)\]\);", instance)
    field_types = re.findall(r"'([a-z]+)'", m.group(1)) if m else []
    expected_field_types = ["text", "search", "email", "password", "tel", "url", "number"]
    rec.eq(g, "WF_FIELD_TYPES matches contract", sorted(field_types), sorted(expected_field_types))

    # State API branches.
    set_body = extract_js_method(instance, "  setState(target, state) {")
    get_body = extract_js_method(instance, "  getState(target) {")
    set_kinds = sorted(set(re.findall(r"control\.kind === '([a-z-]+)'", set_body)))
    get_kinds = sorted(set(re.findall(r"control\.kind === '([a-z-]+)'", get_body)))
    expected_state_kinds = sorted(set(CONTROL_KINDS) - {"slider"})
    rec.eq(g, "setState has a branch for every stateful kind (slider throws)", set_kinds, expected_state_kinds)
    rec.eq(g, "getState has a branch for every stateful kind (slider throws)", get_kinds, expected_state_kinds)
    rec.check(g, "setState/getState reject slider with a descriptive error",
              "slider has no state" in set_body and "slider has no state" in get_body,
              {"set": "slider has no state" in set_body, "get": "slider has no state" in get_body}, True)

    # Shader contract.
    m = re.search(r"export const POOL_FRAG = `([\s\S]*?)`;", shaders)
    frag = m.group(1) if m else ""
    rec.check(g, "POOL_FRAG exists", bool(frag), bool(frag), True)
    kind_line = next((ln for ln in frag.splitlines() if "uniform int uKind;" in ln), "")
    missing_docs = []
    for idx, kname in INDEX_KIND.items():
        if not re.search(rf"(?:^|\D){idx}\s+[a-z]", kind_line):
            missing_docs.append((idx, kname))
    rec.eq(g, "uKind comment lists indices 0..13", missing_docs, [])
    branches = sorted({int(x) for x in re.findall(r"uKind\s*==\s*(\d+)", frag)})
    rec.check(g, "no uKind branch outside 0..13", all(b in INDEX_KIND for b in branches), branches, "subset of 0..13")
    missing_accents = [i for i in SHADER_ACCENT_INDICES if i not in branches]
    rec.eq(g, "every accent kind has a uKind branch in POOL_FRAG", missing_accents, [])
    shape_radius = extract_js_method_glsl(frag, "float shapeRadius(vec2 halfP)")
    shape_fn = extract_js_method_glsl(frag, "float sdPoolShape(vec2 p, vec2 halfP)")
    rec.check(g, "POOL_FRAG shape handling routes kind 13 through sdRoundBox",
              "uKind == 13" in shape_radius and "sdRoundBox" in shape_fn,
              {"radiusBranch13": "uKind == 13" in shape_radius, "sdRoundBox": "sdRoundBox" in shape_fn},
              "uKind == 13 in shapeRadius + sdRoundBox used by sdPoolShape")

    # No unregistered kinds in production source.
    found = set()
    for rel in sorted((ROOT / "src").glob("*.js")):
        text = rel.read_text(encoding="utf-8")
        for pat in (
            r"kind\s*===\s*['\"]([a-z][a-z0-9-]*)['\"]",
            r"['\"]([a-z][a-z0-9-]*)['\"]\s*===\s*(?:[A-Za-z_$][\w$]*\.)?kind\b",
            r"data-water-kind['\"]?\s*[,=:]\s*['\"]([a-z][a-z0-9-]*)['\"]",
        ):
            found.update(re.findall(pat, text))
    unregistered = sorted(found - set(REGISTRY_KINDS))
    rec.eq(g, "no unregistered kind literals in src", unregistered, [])
    missing_literals = sorted(set(REGISTRY_KINDS) - found)
    rec.check(g, "every registered kind is referenced in src (no orphan registry entries)",
              not missing_literals, missing_literals, [])

    # Password static guard.
    m = re.search(r"const PRIVATE_INPUT_TYPES = new Set\(\[([^\]]*)\]\);", capture)
    private_types = set(re.findall(r"'([a-z]+)'", m.group(1))) if m else set()
    rec.check(g, "capture PRIVATE_INPUT_TYPES excludes password/file/hidden",
              {"password", "file", "hidden"}.issubset(private_types), sorted(private_types), ["file", "hidden", "password"])
    pw_kinds = [k for k in REGISTRY_KINDS if "password" in k]
    if PASSWORD_KIND is None:
        rec.check(g, "password component kind is not registered yet (batch 3)", pw_kinds == [], pw_kinds, [])
    else:
        rec.check(g, "password kind registered matches PASSWORD_KIND", PASSWORD_KIND in pw_kinds, pw_kinds, [PASSWORD_KIND])


def extract_js_method_glsl(frag: str, signature: str) -> str:
    i = frag.find(signature)
    if i < 0:
        return ""
    j = frag.find("{", i)
    if j < 0:
        return ""
    return extract_brace_block(frag, j)


def static_contract(rec: Recorder):
    g = "static.contract"
    text = read_text("docs/style-contract.md")
    m = re.search(r"### 2\.1.*?\n(.*?)### 2\.2", text, re.S)
    sec = m.group(1) if m else ""
    inventory = re.findall(r"^\|\s*(\d{2})\s*\|\s*`([a-z-]+)`\s*\|\s*`([a-z-]+)`\s*\|", sec, re.M)
    want_inventory = [(n, s, kind_of(s)) for s, n, _ in EXPECTED_COMPONENTS]
    rec.eq(g, "baseline inventory rows (num, slug, kind)", inventory, want_inventory)
    m = re.search(r"### 5\.3.*?\n(.*?)### 5\.4", text, re.S)
    sec = m.group(1) if m else ""
    fill_rows = re.findall(r"^\|\s*`([a-z-]+)`(?:\s*\(portal\))?\s*\|", sec, re.M)
    rec.eq(g, "fill table covers every registry kind", sorted(fill_rows), sorted(REGISTRY_KINDS))
    contract_kinds = set(fill_rows)
    rec.check(g, "contract kind set equals drift-script EXPECTED kinds", contract_kinds == set(REGISTRY_KINDS),
              sorted(contract_kinds), sorted(REGISTRY_KINDS))

    # Theme table §3.2.
    m = re.search(r"### 3\.2.*?\n(.*?)### 3\.3", text, re.S)
    sec = m.group(1) if m else ""
    rows = re.findall(r"^\|\s*`([a-z]+)`(?:\s*\(default\))?\s*\|(.*)\|\s*$", sec, re.M)
    names = [r[0] for r in rows]
    rec.eq(g, "contract theme table order", names, EXPECTED_THEMES)
    bad_hex = []
    for name, rest in rows:
        hexes = [h.lower() for h in re.findall(r"`(#[0-9a-fA-F]{6})`", rest)]
        if name in EXPECTED_THEME_HEX and hexes != EXPECTED_THEME_HEX[name]:
            bad_hex.append((name, hexes))
    rec.eq(g, "contract theme table hex values", bad_hex, [])

    # Roadmap and password rule references in the contract itself.
    rec.check(g, "contract records the roadmap corrections (§13)",
              "60 rows" in text and "Batch 3" in text and "Batch 8" in text
              and "(built this round)" in text and "miscounted 59" in text,
              {"60 rows": "60 rows" in text, "Batch 3": "Batch 3" in text, "Batch 8": "Batch 8" in text,
               "built claim": "(built this round)" in text}, True)
    rec.check(g, "contract holds the owner-frozen Launch duration 3300",
              "duration: 3300" in text or "3300ms" in text, "3300" in text, True)


def static_themes(rec: Recorder, probe):
    g = "static.themes"
    presets = probe.get("presets", [])
    rec.eq(g, "theme preset order in src/theme.js", [p["key"] for p in presets], EXPECTED_THEMES)
    rec.eq(g, "theme labels", [p["label"] for p in presets], EXPECTED_THEME_LABELS)
    rec.eq(g, "preset name fields", [p["name"] for p in presets], EXPECTED_THEMES)
    rec.eq(g, "WF_THEME_CSS_VARS list", probe.get("cssVars"), THEME_CSS_VARS)
    docs_themes = probe.get("docsThemes", [])
    rec.eq(g, "docs shell THEMES ids", [t["id"] for t in docs_themes], EXPECTED_THEMES)
    rec.eq(g, "docs shell THEMES labels", [t["label"] for t in docs_themes], EXPECTED_THEME_LABELS)

    bad_hex, bad_vec = [], []
    for p in presets:
        want = EXPECTED_THEME_HEX.get(p["key"])
        got = [str(p.get(k, "")).lower() for k in THEME_TOKEN_ORDER]
        if got != want:
            bad_hex.append((p["key"], got, want))
        for vec in ("tint", "deepMix", "hiMix"):
            v = p.get(vec)
            if not (isinstance(v, list) and len(v) == 3 and all(isinstance(x, (int, float)) and 0 <= x <= 1 for x in v)):
                bad_vec.append((p["key"], vec, v))
    rec.eq(g, "theme.js hex tokens match contract", bad_hex, [])
    rec.eq(g, "every preset has tint/deepMix/hiMix vectors in 0..1", bad_vec, [])

    css = strip_css_comments(read_text("src/waterflow.css"))
    m = re.search(r":root\s*\{([^}]*)\}", css)
    root_tokens = {k: v.strip().lower() for k, v in re.findall(r"(--wf-w-[a-z]+)\s*:\s*([^;]+);", m.group(1))} if m else {}
    expected_root = {THEME_CSS_VARS[i]: EXPECTED_THEME_HEX["water"][i] for i in range(len(THEME_TOKEN_ORDER))}
    rec.eq(g, ":root tokens equal the water preset", root_tokens, expected_root)

    blocks = []
    for bm in re.finditer(r'\[data-water-theme="([a-z]+)"\]\s*\{([^}]*)\}', css):
        name, body = bm.group(1), bm.group(2)
        if "--wf-w-base" in body:
            tokens = {k: v.strip().lower() for k, v in re.findall(r"(--wf-w-[a-z]+)\s*:\s*([^;]+);", body)}
            blocks.append((name, tokens))
    order = [b[0] for b in blocks]
    rec.eq(g, "CSS [data-water-theme] block order", order, EXPECTED_THEMES)
    bad_css = []
    for name, tokens in blocks:
        want = {THEME_CSS_VARS[i]: EXPECTED_THEME_HEX[name][i] for i in range(len(THEME_TOKEN_ORDER))} if name in EXPECTED_THEME_HEX else None
        if tokens != want:
            bad_css.append((name, tokens, want))
    rec.eq(g, "CSS theme blocks match the contract table", bad_css, [])

    # Declined indigo palette / external fonts / CDNs must not appear in docs output.
    # Self-hosted @font-face rules are expected (Instrument Serif + Instrument Sans
    # under /fonts/); network fonts and CDNs remain banned.
    banned = ["#4f46e5", "#eef2ff", "fonts.googleapis.com", "fonts.gstatic.com", "@import url(", "cdn.jsdelivr", "unpkg.com"]
    hits = []
    scan_files = []
    for rel in ("styles.css", "demo/demo.css", "demo/demo.js", "docs/manifest.mjs"):
        scan_files.append(ROOT / rel)
    for pattern in ("docs/templates/*.mjs", "docs/pages/*.mjs"):
        scan_files.extend(sorted(ROOT.glob(pattern)))
    site_dir = ROOT / "site"
    if site_dir.exists():
        for ext in ("*.html", "*.css", "*.js", "*.svg", "*.xml", "*.txt"):
            scan_files.extend(sorted(site_dir.rglob(ext)))
    for path in scan_files:
        if not path.is_file():
            continue
        try:
            content = path.read_text(encoding="utf-8", errors="ignore").lower()
        except Exception:
            continue
        for token in banned:
            if token in content:
                hits.append((str(path.relative_to(ROOT)).replace("\\", "/"), token))
    rec.eq(g, "no declined indigo palette / external fonts / CDNs in docs, demo or site", hits[:20], [])
    # Review pass: self-hosted fonts only — the six files in /fonts/ and the
    # @font-face rules in styles.css (copied to site/styles.css + site/fonts).
    font_files = sorted(p.name for p in (ROOT / "fonts").glob("*")) if (ROOT / "fonts").is_dir() else []
    rec.eq(g, "fonts/ holds the self-hosted Instrument Serif + Instrument Sans files and OFL licences",
           font_files, ["InstrumentSans-Italic-Variable.ttf", "InstrumentSans-Variable.ttf",
                        "InstrumentSerif-Italic.ttf", "InstrumentSerif-Regular.ttf",
                        "OFL-InstrumentSans.txt", "OFL-InstrumentSerif.txt"])
    shell_css = read_text("styles.css")
    ff = re.findall(r'@font-face\s*\{([^}]*)\}', shell_css)
    fams = sorted({(re.search(r'font-family:\s*"([^"]+)"', b) or [None, ""])[1] for b in ff})
    rec.check(g, "styles.css declares self-hosted @font-face rules for Instrument Serif and Instrument Sans from /fonts/",
              len(ff) >= 4 and fams == ["Instrument Sans", "Instrument Serif"]
              and all("/fonts/" in b for b in ff) and all("font-display: swap" in b for b in ff),
              {"rules": len(ff), "families": fams}, ">= 4 rules, Instrument Serif + Instrument Sans, /fonts/, font-display swap")
    rec.check(g, "--font-display/--font-serif/--font-sans/--wf-font-sans name the self-hosted fonts",
              '"Instrument Serif"' in shell_css and '"Instrument Sans"' in shell_css
              and re.search(r'--wf-font-sans:\s*"Instrument Sans"', shell_css) is not None,
              {"serif": '"Instrument Serif"' in shell_css, "sans": '"Instrument Sans"' in shell_css}, "Instrument Serif + Instrument Sans")
    site_fonts = sorted(p.name for p in (ROOT / "site" / "fonts").glob("*")) if (ROOT / "site" / "fonts").is_dir() else []
    rec.eq(g, "built site/fonts/ carries the same six self-hosted font files", site_fonts, font_files)


def static_css(rec: Recorder):
    g = "static.css"
    css_raw = read_text("src/waterflow.css")
    css = strip_css_comments(css_raw)
    rules = css_rules(css)

    def has_selector_class(cls):
        rx = re.compile(rf"\.{re.escape(cls)}(?![\w-])")
        return any(rx.search(sel) for sel, _ in rules)

    missing_pool = [k for k in REGISTRY_KINDS if not has_selector_class(f"wf-pool--{k}")]
    rec.eq(g, "every kind has a .wf-pool--<kind> CSS rule", missing_pool, [])
    missing_surface = [k for k in REGISTRY_KINDS if not has_selector_class(f"wf-css-surface--{k}")]
    rec.eq(g, "every kind has a .wf-css-surface--<kind> CSS rule", missing_surface, [])

    instance = read_text("src/instance.js")
    m = re.search(r"let fillEl = null;([\s\S]*?)fillEl = document\.createElement\('span'\);", instance)
    wrap_fill_kinds = sorted(set(re.findall(r"kind === '([a-z-]+)'", m.group(1)))) if m else []
    rec.eq(g, ".wf-css-fill creation covers every fill kind except portal",
           wrap_fill_kinds, sorted(set(CSS_FILL_KINDS) - {PORTAL_KIND}))
    rec.check(g, "portal .wf-css-fill is created for selectmenu",
              instance.count("'wf-css-fill'") >= 2 and "className = 'wf-css-fill'" in instance,
              instance.count("'wf-css-fill'"), ">= 2")
    # Batch 3-4 kinds route their writes through the `_applyFillTarget` helper
    # (which itself calls setProperty('--wf-fill')); count direct writes plus
    # helper call sites as fill-writer sites.
    fill_writes = instance.count("setProperty('--wf-fill'") + instance.count("this._applyFillTarget(")
    rec.check(g, "--wf-fill is written for every CSS fill kind",
              fill_writes >= len(CSS_FILL_KINDS), fill_writes, f">= {len(CSS_FILL_KINDS)}")

    # Text scrim rules.
    missing_scrim = []
    for k in sorted(TEXT_KINDS):
        ok = any(
            f".wf-pool--{k}::before" in sel and "color-mix(" in body and "var(--wf-w-ink" in body and "var(--wf-scrim" in body
            for sel, body in rules
        )
        if not ok:
            missing_scrim.append(k)
    rec.eq(g, "every text-bearing kind has a ::before ink scrim rule", missing_scrim, [])
    bad_scrim = []
    for k, pct in EXPECTED_SCRIMS.items():
        found = None
        for sel, body in rules:
            if sel.strip() == f".wf-pool--{k}::before":
                vm = re.search(r"--wf-scrim:\s*(\d+)%", body)
                if vm:
                    found = int(vm.group(1))
        if found != pct:
            bad_scrim.append((k, found, pct))
    rec.eq(g, "per-kind --wf-scrim values match the contract", bad_scrim, [])

    # Focus rings.
    bad_focus = []
    for k in sorted(FOCUS_KINDS):
        sel_hit = False
        bodies = []
        for sel, body in rules:
            if f".wf-pool--{k}" in sel and ":focus-visible" in sel:
                sel_hit = True
                bodies.append(body)
        joined = "\n".join(bodies)
        ok = sel_hit and re.search(r"outline:\s*3px solid var\(--wf-focus", joined) and re.search(r"box-shadow:[^;]*var\(--wf-ink", joined)
        if not ok:
            bad_focus.append(k)
    rec.eq(g, "every focusable kind has a 3px --wf-focus outline + ink halo rule", bad_focus, [])

    # Reduced motion.
    media_blocks = []
    for mm in re.finditer(r"@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{", css):
        media_blocks.append(extract_brace_block(css, mm.end() - 1))
    rec.check(g, "base and launch reduced-motion blocks exist", len(media_blocks) >= 2, len(media_blocks), ">= 2")
    base_reduced = media_blocks[0] if media_blocks else ""
    launch_reduced = media_blocks[1] if len(media_blocks) > 1 else ""
    base_ok = all(tok in base_reduced for tok in (
        ".wf-css-fill", "transition: none !important", "animation: none !important",
        ".wf-toast-drops", "display: none !important", 'data-water-state="indeterminate"',
    ))
    rec.check(g, "base reduced-motion block kills transitions/animations and hides drops", base_ok,
              [t for t in (".wf-css-fill", "transition: none !important", "animation: none !important",
                           ".wf-toast-drops", "display: none !important", 'data-water-state="indeterminate"')
               if t not in base_reduced], "all present")
    rec.check(g, "launch reduced-motion block shortens launch animations",
              "animation-duration: 0.001ms !important" in launch_reduced, launch_reduced[:160], "0.001ms rule")

    # Every animated selector in the base stylesheet is covered by the reduced block.
    # Search the stripped CSS for the first .wf-launch rule (the section comment is stripped).
    launch_marker = css.find(".wf-launch {")
    base_css = css[:launch_marker] if launch_marker > 0 else css
    uncovered = []
    for sel, body in css_rules(base_css):
        animated = False
        for pm in re.finditer(r"(?:transition|animation)\s*:\s*([^;]+);", body):
            val = pm.group(1).strip()
            if val and not val.startswith("none"):
                animated = True
        if not animated:
            continue
        tokens = re.findall(r"\.(wf-[A-Za-z0-9_-]+)", sel)
        if not tokens or not any(tok in base_reduced for tok in tokens):
            uncovered.append(sel.strip()[:120])
    rec.eq(g, "reduced-motion block covers every animated selector", uncovered[:12], [])

    # z-index layering: at least one matching rule carries the expected layer expression.
    def some_rule(pred, body_rx):
        return any(pred(sel.strip()) and re.search(body_rx, body) for sel, body in rules)

    zi = []
    if not some_rule(lambda s: s == ".wf-canvas", r"z-index:\s*var\(--wf-z-canvas"):
        zi.append("canvas")
    if not some_rule(lambda s: s == ".wf-pool", r"z-index:\s*var\(--wf-z-pool"):
        zi.append("pool")
    if not some_rule(lambda s: s == ".wf-pool--selectmenu", r"z-index:\s*calc\(var\(--wf-z-pool,\s*9001\)\s*\+\s*2\)"):
        zi.append("portal")
    if not some_rule(lambda s: ".wf-toast-drops" in [part.strip() for part in s.split(",")],
                     r"z-index:\s*calc\(var\(--wf-z-pool,\s*9001\)\s*-\s*1\)"):
        zi.append("toast-drops")
    rec.eq(g, "z-index tokens: canvas, pool, portal +2, toast drops -1", zi, [])
    # Review pass: the overlay opening water effect reuses the toast arrival
    # animation on every portal/dialog overlay and its body layer.
    rec.check(g, "overlay opening water effect CSS: selectmenu/dialog arrival + body drops layer + reduced-motion hide",
              re.search(r'\.wf-pool--selectmenu\[data-water-arrive\],\s*dialog\[data-water-dialog\]\[data-water-arrive\]\s*\{[^}]*animation:\s*wf-toast-pool-open\s+var\(--wf-arrive-ms,\s*500ms\)', css) is not None
              and ".wf-water-drops[popover]" in css
              and ".wf-water-drop" in css
              and re.search(r"\.wf-toast-drops,\s*\.wf-water-drops\s*\{\s*display:\s*none\s*!important", base_reduced) is not None,
              "arrival CSS present" if ".wf-water-drops[popover]" in css else "missing",
              "arrival selectors + popover layer + reduced-motion hide")
    instance_src = read_text("src/instance.js")
    rec.check(g, "overlay arrival JS: _startOverlayArrival marks data-water-arrive and spawns .wf-water-drop on body layer; WebGL-only",
              "_startOverlayArrival" in instance_src and "data-water-arrive" in instance_src
              and "wf-water-drops" in instance_src and "wf-water-drop" in instance_src
              and "showPopover" in instance_src,
              {"helper": "_startOverlayArrival" in instance_src, "drops": "wf-water-drops" in instance_src,
               "popover": "showPopover" in instance_src}, "helper + drops layer + popover for dialogs")
    rec.check(g, "no !important z-index layer overrides", re.search(r"z-index:[^;]*!important", css) is None,
              "found" if re.search(r"z-index:[^;]*!important", css) else "none", "none")

    rec.check(g, "WebGL mode hides the CSS surface via [data-water-mode=webgl]",
              re.search(r'\.wf-pool\[data-water-mode="webgl"\]\s+\.wf-css-surface\s*\{[^}]*display:\s*none', css) is not None,
              "rule present" if re.search(r'\.wf-pool\[data-water-mode="webgl"\]\s+\.wf-css-surface\s*\{[^}]*display:\s*none', css) else "missing",
              "rule present")


def _validate_page_module(slug: str, mod):
    problems = []
    if not isinstance(mod, dict):
        return ["default export is not an object"]
    for field in EXPECTED_DOCS_FIELDS:
        if field not in mod:
            problems.append(f"missing field: {field}")
    live = mod.get("live")
    if not isinstance(live, str) or not live.strip():
        problems.append("live must be a non-empty string")
    else:
        titles = re.findall(r'<h3 class="kit-card__title" id="([^"]+)">([^<]+)</h3>', live)
        if len(titles) != 1 or not titles[0][0]:
            problems.append("live must contain exactly one <h3 class=\"kit-card__title\" id=\"…\">")
        if "<script" in live.lower():
            problems.append("live must not contain <script>")
        if re.search(r"\son[a-z]+\s*=", live, re.I):
            problems.append("live must not contain inline event handlers")
        if "javascript:" in live.lower():
            problems.append("live must not contain javascript: URLs")
    what = mod.get("what")
    if not isinstance(what, str) or "<p" not in what:
        problems.append("what must be a non-empty HTML string with a paragraph")
    for field in ("useFor", "notFor", "a11y"):
        val = mod.get(field)
        if not isinstance(val, list) or not val or not all(isinstance(x, str) and x.strip() for x in val):
            problems.append(f"{field} must be a non-empty list of strings")
    opts = mod.get("options")
    if not isinstance(opts, list) or not opts or not all(
        isinstance(o, dict) and isinstance(o.get("term"), str) and o["term"].strip()
        and isinstance(o.get("html"), str) and o["html"].strip() for o in opts
    ):
        problems.append("options must be a non-empty list of { term, html }")
    code = mod.get("code")
    if not isinstance(code, list) or not (1 <= len(code) <= 3) or not all(
        isinstance(c, dict) and isinstance(c.get("label"), str) and c["label"].strip()
        and isinstance(c.get("code"), str) and c["code"].strip() for c in code
    ):
        problems.append("code must be 1–3 { label, code } entries")
    else:
        for c in code:
            # Code examples are escaped text in the rendered page; they legitimately
            # document <script type="module"> bootstraps. Only javascript: URLs are unsafe here.
            blob = (c["label"] + c["code"]).lower()
            if "javascript:" in blob:
                problems.append("code example contains a javascript: URL")
    api = mod.get("api")
    if not isinstance(api, list) or not api or not all(
        isinstance(item, (list, tuple)) and len(item) == 2
        and isinstance(item[0], str) and item[0].strip()
        and isinstance(item[1], str) and item[1].strip() for item in api
    ):
        problems.append("api must be a non-empty list of [member, description] pairs")
    else:
        for member, desc in api:
            blob = (member + " " + desc).lower()
            if "<script" in blob or "javascript:" in blob or re.search(r"\son[a-z]+\s*=", desc, re.I):
                problems.append("api entry contains unsafe HTML")
    # Safety across all rendered (non-code-example) strings.
    rendered = {k: v for k, v in mod.items() if k != "code"}
    blob = json.dumps(rendered, ensure_ascii=False).lower()
    if "<script" in blob:
        problems.append("rendered page content contains <script>")
    if "javascript:" in blob:
        problems.append("module contains javascript: URL")
    return problems


def static_docs(rec: Recorder, probe):
    g = "static.docs"
    comps = probe.get("components", [])
    all_pages = probe.get("allPages", [])
    guides = probe.get("guides", [])
    launch_slug = probe.get("launch", {}).get("slug", EXPECTED_LAUNCH[0])
    slugs = [c["slug"] for c in comps] + [launch_slug]
    expected_component_slugs = [s for s, _, _ in EXPECTED_COMPONENTS] + [EXPECTED_LAUNCH[0]]
    rec.eq(g, "manifest slugs match the contract mirror", slugs, expected_component_slugs)

    missing_files = [s for s in slugs if not (ROOT / "docs" / "pages" / f"{s}.mjs").is_file()]
    rec.eq(g, "every component/launch slug has docs/pages/<slug>.mjs", missing_files, [])
    all_page_modules = sorted(p.stem for p in (ROOT / "docs" / "pages").glob("*.mjs"))
    guide_slugs = [x["slug"] for x in guides]
    extra_page_modules = sorted(set(all_page_modules) - set(slugs) - set(guide_slugs))
    rec.eq(g, "no stale/WIP page modules outside manifest components and guides", extra_page_modules, [])

    try:
        modules = node_json(PAGES_JS, json.dumps(slugs))
    except Exception as exc:
        rec.check(g, "page modules import cleanly", False, str(exc), "all import")
        modules = {}
    for slug in slugs:
        if slug in modules:
            problems = _validate_page_module(slug, modules[slug])
            rec.check(g, f"{slug}: page module schema and safety", not problems,
                      problems if problems else "ok", "all 8 fields, live kit-card title, safe code/API")

    # Demo template coverage.
    demo = read_text("docs/templates/demo.mjs")
    m = re.search(r"const MODULES = \{([\s\S]*?)\};", demo)
    module_keys = sorted(re.findall(r"^\s*'?([a-z-]+)'?:\s*\w+Mod,", m.group(1), re.M)) if m else []
    rec.eq(g, "demo MODULES cover every component slug", module_keys, sorted(s for s, _, _ in EXPECTED_COMPONENTS))
    m = re.search(r"const POOLS = \[([\s\S]*?)\];", demo)
    pool_entries = re.findall(r"\{\s*slug:\s*'([a-z-]+)',\s*kind:\s*'([a-z-]+)',\s*num:\s*'(\d+)'", m.group(1)) if m else []
    pool_map = {s: (k, n) for s, k, n in pool_entries}
    custom_stage_slugs = {"button", "slider"}  # these two bands are hand-built stages, not POOLS cards
    expected_pool_map = {s: (kind_of(s), n) for s, n, _ in EXPECTED_COMPONENTS if s not in custom_stage_slugs}
    rec.eq(g, "demo POOLS entries match component kinds and numbers", pool_map, expected_pool_map)
    rec.check(g, "demo has a band for every component (POOLS + custom button/slider stages)",
              set(pool_map) | custom_stage_slugs == {s for s, _, _ in EXPECTED_COMPONENTS}
              and 'id="pool-button"' in demo and '02 / SLIDER' in demo,
              sorted(set(pool_map) | custom_stage_slugs), sorted(s for s, _, _ in EXPECTED_COMPONENTS))
    m = re.search(r"const INTROS = \{([\s\S]*?)\n\};", demo)
    intro_keys = sorted(re.findall(r"^\s{2}'?([a-z-]+)'?:\s*$|^\s{2}'?([a-z-]+)'?:\s+'", m.group(1), re.M)) if m else []
    intro_flat = sorted({a or b for a, b in intro_keys if a or b})
    rec.eq(g, "demo INTROS cover every POOLS band", intro_flat, sorted(pool_map))

    # Component template anatomy (review pass: live sample first, seven sections,
    # setup link instead of an installation section).
    comp_tpl = read_text("docs/templates/component.mjs")
    toc_ids = re.findall(r"\{ id: '([a-z-]+)', label:", comp_tpl)
    rec.eq(g, "component template section order/ids (live sample first, no installation section)", toc_ids, EXPECTED_TOC_IDS)
    template_tokens = (
        'id="page"', 'class="table-scroll" role="region" aria-label="API reference table" tabindex="0"',
        'docCrumb(', 'class="doc-setup"', '/docs/#install',
        'class="doc-pager"', 'class="doc-toc"', 'sidebarNav(', 'docsNav(',
        'id="live-sample"', 'id="what-it-does"', 'id="use-it-for"',
        'id="usage"', 'id="examples"', 'id="api"', 'id="accessibility"',
    )
    rec.check(g, "component template keeps live sample root, API scroller, live breadcrumb, setup link, pager, TOC rail, sidebar, palette and seven sections",
              all(tok in comp_tpl for tok in template_tokens)
              and 'id="installation"' not in comp_tpl,
              [tok for tok in template_tokens if tok not in comp_tpl] + (["installation section"] if 'id="installation"' in comp_tpl else []),
              "all present, no installation section")

    # build-docs --check (read-only).
    proc = subprocess.run([NODE, "scripts/build-docs.mjs", "--check"], cwd=str(ROOT), capture_output=True,
                          text=True, encoding="utf-8", errors="replace", timeout=120)
    rec.check(g, "scripts/build-docs.mjs --check exits 0", proc.returncode == 0,
              (proc.stdout or proc.stderr or "").strip()[:300], "exit 0")

    # Generated site pages.
    site = ROOT / "site"
    missing_site = []
    for p in all_pages:
        if not (site / p["out"]).is_file():
            missing_site.append(p["out"])
    rec.eq(g, "generated site contains every manifest page", missing_site, [])
    sidebar_titles = EXPECTED_SIDEBAR_GROUPS
    bad_pages = []
    for c in comps + [probe.get("launch", {})]:
        rel = f"site/docs/{c['slug']}/index.html"
        path = ROOT / rel
        if not path.is_file() or not c.get("name"):
            bad_pages.append((c.get("slug"), "missing"))
            continue
        html = path.read_text(encoding="utf-8")
        issues = []
        if f"Component {c['num']}" not in html:
            issues.append("kicker")
        if f'<h1 class="doc-title" id="doc-title">{c["name"]}</h1>' not in html:
            issues.append("h1")
        if '<div class="kit-card kit-card--' not in html or 'doc-sample" id="page"' not in html:
            issues.append("live sample root")
        if 'role="region" aria-label="API reference table"' not in html:
            issues.append("API scroller")
        positions = [html.find(f'<h2 id="{sid}">') for sid in EXPECTED_TOC_IDS]
        if any(pos < 0 for pos in positions) or positions != sorted(positions):
            issues.append("section order")
        cur_link = f'<a class="doc-sidebar__link" href="/docs/{c["slug"]}/" data-num="{c["num"]}" aria-current="page">'
        if cur_link not in html:
            issues.append("sidebar current link")
        if [html.count(f'<p class="doc-sidebar__title">{t}</p>') for t in sidebar_titles] != [1] * len(sidebar_titles):
            issues.append("sidebar groups")
        if html.count('class="doc-sidebar__link"') != sum(EXPECTED_SIDEBAR_GROUP_COUNTS):
            issues.append("sidebar link count")
        if '<aside class="doc-toc" aria-label="On this page">' not in html or html.count('class="toc__link"') < len(EXPECTED_TOC_IDS):
            issues.append("TOC rail")
        if '<h2 id="live-sample">Live sample</h2>' not in html or 'class="doc-code__pre"' not in html:
            issues.append("live sample with code")
        first_code = html.find('class="doc-code__pre"')
        if not all(pos >= 0 for pos in positions) or not (positions[0] < first_code < positions[1]):
            issues.append("live sample code before what-it-does")
        if 'class="doc-setup"' not in html or 'href="/docs/#install"' not in html:
            issues.append("setup link")
        if 'id="installation"' in html or '<h2 id="installation">' in html:
            issues.append("installation section present")
        if 'class="doc-pager"' not in html:
            issues.append("pager")
        if 'class="doc-breadcrumb" data-water-root' not in html or 'data-water="breadcrumb"' not in html:
            issues.append("live breadcrumb")
        if 'data-water="commandpalette"' not in html or 'id="docs-palette"' not in html:
            issues.append("live docs search")
        if ("Live demo" in html or 'href="/index.html"' in html or 'href="/demo/' in html
                or 'data-page="demo"' in html):
            issues.append("demo link")
        if "mailto:" in html.lower() or "gmail" in html.lower():
            issues.append("email on page")
        if issues:
            bad_pages.append((c.get("slug"), issues))
    rec.eq(g, "generated component pages keep the template anatomy", bad_pages, [])
    expected_dirs = {s for s, _, _ in EXPECTED_COMPONENTS} | {EXPECTED_LAUNCH[0], "themes", "api", "browser-support", "getting-started"}
    actual_dirs = {p.parent.name for p in (site / "docs").glob("*/index.html")} if (site / "docs").exists() else set()
    rec.eq(g, "no stale generated docs pages", sorted(actual_dirs), sorted(expected_dirs))

    # Guide pages: three-column shell, written-only Introduction, no gallery, no demo.
    bad_guides = []
    for gd in guides:
        out = "docs/index.html" if gd["slug"] == "getting-started" else f"docs/{gd['slug']}/index.html"
        path = site / out
        if not path.is_file():
            bad_guides.append((gd["slug"], "missing"))
            continue
        html = path.read_text(encoding="utf-8")
        issues = []
        if f'<h1 class="doc-title" id="doc-title">{gd["name"]}</h1>' not in html:
            issues.append("h1")
        if "doc-sidebar" not in html or "doc-sidebar__title" not in html:
            issues.append("sidebar")
        if '<aside class="doc-toc" aria-label="On this page">' not in html:
            issues.append("TOC rail")
        if 'data-page="docs"' not in html:
            issues.append("body page kind")
        if "Live demo" in html or 'href="/index.html"' in html or 'href="/demo/' in html:
            issues.append("demo link")
        article = html.split('<article class="doc-article', 1)[-1].split('</article>', 1)[0]
        # Every docs page opens its article with the live library Breadcrumb
        # (.doc-breadcrumb[data-water-root]); strip that shared chrome before
        # checking a guide carries no live sample gallery. Prose/code may also
        # mention `.wf-pool` or `data-water-root`; only structural markup counts.
        article_body = re.sub(r'<div class="doc-breadcrumb" data-water-root>[\s\S]*?</div>', '', article, count=1)
        if ('class="kit-card' in article_body
                or re.search(r'<[a-z][^>]*\b(?:class="[^"]*\bwf-pool\b|data-water-root\b)', article_body)):
            issues.append("live gallery in guide")
        if 'class="doc-breadcrumb" data-water-root' not in article or 'data-water="breadcrumb"' not in article:
            issues.append("live breadcrumb")
        if 'data-water="commandpalette"' not in html or 'id="docs-palette"' not in html:
            issues.append("live docs search")
        if "doc-footer" not in html or 'class="doc-footer__nav"' not in html:
            issues.append("docs footer")
        if "mailto:" in html.lower() or "gmail" in html.lower():
            issues.append("email on page")
        if gd["slug"] == "getting-started":
            if article_body.count('class="doc-code"') < 3:
                issues.append("intro code blocks")
            if article_body.count("<table") < 1:
                issues.append("intro table")
            if 'id="install"' not in article_body:
                issues.append("install anchor")
            if "seventy-three real, accessible HTML controls" not in article_body:
                issues.append("intro copy")
            if 'id="components"' not in article_body:
                issues.append("components index anchor")
        if issues:
            bad_guides.append((gd["slug"], issues))
    rec.eq(g, "generated guide pages keep the shell, the written Introduction and no live gallery", bad_guides, [])

    # Count strings derived from the manifest + library-first landing gallery.
    index_html = (site / "index.html").read_text(encoding="utf-8") if (site / "index.html").is_file() else ""
    page_count = len(all_pages)
    control_count = len(comps)
    pool_count = 5  # landing gallery: button, slider, switch, field, date picker
    m = re.search(r"([A-Za-z-]+) real, accessible HTML controls", index_html)
    rec.eq(g, "landing page copy control count", word_number(m.group(1)) if m else None, control_count)
    m = re.search(r"([A-Za-z-]+) pages, ([A-Za-z-]+) families", index_html)
    rec.check(g, "landing page index heading counts 74 component pages and 5 families",
              m is not None and word_number(m.group(1)) == len(comps) + 1 and word_number(m.group(2)) == 5,
              m.group(0) if m else None, "Seventy-four pages, five families.")
    launch_water_attrs = len(re.findall(r"data-water(?![-\w])", index_html))
    gallery_ids = ("gallery-button", "current-range", "mode-switch", "log-field", "tide-date")
    rec.check(g, "landing page: body page kind launch + water theme, landing shell with #page, five live gallery controls, no demo markers",
              'data-page="launch"' in index_html and 'data-doc="home"' in index_html
              and 'data-water-theme="water"' in index_html and 'data-page="demo"' not in index_html
              and 'class="landing"' in index_html and 'id="page"' in index_html
              and launch_water_attrs == pool_count
              and all(f'id="{i}"' in index_html for i in gallery_ids)
              and len(re.findall(r'class="landing-tile[" ]', index_html)) == pool_count
              and 'class="colophon"' not in index_html and 'class="page"' not in index_html,
              {"launch": 'data-page="launch"' in index_html, "theme": 'data-water-theme="water"' in index_html,
               "dataWater": launch_water_attrs, "tiles": len(re.findall(r'class="landing-tile[" ]', index_html)),
               "colophon": 'class="colophon"' in index_html},
              "launch + 5 gallery controls + landing shell, no demo")
    rec.check(g, "landing page: hero title words kept, entries lead to /docs/ + /examples/plain.html + /docs/#components, landing footer links project + site, no demo/site-index/email",
              all(tok in index_html for tok in (
                  'aria-label="Water that flows."', '>WATER</span>', 'THAT <em>flows.</em>'))
              and 'class="landing-footer"' in index_html
              and 'href="/docs/"' in index_html and 'href="/examples/plain.html"' in index_html
              and 'href="/docs/#components"' in index_html
              and all(f'href="{h}"' in index_html for h, _ in SITE_PROJECT_LINKS)
              and "Live demo" not in index_html and 'data-site-index' not in index_html and 'class="site-index' not in index_html
              and "mailto:" not in index_html.lower() and "gmail" not in index_html.lower(),
              {"hero": 'aria-label="Water that flows."' in index_html, "footer": 'class="landing-footer"' in index_html,
               "docsLinks": index_html.count('href="/docs/"'), "components": 'href="/docs/#components"' in index_html,
               "project": all(f'href="{h}"' in index_html for h, _ in SITE_PROJECT_LINKS),
               "email": "mailto:" in index_html.lower()},
              "hero + landing footer + docs/plain/components links, no demo/email")
    rec.check(g, "landing page index lists all five families and every component link",
              len(re.findall(r'class="landing-group[" ]', index_html)) == 5
              and sum(1 for s, _, _ in EXPECTED_COMPONENTS if f'href="/docs/{s}/"' in index_html) == len(EXPECTED_COMPONENTS)
              and 'href="/docs/launch/"' in index_html,
              {"groups": len(re.findall(r'class="landing-group[" ]', index_html)),
               "components": sum(1 for s, _, _ in EXPECTED_COMPONENTS if f'href="/docs/{s}/"' in index_html)},
              {"groups": 5, "components": len(EXPECTED_COMPONENTS), "launch": True})
    fixture = ROOT / "tests" / "fixtures" / "demo.html"
    fixture_html = fixture.read_text(encoding="utf-8") if fixture.is_file() else ""
    sidebar_link_count = sum(len(grp["items"]) for grp in probe.get("sidebar", []))
    fx_select_start = fixture_html.find('class="site-index__select"')
    fx_select_end = fixture_html.find("</select>", fx_select_start) if fx_select_start >= 0 else -1
    fx_option_count = fixture_html.count("<option value=", fx_select_start, fx_select_end) if fx_select_end > fx_select_start else -1
    rec.check(g, "demo fixture (kept template, outside site/) carries a site-index link + option for every sidebar destination (81, no email)",
              fixture.is_file() and 'data-page="demo"' in fixture_html
              and fixture_html.count('class="site-index__link"') == sidebar_link_count
              and fx_option_count == sidebar_link_count
              and "mailto:" in fixture_html.lower(),
              {"fixture": fixture.is_file(), "links": fixture_html.count('class="site-index__link"'), "options": fx_option_count},
              sidebar_link_count)
    demo_site_files = []
    demo_dir = site / "demo"
    if demo_dir.exists():
        demo_site_files = sorted(p.name for p in demo_dir.iterdir())
    rec.eq(g, "built site/demo/ holds only the static css/js assets — no demo page", demo_site_files, ["demo.css", "demo.js"])
    sitemap = (site / "sitemap.xml").read_text(encoding="utf-8") if (site / "sitemap.xml").is_file() else ""
    rec.check(g, "sitemap lists every manifest page and no demo fixture",
              sitemap.count("<loc>") == page_count and "/tests/" not in sitemap,
              {"locs": sitemap.count("<loc>"), "tests": "/tests/" in sitemap}, page_count)

    # README coverage (definition of shipped step 4).  The README is kept as a
    # short landing page that links the docs site for the per-component
    # reference, so check the shipped counts, themes, launch screen and links
    # instead of every component name.
    readme = read_text("README.md").lower() if (ROOT / "README.md").is_file() else ""
    missing_readme = [token for token in (
        "73 controls",
        "(water, orange, grape, apple, berry, matcha, rose, midnight)",
        "waterflow.launch()",
        "data-water",
        "https://waterflow-ui.pages.dev/",
    ) if token not in readme]
    rec.eq(g, "README states the shipped count, eight themes, launch screen and docs link", missing_readme, [])


def static_roadmap(rec: Recorder):
    g = "static.roadmap"
    text = read_text("docs/roadmap.md")
    plain = re.sub(r"\s+", " ", re.sub(r"[*`]", "", text))

    m = re.search(r"\*\*(\d+)\s+candidate components\*\*", text)
    stated_total = int(m.group(1)) if m else None
    rec.eq(g, "stated candidate total", stated_total, EXPECTED_ROADMAP_CANDIDATES)

    headings = list(re.finditer(r"^## (.+?)\s*$", text, re.M))
    batch_sections = []
    for i, hm in enumerate(headings):
        bm = re.match(r"Batch (\d+) — (.+)$", hm.group(1))
        if not bm:
            continue
        end = headings[i + 1].start() if i + 1 < len(headings) else len(text)
        batch_sections.append((int(bm.group(1)), bm.group(2), text[hm.end():end]))
    rec.eq(g, "batch numbers are 1..8 in order", [b[0] for b in batch_sections], list(range(1, EXPECTED_ROADMAP_BATCHES + 1)))

    row_counts = []
    count_problems = []
    status_problems = []
    for num, title, section in batch_sections:
        rows = len(re.findall(r"^\|\s*\*\*", section, re.M))
        row_counts.append(rows)
        cm = re.search(r"\(([A-Za-z -]+)\)\s*$", title)
        claimed = word_number(cm.group(1)) if cm else None
        if claimed != rows:
            count_problems.append((f"Batch {num}", title, rows, claimed))
        if re.search(r"built|shipped|done|complete", title, re.I):
            status_problems.append((num, title))
    rec.eq(g, "every batch heading count matches its table rows", count_problems, [])
    rec.eq(g, "sum of batch rows equals stated total", sum(row_counts), stated_total)
    rec.eq(g, "sum of batch rows equals contract total", sum(row_counts), EXPECTED_ROADMAP_CANDIDATES)
    rec.eq(g, "no batch heading claims built/shipped/done", status_problems, [])
    rec.eq(g, "batch row counts", row_counts, [8, 8, 9, 8, 8, 8, 7, 4])
    mm = re.search(r"batches of up to ([a-z]+)", plain.lower())
    stated_cap = word_number(mm.group(1)) if mm else None
    rec.check(g, "batch-size cap covers the largest batch",
              stated_cap is not None and bool(row_counts) and max(row_counts) <= stated_cap,
              {"cap": stated_cap, "largest": max(row_counts) if row_counts else None}, "cap >= largest batch")

    # Password rule stays in batch 3.
    pw_batches = [num for num, _, section in batch_sections if "Password field with strength" in section]
    rec.eq(g, "Password field row lives in Batch 3", pw_batches, [3])
    b3 = next((section for num, _, section in batch_sections if num == 3), "")
    b3_plain = re.sub(r"\s+", " ", re.sub(r"[*`]", "", b3)).lower()
    rec.check(g, "Batch 3 password row holds the hard drop-mask rule",
              "never mask with dots or asterisks" in b3_plain and "water drop" in b3_plain
              and "real password input" in b3_plain,
              {"never mask": "never mask with dots or asterisks" in b3_plain,
               "water drop": "water drop" in b3_plain,
               "real password input": "real password input" in b3_plain}, True)
    pwm = re.search(r"^## The password rule[^\n]*\n([\s\S]*)$", text, re.M)
    pw_sec = re.sub(r"\s+", " ", re.sub(r"[*`]", "", pwm.group(1))).lower() if pwm else ""
    phrases = {
        "must not mask with dots or asterisks": "must not mask with dots or asterisks" in pw_sec,
        "water drop": "water drop" in pw_sec,
        "never be written into page text": "never be written into page text" in pw_sec,
        "attributes": "attributes" in pw_sec,
        "aria": "aria" in pw_sec,
        "live regions": "live regions" in pw_sec,
        "console output": "console output" in pw_sec,
        "debug()": "debug()" in pw_sec,
        "in words": "in words" in pw_sec,
        '<input type="password">': '<input type="password">' in pw_sec,
    }
    rec.eq(g, "password rule section keeps every required phrase", [k for k, v in phrases.items() if not v], [])

    # Display-only wording: Badge is level-settable; Card is display-only.
    ground = text.split("## Batch 1")[0]
    ground_norm = re.sub(r"\s+", " ", re.sub(r"[*`]", "", ground))
    gl = ground_norm.lower()
    rec.check(g, "ground rules no longer call Badge display-only without a setter",
              "display-only kinds (badge, card)" not in gl and "settable level (badge) accepts setstate" in gl,
              {"old phrase": "display-only kinds (badge, card)" in gl,
               "settable level (badge)": "settable level (badge) accepts setstate" in gl}, True)
    rec.check(g, "ground rules mark Card as display-only without a setter",
              "display-only kinds (card) report state without a setter" in gl, gl[:0] or "setter wording", True)
    badge_row = next((ln for ln in text.splitlines() if ln.startswith("| **Badge** |")), "")
    card_row = next((ln for ln in text.splitlines() if ln.startswith("| **Card** |")), "")
    rec.check(g, "Badge row is level-settable, not display-only",
              "setState('low'|'mid'|'high')" in badge_row and "Display-only." not in badge_row,
              {"row": badge_row[:200]}, "setState level")
    rec.check(g, "Card row stays display-only", "display-only" in card_row.lower(), card_row[:200], "display-only")

    # Launch frozen constants in source/demo.
    demo_js = read_text("demo/demo.js")
    launch_js = read_text("src/launch.js")
    m_demo = re.search(r"const LAUNCH_OPTIONS = \{[\s\S]*?duration:\s*(\d+)", demo_js)
    m_fill = re.search(r"const WF_LAUNCH_FILL_MS = (\d+);", launch_js)
    m_dur = re.search(r"const WF_LAUNCH_DURATION_DEFAULT = (\d+);", launch_js)
    m_hold = re.search(r"const WF_LAUNCH_SPILL_HOLD_MS = (\d+);", launch_js)
    got = {
        "demoDuration": int(m_demo.group(1)) if m_demo else None,
        "fillMs": int(m_fill.group(1)) if m_fill else None,
        "spillHoldMs": int(m_hold.group(1)) if m_hold else None,
    }
    rec.eq(g, "owner-frozen demo Launch duration", got["demoDuration"], EXPECTED_LAUNCH_FROZEN["demoDuration"])
    rec.eq(g, "Launch fill duration", got["fillMs"], EXPECTED_LAUNCH_FROZEN["fillMs"])
    rec.eq(g, "Launch spill hold", got["spillHoldMs"], EXPECTED_LAUNCH_FROZEN["spillHoldMs"])
    rec.eq(g, "Launch default drain duration", int(m_dur.group(1)) if m_dur else None, EXPECTED_LAUNCH_FROZEN["demoDuration"])


# ===========================================================================
# Browser harness (Playwright, section 11.2)
# ===========================================================================


@contextmanager
def open_page(browser, browser_name, base, *, viewport=(390, 844), dpr=2, mobile=True, touch=True,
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


def launch_browser(p, name):
    if name == "chromium":
        return p.chromium.launch(args=GL_ARGS)
    return getattr(p, name).launch()


def check_console_clean(rec: Recorder, browser_name: str, label: str, logs):
    errors = [l for l in logs if l["type"] in ("error", "pageerror")]
    detail = "; ".join(f"{e['scenario']}: {e['text'][:220]}" for e in errors[:5]) if errors else None
    return rec.check(f"{browser_name}.console", f"{label}: zero console/page errors", len(errors) == 0,
                     errors[:5] if errors else [], [], detail=detail)


def wait_instance(page, *, mode=None, reason=None, timeout=30000):
    page.wait_for_function(
        """(exp) => {
          const w = window.waterflow;
          if (!w || !w.debug) return false;
          const d = w.debug();
          if (!d || d.reason === 'booting' || d.reason === undefined) return false;
          if (exp.mode && d.mode !== exp.mode) return false;
          if (exp.reason && d.reason !== exp.reason) return false;
          return true;
        }""",
        arg={"mode": mode, "reason": reason},
        timeout=timeout,
    )
    page.wait_for_timeout(120)


def dismiss_launch(page, timeout=25000):
    """Skip the demo launch via its public skip() so the page is usable quickly."""
    try:
        page.wait_for_function(
            "() => { const c = window.__wfLaunch; if (!c) return false; const d = c.debug(); "
            "return d.state === 'ready' || d.state === 'skipped' || d.state === 'done' || d.destroyed; }",
            timeout=timeout,
        )
    except Exception:
        return False
    has_overlay = page.evaluate(
        "() => { const c = window.__wfLaunch; if (!c) return false; const d = c.debug(); "
        "return d.state === 'ready' && !d.destroyed && !!document.querySelector('.wf-launch .wf-launch__button'); }"
    )
    if not has_overlay:
        return False
    page.evaluate("() => { try { window.__wfLaunch.skip(); } catch (e) {} }")
    try:
        page.wait_for_function("() => !document.querySelector('.wf-launch')", timeout=4000)
    except Exception:
        # Fallback: click the real button and wait for the drain.
        try:
            page.locator(".wf-launch__button").click()
        except Exception:
            pass
        page.wait_for_function("() => !document.querySelector('.wf-launch')", timeout=15000)
    page.mouse.move(2, 2)
    page.wait_for_timeout(100)
    return True


def goto_docs(page, base, slug, *, mode="webgl", logs=None, scenario=""):
    page.goto(f"{base}/docs/{slug}/", wait_until="load")
    wait_instance(page, mode=mode, reason="ready" if mode == "webgl" else None)


def goto_demo(page, base, *, mode="webgl"):
    page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
    dismiss_launch(page)
    wait_instance(page, mode=mode, reason="ready" if mode == "webgl" else None)


def attach_api(page):
    page.evaluate("async () => { window.__wfApi = await import('/dist/waterflow.min.js'); return true; }")


def js_install_drift(page, kind):
    page.evaluate(
        """(kind) => {
          const prev = window.__drift || {};
          window.__drift = Object.assign(prev, {
            kind,
            pool() { return document.querySelector('#page .wf-pool[data-water-kind="' + this.kind + '"]'); },
            el() { const p = this.pool(); return p ? p.querySelector('[data-water]') : null; },
            fill() {
              const p = this.pool();
              if (!p) return null;
              const v = getComputedStyle(p).getPropertyValue('--wf-fill');
              return v === '' ? null : parseFloat(v);
            },
            poolDbg() {
              const d = window.waterflow.debug();
              return Object.values(d.pools).find((p) => p.kind === this.kind) || null;
            },
            ctrl() {
              const d = window.waterflow.debug();
              return d.controls.find((c) => c.kind === this.kind) || null;
            },
            call(method, ...args) {
              const el = this.el();
              return window.waterflow[method](el, ...args);
            },
            callResult(method, ...args) {
              try {
                const el = this.el();
                return { ok: true, value: window.waterflow[method](el, ...args) };
              } catch (e) {
                return { ok: false, error: String((e && e.message) || e) };
              }
            },
          });
          return true;
        }""",
        kind,
    )


def wait_fill(page, kind, target, tol=0.04, timeout=5000):
    try:
        page.wait_for_function(
            """(arg) => {
              const p = document.querySelector('#page .wf-pool[data-water-kind="' + arg.kind + '"]');
              if (!p) return false;
              const v = parseFloat(getComputedStyle(p).getPropertyValue('--wf-fill'));
              return Number.isFinite(v) && Math.abs(v - arg.target) <= arg.tol;
            }""",
            arg={"kind": kind, "target": target, "tol": tol},
            timeout=timeout,
        )
        return True
    except Exception:
        return False


def wait_pool_fill(page, kind, target, tol=0.04, timeout=5000):
    try:
        page.wait_for_function(
            """(arg) => {
              const d = window.waterflow.debug();
              const p = Object.values(d.pools).find((x) => x.kind === arg.kind);
              return !!p && Math.abs(p.fill - arg.target) <= arg.tol;
            }""",
            arg={"kind": kind, "target": target, "tol": tol},
            timeout=timeout,
        )
        return True
    except Exception:
        return False


def materialize_demo_bands(page, timeout=8000):
    """Scroll every lazy demo band into view so its pool mounts, then wait for all bands."""
    ids = page.evaluate(
        "() => Array.from(document.querySelectorAll('#page [data-water-band]')).map((b) => b.id).filter(Boolean)"
    )
    for bid in ids:
        page.evaluate("(id) => { const b = document.getElementById(id); if (b) b.scrollIntoView({ block: 'center' }); }", bid)
        page.wait_for_timeout(45)
    try:
        page.wait_for_function(
            "() => document.querySelectorAll('#page [data-lazy]').length === 0 && document.querySelectorAll('#page [data-water-defer]').length === 0",
            timeout=timeout,
        )
    except Exception:
        pass
    page.wait_for_timeout(200)
    return page.evaluate("() => document.querySelectorAll('#page .wf-pool').length")


def expected_field_fill_js(page, selector, text):
    return page.evaluate(
        """({ sel, text }) => {
          const el = document.querySelector(sel);
          if (!el) return null;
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
        {"sel": selector, "text": text},
    )


# --- component pages: mount, destroy/restore, state, interaction -------------


def mount_snapshot(page, kind):
    return page.evaluate(
        """(kind) => {
          const root = document.querySelector('#page');
          const pools = root ? Array.from(root.querySelectorAll('.wf-pool')).filter((p) => p.getAttribute('data-water-kind') === kind) : [];
          const pool = pools[0] || null;
          const out = { count: pools.length, canvasCount: document.querySelectorAll('.wf-canvas').length,
                        rootCanvasCount: root ? root.querySelectorAll('.wf-canvas').length : 0,
                        chromeCanvasCount: Array.from(document.querySelectorAll('.wf-canvas')).filter((c) => !root || !root.contains(c)).length };
          if (!pool) return out;
          const cs = getComputedStyle(pool);
          const r = pool.getBoundingClientRect();
          const surface = pool.querySelector('.wf-css-surface');
          const el = pool.querySelector('[data-water]');
          const layers = Array.from(pool.querySelectorAll('.wf-css-surface, .wf-css-fill, .wf-thumb, .wf-switch__thumb, .wf-tab-indicator, .wf-radio-indicator, .wf-check__mark'));
          const badLayers = layers.filter((l) => l.getAttribute('aria-hidden') !== 'true' || (l.tabIndex !== undefined && l.tabIndex >= 0)).length;
          // Generated pool parts (number step buttons, search clear/meta, the
          // colour hex field, the file-drop card, range thumbs) carry
          // data-water-ui so the snapshot skips them and always use a wf- class;
          // only authored readouts (no wf- class) count as mistakenly mounted.
          const readoutsMounted = Array.from(root.querySelectorAll('[data-water-ui]')).filter((x) => {
            if (!x.closest('.wf-pool') || x.classList.contains('wf-pool')) return false;
            return !Array.from(x.classList).some((c) => c.startsWith('wf-'));
          }).length;
          let name = '';
          let tag = el ? el.tagName : null;
          if (el) {
            name = (el.getAttribute('aria-label') || '').trim();
            if (!name) {
              const lb = el.getAttribute('aria-labelledby');
              if (lb) name = lb.split(/\\s+/).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim();
            }
            if (!name && el.id) { const lab = document.querySelector('label[for="' + el.id + '"]'); if (lab) name = lab.textContent.trim(); }
            if (!name && el.labels && el.labels.length) name = el.labels[0].textContent.trim();
            if (!name) name = (el.textContent || '').trim();
          }
          const d = window.waterflow.debug();
          const ctrl = d.controls.find((c) => c.kind === kind) || null;
          const pdbg = Object.values(d.pools).find((p) => p.kind === kind) || null;
          return {
            ...out,
            classes: pool.className,
            attrs: {
              pool: pool.hasAttribute('data-water-pool'), ui: pool.hasAttribute('data-water-ui'),
              kind: pool.getAttribute('data-water-kind'), mode: pool.getAttribute('data-water-mode'),
              state: pool.getAttribute('data-water-state'),
            },
            surface: surface ? {
              cls: surface.className, hidden: surface.getAttribute('aria-hidden'),
              display: getComputedStyle(surface).display,
            } : null,
            tag,
            controlInside: !!(el && el.closest('.wf-pool') === pool),
            controlId: el ? el.id || null : null,
            role: el ? el.getAttribute('role') : null,
            live: el ? (el.getAttribute('aria-live') || el.getAttribute('role')) : null,
            name,
            layers: layers.length, badLayers,
            readoutsMounted,
            rect: { width: r.width, height: r.height },
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            debug: {
              mode: d.mode, reason: d.reason,
              ctrl: ctrl ? { keys: ['id', 'name', 'kind', 'state'].every((k) => k in ctrl), id: ctrl.id, kind: ctrl.kind } : null,
              pool: pdbg ? { kind: pdbg.kind, fill: pdbg.fill, grid: pdbg.grid } : null,
            },
            poolZ: cs.zIndex,
          };
        }""",
        kind,
    )


def run_mount(rec: Recorder, b: str, page, slug: str, kind: str, num: str):
    g = f"{b}.mount"
    s = mount_snapshot(page, kind)
    pre = f"{slug}: "
    if kind == "accordion":
        rec.eq(g, pre + "live sample mounts one pool per header (three pools)", s.get("count"), 3)
    elif kind == "time":
        rec.eq(g, pre + "live sample mounts two pools (24h default + 12h option)", s.get("count"), 2)
    else:
        rec.eq(g, pre + "live sample mounts one pool", s.get("count"), 1)
    if not s.get("count"):
        return
    rec.check(g, pre + "pool classes include wf-pool + kind", "wf-pool" in (s.get("classes") or "") and f"wf-pool--{kind}" in (s.get("classes") or ""),
              s.get("classes"), f"wf-pool wf-pool--{kind}")
    rec.eq(g, pre + "pool data attributes", (s["attrs"]["pool"], s["attrs"]["ui"], s["attrs"]["kind"], s["attrs"]["mode"]),
           (True, True, kind, "webgl"))
    surf = s.get("surface") or {}
    rec.check(g, pre + "CSS surface present, aria-hidden and hidden in WebGL mode",
              "wf-css-surface" in (surf.get("cls") or "") and f"wf-css-surface--{kind}" in (surf.get("cls") or "")
              and surf.get("hidden") == "true" and surf.get("display") == "none",
              surf, {"cls": f"wf-css-surface wf-css-surface--{kind}", "hidden": "true", "display": "none"})
    rec.check(g, pre + "real control stays inside the pool", s.get("controlInside") is True and s.get("tag") == AXE_EXPECTED_TAGS.get(kind),
              {"tag": s.get("tag"), "inside": s.get("controlInside")}, {"tag": AXE_EXPECTED_TAGS.get(kind), "inside": True})
    if kind in INTERACTIVE_KINDS:
        rec.check(g, pre + "control has an accessible name", bool(s.get("name")), s.get("name"), "non-empty accessible name")
        rec.check(g, pre + "audited hit area is at least 44px in both dimensions",
                  s["rect"]["width"] >= 43.5 and s["rect"]["height"] >= 43.5, s["rect"], "width,height >= 44")
    rec.check(g, pre + "generated layers are aria-hidden and not focusable", s.get("badLayers") == 0 and s.get("layers", 0) >= 1,
              {"layers": s.get("layers"), "bad": s.get("badLayers")}, "all decorative layers aria-hidden")
    rec.eq(g, pre + "data-water-ui readouts are not mounted as pools", s.get("readoutsMounted"), 0)
    rec.eq(g, pre + "exactly one shared canvas in the root", s.get("rootCanvasCount"), 1)
    rec.check(g, pre + "one canvas per instance in the document (page root + breadcrumb + search = 3)",
              s.get("canvasCount") == 3 and s.get("chromeCanvasCount") == 2,
              {"canvases": s.get("canvasCount"), "chrome": s.get("chromeCanvasCount")}, {"canvases": 3, "chrome": 2})
    dbg = s.get("debug") or {}
    rec.check(g, pre + "debug() exposes the control entry", bool(dbg.get("ctrl") and dbg["ctrl"]["keys"]), dbg.get("ctrl"), "control entry with id/name/kind/state")
    rec.check(g, pre + "debug() exposes the pool entry", bool(dbg.get("pool") and dbg["pool"]["kind"] == kind), dbg.get("pool"), kind)
    rec.check(g, pre + "no horizontal page overflow at 390px", (s.get("overflow") or 0) <= 1, s.get("overflow"), "<= 1")


def run_destroy_restore(rec: Recorder, b: str, page, slug: str, kind: str):
    g = f"{b}.destroy"
    pre = f"{slug}: "
    res = page.evaluate(
        """async () => {
          const html = await (await fetch(location.href)).text();
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const authored = doc.querySelector('#page');
          const live = document.querySelector('#page');
          function signature(el) {
            if (!el) return null;
            const walk = (n) => {
              if (n.nodeType === 3) {
                const t = n.nodeValue.replace(/\\s+/g, ' ').trim();
                return t ? ['#text', t] : null;
              }
              if (n.nodeType !== 1) return null;
              // demo/demo.js (the page script, not the library) keeps aria-valuetext
              // on slider/progress/meter and data-water-on on the switch readout in
              // sync; ignore those page-owned attributes on both sides. The same
              // page script rewrites the text of the authored
              // <output class="kit-card__readout"> elements on waterflow:state
              // (e.g. the rain layer's visibility pause), so compare those readouts
              // by element/attributes and non-empty text rather than exact wording.
              const pageOwned = new Set(['aria-valuetext', 'data-water-on']);
              const attrs = Array.from(n.attributes).filter((a) => !pageOwned.has(a.name)).map((a) => [a.name, a.value]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
              const kids = (n.classList && n.classList.contains('kit-card__readout'))
                ? ['#readout', (n.textContent || '').trim() ? 'text' : '']
                : Array.from(n.childNodes).map(walk).filter(Boolean);
              return [n.tagName, attrs, kids];
            };
            return JSON.stringify(walk(el));
          }
          const before = signature(authored);
          const beforeMounted = document.querySelectorAll('#page .wf-pool').length;
          window.waterflow.destroy();
          const dbg = window.waterflow.debug();
          const count = (sel) => document.querySelectorAll(sel).length;
          return {
            beforeMounted,
            afterPools: count('#page .wf-pool'),
            afterCanvas: count('.wf-canvas'),
            afterAnnouncer: count('.wf-announcer'),
            afterRootCanvas: count('#page .wf-canvas'),
            afterRootAnnouncer: count('#page .wf-announcer'),
            afterPortals: count('.wf-pool--selectmenu'),
            afterDrops: count('.wf-toast-drops, .wf-water-drops'),
            destroyed: dbg.destroyed,
            poolsAfter: Object.keys(dbg.pools || {}).length,
            controlsAfter: (dbg.controls || []).length,
            authored: before,
            after: signature(live),
          };
        }"""
    )
    rec.check(g, pre + "mount happened before destroy", res.get("beforeMounted", 0) >= 1, res.get("beforeMounted"), ">= 1")
    rec.check(g, pre + "destroy removes page wrappers, root canvas, root announcer, portals and drops (two docs chrome instances remain)",
              res.get("afterPools") == 0 and res.get("afterRootCanvas") == 0 and res.get("afterRootAnnouncer") == 0
              and res.get("afterCanvas") == 2 and res.get("afterAnnouncer") == 2
              and res.get("afterPortals") == 0 and res.get("afterDrops") == 0,
              {k: res.get(k) for k in ("afterPools", "afterCanvas", "afterAnnouncer", "afterRootCanvas", "afterRootAnnouncer", "afterPortals", "afterDrops")},
              {"afterPools": 0, "afterCanvas": 2, "afterAnnouncer": 2, "afterRootCanvas": 0, "afterRootAnnouncer": 0, "afterPortals": 0, "afterDrops": 0})
    rec.check(g, pre + "destroy marks instance destroyed and clears controls/pools",
              res.get("destroyed") is True and res.get("poolsAfter") == 0 and res.get("controlsAfter") == 0,
              {"destroyed": res.get("destroyed"), "pools": res.get("poolsAfter"), "controls": res.get("controlsAfter")},
              {"destroyed": True, "pools": 0, "controls": 0})
    same = res.get("authored") == res.get("after")
    detail = None
    if not same:
        a, c = res.get("authored") or "", res.get("after") or ""
        i = next((k for k in range(min(len(a), len(c))) if a[k] != c[k]), min(len(a), len(c)))
        detail = f"authored …{a[max(0, i - 60):i + 120]}… | after …{c[max(0, i - 60):i + 120]}…"
    rec.check(g, pre + "destroy restores the authored DOM exactly", same, "identical" if same else "differs", "identical", detail=detail)

    # Re-init on the same page and continue with state/interaction checks.
    page.evaluate(
        """async () => {
          if (!window.__wfApi) window.__wfApi = await import('/dist/waterflow.min.js');
          window.waterflow = window.__wfApi.init({ root: '#page' });
          window.__driftReInit = window.waterflow;
          return true;
        }"""
    )
    wait_instance(page, mode="webgl", reason="ready")
    rec.check(g, pre + "re-init succeeds with one canvas in #page, 3 in the document and >= 1 pool",
              page.evaluate("() => document.querySelectorAll('#page .wf-canvas').length === 1 && document.querySelectorAll('.wf-canvas').length === 3 && document.querySelectorAll('#page .wf-pool').length >= 1"),
              page.evaluate("() => ({ rootCanvases: document.querySelectorAll('#page .wf-canvas').length, canvases: document.querySelectorAll('.wf-canvas').length, pools: document.querySelectorAll('#page .wf-pool').length })"),
              {"rootCanvases": 1, "canvases": 3, "pools": ">= 1"})


def state_initial(rec: Recorder, g, pre, page, kind):
    d = page.evaluate("() => ({ fill: __drift.fill(), pool: __drift.poolDbg(), ctrl: __drift.ctrl(), state: (__drift.pool() || {}).getAttribute('data-water-state') })")
    return d


def run_state(rec: Recorder, b: str, page, slug: str, kind: str):
    g = f"{b}.state"
    pre = f"{slug}: "
    js_install_drift(page, kind)

    def ctl():
        return page.evaluate("() => __drift.ctrl()")

    def pf():
        return page.evaluate("() => (__drift.poolDbg() || {}).fill")

    if kind == "button":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "idle fill is 0", init["pool"]["fill"] if init["pool"] else None, 0.0, 0.02)
        rec.eq(g, pre + "idle state", init["ctrl"]["state"], "idle")
        r = page.evaluate("() => __drift.callResult('setState', 'loading')")
        rec.check(g, pre + "setState('loading') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'loading' && c.progress > 0.08; }", timeout=4000)
        rec.check(g, pre + "loading progress advances", True, page.evaluate("() => __drift.ctrl().progress"), "> 0.08")
        bad = page.evaluate("() => __drift.callResult('setState', 'bogus')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""),
                  bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'success')")
        rec.check(g, pre + "setState('success') accepted", r["ok"], r, {"ok": True})
        page.wait_for_timeout(140)
        pools = page.evaluate("() => Object.values(window.waterflow.debug().pools).map((p) => ({ kind: p.kind, spillTime: p.spillTime }))")
        spill_kinds = sorted({p["kind"] for p in pools if p["spillTime"] >= 0})
        rec.check(g, pre + "only Button sets spillTime (spill shader is Button-only)", all(k == "button" for k in spill_kinds),
                  spill_kinds, "subset of ['button']")
        rec.eq(g, pre + "success state", (ctl() or {}).get("state"), "success")
        page.evaluate("() => __drift.callResult('setState', 'idle')")
    elif kind == "slider":
        bad = page.evaluate("() => __drift.callResult('setState', 50)")
        rec.check(g, pre + "setState throws (slider owns native value)", (not bad["ok"]) and "slider has no state" in bad.get("error", ""),
                  bad.get("error"), "slider has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate(
            """() => { const el = __drift.el(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              set.call(el, '80'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; }"""
        )
        page.wait_for_function("() => { const p = __drift.pool(); return Math.abs(parseFloat(getComputedStyle(p).getPropertyValue('--p')) - 0.8) < 0.03; }", timeout=3000)
        p = page.evaluate("() => parseFloat(getComputedStyle(__drift.pool()).getPropertyValue('--p'))")
        rec.close(g, pre + "--p tracks the native value", p, 0.8, 0.03)
        rec.close(g, pre + "slider has no fill", pf(), 0.0, 0.01)
    elif kind == "switch":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "off fill is .20", init["fill"], 0.20, 0.02)
        page.evaluate("() => { window.__drift.ev = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.ev.push(e.detail)); __drift.el().click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'on'; }", timeout=3000)
        rec.check(g, pre + "native click toggles on", wait_fill(page, kind, 0.94, 0.03), page.evaluate("() => __drift.fill()"), 0.94)
        rec.eq(g, pre + "aria state on the control", page.evaluate("() => __drift.el().getAttribute('data-water-state')"), "on")
        ev = page.evaluate("() => window.__drift.ev.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state event fires with checked", bool(ev and ev.get("state") == "on" and ev.get("checked") is True), ev, {"state": "on", "checked": True})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "setState(false) returns to .20", wait_fill(page, kind, 0.20, 0.03), page.evaluate("() => __drift.fill()"), 0.20)
        bad = page.evaluate("() => __drift.callResult('setState', 'yes')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "checkbox":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "off fill is .20", init["fill"], 0.20, 0.02)
        r = page.evaluate("() => __drift.callResult('setState', 'mixed')")
        rec.check(g, pre + "setState('mixed') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "mixed fill is .50", wait_fill(page, kind, 0.50, 0.03), page.evaluate("() => __drift.fill()"), 0.50)
        rec.eq(g, pre + "mixed state", (ctl() or {}).get("state"), "mixed")
        r = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "setState(true) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "on fill is .94", wait_fill(page, kind, 0.94, 0.03), page.evaluate("() => __drift.fill()"), 0.94)
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', false)")
    elif kind == "disclosure":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .30", init["fill"], 0.30, 0.02)
        page.evaluate("() => __drift.el().click()")
        page.wait_for_function("() => __drift.el().getAttribute('aria-expanded') === 'true'", timeout=3000)
        rec.check(g, pre + "open fill is .96", wait_fill(page, kind, 0.96, 0.03), page.evaluate("() => __drift.fill()"), 0.96)
        rec.eq(g, pre + "aria-expanded true", page.evaluate("() => __drift.el().getAttribute('aria-expanded')"), "true")
        r = page.evaluate("() => __drift.callResult('setState', 'closed')")
        rec.check(g, pre + "setState('closed') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "closed fill returns to .30", wait_fill(page, kind, 0.30, 0.03), page.evaluate("() => __drift.fill()"), 0.30)
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "field":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "empty fill is .24", init["fill"], 0.24, 0.03)
        text = "Tide note"
        sel = '#page .wf-pool[data-water-kind="field"] > [data-water]'
        expected = expected_field_fill_js(page, sel, text)
        r = page.evaluate("(t) => __drift.callResult('setState', t)", text)
        rec.check(g, pre + "setState(text) accepted", r["ok"], r, {"ok": True})
        got = page.evaluate("() => window.waterflow.getState(__drift.el())")
        rec.eq(g, pre + "getState returns the text", got, text)
        rec.check(g, pre + "fill follows the measured-text formula", wait_fill(page, kind, expected, 0.035),
                  page.evaluate("() => __drift.fill()"), expected)
        page.evaluate("() => { __drift.el().setAttribute('aria-invalid', 'true'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'invalid'; }", timeout=3000)
        rec.eq(g, pre + "aria-invalid -> invalid state", (ctl() or {}).get("state"), "invalid")
        page.evaluate("() => { __drift.el().removeAttribute('aria-invalid'); return true; }")
        bad = page.evaluate("() => __drift.callResult('setState', 42)")
        rec.check(g, pre + "non-string setState throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "tabs":
        c0 = ctl()
        n = c0["tabs"]
        target = 2 % n if n > 2 else (1 % n)
        r = page.evaluate("(i) => __drift.callResult('setState', i)", target)
        rec.check(g, pre + "setState(index) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("(i) => { const c = __drift.ctrl(); return c && c.selectedIndex === i; }", arg=target, timeout=3000)
        rec.eq(g, pre + "selected index follows setState", (ctl() or {}).get("selectedIndex"), target)
        rec.close(g, pre + "tabs pool fill stays 0", pf(), 0.0, 0.01)
        bad = page.evaluate("() => __drift.callResult('setState', 99)")
        rec.check(g, pre + "invalid tab target throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "radios":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .62", init["fill"], 0.62, 0.02)
        values = page.evaluate("() => Array.from(__drift.el().querySelectorAll('input[type=radio]')).map((i) => i.value)")
        first = (ctl() or {}).get("selectedValue")
        other = next((v for v in values if v != first), None)
        if other is not None:
            r = page.evaluate("(v) => __drift.callResult('setState', v)", other)
            rec.check(g, pre + "setState(value) accepted", r["ok"], r, {"ok": True})
            page.wait_for_function("(v) => { const c = __drift.ctrl(); return c && c.selectedValue === v; }", arg=other, timeout=3000)
            rec.eq(g, pre + "selected value changes", (ctl() or {}).get("selectedValue"), other)
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "progress":
        r = page.evaluate("() => __drift.callResult('setState', 75)")
        rec.check(g, pre + "setState(75) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && Math.abs(c.percent - 0.75) < 0.01; }", timeout=3000)
        rec.check(g, pre + "fill follows 75/100", wait_fill(page, kind, 0.75, 0.03), page.evaluate("() => __drift.fill()"), 0.75)
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) -> indeterminate", r["ok"] and (ctl() or {}).get("indeterminate") is True,
                  (ctl() or {}).get("indeterminate"), True)
        page.evaluate("() => __drift.callResult('setState', 0)")
        bad = page.evaluate("() => __drift.callResult('setState', 'x')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "meter":
        r = page.evaluate("() => __drift.callResult('setState', 80)")
        rec.check(g, pre + "setState(80) accepted", r["ok"], r, {"ok": True})
        c = ctl() or {}
        expected_pct = c.get("percent")
        rec.check(g, pre + "fill follows the meter percent", wait_fill(page, kind, expected_pct, 0.03),
                  page.evaluate("() => __drift.fill()"), expected_pct)
        rec.check(g, pre + "zone is one of optimum/suboptimum/poor", c.get("zone") in ("optimum", "suboptimum", "poor"), c.get("zone"), "zone enum")
        bad = page.evaluate("() => __drift.callResult('setState', 'x')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "select":
        c = ctl() or {}
        n = c.get("options") or 0
        target = 2 if n > 2 else max(0, n - 1)
        r = page.evaluate("(i) => __drift.callResult('setState', i)", target)
        rec.check(g, pre + "setState(index) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("(i) => { const c = __drift.ctrl(); return c && c.selectedIndex === i; }", arg=target, timeout=3000)
        expected = 0.55 if n == 1 else 0.28 + 0.62 * target / (n - 1)
        rec.check(g, pre + "fill follows .28 + .62*index/(n-1)", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), expected)
        bad = page.evaluate("() => __drift.callResult('setState', { nope: true })")
        rec.check(g, pre + "invalid target throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "toggle":
        c = ctl() or {}
        total = c.get("options") or 0
        vals = page.evaluate("() => Array.from(__drift.el().querySelectorAll('button[aria-pressed]')).map((b) => b.getAttribute('data-value') || b.value || b.id || b.textContent.trim())")
        chosen = vals[:2] if total >= 2 else vals[:1]
        r = page.evaluate("(v) => __drift.callResult('setState', v)", chosen)
        rec.check(g, pre + "setState(values) accepted", r["ok"], r, {"ok": True})
        expected = 0.26 + 0.68 * len(chosen) / total if total else None
        rec.check(g, pre + "fill follows .26 + .68*count/total", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), expected)
        rec.eq(g, pre + "pressed count", (ctl() or {}).get("count"), len(chosen))
        page.evaluate("() => __drift.callResult('setState', [])")
    elif kind == "textarea":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "empty fill is .20", init["fill"], 0.20, 0.03)
        rec.eq(g, pre + "empty state", init["ctrl"]["state"], "empty")
        page.evaluate("() => { window.__drift.tfEv = []; __drift.el().addEventListener('waterflow:input', (e) => window.__drift.tfEv.push(e.detail)); return true; }")
        text = "Dawn flood clears the lower reef. Watch the 06:40 swell from the jetty."
        r = page.evaluate("(t) => __drift.callResult('setState', t)", text)
        rec.check(g, pre + "setState(text) accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "getState returns the text", page.evaluate("() => window.waterflow.getState(__drift.el())"), text)
        c = ctl() or {}
        vis = c.get("visibleRows") or 4
        wrapped = c.get("wrappedLines") or 0
        expected = 0.20 + 0.72 * min(1.0, wrapped / vis)
        rec.check(g, pre + "fill follows .20 + .72*wrappedLines/rows", wait_fill(page, kind, expected, 0.035),
                  page.evaluate("() => __drift.fill()"), expected)
        ev = page.evaluate("() => window.__drift.tfEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:input carries value/length/percent/lines",
                  bool(ev and ev.get("length") == len(text) and "percent" in ev and "lines" in ev), ev,
                  {"length": len(text), "lines": ">= 1"})
        page.evaluate("() => { __drift.el().setAttribute('aria-invalid', 'true'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'invalid'; }", timeout=3000)
        rec.eq(g, pre + "aria-invalid -> invalid state", (ctl() or {}).get("state"), "invalid")
        page.evaluate("() => { __drift.el().removeAttribute('aria-invalid'); return true; }")
        bad = page.evaluate("() => __drift.callResult('setState', 42)")
        rec.check(g, pre + "non-string setState throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "menu":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .34", init["fill"], 0.34, 0.03)
        rec.eq(g, pre + "closed state", init["ctrl"]["state"], "closed")
        page.evaluate("() => { window.__drift.mEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.mEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        rec.check(g, pre + "setState('open') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=3000)
        rec.check(g, pre + "open fill is .88", wait_fill(page, kind, 0.88, 0.03), page.evaluate("() => __drift.fill()"), 0.88)
        rec.eq(g, pre + "aria-expanded follows open", page.evaluate("() => __drift.el().getAttribute('aria-expanded')"), "true")
        ev = page.evaluate("() => window.__drift.mEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state open carries open/source",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "api"), ev,
                  {"state": "open", "source": "api"})
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-menu')", timeout=3000)
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "closed fill returns to .34", wait_fill(page, kind, 0.34, 0.03), page.evaluate("() => __drift.fill()"), 0.34)
        rec.eq(g, pre + "getState returns boolean", page.evaluate("() => window.waterflow.getState(__drift.el())"), False)
        bad = page.evaluate("() => __drift.callResult('setState', 'sideways')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "dialog":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .42", init["fill"], 0.42, 0.03)
        rec.eq(g, pre + "closed state", init["ctrl"]["state"], "closed")
        page.evaluate("() => { window.__drift.dEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.dEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        rec.check(g, pre + "setState('open') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=3000)
        rec.check(g, pre + "open fill is .90", wait_fill(page, kind, 0.90, 0.03), page.evaluate("() => __drift.fill()"), 0.90)
        rec.check(g, pre + "native dialog is open (showModal)",
                  page.evaluate("() => { const dlg = document.querySelector('#page dialog[data-water-dialog]'); return !!(dlg && dlg.open); }"), True, True)
        rec.eq(g, pre + "aria-expanded follows open", page.evaluate("() => __drift.el().getAttribute('aria-expanded')"), "true")
        ev = page.evaluate("() => window.__drift.dEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state open carries open/source", bool(ev and ev.get("state") == "open" and ev.get("source") == "api"), ev, {"state": "open", "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 'closed')")
        rec.check(g, pre + "setState('closed') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.check(g, pre + "closed fill returns to .42", wait_fill(page, kind, 0.42, 0.03), page.evaluate("() => __drift.fill()"), 0.42)
        rec.check(g, pre + "native dialog is closed",
                  page.evaluate("() => { const dlg = document.querySelector('#page dialog[data-water-dialog]'); return !(dlg && dlg.open); }"), True, True)
        bad = page.evaluate("() => __drift.callResult('setState', 'ajar')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "tooltip":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "trigger fill is .48", init["fill"], 0.48, 0.03)
        rec.eq(g, pre + "hidden state", init["ctrl"]["state"], "hidden")
        r = page.evaluate("() => __drift.callResult('setState', 'shown')")
        rec.check(g, pre + "setState('shown') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=3000)
        rec.eq(g, pre + "getState returns shown", page.evaluate("() => window.waterflow.getState(__drift.el())"), "shown")
        rec.check(g, pre + "trigger fill stays .48", wait_fill(page, kind, 0.48, 0.03), page.evaluate("() => __drift.fill()"), 0.48)
        rec.check(g, pre + "bubble exists in the body with role=tooltip",
                  page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[role=\"tooltip\"]'); return !!(b && b.hasAttribute('data-water-open')); }"), True, True)
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=3000)
        rec.eq(g, pre + "getState returns hidden", page.evaluate("() => window.waterflow.getState(__drift.el())"), "hidden")
        bad = page.evaluate("() => __drift.callResult('setState', 'peek')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "badge":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "initial high fill is .84", init["fill"], 0.84, 0.03)
        rec.eq(g, pre + "initial state reads level", init["ctrl"]["state"], "high")
        page.evaluate("() => { window.__drift.bEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.bEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'low')")
        rec.check(g, pre + "setState('low') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "low fill is .32", wait_fill(page, kind, 0.32, 0.03), page.evaluate("() => __drift.fill()"), 0.32)
        rec.eq(g, pre + "getState returns level", page.evaluate("() => window.waterflow.getState(__drift.el())"), "low")
        ev = page.evaluate("() => window.__drift.bEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries level/percent",
                  bool(ev and ev.get("level") == "low" and abs((ev.get("percent") or 0) - 0.32) < 0.01), ev,
                  {"level": "low", "percent": 0.32})
        page.evaluate("() => __drift.callResult('setState', 'mid')")
        rec.check(g, pre + "mid fill is .56", wait_fill(page, kind, 0.56, 0.03), page.evaluate("() => __drift.fill()"), 0.56)
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "invalid level throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', 'high')")
    elif kind == "card":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .44", init["fill"], 0.44, 0.03)
        rec.eq(g, pre + "state is ready", init["ctrl"]["state"], "ready")
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)",
                  (not bad["ok"]) and "card has no state" in bad.get("error", ""), bad.get("error"), "card has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "card has no state" in bad.get("error", ""), bad.get("error"), "card has no state")
    elif kind == "table":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .34", init["fill"], 0.34, 0.03)
        rec.eq(g, pre + "starts ready", init["ctrl"]["state"], "ready")
        page.evaluate("() => { window.__drift.sortEv = []; __drift.el().addEventListener('waterflow:sort', (e) => window.__drift.sortEv.push(e.detail)); return true; }")
        page.evaluate("() => { __drift.el().querySelector('button[data-water-sort]').click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'sorted'; }", timeout=3000)
        c = ctl() or {}
        rec.check(g, pre + "first sort is ascending", c.get("sortDirection") == "ascending", c.get("sortDirection"), "ascending")
        rec.eq(g, pre + "aria-sort on the sorted th", page.evaluate("() => !!__drift.el().querySelector('th[aria-sort=\"ascending\"]')"), True)
        ev = page.evaluate("() => window.__drift.sortEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:sort detail has column/index/direction/rows",
                  bool(ev and "column" in ev and isinstance(ev.get("index"), int) and ev.get("direction") == "ascending" and ev.get("rows", 0) >= 2), ev,
                  {"direction": "ascending"})
        page.evaluate("() => { __drift.el().querySelector('button[data-water-sort]').click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.sortDirection === 'descending'; }", timeout=3000)
        rec.eq(g, pre + "second click is descending", page.evaluate("() => __drift.ctrl().sortDirection"), "descending")
        bad = page.evaluate("() => __drift.callResult('setState', 'sorted')")
        rec.check(g, pre + "setState throws (no state)",
                  (not bad["ok"]) and "table has no state" in bad.get("error", ""), bad.get("error"), "table has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "table has no state" in bad.get("error", ""), bad.get("error"), "table has no state")
    elif kind == "combobox":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "empty fill is .24", init["fill"], 0.24, 0.03)
        rec.eq(g, pre + "empty state", init["ctrl"]["state"], "empty")
        rec.check(g, pre + "mounted input removed its native list attribute",
                  page.evaluate("() => !__drift.el().hasAttribute('list')"), page.evaluate("() => __drift.el().getAttribute('list')"), None)
        text = "Reef Point"
        r = page.evaluate("(t) => __drift.callResult('setState', t)", text)
        rec.check(g, pre + "setState(text) accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "getState returns the text", page.evaluate("() => window.waterflow.getState(__drift.el())"), text)
        expected = expected_field_fill_js(page, '#page .wf-pool[data-water-kind="combobox"] > [data-water]', text)
        rec.check(g, pre + "fill follows the measured-text formula", wait_fill(page, kind, expected, 0.035),
                  page.evaluate("() => __drift.fill()"), expected)
        page.evaluate("() => { __drift.el().setAttribute('aria-invalid', 'true'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'invalid'; }", timeout=3000)
        rec.eq(g, pre + "aria-invalid -> invalid state", (ctl() or {}).get("state"), "invalid")
        page.evaluate("() => { __drift.el().removeAttribute('aria-invalid'); return true; }")
        bad = page.evaluate("() => __drift.callResult('setState', 42)")
        rec.check(g, pre + "non-string setState throws", not bad["ok"], bad.get("error"), "throws")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "toast":
        r = page.evaluate("() => __drift.callResult('showToast', 'Drift check tide note', { duration: 0 })")
        rec.check(g, pre + "showToast accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=4000)
        rec.check(g, pre + "shown fill reaches 1", wait_pool_fill(page, kind, 1.0, 0.04), pf(), 1.0)
        r = page.evaluate("() => __drift.callResult('setState', 'hidden')")
        rec.check(g, pre + "setState('hidden') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=4000)
        rec.check(g, pre + "hidden fill returns to 0", wait_pool_fill(page, kind, 0.0, 0.03), pf(), 0.0)
        bad = page.evaluate("() => __drift.callResult('setState', 'bogus')")
        rec.check(g, pre + "invalid state throws", not bad["ok"], bad.get("error"), "throws")
    elif kind == "rating":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "selected fill is .784", init["fill"], 0.784, 0.02)
        rec.eq(g, pre + "initial state is selected", init["ctrl"]["state"], "selected")
        rec.eq(g, pre + "initial value is 4", init["ctrl"]["value"], 4)
        rec.eq(g, pre + "pool reports data-water-rating=5", page.evaluate("() => __drift.pool().getAttribute('data-water-rating')"), "5")
        rec.eq(g, pre + "labels up to the checked one carry data-water-on",
               page.evaluate("() => __drift.el().querySelectorAll('label[data-water-on]').length"), 4)
        page.evaluate(
            """() => {
              window.__drift.rEv = []; window.__drift.rEvIn = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.rEv.push(e.detail));
              __drift.el().addEventListener('waterflow:input', (e) => window.__drift.rEvIn.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', 2)")
        rec.check(g, pre + "setState(2) accepted", r["ok"], r, {"ok": True})
        expected = 0.16 + 0.78 * 2 / 5
        rec.check(g, pre + "fill follows .16 + .78*value/max", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        rec.eq(g, pre + "value follows setState", (ctl() or {}).get("value"), 2)
        rec.eq(g, pre + "getState returns the value", page.evaluate("() => window.waterflow.getState(__drift.el())"), 2)
        ev = page.evaluate("() => window.__drift.rEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports selected with value/index/max/percent",
                  bool(ev and ev.get("state") == "selected" and ev.get("value") == 2 and ev.get("index") == 1
                       and ev.get("max") == 5 and abs((ev.get("percent") or 0) - expected) < 0.01), ev,
                  {"state": "selected", "value": 2, "index": 1, "max": 5, "percent": round(expected, 3)})
        evi = page.evaluate("() => window.__drift.rEvIn.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:input carries value/index/max/percent",
                  bool(evi and evi.get("value") == 2 and evi.get("index") == 1 and evi.get("max") == 5), evi,
                  {"value": 2, "index": 1, "max": 5})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "invalid state throws Waterflow.setState",
                  (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "cleared fill returns to .16", wait_fill(page, kind, 0.16, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.16)
        rec.eq(g, pre + "cleared state is empty", (ctl() or {}).get("state"), "empty")
        rec.eq(g, pre + "getState returns null when cleared", page.evaluate("() => window.waterflow.getState(__drift.el())"), None)
        evc = page.evaluate("() => window.__drift.rEv.slice(-1)[0] || null")
        rec.check(g, pre + "clearing event reports state cleared and value null",
                  bool(evc and evc.get("state") == "cleared" and evc.get("value") is None), evc,
                  {"state": "cleared", "value": None})
        r = page.evaluate("() => __drift.callResult('setState', 4)")
        rec.check(g, pre + "restoring setState(4) accepted", r["ok"] and wait_fill(page, kind, 0.784, 0.03), r, {"ok": True})
    elif kind == "tag":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "initial fill is .476", init["fill"], 0.476, 0.02)
        rec.eq(g, pre + "initial state is filled", init["ctrl"]["state"], "filled")
        rec.eq(g, pre + "initial tags are reef and lagoon", init["ctrl"]["tags"], ["reef", "lagoon"])
        rec.eq(g, pre + "initial chips and remove buttons",
               page.evaluate("() => [__drift.el().querySelectorAll('.wf-tags__chip').length, __drift.el().querySelectorAll('button.wf-tags__remove').length]"), [2, 2])
        rec.eq(g, pre + "hidden inputs mirror the tags under the authored name",
               page.evaluate("() => Array.from(__drift.el().querySelectorAll('input.wf-tags__value')).map((i) => i.name + ':' + i.value)"),
               ["reef-tags:reef", "reef-tags:lagoon"])
        page.evaluate(
            """() => {
              window.__drift.tEv = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.tEv.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', 'reef, kelp, sand')")
        rec.check(g, pre + "setState('reef, kelp, sand') accepted", r["ok"], r, {"ok": True})
        expected = 0.18 + 0.74 * 3 / 5
        rec.check(g, pre + "fill follows .18 + .74*min(count/5, 1)", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        rec.eq(g, pre + "count follows setState", (ctl() or {}).get("count"), 3)
        rec.eq(g, pre + "getState returns the tag array", page.evaluate("() => window.waterflow.getState(__drift.el())"), ["reef", "kelp", "sand"])
        rec.eq(g, pre + "chips, remove buttons and hidden inputs match the 3 tags",
               page.evaluate("() => [__drift.el().querySelectorAll('.wf-tags__chip').length, __drift.el().querySelectorAll('button.wf-tags__remove').length, __drift.el().querySelectorAll('input.wf-tags__value').length]"),
               [3, 3, 3])
        ev = page.evaluate("() => window.__drift.tEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports updated with tags/count/percent/source",
                  bool(ev and ev.get("state") == "updated" and ev.get("tags") == ["reef", "kelp", "sand"] and ev.get("count") == 3
                       and ev.get("source") == "api" and abs((ev.get("percent") or 0) - expected) < 0.01), ev,
                  {"state": "updated", "count": 3, "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 42)")
        rec.check(g, pre + "number setState throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""),
                  bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', ['alpha', 42])")
        rec.check(g, pre + "non-string array entry throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""),
                  bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "cleared fill is .18", wait_fill(page, kind, 0.18, 0.03), page.evaluate("() => __drift.fill()"), 0.18)
        rec.eq(g, pre + "cleared state is empty", (ctl() or {}).get("state"), "empty")
        evc = page.evaluate("() => window.__drift.tEv.slice(-1)[0] || null")
        rec.check(g, pre + "clearing event reports state cleared with zero tags",
                  bool(evc and evc.get("state") == "cleared" and evc.get("count") == 0 and evc.get("tags") == []), evc,
                  {"state": "cleared", "count": 0})
        r = page.evaluate("() => __drift.callResult('setState', 'reef, lagoon')")
        rec.check(g, pre + "restoring setState('reef, lagoon') accepted", r["ok"] and wait_fill(page, kind, 0.476, 0.03), r, {"ok": True})
    elif kind == "password":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "empty fill is .16", init["fill"], 0.16, 0.02)
        rec.eq(g, pre + "empty state", init["ctrl"]["state"], "empty")
        rec.eq(g, pre + "empty strength", init["ctrl"]["strength"], "empty")
        rec.eq(g, pre + "pool data-water-strength is empty", page.evaluate("() => __drift.pool().getAttribute('data-water-strength')"), "empty")
        rec.eq(g, pre + "status speaks strength in words",
               page.evaluate("() => { const s = __drift.pool().querySelector('.wf-password__status'); return s ? s.textContent : null; }"),
               "Password strength: empty.")
        rec.check(g, pre + "status id is referenced by aria-describedby",
                  page.evaluate("() => { const s = __drift.pool().querySelector('.wf-password__status'); const ids = (__drift.el().getAttribute('aria-describedby') || '').split(/\\s+/); return !!(s && s.id && ids.includes(s.id)); }"),
                  True, True)
        page.evaluate(
            """() => {
              window.__drift.pwEv = []; window.__drift.pwEvIn = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.pwEv.push(e.detail));
              __drift.el().addEventListener('waterflow:input', (e) => window.__drift.pwEvIn.push(e.detail));
              return true;
            }"""
        )
        secret = "Tidewater7!"
        r = page.evaluate("(v) => __drift.callResult('setState', v)", secret)
        rec.check(g, pre + "setState(secret) accepted", r["ok"], {"ok": r["ok"]}, {"ok": True})
        rec.check(g, pre + "strong fill is .92", wait_fill(page, kind, 0.92, 0.03), page.evaluate("() => __drift.fill()"), 0.92)
        c = ctl() or {}
        rec.check(g, pre + "strong strength, score 4 and one drop per character",
                  (c.get("state"), c.get("strength"), c.get("score"), c.get("drops")) == ("strong", "strong", 4, len(secret)),
                  {"state": c.get("state"), "strength": c.get("strength"), "score": c.get("score"), "drops": c.get("drops")},
                  {"state": "strong", "strength": "strong", "score": 4, "drops": len(secret)})
        rec.check(g, pre + "getState returns the native value",
                  page.evaluate("(v) => window.waterflow.getState(__drift.el()) === v", secret), True, True)
        rec.eq(g, pre + "overlay draws one drop per character",
               page.evaluate("() => __drift.pool().querySelectorAll('.wf-password__drop').length"), len(secret))
        rec.eq(g, pre + "three strength segments light up",
               page.evaluate("() => __drift.pool().querySelectorAll('.wf-password__segment[data-water-on]').length"), 3)
        rec.eq(g, pre + "status speaks the strong word",
               page.evaluate("() => __drift.pool().querySelector('.wf-password__status').textContent"), "Password strength: strong.")
        overlay = page.evaluate(
            """() => {
              const o = __drift.pool().querySelector('.wf-password__drops');
              if (!o) return null;
              return { ariaHidden: o.getAttribute('aria-hidden'), pe: getComputedStyle(o).pointerEvents,
                       dotMask: /[•●◦*]/.test(o.textContent),
                       dropText: Array.from(o.querySelectorAll('.wf-password__drop')).every((d) => d.textContent === ''),
                       color: getComputedStyle(__drift.el()).color };
            }"""
        )
        rec.check(g, pre + "overlay is aria-hidden, click-through and carries no dot/asterisk mask",
                  bool(overlay and overlay["ariaHidden"] == "true" and overlay["pe"] == "none"
                       and overlay["dotMask"] is False and overlay["dropText"]), overlay,
                  {"ariaHidden": "true", "pe": "none", "dotMask": False, "dropText": True})
        rec.check(g, pre + "native input text colour is transparent (drops are the mask)",
                  bool(overlay and overlay["color"] in ("rgba(0, 0, 0, 0)", "transparent")),
                  overlay.get("color") if overlay else None, "rgba(0, 0, 0, 0)")
        evs = page.evaluate(
            """() => {
              const last = (a) => a.slice(-1)[0] || null;
              const s = last(window.__drift.pwEv), i = last(window.__drift.pwEvIn);
              return {
                state: s ? { keys: Object.keys(s).sort(), state: s.state, strength: s.strength, score: s.score, percent: s.percent, source: s.source } : null,
                input: i ? { keys: Object.keys(i).sort(), length: i.length, strength: i.strength, score: i.score, percent: i.percent } : null,
              };
            }"""
        )
        rec.check(g, pre + "waterflow:input carries only length/strength/score/percent",
                  bool(evs["input"] and evs["input"]["keys"] == ["length", "percent", "score", "strength"]
                       and evs["input"]["length"] == len(secret) and evs["input"]["strength"] == "strong"), evs["input"],
                  {"keys": ["length", "percent", "score", "strength"], "length": len(secret), "strength": "strong"})
        rec.check(g, pre + "waterflow:state carries only state/strength/score/percent/source",
                  bool(evs["state"] and evs["state"]["keys"] == ["percent", "score", "source", "state", "strength"]
                       and evs["state"]["state"] == "strong" and evs["state"]["source"] == "api"), evs["state"],
                  {"keys": ["percent", "score", "source", "state", "strength"], "state": "strong", "source": "api"})
        leak = page.evaluate(
            """(v) => {
              const attrs = [];
              for (const node of document.querySelectorAll('*')) for (const a of Array.from(node.attributes || [])) attrs.push(a.name + '=' + a.value);
              let dbg = '';
              try { dbg = JSON.stringify(window.waterflow.debug()); } catch (e) {}
              const live = Array.from(document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).map((n) => n.textContent).join(' ');
              const ev = JSON.stringify({ state: window.__drift.pwEv, input: window.__drift.pwEvIn });
              return {
                text: (document.body.innerText || '').includes(v), attrs: attrs.some((x) => x.includes(v)),
                html: document.documentElement.innerHTML.includes(v), live: live.includes(v),
                dbg: dbg.includes(v), ev: ev.includes(v),
              };
            }""",
            secret,
        )
        rec.check(g, pre + "password value never reaches DOM text, attributes, live regions, debug() or events",
                  not any(leak.values()), leak, {k: False for k in ("text", "attrs", "html", "live", "dbg", "ev")})
        r = page.evaluate("() => __drift.callResult('setState', 'tide')")
        rec.check(g, pre + "weak setState accepted and fill is .36", r["ok"] and wait_fill(page, kind, 0.36, 0.03),
                  {"ok": r["ok"], "fill": page.evaluate("() => __drift.fill()")}, {"ok": True, "fill": 0.36})
        c = ctl() or {}
        rec.check(g, pre + "weak strength with 4 drops", (c.get("strength"), c.get("drops"), c.get("score")) == ("weak", 4, 0),
                  {"strength": c.get("strength"), "drops": c.get("drops"), "score": c.get("score")}, {"strength": "weak", "drops": 4, "score": 0})
        r = page.evaluate("() => __drift.callResult('setState', 'Tidewater')")
        rec.check(g, pre + "fair setState accepted and fill is .64", r["ok"] and wait_fill(page, kind, 0.64, 0.03),
                  {"ok": r["ok"], "fill": page.evaluate("() => __drift.fill()")}, {"ok": True, "fill": 0.64})
        c = ctl() or {}
        rec.check(g, pre + "fair strength with 9 drops", (c.get("strength"), c.get("drops"), c.get("score")) == ("fair", 9, 2),
                  {"strength": c.get("strength"), "drops": c.get("drops"), "score": c.get("score")}, {"strength": "fair", "drops": 9, "score": 2})
        bad = page.evaluate("() => __drift.callResult('setState', 42)")
        rec.check(g, pre + "non-string setState throws Waterflow.setState",
                  (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', '')")
        rec.check(g, pre + "clearing accepted and fill returns to .16", r["ok"] and wait_fill(page, kind, 0.16, 0.03),
                  {"ok": r["ok"], "fill": page.evaluate("() => __drift.fill()")}, {"ok": True, "fill": 0.16})
        rec.eq(g, pre + "clearing removes every drop and resets the status",
               page.evaluate("() => [__drift.pool().querySelectorAll('.wf-password__drop').length, __drift.pool().querySelector('.wf-password__status').textContent]"),
               [0, "Password strength: empty."])
    elif kind == "calendar":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "selected fill is .78", init["fill"], 0.78, 0.02)
        rec.eq(g, pre + "initial state is selected", init["ctrl"]["state"], "selected")
        rec.eq(g, pre + "initial value is 2026-12-18", init["ctrl"]["value"], "2026-12-18")
        rec.eq(g, pre + "initial view is December 2026",
               [init["ctrl"]["month"], init["ctrl"]["year"], init["ctrl"]["title"]], [12, 2026, "December 2026"])
        rec.eq(g, pre + "grid renders 42 day buttons as role=gridcell",
               page.evaluate("() => [__drift.el().querySelectorAll('.wf-calendar__day').length, __drift.el().querySelectorAll('[role=\"grid\"] [role=\"gridcell\"]').length]"), [42, 42])
        rec.eq(g, pre + "selected day is marked aria-selected",
               page.evaluate("() => { const b = __drift.el().querySelector('.wf-calendar__day[data-iso=\"2026-12-18\"]'); return b ? b.getAttribute('aria-selected') : null; }"), "true")
        rec.eq(g, pre + "today is marked aria-current=date",
               page.evaluate("() => { const b = __drift.el().querySelector('.wf-calendar__day[data-iso=\"2026-12-19\"]'); return b ? b.getAttribute('aria-current') : null; }"), "date")
        rec.check(g, pre + "out-of-range day is disabled with aria-disabled",
                  page.evaluate("() => { const b = __drift.el().querySelector('.wf-calendar__day[data-iso=\"2026-11-30\"]'); return !!(b && b.disabled && b.getAttribute('aria-disabled') === 'true'); }"), True, True)
        rec.eq(g, pre + "roving tabindex: only the active day is tabbable",
               page.evaluate("() => [__drift.el().querySelectorAll('.wf-calendar__day[tabindex=\"0\"]').length, __drift.el().querySelector('.wf-calendar__day[tabindex=\"0\"]').getAttribute('data-iso')]"),
               [1, "2026-12-18"])
        page.evaluate(
            """() => {
              window.__drift.calEv = []; window.__drift.calEvIn = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.calEv.push(e.detail));
              __drift.el().addEventListener('waterflow:input', (e) => window.__drift.calEvIn.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', '2027-01-05')")
        rec.check(g, pre + "setState('2027-01-05') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "selected fill stays .78", wait_fill(page, kind, 0.78, 0.03), page.evaluate("() => __drift.fill()"), 0.78)
        rec.eq(g, pre + "value and view follow setState",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.value, c.month, c.year, c.title]; }"), ["2027-01-05", 1, 2027, "January 2027"])
        rec.eq(g, pre + "January 5 is marked selected in the rendered grid",
               page.evaluate("() => { const b = __drift.el().querySelector('.wf-calendar__day[data-iso=\"2027-01-05\"]'); return b ? [b.getAttribute('aria-selected'), b.getAttribute('tabindex')] : null; }"),
               ["true", "0"])
        ev = page.evaluate("() => window.__drift.calEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports selected with value/month/year/source",
                  bool(ev and ev.get("state") == "selected" and ev.get("value") == "2027-01-05" and ev.get("month") == 1
                       and ev.get("year") == 2027 and ev.get("source") == "api" and abs((ev.get("percent") or 0) - 0.78) < 0.01), ev,
                  {"state": "selected", "value": "2027-01-05", "month": 1, "year": 2027, "source": "api"})
        evi = page.evaluate("() => window.__drift.calEvIn.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:input carries value/percent",
                  bool(evi and evi.get("value") == "2027-01-05" and abs((evi.get("percent") or 0) - 0.78) < 0.01), evi,
                  {"value": "2027-01-05", "percent": 0.78})
        rec.eq(g, pre + "getState returns the ISO date", page.evaluate("() => window.waterflow.getState(__drift.el())"), "2027-01-05")
        bad = page.evaluate("() => __drift.callResult('setState', '2027-05-01')")
        rec.check(g, pre + "out-of-range date throws", (not bad["ok"]) and "outside data-water-min/data-water-max" in bad.get("error", ""),
                  bad.get("error"), "outside data-water-min/data-water-max")
        bad = page.evaluate("() => __drift.callResult('setState', '18-12-2026')")
        rec.check(g, pre + "bad ISO format throws", (not bad["ok"]) and "ISO date string" in bad.get("error", ""),
                  bad.get("error"), "ISO date string")
        r = page.evaluate("() => __drift.callResult('setState', '')")
        rec.check(g, pre + "setState('') clears the selection", r["ok"] and wait_fill(page, kind, 0.30, 0.03),
                  {"ok": r["ok"], "fill": page.evaluate("() => __drift.fill()")}, {"ok": True, "fill": 0.30})
        rec.eq(g, pre + "cleared state is empty", (ctl() or {}).get("state"), "empty")
        rec.eq(g, pre + "getState returns an empty string when cleared", page.evaluate("() => window.waterflow.getState(__drift.el())"), "")
        r = page.evaluate("() => __drift.callResult('setState', '2026-12-18')")
        rec.check(g, pre + "restoring setState('2026-12-18') accepted",
                  r["ok"] and wait_fill(page, kind, 0.78, 0.03) and page.evaluate("() => { const c = __drift.ctrl(); return c.value === '2026-12-18' && c.month === 12 && c.year === 2026; }"),
                  {"ok": r["ok"], "fill": page.evaluate("() => __drift.fill()")}, {"ok": True, "fill": 0.78})
    elif kind == "breadcrumb":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .44", init["fill"], 0.44, 0.02)
        rec.eq(g, pre + "state is ready", init["ctrl"]["state"], "ready")
        rec.eq(g, pre + "trail items and current index", [init["ctrl"]["items"], init["ctrl"]["currentIndex"]], [3, 2])
        lens = page.evaluate(
            """() => {
              const p = __drift.pool(); const l = p.querySelector('.wf-breadcrumb__lens');
              if (!l) return null; const cs = getComputedStyle(p);
              return { ariaHidden: l.getAttribute('aria-hidden'), pe: getComputedStyle(l).pointerEvents,
                       x: cs.getPropertyValue('--wf-crumb-x').trim(), w: cs.getPropertyValue('--wf-crumb-w').trim() };
            }"""
        )
        lens_w = None
        if lens and lens["w"].endswith("px"):
            try:
                lens_w = float(lens["w"][:-2])
            except ValueError:
                lens_w = None
        rec.check(g, pre + "lens is aria-hidden, click-through and sized from --wf-crumb-x/--wf-crumb-w",
                  bool(lens and lens["ariaHidden"] == "true" and lens["pe"] == "none" and lens["x"].endswith("px")
                       and lens_w is not None and lens_w > 0), lens, {"ariaHidden": "true", "pe": "none", "w": "> 0px"})
        bad = page.evaluate("() => __drift.callResult('setState', 'any')")
        rec.check(g, pre + "setState throws (breadcrumb has no state)",
                  (not bad["ok"]) and "breadcrumb has no state" in bad.get("error", ""), bad.get("error"), "breadcrumb has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "breadcrumb has no state" in bad.get("error", ""), bad.get("error"), "breadcrumb has no state")
    elif kind == "pagination":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "initial fill is .315", init["fill"], 0.18 + 0.74 * 2 / 11, 0.02)
        rec.eq(g, pre + "state is ready", init["ctrl"]["state"], "ready")
        rec.eq(g, pre + "current page and total", [init["ctrl"]["current"], init["ctrl"]["total"]], [3, 12])
        rec.eq(g, pre + "visible window is [1, 2, 3, 4, 12] with one ellipsis", [init["ctrl"]["pages"], init["ctrl"]["ellipsis"]], [[1, 2, 3, 4, 12], 1])
        cur = page.evaluate(
            """() => {
              const li = __drift.el().querySelector('li[data-water-page="3"]'); const a = li ? li.querySelector('a') : null;
              return a ? { current: a.getAttribute('aria-current'), tabindex: a.getAttribute('tabindex'), href: a.getAttribute('href'), hidden: li.hasAttribute('hidden') } : null;
            }"""
        )
        rec.eq(g, pre + "current page link is marked and focusable", cur,
               {"current": "page", "tabindex": "0", "href": "?page=3", "hidden": False})
        rec.check(g, pre + "off-window page is hidden and links carry rewritten hrefs",
                  page.evaluate("() => { const li = __drift.el().querySelector('li[data-water-page=\"5\"]'); const a = li ? li.querySelector('a') : null; const li12 = __drift.el().querySelector('li[data-water-page=\"12\"] a'); return !!(li && li.hasAttribute('hidden') && a && li12 && li12.getAttribute('href') === '?page=12'); }"),
                  True, True)
        prev = page.evaluate(
            """() => { const a = __drift.el().querySelector('[data-water-page="prev"]'); return { href: a.getAttribute('href'), tabindex: a.getAttribute('tabindex'), disabled: a.getAttribute('aria-disabled') }; }"""
        )
        rec.eq(g, pre + "prev arrow targets page 2 and stays enabled", prev, {"href": "?page=2", "tabindex": "0", "disabled": None})
        rec.check(g, pre + "ellipsis gap is aria-hidden and generated",
                  page.evaluate("() => { const g = __drift.el().querySelector('.wf-pagination__gap'); return !!(g && g.getAttribute('aria-hidden') === 'true' && g.hasAttribute('data-water-ui') && g.querySelector('.wf-pagination__ellipsis')); }"),
                  True, True)
        page.evaluate(
            """() => {
              window.__drift.pgEv = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.pgEv.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', 6)")
        rec.check(g, pre + "setState(6) accepted", r["ok"], r, {"ok": True})
        expected = 0.18 + 0.74 * 5 / 11
        rec.check(g, pre + "fill follows .18 + .74*(current-1)/(total-1)", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        rec.eq(g, pre + "current follows setState", (ctl() or {}).get("current"), 6)
        rec.eq(g, pre + "getState returns the current page", page.evaluate("() => window.waterflow.getState(__drift.el())"), 6)
        rec.eq(g, pre + "window recentres on [1, 5, 6, 7, 12] with two ellipses",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.pages, c.ellipsis]; }"), [[1, 5, 6, 7, 12], 2])
        ev = page.evaluate("() => window.__drift.pgEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports selected with page/current/total/source",
                  bool(ev and ev.get("state") == "selected" and ev.get("page") == 6 and ev.get("current") == 6
                       and ev.get("total") == 12 and ev.get("source") == "api" and abs((ev.get("percent") or 0) - expected) < 0.01), ev,
                  {"state": "selected", "page": 6, "total": 12, "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "setState(0) throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 13)")
        rec.check(g, pre + "setState(total+1) throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 'x')")
        rec.check(g, pre + "non-numeric setState throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 3)")
        rec.check(g, pre + "restoring setState(3) accepted",
                  r["ok"] and wait_fill(page, kind, 0.18 + 0.74 * 2 / 11, 0.03), r, {"ok": True})
    elif kind == "stepper":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "initial fill is .55", init["fill"], 0.55, 0.02)
        c = init["ctrl"]
        rec.eq(g, pre + "initial step fields",
               [c["state"], c["current"], c["index"], c["step"], c["label"], c["completed"], c["total"]],
               ["ready", 2, 1, "rinse", "Rinse", 1, 3])
        steps = page.evaluate(
            """() => Array.from(__drift.el().querySelectorAll('[data-water-step]')).map((s) => ({ step: s.getAttribute('data-water-step'), state: s.getAttribute('data-water-state'), current: s.getAttribute('aria-current'), disabled: s.disabled }))"""
        )
        rec.eq(g, pre + "steps carry completed/current/upcoming states",
               [(s["step"], s["state"], s["current"], s["disabled"]) for s in steps],
               [("choose", "completed", None, False), ("rinse", "current", "step", False), ("dry", "upcoming", None, True)])
        panels = page.evaluate(
            """() => ['stepper-panel-choose', 'stepper-panel-rinse', 'stepper-panel-dry'].map((id) => { const p = document.getElementById(id); return p ? p.hasAttribute('hidden') : null; })"""
        )
        rec.eq(g, pre + "only the current step's panel is visible", panels, [True, False, True])
        page.evaluate(
            """() => {
              window.__drift.stEv = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.stEv.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', 1)")
        rec.check(g, pre + "setState(1) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "fill at step 1 is .20", wait_fill(page, kind, 0.20, 0.03), page.evaluate("() => __drift.fill()"), 0.20)
        c = ctl() or {}
        rec.eq(g, pre + "step 1 is current with step, label and completed count",
               [c.get("current"), c.get("step"), c.get("label"), c.get("completed")], [1, "choose", "Choose", 0])
        rec.eq(g, pre + "getState returns the one-based step", page.evaluate("() => window.waterflow.getState(__drift.el())"), 1)
        ev = page.evaluate("() => window.__drift.stEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries index/current/step/label/completed/total/source",
                  bool(ev and ev.get("state") == "selected" and ev.get("index") == 0 and ev.get("current") == 1
                       and ev.get("step") == "choose" and ev.get("label") == "Choose" and ev.get("completed") == 0
                       and ev.get("total") == 3 and ev.get("source") == "api" and abs((ev.get("percent") or -1) - 0.20) < 0.01), ev,
                  {"state": "selected", "index": 0, "current": 1, "step": "choose", "source": "api"})
        rec.eq(g, pre + "step 2 locks and step 1 panel is shown",
               page.evaluate("() => { const s = Array.from(__drift.el().querySelectorAll('[data-water-step]')); return { disabled: s.map((x) => x.disabled), chooseHidden: document.getElementById('stepper-panel-choose').hasAttribute('hidden'), rinseHidden: document.getElementById('stepper-panel-rinse').hasAttribute('hidden') }; }"),
               {"disabled": [False, True, True], "chooseHidden": False, "rinseHidden": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'unknown-step')")
        rec.check(g, pre + "unknown step throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "zero step throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'rinse')")
        rec.check(g, pre + "restoring setState('rinse') accepted", r["ok"] and wait_fill(page, kind, 0.55, 0.03), r, {"ok": True})
    elif kind == "tree":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .42", init["fill"], 0.42, 0.02)
        c = init["ctrl"]
        rec.eq(g, pre + "initial tree fields",
               [c["state"], c["selected"], c["selectedId"], c["selectedLabel"], c["selectedIndex"], c["visible"], c["total"], c["expanded"]],
               ["ready", "tide-pool", "tree-tide", "Tide pool", 1, 7, 8, 2])
        rec.eq(g, pre + "selected item is marked aria-selected and is the only tab stop",
               page.evaluate("() => { const t = document.getElementById('tree-tide'); return [t.getAttribute('aria-selected'), t.getAttribute('tabindex'), __drift.el().querySelectorAll('[role=\"treeitem\"][tabindex=\"0\"]').length]; }"),
               ["true", "0", 1])
        rec.eq(g, pre + "toggles are removed from the tab order",
               page.evaluate("() => Array.from(__drift.el().querySelectorAll('.wf-tree__toggle')).every((b) => b.getAttribute('tabindex') === '-1')"), True)
        rec.check(g, pre + "collapsed deep-channel hides its group with hidden",
                  page.evaluate("() => { const g = document.getElementById('tree-trench').closest('[role=\"group\"]'); return !!(g && g.hasAttribute('hidden')); }"), True, True)
        lens = page.evaluate("() => { const l = __drift.pool().querySelector('.wf-tree__lens'); return l ? { ariaHidden: l.getAttribute('aria-hidden'), pe: getComputedStyle(l).pointerEvents } : null; }")
        rec.check(g, pre + "lens is aria-hidden and click-through", bool(lens and lens["ariaHidden"] == "true" and lens["pe"] == "none"), lens, {"ariaHidden": "true", "pe": "none"})
        page.evaluate(
            """() => {
              window.__drift.trEv = []; window.__drift.trEvIn = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.trEv.push(e.detail));
              __drift.el().addEventListener('waterflow:input', (e) => window.__drift.trEvIn.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', 'sandbar')")
        rec.check(g, pre + "setState('sandbar') accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "sandbar becomes the selected item",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selected, c.selectedId, c.selectedLabel, c.selectedIndex, document.getElementById('tree-sandbar').getAttribute('aria-selected')]; }"),
               ["sandbar", "tree-sandbar", "Sandbar", 4, "true"])
        ev = page.evaluate("() => window.__drift.trEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports selected with value/id/label/source",
                  bool(ev and ev.get("state") == "selected" and ev.get("value") == "sandbar" and ev.get("id") == "tree-sandbar"
                       and ev.get("label") == "Sandbar" and ev.get("source") == "api" and ev.get("total") == 8), ev,
                  {"state": "selected", "value": "sandbar", "id": "tree-sandbar", "label": "Sandbar", "source": "api"})
        evi = page.evaluate("() => window.__drift.trEvIn.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:input carries value/id/label/source",
                  bool(evi and evi.get("value") == "sandbar" and evi.get("id") == "tree-sandbar" and evi.get("label") == "Sandbar" and evi.get("source") == "api"), evi,
                  {"value": "sandbar", "id": "tree-sandbar", "label": "Sandbar", "source": "api"})
        rec.eq(g, pre + "getState returns the selected value", page.evaluate("() => window.waterflow.getState(__drift.el())"), "sandbar")
        r = page.evaluate("() => __drift.callResult('setState', 'trench')")
        rec.check(g, pre + "setState('trench') expands its collapsed parent", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "deep-channel is expanded and trench is visible and selected",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selected, c.selectedId, c.visible, c.expanded, document.getElementById('tree-deep').getAttribute('aria-expanded'), document.getElementById('tree-deep').querySelector('[role=\"group\"]').hasAttribute('hidden')]; }"),
               ["trench", "tree-trench", 8, 3, "true", False])
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) clears the selection", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "cleared tree fields",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selected, c.selectedId, c.selectedLabel, c.selectedIndex, window.waterflow.getState(__drift.el())]; }"),
               [None, None, None, -1, None])
        evc = page.evaluate("() => window.__drift.trEv.slice(-1)[0] || null")
        rec.check(g, pre + "clearing event reports state cleared",
                  bool(evc and evc.get("state") == "cleared" and evc.get("value") is None), evc, {"state": "cleared", "value": None})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown tree item throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'tide-pool')")
        rec.check(g, pre + "restoring setState('tide-pool') accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "tide-pool is selected again",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selected, c.selectedId, document.getElementById('tree-tide').getAttribute('aria-selected')]; }"),
               ["tide-pool", "tree-tide", "true"])
    elif kind == "bottomtabs":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "resting fill is 0", init["fill"], 0.0, 0.02)
        rec.eq(g, pre + "state is selected", init["ctrl"]["state"], "selected")
        rec.eq(g, pre + "initial tab fields",
               [init["ctrl"]["selectedIndex"], init["ctrl"]["selectedId"], init["ctrl"]["href"], init["ctrl"]["tabs"]],
               [0, "guide", "/docs/", 4])
        rec.eq(g, pre + "nav exposes aria-orientation=horizontal",
               page.evaluate("() => __drift.el().getAttribute('aria-orientation')"), "horizontal")
        rec.eq(g, pre + "selected tab is marked and is the only tab stop",
               page.evaluate("() => { const t = __drift.el().querySelector('[data-water-tab=\"guide\"]'); return [t.getAttribute('aria-selected'), t.getAttribute('tabindex'), __drift.el().querySelectorAll('[role=\"tab\"][tabindex=\"0\"]').length]; }"),
               ["true", "0", 1])
        rec.check(g, pre + "the pool is fixed to the viewport",
                  page.evaluate("() => getComputedStyle(__drift.pool()).position"), "fixed", "fixed")
        lens = page.evaluate("() => { const l = __drift.pool().querySelector('.wf-bottomtabs__lens'); return l ? { ariaHidden: l.getAttribute('aria-hidden'), pe: getComputedStyle(l).pointerEvents } : null; }")
        rec.check(g, pre + "lens is aria-hidden and click-through", bool(lens and lens["ariaHidden"] == "true" and lens["pe"] == "none"), lens, {"ariaHidden": "true", "pe": "none"})
        page.evaluate(
            """() => {
              window.__drift.btEv = [];
              __drift.el().addEventListener('waterflow:state', (e) => window.__drift.btEv.push(e.detail));
              return true;
            }"""
        )
        url_before = page.url
        r = page.evaluate("() => __drift.callResult('setState', 1)")
        rec.check(g, pre + "setState(1) accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "api tab becomes selected",
               page.evaluate("() => { const c = __drift.ctrl(); const a = __drift.el().querySelector('[data-water-tab=\"api\"]'); const g = __drift.el().querySelector('[data-water-tab=\"guide\"]'); return [c.selectedIndex, c.selectedId, c.href, a.getAttribute('aria-selected'), a.getAttribute('tabindex'), g.getAttribute('aria-selected'), g.getAttribute('tabindex')]; }"),
               [1, "api", "/docs/api/", "true", "0", "false", "-1"])
        ev = page.evaluate("() => window.__drift.btEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports selected with index/tabId/href/total/percent/source",
                  bool(ev and ev.get("state") == "selected" and ev.get("index") == 1 and ev.get("tabId") == "api"
                       and ev.get("href") == "/docs/api/" and ev.get("total") == 4 and ev.get("percent") == 0 and ev.get("source") == "api"), ev,
                  {"state": "selected", "index": 1, "tabId": "api", "href": "/docs/api/", "total": 4, "percent": 0, "source": "api"})
        rec.eq(g, pre + "API setState does not navigate", page.url, url_before)
        r = page.evaluate("() => __drift.callResult('setState', 'themes')")
        rec.check(g, pre + "setState('themes') accepted", r["ok"] and (ctl() or {}).get("selectedIndex") == 2, r, {"ok": True})
        rec.eq(g, pre + "getState returns the zero-based active index", page.evaluate("() => window.waterflow.getState(__drift.el())"), 2)
        bad = page.evaluate("() => __drift.callResult('setState', 99)")
        rec.check(g, pre + "out-of-range index throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown tab id throws", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted", r["ok"] and (ctl() or {}).get("selectedIndex") == 0, r, {"ok": True})

    elif kind == "commandpalette":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .40", init["fill"], 0.40, 0.03)
        rec.eq(g, pre + "initial state is closed with five options", [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["total"], init["ctrl"]["active"]], ["closed", False, 5, 0])
        rec.eq(g, pre + "dialog is marked as the library dialog and stays closed",
               page.evaluate("() => { const d = document.getElementById('tide-palette'); return [d.hasAttribute('data-water-dialog'), d.open, d.getAttribute('aria-labelledby'), d.querySelector('.wf-palette__empty').hidden]; }"),
               [True, False, "tide-palette-heading", True])
        rec.eq(g, pre + "trigger and input expose dialog/combobox wiring",
               page.evaluate("() => { const t = document.getElementById('tide-palette-trigger'); const i = document.getElementById('tide-palette-input'); return [t.getAttribute('aria-haspopup'), t.getAttribute('aria-expanded'), t.getAttribute('aria-controls'), i.getAttribute('role'), i.getAttribute('aria-autocomplete'), i.getAttribute('aria-controls'), i.getAttribute('aria-activedescendant')]; }"),
               ["dialog", "false", "tide-palette", "combobox", "list", "tide-palette-list", "tide-palette-opt-1"])
        page.evaluate(
            """() => {
              window.__drift.palEv = [];
              window.__drift.palIn = [];
              const t = __drift.el();
              t.addEventListener('waterflow:state', (e) => window.__drift.palEv.push(e.detail));
              t.addEventListener('waterflow:input', (e) => window.__drift.palIn.push(e.detail));
              return true;
            }"""
        )
        r = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "setState(true) accepted", r["ok"], r, {"ok": True})
        rec.eq(g, pre + "open state: native dialog open, input focused, aria-expanded true, pool state open",
               page.evaluate("() => { const d = document.getElementById('tide-palette'); return [d.open, document.activeElement && document.activeElement.id, document.getElementById('tide-palette-trigger').getAttribute('aria-expanded'), __drift.pool().getAttribute('data-water-state'), __drift.ctrl().state]; }"),
               [True, "tide-palette-input", "true", "open", "open"])
        rec.check(g, pre + "open fill is .88", wait_pool_fill(page, kind, 0.88, 0.04), pf(), 0.88)
        ev = page.evaluate("() => window.__drift.palEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports open with source/results/total",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "api" and ev.get("results") == 5 and ev.get("total") == 5), ev,
                  {"state": "open", "open": True, "source": "api", "results": 5, "total": 5})
        page.evaluate("""() => { const i = document.getElementById('tide-palette-input'); i.value = 'api'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; }""")
        rec.eq(g, pre + "typing filters to the matching option",
               page.evaluate("() => { const d = document.getElementById('tide-palette'); return { shown: Array.from(d.querySelectorAll('.wf-palette__option')).filter((o) => !o.closest('li').hidden).map((o) => o.id), empty: d.querySelector('.wf-palette__empty').hidden, dbg: [__drift.ctrl().query, __drift.ctrl().results, __drift.ctrl().active] }; }"),
               {"shown": ["tide-palette-opt-4"], "empty": True, "dbg": ["api", 1, 3]})
        iev = page.evaluate("() => window.__drift.palIn.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:input reports query/results/total/active/activeId",
                  bool(iev and iev.get("query") == "api" and iev.get("results") == 1 and iev.get("total") == 5 and iev.get("active") == 3 and iev.get("activeId") == "tide-palette-opt-4"), iev,
                  {"query": "api", "results": 1, "total": 5, "active": 3, "activeId": "tide-palette-opt-4"})
        page.evaluate("""() => { const i = document.getElementById('tide-palette-input'); i.value = 'zzzz'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; }""")
        rec.eq(g, pre + "no match shows the empty message and clears the active option",
               page.evaluate("() => ({ empty: document.querySelector('#tide-palette .wf-palette__empty').hidden, active: __drift.ctrl().active, ad: document.getElementById('tide-palette-input').getAttribute('aria-activedescendant') })"),
               {"empty": False, "active": -1, "ad": None})
        page.evaluate("""() => { const i = document.getElementById('tide-palette-input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', false)")
        pal_after_close = page.evaluate("() => { const d = document.getElementById('tide-palette'); return [!d.open, document.activeElement && document.activeElement.id, __drift.ctrl().open]; }")
        rec.check(g, pre + "setState(false) closed the dialog and returned focus", r["ok"] and pal_after_close == [True, "tide-palette-trigger", False],
                  {"r_ok": r.get("ok"), "after": pal_after_close}, {"ok": True, "after": [True, "tide-palette-trigger", False]})
        rec.check(g, pre + "closed fill returns to .40", wait_pool_fill(page, kind, 0.40, 0.04), pf(), 0.40)
        ev = page.evaluate("() => window.__drift.palEv.slice(-1)[0] || null")
        rec.check(g, pre + "closed event carries source api", bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "api"), ev, {"state": "closed", "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 'maybe')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "toc":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "first section fill is .24", init["fill"], 0.24, 0.02)
        rec.eq(g, pre + "initial active section", [init["ctrl"]["state"], init["ctrl"]["active"], init["ctrl"]["total"], init["ctrl"]["activeId"], init["ctrl"]["activeLabel"]], ["active", 0, 4, "tide-toc-overview", "Overview"])
        lens = page.evaluate("() => { const l = __drift.pool().querySelector('.wf-toc__lens'); return l ? { hidden: l.getAttribute('aria-hidden'), pe: getComputedStyle(l).pointerEvents, ui: l.hasAttribute('data-water-ui') } : null; }")
        rec.check(g, pre + "lens is decorative, click-through and data-water-ui", bool(lens and lens["hidden"] == "true" and lens["pe"] == "none" and lens["ui"]), lens, {"hidden": "true", "pe": "none", "ui": True})
        rec.check(g, pre + "lens geometry variables are written on the pool",
                  page.evaluate("() => ['--wf-toc-x', '--wf-toc-y', '--wf-toc-w', '--wf-toc-h'].every((p) => __drift.pool().style.getPropertyValue(p).trim().endsWith('px'))"), True, True)
        rec.eq(g, pre + "only the active link carries aria-current",
               page.evaluate("() => Array.from(__drift.el().querySelectorAll('a')).map((a) => a.getAttribute('aria-current'))"),
               ["location", None, None, None])
        page.evaluate("""() => { window.__drift.tocEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.tocEv.push(e.detail)); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', 1)")
        rec.check(g, pre + "setState(1) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "fill steps to .44 for section 2", wait_pool_fill(page, kind, 0.44, 0.03), pf(), 0.44)
        rec.eq(g, pre + "second link becomes current and active id updates",
               page.evaluate("() => { const c = __drift.ctrl(); const a = __drift.el().querySelectorAll('a'); return [c.active, c.activeId, c.activeLabel, a[0].getAttribute('aria-current'), a[1].getAttribute('aria-current')]; }"),
               [1, "tide-toc-currents", "Currents", None, "location"])
        ev = page.evaluate("() => window.__drift.tocEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state reports active with index/id/label/href/total/percent/source",
                  bool(ev and ev.get("state") == "active" and ev.get("index") == 1 and ev.get("id") == "tide-toc-currents" and ev.get("label") == "Currents" and ev.get("href") == "#tide-toc-currents" and ev.get("total") == 4 and abs(ev.get("percent", 0) - 0.44) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "active", "index": 1, "id": "tide-toc-currents", "percent": 0.44, "source": "api"})
        rec.eq(g, pre + "getState returns the active index", page.evaluate("() => window.waterflow.getState(__drift.el())"), 1)
        r = page.evaluate("() => __drift.callResult('setState', 'Marks')")
        rec.check(g, pre + "setState by label accepts and reaches the last section", r["ok"] and wait_pool_fill(page, kind, 0.84, 0.03) and page.evaluate("() => [__drift.ctrl().active, __drift.ctrl().activeId]") == [3, "tide-toc-marks"], r, {"ok": True, "fill": 0.84})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown section throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 99)")
        rec.check(g, pre + "out-of-range index throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted", r["ok"] and wait_pool_fill(page, kind, 0.24, 0.03), r, {"ok": True})
    elif kind == "notifications":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .30", init["fill"], 0.30, 0.03)
        rec.eq(g, pre + "initial state closed with 2 unread of 3", [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["unread"], init["ctrl"]["total"]], ["closed", False, 2, 3])
        rec.eq(g, pre + "source list is hidden while mounted, badge shows 2 and bell exposes the count",
               page.evaluate("() => { const host = document.getElementById('tide-notifications'); const src = document.getElementById('tide-notif-source'); const bell = document.getElementById('tide-notif-bell'); const badge = bell.querySelector('.wf-notif__badge'); return [src.hidden, badge ? badge.textContent : null, badge ? badge.getAttribute('aria-hidden') : null, bell.getAttribute('aria-label'), bell.getAttribute('aria-haspopup'), bell.getAttribute('aria-expanded'), src.querySelectorAll('[data-water-notification]').length]; }"),
               [True, "2", "true", "Notifications, 2 unread", "dialog", "false", 3])
        page.evaluate("""() => { window.__drift.nfEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.nfEv.push(e.detail)); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "setState(true) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "open fill is .84", wait_pool_fill(page, kind, 0.84, 0.04), pf(), 0.84)
        portal = page.evaluate(
            """() => {
              const p = document.querySelector('body > .wf-notif-panel');
              if (!p) return null;
              const title = p.getAttribute('aria-labelledby');
              return {
                cls: p.className, role: p.getAttribute('role'), ui: p.hasAttribute('data-water-ui'),
                open: p.hasAttribute('data-water-open'), titleOk: !!(title && document.getElementById(title)),
                listRole: p.querySelector('.wf-notif__list') ? p.querySelector('.wf-notif__list').getAttribute('role') : null,
                rows: p.querySelectorAll('.wf-notif__item').length,
                status: !!(p.querySelector('.wf-notif__status') && p.querySelector('.wf-notif__status').getAttribute('role') === 'status'),
                focused: document.activeElement ? document.activeElement.className : null,
                badgeText: document.querySelector('#tide-notif-bell .wf-notif__badge').textContent,
                expanded: document.getElementById('tide-notif-bell').getAttribute('aria-expanded'),
                controlled: document.getElementById('tide-notif-bell').getAttribute('aria-controls') === p.id,
              };
            }"""
        )
        rec.check(g, pre + "body portal is an open dialog with list, 3 rows and status region",
                  bool(portal and "wf-pool--selectmenu" in portal["cls"] and portal["role"] == "dialog" and portal["ui"] and portal["open"] and portal["titleOk"] and portal["listRole"] == "list" and portal["rows"] == 3 and portal["status"]), portal,
                  {"role": "dialog", "rows": 3})
        rec.check(g, pre + "opening focuses the first enabled row button and syncs the bell",
                  bool(portal and portal["focused"] and "wf-notif__mark" in portal["focused"] and portal["badgeText"] == "2" and portal["expanded"] == "true" and portal["controlled"]), portal and {k: portal[k] for k in ("focused", "badgeText", "expanded", "controlled")}, "first mark button focused, expanded true")
        ev = page.evaluate("() => window.__drift.nfEv.slice(-1)[0] || null")
        rec.check(g, pre + "open event carries unread/total/source",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("unread") == 2 and ev.get("total") == 3 and ev.get("source") == "api"), ev,
                  {"state": "open", "open": True, "unread": 2, "total": 3, "source": "api"})
        page.locator('body > .wf-notif-panel .wf-notif__mark[data-water-id="note-tide"]').click()
        page.wait_for_function("() => __drift.ctrl().unread === 1", timeout=2500)
        rec.eq(g, pre + "mark read lowers unread, updates badge/aria-label and disables the button",
               page.evaluate("() => { const m = document.querySelector('body > .wf-notif-panel .wf-notif__mark[data-water-id=\"note-tide\"]'); return [__drift.ctrl().unread, document.querySelector('#tide-notif-bell .wf-notif__badge').textContent, document.getElementById('tide-notif-bell').getAttribute('aria-label'), m.disabled, m.textContent]; }"),
               [1, "1", "Notifications, 1 unread", True, "Read"])
        ev = page.evaluate("() => window.__drift.nfEv.slice(-1)[0] || null")
        rec.check(g, pre + "read event reports id and source button", bool(ev and ev.get("state") == "read" and ev.get("id") == "note-tide" and ev.get("unread") == 1 and ev.get("source") == "button"), ev, {"state": "read", "id": "note-tide", "source": "button"})
        page.locator('body > .wf-notif-panel .wf-notif__dismiss[data-water-id="note-wind"]').click()
        page.wait_for_function("() => __drift.ctrl().total === 2", timeout=2500)
        rec.eq(g, pre + "dismiss removes the item, clears the badge and updates total/unread",
               page.evaluate("() => ({ total: __drift.ctrl().total, unread: __drift.ctrl().unread, rows: document.querySelectorAll('body > .wf-notif-panel .wf-notif__item').length, badge: document.querySelector('#tide-notif-bell .wf-notif__badge').textContent, badgeHidden: document.querySelector('#tide-notif-bell .wf-notif__badge').hidden, label: document.getElementById('tide-notif-bell').getAttribute('aria-label'), sourceItems: document.getElementById('tide-notif-source').querySelectorAll('[data-water-notification]').length })"),
               {"total": 2, "unread": 0, "rows": 2, "badge": "", "badgeHidden": True, "label": "Notifications", "sourceItems": 3})
        ev = page.evaluate("() => window.__drift.nfEv.slice(-1)[0] || null")
        rec.check(g, pre + "dismissed event reports id and source button", bool(ev and ev.get("state") == "dismissed" and ev.get("id") == "note-wind" and ev.get("source") == "button"), ev, {"state": "dismissed", "id": "note-wind", "source": "button"})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) closes, returns focus to the bell and resets the fill", r["ok"] and page.evaluate("() => [!document.querySelector('body > .wf-notif-panel').hasAttribute('data-water-open'), document.activeElement && document.activeElement.id, __drift.ctrl().open, __drift.pool().getAttribute('data-water-state')]") == [True, "tide-notif-bell", False, "closed"] and wait_pool_fill(page, kind, 0.30, 0.04), r, {"ok": True, "fill": 0.30})
        bad = page.evaluate("() => __drift.callResult('setState', 'maybe')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "drawer":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .42", init["fill"], 0.42, 0.03)
        rec.eq(g, pre + "initial state closed, side right", [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["side"]], ["closed", False, "right"])
        rec.eq(g, pre + "dialog marker and trigger wiring",
               page.evaluate("() => { const d = document.getElementById('tide-drawer'); const t = document.getElementById('tide-drawer-trigger'); return [d.hasAttribute('data-water-dialog'), d.open, t.getAttribute('aria-haspopup'), t.getAttribute('aria-expanded'), t.getAttribute('aria-controls')]; }"),
               [True, False, "dialog", "false", "tide-drawer"])
        page.evaluate("""() => { window.__drift.drEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.drEv.push(e.detail)); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "setState(true) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "open fill is .90", wait_pool_fill(page, kind, 0.90, 0.04), pf(), 0.90)
        rec.eq(g, pre + "dialog is modal-open, aria-expanded true and focus is inside",
               page.evaluate("() => { const d = document.getElementById('tide-drawer'); return [d.open, document.getElementById('tide-drawer-trigger').getAttribute('aria-expanded'), d.contains(document.activeElement), __drift.pool().getAttribute('data-water-state'), getComputedStyle(d).getPropertyValue('--wf-w-base').trim().length > 0]; }"),
               [True, "true", True, "open", True])
        ev = page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null")
        rec.check(g, pre + "open event carries side and source", bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("side") == "right" and ev.get("source") == "api"), ev, {"state": "open", "side": "right", "source": "api"})
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        page.wait_for_timeout(120)
        rec.check(g, pre + "Escape closes the dialog, returns focus and reports source escape",
                  page.evaluate("() => { const d = document.getElementById('tide-drawer'); return [!d.open, document.activeElement && document.activeElement.id, __drift.pool().getAttribute('data-water-state')]; }") == [True, "tide-drawer-trigger", "closed"]
                  and wait_pool_fill(page, kind, 0.42, 0.04)
                  and (page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null") or {}).get("source") == "escape",
                  page.evaluate("() => ({ open: document.getElementById('tide-drawer').open, ev: window.__drift.drEv.slice(-1)[0] || null })"), {"source": "escape", "fill": 0.42})
        page.evaluate("() => __drift.callResult('setState', true)")
        page.wait_for_timeout(120)
        page.evaluate("() => { const d = document.getElementById('tide-drawer'); d.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.check(g, pre + "backdrop click closes with source backdrop",
                  (page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null") or {}).get("source") == "backdrop",
                  page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null"), {"source": "backdrop"})
        page.evaluate("() => __drift.callResult('setState', true)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=3000)
        page.wait_for_timeout(120)
        page.evaluate("() => { const b = document.querySelector('#tide-drawer [data-drawer-close]'); b.click(); }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.check(g, pre + "close button closes with source close-button and focus returns",
                  (page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null") or {}).get("source") == "close-button"
                  and page.evaluate("() => document.activeElement && document.activeElement.id") == "tide-drawer-trigger",
                  page.evaluate("() => window.__drift.drEv.slice(-1)[0] || null"), {"source": "close-button"})
        bad = page.evaluate("() => __drift.callResult('setState', 'maybe')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "popover":
        # The live sample sits partway down the component page; bring the
        # trigger into the viewport so the portalled panel can open fully
        # on-screen (the template places What it does above Live sample).
        page.evaluate("() => { const el = document.getElementById('tide-popover-trigger'); if (el) el.scrollIntoView({ block: 'center' }); }")
        page.wait_for_timeout(180)
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .38", init["fill"], 0.38, 0.03)
        rec.eq(g, pre + "initial state closed and panel hidden in place",
               [init["ctrl"]["state"], init["ctrl"]["open"], page.evaluate("() => { const p = document.getElementById('tide-popover-panel'); return [p.hidden, !!document.querySelector('body > .wf-popover'), document.getElementById('tide-popover-trigger').getAttribute('aria-expanded')]; }")],
               ["closed", False, [True, False, "false"]])
        page.evaluate("""() => { window.__drift.poEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.poEv.push(e.detail));
          const p = document.getElementById('tide-popover-panel'); window.__drift.poSite = { parent: p.parentElement, next: p.nextElementSibling }; return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "setState(true) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "open fill is .86", wait_pool_fill(page, kind, 0.86, 0.04), pf(), 0.86)
        port = page.evaluate(
            """() => {
              const p = document.querySelector('body > .wf-popover');
              const panel = document.getElementById('tide-popover-panel');
              const r = p ? p.getBoundingClientRect() : null;
              return p ? {
                cls: p.className, ui: p.hasAttribute('data-water-ui'), open: p.hasAttribute('data-water-open'),
                inPortal: p.contains(panel), panelHidden: panel.hidden,
                focus: document.activeElement ? (document.activeElement.getAttribute('href') || document.activeElement.tagName) : null,
                inside: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 0.5 && r.bottom <= window.innerHeight + 0.5,
                expanded: document.getElementById('tide-popover-trigger').getAttribute('aria-expanded'),
                state: __drift.pool().getAttribute('data-water-state'),
              } : null;
            }"""
        )
        rec.check(g, pre + "portal is open, themed, holds the panel and focuses its first link",
                  bool(port and "wf-pool--selectmenu" in port["cls"] and port["ui"] and port["open"] and port["inPortal"] and not port["panelHidden"] and port["focus"] == "#what-it-does" and port["inside"] and port["expanded"] == "true" and port["state"] == "open"), port,
                  {"open": True, "inPortal": True, "focus": "#what-it-does", "inside": True})
        ev = page.evaluate("() => window.__drift.poEv.slice(-1)[0] || null")
        rec.check(g, pre + "open event carries source api", bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "api"), ev, {"state": "open", "source": "api"})
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.eq(g, pre + "Escape closes, restores the panel to its original parent/next sibling and returns focus",
               page.evaluate("() => { const p = document.getElementById('tide-popover-panel'); return [p.parentElement === window.__drift.poSite.parent, p.nextElementSibling === window.__drift.poSite.next, p.hidden, document.activeElement && document.activeElement.id, __drift.ctrl().open, __drift.pool().getAttribute('data-water-state')]; }"),
               [True, True, True, "tide-popover-trigger", False, "closed"])
        rec.check(g, pre + "closed fill returns to .38 and event reports escape",
                  wait_pool_fill(page, kind, 0.38, 0.04) and (page.evaluate("() => window.__drift.poEv.slice(-1)[0] || null") or {}).get("source") == "escape",
                  page.evaluate("() => ({ fill: __drift.fill(), ev: window.__drift.poEv.slice(-1)[0] || null })"), {"source": "escape", "fill": 0.38})
        page.evaluate("() => __drift.callResult('setState', true)")
        page.wait_for_timeout(120)
        page.evaluate("() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.check(g, pre + "outside pointer closes with source outside",
                  (page.evaluate("() => window.__drift.poEv.slice(-1)[0] || null") or {}).get("source") == "outside"
                  and page.evaluate("() => { const p = document.getElementById('tide-popover-panel'); return p.parentElement === window.__drift.poSite.parent && p.hidden; }"),
                  page.evaluate("() => window.__drift.poEv.slice(-1)[0] || null"), {"source": "outside"})
        bad = page.evaluate("() => __drift.callResult('setState', 'maybe')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "alert":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "warning fill is .60", init["fill"], 0.60, 0.02)
        rec.eq(g, pre + "initial state warning, zone 2", [init["ctrl"]["state"], init["ctrl"]["level"], init["ctrl"]["dismissed"], init["ctrl"]["zone"]], ["warning", "warning", False, 2])
        rec.check(g, pre + "pool fill matches the warning level", wait_pool_fill(page, kind, 0.60, 0.03), pf(), 0.60)
        page.evaluate("""() => { window.__drift.alEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.alEv.push(e.detail)); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', 'error')")
        rec.check(g, pre + "setState('error') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "error fill is .68 and pool state is error", wait_pool_fill(page, kind, 0.68, 0.03) and page.evaluate("() => [__drift.ctrl().level, __drift.ctrl().zone, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]") == ["error", 3, "error", "error"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"level": "error", "zone": 3})
        ev = page.evaluate("() => window.__drift.alEv.slice(-1)[0] || null")
        rec.check(g, pre + "level event carries level/percent/source api", bool(ev and ev.get("state") == "error" and ev.get("level") == "error" and abs(ev.get("percent", 0) - 0.68) < 0.001 and ev.get("dismissed") is False and ev.get("source") == "api"), ev, {"state": "error", "percent": 0.68, "source": "api"})
        rec.eq(g, pre + "getState returns the level", page.evaluate("() => window.waterflow.getState(__drift.el())"), "error")
        page.locator("#tide-alert [data-water-dismiss]").click()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.dismissed === true; }", timeout=2500)
        rec.eq(g, pre + "dismiss hides the control and pool wrapper, zeroes the fill and reports dismissed",
               page.evaluate("() => { const el = __drift.el(); return [el.hidden, getComputedStyle(__drift.pool()).display, __drift.fill(), __drift.pool().getAttribute('data-water-state'), __drift.ctrl().state, __drift.ctrl().percent]; }"),
               [True, "none", 0, "dismissed", "dismissed", 0])
        ev = page.evaluate("() => window.__drift.alEv.slice(-1)[0] || null")
        rec.check(g, pre + "dismissed event reports level/percent 0/source dismiss", bool(ev and ev.get("state") == "dismissed" and ev.get("dismissed") is True and ev.get("level") == "error" and ev.get("percent") == 0 and ev.get("source") == "dismiss"), ev, {"state": "dismissed", "source": "dismiss"})
        rec.eq(g, pre + "getState keeps the last level while dismissed", page.evaluate("() => window.waterflow.getState(__drift.el())"), "error")
        r = page.evaluate("() => __drift.callResult('setState', 'success')")
        rec.check(g, pre + "setState('success') restores the banner at .54", r["ok"] and wait_pool_fill(page, kind, 0.54, 0.03) and page.evaluate("() => { const el = __drift.el(); return [el.hidden, __drift.ctrl().dismissed, __drift.ctrl().zone, getComputedStyle(__drift.pool()).display !== 'none']; }") == [False, False, 1, True],
                  r, {"ok": True, "fill": 0.54})
        ev = page.evaluate("() => window.__drift.alEv.slice(-1)[0] || null")
        rec.check(g, pre + "restore event reports success", bool(ev and ev.get("state") == "success" and ev.get("level") == "success" and ev.get("dismissed") is False), ev, {"state": "success"})
        page.evaluate("() => { __drift.el().setAttribute('data-water-level', 'info'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.level === 'info'; }", timeout=2500)
        rec.check(g, pre + "MutationObserver re-tints on data-water-level change to .46", wait_pool_fill(page, kind, 0.46, 0.03) and (page.evaluate("() => window.__drift.alEv.slice(-1)[0] || null") or {}).get("source") == "attribute",
                  page.evaluate("() => ({ fill: __drift.fill(), ev: window.__drift.alEv.slice(-1)[0] || null })"), {"fill": 0.46, "source": "attribute"})
        bad = page.evaluate("() => __drift.callResult('setState', 'bogus')")
        rec.check(g, pre + "invalid level throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'warning')")
        rec.check(g, pre + "restoring setState('warning') accepted", r["ok"] and wait_pool_fill(page, kind, 0.60, 0.03), r, {"ok": True})
    elif kind == "skeleton":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "loading fill is .40", init["fill"], 0.40, 0.02)
        rec.eq(g, pre + "initial state loading with 4 lines", [init["ctrl"]["state"], init["ctrl"]["busy"], init["ctrl"]["lines"], init["ctrl"]["percent"]], ["loading", True, 4, 0.40])
        rec.eq(g, pre + "generated blocks: decorative, data-water-ui, four bars with percent widths and stagger",
               page.evaluate("() => { const b = __drift.pool().querySelector('.wf-skeleton__blocks'); const lines = Array.from(b.querySelectorAll('.wf-skeleton__line')); return { hidden: b.hidden, ariaHidden: b.getAttribute('aria-hidden'), ui: b.hasAttribute('data-water-ui'), count: lines.length, widths: lines.map((l) => l.style.getPropertyValue('--wf-sk-w')), idx: lines.map((l) => l.style.getPropertyValue('--wf-sk-i')), display: getComputedStyle(b).display, busy: __drift.el().getAttribute('aria-busy') }; }"),
               {"hidden": False, "ariaHidden": "true", "ui": True, "count": 4, "widths": ["92%", "78%", "86%", "62%"], "idx": ["0", "1", "2", "3"], "display": "flex", "busy": "true"})
        page.evaluate("""() => { window.__drift.skEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.skEv.push(e.detail)); return true; }""")
        r = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState('ready') accepted and getState returns ready", r["ok"] and page.evaluate("() => window.waterflow.getState(__drift.el())") == "ready", r, {"ok": True})
        rec.eq(g, pre + "ready hides the blocks, flips aria-busy and pool state, keeps the .40 fill",
               page.evaluate("() => { const b = __drift.pool().querySelector('.wf-skeleton__blocks'); return [b.hidden, getComputedStyle(b).display, __drift.el().getAttribute('aria-busy'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.fill()]; }"),
               [True, "none", "false", "ready", "ready", 0.4])
        ev = page.evaluate("() => window.__drift.skEv.slice(-1)[0] || null")
        rec.check(g, pre + "ready event reports state/busy/lines/percent/source", bool(ev and ev.get("state") == "ready" and ev.get("busy") is False and ev.get("lines") == 4 and abs(ev.get("percent", 0) - 0.4) < 0.001 and ev.get("source") == "api"), ev, {"state": "ready", "busy": False, "lines": 4})
        r = page.evaluate("() => __drift.callResult('setState', 'loading')")
        rec.check(g, pre + "setState('loading') shows the bars again and marks busy", r["ok"] and page.evaluate("() => [!__drift.pool().querySelector('.wf-skeleton__blocks').hidden, __drift.el().getAttribute('aria-busy'), __drift.ctrl().state]") == [True, "true", "loading"], r, {"ok": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'idle')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "spinner":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "spinning fill is .56", init["fill"], 0.56, 0.02)
        rec.eq(g, pre + "initial state spinning", [init["ctrl"]["state"], init["ctrl"]["spinning"], init["ctrl"]["percent"]], ["spinning", True, 0.56])
        rec.eq(g, pre + "host keeps role=progressbar, name and ring decoration",
               page.evaluate("() => { const el = __drift.el(); const ring = el.querySelector('.wf-spinner__ring'); return [el.getAttribute('role'), el.getAttribute('aria-label'), ring ? ring.getAttribute('aria-hidden') : null, el.tabIndex, getComputedStyle(ring).display]; }"),
               ["progressbar", "Loading the tide table", "true", -1, "none"])
        rec.eq(g, pre + "pool is a 56×56 circular box", page.evaluate("() => { const r = __drift.pool().getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(__drift.pool()).borderRadius]; }"), [56, 56, "50%"])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (spinner has no state)", (not bad["ok"]) and "spinner has no state" in bad.get("error", ""), bad.get("error"), "spinner has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
    elif kind == "empty":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .24", init["fill"], 0.24, 0.02)
        rec.eq(g, pre + "state is ready on control and pool", [init["ctrl"]["state"], page.evaluate("() => __drift.pool().getAttribute('data-water-state')")], ["ready", "ready"])
        rec.eq(g, pre + "the action is a real link left untouched",
               page.evaluate("() => { const a = __drift.el().querySelector('a.wf-empty__action'); return a ? [a.getAttribute('href'), a.getAttribute('tabindex'), a.textContent.trim()] : null; }"),
               ["#live-sample", None, "Save a reading"])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (empty has no state)", (not bad["ok"]) and "empty state has no state" in bad.get("error", ""), bad.get("error"), "empty state has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", (not bad["ok"]) and "Waterflow.getState: empty state has no state" in bad.get("error", ""), bad.get("error"), "throws")
    elif kind == "avatar":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "online fill is .70", init["fill"], 0.70, 0.02)
        rec.eq(g, pre + "initial level online, zone 2", [init["ctrl"]["state"], init["ctrl"]["level"], init["ctrl"]["zone"], init["ctrl"]["percent"]], ["online", "online", 2, 0.70])
        page.evaluate("() => { window.__drift.avEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.avEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'away')")
        rec.check(g, pre + "setState('away') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "away fill is .48, zone 1, attributes mirrored", wait_fill(page, kind, 0.48, 0.03) and page.evaluate("() => [__drift.ctrl().level, __drift.ctrl().zone, __drift.el().getAttribute('data-water-level'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]") == ["away", 1, "away", "away", "away"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"level": "away", "zone": 1})
        ev = page.evaluate("() => window.__drift.avEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries state/level/percent/zone/source api", bool(ev and ev.get("state") == "away" and ev.get("level") == "away" and abs(ev.get("percent", 0) - 0.48) < 0.001 and ev.get("zone") == 1 and ev.get("source") == "api"), ev, {"state": "away", "percent": 0.48, "zone": 1, "source": "api"})
        rec.eq(g, pre + "getState returns the presence level", page.evaluate("() => window.waterflow.getState(__drift.el())"), "away")
        page.evaluate("() => { __drift.el().setAttribute('data-water-level', 'offline'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.level === 'offline'; }", timeout=2500)
        rec.check(g, pre + "MutationObserver re-tints offline to .28 with source attribute", wait_fill(page, kind, 0.28, 0.03) and (page.evaluate("() => window.__drift.avEv.slice(-1)[0] || null") or {}).get("source") == "attribute",
                  page.evaluate("() => ({ fill: __drift.fill(), ev: window.__drift.avEv.slice(-1)[0] || null })"), {"fill": 0.28, "source": "attribute"})
        bad = page.evaluate("() => __drift.callResult('setState', 'busy')")
        rec.check(g, pre + "invalid presence throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'online')")
        rec.check(g, pre + "restoring setState('online') accepted", r["ok"] and wait_fill(page, kind, 0.70, 0.03), r, {"ok": True})
    elif kind == "progressring":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "72/100 fill is .72", init["fill"], 0.72, 0.02)
        rec.eq(g, pre + "initial state filling with value/min/max/percent",
               [init["ctrl"]["state"], init["ctrl"]["value"], init["ctrl"]["min"], init["ctrl"]["max"], init["ctrl"]["percent"], init["ctrl"]["indeterminate"]],
               ["filling", 72, 0, 100, 0.72, False])
        rec.eq(g, pre + "native progress keeps semantics and gets a decorative centred label",
               page.evaluate("() => { const el = __drift.el(); const v = __drift.pool().querySelector('.wf-progressring__value'); return [el.tagName, el.getAttribute('aria-valuetext'), v ? v.textContent : null, v ? v.getAttribute('aria-hidden') : null, v ? v.hasAttribute('data-water-ui') : null]; }"),
               ["PROGRESS", "72%", "72%", "true", True])
        page.evaluate("() => { window.__drift.prEv = []; __drift.el().addEventListener('waterflow:progress', (e) => window.__drift.prEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 100)")
        rec.check(g, pre + "setState(100) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'full'; }", timeout=2500)
        rec.check(g, pre + "full fill is 1, state full and label 100%", wait_fill(page, kind, 1.0, 0.03) and page.evaluate("() => [__drift.ctrl().percent, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().getAttribute('aria-valuetext'), __drift.pool().querySelector('.wf-progressring__value').textContent]") == [1, "full", "full", "100%", "100%"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"fill": 1, "state": "full"})
        ev = page.evaluate("() => window.__drift.prEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:progress carries value/min/max/percent/indeterminate", bool(ev and ev.get("value") == 100 and ev.get("min") == 0 and ev.get("max") == 100 and abs(ev.get("percent", 0) - 1) < 0.001 and ev.get("indeterminate") is False), ev, {"value": 100, "min": 0, "max": 100, "percent": 1, "indeterminate": False})
        rec.eq(g, pre + "getState returns the numeric value", page.evaluate("() => window.waterflow.getState(__drift.el())"), 100)
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) -> indeterminate", r["ok"] and page.evaluate("() => [__drift.ctrl().indeterminate, __drift.ctrl().state, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-valuetext'), __drift.pool().querySelector('.wf-progressring__value').textContent, window.waterflow.getState(__drift.el())]") == [True, "indeterminate", "indeterminate", "Loading", "\u2026", None],
                  page.evaluate("() => ({ ctrl: __drift.ctrl(), text: __drift.el().getAttribute('aria-valuetext') })"), {"indeterminate": True, "state": "indeterminate"})
        ev = page.evaluate("() => window.__drift.prEv.slice(-1)[0] || null")
        rec.check(g, pre + "indeterminate event reports indeterminate true", bool(ev and ev.get("indeterminate") is True), ev, {"indeterminate": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 72)")
        rec.check(g, pre + "restoring setState(72) accepted", r["ok"] and wait_fill(page, kind, 0.72, 0.03), r, {"ok": True})
    elif kind == "datagrid":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .38", init["fill"], 0.38, 0.02)
        rec.eq(g, pre + "initial grid fields",
               [init["ctrl"]["state"], init["ctrl"]["rows"], init["ctrl"]["headers"], init["ctrl"]["selectedRows"], init["ctrl"]["count"], init["ctrl"]["activeRow"], init["ctrl"]["activeCol"], init["ctrl"]["sortColumn"], init["ctrl"]["sortDirection"]],
               ["ready", 4, 4, [], 0, 0, 0, None, None])
        rec.eq(g, pre + "host is a multiselectable grid inside a labelled focusable scroller",
               page.evaluate("() => { const t = __drift.el(); const s = __drift.pool().querySelector('.wf-datagrid__scroller'); return [t.getAttribute('role'), t.getAttribute('aria-multiselectable'), t.getAttribute('aria-rowcount'), t.getAttribute('aria-colcount'), s ? [s.getAttribute('role'), s.getAttribute('tabindex'), s.getAttribute('aria-label')] : null, t.querySelectorAll('td[tabindex=\"0\"]').length]; }"),
               ["grid", "true", "5", "4", ["region", "0", "Harbour gauge readings"], 1])
        page.evaluate("() => { window.__drift.dgSelEv = []; window.__drift.dgSortEv = []; __drift.el().addEventListener('waterflow:selection', (e) => window.__drift.dgSelEv.push(e.detail)); __drift.el().addEventListener('waterflow:sort', (e) => window.__drift.dgSortEv.push(e.detail)); return true; }")
        page.locator('#tide-grid tbody tr').first.locator('input[data-water-grid-select]').check()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.count === 1; }", timeout=2500)
        rec.eq(g, pre + "row checkbox selects that row and marks it aria-selected",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.state, c.selectedRows, c.count, __drift.el().querySelectorAll('tbody tr[aria-selected=\"true\"]').length, __drift.el().querySelector('thead input[data-water-grid-select]').indeterminate]; }"),
               ["selected", [0], 1, 1, True])
        ev = page.evaluate("() => window.__drift.dgSelEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:selection carries selected/count/all/some/source checkbox", bool(ev and ev.get("selected") == [0] and ev.get("count") == 1 and ev.get("all") is False and ev.get("some") is True and ev.get("source") == "checkbox"), ev, {"selected": [0], "count": 1, "all": False, "some": True, "source": "checkbox"})
        r = page.evaluate("() => __drift.callResult('setState', [1, 2])")
        rec.check(g, pre + "setState([1, 2]) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.count === 2; }", timeout=2500)
        rec.check(g, pre + "API selection sets rows 1 and 2 with source api", page.evaluate("() => { const c = __drift.ctrl(); return [c.selectedRows, document.querySelectorAll('#tide-grid tbody input[data-water-grid-select]:checked').length, window.waterflow.getState(__drift.el())]; }") == [[1, 2], 2, [1, 2]] and (page.evaluate("() => window.__drift.dgSelEv.slice(-1)[0] || null") or {}).get("source") == "api",
                  page.evaluate("() => window.__drift.dgSelEv.slice(-1)[0] || null"), {"selected": [1, 2], "source": "api"})
        page.locator('#tide-grid thead input[data-water-grid-select]').check()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.count === 4; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.dgSelEv.slice(-1)[0] || null")
        rec.check(g, pre + "select-all checks every row with all true", bool(ev and ev.get("count") == 4 and ev.get("all") is True and ev.get("some") is False and ev.get("source") == "select-all"), ev, {"count": 4, "all": True, "source": "select-all"})
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) clears the selection", r["ok"] and page.evaluate("() => [__drift.ctrl().count, __drift.ctrl().state, window.waterflow.getState(__drift.el())]") == [0, "ready", []], r, {"ok": True})
        page.evaluate("() => { const b = Array.from(__drift.el().querySelectorAll('thead button')).find((x) => x.textContent.trim() === 'Gauge (m)'); b.click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.sortDirection === 'ascending'; }", timeout=2500)
        rec.check(g, pre + "sorting by Gauge ascending reorders rows and marks aria-sort",
               page.evaluate("() => { const c = __drift.ctrl(); const ths = Array.from(__drift.el().querySelectorAll('thead th')); return [c.state, c.sortColumn, c.sortDirection, ths.map((t) => t.getAttribute('aria-sort')), Array.from(__drift.el().querySelectorAll('tbody tr')).map((r) => r.cells[1].textContent.trim())]; }"),
               ["sorted", "Gauge (m)", "ascending", [None, "none", "ascending", None], ["South reef", "West jetty", "East channel", "North mole"]])
        evs = page.evaluate("() => window.__drift.dgSortEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:sort carries column/index/direction/rows", bool(evs and evs.get("column") == "Gauge (m)" and evs.get("index") == 2 and evs.get("direction") == "ascending" and evs.get("rows") == 4), evs, {"column": "Gauge (m)", "index": 2, "direction": "ascending", "rows": 4})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "non-array setState throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', [99])")
        rec.check(g, pre + "out-of-range row index throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "accordion":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "first header open fill is .96", init["fill"], 0.96, 0.02)
        rec.eq(g, pre + "initial header fields", [init["ctrl"]["state"], init["ctrl"]["expanded"], init["ctrl"]["panelId"], init["ctrl"]["panels"]], ["open", True, "acc-panel-1", 1])
        rec.eq(g, pre + "three header pools carry .96 / .30 / .30 and authored panels stay in sync",
               page.evaluate("() => ({ fills: Array.from(document.querySelectorAll('#page .wf-pool--accordion')).map((p) => parseFloat(getComputedStyle(p).getPropertyValue('--wf-fill'))), states: ['tide-accordion-a', 'tide-accordion-b', 'tide-accordion-c'].map((id) => document.getElementById(id).getAttribute('aria-expanded')), hidden: ['acc-panel-1', 'acc-panel-2', 'acc-panel-3'].map((id) => document.getElementById(id).hidden), poolStates: Array.from(document.querySelectorAll('#page .wf-pool--accordion')).map((p) => p.getAttribute('data-water-state')) })"),
               {"fills": [0.96, 0.3, 0.3], "states": ["true", "false", "false"], "hidden": [False, True, True], "poolStates": ["open", "closed", "closed"]})
        page.evaluate("() => { window.__drift.accEv = []; window.__drift.accAEv = []; document.getElementById('tide-accordion-b').addEventListener('waterflow:state', (e) => window.__drift.accEv.push(e.detail)); __drift.el().addEventListener('waterflow:state', (e) => window.__drift.accAEv.push(e.detail)); return true; }")
        page.evaluate("() => document.getElementById('tide-accordion-b').click()")
        page.wait_for_function("() => document.getElementById('tide-accordion-b').getAttribute('aria-expanded') === 'true'", timeout=2500)
        rec.check(g, pre + "clicking header b opens only b (multi-open allowed)", page.evaluate("() => ({ exp: ['tide-accordion-a', 'tide-accordion-b', 'tide-accordion-c'].map((id) => document.getElementById(id).getAttribute('aria-expanded')), hidden: ['acc-panel-1', 'acc-panel-2', 'acc-panel-3'].map((id) => document.getElementById(id).hidden), fills: Array.from(document.querySelectorAll('#page .wf-pool--accordion')).map((p) => parseFloat(getComputedStyle(p).getPropertyValue('--wf-fill'))) })") == {"exp": ["true", "true", "false"], "hidden": [False, False, True], "fills": [0.96, 0.96, 0.3]},
                  page.evaluate("() => ['tide-accordion-a', 'tide-accordion-b'].map((id) => document.getElementById(id).getAttribute('aria-expanded'))"), ["true", "true"])
        ev = page.evaluate("() => window.__drift.accEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries state/expanded/triggerId/panelId/percent/source click", bool(ev and ev.get("state") == "open" and ev.get("expanded") is True and ev.get("triggerId") == "tide-accordion-b" and ev.get("panelId") == "acc-panel-2" and abs(ev.get("percent", 0) - 0.96) < 0.001 and ev.get("source") == "click"), ev, {"state": "open", "triggerId": "tide-accordion-b", "panelId": "acc-panel-2", "source": "click"})
        r = page.evaluate("() => __drift.callResult('setState', 'closed')")
        rec.check(g, pre + "setState('closed') closes the first header", r["ok"] and page.evaluate("() => [document.getElementById('tide-accordion-a').getAttribute('aria-expanded'), document.getElementById('acc-panel-1').hidden, window.waterflow.getState(__drift.el())]") == ["false", True, False], r, {"ok": True})
        eva = page.evaluate("() => window.__drift.accAEv.slice(-1)[0] || null")
        rec.check(g, pre + "API close event reports closed with source api and panel acc-panel-1", bool(eva and eva.get("state") == "closed" and eva.get("expanded") is False and eva.get("triggerId") == "tide-accordion-a" and eva.get("panelId") == "acc-panel-1" and abs(eva.get("percent", 0) - 0.30) < 0.001 and eva.get("source") == "api"), eva, {"state": "closed", "triggerId": "tide-accordion-a", "source": "api"})
        rec.check(g, pre + "closed first header fill drains to .30", wait_pool_fill(page, kind, 0.30, 0.03), page.evaluate("() => __drift.fill()"), 0.30)
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        rec.check(g, pre + "restoring setState('open') re-opens the first header", r["ok"] and page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().expanded, __drift.el().getAttribute('aria-expanded'), document.getElementById('acc-panel-1').hidden]") == ["open", True, "true", False], r, {"ok": True})
        r = page.evaluate("() => { try { window.waterflow.setState(document.getElementById('tide-accordion-b'), 'closed'); return { ok: true }; } catch (e) { return { ok: false, error: String(e.message || e) }; } }")
        rec.check(g, pre + "restoring header b closed accepted", r["ok"], r, {"ok": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
    elif kind == "list":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .44", init["fill"], 0.44, 0.02)
        rec.eq(g, pre + "initial selection read from aria-current",
               [init["ctrl"]["state"], init["ctrl"]["selectedIndex"], init["ctrl"]["selectedLabel"], init["ctrl"]["href"], init["ctrl"]["rows"], init["ctrl"]["percent"]],
               ["selected", 0, "North mole light", "#live-sample", 3, 0.44])
        rec.eq(g, pre + "lens is decorative and click-through",
               page.evaluate("() => { const l = __drift.pool().querySelector('.wf-list__lens'); return l ? [l.getAttribute('aria-hidden'), l.hasAttribute('data-water-ui'), getComputedStyle(l).pointerEvents] : null; }"),
               ["true", True, "none"])
        page.evaluate("() => { window.__drift.liEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.liEv.push(e.detail)); return true; }")
        page.evaluate("() => __drift.el().querySelector('[data-water-value=\"east\"]').click()")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 1; }", timeout=2500)
        rec.check(g, pre + "clicking the east button selects it and updates aria-pressed", page.evaluate("() => ({ sel: __drift.ctrl().selectedLabel, east: [document.querySelector('#tide-list [data-water-value=\"east\"]').getAttribute('aria-pressed'), document.querySelector('#tide-list [data-water-value=\"east\"]').hasAttribute('data-water-selected')], north: [document.querySelector('#tide-list [data-water-value=\"north\"]').getAttribute('aria-current'), document.querySelector('#tide-list [data-water-value=\"north\"]').hasAttribute('data-water-selected')], south: document.querySelector('#tide-list [data-water-value=\"south\"]').getAttribute('aria-pressed') })") == {"sel": "East channel buoy", "east": ["true", True], "north": [None, False], "south": "false"},
                  page.evaluate("() => window.__drift.liEv.slice(-1)[0] || null"), {"sel": "East channel buoy"})
        ev = page.evaluate("() => window.__drift.liEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries selected with index/value/href/label/previous/percent/source click",
                  bool(ev and ev.get("state") == "selected" and ev.get("index") == 1 and ev.get("value") == "east" and ev.get("href") is None and ev.get("label") == "East channel buoy" and ev.get("selected") is True and ev.get("previous") == 0 and abs(ev.get("percent", 0) - 0.44) < 0.001 and ev.get("source") == "click"), ev,
                  {"state": "selected", "index": 1, "value": "east", "label": "East channel buoy", "previous": 0, "source": "click"})
        r = page.evaluate("() => __drift.callResult('setState', 'south')")
        rec.check(g, pre + "setState('south') selects by data-water-value", r["ok"] and page.evaluate("() => [__drift.ctrl().selectedIndex, __drift.ctrl().selectedLabel, window.waterflow.getState(__drift.el())]") == [2, "South reef cardinals", 2], r, {"ok": True})
        ev = page.evaluate("() => window.__drift.liEv.slice(-1)[0] || null")
        rec.check(g, pre + "API selection reports source api", bool(ev and ev.get("state") == "selected" and ev.get("value") == "south" and ev.get("index") == 2 and ev.get("previous") == 1 and ev.get("source") == "api"), ev, {"value": "south", "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) clears the selection", r["ok"] and page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().selectedIndex, __drift.pool().getAttribute('data-water-state'), document.querySelectorAll('#tide-list [data-water-selected]').length, Array.from(document.querySelectorAll('#tide-list .wf-list__row')).map((b) => b.getAttribute('aria-pressed') || b.getAttribute('aria-current'))]") == ["ready", -1, "ready", 0, [None, "false", "false"]], r, {"ok": True})
        ev = page.evaluate("() => window.__drift.liEv.slice(-1)[0] || null")
        rec.check(g, pre + "clearing event reports state cleared and value null", bool(ev and ev.get("state") == "cleared" and ev.get("index") == -1 and ev.get("value") is None and ev.get("selected") is False and ev.get("source") == "api"), ev, {"state": "cleared", "value": None})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown row throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 99)")
        rec.check(g, pre + "out-of-range row throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted", r["ok"] and page.evaluate("() => [__drift.ctrl().selectedIndex, document.querySelector('#tide-list [data-water-value=\"north\"]').getAttribute('aria-current'), document.querySelector('#tide-list [data-water-value=\"north\"]').hasAttribute('data-water-selected')]") == [0, "true", True], r, {"ok": True})
    elif kind == "timeline":
        init = state_initial(rec, g, pre, page, kind)
        c0 = init["ctrl"]
        rec.eq(g, pre + "host is an ordered list with three timed events",
               page.evaluate("() => [__drift.el().tagName, __drift.el().querySelectorAll('.wf-timeline__event').length, Array.from(__drift.el().querySelectorAll('time[datetime]')).map((t) => t.getAttribute('datetime'))]"),
               ["OL", 3, ["2026-12-18", "2026-12-19", "2026-12-20"]])
        rec.check(g, pre + "total is 3 and fill matches 0.26 + 0.62*revealed/3",
                  c0["total"] == 3 and abs(c0["percent"] - (0.26 + 0.62 * c0["revealed"] / 3)) < 0.002,
                  {"total": c0["total"], "revealed": c0["revealed"], "percent": c0["percent"]}, "percent per formula")
        rec.eq(g, pre + "lens is decorative and click-through",
               page.evaluate("() => { const l = __drift.pool().querySelector('.wf-timeline__lens'); return l ? [l.getAttribute('aria-hidden'), l.hasAttribute('data-water-ui'), getComputedStyle(l).pointerEvents] : null; }"),
               ["true", True, "none"])
        page.evaluate("() => { window.__drift.tlEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.tlEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'none')")
        rec.check(g, pre + "setState('none') reveals nothing at .26", r["ok"] and page.evaluate("() => [__drift.ctrl().revealed, __drift.ctrl().state, __drift.el().getAttribute('data-water-state'), document.querySelectorAll('#tide-timeline [data-water-revealed]').length]") == [0, "ready", "ready", 0] and wait_fill(page, kind, 0.26, 0.03),
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"revealed": 0, "fill": 0.26})
        ev = page.evaluate("() => window.__drift.tlEv.slice(-1)[0] || null")
        rec.check(g, pre + "none event reports revealed 0 of 3 with source api", bool(ev and ev.get("state") == "revealed" and ev.get("index") == -1 and ev.get("revealedCount") == 0 and ev.get("total") == 3 and abs(ev.get("percent", 0) - 0.26) < 0.001 and ev.get("source") == "api"),
                  ev, {"state": "revealed", "revealedCount": 0, "total": 3, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 2)")
        expected_tl = 0.26 + 0.62 * 2 / 3
        rec.check(g, pre + "setState(2) reveals the first two events and lifts fill to .673", r["ok"] and page.evaluate("() => { const rows = Array.from(document.querySelectorAll('#tide-timeline .wf-timeline__event')); return [rows.map((r) => r.getAttribute('data-water-revealed')), rows.map((r) => r.style.getPropertyValue('--wf-event-fill')), __drift.ctrl().revealed, __drift.ctrl().state, window.waterflow.getState(__drift.el())]; }") == [["true", "true", None], ["1", "1", "0"], 2, "revealed", 2] and wait_fill(page, kind, expected_tl, 0.03),
                  page.evaluate("() => ({ fill: __drift.fill(), rows: Array.from(document.querySelectorAll('#tide-timeline .wf-timeline__event')).map((r) => r.getAttribute('data-water-revealed')) })"), {"fill": round(expected_tl, 3), "revealed": 2})
        ev = page.evaluate("() => window.__drift.tlEv.slice(-1)[0] || null")
        rec.check(g, pre + "reveal event carries index 1, revealedCount 2, total 3", bool(ev and ev.get("state") == "revealed" and ev.get("index") == 1 and ev.get("revealedCount") == 2 and ev.get("total") == 3 and abs(ev.get("percent", 0) - expected_tl) < 0.001 and ev.get("source") == "api"),
                  ev, {"index": 1, "revealedCount": 2, "percent": round(expected_tl, 3)})
        r = page.evaluate("() => __drift.callResult('setState', 'all')")
        rec.check(g, pre + "setState('all') reveals all three at .88", r["ok"] and page.evaluate("() => [__drift.ctrl().revealed, document.querySelectorAll('#tide-timeline [data-water-revealed=\"true\"]').length, window.waterflow.getState(__drift.el())]") == [3, 3, 3] and wait_fill(page, kind, 0.88, 0.03),
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"revealed": 3, "fill": 0.88})
        bad = page.evaluate("() => __drift.callResult('setState', 4)")
        rec.check(g, pre + "count above total throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 'later')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted", r["ok"] and wait_fill(page, kind, 0.26, 0.03), r, {"ok": True})
    elif kind == "stat":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "positive fill is .60", init["fill"], 0.60, 0.02)
        rec.eq(g, pre + "initial level positive, zone 1", [init["ctrl"]["state"], init["ctrl"]["level"], init["ctrl"]["zone"], init["ctrl"]["percent"]], ["positive", "positive", 1, 0.60])
        page.evaluate("() => { window.__drift.stEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.stEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'negative')")
        rec.check(g, pre + "setState('negative') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "negative fill is .58, zone 2, attributes mirrored", wait_fill(page, kind, 0.58, 0.03) and page.evaluate("() => [__drift.ctrl().level, __drift.ctrl().zone, __drift.el().getAttribute('data-water-level'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]") == ["negative", 2, "negative", "negative", "negative"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"level": "negative", "zone": 2})
        ev = page.evaluate("() => window.__drift.stEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries level/percent/zone/source api", bool(ev and ev.get("state") == "negative" and ev.get("level") == "negative" and abs(ev.get("percent", 0) - 0.58) < 0.001 and ev.get("zone") == 2 and ev.get("source") == "api"), ev, {"level": "negative", "percent": 0.58, "zone": 2, "source": "api"})
        rec.eq(g, pre + "getState returns the level", page.evaluate("() => window.waterflow.getState(__drift.el())"), "negative")
        page.evaluate("() => { __drift.el().setAttribute('data-water-level', 'neutral'); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.level === 'neutral'; }", timeout=2500)
        rec.check(g, pre + "MutationObserver re-tints neutral to .54 with source attribute", wait_fill(page, kind, 0.54, 0.03) and (page.evaluate("() => window.__drift.stEv.slice(-1)[0] || null") or {}).get("source") == "attribute",
                  page.evaluate("() => ({ fill: __drift.fill(), ev: window.__drift.stEv.slice(-1)[0] || null })"), {"fill": 0.54, "source": "attribute"})
        bad = page.evaluate("() => __drift.callResult('setState', 'up')")
        rec.check(g, pre + "invalid level throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 'positive')")
        rec.check(g, pre + "restoring setState('positive') accepted", r["ok"] and wait_fill(page, kind, 0.60, 0.03), r, {"ok": True})
        rec.eq(g, pre + "getState returns the restored level", page.evaluate("() => window.waterflow.getState(__drift.el())"), "positive")
    elif kind == "sparkline":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .46", init["fill"], 0.46, 0.02)
        rec.eq(g, pre + "initial sparkline fields", [init["ctrl"]["state"], init["ctrl"]["points"], init["ctrl"]["percent"]], ["ready", 13, 0.46])
        rec.eq(g, pre + "host is a figure with data-water-state ready mirrored on the pool",
               page.evaluate("() => [__drift.el().tagName, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]"),
               ["FIGURE", "ready", "ready"])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)", (not bad["ok"]) and "sparkline has no state" in bad.get("error", ""), bad.get("error"), "throws sparkline has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws (display-only)", (not bad["ok"]) and "sparkline has no state" in bad.get("error", ""), bad.get("error"), "throws sparkline has no state")
    elif kind == "codeblock":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .46", init["fill"], 0.46, 0.03)
        rec.eq(g, pre + "initial codeblock fields", [init["ctrl"]["state"], init["ctrl"]["copied"], init["ctrl"]["lines"], init["ctrl"]["percent"]], ["ready", False, 4, 0.46])
        rec.eq(g, pre + "generated scroller is a named focusable region around pre and each line is wrapped",
               page.evaluate("() => { const el = __drift.el(); const sc = el.querySelector('.wf-codeblock__scroller'); const pre = el.querySelector('pre'); return [sc ? [sc.getAttribute('role'), sc.getAttribute('tabindex'), sc.getAttribute('aria-label'), sc.contains(pre)] : null, el.querySelectorAll('.wf-codeblock__line').length, pre ? pre.textContent.split('\\n').length : 0]; }"),
               [["region", "0", "Mount a calm pool \u2014 scrollable code", True], 4, 4])
        rec.eq(g, pre + "generated Copy button is a real labelled button at the end of the figure",
               page.evaluate("() => { const el = __drift.el(); const btn = el.querySelector('.wf-codeblock__copy'); return btn ? [btn.tagName, btn.type, btn.textContent, btn.getAttribute('aria-label'), btn.hasAttribute('data-water-ui'), el.lastElementChild === btn] : null; }"),
               ["BUTTON", "button", "Copy", "Copy code", True, True])
        page.evaluate("() => { window.__drift.cbEv = []; __drift.el().addEventListener('waterflow:copy', (e) => window.__drift.cbEv.push(e.detail)); return true; }")
        page.locator('#page .wf-pool[data-water-kind="codeblock"] .wf-codeblock__copy').click()
        page.wait_for_function("() => window.__drift.cbEv.length > 0", timeout=4000)
        ev = page.evaluate("() => window.__drift.cbEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:copy carries text/lines/percent/source click", bool(ev and ev.get("lines") == 4 and abs(ev.get("percent", 0) - 0.46) < 0.001 and ev.get("source") == "click" and "const wf = init" in (ev.get("text") or "") and "wf.refresh();" in (ev.get("text") or "")), ev, {"lines": 4, "percent": 0.46, "source": "click"})
        rec.eq(g, pre + "Copy button flips to Copied with data-water-copied and aria-label Code copied",
               page.evaluate("() => { const b = document.querySelector('#page .wf-pool[data-water-kind=\"codeblock\"] .wf-codeblock__copy'); return [b.textContent, b.getAttribute('aria-label'), b.getAttribute('data-water-copied'), __drift.el().getAttribute('data-water-copied'), __drift.ctrl().copied]; }"),
               ["Copied", "Code copied", "true", "true", True])
        bad = page.evaluate("() => __drift.callResult('setState', 'copied')")
        rec.check(g, pre + "setState throws (use its copy button)", (not bad["ok"]) and "code block has no state" in bad.get("error", ""), bad.get("error"), "throws code block has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", (not bad["ok"]) and "code block has no state" in bad.get("error", ""), bad.get("error"), "throws code block has no state")
    elif kind == "carousel":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "first-slide fill is .26", init["fill"], 0.26, 0.03)
        rec.eq(g, pre + "initial carousel fields", [init["ctrl"]["state"], init["ctrl"]["index"], init["ctrl"]["total"], init["ctrl"]["label"], init["ctrl"]["percent"]], ["ready", 0, 3, "Slack high water", 0.26])
        rec.eq(g, pre + "slides sit in a generated track as labelled groups with prev, next, three dots and a polite status",
               page.evaluate("() => { const el = __drift.el(); const st = el.querySelector('.wf-carousel__status'); const dots = Array.from(el.querySelectorAll('.wf-carousel__dot')); return [el.querySelectorAll('.wf-carousel__track > .wf-carousel__slide').length, Array.from(el.querySelectorAll('.wf-carousel__slide')).map((s) => [s.getAttribute('role'), s.getAttribute('aria-roledescription'), s.getAttribute('aria-label')]), !!el.querySelector('.wf-carousel__prev'), !!el.querySelector('.wf-carousel__next'), dots.length, dots.map((d) => d.getAttribute('aria-label')), dots.map((d) => d.getAttribute('aria-current')), st ? [st.getAttribute('aria-live'), st.textContent] : null]; }"),
               [3, [["group", "slide", "1 of 3"], ["group", "slide", "2 of 3"], ["group", "slide", "3 of 3"]], True, True, 3, ["Show slide 1 of 3", "Show slide 2 of 3", "Show slide 3 of 3"], ["true", None, None], ["polite", "Slide 1 of 3 \u00b7 Slack high water"]])
        page.evaluate("() => { window.__drift.caEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.caEv.push(e.detail)); return true; }")
        page.evaluate("() => __drift.el().querySelector('.wf-carousel__next').click()")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 1; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.caEv.slice(-1)[0] || null")
        rec.check(g, pre + "Next advances to slide 2 at .57 with dot 2 current",
                  wait_fill(page, kind, 0.57, 0.03) and page.evaluate("() => [__drift.ctrl().label, __drift.el().querySelectorAll('.wf-carousel__dot')[1].getAttribute('aria-current'), __drift.el().querySelector('.wf-carousel__status').textContent, __drift.pool().getAttribute('data-water-state')]") == ["Strong ebb west", "true", "Slide 2 of 3 \u00b7 Strong ebb west", "ready"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"index": 1, "fill": 0.57})
        rec.check(g, pre + "waterflow:state carries selected/index/total/label/percent/source button", bool(ev and ev.get("state") == "selected" and ev.get("index") == 1 and ev.get("total") == 3 and ev.get("label") == "Strong ebb west" and abs(ev.get("percent", 0) - 0.57) < 0.001 and ev.get("source") == "button"), ev, {"state": "selected", "index": 1, "source": "button"})
        page.wait_for_timeout(500)
        r = page.evaluate("() => __drift.callResult('setState', 2)")
        rec.check(g, pre + "setState(2) jumps to slide 3 at .88", r["ok"] and wait_fill(page, kind, 0.88, 0.03) and page.evaluate("() => [window.waterflow.getState(__drift.el()), __drift.ctrl().label, __drift.ctrl().index]") == [2, "Evening flood returns", 2],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"index": 2, "fill": 0.88})
        ev = page.evaluate("() => window.__drift.caEv.slice(-1)[0] || null")
        rec.check(g, pre + "API change reports source api", bool(ev and ev.get("index") == 2 and ev.get("source") == "api"), ev, {"index": 2, "source": "api"})
        page.wait_for_timeout(500)
        r = page.evaluate("() => __drift.callResult('setState', 'strong ebb west')")
        rec.check(g, pre + "setState(label) selects by case-insensitive label", r["ok"] and page.evaluate("() => [window.waterflow.getState(__drift.el()), __drift.ctrl().label]") == [1, "Strong ebb west"], r, {"ok": True})
        page.wait_for_timeout(500)
        bad = page.evaluate("() => __drift.callResult('setState', 9)")
        rec.check(g, pre + "out-of-range slide throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown slide throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted", r["ok"] and page.evaluate("() => window.waterflow.getState(__drift.el()) === 0"), r, {"ok": True})
        page.wait_for_timeout(500)
    elif kind == "imagezoom":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .42", init["fill"], 0.42, 0.02)
        rec.eq(g, pre + "initial imagezoom fields", [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["percent"]], ["closed", False, 0.42])
        rec.eq(g, pre + "trigger is a labelled button with aria-haspopup dialog and aria-expanded false",
               page.evaluate("() => { const t = __drift.el().querySelector('.wf-imagezoom__trigger'); return t ? [t.tagName, t.type, t.getAttribute('aria-haspopup'), t.getAttribute('aria-expanded'), (t.getAttribute('aria-label') || '').startsWith('Zoom image:')] : null; }"),
               ["BUTTON", "button", "dialog", "false", True])
        page.evaluate("() => { window.__drift.izEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.izEv.push(e.detail)); return true; }")
        page.evaluate("() => __drift.el().querySelector('.wf-imagezoom__trigger').click()")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "trigger click opens a native modal dialog at .88",
                  wait_fill(page, kind, 0.88, 0.03) and page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [!!d && d.open, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().querySelector('.wf-imagezoom__trigger').getAttribute('aria-expanded'), __drift.ctrl().state]; }") == [True, "open", "open", "true", "open"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"open": True, "fill": 0.88})
        rec.eq(g, pre + "focus moves to the close button inside the dialog",
               page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [!!d && d.contains(document.activeElement), document.activeElement && document.activeElement.className]; }"),
               [True, "wf-imagezoom__btn wf-imagezoom__close"])
        page.evaluate("() => { const b = __drift.pool().querySelector('dialog.wf-imagezoom__dialog .wf-imagezoom__in'); b.click(); return true; }")
        rec.eq(g, pre + "+ raises the zoom to 125% and updates the live scale label",
               page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [d.querySelector('.wf-imagezoom__scale').textContent, d.querySelector('.wf-imagezoom__full').style.transform, d.querySelector('.wf-imagezoom__out').disabled]; }"),
               ["125%", "scale(1.25)", False])
        page.evaluate("() => { const b = __drift.pool().querySelector('dialog.wf-imagezoom__dialog .wf-imagezoom__reset'); b.click(); return true; }")
        rec.eq(g, pre + "Reset returns the zoom to 100% and disables zoom out",
               page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [d.querySelector('.wf-imagezoom__scale').textContent, d.querySelector('.wf-imagezoom__out').disabled]; }"),
               ["100%", True])
        ev = page.evaluate("() => window.__drift.izEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries open/state/percent/source click", bool(ev and ev.get("state") == "open" and ev.get("open") is True and abs(ev.get("percent", 0) - 0.88) < 0.001 and ev.get("source") == "click"), ev, {"state": "open", "open": True, "source": "click"})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) closes the dialog, restores .42 and returns focus to the trigger",
                  r["ok"] and wait_fill(page, kind, 0.42, 0.03) and page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); const a = document.activeElement; return [!!d && d.open, __drift.ctrl().open, window.waterflow.getState(__drift.el()), __drift.el().getAttribute('data-water-state'), !!(a && a.classList.contains('wf-imagezoom__trigger'))]; }") == [False, False, False, "closed", True],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"open": False, "fill": 0.42})
        ev = page.evaluate("() => window.__drift.izEv.slice(-1)[0] || null")
        rec.check(g, pre + "close event reports closed with source api", bool(ev and ev.get("state") == "closed" and ev.get("open") is False and abs(ev.get("percent", 0) - 0.42) < 0.001 and ev.get("source") == "api"), ev, {"state": "closed", "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "setState('open') reopens the viewer", r["ok"] and page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [!!d && d.open, __drift.ctrl().open]; }") == [True, True], r, {"ok": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "invalid state throws Waterflow.setState", (not bad["ok"]) and "Waterflow.setState" in bad.get("error", ""), bad.get("error"), "throws Waterflow.setState")
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "restoring setState(false) closes the viewer", r["ok"] and page.evaluate("() => __drift.ctrl().open === false && window.waterflow.getState(__drift.el()) === false"), r, {"ok": True})
    elif kind == "divider":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .56", init["fill"], 0.56, 0.02)
        rec.eq(g, pre + "initial divider fields", [init["ctrl"]["state"], init["ctrl"]["label"], init["ctrl"]["percent"]], ["ready", "Next high tide at 14:32", 0.56])
        rec.eq(g, pre + "host keeps role separator and the label stays real text",
               page.evaluate("() => [__drift.el().getAttribute('role'), __drift.el().getAttribute('aria-orientation'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), (__drift.el().querySelector('.wf-divider__label') || {}).textContent]"),
               ["separator", "horizontal", "ready", "ready", "Next high tide \u00b7 14:32"])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)", (not bad["ok"]) and "divider has no state" in bad.get("error", ""), bad.get("error"), "throws divider has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", (not bad["ok"]) and "divider has no state" in bad.get("error", ""), bad.get("error"), "throws divider has no state")
    elif kind == "scrollarea":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .34", init["fill"], 0.34, 0.02)
        rec.eq(g, pre + "initial scrollarea fields", [init["ctrl"]["state"], init["ctrl"]["atTop"], init["ctrl"]["atBottom"], init["ctrl"]["percent"]], ["ready", True, False, 0.34])
        rec.eq(g, pre + "two decorative sheens live on the pool and the host reports the top edge",
               page.evaluate("() => { const p = __drift.pool(); const s = Array.from(p.querySelectorAll('.wf-scrollarea__sheen')); return [s.map((x) => x.getAttribute('aria-hidden')), s.map((x) => x.hasAttribute('data-water-ui')), p.querySelectorAll(':scope > .wf-scrollarea__sheen').length, __drift.el().getAttribute('data-water-at-top'), __drift.el().getAttribute('data-water-at-bottom'), __drift.el().tabIndex]; }"),
               [["true", "true"], [True, True], 2, "true", None, 0])
        page.evaluate("() => { const el = __drift.el(); const max = Math.max(1, el.scrollHeight - el.clientHeight); el.scrollTop = Math.max(1, Math.floor(max / 2)); return true; }")
        page.wait_for_function("() => __drift.ctrl().atTop === false", timeout=2500)
        rec.eq(g, pre + "scrolling to the middle clears at-top and keeps at-bottom false",
               page.evaluate("() => [__drift.el().getAttribute('data-water-at-top'), __drift.ctrl().atTop, __drift.el().getAttribute('data-water-at-bottom'), __drift.ctrl().atBottom]"),
               [None, False, None, False])
        page.evaluate("() => { const el = __drift.el(); el.scrollTop = el.scrollHeight; return true; }")
        page.wait_for_function("() => __drift.ctrl().atBottom === true", timeout=2500)
        rec.eq(g, pre + "scrolling to the bottom marks data-water-at-bottom true",
               page.evaluate("() => [__drift.el().getAttribute('data-water-at-bottom'), __drift.ctrl().atBottom, __drift.el().getAttribute('data-water-at-top')]"),
               ["true", True, None])
        page.evaluate("() => { const el = __drift.el(); el.scrollTop = 0; return true; }")
        page.wait_for_function("() => __drift.ctrl().atTop === true", timeout=2500)
        rec.eq(g, pre + "scrolling back restores at-top and clears at-bottom",
               page.evaluate("() => [__drift.el().getAttribute('data-water-at-top'), __drift.el().getAttribute('data-water-at-bottom'), __drift.ctrl().atTop, __drift.ctrl().atBottom]"),
               ["true", None, True, False])
        bad = page.evaluate("() => __drift.callResult('setState', 'top')")
        rec.check(g, pre + "setState throws (scroll it natively)", (not bad["ok"]) and "scroll area has no state" in bad.get("error", ""), bad.get("error"), "throws scroll area has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", (not bad["ok"]) and "scroll area has no state" in bad.get("error", ""), bad.get("error"), "throws scroll area has no state")
    elif kind == "split":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .30", init["fill"], 0.30, 0.02)
        rec.eq(g, pre + "initial split fields", [init["ctrl"]["state"], init["ctrl"]["value"], init["ctrl"]["min"], init["ctrl"]["percent"]], ["ready", 50, 80, 0.30])
        rec.eq(g, pre + "generated handle is a labelled focusable separator between the panels",
               page.evaluate("() => { const el = __drift.el(); const h = el.querySelector('.wf-split__handle'); const panels = Array.from(el.querySelectorAll('.wf-split__panel')); return h ? [h.getAttribute('role'), h.getAttribute('tabindex'), h.getAttribute('aria-orientation'), h.getAttribute('aria-valuemin'), h.getAttribute('aria-valuemax'), h.getAttribute('aria-valuenow'), h.getAttribute('aria-valuetext'), h.getAttribute('aria-controls'), h.getAttribute('aria-label'), panels.map((p) => p.id), panels[1] && panels[1].previousElementSibling === h, el.style.getPropertyValue('--wf-split-ratio').trim()] : null; }"),
               ["separator", "0", "vertical", "0", "100", "50", "50 percent", "tide-split-readings tide-split-log", "Resize tide readings and harbour log", ["tide-split-readings", "tide-split-log"], True, "50.00%"])
        geo = page.evaluate("() => __drift.el().getBoundingClientRect().width")
        exp_min = min(0.45, 80.0 / geo) if geo > 0 else 0.2
        target_pct = int(50 + ((100 - exp_min * 100) - 50) * 0.6)
        page.evaluate("() => { window.__drift.spEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.spEv.push(e.detail)); return true; }")
        r = page.evaluate("(p) => __drift.callResult('setState', p)", target_pct)
        rec.check(g, pre + "setState moves the seam inside the 80px bounds and marks resized",
                  r["ok"] and page.evaluate("() => { const el = __drift.el(); const h = el.querySelector('.wf-split__handle'); const c = __drift.ctrl(); return [c.state, el.getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), h.getAttribute('aria-valuenow'), h.getAttribute('aria-valuetext'), el.style.getPropertyValue('--wf-split-ratio').trim(), window.waterflow.getState(el)]; }") == ["resized", "resized", "resized", str(target_pct), str(target_pct) + " percent", str(target_pct) + ".00%", target_pct],
                  page.evaluate("() => __drift.ctrl()"), {"value": target_pct, "state": "resized"})
        ev = page.evaluate("() => window.__drift.spEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries resized/ratio/value/size/min/percent/source api",
                  bool(ev and ev.get("state") == "resized" and abs(ev.get("ratio", 0) - target_pct / 100.0) < 0.001 and abs(ev.get("value", 0) - target_pct / 100.0) < 0.001 and ev.get("size") == target_pct and ev.get("min") == 80 and abs(ev.get("percent", 0) - 0.30) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "resized", "size": target_pct, "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "non-numeric state throws Waterflow.setState", (not bad["ok"]) and "split state must be a number from 0 to 100" in bad.get("error", ""), bad.get("error"), "throws split state must be a number")
        bad = page.evaluate("() => __drift.callResult('setState', true)")
        rec.check(g, pre + "boolean state throws Waterflow.setState", (not bad["ok"]) and "split state must be a number from 0 to 100" in bad.get("error", ""), bad.get("error"), "throws split state must be a number")
        page.evaluate("() => __drift.el().querySelector('.wf-split__handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === 50; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.spEv.slice(-1)[0] || null")
        rec.check(g, pre + "double-click resets the seam to 50 with source reset", bool(ev and ev.get("size") == 50 and ev.get("source") == "reset") and page.evaluate("() => [__drift.el().querySelector('.wf-split__handle').getAttribute('aria-valuenow'), __drift.el().style.getPropertyValue('--wf-split-ratio').trim()]") == ["50", "50.00%"], ev, {"size": 50, "source": "reset"})
        r = page.evaluate("() => __drift.callResult('setState', 50)")
        rec.check(g, pre + "restoring setState(50) accepted", r["ok"] and page.evaluate("() => window.waterflow.getState(__drift.el()) === 50"), r, {"ok": True})
    elif kind == "backtotop":
        page.evaluate("() => { if (window.scrollY !== 0) window.scrollTo(0, 0); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.progress === 0; }", timeout=3000)
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "shown-at-top fill is .12", init["fill"], 0.12, 0.02)
        rec.eq(g, pre + "initial backtotop fields", [init["ctrl"]["state"], init["ctrl"]["visible"], init["ctrl"]["progress"], init["ctrl"]["percent"]], ["shown", True, 0, 0.12])
        rec.eq(g, pre + "threshold 0 keeps the fixed button visible at the top",
               page.evaluate("() => [__drift.el().tagName, __drift.el().getAttribute('type'), __drift.el().getAttribute('aria-label'), __drift.el().getAttribute('data-water-threshold'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), getComputedStyle(__drift.pool()).visibility]"),
               ["BUTTON", "button", "Back to top", "0", "shown", "shown", "visible"])
        page.evaluate("() => { window.__drift.btEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.btEv.push(e.detail)); window.scrollTo(0, 400); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); const p = __drift.pool(); const f = parseFloat(getComputedStyle(p).getPropertyValue('--wf-fill')); return c && c.progress > 0.01 && Math.abs(f - c.percent) < 0.03; }", timeout=3500)
        st = page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl(), ev: window.__drift.btEv.slice(-1)[0] || null })")
        rec.check(g, pre + "scrolling raises progress and fill above .12 while shown",
                  st["ctrl"]["visible"] and st["ctrl"]["state"] == "shown" and st["ctrl"]["progress"] > 0.01 and abs(st["fill"] - (0.12 + 0.88 * st["ctrl"]["progress"])) < 0.03, st, "fill = 0.12 + 0.88 * progress")
        ev = st["ev"]
        rec.check(g, pre + "scroll event reports shown with progress/percent and source scroll",
                  bool(ev and ev.get("state") == "shown" and ev.get("visible") is True and ev.get("progress", 0) > 0.01 and abs(ev.get("percent", 0) - (0.12 + 0.88 * ev.get("progress", 0))) < 0.01 and ev.get("source") == "scroll"), ev,
                  {"state": "shown", "source": "scroll"})
        page.evaluate("() => { window.__drift.btCalls = []; window.__drift.btOrig = window.scrollTo; window.scrollTo = function(o) { window.__drift.btCalls.push(o && typeof o === 'object' ? { top: o.top, behavior: o.behavior } : { y: o }); }; __drift.el().click(); window.scrollTo = window.__drift.btOrig; return true; }")
        exp_beh = page.evaluate("() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'")
        rec.eq(g, pre + "click calls window.scrollTo to the top with the matching motion behavior", page.evaluate("() => window.__drift.btCalls"), [{"top": 0, "behavior": exp_beh}])
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.progress === 0; }", timeout=3500)
        rec.check(g, pre + "scrolling back to the top restores progress 0 and fill .12", wait_fill(page, kind, 0.12, 0.03) and page.evaluate("() => __drift.ctrl().percent === 0.12 && __drift.el().getAttribute('data-water-state') === 'shown'"), page.evaluate("() => __drift.fill()"), 0.12)
        bad = page.evaluate("() => __drift.callResult('setState', 'shown')")
        rec.check(g, pre + "setState throws (follows scroll)", (not bad["ok"]) and "back to top has no state" in bad.get("error", ""), bad.get("error"), "throws back to top has no state")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws", (not bad["ok"]) and "back to top has no state" in bad.get("error", ""), bad.get("error"), "throws back to top has no state")
    elif kind == "sticky":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "expanded fill is .22", init["fill"], 0.22, 0.02)
        rec.eq(g, pre + "initial sticky fields",
               [init["ctrl"]["state"], init["ctrl"]["condensed"], init["ctrl"]["threshold"], init["ctrl"]["top"], init["ctrl"]["percent"]],
               ["expanded", False, 16, 0, 0.22])
        rec.eq(g, pre + "expanded state on header and pool without data-water-condensed",
               page.evaluate("() => [__drift.el().tagName, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().hasAttribute('data-water-condensed'), window.waterflow.getState(__drift.el())]"),
               ["HEADER", "expanded", "expanded", False, "expanded"])
        page.evaluate("() => { window.__drift.skEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.skEv.push(e.detail)); return true; }")
        page.evaluate("() => window.scrollTo(0, 400)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'condensed'; }", timeout=3500)
        rec.check(g, pre + "scrolling past the threshold condenses to .86 with data-water-condensed",
                  wait_fill(page, kind, 0.86, 0.03) and page.evaluate("() => [__drift.ctrl().condensed, __drift.ctrl().top, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().hasAttribute('data-water-condensed')]") == [True, 400, "condensed", "condensed", True],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"fill": 0.86, "condensed": True, "top": 400})
        ev = page.evaluate("() => window.__drift.skEv.slice(-1)[0] || null")
        rec.check(g, pre + "scroll event reports condensed with top/threshold/percent and source scroll",
                  bool(ev and ev.get("state") == "condensed" and ev.get("condensed") is True and ev.get("top") == 400 and ev.get("threshold") == 16 and abs(ev.get("percent", 0) - 0.86) < 0.001 and ev.get("source") == "scroll"), ev,
                  {"state": "condensed", "top": 400, "threshold": 16, "source": "scroll"})
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'expanded'; }", timeout=3500)
        rec.check(g, pre + "scrolling back to the top expands to .22 again",
                  wait_fill(page, kind, 0.22, 0.03) and page.evaluate("() => [__drift.ctrl().condensed, __drift.ctrl().top, __drift.el().hasAttribute('data-water-condensed')]") == [False, 0, False],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"fill": 0.22, "condensed": False})
        ev = page.evaluate("() => window.__drift.skEv.slice(-1)[0] || null")
        rec.check(g, pre + "expanded scroll event reports state expanded with source scroll",
                  bool(ev and ev.get("state") == "expanded" and ev.get("condensed") is False and ev.get("top") == 0 and abs(ev.get("percent", 0) - 0.22) < 0.001 and ev.get("source") == "scroll"), ev,
                  {"state": "expanded", "source": "scroll"})
        r = page.evaluate("() => __drift.callResult('setState', 'condensed')")
        rec.check(g, pre + "setState('condensed') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "API condensed fill is .86", wait_fill(page, kind, 0.86, 0.03), page.evaluate("() => __drift.fill()"), 0.86)
        rec.eq(g, pre + "API condensed sets state attrs, data-water-condensed and getState",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().condensed, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().hasAttribute('data-water-condensed'), window.waterflow.getState(__drift.el())]"),
               ["condensed", True, "condensed", "condensed", True, "condensed"])
        ev = page.evaluate("() => window.__drift.skEv.slice(-1)[0] || null")
        rec.check(g, pre + "API event reports condensed with source api",
                  bool(ev and ev.get("state") == "condensed" and ev.get("condensed") is True and ev.get("threshold") == 16 and ev.get("top") == 0 and abs(ev.get("percent", 0) - 0.86) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "condensed", "condensed": True, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "expanded fill returns to .22", wait_fill(page, kind, 0.22, 0.03), page.evaluate("() => __drift.fill()"), 0.22)
        rec.eq(g, pre + "setState(false) removes data-water-condensed and reports expanded",
               page.evaluate("() => [__drift.ctrl().state, __drift.el().hasAttribute('data-water-condensed'), window.waterflow.getState(__drift.el())]"),
               ["expanded", False, "expanded"])
        bad = page.evaluate("() => __drift.callResult('setState', 'half')")
        rec.check(g, pre + "invalid state throws sticky header message",
                  (not bad["ok"]) and 'Waterflow.setState: sticky header state must be true, false, "expanded" or "condensed"' in bad.get("error", ""), bad.get("error"),
                  "throws sticky header state must be true, false, ...")
    elif kind == "wave":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .52", init["fill"], 0.52, 0.02)
        rec.eq(g, pre + "wave fields", [init["ctrl"]["state"], init["ctrl"]["layers"], init["ctrl"]["percent"]], ["ready", 3, 0.52])
        rec.eq(g, pre + "three-layer stack is generated inside the host, decorative and marked data-water-ui",
               page.evaluate("() => { const s = __drift.el().querySelector('.wf-wave__stack'); const layers = s ? Array.from(s.querySelectorAll('.wf-wave__layer')) : []; return [__drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().getAttribute('role'), __drift.el().getAttribute('aria-label'), !!s, s && s.getAttribute('aria-hidden'), s && s.hasAttribute('data-water-ui'), layers.map((l) => l.className.replace('wf-wave__layer ', '')), layers.every((l) => l.getAttribute('aria-hidden') === 'true')]; }"),
               ["ready", "ready", "img", "Three-layer swell over a 52% pool", True, "true", True, ["wf-wave__layer--back", "wf-wave__layer--mid", "wf-wave__layer--front"], True])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)",
                  (not bad["ok"]) and "wave divider has no state" in bad.get("error", ""), bad.get("error"), "wave divider has no state \u2014 it is display-only")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "wave divider has no state" in bad.get("error", ""), bad.get("error"), "wave divider has no state \u2014 it is display-only")
    elif kind == "gauge":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "initial fill is .62", init["fill"], 0.62, 0.02)
        rec.eq(g, pre + "initial gauge fields",
               [init["ctrl"]["state"], init["ctrl"]["zone"], init["ctrl"]["value"], init["ctrl"]["min"], init["ctrl"]["max"], init["ctrl"]["low"], init["ctrl"]["high"], init["ctrl"]["percent"]],
               ["normal", "normal", 62, 0, 100, 30, 70, 0.62])
        rec.eq(g, pre + "role=meter ARIA mirrors the authored range and zone",
               page.evaluate("() => [__drift.el().getAttribute('role'), __drift.el().getAttribute('aria-label'), __drift.el().getAttribute('aria-valuemin'), __drift.el().getAttribute('aria-valuemax'), __drift.el().getAttribute('aria-valuenow'), __drift.el().getAttribute('aria-valuetext'), __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('data-water-level'), __drift.pool().getAttribute('data-water-state')]"),
               ["meter", "Reservoir level", "0", "100", "62", "62 of 100 \u00b7 normal", "normal", "normal", "normal"])
        rec.eq(g, pre + "generated track, five ticks and percent readout are decorative",
               page.evaluate("() => { const p = __drift.pool(); const t = p.querySelector('.wf-gauge__track'); const ro = p.querySelector('.wf-gauge__readout'); const ticks = t ? t.querySelectorAll('.wf-gauge__tick') : []; return [!!t, t && t.getAttribute('aria-hidden'), t && t.hasAttribute('data-water-ui'), ticks.length, Array.from(ticks).every((x) => x.getAttribute('aria-hidden') === 'true'), ro ? [ro.getAttribute('aria-hidden'), ro.hasAttribute('data-water-ui'), ro.textContent] : null]; }"),
               [True, "true", True, 5, True, ["true", True, "62%"]])
        page.evaluate("() => { window.__drift.gaEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.gaEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 80)")
        rec.check(g, pre + "setState(80) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "high fill is .80", wait_fill(page, kind, 0.80, 0.03), page.evaluate("() => __drift.fill()"), 0.80)
        rec.eq(g, pre + "80 reads high with aria-valuenow/valuetext and readout 80%",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().zone, __drift.ctrl().value, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('data-water-level'), __drift.el().getAttribute('aria-valuenow'), __drift.el().getAttribute('aria-valuetext'), __drift.pool().querySelector('.wf-gauge__readout').textContent, window.waterflow.getState(__drift.el())]"),
               ["high", "high", 80, "high", "high", "80", "80 of 100 \u00b7 high", "80%", 80])
        ev = page.evaluate("() => window.__drift.gaEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state high carries zone/value/min/max/low/high/percent and source api",
                  bool(ev and ev.get("state") == "high" and ev.get("zone") == "high" and ev.get("value") == 80 and ev.get("min") == 0 and ev.get("max") == 100 and ev.get("low") == 30 and ev.get("high") == 70 and abs(ev.get("percent", 0) - 0.80) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "high", "value": 80, "percent": 0.80, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 10)")
        rec.check(g, pre + "setState(10) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "low fill is .10", wait_fill(page, kind, 0.10, 0.03), page.evaluate("() => __drift.fill()"), 0.10)
        rec.eq(g, pre + "10 reads low with aria-valuetext",
               page.evaluate("() => [__drift.ctrl().zone, __drift.ctrl().value, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-valuenow'), __drift.el().getAttribute('aria-valuetext'), __drift.pool().querySelector('.wf-gauge__readout').textContent]"),
               ["low", 10, "low", "10", "10 of 100 \u00b7 low", "10%"])
        ev = page.evaluate("() => window.__drift.gaEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state low carries zone low and percent .10",
                  bool(ev and ev.get("state") == "low" and ev.get("zone") == "low" and ev.get("value") == 10 and abs(ev.get("percent", 0) - 0.10) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "low", "value": 10, "percent": 0.10, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 150)")
        rec.check(g, pre + "setState(150) clamps to the max at fill 1",
                  r["ok"] and wait_fill(page, kind, 1.0, 0.03) and page.evaluate("() => [__drift.ctrl().value, __drift.ctrl().zone, __drift.el().getAttribute('aria-valuenow'), __drift.el().getAttribute('aria-valuetext'), __drift.pool().querySelector('.wf-gauge__readout').textContent]") == [100, "high", "100", "100 of 100 \u00b7 high", "100%"],
                  page.evaluate("() => ({ fill: __drift.fill(), ctrl: __drift.ctrl() })"), {"value": 100, "zone": "high", "fill": 1})
        r = page.evaluate("() => __drift.callResult('setState', 62)")
        rec.check(g, pre + "restoring setState(62) accepted", r["ok"] and wait_fill(page, kind, 0.62, 0.03), r, {"ok": True})
        bad = page.evaluate("() => __drift.callResult('setState', 'high')")
        rec.check(g, pre + "non-numeric state throws water-level gauge message",
                  (not bad["ok"]) and "Waterflow.setState: water-level gauge state must be a number" in bad.get("error", ""), bad.get("error"),
                  "throws water-level gauge state must be a number")
    elif kind == "bubbles":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .58", init["fill"], 0.58, 0.02)
        rec.eq(g, pre + "bubbles fields", [init["ctrl"]["state"], init["ctrl"]["bubbles"], init["ctrl"]["count"], init["ctrl"]["percent"]], ["loading", 7, 7, 0.58])
        rec.eq(g, pre + "status semantics kept and seven decorative bubbles generated on the pool",
               page.evaluate("() => { const sheet = __drift.pool().querySelector('.wf-bubbles__sheet'); const bubbles = sheet ? Array.from(sheet.querySelectorAll('.wf-bubble')) : []; return [__drift.el().getAttribute('role'), __drift.el().getAttribute('aria-label'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), !!sheet, sheet && sheet.getAttribute('aria-hidden'), sheet && sheet.hasAttribute('data-water-ui'), bubbles.length, bubbles.every((b) => b.getAttribute('aria-hidden') === 'true' && b.style.getPropertyValue('--wf-bubble-x') !== '' && b.style.getPropertyValue('--wf-bubble-size') !== '' && b.style.getPropertyValue('--wf-bubble-delay') !== '' && b.style.getPropertyValue('--wf-bubble-drift') !== '')]; }"),
               ["status", "Loading tide report", "loading", "loading", True, "true", True, 7, True])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)",
                  (not bad["ok"]) and "bubble loader has no state" in bad.get("error", ""), bad.get("error"), "bubble loader has no state \u2014 it is display-only")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "bubble loader has no state" in bad.get("error", ""), bad.get("error"), "bubble loader has no state \u2014 it is display-only")
    elif kind == "driptooltip":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "trigger fill is .44", init["fill"], 0.44, 0.02)
        rec.eq(g, pre + "initial driptooltip fields",
               [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["source"], init["ctrl"]["bubbleId"], init["ctrl"]["percent"]],
               ["hidden", False, "tide-drip-source", None, 0.44])
        rec.eq(g, pre + "source span is hidden while mounted and aria-describedby points at it",
               page.evaluate("() => { const s = document.getElementById('tide-drip-source'); return [__drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.el().getAttribute('aria-describedby'), !!s && s.hasAttribute('hidden'), s && s.getAttribute('role')]; }"),
               ["hidden", "hidden", "tide-drip-source", True, "tooltip"])
        page.evaluate("() => { window.__drift.dtEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.dtEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'shown')")
        rec.check(g, pre + "setState('shown') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=3000)
        rec.eq(g, pre + "getState returns shown", page.evaluate("() => window.waterflow.getState(__drift.el())"), "shown")
        rec.check(g, pre + "trigger fill stays .44", wait_fill(page, kind, 0.44, 0.02), page.evaluate("() => __drift.fill()"), 0.44)
        rec.eq(g, pre + "bubble is a body-level drip tooltip portal with role=tooltip, drop and text",
               page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip[role=\"tooltip\"]'); const c = __drift.ctrl(); if (!b) return null; const drop = b.querySelector('.wf-tooltip__drop'); const text = b.querySelector('.wf-tooltip__text'); return [b.hasAttribute('data-water-open'), b.id === c.bubbleId, /^wf-tip-/.test(b.id), !!drop && drop.getAttribute('aria-hidden') === 'true', text ? text.textContent : null, b.style.getPropertyValue('--wf-fill').trim()]; }"),
               [True, True, True, True, "One drop every four seconds.", "0.6600"])
        rec.check(g, pre + "aria-describedby points at the bubble while shown and state attrs say shown",
                  page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip[role=\"tooltip\"]'); return [__drift.el().getAttribute('aria-describedby') === b.id, __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]; }") == [True, "shown", "shown"],
                  page.evaluate("() => ({ described: __drift.el().getAttribute('aria-describedby'), state: __drift.el().getAttribute('data-water-state') })"), [True, "shown", "shown"])
        ev = page.evaluate("() => window.__drift.dtEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state shown carries state/open and the tooltip source id",
                  bool(ev and ev.get("state") == "shown" and ev.get("open") is True and ev.get("source") == "tide-drip-source"), ev,
                  {"state": "shown", "open": True, "source": "tide-drip-source"})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=3000)
        rec.eq(g, pre + "getState returns hidden", page.evaluate("() => window.waterflow.getState(__drift.el())"), "hidden")
        rec.check(g, pre + "bubble closes and aria-describedby is restored",
                  page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip'); return [b ? b.hasAttribute('data-water-open') : null, __drift.el().getAttribute('aria-describedby'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]; }") == [False, "tide-drip-source", "hidden", "hidden"],
                  page.evaluate("() => ({ described: __drift.el().getAttribute('aria-describedby'), state: __drift.el().getAttribute('data-water-state') })"), [False, "tide-drip-source", "hidden", "hidden"])
        ev = page.evaluate("() => window.__drift.dtEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state hidden carries state/open and the tooltip source id",
                  bool(ev and ev.get("state") == "hidden" and ev.get("open") is False and ev.get("source") == "tide-drip-source"), ev,
                  {"state": "hidden", "open": False, "source": "tide-drip-source"})
        bad = page.evaluate("() => __drift.callResult('setState', 'peek')")
        rec.check(g, pre + "invalid state throws drip tooltip message",
                  (not bad["ok"]) and 'Waterflow.setState: drip tooltip state must be true, false, "shown" or "hidden"' in bad.get("error", ""), bad.get("error"),
                  "throws drip tooltip state must be true, false, ...")
    elif kind == "fountainmenu":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .30", init["fill"], 0.30, 0.03)
        rec.eq(g, pre + "initial fountainmenu fields",
               [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["items"], init["ctrl"]["activeIndex"], init["ctrl"]["percent"]],
               ["closed", False, 3, -1, 0.30])
        rec.eq(g, pre + "trigger ARIA and hidden source list at mount",
               page.evaluate("() => [__drift.el().getAttribute('aria-haspopup'), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('aria-controls'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), document.getElementById('tide-fountain-list').hasAttribute('hidden')]"),
               ["menu", "false", "tide-fountain-list", "closed", "closed", True])
        page.evaluate("() => { window.__drift.fmEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.fmEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        rec.check(g, pre + "setState('open') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=3000)
        rec.check(g, pre + "open fill is .92", wait_fill(page, kind, 0.92, 0.03), page.evaluate("() => __drift.fill()"), 0.92)
        rec.eq(g, pre + "aria-expanded and state follow open",
               page.evaluate("() => [__drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), __drift.ctrl().items, window.waterflow.getState(__drift.el())]"),
               ["true", "open", "open", 3, True])
        rec.eq(g, pre + "portal is a body-level fountain menu with three decorative jets and real menuitem rows",
               page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-menu.wf-fountainmenu[role=\"menu\"]'); if (!m) return null; const jets = Array.from(m.querySelectorAll('.wf-fountainmenu__jet')); const rows = Array.from(m.querySelectorAll('.wf-selectmenu__option')); return [m.hasAttribute('data-water-open'), m.getAttribute('data-water-kind'), jets.length, jets.every((j) => j.getAttribute('aria-hidden') === 'true'), rows.map((r) => [r.tagName, r.getAttribute('role'), r.getAttribute('tabindex')]), rows.map((r) => r.disabled === true || r.getAttribute('aria-disabled') === 'true'), rows.every((r) => r.id && r.id.startsWith(m.id + '-item-'))]; }"),
               [True, "selectmenu", 3, True, [["A", "menuitem", "-1"], ["A", "menuitem", "-1"], ["BUTTON", "menuitem", "-1"]], [False, False, True], True])
        ev = page.evaluate("() => window.__drift.fmEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state open carries state/open/source api",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "api"), ev, {"state": "open", "open": True, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', false)")
        rec.check(g, pre + "setState(false) accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "closed fill returns to .30", wait_fill(page, kind, 0.30, 0.03), page.evaluate("() => __drift.fill()"), 0.30)
        rec.eq(g, pre + "closing clears aria-expanded, active row and getState",
               page.evaluate("() => [__drift.ctrl().open, __drift.ctrl().activeIndex, __drift.el().getAttribute('aria-expanded'), __drift.el().hasAttribute('aria-activedescendant'), window.waterflow.getState(__drift.el())]"),
               [False, -1, "false", False, False])
        ev = page.evaluate("() => window.__drift.fmEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state closed carries state/open/source api",
                  bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "api"), ev, {"state": "closed", "open": False, "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 'ajar')")
        rec.check(g, pre + "invalid state throws fountain menu message",
                  (not bad["ok"]) and 'Waterflow.setState: fountain menu state must be true, false, "open" or "closed"' in bad.get("error", ""), bad.get("error"),
                  "throws fountain menu state must be true, false, ...")
    elif kind == "streamlist":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .42", init["fill"], 0.42, 0.02)
        rec.eq(g, pre + "initial selection read from aria-current",
               [init["ctrl"]["state"], init["ctrl"]["selectedIndex"], init["ctrl"]["selectedLabel"], init["ctrl"]["href"], init["ctrl"]["rows"], init["ctrl"]["activeRow"], init["ctrl"]["percent"]],
               ["selected", 0, "North mole light", "#live-sample", 3, 0, 0.42])
        rec.eq(g, pre + "lens and ribbon are decorative and click-through",
               page.evaluate("() => { const l = __drift.pool().querySelector('.wf-list__lens'); const r = __drift.pool().querySelector('.wf-streamlist__ribbon'); return [l ? [l.getAttribute('aria-hidden'), l.hasAttribute('data-water-ui'), getComputedStyle(l).pointerEvents] : null, r ? [r.getAttribute('aria-hidden'), r.hasAttribute('data-water-ui'), getComputedStyle(r).pointerEvents] : null]; }"),
               [["true", True, "none"], ["true", True, "none"]])
        page.evaluate("() => { window.__drift.slEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.slEv.push(e.detail)); return true; }")
        page.evaluate("() => __drift.el().querySelector('[data-water-value=\"east\"]').click()")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 1; }", timeout=2500)
        rec.eq(g, pre + "clicking the east button selects it with aria-pressed and data-water-selected",
               page.evaluate("() => { const east = document.querySelector('#tide-stream-list [data-water-value=\"east\"]'); const north = document.querySelector('#tide-stream-list [data-water-value=\"north\"]'); return [__drift.ctrl().selectedLabel, east.getAttribute('aria-pressed'), east.hasAttribute('data-water-selected'), north.hasAttribute('aria-current'), north.hasAttribute('data-water-selected')]; }"),
               ["East channel buoy", "true", True, False, False])
        ev = page.evaluate("() => window.__drift.slEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state carries selected with index/value/href/label/previous/percent/source click",
                  bool(ev and ev.get("state") == "selected" and ev.get("index") == 1 and ev.get("value") == "east" and ev.get("href") is None and ev.get("label") == "East channel buoy" and ev.get("selected") is True and ev.get("previous") == 0 and abs(ev.get("percent", 0) - 0.42) < 0.001 and ev.get("source") == "click"), ev,
                  {"state": "selected", "index": 1, "value": "east", "label": "East channel buoy", "previous": 0, "source": "click"})
        r = page.evaluate("() => __drift.callResult('setState', 'south')")
        rec.check(g, pre + "setState('south') selects by data-water-value", r["ok"] and page.evaluate("() => [__drift.ctrl().selectedIndex, __drift.ctrl().selectedLabel, window.waterflow.getState(__drift.el())]") == [2, "South reef cardinals", 2], r, {"ok": True})
        ev = page.evaluate("() => window.__drift.slEv.slice(-1)[0] || null")
        rec.check(g, pre + "API selection reports source api",
                  bool(ev and ev.get("state") == "selected" and ev.get("value") == "south" and ev.get("index") == 2 and ev.get("previous") == 1 and abs(ev.get("percent", 0) - 0.42) < 0.001 and ev.get("source") == "api"), ev, {"value": "south", "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', null)")
        rec.check(g, pre + "setState(null) clears the selection",
                  r["ok"] and page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().selectedIndex, __drift.pool().getAttribute('data-water-state'), document.querySelectorAll('#tide-stream-list [data-water-selected]').length, Array.from(document.querySelectorAll('#tide-stream-list .wf-list__row')).map((b) => b.getAttribute('aria-pressed') || b.getAttribute('aria-current'))]") == ["ready", -1, "ready", 0, [None, "false", "false"]], r, {"ok": True})
        ev = page.evaluate("() => window.__drift.slEv.slice(-1)[0] || null")
        rec.check(g, pre + "clearing event reports state cleared and value null",
                  bool(ev and ev.get("state") == "cleared" and ev.get("index") == -1 and ev.get("value") is None and ev.get("selected") is False and abs(ev.get("percent", 0) - 0.42) < 0.001 and ev.get("source") == "api"), ev, {"state": "cleared", "value": None})
        bad = page.evaluate("() => __drift.callResult('setState', 'nope')")
        rec.check(g, pre + "unknown row throws Waterflow.setState",
                  (not bad["ok"]) and "Waterflow.setState: list state must be a row index, value, label, href, element or null" in bad.get("error", ""), bad.get("error"), "throws list state must be a row index, ...")
        bad = page.evaluate("() => __drift.callResult('setState', 99)")
        rec.check(g, pre + "out-of-range row throws Waterflow.setState",
                  (not bad["ok"]) and "Waterflow.setState: list state must be a row index, value, label, href, element or null" in bad.get("error", ""), bad.get("error"), "throws list state must be a row index, ...")
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "restoring setState(0) accepted",
                  r["ok"] and page.evaluate("() => [__drift.ctrl().selectedIndex, document.querySelector('#tide-stream-list [data-water-value=\"north\"]').getAttribute('aria-current'), document.querySelector('#tide-stream-list [data-water-value=\"north\"]').hasAttribute('data-water-selected')]") == [0, "true", True], r, {"ok": True})
    elif kind == "puddledialog":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "closed fill is .38", init["fill"], 0.38, 0.02)
        rec.eq(g, pre + "closed puddledialog fields",
               [init["ctrl"]["state"], init["ctrl"]["open"], init["ctrl"]["dialogId"], init["ctrl"]["percent"]],
               ["closed", False, "tide-puddle-dialog", 0.38])
        rec.eq(g, pre + "trigger ARIA and puddle dialog marker with copied theme tokens at mount",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [__drift.el().getAttribute('aria-haspopup'), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('aria-controls'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), d.getAttribute('data-water-dialog'), d.open, d.style.getPropertyValue('--wf-w-base').trim() !== '', d.getAttribute('aria-labelledby'), d.getAttribute('aria-describedby')]; }"),
               ["dialog", "false", "tide-puddle-dialog", "closed", "closed", "puddle", False, True, "tide-puddle-title", "tide-puddle-body"])
        page.evaluate("() => { window.__drift.pdStateEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.pdStateEv.push(e.detail)); return true; }")
        r = page.evaluate("() => __drift.callResult('setState', 'open')")
        rec.check(g, pre + "setState('open') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=3000)
        rec.check(g, pre + "open fill is .92", wait_fill(page, kind, 0.92, 0.03), page.evaluate("() => __drift.fill()"), 0.92)
        rec.eq(g, pre + "native dialog is open (showModal) and aria-expanded follows",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [d.open, d.getAttribute('data-water-dialog'), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), window.waterflow.getState(__drift.el())]; }"),
               [True, "puddle", "true", "open", "open", True])
        ev = page.evaluate("() => window.__drift.pdStateEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state open carries open/source api",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "api"), ev, {"state": "open", "open": True, "source": "api"})
        r = page.evaluate("() => __drift.callResult('setState', 'closed')")
        rec.check(g, pre + "setState('closed') accepted", r["ok"], r, {"ok": True})
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=3000)
        rec.check(g, pre + "closed fill returns to .38", wait_fill(page, kind, 0.38, 0.03), page.evaluate("() => __drift.fill()"), 0.38)
        rec.check(g, pre + "native dialog is closed and focus returns to the trigger",
                  page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [d.open, document.activeElement === __drift.el(), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state'), window.waterflow.getState(__drift.el())]; }") == [False, True, "false", "closed", "closed", False],
                  page.evaluate("() => ({ open: document.getElementById('tide-puddle-dialog').open, active: document.activeElement && document.activeElement.id, state: __drift.el().getAttribute('data-water-state') })"),
                  {"open": False, "active": "tide-puddle-trigger", "state": "closed"})
        ev = page.evaluate("() => window.__drift.pdStateEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state closed carries state closed/source api",
                  bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "api"), ev, {"state": "closed", "open": False, "source": "api"})
        bad = page.evaluate("() => __drift.callResult('setState', 'ajar')")
        rec.check(g, pre + "invalid state throws puddle dialog message",
                  (not bad["ok"]) and 'Waterflow.setState: puddle dialog state must be true, false, "open" or "closed"' in bad.get("error", ""), bad.get("error"),
                  "throws puddle dialog state must be true, false, ...")
    elif kind == "frozen":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "frozen fill is .18", init["fill"], 0.18, 0.02)
        rec.eq(g, pre + "initial frozen fields", [init["ctrl"]["state"], init["ctrl"]["frozen"], init["ctrl"]["percent"]], ["frozen", True, 0.18])
        rec.eq(g, pre + "frozen state locks the button with aria-disabled and data-water-frozen without native disabled",
               page.evaluate("() => [__drift.el().tagName, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-disabled'), __drift.el().getAttribute('data-water-frozen'), __drift.el().hasAttribute('disabled'), __drift.el().getAttribute('aria-busy'), __drift.pool().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-frozen'), __drift.el().querySelector('.wf-button__label') ? __drift.el().querySelector('.wf-button__label').textContent : null]"),
               ["BUTTON", "frozen", "true", "true", False, "false", "frozen", "true", "Frozen valve"])
        page.evaluate("() => { window.__drift.frEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.frEv.push(e.detail)); return true; }")
        page.evaluate("""() => { window.__drift.frCalls = { click: 0, mouseup: 0 }; __drift.el().addEventListener('click', () => window.__drift.frCalls.click++); __drift.el().addEventListener('mouseup', () => window.__drift.frCalls.mouseup++); __drift.el().click(); __drift.el().dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true })); return true; }""")
        rec.eq(g, pre + "the frozen guard swallows clicks and mouseup before the control's listeners run",
               page.evaluate("() => window.__drift.frCalls"), {"click": 0, "mouseup": 0})
        r = page.evaluate("() => __drift.callResult('setState', 'thawed')")
        rec.check(g, pre + "setState('thawed') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "active fill is .62", wait_fill(page, kind, 0.62, 0.03), page.evaluate("() => __drift.fill()"), 0.62)
        rec.eq(g, pre + "thawing removes aria-disabled and data-water-frozen and switches to active",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().frozen, __drift.ctrl().percent, __drift.el().getAttribute('data-water-state'), __drift.el().hasAttribute('aria-disabled'), __drift.el().hasAttribute('data-water-frozen'), __drift.pool().getAttribute('data-water-state'), __drift.pool().hasAttribute('data-water-frozen'), window.waterflow.getState(__drift.el())]"),
               ["active", False, 0.62, "active", False, False, "active", False, False])
        ev = page.evaluate("() => window.__drift.frEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state active carries frozen false, percent .62 and source api",
                  bool(ev and ev.get("state") == "active" and ev.get("frozen") is False and abs(ev.get("percent", 0) - 0.62) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "active", "frozen": False, "percent": 0.62, "source": "api"})
        page.evaluate("() => __drift.el().dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }))")
        rec.eq(g, pre + "after thawing the guard lets mouse events through", page.evaluate("() => window.__drift.frCalls"), {"click": 0, "mouseup": 1})
        r = page.evaluate("() => __drift.callResult('setState', 'frozen')")
        rec.check(g, pre + "setState('frozen') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "frozen fill returns to .18", wait_fill(page, kind, 0.18, 0.03), page.evaluate("() => __drift.fill()"), 0.18)
        rec.eq(g, pre + "refreezing restores aria-disabled and data-water-frozen",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().frozen, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-disabled'), __drift.el().getAttribute('data-water-frozen'), __drift.pool().getAttribute('data-water-frozen'), window.waterflow.getState(__drift.el())]"),
               ["frozen", True, "frozen", "true", "true", "true", True])
        ev = page.evaluate("() => window.__drift.frEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state frozen carries frozen true, percent .18 and source api",
                  bool(ev and ev.get("state") == "frozen" and ev.get("frozen") is True and abs(ev.get("percent", 0) - 0.18) < 0.001 and ev.get("source") == "api"), ev,
                  {"state": "frozen", "frozen": True, "percent": 0.18, "source": "api"})
        r = page.evaluate("() => { try { window.waterflow.setState(__drift.el(), { frozen: false }); return { ok: true, state: __drift.el().getAttribute('data-water-state') }; } catch (e) { return { ok: false, error: String(e.message || e) }; } }")
        rec.check(g, pre + "setState(el, { frozen: false }) thaws through setFrozen",
                  r["ok"] and r.get("state") == "active" and page.evaluate("() => [__drift.ctrl().frozen, __drift.el().querySelector('.wf-button__label') !== null]") == [False, True], r, {"ok": True, "state": "active"})
        r = page.evaluate("() => { try { const ret = window.waterflow.setFrozen(__drift.el(), true); return { ok: true, ret: ret === window.waterflow, state: __drift.el().getAttribute('data-water-state') }; } catch (e) { return { ok: false, error: String(e.message || e) }; } }")
        rec.check(g, pre + "setFrozen(el, true) refreezes any control and returns the instance",
                  r["ok"] and r.get("ret") is True and r.get("state") == "frozen" and page.evaluate("() => __drift.ctrl().frozen === true"), r, {"ok": True, "ret": True, "state": "frozen"})
        bad = page.evaluate("() => __drift.callResult('setState', 'melting')")
        rec.check(g, pre + "invalid frozen state throws frozen state message",
                  (not bad["ok"]) and 'Waterflow.setState: frozen state must be true, false, "frozen" or "thawed"' in bad.get("error", ""), bad.get("error"),
                  "throws frozen state must be true, false, ...")
        bad = page.evaluate("() => __drift.callResult('setFrozen', 'yes')")
        rec.check(g, pre + "non-boolean setFrozen throws Waterflow.setFrozen",
                  (not bad["ok"]) and "Waterflow.setFrozen: frozen must be true or false" in bad.get("error", ""), bad.get("error"),
                  "throws Waterflow.setFrozen: frozen must be true or false")
        bad = page.evaluate("() => { try { window.waterflow.setFrozen('#missing', true); return { ok: true }; } catch (e) { return { ok: false, error: String(e.message || e) }; } }")
        rec.check(g, pre + "setFrozen on an unknown control throws",
                  (not bad["ok"]) and "Waterflow.setFrozen: control not found in this instance" in bad.get("error", ""), bad.get("error"),
                  "throws Waterflow.setFrozen: control not found in this instance")
    elif kind == "rain":
        # The live sample now sits at the top of the page, so scroll it out of
        # view first (bottom of the page) to observe the paused state.
        page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'paused'; }", timeout=3000)
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .50", init["fill"], 0.50, 0.02)
        rec.eq(g, pre + "rain fields while off-screen",
               [init["ctrl"]["state"], init["ctrl"]["paused"], init["ctrl"]["drops"], init["ctrl"]["percent"]],
               ["paused", True, 18, 0.50])
        rec.eq(g, pre + "paused attributes, role and label kept; sheet holds eighteen decorative drops",
               page.evaluate("() => { const s = __drift.pool().querySelector('.wf-rain__sheet'); const drops = s ? Array.from(s.querySelectorAll('.wf-rain__drop')) : []; const first = drops[0]; return [__drift.el().getAttribute('role'), __drift.el().getAttribute('aria-label'), __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('data-water-paused'), __drift.pool().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-paused'), !!s, s && s.getAttribute('aria-hidden'), s && s.hasAttribute('data-water-ui'), drops.length, drops.every((d) => d.getAttribute('aria-hidden') === 'true'), !!first && ['--wf-rain-x', '--wf-rain-delay', '--wf-rain-dur', '--wf-rain-len'].every((p) => first.style.getPropertyValue(p) !== '')]; }"),
               ["img", "Rain falling over the harbour", "paused", "true", "paused", "true", True, "true", True, 18, True, True])
        page.evaluate("() => { window.__drift.raEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.raEv.push(e.detail)); return true; }")
        page.evaluate("() => document.getElementById('tide-rain').scrollIntoView({ block: 'center' })")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'falling' && c.paused === false; }", timeout=3500)
        rec.eq(g, pre + "scrolling into view resumes falling and clears data-water-paused",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().paused, __drift.el().getAttribute('data-water-state'), __drift.el().hasAttribute('data-water-paused'), __drift.pool().getAttribute('data-water-state'), __drift.pool().hasAttribute('data-water-paused')]"),
               ["falling", False, "falling", False, "falling", False])
        ev = page.evaluate("() => window.__drift.raEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state falling carries paused false, drops 18, percent .5 and source visibility",
                  bool(ev and ev.get("state") == "falling" and ev.get("paused") is False and ev.get("drops") == 18 and abs(ev.get("percent", 0) - 0.5) < 0.001 and ev.get("source") == "visibility"), ev,
                  {"state": "falling", "paused": False, "drops": 18, "percent": 0.5, "source": "visibility"})
        page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'paused' && c.paused === true; }", timeout=3500)
        rec.eq(g, pre + "scrolling out of view pauses again with data-water-paused",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().paused, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('data-water-paused'), __drift.pool().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-paused'), __drift.fill()]"),
               ["paused", True, "paused", "true", "paused", "true", 0.5])
        ev = page.evaluate("() => window.__drift.raEv.slice(-1)[0] || null")
        rec.check(g, pre + "waterflow:state paused carries paused true, drops 18, percent .5 and source visibility",
                  bool(ev and ev.get("state") == "paused" and ev.get("paused") is True and ev.get("drops") == 18 and abs(ev.get("percent", 0) - 0.5) < 0.001 and ev.get("source") == "visibility"), ev,
                  {"state": "paused", "paused": True, "drops": 18, "percent": 0.5, "source": "visibility"})
        bad = page.evaluate("() => __drift.callResult('setState', 'paused')")
        rec.check(g, pre + "setState throws (display-only)",
                  (not bad["ok"]) and "rain layer has no state" in bad.get("error", ""), bad.get("error"), "rain layer has no state \u2014 it is display-only")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "rain layer has no state" in bad.get("error", ""), bad.get("error"), "rain layer has no state \u2014 it is display-only")
    elif kind == "tidechart":
        init = state_initial(rec, g, pre, page, kind)
        rec.close(g, pre + "constant fill is .44", init["fill"], 0.44, 0.02)
        rec.eq(g, pre + "tidechart fields", [init["ctrl"]["state"], init["ctrl"]["points"], init["ctrl"]["highs"], init["ctrl"]["lows"], init["ctrl"]["percent"]], ["ready", 11, 4, 4, 0.44])
        rec.eq(g, pre + "figure keeps aria-labelledby, svg polyline and figcaption with ready state",
               page.evaluate("() => [__drift.el().tagName, __drift.el().getAttribute('aria-labelledby'), !!document.getElementById('tide-chart-heading'), !!__drift.el().querySelector('svg polyline'), !!__drift.el().querySelector('figcaption'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]"),
               ["FIGURE", "tide-chart-heading", True, True, True, "ready", "ready"])
        bad = page.evaluate("() => __drift.callResult('setState', 'ready')")
        rec.check(g, pre + "setState throws (display-only)",
                  (not bad["ok"]) and "tide chart has no state" in bad.get("error", ""), bad.get("error"), "tide chart has no state \u2014 it is display-only")
        bad = page.evaluate("() => __drift.callResult('getState')")
        rec.check(g, pre + "getState throws",
                  (not bad["ok"]) and "tide chart has no state" in bad.get("error", ""), bad.get("error"), "tide chart has no state \u2014 it is display-only")

    # CSS custom property mirrors the fill for every CSS-fill kind except Tabs
    # (its indicator is driven by --wf-tab-x/--wf-tab-w and the pool fill stays 0).
    if kind in CSS_FILL_KINDS and kind not in (PORTAL_KIND, "tabs"):
        pv = page.evaluate("() => __drift.fill()")
        rec.check(g, pre + "--wf-fill is written on the pool", pv is not None, pv, "number 0..1")


FOCUS_TARGETS = {
    "button": '#page .wf-pool[data-water-kind="button"] > [data-water]',
    "slider": '#page .wf-pool[data-water-kind="slider"] > [data-water]',
    "switch": '#page .wf-pool[data-water-kind="switch"] > [data-water]',
    "tabs": '#page .wf-pool[data-water-kind="tabs"] [role="tab"][aria-selected="true"]',
    "field": '#page .wf-pool[data-water-kind="field"] > [data-water]',
    "radios": '#page .wf-pool[data-water-kind="radios"] label:has(input:checked)',
    "disclosure": '#page .wf-pool[data-water-kind="disclosure"] > [data-water]',
    "checkbox": '#page .wf-pool[data-water-kind="checkbox"] > [data-water]',
    "select": '#page .wf-pool[data-water-kind="select"] > [data-water]',
    "toggle": '#page .wf-pool[data-water-kind="toggle"] > [data-water] button[aria-pressed]',
    "textarea": '#page .wf-pool[data-water-kind="textarea"] > [data-water]',
    "menu": '#page .wf-pool[data-water-kind="menu"] > [data-water]',
    "dialog": '#page .wf-pool[data-water-kind="dialog"] > [data-water]',
    "tooltip": '#page .wf-pool[data-water-kind="tooltip"] > [data-water]',
    "combobox": '#page .wf-pool[data-water-kind="combobox"] > [data-water]',
    "table": '#page .wf-pool[data-water-kind="table"] .wf-table__scroller',
    "card": '#page .wf-pool[data-water-kind="card"] a[href]',
    "number": '#page .wf-pool[data-water-kind="number"] > [data-water]',
    "code": '#page .wf-pool[data-water-kind="code"] > [data-water] input',
    "search": '#page .wf-pool[data-water-kind="search"] > [data-water]',
    "date": '#page .wf-pool[data-water-kind="date"] > [data-water]',
    "time": '#page .wf-pool[data-water-kind="time"] > [data-water]',
    "color": '#page .wf-pool[data-water-kind="color"] > [data-water]',
    "filedrop": '#page .wf-pool[data-water-kind="filedrop"] > [data-water]',
    "range": '#page .wf-pool[data-water-kind="range"] > [data-water] input[type="range"]',
    "rating": '#page .wf-pool[data-water-kind="rating"] label:has(input:checked)',
    "tag": '#page .wf-pool[data-water-kind="tag"] > [data-water] .wf-tags__entry',
    "password": '#page .wf-pool[data-water-kind="password"] > [data-water]',
    "calendar": '#page .wf-pool[data-water-kind="calendar"] .wf-calendar__day[tabindex="0"]',
    "breadcrumb": '#page .wf-pool[data-water-kind="breadcrumb"] a[href]',
    "pagination": '#page .wf-pool[data-water-kind="pagination"] a[aria-current="page"]',
    "stepper": '#page .wf-pool[data-water-kind="stepper"] [data-water-step][aria-current="step"]',
    "tree": '#page .wf-pool[data-water-kind="tree"] [role="treeitem"][tabindex="0"]',
    "bottomtabs": '#page .wf-pool[data-water-kind="bottomtabs"] [role="tab"][aria-selected="true"]',
    "commandpalette": '#page .wf-pool[data-water-kind="commandpalette"] > [data-water]',
    "toc": '#page .wf-pool[data-water-kind="toc"] a[href]',
    "notifications": '#page .wf-pool[data-water-kind="notifications"] .wf-notif__bell',
    "drawer": '#page .wf-pool[data-water-kind="drawer"] > [data-water]',
    "popover": '#page .wf-pool[data-water-kind="popover"] > [data-water]',
    "alert": '#page .wf-pool[data-water-kind="alert"] .wf-alert__dismiss',
    "empty": '#page .wf-pool[data-water-kind="empty"] .wf-empty__action',
    "datagrid": '#page .wf-pool[data-water-kind="datagrid"] td[tabindex="0"]',
    "accordion": '#page .wf-pool[data-water-kind="accordion"] > [data-water]',
    "list": '#page .wf-pool[data-water-kind="list"] a.wf-list__row',
    "timeline": '#page .wf-pool[data-water-kind="timeline"] a[href]',
    "codeblock": '#page .wf-pool[data-water-kind="codeblock"] .wf-codeblock__copy',
    "carousel": '#page .wf-pool[data-water-kind="carousel"] .wf-carousel__next',
    "imagezoom": '#page .wf-pool[data-water-kind="imagezoom"] .wf-imagezoom__trigger',
    "scrollarea": '#page .wf-pool[data-water-kind="scrollarea"] > [data-water]',
    "split": '#page .wf-pool[data-water-kind="split"] .wf-split__handle',
    "backtotop": '#page .wf-pool[data-water-kind="backtotop"] > [data-water]',
    "driptooltip": '#page .wf-pool[data-water-kind="driptooltip"] > [data-water]',
    "fountainmenu": '#page .wf-pool[data-water-kind="fountainmenu"] > [data-water]',
    "streamlist": '#page .wf-pool[data-water-kind="streamlist"] a.wf-list__row',
    "puddledialog": '#page .wf-pool[data-water-kind="puddledialog"] > [data-water]',
    "frozen": '#page .wf-pool[data-water-kind="frozen"] > [data-water]',
}


TAB_STOP_FILTER_JS = r"""
          const focusableSel = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
          const nativeRadioTabStop = (el) => {
            if (!(el.tagName === 'INPUT' && el.type === 'radio') || !el.name) return true;
            const scope = el.form || document;
            const nm = (window.CSS && CSS.escape) ? CSS.escape(el.name) : String(el.name).replace(/[^A-Za-z0-9_-]/g, '');
            const grp = Array.from(scope.querySelectorAll('input[type="radio"][name="' + nm + '"]'));
            if (grp.length < 2) return true;
            const checked = grp.find((r) => r.checked);
            return checked ? el === checked : el === grp[0];
          };
          const focusableList = () => Array.from(document.querySelectorAll(focusableSel)).filter((el) => {
            const cs = getComputedStyle(el);
            return el.tabIndex >= 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
              && el.getClientRects().length > 0 && nativeRadioTabStop(el);
          });
"""


def keyboard_focus(page, selector):
    ok = page.evaluate(
        "(sel) => {" + TAB_STOP_FILTER_JS + """
          const list = focusableList();
          const target = document.querySelector(sel);
          if (!target) return { ok: false, why: 'no target' };
          const idx = list.findIndex((el) => el === target || target.contains(el));
          if (idx < 0) return { ok: false, why: 'not focusable' };
          if (idx === 0) return { ok: false, why: 'no predecessor' };
          list[idx - 1].focus();
          return { ok: true };
        }""",
        selector,
    )
    if not ok.get("ok"):
        return ok
    page.keyboard.press("Tab")
    # Let the browser's focus scroll (Tab may scroll the target into view) run
    # its scroll event before the caller opens a portal; portal outside-close
    # closes on window scroll, so a late scroll event would race the open.
    page.wait_for_timeout(240)
    landed = page.evaluate(
        """(sel) => {
          const target = document.querySelector(sel);
          const a = document.activeElement;
          if (!target) return false;
          return target === a || target.contains(a);
        }""",
        selector,
    )
    return {"ok": bool(landed), "why": None if landed else "Tab did not land on the target"}


def keyboard_tab_after(page, selector):
    """WebKit's engine default skips links in the Tab order. Focus the
    focusable just before the target, press Tab, and confirm focus moved past
    the target rather than landing on it (mirrors verify_final's convention)."""
    info = page.evaluate(
        "(sel) => {" + TAB_STOP_FILTER_JS + """
          const list = focusableList();
          const target = document.querySelector(sel);
          if (!target) return { ok: false, why: 'no target' };
          const idx = list.findIndex((el) => el === target || target.contains(el));
          if (idx < 0) return { ok: false, why: 'not focusable' };
          if (idx === 0) return { ok: false, why: 'no predecessor' };
          if (!list[idx + 1]) return { ok: false, why: 'no successor' };
          list[idx - 1].focus();
          return { ok: true };
        }""",
        selector,
    )
    if not info.get("ok"):
        return info
    page.keyboard.press("Tab")
    return page.evaluate(
        "(sel) => {" + TAB_STOP_FILTER_JS + """
          const a = document.querySelector(sel);
          const act = document.activeElement;
          if (!a || !act) return { ok: false, why: 'missing active element' };
          if (act === a || a.contains(act)) return { ok: false, why: 'Tab landed on the link' };
          const list = focusableList();
          const idx = list.indexOf(act);
          const targetIdx = list.findIndex((el) => el === a || a.contains(el));
          return { ok: idx > targetIdx, why: idx > targetIdx ? null : 'focus did not move past the link',
                   active: act.tagName + (act.id ? '#' + act.id : '') };
        }""",
        selector,
    )


def focus_ring_state(page, selector):
    return page.evaluate(
        """(sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const radio = el.matches('label') ? el.querySelector('input[type=radio]') : (el.matches('input[type=radio]') ? el : null);
          const ringEl = radio ? (radio.closest('label') || radio) : el;
          const cs = getComputedStyle(ringEl);
          const fv = radio ? radio.matches(':focus-visible') : el.matches(':focus-visible');
          return { focusVisible: fv, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth,
                   boxShadow: cs.boxShadow, outlineColor: cs.outlineColor };
        }""",
        selector,
    )


def run_interaction(rec: Recorder, b: str, page, slug: str, kind: str, browser_name: str):
    g = f"{b}.interaction"
    pre = f"{slug}: "

    def pf():
        return page.evaluate("() => (__drift.poolDbg() || {}).fill")

    if kind not in FOCUS_KINDS:
        # Progress / meter / toast are not focusable unless authored.
        authored_positive = page.evaluate(
            """(kind) => {
              const p = document.querySelector('#page .wf-pool[data-water-kind="' + kind + '"]');
              const nodes = p ? [p.querySelector('[data-water]')] : [];
              return nodes.some((el) => el && el.tabIndex > 0);
            }""",
            kind,
        )
        rec.check(g, pre + "non-interactive kind has no positive tabindex", authored_positive is False, authored_positive, False)
        return

    target = FOCUS_TARGETS[kind]
    kf = keyboard_focus(page, target)
    link_kinds = ("card", "breadcrumb", "pagination", "bottomtabs", "toc", "empty", "list", "timeline", "streamlist")
    if kind in link_kinds and browser_name == "webkit" and not kf.get("ok"):
        # WebKit's engine default leaves links out of the sequential Tab order
        # (verify_final records the same convention: "WebKit skips links on
        # Tab"). Assert the documented skip, then prove the native anchor still
        # takes focus and paints the same focus-visible ring.
        skip = keyboard_tab_after(page, target)
        rec.check(g, pre + f"WebKit skips links on Tab, so Tab moves past the {kind} link to the next focusable",
                  skip.get("ok"), skip.get("why") or skip.get("active"), "next focusable after the link")
        took = page.evaluate(
            "(sel) => { const a = document.querySelector(sel); if (!a) return false; a.focus(); return document.activeElement === a; }",
            target,
        )
        rec.check(g, pre + f"the {kind}'s native link takes focus directly", took, took, True)
        if not took:
            return
    else:
        rec.check(g, pre + "reachable by keyboard Tab", kf.get("ok"), kf.get("why") or "focused", "focused via Tab")
        if not kf.get("ok"):
            return
    ring = focus_ring_state(page, target)
    rec.check(g, pre + "focus-visible ring: 3px solid outline + ink box-shadow",
              bool(ring and ring.get("focusVisible") and ring.get("outlineStyle") == "solid"
                   and ring.get("outlineWidth") == "3px" and ring.get("boxShadow") not in (None, "none")),
              ring, {"focusVisible": True, "outlineStyle": "solid", "outlineWidth": "3px", "boxShadow": "not none"})

    js_install_drift(page, kind)
    if kind == "button":
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'loading'; }", timeout=3000)
        rec.check(g, pre + "Enter activates the native button", True, page.evaluate("() => __drift.ctrl().state"), "loading")
        page.evaluate("() => __drift.callResult('setState', 'idle')")
    elif kind == "slider":
        before = page.evaluate("() => __drift.el().valueAsNumber")
        page.keyboard.press("ArrowRight")
        after = page.evaluate("() => __drift.el().valueAsNumber")
        rec.check(g, pre + "ArrowRight raises the native range value", after > before, {"before": before, "after": after}, "after > before")
        page.keyboard.press("ArrowLeft")
        rec.check(g, pre + "ArrowLeft lowers it again", page.evaluate("() => __drift.el().valueAsNumber") < after,
                  page.evaluate("() => __drift.el().valueAsNumber"), f"< {after}")
    elif kind == "switch":
        before = page.evaluate("() => __drift.el().checked")
        page.keyboard.press("Space")
        page.wait_for_function("(v) => __drift.el().checked !== v", arg=before, timeout=2000)
        rec.check(g, pre + "Space toggles the native checkbox", page.evaluate("() => __drift.el().checked") != before,
                  page.evaluate("() => __drift.el().checked"), f"!= {before}")
        page.keyboard.press("Space")
    elif kind == "checkbox":
        before = page.evaluate("() => __drift.el().checked")
        page.keyboard.press("Space")
        page.wait_for_function("(v) => __drift.el().checked !== v", arg=before, timeout=2000)
        rec.check(g, pre + "Space toggles the checkbox", page.evaluate("() => __drift.el().checked") != before,
                  page.evaluate("() => __drift.el().checked"), f"!= {before}")
    elif kind == "tabs":
        c0 = page.evaluate("() => __drift.ctrl()")
        n = c0["tabs"]
        before = c0["selectedIndex"]
        page.keyboard.press("ArrowRight")
        page.wait_for_function("(v) => { const c = __drift.ctrl(); return c && c.selectedIndex !== v; }", arg=before, timeout=2500)
        after = page.evaluate("() => __drift.ctrl().selectedIndex")
        rec.eq(g, pre + "ArrowRight moves selection", after, (before + 1) % n)
        page.keyboard.press("End")
        page.wait_for_function("(v) => { const c = __drift.ctrl(); return c && c.selectedIndex === v; }", arg=n - 1, timeout=2500)
        rec.eq(g, pre + "End selects the last tab", page.evaluate("() => __drift.ctrl().selectedIndex"), n - 1)
        page.keyboard.press("Home")
        page.wait_for_timeout(120)
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "field":
        page.keyboard.type("Tide", delay=20)
        got = page.evaluate("() => __drift.el().value")
        rec.check(g, pre + "typing commits to the native value", "Tide" in got, got, "contains 'Tide'")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "radios":
        before = page.evaluate("() => __drift.ctrl().selectedIndex")
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(200)
        after = page.evaluate("() => __drift.ctrl().selectedIndex")
        if after == before:
            page.keyboard.press("ArrowRight")
            page.wait_for_timeout(200)
            after = page.evaluate("() => __drift.ctrl().selectedIndex")
        rec.check(g, pre + "radio group arrow moves selection", after != before, {"before": before, "after": after}, "changes")
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "disclosure":
        before = page.evaluate("() => __drift.el().getAttribute('aria-expanded')")
        page.keyboard.press("Space")
        page.wait_for_function("(v) => __drift.el().getAttribute('aria-expanded') !== v", arg=before, timeout=2500)
        after = page.evaluate("() => __drift.el().getAttribute('aria-expanded')")
        rec.check(g, pre + "Space toggles aria-expanded", after != before, {"before": before, "after": after}, "flips")
        page.keyboard.press("Enter")
        page.wait_for_timeout(150)
        page.evaluate("() => { if (__drift.el().getAttribute('aria-expanded') === 'true') __drift.callResult('setState', 'closed'); }")
    elif kind == "select":
        before = page.evaluate("() => __drift.ctrl().selectedIndex")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => !!document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=2500)
        rec.check(g, pre + "ArrowDown opens the water listbox", True, True, True)
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(120)
        page.keyboard.press("Enter")
        page.wait_for_function("() => !document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=2500)
        page.wait_for_timeout(120)
        after = page.evaluate("() => __drift.ctrl().selectedIndex")
        rec.check(g, pre + "Arrow/Enter changes select selection", after != before, {"before": before, "after": after}, "changes")
        rec.check(g, pre + "focus stays on the real select", page.evaluate("() => document.activeElement === __drift.el()"),
                  page.evaluate("() => document.activeElement && document.activeElement.tagName"), "SELECT")
        page.evaluate("() => __drift.callResult('setState', 0)")
    elif kind == "toggle":
        before = page.evaluate("() => __drift.ctrl().count")
        page.keyboard.press("Space")
        page.wait_for_timeout(250)
        after = page.evaluate("() => __drift.ctrl().count")
        rec.check(g, pre + "Space toggles the focused button", after != before, {"before": before, "after": after}, "changes")
        page.evaluate("() => __drift.callResult('setState', [])")
    elif kind == "textarea":
        page.keyboard.type("Tide", delay=20)
        got = page.evaluate("() => __drift.el().value")
        rec.check(g, pre + "typing commits to the native value", "Tide" in got, got, "contains 'Tide'")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "menu":
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "ArrowDown opens the water menu", True, page.evaluate("() => __drift.ctrl().activeIndex"), "active row")
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-menu[role=\"menu\"] .wf-selectmenu__option')", timeout=2500)
        rows = page.evaluate("() => Array.from(document.querySelectorAll('body > .wf-pool--selectmenu.wf-menu .wf-selectmenu__option')).map((r) => ({ tag: r.tagName, role: r.getAttribute('role'), disabled: r.getAttribute('aria-disabled') === 'true' || r.disabled === true }))")
        rec.check(g, pre + "menu rows are real links/buttons with role=menuitem",
                  len(rows) >= 2 and all(r["role"] == "menuitem" for r in rows) and all(r["tag"] in ("A", "BUTTON") for r in rows), rows, ">= 2 menuitems")
        before_active = page.evaluate("() => __drift.ctrl().activeIndex")
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(150)
        after_active = page.evaluate("() => __drift.ctrl().activeIndex")
        rec.check(g, pre + "ArrowDown moves the active row", after_active != before_active, {"before": before_active, "after": after_active}, "changes")
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.check(g, pre + "Escape closes and keeps focus on the trigger",
                  page.evaluate("() => document.activeElement === __drift.el()"),
                  page.evaluate("() => document.activeElement && document.activeElement.tagName"), "BUTTON")
    elif kind == "dialog":
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "Enter opens the native dialog",
                  page.evaluate("() => document.querySelector('#page dialog[data-water-dialog]').open"), True, True)
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(80)
        rec.check(g, pre + "Escape closes the dialog and focus returns to the trigger",
                  page.evaluate("() => document.activeElement === __drift.el()"),
                  page.evaluate("() => document.activeElement && document.activeElement.id"), "trigger")
    elif kind == "tooltip":
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=2500)
        rec.check(g, pre + "keyboard focus shows the tooltip bubble", True,
                  page.evaluate("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[role=\"tooltip\"][data-water-open]')"), True)
        rec.check(g, pre + "aria-describedby points at the bubble id while shown",
                  page.evaluate("() => { const id = __drift.el().getAttribute('aria-describedby'); const b = document.getElementById(id || ''); return !!(b && b.getAttribute('role') === 'tooltip'); }"), True, True)
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=2500)
        rec.check(g, pre + "Escape hides the tooltip",
                  page.evaluate("() => !document.querySelector('body > .wf-tooltip[data-water-open]')"), False, False)
    elif kind == "combobox":
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[role=\"listbox\"]')", timeout=2500)
        rec.check(g, pre + "ArrowDown opens the water listbox", page.evaluate("() => __drift.ctrl().open"), True, True)
        page.keyboard.type("Reef", delay=25)
        page.wait_for_timeout(200)
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(100)
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.eq(g, pre + "typing filters and Enter commits the option", page.evaluate("() => __drift.el().value"), "Reef Point")
        rec.check(g, pre + "focus stays in the real input", page.evaluate("() => document.activeElement === __drift.el()"),
                  page.evaluate("() => document.activeElement && document.activeElement.tagName"), "INPUT")
        page.evaluate("() => __drift.callResult('setState', '')")
    elif kind == "table":
        before = page.evaluate("() => __drift.ctrl().sortDirection")
        page.keyboard.press("Tab")
        focused = page.evaluate("() => { const a = document.activeElement; return !!(a && a.matches && a.matches('button[data-water-sort]')); }")
        if focused:
            page.keyboard.press("Enter")
            page.wait_for_function("(b) => { const c = __drift.ctrl(); return c && c.sortDirection && c.sortDirection !== b; }", arg=before, timeout=2500)
            rec.check(g, pre + "Tab reaches a sort button and Enter sorts", True,
                      page.evaluate("() => __drift.ctrl().sortDirection"), f"!= {before}")
        else:
            rec.check(g, pre + "Tab reaches a sort button and Enter sorts", False,
                      page.evaluate("() => document.activeElement && document.activeElement.tagName"), "button[data-water-sort]")
    elif kind == "card":
        active_tag = page.evaluate("() => document.activeElement && document.activeElement.tagName")
        rec.check(g, pre + ("the card's native link holds focus after direct focus (WebKit)" if browser_name == "webkit"
                            else "the link inside the card holds focus after Tab"),
                  active_tag == "A", active_tag, "A")
    elif kind == "rating":
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === 3; }", timeout=2500)
        rec.eq(g, pre + "ArrowLeft moves native radio selection to 3", page.evaluate("() => __drift.ctrl().value"), 3)
        expected = 0.16 + 0.78 * 3 / 5
        rec.check(g, pre + "fill follows the arrow-selected value", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        labels = page.locator('#page .wf-pool[data-water-kind="rating"] label')
        labels.nth(4).click()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === 5; }", timeout=2500)
        rec.check(g, pre + "clicking the 5th drop selects 5 and fill is .94", wait_fill(page, kind, 0.94, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.94)
        rec.eq(g, pre + "all five labels carry data-water-on",
               page.evaluate("() => __drift.el().querySelectorAll('label[data-water-on]').length"), 5)
        labels.nth(4).click()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'empty'; }", timeout=2500)
        rec.check(g, pre + "clicking the selected drop again clears the rating", wait_fill(page, kind, 0.16, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.16)
        rec.eq(g, pre + "cleared rating unchecks every radio",
               page.evaluate("() => __drift.el().querySelectorAll('input:checked').length"), 0)
        page.evaluate("() => __drift.callResult('setState', 4)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === 4; }", timeout=2500)
    elif kind == "tag":
        page.keyboard.type("kelp", delay=20)
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.count === 3; }", timeout=2500)
        expected = 0.18 + 0.74 * 3 / 5
        rec.check(g, pre + "typing + Enter adds a chip and raises the fill", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        rec.eq(g, pre + "chips follow the committed entry",
               page.evaluate("() => Array.from(__drift.el().querySelectorAll('.wf-tags__text')).map((n) => n.textContent)"),
               ["reef", "lagoon", "kelp"])
        rec.eq(g, pre + "entry clears after Enter",
               page.evaluate("() => __drift.el().querySelector('.wf-tags__entry').value"), "")
        page.keyboard.press("Backspace")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.count === 2; }", timeout=2500)
        rec.check(g, pre + "Backspace in the empty entry removes the last chip", wait_fill(page, kind, 0.476, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.476)
        rec.eq(g, pre + "tags after Backspace", page.evaluate("() => window.waterflow.getState(__drift.el())"), ["reef", "lagoon"])
        page.evaluate("() => __drift.callResult('setState', 'reef, lagoon')")
        page.wait_for_timeout(120)
    elif kind == "password":
        page.keyboard.type("tide", delay=20)
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.drops === 4; }", timeout=2500)
        rec.eq(g, pre + "typing 4 characters draws 4 drops",
               page.evaluate("() => __drift.pool().querySelectorAll('.wf-password__drop').length"), 4)
        rec.check(g, pre + "weak fill is .36", wait_fill(page, kind, 0.36, 0.03), page.evaluate("() => __drift.fill()"), 0.36)
        rec.eq(g, pre + "strength word is weak", (page.evaluate("() => __drift.ctrl()") or {}).get("strength"), "weak")
        rec.eq(g, pre + "native value length follows typing (type stays password)",
               page.evaluate("() => [__drift.el().type, __drift.el().value.length]"), ["password", 4])
        rec.check(g, pre + "overlay text carries no dot/asterisk mask",
                  page.evaluate("() => { const o = __drift.pool().querySelector('.wf-password__drops'); return !!o && !/[•●◦*]/.test(o.textContent); }"),
                  True, True)
        page.keyboard.press("Backspace")
        page.keyboard.press("Backspace")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.drops === 2; }", timeout=2500)
        rec.eq(g, pre + "two Backspaces remove two drops", [page.evaluate("() => __drift.ctrl().drops"), page.evaluate("() => __drift.el().value.length")], [2, 2])
        page.evaluate("() => __drift.callResult('setState', '')")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'empty'; }", timeout=2500)
        rec.check(g, pre + "clearing removes every drop and returns the fill to .16",
                  page.evaluate("() => __drift.pool().querySelectorAll('.wf-password__drop').length") == 0
                  and wait_fill(page, kind, 0.16, 0.03),
                  {"drops": page.evaluate("() => __drift.pool().querySelectorAll('.wf-password__drop').length"), "fill": page.evaluate("() => __drift.fill()")},
                  {"drops": 0, "fill": 0.16})
    elif kind == "calendar":
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === '2026-12-19'; }", timeout=2500)
        rec.eq(g, pre + "ArrowRight moves the active day without selecting it",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.active, c.value]; }"), ["2026-12-19", "2026-12-18"])
        rec.eq(g, pre + "focus follows the active day",
               page.evaluate("() => document.activeElement && document.activeElement.getAttribute('data-iso')"), "2026-12-19")
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === '2026-12-19'; }", timeout=2500)
        rec.eq(g, pre + "Enter selects the focused day",
               page.evaluate("() => [__drift.ctrl().value, __drift.pool().querySelector('[data-iso=\"2026-12-19\"]').getAttribute('aria-selected')]"),
               ["2026-12-19", "true"])
        page.keyboard.press("PageDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.month === 1 && c.year === 2027; }", timeout=2500)
        rec.eq(g, pre + "PageDown jumps the view to January 2027",
               page.evaluate("() => [__drift.ctrl().title, __drift.ctrl().active]"), ["January 2027", "2027-01-19"])
        page.evaluate("() => __drift.callResult('setState', '2026-12-18')")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === '2026-12-18' && c.month === 12 && c.year === 2026; }", timeout=2500)
    elif kind == "breadcrumb":
        active = page.evaluate("() => { const a = document.activeElement; return a ? { tag: a.tagName, href: a.getAttribute('href') } : null; }")
        rec.check(g, pre + "the trail link holds focus after Tab", bool(active and active["tag"] == "A" and active["href"] == "/docs/"),
                  active, {"tag": "A", "href": "/docs/"})
        lens = page.evaluate("() => { const l = __drift.pool().querySelector('.wf-breadcrumb__lens'); return l ? { hidden: l.getAttribute('aria-hidden'), pe: getComputedStyle(l).pointerEvents } : null; }")
        rec.check(g, pre + "lens is decorative and click-through", bool(lens and lens["hidden"] == "true" and lens["pe"] == "none"),
                  lens, {"hidden": "true", "pe": "none"})
    elif kind == "pagination":
        url_before = page.url
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.current === 4; }", timeout=2500)
        expected = 0.18 + 0.74 * 3 / 11
        rec.check(g, pre + "ArrowRight selects page 4 and raises the fill", wait_fill(page, kind, expected, 0.03),
                  page.evaluate("() => __drift.fill()"), round(expected, 3))
        rec.check(g, pre + "focus moves to the new current link",
                  page.evaluate("() => { const a = document.activeElement; const li = a && a.closest('li'); return !!(li && li.getAttribute('data-water-page') === '4' && a.getAttribute('aria-current') === 'page'); }"),
                  True, True)
        rec.eq(g, pre + "keyboard selection does not navigate", page.url, url_before)
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.current === 1; }", timeout=2500)
        rec.check(g, pre + "Home selects page 1 and fill is .18", wait_fill(page, kind, 0.18, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.18)
        rec.check(g, pre + "prev arrow is disabled on page 1",
                  page.evaluate("() => { const a = __drift.el().querySelector('[data-water-page=\"prev\"]'); return a.getAttribute('aria-disabled') === 'true' && a.getAttribute('tabindex') === '-1'; }"),
                  True, True)
        rec.eq(g, pre + "keyboard Home does not navigate", page.url, url_before)
        page.evaluate("() => __drift.callResult('setState', 3)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.current === 3; }", timeout=2500)
    elif kind == "stepper":
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.current === 1; }", timeout=2500)
        rec.check(g, pre + "ArrowLeft moves back to step 1 and fill is .20", wait_fill(page, kind, 0.20, 0.03),
                  page.evaluate("() => __drift.fill()"), 0.20)
        rec.check(g, pre + "focus follows the new current step",
                  page.evaluate("() => { const a = document.activeElement; return !!(a && a.getAttribute('data-water-step') === 'choose' && a.getAttribute('aria-current') === 'step'); }"),
                  True, True)
        rec.eq(g, pre + "future steps stay disabled",
               page.evaluate("() => Array.from(__drift.el().querySelectorAll('[data-water-step]')).map((s) => s.disabled)"), [False, True, True])
        rec.check(g, pre + "the active panel switches to step 1",
                  page.evaluate("() => !document.getElementById('stepper-panel-choose').hasAttribute('hidden') && document.getElementById('stepper-panel-rinse').hasAttribute('hidden') && document.getElementById('stepper-panel-dry').hasAttribute('hidden')"),
                  True, True)
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(150)
        rec.eq(g, pre + "ArrowRight is ignored so future steps stay locked", page.evaluate("() => __drift.ctrl().current"), 1)
        page.evaluate("() => __drift.callResult('setState', 2)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.current === 2; }", timeout=2500)
    elif kind == "tree":
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const t = document.activeElement; return !!(t && t.id === 'tree-kelp'); }", timeout=2500)
        rec.eq(g, pre + "ArrowDown moves focus to the next visible item without selecting",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return { active: a && a.id, selected: c.selected, selectedId: c.selectedId }; }"),
               {"active": "tree-kelp", "selected": "tide-pool", "selectedId": "tree-tide"})
        rec.eq(g, pre + "roving tabindex follows the active item",
               page.evaluate("() => [document.getElementById('tree-tide').getAttribute('tabindex'), document.getElementById('tree-kelp').getAttribute('tabindex')]"),
               ["-1", "0"])
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selected === 'kelp-bed'; }", timeout=2500)
        rec.eq(g, pre + "Enter selects the focused item",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selected, c.selectedId, c.selectedLabel, document.getElementById('tree-kelp').getAttribute('aria-selected')]; }"),
               ["kelp-bed", "tree-kelp", "Kelp bed", "true"])
        page.evaluate("() => __drift.callResult('setState', 'tide-pool')")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selected === 'tide-pool'; }", timeout=2500)
    elif kind == "bottomtabs":
        url_before = page.url
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 1; }", timeout=2500)
        rec.eq(g, pre + "ArrowRight selects the API tab",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.selectedId, c.href, a && a.getAttribute('data-water-tab'), a && a.getAttribute('aria-selected')]; }"),
               ["api", "/docs/api/", "api", "true"])
        rec.eq(g, pre + "ArrowRight does not navigate", page.url, url_before)
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 3; }", timeout=2500)
        rec.eq(g, pre + "End selects the last tab and moves focus",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.selectedId, c.href, a && a.getAttribute('data-water-tab')]; }"),
               ["demo", "/", "demo"])
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 0; }", timeout=2500)
        rec.eq(g, pre + "ArrowRight wraps to the first tab",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.selectedId, c.href, a && a.getAttribute('data-water-tab')]; }"),
               ["guide", "/docs/", "guide"])
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 3; }", timeout=2500)
        rec.eq(g, pre + "ArrowLeft wraps back to the last tab",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.selectedId, c.href, a && a.getAttribute('data-water-tab')]; }"),
               ["demo", "/", "demo"])
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedIndex === 0; }", timeout=2500)
        rec.eq(g, pre + "Home returns to the first tab and focus",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.selectedId, c.href, a && a.getAttribute('data-water-tab')]; }"),
               ["guide", "/docs/", "guide"])
        rec.eq(g, pre + "keyboard navigation never navigates", page.url, url_before)
        page.evaluate("() => __drift.callResult('setState', 0)")
        page.wait_for_timeout(100)
    elif kind == "commandpalette":
        page.evaluate("""() => { window.__drift.palKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.palKeyEv.push(e.detail)); return true; }""")
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Enter on the trigger opens the palette and focuses the search input",
               page.evaluate("() => [__drift.ctrl().open, document.activeElement && document.activeElement.id, document.getElementById('tide-palette').open]"),
               [True, "tide-palette-input", True])
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(80)
        rec.eq(g, pre + "ArrowDown moves the active option and aria-activedescendant",
               page.evaluate("() => [__drift.ctrl().active, document.getElementById('tide-palette-input').getAttribute('aria-activedescendant'), document.querySelector('#tide-palette [data-active]').id]"),
               [1, "tide-palette-opt-2", "tide-palette-opt-2"])
        page.keyboard.press("End")
        page.wait_for_timeout(80)
        rec.eq(g, pre + "End jumps to the last option", page.evaluate("() => [__drift.ctrl().active, document.getElementById('tide-palette-input').getAttribute('aria-activedescendant')]"), [4, "tide-palette-opt-5"])
        page.keyboard.press("Home")
        page.wait_for_timeout(80)
        rec.eq(g, pre + "Home jumps to the first option", page.evaluate("() => __drift.ctrl().active"), 0)
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(100)
        rec.check(g, pre + "Escape closes the native dialog and returns focus to the trigger",
                  page.evaluate("() => [!document.getElementById('tide-palette').open, document.activeElement && document.activeElement.id, (window.__drift.palKeyEv.slice(-1)[0] || {}).source]") == [True, "tide-palette-trigger", "escape"],
                  page.evaluate("() => window.__drift.palKeyEv.slice(-1)[0] || null"), {"source": "escape"})
        # Docs pages reserve Ctrl/Cmd+K for the docs search palette, so the
        # sample reopens from its own trigger (Enter/Space) on this page.
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "Enter on the trigger reopens the palette with focus in the search input",
                  page.evaluate("() => document.activeElement && document.activeElement.id") == "tide-palette-input",
                  page.evaluate("() => window.__drift.palKeyEv.slice(-1)[0] || null"), {"state": "open", "open": True})
        page.keyboard.type("opt", delay=20)
        page.wait_for_timeout(120)
        rec.eq(g, pre + "typing filters to Options and selects it with Enter",
               page.evaluate("() => [__drift.ctrl().results, __drift.ctrl().active, document.getElementById('tide-palette-opt-2').closest('li').hidden]"),
               [1, 1, False])
        page.keyboard.press("Enter")
        page.wait_for_function("() => !document.getElementById('tide-palette').open", timeout=3000)
        sel_ev = page.evaluate("() => window.__drift.palKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "Enter selects the active real link, closes the dialog and emits a selected event (sample-only: no hash change)",
                  bool(sel_ev and sel_ev.get("state") == "selected" and sel_ev.get("id") == "tide-palette-opt-2" and sel_ev.get("href") == "#usage" and sel_ev.get("source") == "keyboard")
                  and page.evaluate("() => location.hash") == "", sel_ev,
                  {"state": "selected", "id": "tide-palette-opt-2", "href": "#usage", "source": "keyboard", "hash": ""})
        rec.check(g, pre + "closed fill is .40 after keyboard selection", wait_pool_fill(page, kind, 0.40, 0.04), pf(), 0.40)
    elif kind == "toc":
        # The active link follows the IntersectionObserver reading band. In WebKit
        # Tab skips the links and lands on a button further down the page, which
        # scrolls the last target into the band and legitimately marks it current.
        # Put the first section in the reading band deterministically: focus stays
        # on the first link and the observer marks it current.
        page.evaluate(
            """() => {
              const t = document.getElementById('tide-toc-overview');
              if (!t) return;
              const r = t.getBoundingClientRect();
              window.scrollBy(0, r.top - window.innerHeight * 0.25);
            }"""
        )
        page.wait_for_function(
            "() => { const c = __drift.ctrl(); const a = document.querySelector('#tide-toc a[href=\"#tide-toc-overview\"]'); return c && c.active === 0 && !!a && a.getAttribute('aria-current') === 'location'; }",
            timeout=2500,
        )
        page.wait_for_timeout(200)
        rec.eq(g, pre + "first link holds focus after Tab and is marked current when its section is in the reading band",
               page.evaluate("() => { const a = document.activeElement; return [a && a.getAttribute('href'), a && a.getAttribute('aria-current'), __drift.ctrl().active]; }"),
               ["#tide-toc-overview", "location", 0])
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === 1; }", timeout=2500)
        rec.eq(g, pre + "ArrowDown selects the next section and moves focus to its link",
               page.evaluate("() => { const a = document.activeElement; return [a && a.getAttribute('href'), a && a.getAttribute('aria-current'), __drift.ctrl().activeId]; }"),
               ["#tide-toc-currents", "location", "tide-toc-currents"])
        rec.check(g, pre + "fill rises to .44 for section 2", wait_pool_fill(page, kind, 0.44, 0.03), pf(), 0.44)
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === 3; }", timeout=2500)
        rec.eq(g, pre + "End selects the last section and focus follows",
               page.evaluate("() => { const a = document.activeElement; return [a && a.getAttribute('href'), __drift.ctrl().activeId]; }"),
               ["#tide-toc-marks", "tide-toc-marks"])
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === 0; }", timeout=2500)
        page.keyboard.press("ArrowUp")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === 3; }", timeout=2500)
        rec.eq(g, pre + "ArrowUp wraps to the last section", page.evaluate("() => [__drift.ctrl().activeId, location.hash]"), ["tide-toc-marks", ""])
        page.evaluate("() => __drift.callResult('setState', 0)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.active === 0; }", timeout=2500)
    elif kind == "notifications":
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "Enter on the bell opens the inbox and focuses the first row action",
                  page.evaluate("() => { const a = document.activeElement; return [__drift.ctrl().open, !!(a && a.closest('body > .wf-notif-panel') && a.classList.contains('wf-notif__mark'))]; }"),
                  [True, True])
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(80)
        rec.check(g, pre + "Escape closes the inbox and returns focus to the bell",
                  page.evaluate("() => [document.activeElement && document.activeElement.id, document.querySelector('body > .wf-notif-panel').hasAttribute('data-water-open')]"),
                  ["tide-notif-bell", False])
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Space on the bell reopens the inbox", page.evaluate("() => [__drift.ctrl().open, !!document.querySelector('body > .wf-notif-panel[data-water-open]')]"), [True, True])
        page.evaluate("() => __drift.callResult('setState', false)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
    elif kind == "drawer":
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Enter opens the drawer dialog and moves focus inside",
               page.evaluate("() => { const d = document.getElementById('tide-drawer'); return [d.open, d.contains(document.activeElement), __drift.ctrl().open]; }"),
               [True, True, True])
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(100)
        rec.check(g, pre + "Escape closes the drawer and returns focus to the trigger",
                  page.evaluate("() => [!document.getElementById('tide-drawer').open, document.activeElement && document.activeElement.id]") == [True, "tide-drawer-trigger"],
                  page.evaluate("() => document.activeElement && document.activeElement.id"), "tide-drawer-trigger")
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.check(g, pre + "Space on the trigger reopens the drawer",
                  page.evaluate("() => [document.getElementById('tide-drawer').open, document.getElementById('tide-drawer-trigger').getAttribute('aria-expanded')]"), [True, "true"])
        page.evaluate("() => { const b = document.querySelector('#tide-drawer [data-drawer-close]'); b.click(); }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.eq(g, pre + "close button closes the drawer and returns focus", page.evaluate("() => [document.activeElement && document.activeElement.id, __drift.pool().getAttribute('data-water-state')]"), ["tide-drawer-trigger", "closed"])
    elif kind == "popover":
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Enter opens the popover portal and focuses its first link",
               page.evaluate("() => { const p = document.querySelector('body > .wf-popover'); return [!!p, !!(p && p.contains(document.activeElement)), document.activeElement && document.activeElement.getAttribute('href')]; }"),
               [True, True, "#what-it-does"])
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.check(g, pre + "Escape closes the popover and returns focus to the trigger",
                  page.evaluate("() => [document.activeElement && document.activeElement.id, document.getElementById('tide-popover-panel').hidden, document.getElementById('tide-popover-trigger').getAttribute('aria-expanded')]") == ["tide-popover-trigger", True, "false"],
                  page.evaluate("() => document.activeElement && document.activeElement.id"), "tide-popover-trigger")
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Space on the trigger reopens the popover", page.evaluate("() => [__drift.ctrl().open, !document.getElementById('tide-popover-panel').hidden]"), [True, True])
        page.locator(FOCUS_TARGETS["popover"]).click()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.eq(g, pre + "clicking the trigger again closes the popover", page.evaluate("() => [__drift.ctrl().open, document.activeElement && document.activeElement.id]"), [False, "tide-popover-trigger"])
    elif kind == "alert":
        rec.eq(g, pre + "dismiss button holds focus after Tab and has an accessible name",
               page.evaluate("() => { const a = document.activeElement; return [a && a.hasAttribute('data-water-dismiss'), a && a.getAttribute('aria-label')]; }"),
               [True, "Dismiss advisory"])
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.dismissed === true; }", timeout=2500)
        rec.eq(g, pre + "Enter on the dismiss button dismisses the banner",
               page.evaluate("() => [__drift.el().hidden, getComputedStyle(__drift.pool()).display, __drift.pool().getAttribute('data-water-state')]"),
               [True, "none", "dismissed"])
        page.evaluate("() => __drift.callResult('setState', 'warning')")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.dismissed === false; }", timeout=2500)
        page.locator(FOCUS_TARGETS["alert"]).focus()
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.dismissed === true; }", timeout=2500)
        rec.eq(g, pre + "Space on the restored dismiss button dismisses again",
               page.evaluate("() => [__drift.el().hidden, __drift.ctrl().state]"), [True, "dismissed"])
    elif kind == "empty":
        active = page.evaluate("() => { const a = document.activeElement; return a ? { tag: a.tagName, cls: a.className, href: a.getAttribute('href') } : null; }")
        rec.check(g, pre + "the action link holds focus after Tab", bool(active and active["tag"] == "A" and "wf-empty__action" in (active["cls"] or "") and active["href"] == "#live-sample"), active, {"tag": "A", "href": "#live-sample"})
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const o = document.getElementById('empty-readout'); return !!o && o.textContent.includes('SAMPLE ONLY'); }", timeout=3000)
        rec.check(g, pre + "Enter activates the real link sample-only: no hash change, click reported in the readout",
                  page.evaluate("() => [location.hash, document.getElementById('empty-readout').textContent.trim()]"),
                  ["", "ACTION · SAVE A READING · SAMPLE ONLY · 24% FILL"])
    elif kind == "datagrid":
        rec.check(g, pre + "the roving cell holds focus after Tab", page.evaluate("() => { const a = document.activeElement; return !!(a && a.tagName === 'TD' && a.getAttribute('tabindex') === '0' && a.closest('table.wf-datagrid')); }"), page.evaluate("() => document.activeElement && document.activeElement.tagName"), True)
        rec.eq(g, pre + "initial active cell is row 0 column 0", page.evaluate("() => { const c = __drift.ctrl(); return [c.activeRow, c.activeCol, document.querySelectorAll('#tide-grid td[tabindex=\"0\"]').length]; }"), [0, 0, 1])
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeRow === 1; }", timeout=2500)
        rec.eq(g, pre + "ArrowDown moves the active row and focus to the cell below",
               page.evaluate("() => { const c = __drift.ctrl(); const a = document.activeElement; return [c.activeRow, c.activeCol, !!(a && a.tagName === 'TD' && document.querySelector('#tide-grid tbody').contains(a)), document.querySelectorAll('#tide-grid td[tabindex=\"0\"]').length]; }"),
               [1, 0, True, 1])
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeCol === 1; }", timeout=2500)
        rec.eq(g, pre + "ArrowRight moves to the next column", page.evaluate("() => __drift.ctrl().activeCol"), 1)
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeCol === 2; }", timeout=2500)
        rec.eq(g, pre + "End jumps to the last column of the row", page.evaluate("() => __drift.ctrl().activeCol"), 2)
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeCol === 0; }", timeout=2500)
        rec.eq(g, pre + "Home returns to the first column", page.evaluate("() => __drift.ctrl().activeCol"), 0)
        page.keyboard.press("ArrowUp")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeRow === 0; }", timeout=2500)
        rec.eq(g, pre + "ArrowUp returns to the first row", page.evaluate("() => __drift.ctrl().activeRow"), 0)
        page.evaluate("() => { window.__drift.dgKeyEv = []; __drift.el().addEventListener('waterflow:selection', (e) => window.__drift.dgKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedRows.length === 1; }", timeout=2500)
        rec.eq(g, pre + "Space toggles the focused row's checkbox and marks the row selected",
               page.evaluate("() => { const c = __drift.ctrl(); return [c.selectedRows, c.count, __drift.el().querySelectorAll('tbody tr[aria-selected=\"true\"]').length, __drift.el().querySelectorAll('tbody input[data-water-grid-select]:checked').length]; }"),
               [[0], 1, 1, 1])
        ev = page.evaluate("() => window.__drift.dgKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "keyboard selection event reports source keyboard", bool(ev and ev.get("selected") == [0] and ev.get("count") == 1 and ev.get("source") == "keyboard"), ev, {"selected": [0], "source": "keyboard"})
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.selectedRows.length === 0; }", timeout=2500)
        rec.eq(g, pre + "Space again clears that row", page.evaluate("() => [__drift.ctrl().selectedRows, __drift.ctrl().state, __drift.el().getAttribute('data-water-state')]"), [[], "sorted", "sorted"])
        rec.eq(g, pre + "the editable cell is in editing mode while focused", page.evaluate("() => [__drift.ctrl().editing, document.activeElement && document.activeElement.textContent.trim()]"), [True, "South reef"])
        page.evaluate("() => { window.__drift.dgEv = []; __drift.el().addEventListener('waterflow:edit', (e) => window.__drift.dgEv.push(e.detail)); document.activeElement.textContent = 'West mole'; return true; }")
        page.keyboard.press("Enter")
        page.wait_for_function("() => window.__drift.dgEv.length > 0", timeout=2500)
        ev = page.evaluate("() => window.__drift.dgEv.slice(-1)[0] || null")
        rec.check(g, pre + "Enter commits the edit and emits waterflow:edit",
                  bool(ev and ev.get("row") == 0 and ev.get("rowIndex") == 0 and ev.get("columnLabel") == "Station" and ev.get("colIndex") == 1 and ev.get("value") == "West mole" and ev.get("value_previous") == "South reef" and ev.get("source") == "edit"), ev,
                  {"row": 0, "columnLabel": "Station", "value": "West mole", "value_previous": "South reef", "source": "edit"})
        rec.eq(g, pre + "edited cell keeps the new text and leaves editing", page.evaluate("() => [__drift.ctrl().editing, document.querySelector('#tide-grid tbody tr td[contenteditable]').textContent.trim()]"), [False, "West mole"])
        page.evaluate("() => { document.querySelector('#tide-grid tbody tr td[contenteditable]').focus(); return true; }")
        page.wait_for_function("() => __drift.ctrl().editing === true", timeout=2500)
        page.evaluate("() => { document.activeElement.textContent = 'Temp name'; return true; }")
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        rec.eq(g, pre + "Escape restores the original text without emitting an edit", page.evaluate("() => [document.querySelector('#tide-grid tbody tr td[contenteditable]').textContent.trim(), __drift.ctrl().editing, window.__drift.dgEv.length]"), ["West mole", False, 1])
    elif kind == "accordion":
        rec.eq(g, pre + "the first header holds focus after Tab", page.evaluate("() => document.activeElement && document.activeElement.id"), "tide-accordion-a")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tide-accordion-b'", timeout=2500)
        rec.eq(g, pre + "ArrowDown moves focus to the next header", page.evaluate("() => document.activeElement.id"), "tide-accordion-b")
        page.keyboard.press("End")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tide-accordion-c'", timeout=2500)
        rec.eq(g, pre + "End moves focus to the last header", page.evaluate("() => document.activeElement.id"), "tide-accordion-c")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tide-accordion-a'", timeout=2500)
        rec.eq(g, pre + "ArrowDown wraps to the first header", page.evaluate("() => document.activeElement.id"), "tide-accordion-a")
        page.keyboard.press("ArrowUp")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tide-accordion-c'", timeout=2500)
        rec.eq(g, pre + "ArrowUp wraps to the last header", page.evaluate("() => document.activeElement.id"), "tide-accordion-c")
        page.keyboard.press("Home")
        page.wait_for_function("() => document.activeElement && document.activeElement.id === 'tide-accordion-a'", timeout=2500)
        rec.eq(g, pre + "Home returns to the first header", page.evaluate("() => document.activeElement.id"), "tide-accordion-a")
        page.keyboard.press("Space")
        page.wait_for_function("() => document.getElementById('tide-accordion-a').getAttribute('aria-expanded') === 'false'", timeout=2500)
        rec.eq(g, pre + "Space toggles only the focused header and hides its panel",
               page.evaluate("() => [['tide-accordion-a', 'tide-accordion-b', 'tide-accordion-c'].map((id) => document.getElementById(id).getAttribute('aria-expanded')), window.waterflow.getState(document.getElementById('tide-accordion-a')), document.getElementById('acc-panel-1').hidden, document.getElementById('acc-panel-2').hidden]"),
               [["false", "false", "false"], False, True, True])
        page.keyboard.press("Enter")
        page.wait_for_function("() => document.getElementById('tide-accordion-a').getAttribute('aria-expanded') === 'true'", timeout=2500)
        rec.eq(g, pre + "Enter re-opens the focused header and shows its panel", page.evaluate("() => [document.getElementById('tide-accordion-a').getAttribute('aria-expanded'), document.getElementById('acc-panel-1').hidden]"), ["true", False])
    elif kind == "list":
        active = page.evaluate("() => { const a = document.activeElement; return a ? { tag: a.tagName, value: a.getAttribute('data-water-value'), href: a.getAttribute('href') } : null; }")
        rec.check(g, pre + "the first row link holds focus after Tab", bool(active and active["tag"] == "A" and active["value"] == "north" and active["href"] == "#live-sample"), active, {"tag": "A", "value": "north", "href": "#live-sample"})
        rec.eq(g, pre + "lens is decorative and click-through",
               page.evaluate("() => { const l = __drift.pool().querySelector('.wf-list__lens'); return l ? [l.getAttribute('aria-hidden'), l.hasAttribute('data-water-ui'), getComputedStyle(l).pointerEvents] : null; }"),
               ["true", True, "none"])
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'east'", timeout=2500)
        rec.eq(g, pre + "ArrowDown moves focus to the next row without changing the selection",
               page.evaluate("() => { const c = __drift.ctrl(); const row = document.querySelector('#tide-list [data-water-value=\"east\"]'); return [document.activeElement.getAttribute('data-water-value'), c.activeRow, c.selectedIndex, row.hasAttribute('data-water-selected')]; }"),
               ["east", 1, 0, False])
        page.keyboard.press("End")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'south'", timeout=2500)
        rec.eq(g, pre + "End moves focus to the last row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "south")
        page.keyboard.press("Home")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'north'", timeout=2500)
        rec.eq(g, pre + "Home returns to the first row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "north")
        page.keyboard.press("ArrowUp")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'south'", timeout=2500)
        rec.eq(g, pre + "ArrowUp wraps to the last row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "south")
        page.locator('#tide-list [data-water-value="east"]').click()
        page.wait_for_function("() => __drift.ctrl().selectedIndex === 1", timeout=2500)
        rec.eq(g, pre + "clicking a row button selects it with aria-pressed and data-water-selected",
               page.evaluate("() => { const row = document.querySelector('#tide-list [data-water-value=\"east\"]'); return [__drift.ctrl().selectedLabel, row.getAttribute('aria-pressed'), row.hasAttribute('data-water-selected'), document.querySelector('#tide-list [data-water-value=\"north\"]').hasAttribute('data-water-selected')]; }"),
               ["East channel buoy", "true", True, False])
        page.evaluate("() => { __drift.callResult('setState', 0); return true; }")
    elif kind == "timeline":
        active = page.evaluate("() => { const a = document.activeElement; return a ? { tag: a.tagName, href: a.getAttribute('href'), inEvent: !!(a.closest && a.closest('.wf-timeline__event')) } : null; }")
        rec.check(g, pre + "the event link holds focus after Tab", bool(active and active["tag"] == "A" and active["href"] == "#live-sample" and active["inEvent"]), active, {"tag": "A", "href": "#live-sample", "inEvent": True})
        rec.eq(g, pre + "focus moves the lens to the first event row",
               page.evaluate("() => { const c = __drift.ctrl(); const l = __drift.pool().querySelector('.wf-timeline__lens'); return [c.activeRow, l ? l.hasAttribute('data-water-on') : null, l ? getComputedStyle(l).pointerEvents : null]; }"),
               [0, True, "none"])
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const o = document.getElementById('timeline-readout'); return !!o && o.textContent.includes('SAMPLE ONLY'); }", timeout=3000)
        rec.check(g, pre + "Enter follows the event link sample-only: no hash change, click reported in the readout",
                  page.evaluate("() => [location.hash, document.getElementById('timeline-readout').textContent.trim()]"),
                  ["", "LINK · READ THE TIDE TABLE · SAMPLE ONLY"])
    elif kind == "codeblock":
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.copied === false; }", timeout=4000)
        rec.eq(g, pre + "the generated Copy button holds focus after Tab and has an accessible name",
               page.evaluate("() => { const a = document.activeElement; return [a && a.className, a && a.getAttribute('aria-label'), a && a.textContent]; }"),
               ["wf-codeblock__copy", "Copy code", "Copy"])
        rec.eq(g, pre + "the scroller before it is a focusable named region",
               page.evaluate("() => { const sc = __drift.el().querySelector('.wf-codeblock__scroller'); return sc ? [sc.tabIndex, sc.getAttribute('role'), sc.getAttribute('aria-label')] : null; }"),
               [0, "region", "Mount a calm pool \u2014 scrollable code"])
        page.evaluate("() => { window.__drift.cbKeyEv = []; __drift.el().addEventListener('waterflow:copy', (e) => window.__drift.cbKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("Enter")
        page.wait_for_function("() => window.__drift.cbKeyEv.length > 0", timeout=4000)
        ev = page.evaluate("() => window.__drift.cbKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "Enter activates Copy and emits waterflow:copy", bool(ev and ev.get("source") == "click" and ev.get("lines") == 4 and abs(ev.get("percent", 0) - 0.46) < 0.001), ev, {"source": "click", "lines": 4})
    elif kind == "carousel":
        active = page.evaluate("() => { const a = document.activeElement; return a ? [a.className, a.getAttribute('aria-label')] : null; }")
        rec.eq(g, pre + "the Next button holds focus after Tab with an explicit label", active, ["wf-carousel__btn wf-carousel__next", "Next slide"])
        page.evaluate("() => { window.__drift.caKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.caKeyEv.push(e.detail)); return true; }")
        page.wait_for_timeout(450)
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 1; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.caKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "ArrowRight moves to slide 2 with source keyboard", bool(ev and ev.get("index") == 1 and ev.get("source") == "keyboard") and page.evaluate("() => __drift.ctrl().label === 'Strong ebb west'"), ev, {"index": 1, "source": "keyboard"})
        page.wait_for_timeout(500)
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 2; }", timeout=2500)
        rec.eq(g, pre + "End jumps to the last slide", page.evaluate("() => [__drift.ctrl().index, __drift.ctrl().label]"), [2, "Evening flood returns"])
        page.wait_for_timeout(500)
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 0; }", timeout=2500)
        rec.eq(g, pre + "Home returns to the first slide", page.evaluate("() => [__drift.ctrl().index, __drift.ctrl().label]"), [0, "Slack high water"])
        page.wait_for_timeout(500)
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 2; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.caKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "ArrowLeft loops from the first to the last slide", bool(ev and ev.get("index") == 2 and ev.get("source") == "keyboard"), ev, {"index": 2, "source": "keyboard"})
        page.wait_for_timeout(500)
        page.evaluate("() => { __drift.el().querySelectorAll('.wf-carousel__dot')[0].click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.index === 0; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.caKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "clicking a dot selects its slide with source dot", bool(ev and ev.get("index") == 0 and ev.get("source") == "dot") and page.evaluate("() => __drift.el().querySelectorAll('.wf-carousel__dot')[0].getAttribute('aria-current') === 'true'"), ev, {"index": 0, "source": "dot"})
        page.wait_for_timeout(500)
    elif kind == "imagezoom":
        rec.check(g, pre + "the trigger holds focus after Tab", page.evaluate("() => { const a = document.activeElement; return !!(a && a.classList.contains('wf-imagezoom__trigger')); }"), page.evaluate("() => document.activeElement && document.activeElement.className"), True)
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Enter opens the native dialog and moves focus to Close",
               page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [!!d && d.open, !!d && d.contains(document.activeElement), document.activeElement && document.activeElement.className]; }"),
               [True, True, "wf-imagezoom__btn wf-imagezoom__close"])
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(160)
        rec.check(g, pre + "Escape closes the viewer and returns focus to the trigger",
                  page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); const a = document.activeElement; return [!!d && d.open, !!(a && a.classList.contains('wf-imagezoom__trigger')), __drift.el().getAttribute('data-water-state')]; }") == [False, True, "closed"],
                  page.evaluate("() => ({ active: document.activeElement && document.activeElement.className, ctrl: __drift.ctrl() })"), {"active": "wf-imagezoom__trigger", "state": "closed"})
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Space on the trigger reopens the viewer",
               page.evaluate("() => { const d = __drift.pool().querySelector('dialog.wf-imagezoom__dialog'); return [__drift.ctrl().open, !!d && d.open]; }"),
               [True, True])
        page.evaluate("() => { __drift.pool().querySelector('dialog.wf-imagezoom__dialog .wf-imagezoom__close').click(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.eq(g, pre + "the close button closes the viewer and returns focus to the trigger",
               page.evaluate("() => [__drift.ctrl().open, document.activeElement && document.activeElement.className]"),
               [False, "wf-imagezoom__trigger"])
    elif kind == "scrollarea":
        rec.eq(g, pre + "the scroll area host holds focus after Tab and is a described region",
               page.evaluate("() => { const a = document.activeElement; return [a === __drift.el(), a.getAttribute('role'), a.getAttribute('aria-label'), a.getAttribute('aria-describedby')]; }"),
               [True, "region", "Harbour notes", "scrollarea-hint"])
        page.evaluate("() => { __drift.el().scrollTop = 0; return true; }")
        overflow = page.evaluate("() => __drift.el().scrollHeight - __drift.el().clientHeight")
        rec.check(g, pre + "content overflows the capped panel so the region truly scrolls", overflow > 40, overflow, "> 40")
        page.evaluate("() => { __drift.el().focus(); return true; }")
        page.keyboard.press("ArrowDown")
        try:
            page.wait_for_function(
                "() => __drift.el().scrollTop > 0 && !__drift.el().hasAttribute('data-water-at-top')",
                timeout=2500)
        except Exception:
            pass
        scrolled = page.evaluate("() => __drift.el().scrollTop")
        rec.check(g, pre + "ArrowDown scrolls natively and clears data-water-at-top", scrolled > 0 and page.evaluate("() => __drift.el().getAttribute('data-water-at-top')") is None, scrolled, "> 0")
        page.evaluate("() => { window.__saEnd = 0; __drift.el().addEventListener('scrollend', () => { window.__saEnd += 1; }, { once: true }); return true; }")
        page.keyboard.press("End")
        page.wait_for_function("() => __drift.ctrl().atBottom === true", timeout=2500)
        rec.eq(g, pre + "End jumps to the bottom and marks data-water-at-bottom",
               page.evaluate("() => [__drift.el().getAttribute('data-water-at-bottom'), __drift.ctrl().atBottom]"),
               ["true", True])
        # Let the browser's native End scroll animation finish (scrollend) before
        # sending Home: the rAF-updated atBottom flag can flip one frame before
        # the animation ends, and a Home pressed during that tail is ignored in
        # Chromium. Browsers without scrollend settle within the fallback wait.
        try:
            page.wait_for_function("() => window.__saEnd > 0", timeout=600)
        except Exception:
            pass
        page.keyboard.press("Home")
        page.wait_for_function("() => __drift.ctrl().atTop === true", timeout=2500)
        rec.eq(g, pre + "Home returns to the top and restores data-water-at-top",
               page.evaluate("() => [__drift.el().getAttribute('data-water-at-top'), __drift.el().getAttribute('data-water-at-bottom')]"),
               ["true", None])
    elif kind == "split":
        rec.eq(g, pre + "the separator handle holds focus after Tab with its label",
               page.evaluate("() => { const a = document.activeElement; return [!!(a && a.classList.contains('wf-split__handle')), a && a.getAttribute('role'), a && a.getAttribute('aria-label')]; }"),
               [True, "separator", "Resize tide readings and harbour log"])
        page.evaluate("() => { window.__drift.spKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.spKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && Math.abs(c.ratio - 0.52) < 0.002; }", timeout=2500)
        ev = page.evaluate("() => window.__drift.spKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "ArrowRight nudges the seam by 2% with source keyboard", bool(ev and ev.get("state") == "resized" and abs(ev.get("ratio", 0) - 0.52) < 0.002 and ev.get("size") == 52 and ev.get("source") == "keyboard") and page.evaluate("() => __drift.el().querySelector('.wf-split__handle').getAttribute('aria-valuenow') === '52'"), ev, {"size": 52, "source": "keyboard"})
        page.keyboard.press("Shift+ArrowRight")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && Math.abs(c.ratio - 0.62) < 0.002; }", timeout=2500)
        rec.eq(g, pre + "Shift+ArrowRight steps 10% to 62", page.evaluate("() => [__drift.ctrl().value, __drift.el().style.getPropertyValue('--wf-split-ratio').trim()]"), [62, "62.00%"])
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.ratio < 0.5; }", timeout=2500)
        home = page.evaluate("() => { const el = __drift.el(); const c = __drift.ctrl(); const h = el.querySelector('.wf-split__handle'); return [c.ratio, c.value, el.getBoundingClientRect().width, Number(h.getAttribute('aria-valuenow'))]; }")
        exp_min_k = min(0.45, 80.0 / home[2]) if home[2] > 0 else 0.2
        rec.check(g, pre + "Home jumps to the data-water-min bound", abs(home[0] - exp_min_k) < 0.01 and abs(home[3] - home[0] * 100) <= 1, {"ratio": home[0], "value": home[1], "width": home[2], "expectedRatio": round(exp_min_k, 4)}, "ratio at the 80px minimum")
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.ratio > 0.5; }", timeout=2500)
        end = page.evaluate("() => { const el = __drift.el(); const c = __drift.ctrl(); const h = el.querySelector('.wf-split__handle'); return [c.ratio, c.value, el.getBoundingClientRect().width, Number(h.getAttribute('aria-valuenow'))]; }")
        exp_max_k = 1 - (min(0.45, 80.0 / end[2]) if end[2] > 0 else 0.2)
        rec.check(g, pre + "End jumps to the mirrored maximum", abs(end[0] - exp_max_k) < 0.01 and abs(end[3] - end[0] * 100) <= 1, {"ratio": end[0], "value": end[1], "width": end[2], "expectedRatio": round(exp_max_k, 4)}, "ratio at the mirrored bound")
        page.evaluate("() => __drift.el().querySelector('.wf-split__handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.value === 50; }", timeout=2500)
        rec.eq(g, pre + "double-click resets the seam to 50/50",
               page.evaluate("() => [__drift.ctrl().value, __drift.el().querySelector('.wf-split__handle').getAttribute('aria-valuenow'), __drift.el().style.getPropertyValue('--wf-split-ratio').trim()]"),
               [50, "50", "50.00%"])
    elif kind == "backtotop":
        rec.eq(g, pre + "the fixed button holds focus after Tab and carries its label",
               page.evaluate("() => { const a = document.activeElement; return [a === __drift.el(), a.tagName, a.getAttribute('aria-label'), a.type]; }"),
               [True, "BUTTON", "Back to top", "button"])
        page.evaluate("() => { window.__drift.btCalls = []; window.__drift.btOrig = window.scrollTo; window.scrollTo = function(o) { window.__drift.btCalls.push(o && typeof o === 'object' ? { top: o.top, behavior: o.behavior } : { y: o }); }; __drift.el().click(); window.scrollTo = window.__drift.btOrig; return true; }")
        exp_beh_k = page.evaluate("() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'")
        rec.eq(g, pre + "Enter activates the button and scrolls to the top", page.evaluate("() => window.__drift.btCalls"), [{"top": 0, "behavior": exp_beh_k}])
    elif kind == "driptooltip":
        # Tab scrolls the trigger into view; the tooltip opens on focus but the
        # resulting scroll event hides it again (scroll is a documented hide
        # source). Once the scroll has settled, focusing the trigger shows it.
        page.evaluate("() => { __drift.el().blur(); __drift.el().focus(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=2500)
        rec.eq(g, pre + "keyboard focus shows the drip tooltip bubble while focus stays on the trigger",
               page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip[role=\"tooltip\"]'); const c = __drift.ctrl(); return [document.activeElement === __drift.el(), c.state, c.open, !!b && b.hasAttribute('data-water-open'), !!b && __drift.el().getAttribute('aria-describedby') === b.id, document.getElementById('tide-drip-source').hasAttribute('hidden')]; }"),
               [True, "shown", True, True, True, True])
        page.evaluate("() => { window.__drift.dtKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.dtKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=2500)
        rec.eq(g, pre + "Escape hides the bubble, restores aria-describedby and keeps focus on the trigger",
               page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip'); return [document.activeElement === __drift.el(), __drift.ctrl().state, __drift.ctrl().open, !!b && b.hasAttribute('data-water-open'), __drift.el().getAttribute('aria-describedby'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]; }"),
               [True, "hidden", False, False, "tide-drip-source", "hidden", "hidden"])
        ev = page.evaluate("() => window.__drift.dtKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "Escape emits waterflow:state hidden with the tooltip source id",
                  bool(ev and ev.get("state") == "hidden" and ev.get("open") is False and ev.get("source") == "tide-drip-source"), ev,
                  {"state": "hidden", "open": False, "source": "tide-drip-source"})
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=2500)
        rec.check(g, pre + "Enter on the focused trigger re-shows the bubble",
                  page.evaluate("() => { const b = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip.wf-tooltip--drip'); const c = __drift.ctrl(); return c.state === 'shown' && c.open === true && !!b && b.hasAttribute('data-water-open') && __drift.el().getAttribute('aria-describedby') === b.id; }"),
                  page.evaluate("() => ({ state: __drift.ctrl().state, described: __drift.el().getAttribute('aria-describedby') })"),
                  {"state": "shown", "described": "bubble id"})
        page.evaluate("() => { __drift.el().blur(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=2500)
        rec.eq(g, pre + "blurring the trigger hides the bubble again",
               page.evaluate("() => [__drift.ctrl().state, __drift.ctrl().open, __drift.el().getAttribute('aria-describedby')]"),
               ["hidden", False, "tide-drip-source"])
        page.evaluate("() => { __drift.el().focus(); return true; }")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'shown'; }", timeout=2500)
        page.evaluate("() => __drift.callResult('setState', false)")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.state === 'hidden'; }", timeout=2500)
    elif kind == "fountainmenu":
        page.evaluate("() => { window.__drift.fmKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.fmKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true && c.activeIndex === 0; }", timeout=2500)
        rec.eq(g, pre + "ArrowDown opens the fountain menu on the first item with aria-activedescendant",
               page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-menu.wf-fountainmenu[role=\"menu\"]'); return [document.activeElement === __drift.el(), __drift.ctrl().open, __drift.ctrl().activeIndex, __drift.el().getAttribute('aria-expanded'), !!m && m.hasAttribute('data-water-open'), !!m && __drift.el().getAttribute('aria-activedescendant') === m.id + '-item-0', __drift.el().getAttribute('aria-controls') === (m ? m.id : '')]; }"),
               [True, True, 0, "true", True, True, True])
        ev = page.evaluate("() => window.__drift.fmKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "keyboard open event reports source keyboard",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "keyboard"), ev,
                  {"state": "open", "open": True, "source": "keyboard"})
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeIndex === 1; }", timeout=2500)
        rec.check(g, pre + "ArrowDown moves the active item to the second row",
                  page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-fountainmenu'); return __drift.ctrl().activeIndex === 1 && __drift.el().getAttribute('aria-activedescendant') === m.id + '-item-1' && document.activeElement === __drift.el(); }"),
                  page.evaluate("() => [__drift.ctrl().activeIndex, __drift.el().getAttribute('aria-activedescendant')]"), [1, "item-1"])
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeIndex === 0; }", timeout=2500)
        rec.check(g, pre + "ArrowDown wraps past the disabled third row back to the first",
                  page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-fountainmenu'); return __drift.ctrl().activeIndex === 0 && __drift.el().getAttribute('aria-activedescendant') === m.id + '-item-0'; }"),
                  page.evaluate("() => [__drift.ctrl().activeIndex, __drift.el().getAttribute('aria-activedescendant')]"), [0, "item-0"])
        page.keyboard.press("End")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeIndex === 1; }", timeout=2500)
        rec.check(g, pre + "End jumps to the last enabled item, skipping the disabled one",
                  page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-fountainmenu'); return __drift.ctrl().activeIndex === 1 && __drift.el().getAttribute('aria-activedescendant') === m.id + '-item-1'; }"),
                  page.evaluate("() => [__drift.ctrl().activeIndex, __drift.el().getAttribute('aria-activedescendant')]"), [1, "item-1"])
        page.keyboard.press("Home")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.activeIndex === 0; }", timeout=2500)
        rec.check(g, pre + "Home returns to the first enabled item",
                  page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-fountainmenu'); return __drift.ctrl().activeIndex === 0 && __drift.el().getAttribute('aria-activedescendant') === m.id + '-item-0'; }"),
                  page.evaluate("() => [__drift.ctrl().activeIndex, __drift.el().getAttribute('aria-activedescendant')]"), [0, "item-0"])
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        rec.eq(g, pre + "Escape closes the menu, restores trigger ARIA and returns focus",
               page.evaluate("() => { const m = document.querySelector('body > .wf-pool--selectmenu.wf-fountainmenu'); return [document.activeElement === __drift.el(), __drift.ctrl().open, __drift.ctrl().activeIndex, __drift.el().getAttribute('aria-expanded'), __drift.el().hasAttribute('aria-activedescendant'), __drift.el().getAttribute('aria-controls'), !!m && m.hasAttribute('data-water-open')]; }"),
               [True, False, -1, "false", False, "tide-fountain-list", False])
        ev = page.evaluate("() => window.__drift.fmKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "Escape close event reports source escape",
                  bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "escape"), ev,
                  {"state": "closed", "open": False, "source": "escape"})
    elif kind == "streamlist":
        active = page.evaluate("() => { const a = document.activeElement; return a ? { tag: a.tagName, value: a.getAttribute('data-water-value'), href: a.getAttribute('href') } : null; }")
        rec.check(g, pre + "the first row link holds focus after Tab", bool(active and active["tag"] == "A" and active["value"] == "north" and active["href"] == "#live-sample"), active, {"tag": "A", "value": "north", "href": "#live-sample"})
        page.evaluate("() => { window.__drift.slKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.slKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'east'", timeout=2500)
        rec.eq(g, pre + "ArrowDown moves focus to the next row without changing the selection",
               page.evaluate("() => { const c = __drift.ctrl(); const row = document.querySelector('#tide-stream-list [data-water-value=\"east\"]'); return [document.activeElement.getAttribute('data-water-value'), c.activeRow, c.selectedIndex, row.hasAttribute('data-water-selected')]; }"),
               ["east", 1, 0, False])
        page.keyboard.press("End")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'south'", timeout=2500)
        rec.eq(g, pre + "End moves focus to the last row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "south")
        page.keyboard.press("Home")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'north'", timeout=2500)
        rec.eq(g, pre + "Home returns to the first row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "north")
        page.keyboard.press("ArrowUp")
        page.wait_for_function("() => document.activeElement && document.activeElement.getAttribute('data-water-value') === 'south'", timeout=2500)
        rec.eq(g, pre + "ArrowUp wraps to the last row", page.evaluate("() => document.activeElement.getAttribute('data-water-value')"), "south")
        page.locator('#tide-stream-list [data-water-value="east"]').click()
        page.wait_for_function("() => __drift.ctrl().selectedIndex === 1", timeout=2500)
        rec.eq(g, pre + "clicking a row button selects it with aria-pressed and data-water-selected",
               page.evaluate("() => { const east = document.querySelector('#tide-stream-list [data-water-value=\"east\"]'); const north = document.querySelector('#tide-stream-list [data-water-value=\"north\"]'); return [__drift.ctrl().selectedLabel, east.getAttribute('aria-pressed'), east.hasAttribute('data-water-selected'), north.getAttribute('aria-current'), north.hasAttribute('data-water-selected')]; }"),
               ["East channel buoy", "true", True, None, False])
        ev = page.evaluate("() => window.__drift.slKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "clicking a row emits waterflow:state selected with source click",
                  bool(ev and ev.get("state") == "selected" and ev.get("index") == 1 and ev.get("value") == "east" and ev.get("previous") == 0 and ev.get("source") == "click"), ev,
                  {"state": "selected", "index": 1, "value": "east", "previous": 0, "source": "click"})
        r = page.evaluate("() => __drift.callResult('setState', 0)")
        rec.check(g, pre + "setState(0) restores the initial selection",
                  r["ok"] and page.evaluate("() => [__drift.ctrl().selectedIndex, document.querySelector('#tide-stream-list [data-water-value=\"north\"]').getAttribute('aria-current'), document.querySelector('#tide-stream-list [data-water-value=\"north\"]').hasAttribute('data-water-selected')]") == [0, "true", True], r, {"ok": True})
    elif kind == "puddledialog":
        page.evaluate("() => { window.__drift.pdKeyEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.pdKeyEv.push(e.detail)); return true; }")
        page.keyboard.press("Enter")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Enter opens the native puddle dialog and moves focus to its close button",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); const a = document.activeElement; return [d.open, d.contains(a), !!(a && a.hasAttribute('data-dialog-close')), __drift.ctrl().open, __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]; }"),
               [True, True, True, True, "true", "open", "open"])
        ev = page.evaluate("() => window.__drift.pdKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "keyboard open event reports source trigger",
                  bool(ev and ev.get("state") == "open" and ev.get("open") is True and ev.get("source") == "trigger"), ev,
                  {"state": "open", "open": True, "source": "trigger"})
        page.keyboard.press("Escape")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(120)
        rec.eq(g, pre + "Escape closes the dialog and returns focus to the trigger",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [d.open, document.activeElement === __drift.el(), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state'), __drift.pool().getAttribute('data-water-state')]; }"),
               [False, True, "false", "closed", "closed"])
        rec.check(g, pre + "closed fill returns to .38 after Escape", wait_fill(page, kind, 0.38, 0.03), page.evaluate("() => __drift.fill()"), 0.38)
        ev = page.evaluate("() => window.__drift.pdKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "Escape close event reports source escape",
                  bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "escape"), ev,
                  {"state": "closed", "open": False, "source": "escape"})
        page.keyboard.press("Space")
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === true; }", timeout=2500)
        rec.eq(g, pre + "Space on the focused trigger reopens the dialog and moves focus inside",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [d.open, d.contains(document.activeElement), __drift.el().getAttribute('aria-expanded')]; }"),
               [True, True, "true"])
        page.locator("#tide-puddle-dialog [data-dialog-close]").click()
        page.wait_for_function("() => { const c = __drift.ctrl(); return c && c.open === false; }", timeout=2500)
        page.wait_for_timeout(120)
        rec.eq(g, pre + "the close button closes the dialog and returns focus to the trigger",
               page.evaluate("() => { const d = document.getElementById('tide-puddle-dialog'); return [d.open, document.activeElement === __drift.el(), __drift.el().getAttribute('aria-expanded'), __drift.el().getAttribute('data-water-state')]; }"),
               [False, True, "false", "closed"])
        ev = page.evaluate("() => window.__drift.pdKeyEv.slice(-1)[0] || null")
        rec.check(g, pre + "close-button close event reports source close-button",
                  bool(ev and ev.get("state") == "closed" and ev.get("open") is False and ev.get("source") == "close-button"), ev,
                  {"state": "closed", "open": False, "source": "close-button"})
    elif kind == "frozen":
        rec.eq(g, pre + "the frozen button is focused, aria-disabled and locked at 18%",
               page.evaluate("() => [document.activeElement === __drift.el(), __drift.ctrl().frozen, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-disabled'), __drift.el().getAttribute('data-water-frozen'), __drift.pool().getAttribute('data-water-state')]"),
               [True, True, "frozen", "true", "true", "frozen"])
        page.evaluate("""() => {
          const el = __drift.el();
          window.__drift.frKey = { click: 0, mouseup: 0, keys: [] };
          window.__drift.frKeyFns = {
            click: () => window.__drift.frKey.click++,
            mouseup: () => window.__drift.frKey.mouseup++,
            keydown: (e) => window.__drift.frKey.keys.push(e.key),
          };
          el.addEventListener('click', window.__drift.frKeyFns.click);
          el.addEventListener('mouseup', window.__drift.frKeyFns.mouseup);
          el.addEventListener('keydown', window.__drift.frKeyFns.keydown);
          return true;
        }""")
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)
        rec.eq(g, pre + "Escape passes through the frozen guard to the control's listeners",
               page.evaluate("() => window.__drift.frKey"), {"click": 0, "mouseup": 0, "keys": ["Escape"]})
        page.keyboard.press("Enter")
        page.wait_for_timeout(80)
        page.keyboard.press("Space")
        page.wait_for_timeout(80)
        page.evaluate("() => { __drift.el().dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true })); __drift.el().click(); return true; }")
        page.wait_for_timeout(120)
        rec.eq(g, pre + "while frozen Enter, Space, mouseup and click never reach the control",
               page.evaluate("() => window.__drift.frKey"), {"click": 0, "mouseup": 0, "keys": ["Escape"]})
        rec.check(g, pre + "the frozen lock stays at 18% fill after blocked input",
                  page.evaluate("() => [__drift.ctrl().frozen, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-disabled'), Math.abs(__drift.fill() - 0.18) < 0.03]") == [True, "frozen", "true", True],
                  page.evaluate("() => ({ ctrl: __drift.ctrl(), fill: __drift.fill() })"), {"frozen": True, "state": "frozen", "fill": 0.18})
        r = page.evaluate("() => __drift.callResult('setState', 'thawed')")
        rec.check(g, pre + "setState('thawed') accepted", r["ok"], r, {"ok": True})
        rec.check(g, pre + "thawing restores the active 62% fill", wait_fill(page, kind, 0.62, 0.03), page.evaluate("() => __drift.fill()"), 0.62)
        rec.eq(g, pre + "thawing removes the frozen lock and switches to active",
               page.evaluate("() => [__drift.ctrl().frozen, __drift.el().getAttribute('data-water-state'), __drift.el().hasAttribute('aria-disabled'), __drift.el().hasAttribute('data-water-frozen'), __drift.pool().getAttribute('data-water-state'), __drift.pool().hasAttribute('data-water-frozen')]"),
               [False, "active", False, False, "active", False])
        page.evaluate("() => { window.__drift.frThawEv = []; __drift.el().addEventListener('waterflow:state', (e) => window.__drift.frThawEv.push(e.detail)); __drift.el().focus(); return true; }")
        page.keyboard.press("Enter")
        page.wait_for_function("() => __drift.el().getAttribute('data-water-state') === 'loading'", timeout=3000)
        rec.eq(g, pre + "Enter after thawing activates the button into loading with aria-busy",
               page.evaluate("() => [window.__drift.frKey.click, window.__drift.frKey.keys, __drift.el().getAttribute('data-water-state'), __drift.el().getAttribute('aria-busy'), __drift.el().getAttribute('aria-disabled'), __drift.pool().getAttribute('data-water-state'), __drift.ctrl().frozen, __drift.ctrl().state]"),
               [1, ["Escape", "Enter"], "loading", "true", "true", "loading", False, "active"])
        ev = page.evaluate("() => window.__drift.frThawEv.slice(-1)[0] || null")
        rec.check(g, pre + "thawed activation emits the button loading event",
                  bool(ev and ev.get("state") == "loading" and abs(ev.get("progress", -1)) < 0.001), ev,
                  {"state": "loading", "progress": 0})


def run_component_pages(rec: Recorder, browser, browser_name: str, base: str, manifest):
    comps = manifest.get("components", [])
    for c in comps:
        slug, num, _ = c["slug"], c["num"], c["name"]
        kind = kind_of(slug)
        logs = []
        scenario = f"docs:{slug}"
        try:
            with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
                goto_docs(page, base, slug, mode="webgl", logs=logs, scenario=scenario)
                run_mount(rec, browser_name, page, slug, kind, num)
                run_destroy_restore(rec, browser_name, page, slug, kind)
                run_state(rec, browser_name, page, slug, kind)
                run_interaction(rec, browser_name, page, slug, kind, browser_name)
                check_console_clean(rec, browser_name, scenario, logs)
        except Exception:
            rec.check(f"{browser_name}.runner", f"docs:{slug} completed", False,
                      traceback.format_exc()[-1500:], "no exception")


# --- portals, select menu, themes, theme dock -------------------------------


def run_portals_and_themes(rec: Recorder, browser, browser_name: str, base: str, theme_probe):
    gp = f"{browser_name}.portals"
    gt = f"{browser_name}.themes"
    logs = []
    scenario = "docs:select-portal-themes"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "select", mode="webgl", logs=logs, scenario=scenario)
            js_install_drift(page, "select")
            # Open the portalled water listbox from the real select.
            page.evaluate("() => { __drift.el().focus(); return true; }")
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=5000)
            snap = page.evaluate(
                """() => {
                  const portal = document.querySelector('.wf-pool--selectmenu[data-water-open]');
                  const sel = document.querySelector('#page .wf-pool[data-water-kind="select"] > [data-water]');
                  const pool = sel.closest('.wf-pool');
                  const r = portal.getBoundingClientRect();
                  const ps = getComputedStyle(pool), ms = getComputedStyle(portal);
                  const root = document.querySelector('#page');
                  const rs = getComputedStyle(root);
                  const d = window.waterflow.debug();
                  const opts = portal.querySelectorAll('[role="option"], .wf-selectmenu__option');
                  return {
                    inBody: portal.parentNode === document.body,
                    cls: portal.className,
                    kind: portal.getAttribute('data-water-kind'),
                    poolAttr: portal.hasAttribute('data-water-pool'),
                    uiAttr: portal.hasAttribute('data-water-ui'),
                    role: portal.getAttribute('role'),
                    surface: !!portal.querySelector('.wf-css-surface--selectmenu'),
                    fill: !!portal.querySelector('.wf-css-fill'),
                    baseVar: ms.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    rootBase: rs.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    poolZ: parseFloat(ps.zIndex), portalZ: parseFloat(ms.zIndex),
                    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
                    vw: window.innerWidth, vh: window.innerHeight,
                    portalInDebugPools: Object.values(d.pools).some((p) => p.kind === 'selectmenu'),
                    canvases: document.querySelectorAll('.wf-canvas').length,
                    options: opts.length,
                  };
                }"""
            )
            rec.check(gp, "portal is appended to <body>", snap["inBody"] is True, snap["inBody"], True)
            rec.check(gp, "portal uses the .wf-pool--selectmenu family",
                      "wf-pool--selectmenu" in snap["cls"] and snap["kind"] == "selectmenu" and snap["poolAttr"] and snap["uiAttr"],
                      {"cls": snap["cls"], "kind": snap["kind"]}, "wf-pool--selectmenu / selectmenu")
            rec.check(gp, "portal surface and fill reuse kind-13 material", snap["surface"] and snap["fill"], {"surface": snap["surface"], "fill": snap["fill"]}, True)
            rec.eq(gp, "portal exposes role=listbox or menu", snap["role"] in ("listbox", "menu"), True)
            rec.check(gp, "portal carries the root theme tokens", bool(snap["baseVar"]) and snap["baseVar"] == snap["rootBase"],
                      snap["baseVar"], snap["rootBase"])
            rec.check(gp, "portal z-index is pool z + 2", abs(snap["portalZ"] - (snap["poolZ"] + 2)) < 0.5,
                      {"poolZ": snap["poolZ"], "portalZ": snap["portalZ"]}, {"portalZ": "poolZ + 2"})
            r, vw, vh = snap["rect"], snap["vw"], snap["vh"]
            rec.check(gp, "portal stays inside the viewport", r["left"] >= -1 and r["top"] >= -1 and r["right"] <= vw + 1 and r["bottom"] <= vh + 1,
                      r, {"viewport": [vw, vh]})
            rec.check(gp, "portal is excluded from debug().pools", snap["portalInDebugPools"] is False, snap["portalInDebugPools"], False)
            rec.eq(gp, "portal adds no extra canvas (page instance + 2 docs chrome instances = 3)", snap["canvases"], 3)
            rec.check(gp, "portal renders option rows", snap["options"] >= 2, snap["options"], ">= 2")

            # Choose the third option and verify the select updates.
            opts = page.locator("body > .wf-pool--selectmenu [role='option'], body > .wf-pool--selectmenu .wf-selectmenu__option")
            target_index = 2 if snap["options"] > 2 else snap["options"] - 1
            opts.nth(target_index).click()
            page.wait_for_function("() => !document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=3000)
            sel_idx = page.evaluate("() => __drift.el().selectedIndex")
            rec.eq(gp, "clicking a portal option updates the real select", sel_idx, target_index)

            # Escape closes and focus stays on the real select.
            page.evaluate("() => { __drift.el().focus(); return true; }")
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=4000)
            page.keyboard.press("Escape")
            page.wait_for_function("() => !document.querySelector('.wf-pool--selectmenu[data-water-open]')", timeout=3000)
            rec.check(gp, "Escape closes the portal and keeps focus on the select",
                      page.evaluate("() => document.activeElement === __drift.el()"),
                      page.evaluate("() => document.activeElement && document.activeElement.tagName"), "SELECT")
            page.evaluate("() => __drift.callResult('setState', 0)")

            # Theme loop.
            presets = {p["key"]: p for p in theme_probe.get("presets", [])}
            for theme in EXPECTED_THEMES:
                res = page.evaluate(
                    """(name) => {
                      window.waterflow.setTheme(name);
                      return true;
                    }""",
                    theme,
                )
                page.wait_for_timeout(120)
                state = page.evaluate(
                    """() => {
                      const root = document.querySelector('#page');
                      const cs = getComputedStyle(root);
                      const vars = {};
                      for (const k of ['base', 'mid', 'deep', 'light', 'hi', 'accent', 'ink', 'focus']) {
                        vars[k] = cs.getPropertyValue('--wf-w-' + k).trim().toLowerCase();
                      }
                      const d = window.waterflow.debug();
                      const t = window.waterflow.state.theme;
                      const dock = Array.from(document.querySelectorAll('#theme-dock button[aria-pressed]'));
                      return {
                        attr: root.getAttribute('data-water-theme'),
                        vars,
                        themeName: d.theme && d.theme.name,
                        themeBase: d.theme && d.theme.base,
                        poolBases: Object.values(d.pools).map((p) => p.themeBase),
                        tint: t.tint, deepMix: t.deepMix, hiMix: t.hiMix,
                        dockCount: dock.length,
                        pressed: dock.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.theme),
                      };
                    }"""
                )
                want_hex = EXPECTED_THEME_HEX[theme]
                want_vars = {k: want_hex[i] for i, k in enumerate(THEME_TOKEN_ORDER)}
                rec.eq(gt, f"{theme}: root data-water-theme", state["attr"], theme)
                rec.eq(gt, f"{theme}: CSS theme variables", state["vars"], want_vars)
                rec.eq(gt, f"{theme}: debug theme name/base", (state["themeName"], state["themeBase"]), (theme, want_hex[0]))
                rec.check(gt, f"{theme}: every pool carries the theme base",
                          all(b == want_hex[0] for b in state["poolBases"]), sorted(set(state["poolBases"])), [want_hex[0]])
                p = presets.get(theme, {})
                rec.eq(gt, f"{theme}: shader palette vectors (tint/deepMix/hiMix)",
                       [state["tint"], state["deepMix"], state["hiMix"]],
                       [p.get("tint"), p.get("deepMix"), p.get("hiMix")])
                rec.eq(gt, f"{theme}: 8 dock buttons exist", state["dockCount"], 8)
                rec.eq(gt, f"{theme}: theme dock aria-pressed follows setTheme", state["pressed"], [theme])
            page.evaluate("() => window.waterflow.setTheme('water')")
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "portals/themes completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)



def run_new_portals(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.portals"

    # ---- Menu portal ------------------------------------------------------
    logs = []
    scenario = "docs:menu-portal"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "menu", mode="webgl", logs=logs, scenario=scenario)
            hidden = page.evaluate("() => { const l = document.getElementById('tide-menu-list'); return !!l && (l.hidden || getComputedStyle(l).display === 'none'); }")
            rec.check(g, "menu: source list is hidden while mounted", hidden, hidden, True)
            page.evaluate("() => { window.__menuEv = []; const t = document.getElementById('tide-menu-trigger'); t.addEventListener('waterflow:state', (e) => window.__menuEv.push(e.detail)); t.focus(); return true; }")
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-menu[role=\"menu\"]')", timeout=4000)
            snap = page.evaluate(
                """() => {
                  const portal = document.querySelector('body > .wf-pool--selectmenu.wf-menu[role="menu"]');
                  const trig = document.getElementById('tide-menu-trigger');
                  const pool = trig.closest('.wf-pool');
                  const r = portal.getBoundingClientRect();
                  const ps = getComputedStyle(pool), ms = getComputedStyle(portal);
                  const rs = getComputedStyle(document.querySelector('#page'));
                  const d = window.waterflow.debug();
                  const rows = Array.from(portal.querySelectorAll('.wf-selectmenu__option'));
                  return {
                    inBody: portal.parentNode === document.body,
                    cls: portal.className,
                    kind: portal.getAttribute('data-water-kind'),
                    poolAttr: portal.hasAttribute('data-water-pool'),
                    uiAttr: portal.hasAttribute('data-water-ui'),
                    role: portal.getAttribute('role'),
                    surface: !!portal.querySelector('.wf-css-surface--selectmenu'),
                    fill: !!portal.querySelector('.wf-css-fill'),
                    baseVar: ms.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    rootBase: rs.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    portalZ: parseFloat(ms.zIndex), poolZ: parseFloat(ps.zIndex),
                    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
                    vw: window.innerWidth, vh: window.innerHeight,
                    portalInDebugPools: Object.values(d.pools).some((p) => p.kind === 'selectmenu'),
                    canvases: document.querySelectorAll('.wf-canvas').length,
                    rows: rows.length,
                    rowTags: rows.map((x) => x.tagName),
                    rowRoles: rows.map((x) => x.getAttribute('role')),
                    disabledRows: rows.filter((x) => x.getAttribute('aria-disabled') === 'true' || x.disabled).length,
                    expanded: trig.getAttribute('aria-expanded'),
                    haspopup: trig.getAttribute('aria-haspopup'),
                    controls: trig.getAttribute('aria-controls') === portal.id,
                    activeDesc: !!(trig.getAttribute('aria-activedescendant') && document.getElementById(trig.getAttribute('aria-activedescendant'))),
                  };
                }"""
            )
            rec.check(g, "menu: portal is appended to <body>", snap["inBody"] is True, snap["inBody"], True)
            rec.check(g, "menu: portal uses .wf-pool--selectmenu family with role=menu",
                      "wf-pool--selectmenu" in snap["cls"] and "wf-menu" in snap["cls"] and snap["kind"] == "selectmenu"
                      and snap["poolAttr"] and snap["uiAttr"] and snap["role"] == "menu", snap["cls"], "wf-pool--selectmenu wf-menu / role=menu")
            rec.check(g, "menu: portal surface and fill reuse kind-13 material", snap["surface"] and snap["fill"], {"surface": snap["surface"], "fill": snap["fill"]}, True)
            rec.check(g, "menu: portal carries root theme tokens", bool(snap["baseVar"]) and snap["baseVar"] == snap["rootBase"], snap["baseVar"], snap["rootBase"])
            rec.check(g, "menu: portal z-index is pool z + 2", abs(snap["portalZ"] - (snap["poolZ"] + 2)) < 0.5, {"poolZ": snap["poolZ"], "portalZ": snap["portalZ"]}, "poolZ + 2")
            r, vw, vh = snap["rect"], snap["vw"], snap["vh"]
            rec.check(g, "menu: portal stays inside the viewport", r["left"] >= -1 and r["top"] >= -1 and r["right"] <= vw + 1 and r["bottom"] <= vh + 1, r, {"viewport": [vw, vh]})
            rec.check(g, "menu: portal excluded from debug().pools and adds no canvas (3 instances on a component page)",
                      snap["portalInDebugPools"] is False and snap["canvases"] == 3,
                      {"inPools": snap["portalInDebugPools"], "canvases": snap["canvases"]}, {"inPools": False, "canvases": 3})
            rec.check(g, "menu: rows are real links/buttons with role=menuitem",
                      snap["rows"] == 3 and all(t in ("A", "BUTTON") for t in snap["rowTags"]) and all(rr == "menuitem" for rr in snap["rowRoles"]),
                      {"tags": snap["rowTags"], "roles": snap["rowRoles"]}, "3 rows, menuitem")
            rec.eq(g, "menu: disabled item is marked and skipped", snap["disabledRows"], 1)
            rec.check(g, "menu: trigger ARIA wired to the portal",
                      snap["expanded"] == "true" and snap["haspopup"] == "menu" and snap["controls"] and snap["activeDesc"],
                      {"expanded": snap["expanded"], "haspopup": snap["haspopup"], "controls": snap["controls"], "activeDesc": snap["activeDesc"]},
                      {"expanded": "true", "haspopup": "menu", "controls": True, "activeDesc": True})
            before_active = page.evaluate("() => window.waterflow.debug().controls.find((c) => c.kind === 'menu').activeIndex")
            page.keyboard.press("ArrowDown")
            page.wait_for_timeout(150)
            after_active = page.evaluate("() => window.waterflow.debug().controls.find((c) => c.kind === 'menu').activeIndex")
            rec.check(g, "menu: ArrowDown moves the active row", after_active != before_active, {"before": before_active, "after": after_active}, "changes")
            page.keyboard.press("Escape")
            page.wait_for_function("() => { const c = window.waterflow.debug().controls.find((x) => x.kind === 'menu'); return c && c.open === false; }", timeout=2500)
            rec.check(g, "menu: Escape closes and returns focus to the trigger",
                      page.evaluate("() => document.activeElement === document.getElementById('tide-menu-trigger')"),
                      page.evaluate("() => document.activeElement && document.activeElement.id"), "tide-menu-trigger")
            ev = page.evaluate("() => window.__menuEv.map((e) => e.state)")
            rec.check(g, "menu: waterflow:state reports open and closed", "open" in ev and "closed" in ev, ev, ["open", "closed"])
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => { const p = document.querySelector('body > .wf-pool--selectmenu.wf-menu'); return !!p && getComputedStyle(p).display !== 'none'; }", timeout=2500)
            torn = page.evaluate(
                """() => { window.waterflow.destroy(); const list = document.getElementById('tide-menu-list'); return { portals: document.querySelectorAll('body > .wf-pool--selectmenu').length, listHidden: !!(list && (list.hidden || getComputedStyle(list).display === 'none')), canvases: document.querySelectorAll('.wf-canvas').length, pools: document.querySelectorAll('.wf-pool').length }; }"""
            )
            rec.check(g, "menu: destroy removes the portal, restores the source list and leaves only the two docs chrome instances",
                      torn["portals"] == 0 and torn["listHidden"] is False and torn["canvases"] == 2 and torn["pools"] == 2,
                      torn, {"portals": 0, "listHidden": False, "canvases": 2, "pools": 2})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "menu portal completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)

    # ---- Tooltip bubble portal -------------------------------------------
    logs = []
    scenario = "docs:tooltip-portal"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "tooltip", mode="webgl", logs=logs, scenario=scenario)
            hidden = page.evaluate("() => { const s = document.getElementById('tide-tip-source'); return !!s && (s.hidden || getComputedStyle(s).display === 'none'); }")
            rec.check(g, "tooltip: source is hidden while mounted", hidden, hidden, True)
            page.evaluate("() => { const t = document.getElementById('tide-tooltip-trigger'); t.focus(); return true; }")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]')", timeout=3000)
            snap = page.evaluate(
                """() => {
                  const bubble = document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]');
                  const trig = document.getElementById('tide-tooltip-trigger');
                  const pool = trig.closest('.wf-pool');
                  const r = bubble.getBoundingClientRect();
                  const ms = getComputedStyle(bubble), ps = getComputedStyle(pool);
                  const rs = getComputedStyle(document.querySelector('#page'));
                  const d = window.waterflow.debug();
                  return {
                    inBody: bubble.parentNode === document.body, cls: bubble.className,
                    kind: bubble.getAttribute('data-water-kind'), role: bubble.getAttribute('role'),
                    surface: !!bubble.querySelector('.wf-css-surface--selectmenu'),
                    fill: !!bubble.querySelector('.wf-css-fill'), pe: ms.pointerEvents,
                    baseVar: ms.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    rootBase: rs.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    portalZ: parseFloat(ms.zIndex), poolZ: parseFloat(ps.zIndex),
                    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
                    vw: window.innerWidth, vh: window.innerHeight,
                    portalInDebugPools: Object.values(d.pools).some((p) => p.kind === 'selectmenu'),
                    canvases: document.querySelectorAll('.wf-canvas').length,
                    described: trig.getAttribute('aria-describedby') === bubble.id,
                    state: trig.getAttribute('data-water-state'),
                  };
                }"""
            )
            rec.check(g, "tooltip: bubble is a body-level .wf-tooltip[role=tooltip]",
                      snap["inBody"] and "wf-tooltip" in snap["cls"] and snap["role"] == "tooltip" and snap["kind"] == "selectmenu",
                      {"inBody": snap["inBody"], "cls": snap["cls"], "role": snap["role"]}, "body > .wf-tooltip[role=tooltip]")
            rec.check(g, "tooltip: bubble surface/fill reuse kind-13 material and stay click-through",
                      snap["surface"] and snap["fill"] and snap["pe"] == "none",
                      {"surface": snap["surface"], "fill": snap["fill"], "pe": snap["pe"]}, {"surface": True, "fill": True, "pe": "none"})
            rec.check(g, "tooltip: bubble carries root theme tokens", bool(snap["baseVar"]) and snap["baseVar"] == snap["rootBase"], snap["baseVar"], snap["rootBase"])
            rec.check(g, "tooltip: bubble z-index is pool z + 2", abs(snap["portalZ"] - (snap["poolZ"] + 2)) < 0.5, {"poolZ": snap["poolZ"], "portalZ": snap["portalZ"]}, "poolZ + 2")
            r, vw, vh = snap["rect"], snap["vw"], snap["vh"]
            rec.check(g, "tooltip: bubble stays inside the viewport", r["left"] >= -1 and r["top"] >= -1 and r["right"] <= vw + 1 and r["bottom"] <= vh + 1, r, {"viewport": [vw, vh]})
            rec.check(g, "tooltip: bubble excluded from debug().pools and adds no canvas (3 instances on a component page)",
                      snap["portalInDebugPools"] is False and snap["canvases"] == 3,
                      {"inPools": snap["portalInDebugPools"], "canvases": snap["canvases"]}, {"inPools": False, "canvases": 3})
            rec.check(g, "tooltip: aria-describedby points at the bubble while shown",
                      snap["described"] is True and snap["state"] == "shown", {"described": snap["described"], "state": snap["state"]},
                      {"described": True, "state": "shown"})
            page.keyboard.press("Escape")
            page.wait_for_function("() => { const c = window.waterflow.debug().controls.find((x) => x.kind === 'tooltip'); return c && c.state === 'hidden'; }", timeout=2500)
            restored = page.evaluate(
                """() => { const t = document.getElementById('tide-tooltip-trigger'); const b = document.querySelector('body > .wf-tooltip'); return { described: t.getAttribute('aria-describedby'), openAttr: b ? b.hasAttribute('data-water-open') : null }; }"""
            )
            rec.check(g, "tooltip: Escape hides the bubble and restores aria-describedby",
                      restored["described"] == "tide-tip-source" and restored["openAttr"] is False,
                      restored, {"described": "tide-tip-source", "openAttr": False})
            page.evaluate("() => { window.waterflow.setState(document.getElementById('tide-tooltip-trigger'), 'shown'); return true; }")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]')", timeout=2500)
            torn = page.evaluate(
                """() => { window.waterflow.destroy(); const s = document.getElementById('tide-tip-source'); return { portals: document.querySelectorAll('body > .wf-pool--selectmenu').length, sourceHidden: !!(s && (s.hidden || getComputedStyle(s).display === 'none')), canvases: document.querySelectorAll('.wf-canvas').length, pools: document.querySelectorAll('.wf-pool').length }; }"""
            )
            rec.check(g, "tooltip: destroy removes the bubble, restores the source and leaves only the two docs chrome instances",
                      torn["portals"] == 0 and torn["sourceHidden"] is False and torn["canvases"] == 2 and torn["pools"] == 2,
                      torn, {"portals": 0, "sourceHidden": False, "canvases": 2, "pools": 2})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "tooltip portal completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)

    # ---- Combobox portal --------------------------------------------------
    logs = []
    scenario = "docs:combobox-portal"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "combobox", mode="webgl", logs=logs, scenario=scenario)
            init = page.evaluate(
                """() => { const i = document.getElementById('spot-combobox'); return { list: i.hasAttribute('list'), role: i.getAttribute('role'), expanded: i.getAttribute('aria-expanded'), autocomplete: i.getAttribute('aria-autocomplete'), haspopup: i.getAttribute('aria-haspopup'), controls: i.getAttribute('aria-controls') }; }"""
            )
            rec.check(g, "combobox: native list attribute removed and ARIA wired at mount",
                      init["list"] is False and init["role"] == "combobox" and init["expanded"] == "false"
                      and init["autocomplete"] == "list" and init["haspopup"] == "listbox" and bool(init["controls"]),
                      init, {"list": False, "role": "combobox", "expanded": "false", "autocomplete": "list", "haspopup": "listbox"})
            page.evaluate(
                """() => { window.__cbEv = { input: [], change: [], state: [] }; const i = document.getElementById('spot-combobox'); i.addEventListener('input', () => window.__cbEv.input.push(i.value)); i.addEventListener('change', () => window.__cbEv.change.push(i.value)); i.addEventListener('waterflow:state', (e) => window.__cbEv.state.push(e.detail)); i.focus(); return true; }"""
            )
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')", timeout=3000)
            snap = page.evaluate(
                """() => {
                  const portal = document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]');
                  const inp = document.getElementById('spot-combobox');
                  const pool = inp.closest('.wf-pool');
                  const r = portal.getBoundingClientRect();
                  const ms = getComputedStyle(portal), ps = getComputedStyle(pool);
                  const rs = getComputedStyle(document.querySelector('#page'));
                  const d = window.waterflow.debug();
                  const rows = Array.from(portal.querySelectorAll('[role="option"]'));
                  const active = rows.find((x) => x.hasAttribute('data-active')) || null;
                  return {
                    inBody: portal.parentNode === document.body, cls: portal.className,
                    kind: portal.getAttribute('data-water-kind'), role: portal.getAttribute('role'),
                    surface: !!portal.querySelector('.wf-css-surface--selectmenu'),
                    fill: !!portal.querySelector('.wf-css-fill'),
                    baseVar: ms.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    rootBase: rs.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    portalZ: parseFloat(ms.zIndex), poolZ: parseFloat(ps.zIndex),
                    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
                    vw: window.innerWidth, vh: window.innerHeight,
                    portalInDebugPools: Object.values(d.pools).some((p) => p.kind === 'selectmenu'),
                    canvases: document.querySelectorAll('.wf-canvas').length,
                    rows: rows.length,
                    activeSelected: !!(active && active.getAttribute('aria-selected') === 'true'),
                    activeDesc: !!(active && inp.getAttribute('aria-activedescendant') === active.id),
                    expanded: inp.getAttribute('aria-expanded'),
                  };
                }"""
            )
            rec.check(g, "combobox: portal is a body-level .wf-pool--selectmenu.wf-combobox role=listbox",
                      snap["inBody"] and "wf-pool--selectmenu" in snap["cls"] and "wf-combobox" in snap["cls"]
                      and snap["role"] == "listbox" and snap["kind"] == "selectmenu",
                      {"inBody": snap["inBody"], "cls": snap["cls"], "role": snap["role"]}, "body > .wf-combobox[role=listbox]")
            rec.check(g, "combobox: portal surface/fill reuse kind-13 material", snap["surface"] and snap["fill"], {"surface": snap["surface"], "fill": snap["fill"]}, True)
            rec.check(g, "combobox: portal carries root theme tokens", bool(snap["baseVar"]) and snap["baseVar"] == snap["rootBase"], snap["baseVar"], snap["rootBase"])
            rec.check(g, "combobox: portal z-index is pool z + 2", abs(snap["portalZ"] - (snap["poolZ"] + 2)) < 0.5, {"poolZ": snap["poolZ"], "portalZ": snap["portalZ"]}, "poolZ + 2")
            r, vw, vh = snap["rect"], snap["vw"], snap["vh"]
            rec.check(g, "combobox: portal stays inside the viewport", r["left"] >= -1 and r["top"] >= -1 and r["right"] <= vw + 1 and r["bottom"] <= vh + 1, r, {"viewport": [vw, vh]})
            rec.check(g, "combobox: portal excluded from debug().pools and adds no canvas (3 instances on a component page)",
                      snap["portalInDebugPools"] is False and snap["canvases"] == 3,
                      {"inPools": snap["portalInDebugPools"], "canvases": snap["canvases"]}, {"inPools": False, "canvases": 3})
            rec.check(g, "combobox: portal renders role=option rows with an active aria-selected row",
                      snap["rows"] == 5 and snap["activeSelected"] and snap["activeDesc"] and snap["expanded"] == "true",
                      {"rows": snap["rows"], "activeSelected": snap["activeSelected"], "activeDesc": snap["activeDesc"], "expanded": snap["expanded"]}, "5 rows, active selected")
            page.keyboard.type("Reef", delay=25)
            page.wait_for_timeout(220)
            filtered = page.evaluate("() => Array.from(document.querySelectorAll('body > .wf-pool--selectmenu.wf-combobox[data-water-open] [role=\"option\"]')).map((x) => x.textContent.trim())")
            rec.eq(g, "combobox: typing filters the list by substring", filtered, ["Reef Point"])
            page.keyboard.press("ArrowDown")
            page.wait_for_timeout(100)
            page.keyboard.press("Enter")
            page.wait_for_function("() => { const c = window.waterflow.debug().controls.find((x) => x.kind === 'combobox'); return c && c.open === false; }", timeout=2500)
            committed = page.evaluate(
                """() => { const i = document.getElementById('spot-combobox'); return { value: i.value, focus: document.activeElement === i, ev: window.__cbEv, state: i.getAttribute('data-water-state'), control: window.waterflow.debug().controls.find((x) => x.kind === 'combobox') }; }"""
            )
            rec.check(g, "combobox: Enter commits the active option and fires native input/change",
                      committed["value"] == "Reef Point" and "Reef Point" in committed["ev"]["input"] and "Reef Point" in committed["ev"]["change"],
                      {"value": committed["value"], "input": committed["ev"]["input"], "change": committed["ev"]["change"]}, {"value": "Reef Point"})
            evs = committed["ev"]["state"]
            rec.check(g, "combobox: waterflow:state selected carries index/value/label",
                      bool(evs and evs[-1].get("state") == "selected" and evs[-1].get("value") == "Reef Point" and evs[-1].get("label") == "Reef Point"),
                      evs[-1] if evs else None, {"state": "selected", "value": "Reef Point", "label": "Reef Point"})
            rec.check(g, "combobox: focus stays in the real input and state reads filled",
                      committed["focus"] and committed["state"] == "filled" and committed["control"]["state"] == "filled",
                      {"focus": committed["focus"], "state": committed["state"]}, {"focus": True, "state": "filled"})
            page.keyboard.press("ArrowDown")
            page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open]')", timeout=2500)
            torn = page.evaluate(
                """() => { window.waterflow.destroy(); const i = document.getElementById('spot-combobox'); return { portals: document.querySelectorAll('body > .wf-pool--selectmenu').length, list: i.getAttribute('list'), role: i.getAttribute('role'), canvases: document.querySelectorAll('.wf-canvas').length, pools: document.querySelectorAll('.wf-pool').length }; }"""
            )
            rec.check(g, "combobox: destroy removes the portal, restores the list attribute and leaves only the two docs chrome instances",
                      torn["portals"] == 0 and torn["list"] == "tide-spots" and torn["role"] is None
                      and torn["canvases"] == 2 and torn["pools"] == 2,
                      torn, {"portals": 0, "list": "tide-spots", "role": None, "canvases": 2, "pools": 2})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "combobox portal completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)

    # ---- Dialog modal panel ----------------------------------------------
    logs = []
    scenario = "docs:dialog-modal"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "dialog", mode="webgl", logs=logs, scenario=scenario)
            page.evaluate("() => { window.__dlgEv = []; const t = document.getElementById('tide-dialog-trigger'); t.addEventListener('waterflow:state', (e) => window.__dlgEv.push(e.detail)); return true; }")
            page.locator('#page .wf-pool--dialog > [data-water]').click()
            page.wait_for_function("() => { const d = document.getElementById('tide-dialog'); return !!(d && d.open); }", timeout=3000)
            snap = page.evaluate(
                """() => {
                  const dlg = document.getElementById('tide-dialog');
                  const trig = document.getElementById('tide-dialog-trigger');
                  const root = document.querySelector('#page');
                  const rs = getComputedStyle(root);
                  let modal = null;
                  try { modal = dlg.matches(':modal'); } catch (e) { modal = null; }
                  return {
                    open: dlg.open, modal,
                    marker: dlg.hasAttribute('data-water-dialog'),
                    activeInside: !!(document.activeElement && dlg.contains(document.activeElement)),
                    expanded: trig.getAttribute('aria-expanded'),
                    haspopup: trig.getAttribute('aria-haspopup'),
                    base: dlg.style.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    rootBase: rs.getPropertyValue('--wf-w-base').trim().toLowerCase(),
                    display: getComputedStyle(dlg).display,
                    state: trig.getAttribute('data-water-state'),
                  };
                }"""
            )
            rec.check(g, "dialog: trigger opens a native top-layer dialog (showModal)",
                      snap["open"] and snap["modal"] is not False and snap["display"] != "none" and snap["activeInside"],
                      snap, {"open": True, "modal": True, "activeInside": True})
            rec.check(g, "dialog: panel carries the marker and copied theme tokens",
                      snap["marker"] and bool(snap["base"]) and snap["base"] == snap["rootBase"], snap, {"marker": True, "base": "root base"})
            rec.check(g, "dialog: trigger ARIA and state follow open",
                      snap["expanded"] == "true" and snap["haspopup"] == "dialog" and snap["state"] == "open",
                      {"expanded": snap["expanded"], "haspopup": snap["haspopup"], "state": snap["state"]}, {"expanded": "true", "haspopup": "dialog", "state": "open"})
            page.keyboard.press("Escape")
            page.wait_for_function("() => !document.getElementById('tide-dialog').open", timeout=2500)
            page.wait_for_timeout(80)
            esc = page.evaluate("() => ({ focus: document.activeElement && document.activeElement.id, ev: window.__dlgEv.slice(-1)[0] || null })")
            rec.check(g, "dialog: Escape closes with source=escape and returns focus to the trigger",
                      esc["focus"] == "tide-dialog-trigger" and bool(esc["ev"] and esc["ev"].get("source") == "escape"),
                      esc, {"focus": "tide-dialog-trigger", "source": "escape"})
            page.keyboard.press("Enter")
            page.wait_for_function("() => document.getElementById('tide-dialog').open", timeout=2500)
            page.locator("#tide-dialog [data-dialog-close]").click()
            page.wait_for_function("() => !document.getElementById('tide-dialog').open", timeout=2500)
            page.wait_for_timeout(80)
            cb = page.evaluate("() => ({ focus: document.activeElement && document.activeElement.id, ev: window.__dlgEv.slice(-1)[0] || null })")
            rec.check(g, "dialog: close button closes with source=close-button and returns focus",
                      cb["focus"] == "tide-dialog-trigger" and bool(cb["ev"] and cb["ev"].get("source") == "close-button"),
                      cb, {"focus": "tide-dialog-trigger", "source": "close-button"})
            page.evaluate("() => { window.waterflow.setState(document.getElementById('tide-dialog-trigger'), 'open'); return true; }")
            page.wait_for_function("() => document.getElementById('tide-dialog').open", timeout=2500)
            page.mouse.click(4, 4)
            try:
                page.wait_for_function("() => !document.getElementById('tide-dialog').open", timeout=2500)
                backdrop_ok = True
            except Exception:
                backdrop_ok = False
            if not backdrop_ok:
                # Fallback: click the dialog element itself outside its content box.
                page.evaluate("() => document.getElementById('tide-dialog').click()")
                page.wait_for_timeout(150)
            back = page.evaluate("() => ({ open: document.getElementById('tide-dialog').open, focus: document.activeElement && document.activeElement.id, ev: window.__dlgEv.slice(-1)[0] || null })")
            rec.check(g, "dialog: backdrop click closes with source=backdrop and returns focus",
                      back["open"] is False and back["focus"] == "tide-dialog-trigger" and bool(back["ev"] and back["ev"].get("source") == "backdrop"),
                      back, {"open": False, "focus": "tide-dialog-trigger", "source": "backdrop"})
            page.evaluate("() => { window.waterflow.setState(document.getElementById('tide-dialog-trigger'), 'open'); return true; }")
            page.wait_for_function("() => document.getElementById('tide-dialog').open", timeout=2500)
            torn = page.evaluate(
                """() => { window.waterflow.destroy(); const dlg = document.getElementById('tide-dialog'); const trig = document.getElementById('tide-dialog-trigger'); return { open: dlg.open, marker: dlg.hasAttribute('data-water-dialog'), style: dlg.getAttribute('style'), expanded: trig.getAttribute('aria-expanded'), pools: document.querySelectorAll('.wf-pool').length, canvases: document.querySelectorAll('.wf-canvas').length }; }"""
            )
            rec.check(g, "dialog: destroy closes the dialog, strips marker/inline tokens/trigger attrs and leaves only the two docs chrome instances",
                      torn["open"] is False and torn["marker"] is False and torn["style"] is None and torn["expanded"] is None
                      and torn["pools"] == 2 and torn["canvases"] == 2,
                      torn, {"open": False, "marker": False, "style": None, "expanded": None, "pools": 2, "canvases": 2})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "dialog modal completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)


# --- demo page: site index, bands, lazy mounting, frozen decisions, freeze --


def demo_band_ids(page):
    return page.evaluate("() => Array.from(document.querySelectorAll('#page > section.stage')).map((s) => s.id)")


def run_demo(rec: Recorder, browser, browser_name: str, base: str, manifest):
    g = f"{browser_name}.demo"
    logs = []
    scenario = "demo"
    comps = manifest.get("components", [])
    launch = manifest.get("launch", {})
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
            # Launch exists and can be dismissed through the library API.
            page.wait_for_function("() => { const c = window.__wfLaunch; if (!c) return false; const d = c.debug(); return d.state === 'ready' || d.state === 'skipped' || d.destroyed; }", timeout=25000)
            launch_state = page.evaluate("() => { const c = window.__wfLaunch; return c ? c.debug().state : null; }")
            rec.check(g, "demo Launch appears on visit", launch_state == "ready", launch_state, "ready")
            rec.check(g, "Launch overlay has a real .wf-launch__button", page.locator(".wf-launch__button").count() == 1,
                      page.locator(".wf-launch__button").count(), 1)
            dismiss_launch(page)
            wait_instance(page, mode="webgl", reason="ready")

            # Site index built from live Tabs + Select controls with real links.
            idx = page.evaluate(
                """(expectedUrls) => {
                  const index = document.querySelector('#page [data-site-index="water"]');
                  if (!index) return { exists: false };
                  const pools = Array.from(index.querySelectorAll('.wf-pool'));
                  const links = Array.from(index.querySelectorAll('a[href^="/"]'));
                  const hrefs = Array.from(new Set(links.map((a) => a.getAttribute('href'))));
                  const options = index.querySelectorAll('select[data-site-jump] option');
                  return {
                    exists: true,
                    kinds: pools.map((p) => p.getAttribute('data-water-kind')),
                    linkCount: links.length,
                    hrefs,
                    missing: expectedUrls.filter((u) => !hrefs.includes(u)),
                    optionCount: options.length,
                    selectMounted: pools.some((p) => p.getAttribute('data-water-kind') === 'select'),
                    tabsMounted: pools.some((p) => p.getAttribute('data-water-kind') === 'tabs'),
                  };
                }""",
                list(dict.fromkeys([p["url"] for p in manifest.get("allPages", [])])),
            )
            rec.check(g, "site index exists with live Tabs and Select pools",
                      idx.get("exists") and idx.get("selectMounted") and idx.get("tabsMounted"),
                      {"exists": idx.get("exists"), "kinds": idx.get("kinds")}, ["select", "tabs"])
            expected_urls = list(dict.fromkeys([p["url"] for p in manifest.get("allPages", [])]))
            sidebar_link_count = sum(len(grp["items"]) for grp in manifest.get("sidebar", []))
            rec.eq(g, "site index real links cover every page URL", idx.get("missing"), [])
            rec.eq(g, "site index jump select lists every sidebar destination (guides + components + Resources)", idx.get("optionCount"), sidebar_link_count)

            # Band order and docs links.
            ids = demo_band_ids(page)
            expected_component_ids = ["pool-button", "current"] + [
                f"pool-{c['slug']}" for c in comps[2:]
            ]
            expected_ids = ["pool-button", "site-index", "intro", "current"] + [
                f"pool-{c['slug']}" for c in comps[2:]
            ] + ["launch"]
            # Hero, site index, intro, slider, the POOLS bands, then launch.
            rec.eq(g, "demo band order (hero, site index, intro, slider, bands, launch)", ids, expected_ids)

            band_issues = []
            for c in comps:
                slug, num = c["slug"], c["num"]
                sel = {"button": "#pool-button", "slider": "#current"}.get(slug, f"#pool-{slug}")
                info = page.evaluate(
                    """({ sel, slug, num }) => {
                      const band = document.querySelector(sel);
                      if (!band) return { exists: false };
                      const link = band.querySelector('a[href="/docs/' + slug + '/"]')
                        || (slug === 'button' ? band.querySelector('a.hero-docs__link[href="/docs/"]') : null);
                      const text = band.innerText || '';
                      return { exists: true, hasLink: !!link, hasNum: text.includes(num + ' /') || slug === 'button' };
                    }""",
                    {"sel": sel, "slug": slug, "num": num},
                )
                if not info.get("exists"):
                    band_issues.append((slug, "band missing"))
                elif not info.get("hasLink"):
                    band_issues.append((slug, "docs link missing"))
                elif not info.get("hasNum"):
                    band_issues.append((slug, "eyebrow number missing"))
            rec.eq(g, "every component band exists with docs link and number", band_issues, [])
            launch_info = page.evaluate(
                """(num) => {
                  const band = document.querySelector('#launch');
                  if (!band) return null;
                  return { hasNum: (band.innerText || '').includes(num + ' /'), link: !!band.querySelector('a[href="/docs/launch/"]') };
                }""",
                launch.get("num", "14"),
            )
            rec.check(g, "launch band reflects its manifest number and docs link",
                      bool(launch_info and launch_info["hasNum"] and launch_info["link"]), launch_info,
                      {"hasNum": True, "link": True})

            # Lazy mounting: below-fold band must not be mounted before scroll.
            last_slug = comps[-1]["slug"]
            last_kind = kind_of(last_slug)
            last_sel = f"#pool-{last_slug}"
            before = page.evaluate(
                """({ sel, kind }) => {
                  const band = document.querySelector(sel);
                  const pools = band ? band.querySelectorAll('.wf-pool') : [];
                  const all = window.waterflow.debug();
                  return {
                    bandPools: pools.length,
                    kindPools: document.querySelectorAll('#page .wf-pool[data-water-kind="' + kind + '"]').length,
                    hasTemplate: !!(band && band.querySelector('template')),
                    hasLazyMarker: !!(band && (band.hasAttribute('data-lazy') || band.querySelector('[data-band-lazy]'))),
                    elements: all.elements,
                    instanceId: all.id,
                    canvases: document.querySelectorAll('.wf-canvas').length,
                  };
                }""",
                {"sel": last_sel, "kind": last_kind},
            )
            rec.eq(g, "below-fold band live sample is NOT mounted at load", before["bandPools"], 0)
            rec.check(g, "below-fold band keeps a <template> or lazy placeholder",
                      before["hasTemplate"] or before["hasLazyMarker"],
                      {"template": before["hasTemplate"], "marker": before["hasLazyMarker"]}, True)
            page.evaluate("(sel) => document.querySelector(sel).scrollIntoView({ block: 'center' })", last_sel)
            try:
                page.wait_for_function(
                    "(arg) => document.querySelectorAll(arg.sel + ' .wf-pool').length > 0", arg={"sel": last_sel}, timeout=5000
                )
                mounted = True
            except Exception:
                mounted = False
            after = page.evaluate(
                """({ sel, kind }) => {
                  const band = document.querySelector(sel);
                  return {
                    bandPools: band ? band.querySelectorAll('.wf-pool').length : 0,
                    kindPools: document.querySelectorAll('#page .wf-pool[data-water-kind="' + kind + '"]').length,
                    elements: window.waterflow.debug().elements,
                    instanceId: window.waterflow.debug().id,
                    canvases: document.querySelectorAll('.wf-canvas').length,
                  };
                }""",
                {"sel": last_sel, "kind": last_kind},
            )
            rec.check(g, "scrolling the band into view mounts its live control", mounted and after["bandPools"] >= 1,
                      {"mounted": mounted, "bandPools": after["bandPools"]}, ">= 1")
            rec.check(g, "lazy mount uses the same instance and one canvas",
                      after["instanceId"] == before["instanceId"] and after["canvases"] == 1,
                      {"before": [before["instanceId"], before["canvases"]], "after": [after["instanceId"], after["canvases"]]},
                      "same id, one canvas")
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(250)
            page.evaluate("(sel) => document.querySelector(sel).scrollIntoView({ block: 'center' })", last_sel)
            page.wait_for_timeout(350)
            rescroll = page.evaluate(
                """({ sel, kind }) => ({
                  bandPools: document.querySelector(sel).querySelectorAll('.wf-pool').length,
                  kindPools: document.querySelectorAll('#page .wf-pool[data-water-kind="' + kind + '"]').length,
                  elements: window.waterflow.debug().elements,
                })""",
                {"sel": last_sel, "kind": last_kind},
            )
            rec.check(g, "band mounts exactly once (no duplicates after re-scroll)",
                      rescroll["bandPools"] == after["bandPools"] and rescroll["kindPools"] == after["kindPools"]
                      and rescroll["elements"] == after["elements"],
                      {"after": after, "rescroll": rescroll}, "identical counts")

            # Offscreen pool freeze: scroll to the bottom and watch a top pool.
            page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
            page.wait_for_timeout(700)
            snap1 = page.evaluate(
                """() => {
                  const d = window.waterflow.debug();
                  const p = d.pools['button'] || Object.values(d.pools).find((x) => x.kind === 'button');
                  return p ? { inView: p.inView, steps: p.steps, time: p.time } : null;
                }"""
            )
            page.wait_for_timeout(550)
            snap2 = page.evaluate(
                """() => {
                  const d = window.waterflow.debug();
                  const p = d.pools['button'] || Object.values(d.pools).find((x) => x.kind === 'button');
                  return p ? { inView: p.inView, steps: p.steps, time: p.time } : null;
                }"""
            )
            rec.check(g, "offscreen pool freezes (inView false, no wave steps)",
                      bool(snap1 and snap2 and snap1["inView"] is False and snap1["steps"] == snap2["steps"] and snap1["time"] == snap2["time"]),
                      {"snap1": snap1, "snap2": snap2}, "same steps/time, inView false")
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "demo checks completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)


def run_demo_layout(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.demo"
    logs = []
    scenario = "demo-layout"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
            dismiss_launch(page)
            wait_instance(page, mode="webgl", reason="ready")
            for width in (390, 768, 1280):
                page.set_viewport_size({"width": width, "height": 900})
                page.wait_for_timeout(220)
                snap = page.evaluate(
                    """() => {
                      const pageEl = document.querySelector('#page');
                      const stages = Array.from(pageEl.children).filter((el) => el.matches('section.stage, footer.colophon'));
                      let overlap = 0;
                      for (let i = 1; i < stages.length; i += 1) {
                        const a = stages[i - 1].getBoundingClientRect();
                        const b = stages[i].getBoundingClientRect();
                        if (b.top < a.bottom - 2) overlap += 1;
                      }
                      const r = pageEl.getBoundingClientRect();
                      const dock = document.querySelector('#theme-dock');
                      const dr = dock ? dock.getBoundingClientRect() : null;
                      const chips = dock ? Array.from(dock.querySelectorAll('[data-theme]')).map((b) => {
                        const cr = b.getBoundingClientRect();
                        return { theme: b.dataset.theme, w: cr.width, h: cr.height };
                      }) : [];
                      const linkBox = (a) => { const lr = a.getBoundingClientRect(); return { href: a.getAttribute('href'), h: lr.height, w: lr.width }; };
                      return {
                        overlap,
                        pageWidth: r.width,
                        pageRight: r.right,
                        innerWidth: window.innerWidth,
                        innerHeight: window.innerHeight,
                        overflow: document.documentElement.scrollWidth - window.innerWidth,
                        stages: stages.length,
                        padRight: getComputedStyle(document.body).paddingRight,
                        dock: dr ? { l: dr.left, r: dr.right, t: dr.top, b: dr.bottom, w: dr.width, h: dr.height } : null,
                        chips,
                        heroLinks: Array.from(document.querySelectorAll('.hero-links__link')).map(linkBox),
                        footerLinks: Array.from(document.querySelectorAll('.colophon a')).map(linkBox),
                      };
                    }"""
                )
                cap = 460 if width < 700 else (720 if width < 1000 else 1180)
                rec.eq(g, f"{width}px: one stacked column (no band overlaps)", snap["overlap"], 0)
                rec.check(g, f"{width}px: page column width respects the single-column caps",
                          snap["pageWidth"] <= cap + 2 and snap["pageWidth"] >= min(snap["innerWidth"], cap) - 40,
                          snap["pageWidth"], f"<= {cap} and near min(viewport, {cap})")
                rec.check(g, f"{width}px: no horizontal overflow", snap["overflow"] <= 1, snap["overflow"], "<= 1")
                if width == 1280:
                    d = snap["dock"] or {}
                    rec.eq(g, "1280px: the body reserves a 76 px right gutter for the theme rail", snap["padRight"], "76px")
                    rec.check(g, "1280px: the page column ends inside the reserved gutter; the hero shows 3 project links and the colophon 6 links, all >= 44 px",
                              snap["pageRight"] <= snap["innerWidth"] - 76 + 1
                              and len(snap["heroLinks"]) == 3 and all(l["h"] >= 43.5 and l["w"] > 0 for l in snap["heroLinks"])
                              and len(snap["footerLinks"]) == 6 and all(l["h"] >= 43.5 and l["w"] > 0 for l in snap["footerLinks"]),
                              {"pageRight": snap["pageRight"], "innerWidth": snap["innerWidth"],
                               "heroLinks": snap["heroLinks"], "footerLinks": snap["footerLinks"]},
                              "page right <= innerWidth - 76, 3 hero + 6 colophon links >= 44 px")
                    rec.check(g, "1280px: the eight-theme dock is a vertical rail right of the page column, inside the viewport, every chip >= 44x44",
                              bool(d) and d["l"] >= snap["pageRight"] + 4 and d["r"] <= snap["innerWidth"] - 1
                              and d["t"] >= 0 and d["b"] <= snap["innerHeight"] + 1
                              and d["w"] <= 72 and d["h"] > d["w"]
                              and len(snap["chips"]) == 8 and sorted(c["theme"] for c in snap["chips"]) == sorted(EXPECTED_THEMES)
                              and all(c["w"] >= 43.5 and c["h"] >= 43.5 for c in snap["chips"]),
                              {"dock": d, "pageRight": snap["pageRight"], "innerWidth": snap["innerWidth"],
                               "innerHeight": snap["innerHeight"], "chips": snap["chips"]},
                              "rail left >= pageRight + 4, right <= innerWidth - 1, 8 chips >= 44x44")
                else:
                    rec.check(g, f"{width}px: no theme rail — the dock stays clear of the page column bottom",
                              snap["dock"] is None or (snap["dock"]["h"] < snap["dock"]["w"] or snap["dock"]["w"] > 100),
                              snap["dock"], "bottom bar below 1000 px")
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "demo layout completed", False, traceback.format_exc()[-1500:], "no exception")


PROJECT_LINKS = SITE_PROJECT_LINKS
PROJECT_HREFS = tuple(h for h, _ in PROJECT_LINKS)
DOCS_LAYOUT_JS = """() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const cs = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el) : null; };
  const dock = document.querySelector('#theme-dock');
  const dr = dock ? dock.getBoundingClientRect() : null;
  const chips = dock ? Array.from(dock.querySelectorAll('[data-theme]')).map((b) => { const br = b.getBoundingClientRect(); return { theme: b.dataset.theme, w: br.width, h: br.height }; }) : [];
  const linkBox = (a) => { const lr = a.getBoundingClientRect(); return { href: a.getAttribute('href'), h: lr.height, w: lr.width, text: (a.textContent || '').trim() }; };
  const toggle = document.getElementById('docs-nav-toggle');
  const panel = document.querySelector('.docs-nav__panel');
  const scrim = document.querySelector('.docs-nav__scrim');
  const sidebar = document.querySelector('.doc-sidebar');
  const toc = document.querySelector('.doc-toc');
  return {
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    padRight: getComputedStyle(document.body).paddingRight,
    layout: r('.doc-layout'),
    layoutDisplay: cs('.doc-layout') ? cs('.doc-layout').display : null,
    layoutCols: cs('.doc-layout') ? cs('.doc-layout').gridTemplateColumns : null,
    article: r('.doc-article'),
    sidebar: sidebar ? Object.assign({ disp: getComputedStyle(sidebar).display, pos: getComputedStyle(sidebar).position,
      groups: Array.from(sidebar.querySelectorAll('.doc-sidebar__title')).map((p) => p.textContent.trim()),
      links: sidebar.querySelectorAll('.doc-sidebar__link').length,
      current: Array.from(sidebar.querySelectorAll('.doc-sidebar__link[aria-current="page"]')).map((a) => (a.textContent || '').trim()),
      externals: Array.from(sidebar.querySelectorAll('.doc-sidebar__link[target="_blank"]')).map((a) => ({ href: a.getAttribute('href'), rel: a.getAttribute('rel') })),
      plain: !!sidebar.querySelector('a[href="/examples/plain.html"]') }, r('.doc-sidebar')) : null,
    tocDisplay: cs('.doc-toc') ? cs('.doc-toc').display : null,
    toc: toc ? Object.assign({ display: getComputedStyle(toc).display, pos: getComputedStyle(toc).position,
      links: Array.from(toc.querySelectorAll('.toc__link')).map((a) => a.getAttribute('href')),
      missing: Array.from(toc.querySelectorAll('.toc__link')).map((a) => a.getAttribute('href').slice(1)).filter((id) => !document.getElementById(id)),
      current: Array.from(toc.querySelectorAll('.toc__link[aria-current]')).map((a) => a.getAttribute('href')) }, r('.doc-toc')) : null,
    h2ids: Array.from(document.querySelectorAll('.doc-article h2[id]')).map((h) => h.id),
    toggle: toggle ? Object.assign({ disp: getComputedStyle(toggle).display, expanded: toggle.getAttribute('aria-expanded') }, r('#docs-nav-toggle')) : null,
    panelVis: panel ? getComputedStyle(panel).visibility : null,
    scrimVis: scrim ? getComputedStyle(scrim).visibility : null,
    navOpen: document.getElementById('docs-nav') ? document.getElementById('docs-nav').dataset.open : null,
    drawerGroups: document.querySelectorAll('.docs-nav .docs-nav__group-title').length,
    drawerLinks: document.querySelectorAll('.docs-nav .docs-nav__link').length,
    drawerPanels: Array.from(document.querySelectorAll('.docs-nav .docs-nav__group')).map((p) => p.querySelectorAll('.docs-nav__link').length),
    drawerOptions: document.querySelectorAll('.docs-nav select').length,
    drawerTabs: document.querySelectorAll('.docs-nav [role="tab"]').length,
    drawerSearch: !!document.getElementById('docs-nav-search'),
    drawerCurrent: Array.from(document.querySelectorAll('.docs-nav a.docs-nav__link[aria-current="page"]')).map((a) => a.getAttribute('href')),
    dock: dr ? { l: dr.left, r: dr.right, t: dr.top, b: dr.bottom, w: dr.width, h: dr.height } : null,
    chips,
    hasFooter: !!document.querySelector('.doc-footer'),
    colophon: !!document.querySelector('.colophon'),
    footerLinks: Array.from(document.querySelectorAll('.doc-footer a, .colophon a')).map(linkBox),
    hasHeroLinks: !!document.querySelector('.hero-links'),
    hasSearch: !!document.getElementById('docs-search-trigger'),
    canvases: document.querySelectorAll('.wf-canvas').length,
    breadcrumbPool: !!document.querySelector('.doc-breadcrumb .wf-pool--breadcrumb'),
    searchPool: !!document.querySelector('.doc-search .wf-pool--commandpalette'),
  };
}"""


def run_docs_layout(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.docslayout"
    logs = []
    try:
        # Desktop 1280: three columns — grouped sidebar, article, "On this page" rail.
        with open_page(browser, browser_name, base, viewport=(1280, 900), dpr=1, mobile=False, touch=False,
                       logs=logs, scenario="docs-layout") as (ctx, page):
            page.goto(f"{base}/docs/toast/", wait_until="load")
            page.wait_for_timeout(420)
            desk = page.evaluate(DOCS_LAYOUT_JS)
            a, d, t = desk["article"] or {}, desk["dock"] or {}, desk["toggle"] or {}
            s, toc = desk["sidebar"] or {}, desk["toc"] or {}
            project = [(l["href"], l["h"], l["w"]) for l in desk["footerLinks"] if l["href"] in PROJECT_HREFS]
            rec.check(g, "1280px docs: three-column grid — sticky grouped sidebar (7 groups / 81 links, Toast current), wider article, sticky 'On this page' rail with all 7 section links, drawer toggle hidden",
                      desk["overflow"] <= 1 and desk["padRight"] == "76px"
                      and desk["layoutDisplay"] == "grid"
                      and s.get("disp") not in (None, "none") and s.get("pos") == "sticky"
                      and 190 <= s.get("w", 0) <= 230
                      and s.get("groups") == EXPECTED_SIDEBAR_GROUPS and s.get("links") == 81
                      and s.get("current") == ["Toast"] and s.get("plain") is True
                      and len(s.get("externals") or []) == 2
                      and all("noopener" in (e.get("rel") or "") for e in s.get("externals") or [])
                      and toc.get("display") not in (None, "none")
                      and t.get("disp") == "none",
                      {"layout": desk["layoutCols"], "sidebar": s, "toc": toc, "article": a,
                       "toggle": t, "navOpen": desk["navOpen"], "panelVis": desk["panelVis"]},
                      "grid 3 columns, sticky sidebar + TOC, toggle hidden")
            rec.check(g, "1280px docs: sidebar + article + TOC sit in order inside the reserved 76 px rail gutter, all 7 TOC ids resolve to page h2s, and the drawer stays closed",
                      s.get("disp") not in (None, "none") and toc.get("display") not in (None, "none")
                      and s.get("r", 1e9) <= a.get("l", 0) + 1 and a.get("r", 1e9) <= toc.get("l", 0) + 1
                      and a.get("w", 0) >= 600 and 150 <= toc.get("w", 0) <= 200
                      and toc.get("pos") == "sticky" and len(toc.get("links") or []) == 7
                      and toc.get("missing") == [] and sorted(toc.get("links") or []) == sorted("#" + i for i in desk["h2ids"])
                      and a.get("r", 1e9) <= desk["innerWidth"] - 76
                      and t.get("disp") == "none"
                      and desk["navOpen"] == "false" and desk["panelVis"] == "hidden" and desk["scrimVis"] == "hidden",
                      {"sidebar": s, "article": a, "toc": toc, "toggle": t,
                       "navOpen": desk["navOpen"], "panelVis": desk["panelVis"], "scrimVis": desk["scrimVis"]},
                      "sidebar < article < toc, article >= 600 px, 7 TOC links, toggle hidden")
            rec.check(g, "1280px docs: live docs chrome — breadcrumb and search are mounted library controls (3 instances/canvases on a component page), search trigger visible",
                      desk["hasSearch"] and desk["breadcrumbPool"] and desk["searchPool"] and desk["canvases"] == 3,
                      {"hasSearch": desk["hasSearch"], "breadcrumbPool": desk["breadcrumbPool"],
                       "searchPool": desk["searchPool"], "canvases": desk["canvases"]},
                      {"hasSearch": True, "breadcrumbPool": True, "searchPool": True, "canvases": 3})
            rec.check(g, "1280px docs: the theme dock is a vertical rail right of the article and TOC, inside the viewport, 8 chips >= 44x44",
                      bool(d) and d["l"] >= a.get("r", 1e9) + 4 and d["l"] >= (toc.get("r") or 0) + 4
                      and d["r"] <= desk["innerWidth"] - 1
                      and d["t"] >= 0 and d["b"] <= desk["innerHeight"] + 1 and d["w"] <= 72 and d["h"] > d["w"]
                      and len(desk["chips"]) == 8 and sorted(c["theme"] for c in desk["chips"]) == sorted(EXPECTED_THEMES)
                      and all(c["w"] >= 43.5 and c["h"] >= 43.5 for c in desk["chips"]),
                      {"dock": d, "article": a, "toc": toc, "chips": desk["chips"]}, "rail right of article + TOC, 8 chips >= 44x44")
            rec.check(g, "docs footer: repository and author links present as 44 px targets on the desktop page (no email, no demo colophon on docs)",
                      desk["hasFooter"] and not desk["colophon"] and not desk["hasHeroLinks"]
                      and len(project) == 2 and all(p[1] >= 43.5 and p[2] > 0 for p in project),
                      {"project": project, "hasFooter": desk["hasFooter"], "colophon": desk["colophon"],
                       "hasHeroLinks": desk["hasHeroLinks"]},
                      "2 project links >= 44 px in .doc-footer")
            # Sidebar navigation: click a real link, the current marker follows.
            page.locator('.doc-sidebar a.doc-sidebar__link[href="/docs/switch/"]').click()
            page.wait_for_url("**/docs/switch/", timeout=10000)
            page.wait_for_timeout(420)
            sw = page.evaluate(DOCS_LAYOUT_JS)
            rec.check(g, "1280px docs: clicking a sidebar link opens that page and moves aria-current to it; the TOC rail lists the new page's sections",
                      (sw["sidebar"] or {}).get("current") == ["Switch"]
                      and (sw["toc"] or {}).get("missing") == []
                      and sorted((sw["toc"] or {}).get("links") or []) == sorted("#" + i for i in sw["h2ids"])
                      and sw["toggle"]["disp"] == "none" and sw["overflow"] <= 1,
                      {"current": (sw["sidebar"] or {}).get("current"), "toc": (sw["toc"] or {}).get("links"),
                       "h2": sw["h2ids"], "toggle": sw["toggle"]},
                      "current Switch, TOC matches")
            # TOC link scrolls to the section and the scrollspy marks it.
            page.locator('.doc-toc a.toc__link[href="#accessibility"]').click()
            page.wait_for_function("() => location.hash === '#accessibility'", timeout=5000)
            page.wait_for_timeout(650)
            spy = page.evaluate(
                """() => { const h = document.getElementById('accessibility');
                    const hr = h ? h.getBoundingClientRect() : null;
                    const active = Array.from(document.querySelectorAll('.doc-toc a.toc__link[aria-current]')).map((a) => a.getAttribute('href'));
                    return { hash: location.hash, headingTop: hr ? hr.top : null, active }; }"""
            )
            rec.check(g, "1280px docs: an 'On this page' link jumps to its section and the scrollspy marks it aria-current=location",
                      spy["hash"] == "#accessibility" and spy["headingTop"] is not None and -10 <= spy["headingTop"] <= 180
                      and "#accessibility" in spy["active"],
                      spy, "hash #accessibility, heading near top, active link")
            check_console_clean(rec, browser_name, "docs layout", logs)

        # Desktop 1440: same three columns on a wider article.
        logs1440 = []
        with open_page(browser, browser_name, base, viewport=(1440, 900), dpr=1, mobile=False, touch=False,
                       logs=logs1440, scenario="docs-layout-1440") as (ctx, page):
            page.goto(f"{base}/docs/select/", wait_until="load")
            page.wait_for_timeout(420)
            wide = page.evaluate(DOCS_LAYOUT_JS)
            ws, wt, wa, wd = wide["sidebar"] or {}, wide["toc"] or {}, wide["article"] or {}, wide["dock"] or {}
            rec.check(g, "1440px docs: sidebar, wider article, TOC rail and theme rail (right of TOC), toggle hidden, no overflow",
                      wide["overflow"] <= 1 and wide["layoutDisplay"] == "grid"
                      and ws.get("disp") not in (None, "none") and wt.get("display") not in (None, "none")
                      and ws.get("r", 1e9) <= wa.get("l", 0) + 1 and wa.get("r", 1e9) <= wt.get("l", 0) + 1
                      and wa.get("w", 0) >= a.get("w", 0) + 100
                      and wa.get("r", 1e9) <= wide["innerWidth"] - 76
                      and bool(wd) and wd["l"] >= wt.get("r", 0) + 4 and wd["r"] <= wide["innerWidth"] - 1
                      and wide["toggle"]["disp"] == "none",
                      {"sidebar": ws, "article": wa, "toc": wt, "dock": wd, "toggle": wide["toggle"]},
                      "3 columns at 1440, article wider than at 1280")
            check_console_clean(rec, browser_name, "docs layout 1440", logs1440)

        # Tablet 1100: the 1000-1279 px single column with the drawer toggle.
        logs1100 = []
        with open_page(browser, browser_name, base, viewport=(1100, 900), dpr=1, mobile=False, touch=False,
                       logs=logs1100, scenario="docs-layout-1100") as (ctx, page):
            page.goto(f"{base}/docs/toast/", wait_until="load")
            page.wait_for_timeout(340)
            mid = page.evaluate(DOCS_LAYOUT_JS)
            ms, mt, ma, mto = mid["sidebar"] or {}, mid["toc"] or {}, mid["article"] or {}, mid["toggle"] or {}
            rec.check(g, "1100px docs: single 1180 px column — sidebar and TOC hidden, drawer toggle visible (44 px, aria-expanded=false), article inside 1100 px, no overflow",
                      mid["overflow"] <= 1 and ms.get("disp") == "none" and mt.get("display") == "none"
                      and mto.get("disp") not in (None, "none") and mto.get("expanded") == "false"
                      and mto.get("w", 0) >= 44 and mto.get("h", 0) >= 44
                      and ma.get("w", 0) >= 900 and ma.get("w", 0) <= 1100
                      and mid["navOpen"] == "false" and mid["panelVis"] == "hidden",
                      {"sidebar": ms.get("disp"), "toc": mt.get("display"), "toggle": mto, "article": ma},
                      "1100: rails hidden, toggle visible, single column")
            check_console_clean(rec, browser_name, "docs layout 1100", logs1100)

        # Phone 390: the drawer-only column, rails hidden, footer links present.
        with open_page(browser, browser_name, base, logs=logs, scenario="docs-layout-phone") as (ctx, page):
            page.goto(f"{base}/docs/toast/", wait_until="load")
            page.wait_for_timeout(340)
            phone = page.evaluate(DOCS_LAYOUT_JS)
            pa, pd = phone["article"] or {}, phone["dock"] or {}
            ps, pt = phone["sidebar"] or {}, phone["toc"] or {}
            pp = [(l["href"], l["h"]) for l in phone["footerLinks"] if l["href"] in PROJECT_HREFS]
            rec.check(g, "390px docs: phone layout unchanged — drawer toggle visible, sidebar and TOC hidden, drawer closed, article fits 390 px, bottom dock bar (not a rail), footer links >= 44 px",
                      phone["overflow"] <= 1
                      and phone["tocDisplay"] == "none" and ps.get("disp") == "none"
                      and phone["toggle"] is not None and phone["toggle"]["disp"] != "none"
                      and phone["toggle"]["w"] >= 44 and phone["toggle"]["h"] >= 44
                      and phone["panelVis"] == "hidden" and pa.get("w", 1e9) <= 390
                      and bool(pd) and pd["w"] > 100 and pd["b"] <= 844 + 1
                      and len(pp) == 2 and all(h >= 43.5 for _, h in pp),
                      {"article": pa, "toggle": phone["toggle"], "tocDisplay": phone["tocDisplay"],
                       "sidebar": ps.get("disp"), "dock": pd, "footerProject": pp},
                      "390: toggle visible, rails hidden, bottom dock, footer links")
            page.locator("#docs-nav-toggle").click()
            page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'true'", timeout=4000)
            page.wait_for_timeout(300)
            opened = page.evaluate(DOCS_LAYOUT_JS)
            rec.check(g, "390px docs: the topbar toggle opens the drawer — 7 groups / 81 links in panels [4, 23, 11, 11, 11, 18, 3], search button present, no tabs/select, current page marked; panel and scrim visible, toggle aria-expanded=true",
                      opened["navOpen"] == "true" and opened["panelVis"] == "visible" and opened["scrimVis"] == "visible"
                      and (opened["toggle"] or {}).get("expanded") == "true"
                      and opened["drawerGroups"] == 7 and opened["drawerLinks"] == 81 and opened["drawerTabs"] == 0
                      and opened["drawerPanels"] == EXPECTED_SIDEBAR_GROUP_COUNTS and opened["drawerOptions"] == 0
                      and opened["drawerSearch"] is True
                      and opened["drawerCurrent"] == ["/docs/toast/"],
                      {"open": opened["navOpen"], "panelVis": opened["panelVis"], "scrimVis": opened["scrimVis"],
                       "groups": opened["drawerGroups"], "links": opened["drawerLinks"], "tabs": opened["drawerTabs"],
                       "panels": opened["drawerPanels"], "options": opened["drawerOptions"],
                       "search": opened["drawerSearch"], "current": opened["drawerCurrent"]},
                      "open, visible, 7 groups/81 links/[4, 23, 11, 11, 11, 18, 3] panels, search button, current marked")
            page.keyboard.press("Escape")
            page.wait_for_function("() => document.getElementById('docs-nav').dataset.open === 'false'", timeout=4000)
            try:
                page.wait_for_function(
                    "() => getComputedStyle(document.querySelector('.docs-nav__panel')).visibility === 'hidden'",
                    timeout=3000,
                )
            except Exception:
                pass
            closed = page.evaluate("() => ({ open: document.getElementById('docs-nav').dataset.open, vis: getComputedStyle(document.querySelector('.docs-nav__panel')).visibility, active: document.activeElement ? document.activeElement.id : null })")
            rec.check(g, "390px docs: Escape closes the drawer and returns focus to the toggle",
                      closed["open"] == "false" and closed["vis"] == "hidden" and closed["active"] == "docs-nav-toggle",
                      closed, "closed + focus toggle")
            check_console_clean(rec, browser_name, "docs layout phone", logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "docs layout completed", False, traceback.format_exc()[-1500:], "no exception")


def static_links(rec: Recorder):
    g = "static.links"
    site = ROOT / "site"
    targets = [site / "index.html", site / "404.html", site / "docs" / "index.html"] + sorted((site / "docs").glob("*/index.html"))
    missing = []
    email_hits = []
    footer_rule = []
    for path in targets:
        if not path.is_file():
            missing.append((str(path.name), "file missing"))
            continue
        rel = path.relative_to(site).as_posix()
        if rel == "docs/getting-started/index.html":
            continue  # meta-refresh redirect stub: no chrome, no footer
        html = path.read_text(encoding="utf-8")
        if rel == "index.html":
            if 'class="landing-footer"' not in html:
                missing.append((rel, "landing-footer"))
        elif 'class="doc-footer"' not in html:
            missing.append((rel, "doc-footer"))
        for href, _label in PROJECT_LINKS:
            if f'href="{href}"' not in html:
                missing.append((rel, f"href {href}"))
        low = html.lower()
        if "mailto:" in low or "gmail" in low:
            email_hits.append(rel)
        if rel != "index.html":
            nav = html.split('class="doc-footer__nav"', 1)[-1].split("</nav>", 1)[0] if 'class="doc-footer__nav"' in html else ""
            nav_items = nav.count("<li>")
            nav_groups = nav.count("<ul>")
            if not ('href="/docs/#components"' in nav and nav_groups == 2 and nav_items <= 10):
                footer_rule.append((rel, {"nav_items": nav_items, "nav_groups": nav_groups}))
    rec.eq(g, "landing page, every docs page and 404 carry their footer (landing-footer / doc-footer) and link the repository + author", missing[:12], [])
    rec.eq(g, "no email (mailto:/gmail) anywhere in the built site", email_hits[:12], [])
    rec.eq(g, "compact docs footer: every docs page has 2 footer nav groups with <= 10 links and the All 74 pages link (/docs/#components)", footer_rule[:8], [])
    launch_html = (site / "index.html").read_text(encoding="utf-8") if (site / "index.html").is_file() else ""
    rec.check(g, "landing page carries the landing footer (Start / Live samples / Project), Documentation + Plain example + All 74 pages, and no demo or email link",
              'class="landing-footer"' in launch_html
              and 'href="/docs/"' in launch_html and 'href="/examples/plain.html"' in launch_html
              and 'href="/docs/#components"' in launch_html
              and all(f'href="{h}"' in launch_html for h, _ in PROJECT_LINKS)
              and "Live demo" not in launch_html and 'href="/index.html"' not in launch_html
              and 'data-site-index' not in launch_html and 'class="site-index' not in launch_html
              and "mailto:" not in launch_html.lower() and "gmail" not in launch_html.lower(),
              {"footer": 'class="landing-footer"' in launch_html,
               "docs": 'href="/docs/"' in launch_html, "plain": 'href="/examples/plain.html"' in launch_html,
               "allPages": 'href="/docs/#components"' in launch_html,
               "demoText": "Live demo" in launch_html, "email": "mailto:" in launch_html.lower()},
              "landing footer + site/project links, no demo/email")
    html404 = (site / "404.html").read_text(encoding="utf-8") if (site / "404.html").is_file() else ""
    rec.check(g, "404.html carries the linked docs footer (Documentation, Plain example, project links) and no demo link or email",
              'class="doc-footer"' in html404 and 'href="/docs/"' in html404 and 'href="/examples/plain.html"' in html404
              and 'href="/"' in html404 and "Live demo" not in html404 and 'data-site-index' not in html404
              and "mailto:" not in html404.lower() and "gmail" not in html404.lower(),
              [tok for tok in ("doc-footer", 'href="/docs/"', 'href="/examples/plain.html"', 'href="/"') if tok not in html404],
              "doc-footer with links, no demo/email")
    css = read_text("styles.css")
    flat_css = re.sub(r"\s+", " ", css)
    rec.check(g, "desktop theme rail CSS: reserved 76 px gutter at min-width 1000 px and a 62 px right-edge rail with 44 px chips",
              "@media (min-width: 1000px) { :root { --dock-reserve: 76px; } body { padding-right: var(--dock-reserve); } .theme-dock {" in flat_css
              and "flex-direction: column; flex-wrap: nowrap; align-items: stretch; width: 62px;" in flat_css
              and "transform: translateY(-50%);" in flat_css
              and ".theme-dock__btn { flex-direction: column;" in flat_css and "min-height: 44px;" in flat_css,
              [tok for tok in ("--dock-reserve: 76px;", "width: 62px;", "translateY(-50%)", "min-height: 44px;") if tok not in flat_css],
              "reserve 76 px + 62 px rail + 44 px chips")
    rec.check(g, "docs layout CSS: 1180 px single column at 1000-1279 px; 1280 px three-column grid (210 px sidebar, fluid article, 176 px TOC) with sticky rails and hidden drawer toggle; both rails hidden below 1280 px",
              "@media (min-width: 1000px) { .doc-layout { max-width: 1180px; padding: 0 32px; }" in flat_css
              and "@media (min-width: 1280px) { .doc-layout { display: grid; grid-template-columns: 210px minmax(0, 1fr) 176px; column-gap: 28px; align-items: start; max-width: 1440px; padding: 0 28px; }" in flat_css
              and ".doc-sidebar, .doc-toc { display: none; }" in flat_css
              and ".doc-sidebar, .doc-toc { display: block; position: sticky; top: 60px; max-height: calc(100vh - 60px); overflow-y: auto; padding: 36px 0 24px;" in flat_css
              and 'body[data-page="docs"] .docs-nav__toggle { display: none; }' in flat_css
              and ".doc-sidebar__link[aria-current=\"page\"]" in flat_css
              and "grid-template-columns: 220px" not in flat_css,
              {"layout1180": "@media (min-width: 1000px) { .doc-layout { max-width: 1180px; padding: 0 32px; }" in flat_css,
               "grid1280": "grid-template-columns: 210px minmax(0, 1fr) 176px" in flat_css,
               "railsHidden": ".doc-sidebar, .doc-toc { display: none; }" in flat_css,
               "railsSticky": ".doc-sidebar, .doc-toc { display: block; position: sticky; top: 60px;" in flat_css,
               "toggleHidden": 'body[data-page="docs"] .docs-nav__toggle { display: none; }' in flat_css},
              "three-column docs layout at 1280+")


# --- fallback, context loss, reduced motion --------------------------------


BLOCK_WEBGL_JS = """
(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
    if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') return null;
    return orig.call(this, type, ...rest);
  };
})();
"""


def run_fallback_and_motion(rec: Recorder, browser, browser_name: str, base: str, manifest):
    gf = f"{browser_name}.fallback"
    gm = f"{browser_name}.motion"
    comps = manifest.get("components", [])
    # --- CSS fallback: WebGL2 blocked, all component pages -----------------
    logs = []
    scenario = "fallback-css"
    try:
        with open_page(browser, browser_name, base, init_scripts=[BLOCK_WEBGL_JS], logs=logs, scenario=scenario) as (ctx, page):
            issues = []
            for c in comps:
                slug, kind = c["slug"], kind_of(c["slug"])
                page.goto(f"{base}/docs/{slug}/", wait_until="load")
                wait_instance(page, mode="css")
                snap = page.evaluate(
                    """(kind) => {
                      const pool = document.querySelector('#page .wf-pool[data-water-kind="' + kind + '"]');
                      if (!pool) return { missing: true };
                      const surface = pool.querySelector('.wf-css-surface');
                      const fill = pool.querySelector('.wf-css-fill');
                      const cs = surface ? getComputedStyle(surface) : null;
                      const fillRect = fill ? fill.getBoundingClientRect() : null;
                      const poolRect = pool.getBoundingClientRect();
                      const d = window.waterflow.debug();
                      const p = Object.values(d.pools).find((x) => x.kind === kind);
                      return {
                        mode: pool.getAttribute('data-water-mode'),
                        surfaceVisible: !!surface && cs.display !== 'none' && cs.visibility !== 'hidden',
                        hasFill: !!fill,
                        fillRatio: fillRect && poolRect.height > 1 ? fillRect.height / poolRect.height : null,
                        debugMode: d.mode,
                        poolFill: p ? p.fill : null,
                        canvasVisible: !!document.querySelector('.wf-canvas[data-mode="webgl"]'),
                      };
                    }""",
                    kind,
                )
                if snap.get("missing"):
                    issues.append((slug, "pool missing"))
                    continue
                if snap["debugMode"] != "css" or snap["mode"] != "css":
                    issues.append((slug, f"mode {snap['debugMode']}/{snap['mode']}"))
                if not snap["surfaceVisible"]:
                    issues.append((slug, "CSS surface not visible"))
                if snap["canvasVisible"]:
                    issues.append((slug, "WebGL canvas shown"))
                if kind in CSS_FILL_KINDS and kind != PORTAL_KIND and not snap["hasFill"]:
                    issues.append((slug, "no .wf-css-fill"))
            rec.eq(gf, "CSS fallback mounts every kind in css mode with visible surface + fill", issues, [])

            # Controls stay usable in CSS mode (field / switch / disclosure pages).
            page.goto(f"{base}/docs/switch/", wait_until="load")
            wait_instance(page, mode="css")
            page.locator('#page .wf-pool[data-water-kind="switch"] > [data-water]').click()
            page.wait_for_function("() => { const w = window.waterflow.debug(); const p = Object.values(w.pools).find((x) => x.kind === 'switch'); return p && Math.abs(p.fill - 0.94) < 0.04; }", timeout=3000)
            # The CSS fill height transitions to the new state; wait for it to settle before measuring.
            try:
                page.wait_for_function(
                    """() => {
                      const pool = document.querySelector('#page .wf-pool[data-water-kind="switch"]');
                      const fill = pool && pool.querySelector('.wf-css-fill');
                      if (!fill) return false;
                      const fr = fill.getBoundingClientRect(), pr = pool.getBoundingClientRect();
                      return pr.height > 0 && Math.abs(fr.height / pr.height - 0.94) < 0.08;
                    }""",
                    timeout=3000,
                )
            except Exception:
                pass
            fill_ratio = page.evaluate(
                """() => {
                  const pool = document.querySelector('#page .wf-pool[data-water-kind="switch"]');
                  const fill = pool.querySelector('.wf-css-fill');
                  const fr = fill.getBoundingClientRect(), pr = pool.getBoundingClientRect();
                  return pr.height > 0 ? fr.height / pr.height : 0;
                }"""
            )
            rec.close(gf, "CSS switch fill tracks .94 state", fill_ratio, 0.94, 0.08)

            page.goto(f"{base}/docs/field/", wait_until="load")
            wait_instance(page, mode="css")
            page.locator('#page .wf-pool[data-water-kind="field"] > [data-water]').fill("Tide note")
            page.wait_for_function("() => { const p = document.querySelector('#page .wf-pool[data-water-kind=\"field\"]'); const v = parseFloat(getComputedStyle(p).getPropertyValue('--wf-fill')); return Number.isFinite(v) && v > 0.3; }", timeout=3000)
            v = page.evaluate("() => parseFloat(getComputedStyle(document.querySelector('#page .wf-pool[data-water-kind=\"field\"]')).getPropertyValue('--wf-fill'))")
            rec.check(gf, "CSS field fill rises with typed text", v > 0.3, v, "> 0.3")
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "fallback css completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)

    # --- Context loss and recovery ----------------------------------------
    logs = []
    scenario = "fallback-context-loss"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "switch", mode="webgl", logs=logs, scenario=scenario)
            lost = page.evaluate(
                """() => {
                  const c = document.querySelector('#page .wf-canvas');
                  const gl = c && c.getContext('webgl2');
                  if (!gl) return { ok: false, why: 'no webgl2 context' };
                  const ext = gl.getExtension('WEBGL_lose_context');
                  if (!ext) return { ok: false, why: 'WEBGL_lose_context unavailable' };
                  window.__loseExt = ext;
                  window.__loseGl = gl;
                  ext.loseContext();
                  return { ok: true };
                }"""
            )
            if not lost.get("ok"):
                rec.skip(gf, "WebGL context loss recovery", lost.get("why", "unavailable"))
            else:
                try:
                    page.wait_for_function("() => { const d = window.waterflow.debug(); return d.mode === 'css'; }", timeout=8000)
                    rec.check(gf, "context loss drops to the CSS fallback", True, "css", "css")
                except Exception:
                    rec.check(gf, "context loss drops to the CSS fallback", False, page.evaluate("() => window.waterflow.debug().mode"), "css")
                page.evaluate("() => { try { window.__loseExt.restoreContext(); } catch (e) {} return true; }")
                try:
                    page.wait_for_function("() => { const d = window.waterflow.debug(); return d.mode === 'webgl' && d.reason === 'ready'; }", timeout=20000)
                    rec.check(gf, "renderer recovers to WebGL after restoreContext", True, "webgl/ready", "webgl/ready")
                except Exception:
                    rec.check(gf, "renderer recovers to WebGL after restoreContext", False,
                              page.evaluate("() => { const d = window.waterflow.debug(); return [d.mode, d.reason]; }"), ["webgl", "ready"])
                canv = page.evaluate("() => ({ page: document.querySelectorAll('#page .wf-canvas').length, total: document.querySelectorAll('.wf-canvas').length })")
                rec.check(gf, "context loss creates no duplicate canvas (one in #page, three in the document)",
                          canv == {"page": 1, "total": 3}, canv, {"page": 1, "total": 3})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "fallback context loss completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)

    # --- Reduced motion ----------------------------------------------------
    logs = []
    scenario = "motion"
    try:
        with open_page(browser, browser_name, base, reduced_motion="reduce", logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, "switch", mode="css", logs=logs, scenario=scenario)
            rm = page.evaluate(
                """() => {
                  const d = window.waterflow.debug();
                  const pool = document.querySelector('#page .wf-pool[data-water-kind="switch"]');
                  const fill = pool.querySelector('.wf-css-fill');
                  const cs = fill ? getComputedStyle(fill) : null;
                  return { mode: d.mode, reduced: d.reducedMotion, transition: cs ? cs.transitionDuration : null };
                }"""
            )
            rec.check(gm, "reduced motion selects CSS still water", rm["mode"] == "css" and rm["reduced"] is True, rm, {"mode": "css", "reduced": True})
            rec.check(gm, "reduced motion removes CSS fill transitions",
                      rm["transition"] in ("0s", "0s, 0s", "0s, 0s, 0s", "0s, 0s, 0s, 0s") or rm["transition"] == "0s",
                      rm["transition"], "0s")
            page.locator('#page .wf-pool[data-water-kind="switch"] > [data-water]').click()
            page.wait_for_function("() => { const d = window.waterflow.debug(); const c = d.controls.find((x) => x.kind === 'switch'); return c && c.state === 'on'; }", timeout=3000)
            rec.check(gm, "state still changes under reduced motion", True, page.evaluate("() => window.waterflow.debug().controls.find((x) => x.kind === 'switch').state"), "on")

            page.goto(f"{base}/docs/progress/", wait_until="load")
            wait_instance(page, mode="css")
            page.evaluate("() => { const el = document.querySelector('#page .wf-pool[data-water-kind=\"progress\"] > [data-water]'); window.waterflow.setState(el, null); return true; }")
            anim = page.evaluate(
                """() => {
                  const fill = document.querySelector('#page .wf-pool[data-water-kind="progress"] .wf-css-fill');
                  if (!fill) return null;
                  const cs = getComputedStyle(fill);
                  return { name: cs.animationName, duration: cs.animationDuration, transition: cs.transitionDuration };
                }"""
            )
            rec.check(gm, "indeterminate progress animation stops under reduced motion",
                      bool(anim and anim["name"] in ("none", "")), anim, {"animationName": "none"})

            page.goto(f"{base}/docs/progress-ring/", wait_until="load")
            wait_instance(page, mode="css")
            page.evaluate("() => { const el = document.querySelector('#page .wf-pool[data-water-kind=\"progressring\"] > [data-water]'); window.waterflow.setState(el, null); return true; }")
            ring_anim = page.evaluate(
                """() => {
                  const pool = document.querySelector('#page .wf-pool[data-water-kind="progressring"]');
                  const fill = pool && pool.querySelector('.wf-css-fill');
                  const cs = fill ? getComputedStyle(fill) : null;
                  return { state: pool ? pool.getAttribute('data-water-state') : null, name: cs ? cs.animationName : null };
                }"""
            )
            rec.check(gm, "indeterminate progress ring stops spinning under reduced motion",
                      ring_anim["state"] == "indeterminate" and ring_anim["name"] in ("none", ""), ring_anim, {"state": "indeterminate", "animationName": "none"})

            # Demo under reduced motion: launch skipped, toast drops hidden.
            page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
            wait_instance(page, mode="css")
            page.wait_for_timeout(400)
            launch = page.evaluate(
                "() => ({ overlay: !!document.querySelector('.wf-launch'), state: window.__wfLaunch ? window.__wfLaunch.debug().state : null })"
            )
            rec.check(gm, "Launch is skipped under reduced motion", launch["overlay"] is False and launch["state"] in ("skipped", None, "done"),
                      launch, {"overlay": False, "state": "skipped"})
            page.evaluate("() => { const t = document.getElementById('demo-toast'); if (t) window.waterflow.showToast(t, 'Still water note', { duration: 0 }); return true; }")
            page.wait_for_timeout(300)
            toast = page.evaluate(
                """() => {
                  const drops = document.querySelector('.wf-toast-drops');
                  const t = document.getElementById('demo-toast');
                  return { dropsDisplay: drops ? getComputedStyle(drops).display : null, state: t ? t.getAttribute('data-water-state') : null };
                }"""
            )
            rec.check(gm, "toast drops are hidden under reduced motion",
                      toast["dropsDisplay"] in (None, "none") and toast["state"] == "shown", toast, {"dropsDisplay": "none", "state": "shown"})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "reduced motion completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)


# --- contrast (pixel-sampled worst backdrop) -------------------------------

_LINEAR = [((c / 255.0) / 12.92 if (c / 255.0) <= 0.04045 else (((c / 255.0) + 0.055) / 1.055) ** 2.4) for c in range(256)]

CONTRAST_DEMO_PROBES = [
    # kind, selector, prep tag
    ("button", "#dive-button", None),
    ("tabs", "#tide-tabs [role='tab'][aria-selected='true']", None),
    ("field", "#log-field", "field"),
    ("radios", "#anchorage-radios label:has(input:checked)", None),
    ("disclosure", "#detail-toggle", None),
    ("select", "#depth-select", None),
    ("toggle", "#alert-toggles button[aria-pressed='true']", "toggle"),
    ("toast", "#demo-toast", "toast"),
    ("selectmenu", ".wf-pool--selectmenu .wf-selectmenu__option[data-active], .wf-pool--selectmenu [role='option'][data-active]", "menu"),
    ("textarea", "#log-body", "textarea-prep"),
    ("menu-trigger", "#tide-menu-trigger", None),
    ("menu-panel", "body > .wf-pool--selectmenu.wf-menu .wf-selectmenu__option[data-active]", "menu-panel"),
    ("dialog-trigger", "#tide-dialog-trigger", None),
    ("dialog-panel", "#tide-dialog .kit-dialog__copy", "dialog-panel"),
    ("tooltip-trigger", "#tide-tooltip-trigger", None),
    ("tooltip-bubble", "body > .wf-pool--selectmenu.wf-tooltip[data-water-open] .wf-tooltip__text", "tooltip-open"),
    ("badge", "#tide-badge", None),
    ("card-title", "#tide-card h4", None),
    ("card-body", "#tide-card p", None),
    ("table-head", "#tide-table thead th button", None),
    ("table-cell", "#tide-table tbody td", None),
    ("combobox-input", "#spot-combobox", "combobox-prep"),
    ("combobox-panel", "body > .wf-pool--selectmenu.wf-combobox[data-water-open] .wf-selectmenu__option[data-active]", "combobox-panel"),
    ("rating", "#tide-rating .wf-rating__item[data-water-on] .wf-rating__glyph", None),
    ("tag", "#tide-tags .wf-tags__chip .wf-tags__text", None),
    ("calendar", "#tide-calendar .wf-calendar__day[aria-selected='true']", None),
    ("breadcrumb", "#tide-breadcrumb a[href]", None),
    ("breadcrumb-current", "#tide-breadcrumb [aria-current='page']", None),
    ("pagination", "#tide-pagination a[aria-current='page']", None),
    ("stepper", "#tide-stepper [data-water-step][aria-current='step'] .wf-stepper__label", None),
    ("tree", "#tide-tree #tree-tide .wf-tree__label", None),
    ("bottomtabs", "#tide-bottomtabs [role='tab'][aria-selected='true'] .wf-bottomtabs__label", None),
]
CONTRAST_DOCS_PROBES = ["#doc-title", ".doc-lede", "#what-it-does + p"]


def _parse_rgb(color: str):
    m = re.match(r"rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)", color or "")
    if not m:
        return None
    return int(float(m.group(1))), int(float(m.group(2))), int(float(m.group(3)))


def _rel_lum(rgb):
    r, g, b = rgb
    return 0.2126 * _LINEAR[r] + 0.7152 * _LINEAR[g] + 0.0722 * _LINEAR[b]


def contrast_ratio(a, b):
    la, lb = _rel_lum(a), _rel_lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def worst_backdrop_contrast(png_bytes, text_rgb, image_cls=None):
    """Return (ratio, worst_rgb). Light text is judged against the brightest
    pixel of the hidden-text backdrop, dark text against the darkest."""
    if Image is None:
        return None, None
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    w, h = img.size
    if w < 1 or h < 1:
        return None, None
    data = img.getdata()
    light_text = _rel_lum(text_rgb) >= 0.5
    best_l = None
    worst = None
    for px in data:
        l = _LINEAR[px[0]] * 0.2126 + _LINEAR[px[1]] * 0.7152 + _LINEAR[px[2]] * 0.0722
        if best_l is None or (light_text and l > best_l) or ((not light_text) and l < best_l):
            best_l = l
            worst = px
    if worst is None:
        return None, None
    return contrast_ratio(text_rgb, worst), worst


def sample_contrast(page, selector, tag_prefix):
    """Hide the element's text, capture the composited viewport, and compare the
    computed text colour against the worst backdrop pixel inside each text line
    box (matching the contract's 'worst pixel behind each line box' rule)."""
    # Scroll the element into the comfortable band first and let the engine
    # paint the scrolled viewport. Measuring the line boxes and taking the
    # screenshot in the same task as scrollIntoView can catch an unpainted
    # frame in Firefox and WebKit after a long jump down the article (the
    # docs layout now starts with the live sample, so #what-it-does + p is
    # far below the first screen).
    moved = page.evaluate(
        """(sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const fixed = (() => {
            for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
              if (getComputedStyle(n).position === 'fixed') return true;
            }
            return false;
          })();
          const r0 = el.getBoundingClientRect();
          const inView = r0.top >= 12 && r0.bottom <= window.innerHeight - 130
            && r0.left >= 0 && r0.right <= window.innerWidth;
          if (fixed || inView) return false;
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const r1 = el.getBoundingClientRect();
          return Math.abs(r1.top - r0.top) > 0.5 || Math.abs(r1.left - r0.left) > 0.5;
        }""",
        selector,
    )
    if moved:
        page.evaluate(
            "() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 80))))"
        )
    info = page.evaluate(
        """({ sel, tag }) => {
          const el = document.querySelector(sel);
          if (!el) return { ok: false, why: 'missing element' };
          const fixed = (() => {
            for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
              if (getComputedStyle(n).position === 'fixed') return true;
            }
            return false;
          })();
          const r0 = el.getBoundingClientRect();
          const inView = r0.top >= 12 && r0.bottom <= window.innerHeight - 130
            && r0.left >= 0 && r0.right <= window.innerWidth;
          if (!fixed && !inView) el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const cs = getComputedStyle(el);
          // Read every value before the transparent-text rule is appended: `cs`
          // is live and would otherwise report the injected transparent colour.
          const color = cs.color;
          const fontSize = parseFloat(cs.fontSize) || 16;
          const fontWeight = cs.fontWeight;
          const wide = fontWeight === 'bold' || parseInt(fontWeight, 10) >= 700;
          const rect = el.getBoundingClientRect();
          const vw = window.innerWidth, vh = window.innerHeight;
          const boxes = [];
          const push = (x, y, w, h) => {
            const l = Math.max(0, x), t = Math.max(0, y);
            const r = Math.min(vw, x + w), b = Math.min(vh, y + h);
            if (r - l >= 1 && b - t >= 1) boxes.push({ x: l, y: t, w: r - l, h: b - t });
          };
          const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
          const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
          const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
          const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
          const contentL = rect.left + bl + pl, contentT = rect.top + bt + pt;
          const contentR = rect.right - br - pr, contentB = rect.bottom - bb - pb;
          const contentW = Math.max(4, contentR - contentL), contentH = Math.max(4, contentB - contentT);
          const tagName = el.tagName;
          if (tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA') {
            if (tagName === 'TEXTAREA') {
              push(contentL, contentT, contentW, contentH);
            } else {
              const lh = parseFloat(cs.lineHeight);
              const lineH = Number.isFinite(lh) && lh > 0 ? lh : fontSize * 1.35;
              const h = Math.min(contentH, Math.max(fontSize * 1.2, lineH));
              const y = contentT + (contentH - h) / 2;
              const w = tagName === 'SELECT' ? Math.max(4, contentW - 40) : contentW;
              push(contentL, y, w, h);
            }
          } else {
            // Tight line boxes of every visible text run inside the element.
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
              if (!node.nodeValue || !node.nodeValue.trim()) continue;
              const pe = node.parentElement;
              if (!pe) continue;
              const pcs = getComputedStyle(pe);
              if (pcs.display === 'none' || pcs.visibility === 'hidden') continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              const rects = range.getClientRects();
              const frags = pe.getClientRects();
              for (let i = 0; i < rects.length; i += 1) {
                const rr = rects[i];
                if (rr.width < 1 || rr.height < 1) continue;
                // Keep the run's sample box inside the vertical extent of its
                // parent's line-box fragments. When line-height is tighter than
                // the font's natural box (e.g. a 13.2px line holding a 16px run),
                // WebKit reports the full font box, which pokes 1.4px past the
                // parent and can catch a decoration parked below the line (the
                // bottom tab bar lens sits 1px under the label). The line box is
                // the parent's box, so clamp to it; fall back to the raw rect
                // when no fragment overlaps.
                let kept = false;
                for (let k = 0; k < frags.length; k += 1) {
                  const fr = frags[k];
                  const top = Math.max(rr.top, fr.top), bottom = Math.min(rr.bottom, fr.bottom);
                  if (bottom - top >= 1) { push(rr.left, top, rr.width, bottom - top); kept = true; }
                }
                if (!kept) push(rr.left, rr.top, rr.width, rr.height);
              }
            }
            if (!boxes.length) push(contentL, contentT, contentW, contentH);
          }
          if (!boxes.length) return { ok: false, why: 'no text box in view' };
          el.setAttribute('data-drift-sample', tag);
          const style = document.createElement('style');
          style.setAttribute('data-drift-sample-style', tag);
          style.textContent = '[data-drift-sample="' + tag + '"], [data-drift-sample="' + tag + '"] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; } [data-drift-sample="' + tag + '"]::placeholder, [data-drift-sample="' + tag + '"] *::placeholder { color: transparent !important; opacity: 0 !important; }';
          document.head.appendChild(style);
          return { ok: true, color, fontSize, fontWeight, wide, boxes, viewport: { width: vw, height: vh } };
        }""",
        {"sel": selector, "tag": tag_prefix},
    )
    if not info.get("ok"):
        return {"ok": False, "why": info.get("why")}
    try:
        text_rgb = _parse_rgb(info["color"])
        if text_rgb is None:
            return {"ok": False, "why": f"unparsed colour {info['color']}"}
        png = page.screenshot(timeout=15000)
        img = Image.open(io.BytesIO(png)).convert("RGB")
        vw = info["viewport"]["width"] or 1
        vh = info["viewport"]["height"] or 1
        sx = img.width / vw
        sy = img.height / vh
        px = img.load()
        light_text = _rel_lum(text_rgb) >= 0.5
        worst = None
        best_l = None
        for b in info["boxes"]:
            x0 = max(0, int(b["x"] * sx))
            y0 = max(0, int(b["y"] * sy))
            x1 = min(img.width, max(x0 + 1, int((b["x"] + b["w"]) * sx + 0.999)))
            y1 = min(img.height, max(y0 + 1, int((b["y"] + b["h"]) * sy + 0.999)))
            for yy in range(y0, y1):
                for xx in range(x0, x1):
                    p = px[xx, yy]
                    l = _LINEAR[p[0]] * 0.2126 + _LINEAR[p[1]] * 0.7152 + _LINEAR[p[2]] * 0.0722
                    if best_l is None or (light_text and l > best_l) or ((not light_text) and l < best_l):
                        best_l = l
                        worst = p
        if worst is None:
            return {"ok": False, "why": "no backdrop pixels sampled"}
        ratio = contrast_ratio(text_rgb, worst)
        large = info["fontSize"] >= 24 or (info["fontSize"] >= 18.66 and info["wide"])
        need = 3.0 if large else 4.5
        return {"ok": ratio + 0.01 >= need, "ratio": round(ratio, 2), "need": need, "large": large,
                "worst": worst, "color": info["color"]}
    except Exception as exc:
        return {"ok": False, "why": f"sample failed: {str(exc)[:180]}"}
    finally:
        page.evaluate(
            """(tag) => {
              document.querySelectorAll('[data-drift-sample-style="' + tag + '"]').forEach((n) => n.remove());
              document.querySelectorAll('[data-drift-sample="' + tag + '"]').forEach((n) => n.removeAttribute('data-drift-sample'));
              return true;
            }""",
            tag_prefix,
        )


def run_contrast(rec: Recorder, browser, browser_name: str, base: str, theme_probe):
    g = f"{browser_name}.contrast"
    if Image is None:
        rec.skip(g, "pixel contrast (Pillow unavailable)", "Pillow is required for worst-pixel contrast sampling")
        return
    for mode in ("webgl", "css"):
        logs = []
        scenario = f"contrast-{mode}"
        init = [BLOCK_WEBGL_JS] if mode == "css" else None
        try:
            # Demo: all text-bearing kinds incl. selectmenu options in each theme.
            with open_page(browser, browser_name, base, init_scripts=init, logs=logs, scenario=scenario) as (ctx, page):
                page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
                dismiss_launch(page)
                wait_instance(page, mode=mode, reason="ready" if mode == "webgl" else None)
                materialize_demo_bands(page)
                for theme in EXPECTED_THEMES:
                    page.evaluate("(t) => window.waterflow.setTheme(t)", theme)
                    page.wait_for_timeout(140)
                    # Prepare field text and an active toggle button.
                    page.evaluate(
                        """() => {
                          const f = document.getElementById('log-field');
                          if (f && !f.value) { window.waterflow.setState(f, 'Tide'); }
                          const ta = document.getElementById('log-body');
                          if (ta && !ta.value) { window.waterflow.setState(ta, 'Tide note for contrast.'); }
                          const cb = document.getElementById('spot-combobox');
                          if (cb && !cb.value) { window.waterflow.setState(cb, 'Reef Point'); }
                          const tg = document.querySelectorAll('#alert-toggles button[aria-pressed]');
                          tg.forEach((b, i) => b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'));
                          return true;
                        }"""
                    )
                    for kind, sel, prep in CONTRAST_DEMO_PROBES:
                        if prep == "toast":
                            page.evaluate(
                                """() => { const t = document.getElementById('demo-toast'); if (t) window.waterflow.showToast(t, 'Tide logged — calm lagoon.', { duration: 0 }); return true; }"""
                            )
                            try:
                                page.wait_for_function("() => { const t = document.getElementById('demo-toast'); return t && t.getAttribute('data-water-state') === 'shown'; }", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(650)
                        elif prep == "menu":
                            # Scroll to centre, let any scroll event drain (the library closes
                            # panels on outside scroll, per contract), then open with the keyboard.
                            page.evaluate("() => { const s = document.getElementById('depth-select'); if (s) { s.scrollIntoView({ block: 'center' }); } return true; }")
                            page.wait_for_timeout(160)
                            page.evaluate("() => { const s = document.getElementById('depth-select'); if (s) { try { s.focus({ preventScroll: true }); } catch (e) { s.focus(); } } return true; }")
                            page.keyboard.press("ArrowDown")
                            try:
                                page.wait_for_function("() => !!document.querySelector('.wf-pool--selectmenu[data-water-open] .wf-selectmenu__option[data-active]')", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(160)
                        elif prep == "menu-panel":
                            page.evaluate("""() => { const t = document.getElementById('tide-menu-trigger'); if (!t) return false; const c = window.waterflow.debug().controls.find((x) => x.kind === 'menu'); if (c && c.open) window.waterflow.setState(t, 'closed'); t.scrollIntoView({ block: 'center' }); return true; }""")
                            page.wait_for_timeout(160)
                            page.evaluate("""() => { const t = document.getElementById('tide-menu-trigger'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } } return true; }""")
                            page.keyboard.press("ArrowDown")
                            try:
                                page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-menu .wf-selectmenu__option[data-active]')", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(120)
                        elif prep == "dialog-panel":
                            page.evaluate("""() => { const t = document.getElementById('tide-dialog-trigger'); if (t) { t.scrollIntoView({ block: 'center' }); } return true; }""")
                            page.wait_for_timeout(160)
                            page.evaluate("""() => { const t = document.getElementById('tide-dialog-trigger'); if (t) { window.waterflow.setState(t, 'open'); } return true; }""")
                            try:
                                page.wait_for_function("() => { const d = document.getElementById('tide-dialog'); return !!(d && d.open); }", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(220)
                        elif prep == "tooltip-open":
                            page.evaluate("""() => { const t = document.getElementById('tide-tooltip-trigger'); if (t) { t.scrollIntoView({ block: 'center' }); } return true; }""")
                            page.wait_for_timeout(160)
                            page.evaluate("""() => { const t = document.getElementById('tide-tooltip-trigger'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } window.waterflow.setState(t, 'shown'); } return true; }""")
                            try:
                                page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-tooltip[data-water-open]')", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(200)
                        elif prep == "combobox-panel":
                            page.evaluate("""() => { const i = document.getElementById('spot-combobox'); if (i) { i.scrollIntoView({ block: 'center' }); } return true; }""")
                            page.wait_for_timeout(160)
                            page.evaluate("""() => { const i = document.getElementById('spot-combobox'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) { i.focus(); } } return true; }""")
                            page.keyboard.press("ArrowDown")
                            try:
                                page.wait_for_function("() => !!document.querySelector('body > .wf-pool--selectmenu.wf-combobox[data-water-open] .wf-selectmenu__option[data-active]')", timeout=3000)
                            except Exception:
                                pass
                            page.wait_for_timeout(160)
                        if prep in ("menu", "menu-panel", "dialog-panel", "tooltip-open", "combobox-panel"):
                            # Let the shared overlay opening arrival (panel animation + 5 drops, ~520 ms) finish so the
                            # steady-state backdrop is sampled rather than a transient drop.
                            try:
                                page.wait_for_function("() => !document.querySelector('.wf-water-drops') && !document.querySelector('[data-water-arrive]')", timeout=2500)
                            except Exception:
                                pass
                        res = sample_contrast(page, sel, f"{mode}-{theme}-{kind}")
                        rec.check(g, f"{mode}/{theme}/{kind}: text contrast (worst pixel)",
                                  bool(res.get("ok")), res, ">= 4.5 normal / >= 3.0 large")
                        if prep == "toast":
                            page.evaluate("() => { const t = document.getElementById('demo-toast'); if (t) window.waterflow.hideToast ? 0 : 0; try { window.waterflow.setState(t, 'hidden'); } catch (e) {} return true; }")
                        elif prep == "menu":
                            page.keyboard.press("Escape")
                            page.wait_for_timeout(100)
                        elif prep == "menu-panel":
                            page.keyboard.press("Escape")
                            page.wait_for_timeout(120)
                        elif prep == "dialog-panel":
                            page.evaluate("""() => { const t = document.getElementById('tide-dialog-trigger'); if (t) { try { window.waterflow.setState(t, 'closed'); } catch (e) {} } return true; }""")
                            page.wait_for_timeout(160)
                        elif prep == "tooltip-open":
                            page.evaluate("""() => { const t = document.getElementById('tide-tooltip-trigger'); if (t) { try { window.waterflow.setState(t, false); } catch (e) {} } return true; }""")
                            page.wait_for_timeout(160)
                        elif prep == "combobox-panel":
                            page.keyboard.press("Escape")
                            page.wait_for_timeout(120)
                page.evaluate("() => window.waterflow.setTheme('water')")
                check_console_clean(rec, browser_name, scenario + "/demo", logs)
        except Exception:
            rec.check(f"{browser_name}.runner", f"contrast demo {mode} completed", False, traceback.format_exc()[-1500:], "no exception")

        # Docs text at 390 and 1280.
        logs2 = []
        scenario2 = f"contrast-{mode}-docs"
        try:
            with open_page(browser, browser_name, base, init_scripts=init, logs=logs2, scenario=scenario2) as (ctx, page):
                goto_docs(page, base, "button", mode=mode, logs=logs2, scenario=scenario2)
                for width in (390, 1280):
                    page.set_viewport_size({"width": width, "height": 900})
                    page.wait_for_timeout(200)
                    for theme in EXPECTED_THEMES:
                        page.evaluate("(t) => { if (window.waterflow) window.waterflow.setTheme(t); return true; }", theme)
                        page.wait_for_timeout(100)
                        for i, sel in enumerate(CONTRAST_DOCS_PROBES):
                            res = sample_contrast(page, sel, f"{mode}-{width}-{theme}-doc{i}")
                            rec.check(g, f"{mode}/{width}/{theme}/docs[{i}] {sel}: text contrast",
                                      bool(res.get("ok")), res, ">= 4.5 normal / >= 3.0 large")
                page.evaluate("() => { if (window.waterflow) window.waterflow.setTheme('water'); }")
                check_console_clean(rec, browser_name, scenario2, logs2)
        except Exception:
            rec.check(f"{browser_name}.runner", f"contrast docs {mode} completed", False, traceback.format_exc()[-1500:], "no exception")


# --- no-JS -----------------------------------------------------------------


def run_nojs(rec: Recorder, browser, browser_name: str, base: str, manifest):
    g = f"{browser_name}.nojs"
    logs = []
    scenario = "nojs"
    comps = manifest.get("components", [])
    try:
        with open_page(browser, browser_name, base, js_enabled=False, logs=logs, scenario=scenario) as (ctx, page):
            # Demo page.
            page.goto(f"{base}{DEMO_FIXTURE}", wait_until="load")
            rec.eq(g, "demo: no launch overlay without JS", page.locator(".wf-launch").count(), 0)
            rec.eq(g, "demo: no generated pools/canvas without JS", page.locator(".wf-pool, .wf-canvas").count(), 0)
            rec.check(g, "demo: authored primary button is visible", page.locator("#dive-button").is_visible(), page.locator("#dive-button").count(), "visible")
            rec.check(g, "demo: authored slider is visible", page.locator("#current-range").is_visible(), page.locator("#current-range").count(), "visible")
            links = page.locator(".site-index a[href^='/']")
            n_links = links.count()
            visible_links = sum(1 for i in range(n_links) if links.nth(i).is_visible())
            rec.check(g, "demo: all site-index links are visible (panels revealed)",
                      n_links >= len(manifest.get("allPages", [])) and visible_links == n_links, {"links": n_links, "visible": visible_links}, "all visible")
            rec.check(g, "demo: dead tablist is hidden without JS", not page.locator(".site-index [role='tablist']").first.is_visible(),
                      page.locator(".site-index [role='tablist']").count(), "hidden")
            rec.check(g, "demo: dead jump select is hidden without JS", not page.locator(".site-index__select").first.is_visible(),
                      page.locator(".site-index__select").count(), "hidden")
            rec.check(g, "demo: no blocking overlay covers the main content",
                      page.locator("main#page").is_visible() and page.locator("#site-index").is_visible(), True, True)

            # Launch page: without JS the overlay never mounts; the hero and
            # its links to /docs/ are visible.
            page.goto(f"{base}/", wait_until="load")
            rec.eq(g, "launch: no launch overlay generated without JS", page.locator(".wf-launch").count(), 0)
            rec.eq(g, "launch: no generated pools or canvas without JS", page.locator(".wf-pool, .wf-canvas").count(), 0)
            rec.check(g, "landing: hero title, Documentation primary link, gallery pools and linked index are visible without JS",
                      page.locator("#hero-title").is_visible()
                      and page.locator("a.landing-primary[href='/docs/']").first.is_visible()
                      and page.locator("a.landing-secondary[href='#index']").first.is_visible()
                      and page.locator("#gallery-button").is_visible()
                      and page.locator('a[href="/docs/"]').count() >= 2
                      and page.locator("#index .landing-group").count() == 5,
                      {"title": page.locator("#hero-title").count(),
                       "primary": page.locator("a.landing-primary[href='/docs/']").count(),
                       "gallery": page.locator("#gallery-button").count(),
                       "groups": page.locator("#index .landing-group").count(),
                       "docsLinks": page.locator('a[href="/docs/"]').count()},
                      "hero + primary link + gallery + 5 index groups visible")

            # Every component docs page: content readable, native sample visible, no wrapper.
            issues = []
            for c in comps:
                slug = c["slug"]
                page.goto(f"{base}/docs/{slug}/", wait_until="load")
                readable = page.locator("#doc-title").is_visible() and page.locator("#doc-title").inner_text().strip() != ""
                live = page.locator("#page .kit-live").is_visible() if page.locator("#page .kit-live").count() else False
                wrapped = page.locator(".wf-pool").count()
                # The authored control (or replay button on Launch, not in comps) is visible inside the live sample.
                native = page.locator("#page .kit-live [data-water]").first
                native_visible = native.count() > 0 and native.is_visible()
                if not native_visible and slug == "toast":
                    # Toast's authored live region is an empty <output> in the dock directly under
                    # .kit-live; without JS the visible authored control is the demo trigger button.
                    native_visible = (page.locator("#page .kit-live button").first.is_visible()
                                      and page.locator("#page [data-water]").count() > 0)
                if not readable or not live or not native_visible or wrapped:
                    issues.append({"slug": slug, "readable": readable, "live": live, "native": native_visible, "wrappers": wrapped})
            rec.eq(g, "docs component pages: title, live sample and authored control visible with no wrappers", issues, [])
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "nojs completed", False, traceback.format_exc()[-1500:], "no exception")


# --- docs sweep: every generated page, links, structure ---------------------


def run_docs_sweep(rec: Recorder, browser, browser_name: str, base: str, manifest):
    g = f"{browser_name}.docs"
    logs = []
    scenario = "docs-sweep"
    pages = manifest.get("allPages", [])
    known_urls = set()
    for p in pages:
        known_urls.add(p["url"])
    known_urls.add("/docs/getting-started/")
    internal_prefixes = ("/brand/", "/dist/", "/demo/", "/examples/", "/styles.css")
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            issues = []
            sample_nav_issues = []
            for p in pages:
                page.goto(f"{base}{p['url']}", wait_until="load")
                if p["kind"] in ("demo", "launch"):
                    dismiss_launch(page)
                elif p["kind"] == "component" and p["slug"] != "launch":
                    wait_instance(page, mode="webgl", reason="ready")
                title = page.title()
                h1_count = page.locator("h1").count()
                main_ok = page.locator("main").first.is_visible()
                overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                hrefs = page.evaluate(
                    "() => Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/'))"
                )
                bad = sorted({h.split("#")[0] for h in hrefs if h.split("#")[0] not in known_urls
                              and not h.startswith(internal_prefixes) and h not in ("/", "")})
                if not title.strip() or h1_count < 1 or not main_ok or overflow > 1 or bad:
                    issues.append({"url": p["url"], "title": bool(title.strip()), "h1": h1_count,
                                   "main": main_ok, "overflow": overflow, "badLinks": bad[:6]})
                if p["kind"] == "component" and p["slug"] != "launch":
                    kind = kind_of(p["slug"])
                    detail = page.evaluate(
                        """(kind) => {
                          const pool = document.querySelector('#page .wf-pool[data-water-kind="' + kind + '"]');
                          const toc = Array.from(document.querySelectorAll('.doc-toc a[href^="#"]')).map((a) => a.getAttribute('href').slice(1));
                          const missing = toc.filter((id) => !document.getElementById(id));
                          return { pool: !!pool, missingToc: missing, tocCount: toc.length };
                        }""",
                        kind,
                    )
                    if not detail["pool"] or detail["missingToc"] or detail["tocCount"] < 7:
                        issues.append({"url": p["url"], "pool": detail["pool"], "missingToc": detail["missingToc"], "toc": detail["tocCount"]})
                elif p["kind"] == "component" and p["slug"] == "launch":
                    replay_ok = page.locator("#replay-launch").count() == 1 and page.locator("#replay-launch").is_visible()
                    if page.locator(".wf-launch").count() != 0 or not replay_ok:
                        issues.append({"url": p["url"], "autoLaunched": page.locator(".wf-launch").count() != 0,
                                       "replay": replay_ok})
                if p["kind"] == "component":
                    # Every live sample is self-contained: a real link click inside #page must not
                    # navigate, change location/hash, or move the sidebar current page.
                    before = page.evaluate("() => ({ href: location.href, current: (document.querySelector('.doc-sidebar a[aria-current=\"page\"]') || { getAttribute: () => null }).getAttribute('href') })")
                    clicked = page.evaluate(
                        """() => {
                          const links = Array.from(document.querySelectorAll('#page a[href]'));
                          if (!links.length) return null;
                          const pick = links.find((a) => { const r = a.getBoundingClientRect(); return r.width > 1 && r.height > 1; }) || links[0];
                          pick.click();
                          return { href: pick.getAttribute('href'), text: (pick.textContent || '').trim().slice(0, 30) };
                        }"""
                    )
                    if clicked:
                        page.wait_for_timeout(80)
                        after = page.evaluate("() => ({ href: location.href, current: (document.querySelector('.doc-sidebar a[aria-current=\"page\"]') || { getAttribute: () => null }).getAttribute('href') })")
                        if after["href"] != before["href"] or after["current"] != before["current"]:
                            sample_nav_issues.append({"url": p["url"], "clicked": clicked, "before": before, "after": after})
            rec.eq(g, "every generated page: title, h1, main, no overflow, internal links resolve, samples mounted", issues[:10], [])
            rec.eq(g, "every live sample is self-contained: clicking a sample link never changes location, hash or the sidebar current page", sample_nav_issues[:10], [])
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "docs sweep completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, scenario, logs)


# --- two roots independent --------------------------------------------------


def run_two_roots(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.destroy"
    logs = []
    scenario = "two-roots"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            page.goto(f"{base}/docs/api/", wait_until="load")
            page.wait_for_timeout(250)
            setup = page.evaluate(
                """async () => {
                  const main = document.querySelector('#doc-main');
                  const host = document.createElement('div');
                  host.id = 'drift-two-roots';
                  // The demo page pins .wf-pool--button absolutely to its stage; .doc-sample
                  // restores the normal in-flow pool so the two injected roots stack cleanly.
                  host.className = 'doc-sample';
                  host.innerHTML = '<div id="root-a" data-water-root><button id="a-btn" type="button" data-water>Alpha</button></div>' +
                                   '<div id="root-b" data-water-root><button id="b-btn" type="button" data-water>Beta</button></div>';
                  const api = await import('/dist/waterflow.min.js');
                  // Every docs page now mounts two chrome instances (Breadcrumb +
                  // Command palette search) beside the article. Destroy them first so
                  // this scenario starts from an empty registry and the two roots
                  // below are the only live instances.
                  for (const inst of api.getInstances().slice()) { try { inst.destroy(); } catch (e) {} }
                  main.innerHTML = '';
                  main.appendChild(host);
                  let list = api.getInstances();
                  if (!list.some((i) => i.root && i.root.id === 'root-a')) api.init({ root: '#root-a' });
                  if (!list.some((i) => i.root && i.root.id === 'root-b')) api.init({ root: '#root-b' });
                  list = api.getInstances();
                  window.__two = list;
                  return {
                    count: list.length,
                    roots: list.map((i) => i.root && i.root.id).sort(),
                    canvases: document.querySelectorAll('.wf-canvas').length,
                    pools: document.querySelectorAll('.wf-pool').length,
                  };
                }"""
            )
            rec.check(g, "two [data-water-root] groups create two independent instances",
                      setup["count"] == 2 and setup["roots"] == ["root-a", "root-b"] and setup["canvases"] == 2,
                      setup, {"count": 2, "roots": ["root-a", "root-b"], "canvases": 2})
            if setup["count"] == 2:
                page.locator("#a-btn").click()
                page.wait_for_timeout(350)
                states = page.evaluate(
                    "() => window.__two.map((i) => ({ root: i.root && i.root.id, state: i.debug().buttonState }))"
                )
                rec.check(g, "activating one root leaves the other root idle",
                          all(s["state"] != "idle" for s in states if s["root"] == "root-a")
                          and all(s["state"] == "idle" for s in states if s["root"] == "root-b"),
                          states, {"root-a": "loading/success", "root-b": "idle"})
                after = page.evaluate(
                    """() => {
                      window.__two.forEach((i) => { try { i.destroy(); } catch (e) {} });
                      return { canvases: document.querySelectorAll('.wf-canvas').length, pools: document.querySelectorAll('.wf-pool').length };
                    }"""
                )
                rec.eq(g, "destroying both roots removes both canvases and wrappers", after, {"canvases": 0, "pools": 0})
            check_console_clean(rec, browser_name, scenario, logs)
    except Exception:
        rec.check(f"{browser_name}.runner", "two-roots completed", False, traceback.format_exc()[-1500:], "no exception")


# --- password sentinel guard (activates only when a password kind exists) ---


_PASSWORD_SNAP_JS = """(sentinel) => {
  const input = document.querySelector('#page input[type="password"]');
  const pool = input ? input.closest('.wf-pool') : null;
  const attrs = [];
  for (const node of document.querySelectorAll('*')) {
    for (const a of Array.from(node.attributes || [])) attrs.push(a.name + '=' + a.value);
  }
  let dbg = '';
  try { dbg = JSON.stringify(window.waterflow.debug()); } catch (e) {}
  const live = Array.from(document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).map((n) => n.textContent).join(' ');
  const overlays = Array.from(document.querySelectorAll('.wf-password__drops, [data-water-drops-mask], .wf-drop-mask, .wf-password-drops'));
  const overlayText = overlays.map((n) => n.textContent).join(' ');
  const dropCount = overlays.reduce((n, o) => n + o.querySelectorAll('.wf-drop, .wf-password__drop, [data-water-drop]').length, 0);
  const overlay = overlays[0] || null;
  const status = pool ? pool.querySelector('.wf-password__status') : null;
  const ids = input ? (input.getAttribute('aria-describedby') || '').split(/\\s+/).filter(Boolean) : [];
  const inputStyle = input ? getComputedStyle(input) : null;
  const ev = window.__pwEv || { state: [], input: [] };
  const s = ev.state.slice(-1)[0] || null;
  const i = ev.input.slice(-1)[0] || null;
  const dropEl = overlay ? overlay.querySelector('.wf-password__drop') : null;
  return {
    valueLength: input ? input.value.length : 0,
    inputType: input ? input.type : null,
    mode: pool ? pool.getAttribute('data-water-mode') : null,
    state: input ? input.getAttribute('data-water-state') : null,
    hasSentinelInText: (document.body.innerText || '').includes(sentinel),
    hasSentinelInAttrs: attrs.some((x) => x.includes(sentinel)),
    hasSentinelInLive: live.includes(sentinel),
    hasSentinelInDebug: dbg.includes(sentinel),
    hasSentinelInHtml: document.documentElement.innerHTML.includes(sentinel),
    hasSentinelInEvents: JSON.stringify(ev).includes(sentinel),
    overlayText,
    hasDotMask: /[•●◦*]/.test(overlayText),
    dropCount,
    overlayHidden: overlay ? overlay.getAttribute('aria-hidden') : null,
    overlayPe: overlay ? getComputedStyle(overlay).pointerEvents : null,
    dropTransition: dropEl ? getComputedStyle(dropEl).transitionDuration : null,
    statusText: status ? status.textContent : null,
    statusDescribed: !!(status && status.id && ids.includes(status.id)),
    inputTextColor: inputStyle ? inputStyle.color : null,
    evState: s ? { keys: Object.keys(s).sort(), state: s.state, strength: s.strength, score: s.score, percent: s.percent, source: s.source } : null,
    evInput: i ? { keys: Object.keys(i).sort(), length: i.length, strength: i.strength, score: i.score, percent: i.percent } : null,
  };
}"""

_PASSWORD_EV_LISTEN_JS = """() => {
  window.__pwEv = { state: [], input: [] };
  const input = document.querySelector('#page input[type="password"]');
  if (!input) return false;
  input.addEventListener('waterflow:state', (e) => window.__pwEv.state.push(e.detail));
  input.addEventListener('waterflow:input', (e) => window.__pwEv.input.push(e.detail));
  return true;
}"""


def _assert_password_snapshot(rec, g, snap, sentinel, label, *, reduced=False):
    rec.eq(g, label + "real input[type=password] owns the value", (snap["valueLength"], snap["inputType"]), (len(sentinel), "password"))
    rec.check(g, label + "sentinel never appears in DOM text", snap["hasSentinelInText"] is False, snap["hasSentinelInText"], False)
    rec.check(g, label + "sentinel never appears in any attribute/HTML", snap["hasSentinelInAttrs"] is False and snap["hasSentinelInHtml"] is False,
              {"attrs": snap["hasSentinelInAttrs"], "html": snap["hasSentinelInHtml"]}, False)
    rec.check(g, label + "sentinel never appears in live regions", snap["hasSentinelInLive"] is False, snap["hasSentinelInLive"], False)
    rec.check(g, label + "sentinel never appears in debug()", snap["hasSentinelInDebug"] is False, snap["hasSentinelInDebug"], False)
    rec.check(g, label + "sentinel never appears in event details", snap["hasSentinelInEvents"] is False, snap["hasSentinelInEvents"], False)
    rec.check(g, label + "overlay text carries no dot/bullet/asterisk mask", snap["hasDotMask"] is False and snap["overlayText"].strip() == "",
              {"dot": snap["hasDotMask"], "text": snap["overlayText"][:80]}, {"dot": False, "text": ""})
    rec.check(g, label + "overlay draws exactly one drop per character", snap["dropCount"] == len(sentinel), snap["dropCount"], len(sentinel))
    rec.check(g, label + "overlay is aria-hidden and pointer-transparent",
              snap["overlayHidden"] == "true" and snap["overlayPe"] == "none",
              {"ariaHidden": snap["overlayHidden"], "pointerEvents": snap["overlayPe"]}, {"ariaHidden": "true", "pointerEvents": "none"})
    rec.check(g, label + "strength status speaks words and is wired by aria-describedby",
              snap["statusText"] == "Password strength: strong." and snap["statusDescribed"] is True,
              {"status": snap["statusText"], "described": snap["statusDescribed"]},
              {"status": "Password strength: strong.", "described": True})
    rec.check(g, label + "native input text colour is transparent (drops are the only mask)",
              snap["inputTextColor"] in ("rgba(0, 0, 0, 0)", "transparent"), snap["inputTextColor"], "rgba(0, 0, 0, 0)")
    if not reduced:
        rec.check(g, label + "waterflow:input exposes only length/strength/score/percent",
                  bool(snap["evInput"] and snap["evInput"]["keys"] == ["length", "percent", "score", "strength"]
                       and snap["evInput"]["length"] == len(sentinel) and snap["evInput"]["strength"] == "strong"
                       and snap["evInput"]["score"] == 5), snap["evInput"],
                  {"keys": ["length", "percent", "score", "strength"], "length": len(sentinel), "strength": "strong", "score": 5})
        rec.check(g, label + "waterflow:state exposes only state/strength/score/percent/source",
                  bool(snap["evState"] and snap["evState"]["keys"] == ["percent", "score", "source", "state", "strength"]
                       and snap["evState"]["state"] == "strong" and snap["evState"]["source"] == "user"
                       and snap["evState"]["strength"] == "strong" and snap["evState"]["score"] == 5), snap["evState"],
                  {"keys": ["percent", "score", "source", "state", "strength"], "state": "strong", "source": "user"})
    else:
        rec.check(g, label + "reduced motion keeps static drops (never falls back to dots)",
                  snap["dropCount"] == len(sentinel) and snap["hasDotMask"] is False and snap["state"] == "strong"
                  and snap["dropTransition"] in ("0s", None),
                  {"drops": snap["dropCount"], "dot": snap["hasDotMask"], "state": snap["state"], "transition": snap["dropTransition"]},
                  {"drops": len(sentinel), "dot": False, "state": "strong", "transition": "0s"})


def run_password_browser(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.password"
    if not PASSWORD_KIND:
        return
    slug = next((s for s, _, _ in EXPECTED_COMPONENTS if kind_of(s) == PASSWORD_KIND), PASSWORD_KIND)
    logs = []
    logs_rm = []
    scenario = "password"
    scenario_rm = "password-reduced"
    sentinel = "Qz7DriftSentinel!42"
    try:
        with open_page(browser, browser_name, base, logs=logs, scenario=scenario) as (ctx, page):
            goto_docs(page, base, slug, mode="webgl", logs=logs, scenario=scenario)
            wired = page.evaluate(_PASSWORD_EV_LISTEN_JS)
            rec.check(g, "password live sample ships a real input[type=password]", wired is True, wired, True)
            el = page.locator("#page input[type='password']").first
            el.click()
            page.keyboard.type(sentinel, delay=15)
            page.wait_for_timeout(400)
            snap = page.evaluate(_PASSWORD_SNAP_JS, sentinel)
            _assert_password_snapshot(rec, g, snap, sentinel, "")
            page.keyboard.press("Backspace")
            page.wait_for_function("(n) => { const d = document.querySelector('#page .wf-pool .wf-password__drops'); return !!d && d.querySelectorAll('.wf-password__drop').length === n; }",
                                   arg=len(sentinel) - 1, timeout=2500)
            after = page.evaluate("() => { const input = document.querySelector('#page input[type=password]'); const d = input.closest('.wf-pool').querySelector('.wf-password__drops'); return { drops: d.querySelectorAll('.wf-password__drop').length, length: input.value.length }; }")
            rec.eq(g, "Backspace removes one drop and one native character", after, {"drops": len(sentinel) - 1, "length": len(sentinel) - 1})
            sentinel_logs = [l for l in logs if sentinel in l.get("text", "")]
            rec.eq(g, "sentinel never reaches console/page errors", sentinel_logs, [])
            check_console_clean(rec, browser_name, scenario, logs)
        with open_page(browser, browser_name, base, reduced_motion="reduce", logs=logs_rm, scenario=scenario_rm) as (ctx, page):
            goto_docs(page, base, slug, mode="css", logs=logs_rm, scenario=scenario_rm)
            wired = page.evaluate(_PASSWORD_EV_LISTEN_JS)
            rec.check(g, "reduced motion: password sample still mounts", wired is True, wired, True)
            el = page.locator("#page input[type='password']").first
            el.click()
            page.keyboard.type(sentinel, delay=15)
            page.wait_for_timeout(300)
            snap = page.evaluate(_PASSWORD_SNAP_JS, sentinel)
            rec.eq(g, "reduced motion: pool is in CSS still-water mode", snap["mode"], "css")
            _assert_password_snapshot(rec, g, snap, sentinel, "reduced motion: ", reduced=True)
            sentinel_logs = [l for l in logs_rm if sentinel in l.get("text", "")]
            rec.eq(g, "reduced motion: sentinel never reaches console/page errors", sentinel_logs, [])
            check_console_clean(rec, browser_name, scenario_rm, logs_rm)
    except Exception:
        rec.check(f"{browser_name}.runner", "password guard completed", False, traceback.format_exc()[-1500:], "no exception")


# ===========================================================================
# Report and CLI
# ===========================================================================


def static_hover(rec: Recorder):
    """Hover-water contract guard (style-contract §9.6): every control kind
    except the display-only list is hoverable, portals carry the same hover,
    the shader lens is generic, and the CSS fallback hover rule matches the
    same kinds in both ordinary and reduced-motion modes."""
    g = "static.hover"
    instance = read_text("src/instance.js")
    shaders = read_text("src/shaders.js")
    css = strip_css_comments(read_text("src/waterflow.css"))
    contract = read_text("docs/style-contract.md")

    m = re.search(r"const WF_NO_HOVER_KINDS = new Set\(\[([^\]]*)\]\);", instance)
    no_hover = sorted(re.findall(r"'([a-z-]+)'", m.group(1))) if m else []
    rec.eq(g, "WF_NO_HOVER_KINDS = display-only kinds (" + ", ".join(EXPECTED_NO_HOVER_KINDS) + ")",
           no_hover, sorted(EXPECTED_NO_HOVER_KINDS))
    rec.check(g, "WF_NO_HOVER_KINDS is a strict subset of the registered kinds",
              set(no_hover) < set(REGISTRY_KINDS), sorted(set(no_hover) - set(REGISTRY_KINDS)), "subset")
    hoverable_kinds = sorted(set(REGISTRY_KINDS) - set(no_hover))
    hoverable_controls = len(CONTROL_KINDS) - len(EXPECTED_NO_HOVER_KINDS)
    rec.check(g, f"every control kind not on the display-only list is hoverable ({hoverable_controls} controls + selectmenu portal)",
              len(hoverable_kinds) == hoverable_controls + 1
              and PORTAL_KIND in hoverable_kinds,
              {"hoverable": len(hoverable_kinds), "controls": len(CONTROL_KINDS), "portal": PORTAL_KIND in hoverable_kinds},
              hoverable_controls + 1)

    rec.check(g, "instance: wfHoverable(kind) reads WF_NO_HOVER_KINDS; wfHoverWakeWeight scales non-button wakes",
              "function wfHoverable(kind)" in instance and "!WF_NO_HOVER_KINDS.has(kind)" in instance
              and "function wfHoverWakeWeight(kind, w, h)" in instance
              and "Math.sqrt((w * h) / 16000)" in instance and "0.55" in instance and "1.6" in instance,
              {"hoverable": "function wfHoverable(kind)" in instance, "noHover": "!WF_NO_HOVER_KINDS.has(kind)" in instance,
               "weight": "function wfHoverWakeWeight(kind, w, h)" in instance},
              "wfHoverable + wfHoverWakeWeight")
    rec.check(g, "instance: pointer hover is gated by wfHoverable in pointermove + pointerenter and cleared on leave for the same kinds",
              instance.count("const hoverable = wfHoverable(control.kind);") >= 2
              and "const hoverable = wfHoverable(control.kind);" in instance
              and "if (hoverable && control.hoverTarget !== 0)" in instance
              and "if (hoverable && control.hoverTarget !== 0) {" in instance
              and instance.count("wfHoverWakeWeight(control.kind, loc.rect.width, loc.rect.height)") >= 2,
              {"occurrences": instance.count("const hoverable = wfHoverable(control.kind);"),
               "leaveReset": "if (hoverable && control.hoverTarget !== 0)" in instance,
               "weightCalls": instance.count("wfHoverWakeWeight(control.kind, loc.rect.width, loc.rect.height)")},
              ">= 2 wfHoverable uses + leave reset + weight")
    rec.check(g, "instance: portal hover helper drives portal pools (select menu, base portal) and is called for each portal pool",
              "_attachPortalHover(pool, el)" in instance and instance.count("this._attachPortalHover(") >= 2
              and "wfHoverWakeWeight('selectmenu', loc.rect.width, loc.rect.height)" in instance,
              {"helper": "_attachPortalHover(pool, el)" in instance, "calls": instance.count("this._attachPortalHover(")},
              "helper + >= 2 call sites")
    rec.check(g, "instance: renderer sync approaches pool.hover for hoverable kinds, keeps the loop alive while hover settles, and resets non-hoverable pools to 0",
              "pool.hover = control.hover" in instance
              and "const hoverBusy = hoverable && Math.abs(control.hover - control.hoverTarget) > 0.002;" in instance
              and "if (hoverable && control.kind !== 'button' && hoverBusy) pool.animating = true;" in instance
              and "pool.hover = 0;" in instance,
              {"assign": "pool.hover = control.hover" in instance, "busy": "const hoverBusy = hoverable" in instance,
               "portalApproach": "mp.hover = wfApproach(mp.hover || 0, mp.hoverTarget || 0, 9, dt);" in instance},
              "generic approach + busy flag + reset")
    rec.check(g, "instance: debug() exposes hoverTarget/hoverable per pool and portalPools",
              "hoverable: wfHoverable(control.kind)" in instance and re.search(r"\bportalPools\s*[,:]", instance) is not None
              and "hoverTarget: wfRound(control.hoverTarget || 0, 3)" in instance,
              {"poolHoverable": "hoverable: wfHoverable(control.kind)" in instance,
               "portalPools": re.search(r"\bportalPools\s*[,:]", instance) is not None},
              "debug exposes hover state")

    m = re.search(r"export const POOL_FRAG = `([\s\S]*?)`;", shaders)
    frag = m.group(1) if m else ""
    rec.check(g, "shader: hover lens runs for every kind when hoverAmt > 0.001 (no Button-only guard); Button keeps its height unit, other kinds use clamp(min(w,h), 28, 56) px",
              "float hoverAmt = clamp(uHover.z, 0.0, 1.0);" in frag
              and "if (hoverAmt > 0.001)" in frag
              and "float hoverUnit = (uKind == 0) ? uPoolSize.y : clamp(min(uPoolSize.x, uPoolSize.y), 28.0, 56.0);" in frag
              and "hoverPx / hoverUnit" in frag,
              {"hoverAmt": "float hoverAmt = clamp(uHover.z, 0.0, 1.0);" in frag,
               "gate": "if (hoverAmt > 0.001)" in frag,
               "unit": "float hoverUnit = (uKind == 0) ? uPoolSize.y : clamp(min(uPoolSize.x, uPoolSize.y), 28.0, 56.0);" in frag},
              "generic hover lens block")
    hover_block = frag.split("if (hoverAmt > 0.001)", 1)[-1][:2600] if "if (hoverAmt > 0.001)" in frag else ""
    hover_guards = re.findall(r"if\s*\(\s*uKind\b[^)]*\)", hover_block[:1200])
    rec.check(g, "shader: generic hover block draws the ring/glint/darken from hoverD/hoverR (not kind-guarded)",
              "hoverD" in hover_block and "hoverR" in hover_block and not hover_guards,
              {"len": len(hover_block), "hoverD": "hoverD" in hover_block, "hoverR": "hoverR" in hover_block,
               "kindGuards": hover_guards},
              "hoverD/hoverR ring/glint/darken outside a kind guard")

    no_hover_sel = "".join(f":not(.wf-pool--{k})" for k in EXPECTED_NO_HOVER_KINDS)
    hover_sel = f".wf-pool{no_hover_sel}:hover > .wf-css-surface"
    rec.check(g, "CSS fallback: the generic hover rule (brightness 1.1 saturate 1.12, 0.18s) targets every hoverable pool and excludes only the display-only kinds",
              hover_sel in re.sub(r"\s+", " ", css)
              and "filter: brightness(1.1) saturate(1.12); transition: filter 0.18s ease;" in re.sub(r"\s+", " ", css),
              {"selector": hover_sel in re.sub(r"\s+", " ", css),
               "decl": "filter: brightness(1.1) saturate(1.12); transition: filter 0.18s ease;" in re.sub(r"\s+", " ", css)},
              "generic hover filter selector + declaration")
    media_blocks = [extract_brace_block(css, mm.end() - 1) for mm in re.finditer(r"@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{", css)]
    base_reduced = media_blocks[0] if media_blocks else ""
    rec.check(g, "CSS fallback: reduced motion keeps the hover filter but removes its transition",
              hover_sel in re.sub(r"\s+", " ", base_reduced) and "transition: none !important" in base_reduced,
              {"selector": hover_sel in re.sub(r"\s+", " ", base_reduced),
               "noTransition": "transition: none !important" in base_reduced},
              "hover selector in reduced-motion block with transition none")
    old_button_rule = ".wf-pool--button:hover > .wf-css-surface"
    rec.check(g, "CSS: no Button-only hover rule remains outside the generic selector",
              old_button_rule not in css,
              old_button_rule in css, "absent")

    rec.check(g, "contract: §9.6 hover-water section records WF_NO_HOVER_KINDS, wfHoverable, wfHoverWakeWeight, the shader unit and the CSS selector",
              all(tok in contract for tok in ("WF_NO_HOVER_KINDS", "wfHoverable", "wfHoverWakeWeight", "hoverAmt", "brightness(1.1) saturate(1.12)", "### 9.6 Site restructure and hover water")),
              [tok for tok in ("WF_NO_HOVER_KINDS", "wfHoverable", "wfHoverWakeWeight", "hoverAmt", "brightness(1.1) saturate(1.12)") if tok not in contract],
              "all present in docs/style-contract.md")


# --- hover water on every hoverable component ---------------------------------

HOVER_PROBE_JS = """(kind) => {
  const d = window.waterflow.debug();
  const p = Object.values(d.pools).find((x) => x.kind === kind);
  if (!p) return null;
  const pool = document.querySelector('#page .wf-pool[data-water-kind="' + kind + '"]');
  const r = pool ? pool.getBoundingClientRect() : null;
  return { hover: p.hover, hoverTarget: p.hoverTarget, hoverU: p.hoverU, hoverV: p.hoverV,
           hoverable: p.hoverable, energy: p.energy, steps: p.steps, running: d.running,
           rect: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null };
}"""


def _hover_probe(rec: Recorder, g: str, page, label: str, kind: str, selector: str, fx=0.5, fy=0.5):
    loc = page.locator(selector).first
    if loc.count() == 0:
        rec.check(g, f"{label}: hover target exists", False, "missing selector " + selector, "present")
        return None
    loc.scroll_into_view_if_needed()
    page.wait_for_timeout(180)
    box = loc.bounding_box()
    if not box or box["width"] < 2 or box["height"] < 2:
        rec.check(g, f"{label}: hover target has a box", False, box, "box")
        return None
    px, py = box["x"] + box["width"] * fx, box["y"] + box["height"] * fy
    # A short sweep wakes the surface, then the pointer rests on the target.
    page.mouse.move(px - box["width"] * 0.18, py)
    page.wait_for_timeout(40)
    page.mouse.move(px, py)
    try:
        page.wait_for_function(
            """(kind) => { const d = window.waterflow && window.waterflow.debug();
                if (!d) return false;
                const p = Object.values(d.pools).find((x) => x.kind === kind);
                return p && p.hover > 0.7; }""",
            arg=kind, timeout=5000)
    except Exception:
        pass
    page.wait_for_timeout(120)
    snap = page.evaluate(HOVER_PROBE_JS, kind)
    if not snap:
        rec.check(g, f"{label}: pool debug entry exists", False, None, kind)
        return None
    u = (px - snap["rect"]["x"]) / snap["rect"]["w"]
    v = (py - snap["rect"]["y"]) / snap["rect"]["h"]
    ok = (snap["hover"] > 0.7 and snap["hoverTarget"] == 1 and snap["hoverable"] is True
          and abs(snap["hoverU"] - u) <= 0.08 and abs(snap["hoverV"] - v) <= 0.08
          and snap["energy"] > 0.0005 and snap["steps"] > 0 and snap["running"] is True)
    rec.check(g, f"{label}: hover lens follows the pointer (hover > 0.7, hoverU/V, wake energy, loop running)",
              ok, snap, "hover > 0.7, hoverU/V within 0.08, energy > 0.0005, steps > 0, running")
    return snap


def run_hover(rec: Recorder, browser, browser_name: str, base: str):
    g = f"{browser_name}.hover"
    logs = []
    try:
        with open_page(browser, browser_name, base, viewport=(1280, 900), dpr=1, mobile=False, touch=False,
                       logs=logs, scenario="hover") as (ctx, page):
            # --- Select: trigger + portal option list -----------------------
            page.goto(f"{base}/docs/select/", wait_until="load")
            wait_instance(page, mode="webgl", reason="ready")
            snap = _hover_probe(rec, g, page, "Select trigger", "select", '#page .wf-pool--select', 0.56, 0.5)
            if snap:
                page.mouse.move(2, 2)
                try:
                    page.wait_for_function(
                        """() => { const d = window.waterflow && window.waterflow.debug();
                            if (!d) return false;
                            const p = Object.values(d.pools).find((x) => x.kind === 'select');
                            return p && p.hover < 0.08 && p.hoverTarget === 0; }""", timeout=1500)
                except Exception:
                    pass
                left = page.evaluate(HOVER_PROBE_JS, "select")
                rec.check(g, "Select trigger: leaving the pool eases hover back toward 0",
                          left["hover"] < 0.08 and left["hoverTarget"] == 0, left, "hover < 0.08, hoverTarget 0")
                page.mouse.move(snap["rect"]["x"] + snap["rect"]["w"] * 0.5, snap["rect"]["y"] + snap["rect"]["h"] * 0.5)
                page.wait_for_timeout(250)
            page.locator('#page .wf-pool--select').first.click()
            page.wait_for_selector(".wf-pool--selectmenu", state="visible", timeout=5000)
            page.wait_for_timeout(320)
            try:
                # Wait for the overlay opening arrival (panel transform + drops layer, ~520 ms) to clear so the
                # portal rect used for hoverU/V is the settled steady-state geometry.
                page.wait_for_function("() => !document.querySelector('.wf-pool--selectmenu[data-water-arrive]') && !document.querySelector('.wf-water-drops')", timeout=2500)
            except Exception:
                pass
            menu = page.evaluate(
                """() => { const el = document.querySelector('.wf-pool--selectmenu');
                    const r = el.getBoundingClientRect();
                    const row = el.querySelector('.wf-selectmenu__option');
                    const rr = row ? row.getBoundingClientRect() : r;
                    return { x: r.x, y: r.y, w: r.width, h: r.height, rowY: rr.y + rr.height * 0.5 }; }"""
            )
            page.mouse.move(menu["x"] + menu["w"] * 0.4, menu["rowY"])
            page.wait_for_timeout(60)
            page.mouse.move(menu["x"] + menu["w"] * 0.5, menu["rowY"])
            try:
                page.wait_for_function(
                    """() => { const d = window.waterflow.debug();
                        const hit = Object.entries(d.portalPools || {}).find(([n]) => n.endsWith(':menu'));
                        return hit && hit[1].hover > 0.7; }""", timeout=5000)
            except Exception:
                pass
            page.wait_for_timeout(100)
            portal = page.evaluate(
                """() => { const d = window.waterflow.debug();
                    const hit = Object.entries(d.portalPools || {}).find(([n]) => n.endsWith(':menu'));
                    if (!hit) return null;
                    const pool = document.querySelector('.wf-pool--selectmenu');
                    const r = pool.getBoundingClientRect();
                    return { name: hit[0], hover: hit[1].hover, hoverTarget: hit[1].hoverTarget,
                             hoverU: hit[1].hoverU, hoverV: hit[1].hoverV,
                             rect: { x: r.x, y: r.y, w: r.width, h: r.height } }; }"""
            )
            if portal:
                u = (menu["x"] + menu["w"] * 0.5 - portal["rect"]["x"]) / portal["rect"]["w"]
                v = (menu["rowY"] - portal["rect"]["y"]) / portal["rect"]["h"]
                rec.check(g, "Select option list portal: hover lens follows the pointer across the options",
                          portal["hover"] > 0.7 and portal["hoverTarget"] == 1
                          and abs(portal["hoverU"] - u) <= 0.08 and abs(portal["hoverV"] - v) <= 0.08,
                          portal, "portal hover > 0.7 with hoverU/V matching the pointer")
            else:
                rec.check(g, "Select option list portal: portal pool is exposed in debug().portalPools", False, None, "select:menu")
            page.mouse.move(2, 2)
            try:
                page.wait_for_function(
                    """() => { const d = window.waterflow && window.waterflow.debug();
                        if (!d) return false;
                        const hit = Object.entries(d.portalPools || {}).find(([n]) => n.endsWith(':menu'));
                        return hit && hit[1].hover < 0.08; }""", timeout=1500)
            except Exception:
                pass
            portal_left = page.evaluate(
                """() => { const d = window.waterflow.debug();
                    const hit = Object.entries(d.portalPools || {}).find(([n]) => n.endsWith(':menu'));
                    return hit ? hit[1].hover : null; }"""
            )
            rec.check(g, "Select option list portal: leaving the list eases its hover back toward 0",
                      portal_left is not None and portal_left < 0.08, portal_left, "< 0.08")
            page.keyboard.press("Escape")
            page.wait_for_timeout(250)

            # --- Table of contents: link hover ---------------------------------
            page.goto(f"{base}/docs/table-of-contents/", wait_until="load")
            wait_instance(page, mode="webgl", reason="ready")
            link = page.locator("#page .wf-pool--toc a").nth(2)
            _hover_probe(rec, g, page, "Table of contents link", "toc", "#page .wf-pool--toc", 0.5, 0.5)
            if link.count():
                lb = link.bounding_box()
                pool = page.evaluate(HOVER_PROBE_JS, "toc")
                page.mouse.move(lb["x"] + lb["width"] * 0.5, lb["y"] + lb["height"] * 0.5)
                page.wait_for_timeout(200)
                snap2 = page.evaluate(HOVER_PROBE_JS, "toc")
                if pool and snap2:
                    u = (lb["x"] + lb["width"] * 0.5 - pool["rect"]["x"]) / pool["rect"]["w"]
                    v = (lb["y"] + lb["height"] * 0.5 - pool["rect"]["y"]) / pool["rect"]["h"]
                    rec.check(g, "Table of contents: resting on a link moves the hover lens to that row",
                              snap2["hover"] > 0.7 and abs(snap2["hoverU"] - u) <= 0.06 and abs(snap2["hoverV"] - v) <= 0.06,
                              snap2, "hover > 0.7, hoverU/V at the hovered link")
                page.mouse.move(2, 2)
                page.wait_for_timeout(600)
                left = page.evaluate(HOVER_PROBE_JS, "toc")
                rec.check(g, "Table of contents: leaving the pool eases hover back toward 0",
                          left["hover"] < 0.08 and left["hoverTarget"] == 0, left, "hover < 0.08")

            # --- More hoverable kinds (one representative part each) ----------
            for slug, kind, sel, fx, fy in [
                ("table", "table", "#page .wf-pool--table tbody tr", 0.5, 0.5),
                ("card", "card", "#page .wf-pool--card", 0.5, 0.5),
                ("tabs", "tabs", "#page .wf-pool--tabs [role='tab']", 0.5, 0.5),
                ("button", "button", "#page .wf-pool--button", 0.5, 0.5),
                ("menu", "menu", "#page .wf-pool--menu", 0.5, 0.5),
                ("breadcrumb", "breadcrumb", "#page .wf-pool--breadcrumb", 0.5, 0.5),
                ("pagination", "pagination", "#page .wf-pool--pagination", 0.5, 0.5),
                ("tree-view", "tree", "#page .wf-pool--tree", 0.5, 0.5),
                ("empty-state", "empty", "#page .wf-pool--empty", 0.5, 0.5),
                ("data-grid", "datagrid", "#page .wf-pool--datagrid tbody tr", 0.5, 0.5),
                ("accordion", "accordion", "#page .wf-pool--accordion", 0.5, 0.5),
                ("list", "list", "#page .wf-pool--list", 0.5, 0.5),
                ("timeline", "timeline", "#page .wf-pool--timeline", 0.5, 0.5),
                ("code-block", "codeblock", "#page .wf-pool--codeblock", 0.5, 0.5),
                ("carousel", "carousel", "#page .wf-pool--carousel", 0.5, 0.5),
                ("image-zoom", "imagezoom", "#page .wf-pool--imagezoom", 0.5, 0.5),
                ("scroll-area", "scrollarea", "#page .wf-pool--scrollarea", 0.5, 0.5),
                ("split-panels", "split", "#page .wf-pool--split", 0.5, 0.5),
                ("back-to-top", "backtotop", "#page .wf-pool--backtotop", 0.5, 0.5),
                ("sticky-header", "sticky", "#page .wf-pool--sticky", 0.5, 0.5),
                ("drip-tooltip", "driptooltip", "#page .wf-pool--driptooltip", 0.5, 0.5),
                ("fountain-menu", "fountainmenu", "#page .wf-pool--fountainmenu", 0.5, 0.5),
                ("stream-list", "streamlist", "#page .wf-pool--streamlist", 0.5, 0.5),
                ("puddle-dialog", "puddledialog", "#page .wf-pool--puddledialog", 0.5, 0.5),
            ]:
                page.goto(f"{base}/docs/{slug}/", wait_until="load")
                wait_instance(page, mode="webgl", reason="ready")
                _hover_probe(rec, g, page, f"{slug} ({kind})", kind, sel, fx, fy)
                page.mouse.move(2, 2)
                page.wait_for_timeout(120)

            # --- Display-only kinds stay without hover ------------------------
            for slug, kind in [("progress", "progress"), ("badge", "badge"), ("meter", "meter"),
                               ("avatar", "avatar"), ("progress-ring", "progressring"), ("stat-tile", "stat"),
                               ("sparkline", "sparkline"), ("divider", "divider"),
                               ("wave-divider", "wave"), ("water-level-gauge", "gauge"),
                               ("bubble-loader", "bubbles"), ("rain-layer", "rain"),
                               ("tide-chart", "tidechart"), ("frozen-state", "frozen")]:
                page.goto(f"{base}/docs/{slug}/", wait_until="load")
                wait_instance(page, mode="webgl", reason="ready")
                loc = page.locator(f"#page .wf-pool--{kind}").first
                loc.scroll_into_view_if_needed()
                page.wait_for_timeout(160)
                b = loc.bounding_box()
                if b:
                    page.mouse.move(b["x"] + b["width"] * 0.5, b["y"] + b["height"] * 0.5)
                    page.wait_for_timeout(420)
                snap = page.evaluate(HOVER_PROBE_JS, kind)
                rec.check(g, f"{slug}: display-only pool stays without hover (hover 0, hoverable false)",
                          bool(snap) and snap["hover"] == 0 and snap["hoverTarget"] == 0 and snap["hoverable"] is False,
                          snap, "hover 0, hoverTarget 0, hoverable false")
                page.mouse.move(2, 2)

            # --- Touch never triggers the hover lens --------------------------
            page.goto(f"{base}/docs/select/", wait_until="load")
            wait_instance(page, mode="webgl", reason="ready")
            tloc = page.locator("#page .wf-pool--select").first
            tloc.scroll_into_view_if_needed()
            tb = tloc.bounding_box()
            touched = page.evaluate(
                """(pt) => { const el = document.querySelector('#page .wf-pool--select');
                    const fire = (type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true,
                      pointerType: 'touch', pointerId: 71, clientX: pt.x, clientY: pt.y, buttons: 1 }));
                    fire('pointerenter'); fire('pointermove');
                    const d = window.waterflow.debug();
                    const p = Object.values(d.pools).find((x) => x.kind === 'select');
                    return p ? { hoverTarget: p.hoverTarget, hover: p.hover } : null; }""",
                {"x": tb["x"] + tb["width"] * 0.5, "y": tb["y"] + tb["height"] * 0.5},
            )
            page.wait_for_timeout(260)
            after_touch = page.evaluate(HOVER_PROBE_JS, "select")
            rec.check(g, "touch pointers never raise the hover lens (hoverTarget stays 0)",
                      touched is not None and touched["hoverTarget"] == 0 and after_touch["hover"] < 0.05,
                      {"touch": touched, "after": after_touch}, "hoverTarget 0, hover < 0.05")
            check_console_clean(rec, browser_name, "hover", logs)

        # --- CSS fallback: hover filter on hoverable pools, none on display-only
        logs_css = []
        with open_page(browser, browser_name, base, viewport=(1280, 900), dpr=1, mobile=False, touch=False,
                       init_scripts=[BLOCK_WEBGL_JS], logs=logs_css, scenario="hover-css") as (ctx, page):
            def css_filter(slug, kind, sel):
                page.goto(f"{base}/docs/{slug}/", wait_until="load")
                wait_instance(page, mode="css")
                loc = page.locator(sel).first
                loc.scroll_into_view_if_needed()
                page.wait_for_timeout(160)
                b = loc.bounding_box()
                if b:
                    page.mouse.move(b["x"] + b["width"] * 0.5, b["y"] + b["height"] * 0.5)
                    page.wait_for_timeout(320)
                return page.evaluate(
                    """(kind) => { const pool = document.querySelector('#page .wf-pool[data-water-kind="' + kind + '"]');
                        const s = pool ? pool.querySelector('.wf-css-surface') : null;
                        return s ? getComputedStyle(s).filter : null; }""", kind)

            f_sel = css_filter("select", "select", "#page .wf-pool--select")
            f_prog = css_filter("progress", "progress", "#page .wf-pool--progress")
            f_badge = css_filter("badge", "badge", "#page .wf-pool--badge")
            f_empty = css_filter("empty-state", "empty", "#page .wf-pool--empty")
            f_stat = css_filter("stat-tile", "stat", "#page .wf-pool--stat")
            f_drip = css_filter("drip-tooltip", "driptooltip", "#page .wf-pool--driptooltip")
            f_wave = css_filter("wave-divider", "wave", "#page .wf-pool--wave")
            rec.check(g, "CSS fallback: hovering a hoverable pool applies the brightness/saturate filter; display-only pools keep filter none",
                      f_sel is not None and "brightness(1.1)" in f_sel and "saturate(1.12)" in f_sel
                      and f_empty is not None and "brightness(1.1)" in f_empty and "saturate(1.12)" in f_empty
                      and f_drip is not None and "brightness(1.1)" in f_drip and "saturate(1.12)" in f_drip
                      and f_prog == "none" and f_badge == "none" and f_stat == "none" and f_wave == "none",
                      {"select": f_sel, "empty": f_empty, "drip": f_drip, "progress": f_prog, "badge": f_badge, "stat": f_stat, "wave": f_wave},
                      "select/empty/drip brightness(1.1) saturate(1.12); progress/badge/stat/wave none")
            page.mouse.move(2, 2)
            check_console_clean(rec, browser_name, "hover css", logs_css)
    except Exception:
        rec.check(f"{browser_name}.runner", "hover checks completed", False, traceback.format_exc()[-1500:], "no exception")
    finally:
        check_console_clean(rec, browser_name, "hover", logs)


def run_browser_suite(rec: Recorder, browsers, base, manifest, theme_probe):
    if sync_playwright is None:
        rec.check("browser", "playwright importable", False, "import failed", "playwright installed")
        return
    with sync_playwright() as p:
        for name in browsers:
            print(f"\n=== browser: {name} ===", flush=True)
            try:
                browser = launch_browser(p, name)
            except Exception:
                rec.check(f"{name}.runner", "browser launched", False, traceback.format_exc()[-800:], "launched")
                continue
            try:
                run_component_pages(rec, browser, name, base, manifest)
                run_portals_and_themes(rec, browser, name, base, theme_probe)
                run_new_portals(rec, browser, name, base)
                run_demo(rec, browser, name, base, manifest)
                run_demo_layout(rec, browser, name, base)
                run_docs_layout(rec, browser, name, base)
                run_hover(rec, browser, name, base)
                run_fallback_and_motion(rec, browser, name, base, manifest)
                run_contrast(rec, browser, name, base, theme_probe)
                run_nojs(rec, browser, name, base, manifest)
                run_docs_sweep(rec, browser, name, base, manifest)
                run_two_roots(rec, browser, name, base)
                if PASSWORD_KIND:
                    run_password_browser(rec, browser, name, base)
            except Exception:
                rec.check(f"{name}.runner", "browser suite completed", False, traceback.format_exc()[-1500:], "no exception")
            finally:
                try:
                    browser.close()
                except Exception:
                    pass


def write_report(rec: Recorder, mode: str, base: str, browsers):
    OUT.mkdir(parents=True, exist_ok=True)
    checks = rec.checks
    by_group = {}
    for c in checks:
        g = by_group.setdefault(c["group"], {"total": 0, "passed": 0, "failed": 0, "skipped": 0})
        g["total"] += 1
        if c["skipped"]:
            g["skipped"] += 1
        elif c["ok"]:
            g["passed"] += 1
        else:
            g["failed"] += 1
    report = {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "generator": "tests/verify_style_contract.py",
        "contract": "docs/style-contract.md",
        "mode": mode,
        "baseUrl": base,
        "browsersRequested": browsers,
        "summary": rec.summarize(),
        "byGroup": by_group,
        "failures": [
            {"group": c["group"], "name": c["name"], "observed": c["observed"], "expected": c["expected"], "detail": c["detail"]}
            for c in checks if not c["ok"]
        ],
        "checks": checks,
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False, default=str), encoding="utf-8")
    return report


def main():
    parser = argparse.ArgumentParser(description="Waterflow UI style-contract drift check")
    parser.add_argument("--browsers", default=",".join(DEFAULT_BROWSERS),
                        help="comma-separated browsers for the browser suite (default chromium,firefox,webkit)")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL,
                        help="docs site base URL (default WATERFLOW_URL or http://127.0.0.1:8100)")
    parser.add_argument("--static-only", action="store_true",
                        help="run static/source assertions only; do not launch a browser")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    browsers = [b.strip() for b in args.browsers.split(",") if b.strip()]
    rec = Recorder()

    print("== static manifest ==")
    manifest = None
    try:
        manifest = node_json(MANIFEST_JS, (ROOT / "docs" / "manifest.mjs").as_uri())
        static_manifest(rec, manifest)
    except Exception:
        rec.check("static.manifest", "manifest probe", False, traceback.format_exc()[-1200:], "imports")
        manifest = {"components": [], "guides": [], "allPages": [], "sidebar": [], "launch": {}}

    print("== static source ==")
    try:
        static_source(rec)
    except Exception:
        rec.check("static.source", "source assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static contract ==")
    try:
        static_contract(rec)
    except Exception:
        rec.check("static.contract", "contract assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static themes ==")
    theme_probe = {"presets": [], "cssVars": [], "docsThemes": []}
    try:
        theme_probe = node_json(THEME_JS)
        static_themes(rec, theme_probe)
    except Exception:
        rec.check("static.themes", "theme probe and assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static css ==")
    try:
        static_css(rec)
    except Exception:
        rec.check("static.css", "CSS assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static docs ==")
    try:
        static_docs(rec, manifest)
    except Exception:
        rec.check("static.docs", "docs assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static links ==")
    try:
        static_links(rec)
    except Exception:
        rec.check("static.links", "footer/hero link assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static hover ==")
    try:
        static_hover_check = static_hover
        static_hover_check(rec)
    except Exception:
        rec.check("static.hover", "hover assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    print("== static roadmap ==")
    try:
        static_roadmap(rec)
    except Exception:
        rec.check("static.roadmap", "roadmap assertions ran", False, traceback.format_exc()[-1200:], "no exception")

    mode = "static-only" if args.static_only else "full"
    if not args.static_only:
        print("== browser assertions ==")
        run_browser_suite(rec, browsers, base, manifest, theme_probe)

    report = write_report(rec, mode, base, browsers)
    s = report["summary"]
    print("\n== summary ==")
    print(f"mode: {mode} · {s['total']} checks · {s['passed']} passed · {s['failed']} failed · {s['skipped']} skipped")
    print(f"report: {REPORT_PATH.relative_to(ROOT)}")
    if s["failed"]:
        print("failures:")
        for f in report["failures"][:20]:
            print(f"  - {f['group']} · {f['name']}")
    sys.exit(1 if s["failed"] else 0)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)
