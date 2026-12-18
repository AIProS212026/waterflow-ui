/**
 * Waterflow themes — presets and custom colour derivation.
 *
 * A theme is a small palette shared by every water layer:
 *   - CSS tokens (--wf-w-base / mid / deep / light / hi / accent / ink / focus)
 *     recolour the CSS still-water fallback, focus rings and water-coloured
 *     text/icons that reference them.
 *   - tint / deepMix / hiMix (linear RGB 0..1) are uploaded to the pool and
 *     spill shaders for the depth tint, deep mix, caustics, waterline, glow,
 *     ribbons and rim.
 *
 * Built-in presets: water (the default teal), orange and apple juices,
 * grape, berry and matcha, rose water and midnight (a deep blue water).
 * A custom theme is a hex colour ("#ff7a00") or an object
 * { base: "#ff7a00", ... } whose missing tokens are derived from base.
 */

export const WF_THEME_PRESETS = Object.freeze({
  water: Object.freeze({
    name: 'water',
    label: 'Water',
    base: '#0c8b96',
    mid: '#27b0b3',
    deep: '#04505f',
    light: '#9ef2e8',
    hi: '#b8fff4',
    accent: '#5ee6d8',
    ink: '#072a31',
    focus: '#fffdf4',
    tint: [0.62, 0.91, 0.9],
    deepMix: [0.012, 0.29, 0.36],
    hiMix: [0.6, 1.0, 0.93],
  }),
  orange: Object.freeze({
    name: 'orange',
    label: 'Orange',
    base: '#f08a24',
    mid: '#ffa844',
    deep: '#7c3305',
    light: '#ffd9a3',
    hi: '#ffe7bd',
    accent: '#ffc56e',
    ink: '#2b1406',
    focus: '#fff8ec',
    tint: [1.0, 0.84, 0.62],
    deepMix: [0.38, 0.15, 0.02],
    hiMix: [1.0, 0.82, 0.48],
  }),
  grape: Object.freeze({
    name: 'grape',
    label: 'Grape',
    base: '#8d46d8',
    mid: '#a566ef',
    deep: '#37105e',
    light: '#ddc0ff',
    hi: '#ead4ff',
    accent: '#d2acff',
    ink: '#1b0930',
    focus: '#fbf5ff',
    tint: [0.85, 0.69, 1.0],
    deepMix: [0.17, 0.05, 0.31],
    hiMix: [0.78, 0.58, 1.0],
  }),
  apple: Object.freeze({
    name: 'apple',
    label: 'Apple',
    base: '#4fae2f',
    mid: '#77cc48',
    deep: '#1d4d12',
    light: '#cbefb0',
    hi: '#dcf7c8',
    accent: '#a8e86e',
    ink: '#102a09',
    focus: '#f7fef0',
    tint: [0.78, 0.95, 0.68],
    deepMix: [0.09, 0.25, 0.06],
    hiMix: [0.72, 1.0, 0.48],
  }),
  berry: Object.freeze({
    name: 'berry',
    label: 'Berry',
    base: '#2f6fd0',
    mid: '#4f92f0',
    deep: '#0e2a63',
    light: '#b7d6ff',
    hi: '#d0e4ff',
    accent: '#bcdbff',
    ink: '#081b3d',
    focus: '#f4f9ff',
    tint: [0.66, 0.84, 1.0],
    deepMix: [0.04, 0.13, 0.32],
    hiMix: [0.62, 0.82, 1.0],
  }),
  matcha: Object.freeze({
    name: 'matcha',
    label: 'Matcha',
    base: '#7d9a2e',
    mid: '#9ab947',
    deep: '#2d3d0c',
    light: '#dbe7a8',
    hi: '#e9f2c2',
    accent: '#cfe36e',
    ink: '#1a2205',
    focus: '#fafcef',
    tint: [0.86, 0.93, 0.66],
    deepMix: [0.14, 0.20, 0.03],
    hiMix: [0.84, 0.93, 0.50],
  }),
  rose: Object.freeze({
    name: 'rose',
    label: 'Rose',
    base: '#e0568a',
    mid: '#f4749f',
    deep: '#7a1c3f',
    light: '#ffd0df',
    hi: '#ffe1ea',
    accent: '#ffc0d4',
    ink: '#3a0a1e',
    focus: '#fff5f8',
    tint: [1.0, 0.78, 0.87],
    deepMix: [0.40, 0.07, 0.18],
    hiMix: [1.0, 0.66, 0.80],
  }),
  midnight: Object.freeze({
    name: 'midnight',
    label: 'Midnight',
    base: '#233f9e',
    mid: '#3a5bc4',
    deep: '#0a1238',
    light: '#9fb6ff',
    hi: '#bccbff',
    accent: '#c4d0ff',
    ink: '#050a20',
    focus: '#f2f5ff',
    tint: [0.64, 0.72, 1.0],
    deepMix: [0.03, 0.06, 0.21],
    hiMix: [0.56, 0.68, 1.0],
  }),
});

/** CSS custom properties written on the root and on per-control overrides. */
export const WF_THEME_CSS_VARS = Object.freeze([
  '--wf-w-base',
  '--wf-w-mid',
  '--wf-w-deep',
  '--wf-w-light',
  '--wf-w-hi',
  '--wf-w-accent',
  '--wf-w-ink',
  '--wf-w-focus',
]);

const WF_THEME_HEX_KEYS = ['base', 'mid', 'deep', 'light', 'hi', 'accent', 'ink', 'focus'];
const WF_THEME_VEC_KEYS = ['tint', 'deepMix', 'hiMix'];
const WF_HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function wfClamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function wfNormalizeHex(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!WF_HEX_RE.test(text)) return null;
  if (text.length === 4) {
    return `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toLowerCase();
  }
  return text.toLowerCase();
}

function wfHexToRgb(hex) {
  const norm = wfNormalizeHex(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

function wfRgbToHex(rgb) {
  const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(rgb.r)}${to(rgb.g)}${to(rgb.b)}`;
}

function wfRgbToHsl(rgb) {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}

function wfHslToRgb(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const ss = wfClamp01(s);
  const ll = wfClamp01(l);
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

function wfMixRgb(a, b, t) {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function wfRelativeLuminanceRgb(rgb) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

function wfLiftToLuminance(rgb, minimum) {
  let out = { ...rgb };
  for (let i = 0; i < 12 && wfRelativeLuminanceRgb(out) < minimum; i += 1) {
    out = wfMixRgb(out, { r: 255, g: 255, b: 255 }, 0.12);
  }
  return out;
}

function wfDarkenToLuminance(rgb, maximum) {
  let out = { ...rgb };
  for (let i = 0; i < 12 && wfRelativeLuminanceRgb(out) > maximum; i += 1) {
    out = wfMixRgb(out, { r: 0, g: 0, b: 0 }, 0.12);
  }
  return out;
}

function wfRgb01(rgb) {
  return [
    Math.round((rgb.r / 255) * 1000) / 1000,
    Math.round((rgb.g / 255) * 1000) / 1000,
    Math.round((rgb.b / 255) * 1000) / 1000,
  ];
}

function wfVec3(value) {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const out = value.map((v) => Number(v));
  if (!out.every((v) => Number.isFinite(v))) return null;
  return out.map((v) => Math.max(0, Math.min(1, Math.round(v * 1000) / 1000)));
}

/**
 * Build a full palette from one base colour.  Accent/focus are lifted until
 * they clear a minimum luminance so water-coloured text stays legible on the
 * theme's dark ink panels; ink is darkened so scrims stay quiet and dark.
 */
function wfDeriveTheme(baseRgb, name = 'custom', label = 'Custom') {
  const raw = wfRgbToHsl(baseRgb);
  const achromatic = raw.s < 0.08;
  const h = achromatic ? 195 : raw.h;
  const s = achromatic ? 0.28 : raw.s;
  const l = raw.l;
  const base = wfRgbToHex(baseRgb);
  const midRgb = wfHslToRgb(h, wfClamp01(s + 0.06), Math.min(0.74, l + 0.13));
  const lightRgb = wfLiftToLuminance(wfHslToRgb(h, wfClamp01(s + 0.04), Math.min(0.86, Math.max(0.64, l + 0.32))), 0.52);
  const deepRgb = wfDarkenToLuminance(wfHslToRgb(h, wfClamp01(s + 0.02), Math.max(0.08, Math.min(0.24, l * 0.42))), 0.16);
  const hiRgb = wfLiftToLuminance(wfHslToRgb(h, wfClamp01(s + 0.02), Math.min(0.92, Math.max(0.72, l + 0.4))), 0.72);
  const accentRgb = wfLiftToLuminance(wfHslToRgb(h, wfClamp01(Math.max(s + 0.04, 0.55)), Math.max(0.68, Math.min(0.84, l + 0.24))), 0.52);
  const inkRgb = wfDarkenToLuminance(wfHslToRgb(h, Math.max(0.35, Math.min(0.8, s * 0.8)), 0.11), 0.035);
  const focusRgb = wfLiftToLuminance(wfHslToRgb(h, Math.max(0.15, Math.min(0.6, s * 0.5)), 0.95), 0.86);
  const tint = wfRgb01(wfHslToRgb(h, Math.max(0.55, s), 0.78));
  const deepMix = wfRgb01(wfMixRgb(deepRgb, { r: 0, g: 0, b: 0 }, 0.14));
  const hiMix = wfRgb01(wfHslToRgb(h, Math.max(0.55, s), 0.7));
  return {
    name,
    label,
    base,
    mid: wfRgbToHex(midRgb),
    deep: wfRgbToHex(deepRgb),
    light: wfRgbToHex(lightRgb),
    hi: wfRgbToHex(hiRgb),
    accent: wfRgbToHex(accentRgb),
    ink: wfRgbToHex(inkRgb),
    focus: wfRgbToHex(focusRgb),
    tint,
    deepMix,
    hiMix,
  };
}

function wfFinalizeTheme(theme) {
  const out = { name: theme.name, label: theme.label || theme.name };
  for (const key of WF_THEME_HEX_KEYS) out[key] = wfNormalizeHex(theme[key]) || WF_THEME_PRESETS.water[key];
  for (const key of WF_THEME_VEC_KEYS) {
    const vec = wfVec3(theme[key]);
    out[key] = vec || WF_THEME_PRESETS.water[key].slice();
  }
  return out;
}

/**
 * Resolve a theme input (preset name, "#rrggbb" / "#rgb", or token object) to
 * a full palette.  Throws on an unknown name or invalid colour.
 */
export function wfResolveTheme(input) {
  let spec = input;
  if (spec === undefined || spec === null || spec === '') spec = 'water';
  if (typeof spec === 'string') {
    const key = spec.trim().toLowerCase();
    if (WF_THEME_PRESETS[key]) return wfFinalizeTheme(WF_THEME_PRESETS[key]);
    const rgb = wfHexToRgb(spec);
    if (rgb) return wfFinalizeTheme(wfDeriveTheme(rgb));
    throw new Error(`Waterflow: unknown theme "${spec}" (use ${Object.keys(WF_THEME_PRESETS).join(', ')}, "#rrggbb" or a theme object)`);
  }
  if (typeof spec === 'object' && !Array.isArray(spec)) {
    const nameKey = typeof spec.name === 'string' ? spec.name.trim().toLowerCase() : '';
    const preset = nameKey && WF_THEME_PRESETS[nameKey] ? WF_THEME_PRESETS[nameKey] : null;
    const overrides = {};
    for (const key of WF_THEME_HEX_KEYS) {
      if (spec[key] === undefined) continue;
      const norm = wfNormalizeHex(spec[key]);
      if (!norm) throw new Error(`Waterflow: invalid theme colour for "${key}": ${String(spec[key])}`);
      overrides[key] = norm;
    }
    for (const key of WF_THEME_VEC_KEYS) {
      if (spec[key] === undefined) continue;
      const vec = wfVec3(spec[key]);
      if (!vec) throw new Error(`Waterflow: theme "${key}" must be three numbers between 0 and 1`);
      overrides[key] = vec;
    }
    if (!preset && !overrides.base) {
      throw new Error('Waterflow: a custom theme needs a base colour, e.g. { base: "#ff7a00" }');
    }
    let base;
    if (overrides.base) {
      const rgb = wfHexToRgb(overrides.base);
      if (!rgb) throw new Error(`Waterflow: invalid theme colour for "base": ${String(overrides.base)}`);
      base = wfDeriveTheme(rgb);
      if (preset) {
        // Keep the preset's hand-tuned tokens, but a changed base re-derives
        // the gradient stops and shader mixes unless they are also overridden.
        base = wfDeriveTheme(rgb, preset.name, preset.label);
      }
    } else {
      base = wfFinalizeTheme(preset);
    }
    const merged = { ...base };
    const onlyBase = overrides.base && Object.keys(overrides).length === 1;
    if (preset && onlyBase) {
      // Same base as the preset itself (or an explicit choice to re-derive):
      // keep preset's tuned colour tokens unless something else was overridden.
      merged.name = preset.name;
      merged.label = preset.label;
    }
    for (const key of WF_THEME_HEX_KEYS) if (overrides[key]) merged[key] = overrides[key];
    for (const key of WF_THEME_VEC_KEYS) if (overrides[key]) merged[key] = overrides[key];
    if (preset && !overrides.base) {
      // preset + extra token overrides
      const fromPreset = wfFinalizeTheme(preset);
      for (const key of WF_THEME_HEX_KEYS) if (overrides[key]) fromPreset[key] = overrides[key];
      for (const key of WF_THEME_VEC_KEYS) if (overrides[key]) fromPreset[key] = overrides[key];
      return fromPreset;
    }
    return wfFinalizeTheme(merged);
  }
  throw new Error('Waterflow: theme must be a preset name, a hex colour or a theme object');
}

/** CSS custom-property map for a resolved theme (always all eight tokens). */
export function wfThemeCssVars(theme) {
  const vars = {};
  vars['--wf-w-base'] = theme.base;
  vars['--wf-w-mid'] = theme.mid;
  vars['--wf-w-deep'] = theme.deep;
  vars['--wf-w-light'] = theme.light;
  vars['--wf-w-hi'] = theme.hi;
  vars['--wf-w-accent'] = theme.accent;
  vars['--wf-w-ink'] = theme.ink;
  vars['--wf-w-focus'] = theme.focus;
  return vars;
}

export function wfThemeSignature(theme) {
  if (!theme) return '';
  return [
    theme.name,
    theme.base,
    theme.mid,
    theme.deep,
    theme.light,
    theme.hi,
    theme.accent,
    theme.ink,
    theme.focus,
    theme.tint.join(','),
    theme.deepMix.join(','),
    theme.hiMix.join(','),
  ].join('|');
}

export function wfCloneTheme(theme) {
  return {
    name: theme.name,
    label: theme.label || theme.name,
    base: theme.base,
    mid: theme.mid,
    deep: theme.deep,
    light: theme.light,
    hi: theme.hi,
    accent: theme.accent,
    ink: theme.ink,
    focus: theme.focus,
    tint: theme.tint.slice(),
    deepMix: theme.deepMix.slice(),
    hiMix: theme.hiMix.slice(),
  };
}

export function wfThemeName(theme) {
  return theme && typeof theme.name === 'string' ? theme.name : 'water';
}

export function wfThemeLabels() {
  return Object.keys(WF_THEME_PRESETS).map((key) => ({
    name: key,
    label: WF_THEME_PRESETS[key].label,
    base: WF_THEME_PRESETS[key].base,
    accent: WF_THEME_PRESETS[key].accent,
  }));
}
