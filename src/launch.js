/**
 * Waterflow launch screen — a full-viewport water drain built into the library.
 *
 * launch() creates one fixed overlay above the page: a live water sheet (its
 * own WebGL2 shader, or a layered CSS mask fallback without WebGL2), a real
 * <button>, the title/copy and the ambient art.  Pressing the button fills the
 * button, then the whole screen drains:
 *
 *   - the water sheet is cut into uneven vertical columns of different widths;
 *     narrow columns clear first and wide columns lag, so the receding edge is
 *     ragged fingers, never a straight line;
 *   - faster rivulets and single drops run ahead of the sheet with thin trails
 *     that clear last, falling off the bottom edge;
 *   - the title, copy, band and button liquefy in place (stretch downward,
 *     cross-fade a pre-blurred ghost, drip through a mask and fade) — no solid
 *     block ever translates or scales away;
 *   - the page behind stays still (inert + aria-hidden) and is revealed through
 *     the widening gaps; the overlay removes itself and restores focus when the
 *     drain ends.
 *
 * The launch button is the library's own Button component: launch() mounts an
 * internal WaterflowInstance on a small host element around the real
 * <button data-water>, so the launch screen gets the exact same water pool,
 * fill-and-spill, wake/ripple, themes, labels, announcer and CSS fallback as
 * every other button in the library ("Dive in").  That instance is private:
 * it is not registered with getInstances(), and calling launch() never
 * requires the page to call init().  The host melts in place during the drain
 * and everything is cleaned up on finish, skip() or destroy().
 *
 * The brand mark (the Refractive Pill from brand/mark.svg) is inlined above
 * the eyebrow as a decorative SVG; its water gradient stops reference the
 * theme's --wf-w-* variables (written on the overlay root by launch()), so the
 * mark's water follows the launch theme like the rest of the screen.
 */

import { wfResolveTheme, wfThemeCssVars } from './theme.js';
import { SPILL_MARGIN } from './water-renderer.js';
import { WaterflowInstance } from './instance.js';

const WF_LAUNCH_FILL_MS = 520;
const WF_LAUNCH_DURATION_DEFAULT = 3300;
const WF_LAUNCH_DURATION_MIN = 150;
const WF_LAUNCH_SPILL_HOLD_MS = 500;
const WF_LAUNCH_MAX_WAKES = 10;
const WF_LAUNCH_WAKE_LIFE = 3.2;
const WF_LAUNCH_PIXEL_BUDGET = 1500000;
const WF_LAUNCH_DPR_CAP = 1.5;
const WF_LAUNCH_COL_BINS = 1024;
const WF_LAUNCH_RIVULETS = 10;
const WF_LAUNCH_DROPS = 14;
const WF_LAUNCH_STORAGE_KEY = 'waterflow:launch:seen';

/* Refractive Pill brand mark (brand/mark.svg), inlined so its gradient stops
   resolve the theme CSS variables; ids are namespaced for the launch copy. */
const WF_LAUNCH_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" class="wf-launch__mark-svg" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="wf-c1-lm-tile">
      <rect x="2" y="2" width="60" height="60" rx="16"/>
    </clipPath>
    <clipPath id="wf-c1-lm-wave">
      <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30 L 64 64 L 0 64 Z"/>
    </clipPath>
    <clipPath id="wf-c1-lm-above">
      <path d="M 0 0 L 64 0 L 64 30 C 52 38, 42 38, 32 31 C 22 24, 12 24, 0 32 Z"/>
    </clipPath>
    <linearGradient id="wf-c1-lm-bg" x1="0" y1="2" x2="0" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0a353e"/>
      <stop offset="100%" stop-color="#041c22"/>
    </linearGradient>
    <linearGradient id="wf-c1-lm-water" x1="0" y1="24" x2="0" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" style="stop-color:var(--wf-w-accent,#5ee6d8)" stop-color="#5ee6d8" stop-opacity="0.92"/>
      <stop offset="36%" style="stop-color:var(--wf-w-mid,#27b0b3)" stop-color="#27b0b3" stop-opacity="0.92"/>
      <stop offset="72%" style="stop-color:var(--wf-w-base,#0c8b96)" stop-color="#0c8b96" stop-opacity="0.95"/>
      <stop offset="100%" style="stop-color:var(--wf-w-deep,#04505f)" stop-color="#04505f" stop-opacity="0.98"/>
    </linearGradient>
    <linearGradient id="wf-c1-lm-caustic" x1="0" y1="24" x2="0" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" style="stop-color:var(--wf-w-hi,#b8fff4)" stop-color="#b8fff4" stop-opacity="0.58"/>
      <stop offset="100%" style="stop-color:var(--wf-w-light,#9ef2e8)" stop-color="#9ef2e8" stop-opacity="0.18"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#wf-c1-lm-tile)">
    <rect x="2" y="2" width="60" height="60" fill="url(#wf-c1-lm-bg)"/>
    <!-- Unbent cream stripes above water, clipped at the waterline -->
    <g fill="#f4ead7" clip-path="url(#wf-c1-lm-above)">
      <path d="M 15.8 2 L 23.8 2 L 12.4 40 L 4.4 40 Z"/>
      <path d="M 32.8 2 L 40.8 2 L 29.4 40 L 21.4 40 Z"/>
      <path d="M 49.8 2 L 57.8 2 L 46.4 40 L 38.4 40 Z"/>
    </g>
    <!-- Water pool & refracted submerged stripes -->
    <g clip-path="url(#wf-c1-lm-wave)">
      <rect x="2" y="24" width="60" height="38" fill="url(#wf-c1-lm-water)"/>
      <g fill="url(#wf-c1-lm-caustic)">
        <path d="M 7.69 20 L 15.69 20 L 20.49 68 L 12.49 68 Z"/>
        <path d="M 23.72 20 L 31.72 20 L 36.52 68 L 28.52 68 Z"/>
        <path d="M 38.17 20 L 46.17 20 L 50.97 68 L 42.97 68 Z"/>
      </g>
    </g>
    <!-- Meniscus shadow and luminous crest -->
    <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30" transform="translate(0, 2)" fill="none" stroke="#041c22" stroke-opacity="0.32" stroke-width="3"/>
    <path d="M 0 32 C 12 24, 22 24, 32 31 C 42 38, 52 38, 64 30" fill="none" stroke="#b8fff4" style="stroke:var(--wf-w-hi,#b8fff4)" stroke-width="2.4" stroke-linecap="round"/>
  </g>
  <!-- Subtle inner rim -->
  <rect x="2.625" y="2.625" width="58.75" height="58.75" rx="15.375" fill="none" stroke="#b8fff4" style="stroke:var(--wf-w-hi,#b8fff4)" stroke-opacity="0.22" stroke-width="1.25"/>
</svg>`;

const WF_LAUNCH_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = vec2(q.x, 1.0 - q.y);
  gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0);
}
`;

const WF_LAUNCH_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uDrain;
uniform sampler2D uColA;
uniform sampler2D uColB;
uniform vec4 uRivA[10];
uniform vec4 uRivB[10];
uniform vec4 uDropA[14];
uniform vec4 uDropB[14];
uniform vec2 uDropC[14];
uniform vec4 uWakes[10];
uniform int uWakeCount;
uniform vec3 uColTop;
uniform vec3 uColBot;
uniform vec3 uAccent;
uniform vec3 uHi;
uniform vec3 uWarm;

float wfLaunchCaustics(vec2 p, float t) {
  vec2 q = p;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    q = vec2(
      p.x + 0.40 * sin(q.y * 1.7 + t * 0.52 + fi * 0.9) + 0.16 * cos(q.y * 3.1 - q.x * 0.7 + fi),
      p.y + 0.36 * cos(q.x * 1.5 - t * 0.44 + fi * 0.7) + 0.14 * sin(q.x * 2.9 + q.y * 0.9 + fi * 0.4)
    );
  }
  float r1 = abs(sin(q.x * 2.5 + sin(q.y * 2.2 + t * 0.30) * 1.30 + t * 0.20));
  float r2 = abs(sin(q.y * 2.8 + cos(q.x * 2.4 - t * 0.34) * 1.25 - t * 0.24));
  float v1 = pow(max(0.0, 1.0 - r1), 13.0);
  float v2 = pow(max(0.0, 1.0 - r2), 13.0);
  float net = pow(max(0.0, 1.0 - abs(r1 * r2)), 9.0);
  return clamp(max(v1, v2) * 0.52 + net * 0.68, 0.0, 1.35);
}

// Per-column front position (fraction of height; water lives below it) and
// the column's progress u (0..1).
vec2 wfLaunchColumnFront(vec4 A, vec4 B, vec2 px, float P) {
  float delay = A.x;
  float travel = max(A.y, 0.001);
  float seed = A.z;
  float amp = B.y;
  float phase = B.z;
  float local = B.x;
  float u = clamp((P - delay) / travel, 0.0, 1.0);
  float front = mix(-0.04, 1.07, u);
  float edgeIn = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.88, 1.0, u));
  // Ragged fingers: a rounded tongue in the middle of the column plus two
  // travelling waves so the edge is never a straight line, even in one column.
  float finger = cos(local * 1.5707963);
  float wob = sin(px.x * 0.032 + phase * 6.283 + u * 7.0) * 0.55
            + sin(px.x * 0.091 - u * 11.0 + seed * 19.0) * 0.45;
  float tongue = finger * (0.45 + 0.55 * sin(seed * 23.0 + u * 4.0));
  float shape = amp * (0.024 * wob + 0.042 * tongue);
  return vec2(front + shape * edgeIn, u);
}

vec3 wfLaunchWaterArt(vec2 uv, vec2 slope, float swell, float wakeLift) {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 sw = vec2(uv.x * aspect, uv.y);
  float t = uTime;
  vec2 g = uv + slope * vec2(0.050, 0.042);
  vec3 col = mix(uColTop, uColBot, smoothstep(0.0, 1.0, uv.y));
  vec2 d1 = (g - vec2(0.14, 0.08)) / vec2(0.46, 0.30);
  vec2 d2 = (g - vec2(0.90, 0.96)) / vec2(0.40, 0.30);
  vec2 d3 = (g - vec2(0.50, 1.06)) / vec2(0.60, 0.30);
  col += uAccent * 0.20 * exp(-dot(d1, d1));
  col += uWarm * 0.24 * exp(-dot(d2, d2));
  col += uAccent * 0.10 * exp(-dot(d3, d3));
  float band = sin((sw.y + 0.08 * sin(sw.x * 4.6 + t * 0.6)) * 21.0 - t * 1.5);
  col += mix(uAccent, uHi, 0.4) * 0.022 * (band * 0.5 + 0.5);
  vec2 cp = vec2(uv.x * aspect * 2.4, uv.y * 2.1) + slope * 0.6;
  float caus = wfLaunchCaustics(cp, 1.05 + t * 0.85);
  float edge = smoothstep(0.05, 0.62, abs(uv.x - 0.5) * 2.0);
  float causGain = (0.13 + 0.12 * swell + 0.45 * wakeLift + 0.07 * edge) * mix(0.6, 1.0, edge);
  col += mix(uAccent, uHi, 0.5) * caus * causGain;
  vec3 N = normalize(vec3(-slope.x * 7.5, -slope.y * 7.5, 1.0));
  vec3 L = normalize(vec3(-0.42, -0.66, 0.62));
  float spec = pow(max(dot(N, L), 0.0), 30.0);
  col += vec3(1.0, 0.99, 0.94) * spec * (0.20 + 0.95 * wakeLift);
  vec3 L2 = normalize(vec3(0.42, -0.35, 0.84));
  float sheen = pow(max(dot(N, L2), 0.0), 10.0);
  col += mix(uHi, vec3(1.0), 0.5) * sheen * 0.10;
  col += vec3(0.82, 1.0, 0.97) * wakeLift * 0.055;
  return clamp(col, 0.0, 1.0);
}

void main() {
  vec2 uv = vUv;
  vec2 px = vec2(uv.x * uRes.x, uv.y * uRes.y);
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 sw = vec2(uv.x * aspect, uv.y);
  float t = uTime;
  float P = uDrain;
  bool draining = P >= 0.0;

  // Ambient swell + pointer wakes shared by all water layers.
  vec2 slope = vec2(0.0);
  slope.x += 0.055 * cos(sw.x * 3.2 + sw.y * 2.1 - t * 0.78);
  slope.y += 0.040 * cos(sw.y * 4.4 - sw.x * 1.3 + t * 0.57);
  slope.x += 0.026 * cos((sw.x + sw.y) * 5.7 + t * 1.10);
  slope.y += 0.022 * cos((sw.x - sw.y) * 6.8 - t * 1.28);
  float swell = 0.5 + 0.5 * sin(sw.y * 8.5 - sw.x * 2.0 + t * 1.02);
  float wakeLift = 0.0;
  for (int i = 0; i < 10; i++) {
    if (i >= uWakeCount) break;
    vec4 w = uWakes[i];
    float age = w.z;
    if (age < 0.0 || age > 3.2) continue;
    vec2 d = px - w.xy;
    float r = length(d);
    float front = r - 165.0 * age;
    float width = 22.0 + age * 30.0;
    float env = exp(-(front * front) / (width * width)) * exp(-age * 1.3) * w.w;
    float ring = cos(front * 0.115 - age * 1.5);
    float k = env * ring;
    vec2 dir = d / max(r, 0.0001);
    slope += dir * k * 0.30;
    wakeLift += env * (0.55 + 0.45 * ring);
  }
  wakeLift = clamp(wakeLift, 0.0, 1.0);

  vec3 art = wfLaunchWaterArt(uv, slope, swell, wakeLift);

  if (!draining) {
    outColor = vec4(art, 1.0);
    return;
  }

  // ----- drain: per-column ragged front receding top -> bottom -----
  int bx = clamp(int(floor(uv.x * 1024.0)), 0, 1023);
  vec4 A = texelFetch(uColA, ivec2(bx, 0), 0);
  vec4 B = texelFetch(uColB, ivec2(bx, 0), 0);
  vec2 cf = wfLaunchColumnFront(A, B, px, P);
  float front = cf.x;
  float colU = cf.y;
  if (B.x > 0.62 && bx < 1023) {
    vec4 A2 = texelFetch(uColA, ivec2(bx + 1, 0), 0);
    vec4 B2 = texelFetch(uColB, ivec2(bx + 1, 0), 0);
    float f2 = wfLaunchColumnFront(A2, B2, px, P).x;
    front = mix(front, f2, smoothstep(0.62, 1.0, B.x) * 0.5);
  } else if (B.x < -0.62 && bx > 0) {
    vec4 A2 = texelFetch(uColA, ivec2(bx - 1, 0), 0);
    vec4 B2 = texelFetch(uColB, ivec2(bx - 1, 0), 0);
    float f2 = wfLaunchColumnFront(A2, B2, px, P).x;
    front = mix(front, f2, smoothstep(0.62, 1.0, -B.x) * 0.5);
  }
  float frontPx = front * uRes.y;
  float feather = 4.0 + 6.0 * B.y;
  float water = smoothstep(frontPx - feather, frontPx + feather, px.y);
  float thin = 1.0 - 0.30 * smoothstep(0.80, 0.97, P);
  float waterA = water * thin;

  vec3 col = art;
  float edgeGlow = exp(-pow((px.y - frontPx) / 13.0, 2.0)) * (1.0 - smoothstep(0.94, 1.0, colU));
  col += mix(uHi, uAccent, 0.35) * edgeGlow * 0.55;

  vec3 streamRgb = vec3(0.0);
  float streamA = 0.0;

  // Fast rivulets: bright falling heads with thin wet trails that clear last.
  // Their seeds arrive precomputed as uniforms (uRivA/uRivB) so the fragment
  // shader does no hashing per pixel — same shapes, far less work per frame.
  for (int i = 0; i < 10; i++) {
    vec4 ra = uRivA[i];
    vec4 rb = uRivB[i];
    float ds = ra.x;
    float travelR = ra.y;
    float th = (P - ds) / travelR;
    if (th > 0.0) {
      float xr = ra.z * uRes.x;
      float s4 = ra.w;
      float tt = min(th, 1.35);
      float headFrac = mix(-0.10, 1.14, tt * tt * 0.35 + tt * 0.65);
      float hy = headFrac * uRes.y;
      float xw = xr + sin(px.y * 0.015 + s4 * 6.283 + float(i) * 1.3) * (4.0 + 5.0 * s4);
      float dx = abs(px.x - xw);
      float trailEnd = rb.x;
      float trailFade = 1.0 - smoothstep(trailEnd - 0.16, trailEnd, P);
      float trailW = rb.y;
      float trailCore = smoothstep(trailW + 2.5, 0.0, dx);
      float trailHalo = smoothstep(trailW * 5.0 + 4.0, 0.0, dx) * 0.22;
      float belowHead = step(px.y, hy);
      float headGone = step(1.05, headFrac);
      float hasTrail = max(belowHead, headGone);
      float behind = mix(0.42, 1.0, clamp(1.0 - (hy - px.y) / max(uRes.y * 0.45, 1.0), 0.0, 1.0));
      float trailA = (trailCore * 0.55 + trailHalo) * hasTrail * behind * trailFade;
      float rx = rb.z;
      float ry = rb.w;
      float hshape = 1.0 - (dx * dx) / (rx * rx) - ((px.y - hy) * (px.y - hy)) / (ry * ry);
      float headMask = max(smoothstep(0.0, 0.55, hshape), 0.0) * step(0.0, th) * (1.0 - step(1.08, th));
      float a = clamp(trailA + headMask * 0.92, 0.0, 1.0);
      if (a > 0.001) {
        vec3 sc = mix(mix(uHi, uAccent, 0.22), vec3(1.0), clamp(headMask * 0.75 + trailCore * trailA * 0.4, 0.0, 0.85));
        sc = clamp(sc + uHi * headMask * 0.22, 0.0, 1.0);
        streamRgb = sc * a + streamRgb * (1.0 - a);
        streamA = a + streamA * (1.0 - a);
      }
    }
  }

  // Single drops: teardrops breaking away and falling with lingering trails.
  for (int i = 0; i < 14; i++) {
    vec4 da = uDropA[i];
    vec4 db = uDropB[i];
    vec2 dc = uDropC[i];
    float ds = da.x;
    float fd = da.y;
    float tt = (P - ds) / fd;
    if (tt > 0.0) {
      float xd = da.z * uRes.x;
      float y0 = da.w * uRes.y;
      float fall = tt * tt * 0.55 + tt * 0.45;
      float hy = y0 + (uRes.y * 1.12 - y0) * fall;
      float xw = xd + sin(px.y * 0.02 + dc.x) * 2.5;
      float dx = abs(px.x - xw);
      float trailEndT = db.x;
      float trailFade = 1.0 - smoothstep(trailEndT - 0.14, trailEndT, P);
      float trailY = min(hy, uRes.y * 1.05);
      float inTrail = step(y0, px.y) * step(px.y, trailY);
      float tw = db.y;
      float trailCore = smoothstep(tw + 2.0, 0.0, dx) * inTrail;
      float trailA = trailCore * 0.42 * trailFade
        * mix(0.55, 1.0, clamp((px.y - y0) / max(hy - y0, 1.0), 0.0, 1.0));
      float rx = db.z;
      float ry = db.w;
      float dy = (px.y - hy) / (px.y > hy ? 1.35 : 1.0);
      float dshape = 1.0 - (dx * dx) / (rx * rx) - (dy * dy) / (ry * ry);
      float headMask = max(smoothstep(0.0, 0.6, dshape), 0.0)
        * smoothstep(0.0, 0.12, tt) * (1.0 - smoothstep(1.0, 1.12, tt));
      float a = clamp(trailA + headMask * 0.9, 0.0, 1.0);
      if (a > 0.001) {
        vec3 sc = mix(mix(uHi, uAccent, 0.3), vec3(1.0), clamp(headMask * 0.8 + trailCore * trailA * 0.5, 0.0, 0.85));
        sc = clamp(sc + uHi * headMask * 0.2, 0.0, 1.0);
        streamRgb = sc * a + streamRgb * (1.0 - a);
        streamA = a + streamA * (1.0 - a);
      }
    }
  }

  float outA = waterA;
  vec3 premul = col * waterA;
  premul = streamRgb + premul * (1.0 - streamA);
  outA = streamA + outA * (1.0 - streamA);
  outColor = vec4(clamp(premul, 0.0, 1.0), clamp(outA, 0.0, 1.0));
}
`;

let wfLaunchSeq = 0;
let wfLaunchActive = null;

/* CPU twin of the former GLSL wfLaunchHash.  Rivulet and drop seeds are
   constant for the life of the overlay, so they are computed once here and
   uploaded as uniforms instead of being re-hashed for every pixel, every
   frame.  fract(sin(n * 12.9898 + 4.1414) * 43758.5453) */
function wfLaunchHash(n) {
  const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return v - Math.floor(v);
}

/* Precompute the stream/drop seed tables: rivA=[delay,travel,xFrac,s4],
   rivB=[trailEnd,trailW,rx,ry]; dropA=[delay,fallDur,xFrac,yFrac],
   dropB=[trailEndT,tw,rx,ry]; dropC=[phase,0]. */
function wfLaunchBuildStreams(target) {
  const rivA = new Float32Array(WF_LAUNCH_RIVULETS * 4);
  const rivB = new Float32Array(WF_LAUNCH_RIVULETS * 4);
  for (let i = 0; i < WF_LAUNCH_RIVULETS; i += 1) {
    const fi = i;
    const s1 = wfLaunchHash(fi * 7.13 + 1.7);
    const s2 = wfLaunchHash(fi * 3.71 + 5.2);
    const s3 = wfLaunchHash(fi * 9.29 + 2.3);
    const s4 = wfLaunchHash(fi * 5.57 + 8.8);
    rivA[i * 4] = 0.04 + 0.28 * s2;
    rivA[i * 4 + 1] = 0.34 + 0.20 * s3;
    rivA[i * 4 + 2] = 0.035 + 0.93 * s1;
    rivA[i * 4 + 3] = s4;
    rivB[i * 4] = 0.90 + 0.09 * s1;
    rivB[i * 4 + 1] = 1.5 + 1.6 * s3;
    rivB[i * 4 + 2] = 3.2 + 2.6 * s3;
    rivB[i * 4 + 3] = 11.0 + 13.0 * s4;
  }
  const dropA = new Float32Array(WF_LAUNCH_DROPS * 4);
  const dropB = new Float32Array(WF_LAUNCH_DROPS * 4);
  const dropC = new Float32Array(WF_LAUNCH_DROPS * 2);
  for (let i = 0; i < WF_LAUNCH_DROPS; i += 1) {
    const fi = i + 37;
    const s1 = wfLaunchHash(fi * 5.31 + 2.4);
    const s2 = wfLaunchHash(fi * 8.17 + 7.9);
    const s3 = wfLaunchHash(fi * 2.73 + 4.1);
    const s4 = wfLaunchHash(fi * 6.41 + 9.6);
    const rx = 2.2 + 1.5 * s3;
    dropA[i * 4] = 0.06 + 0.62 * s2;
    dropA[i * 4 + 1] = 0.15 + 0.13 * s3;
    dropA[i * 4 + 2] = 0.05 + 0.90 * s1;
    dropA[i * 4 + 3] = 0.02 + 0.50 * s4;
    dropB[i * 4] = 0.92 + 0.07 * s1;
    dropB[i * 4 + 1] = 1.0 + 1.2 * s3;
    dropB[i * 4 + 2] = rx;
    dropB[i * 4 + 3] = rx * (1.8 + 0.9 * s4);
    dropC[i * 2] = s3 * 6.283 + fi;
    dropC[i * 2 + 1] = 0;
  }
  target.rivA = rivA;
  target.rivB = rivB;
  target.dropA = dropA;
  target.dropB = dropB;
  target.dropC = dropC;
}

function wfLaunchNow() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

function wfLaunchClamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wfLaunchRound(v, digits) {
  const p = Math.pow(10, digits);
  return Math.round(v * p) / p;
}

function wfLaunchRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wfLaunchSeedHash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function wfLaunchHexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return [0.5, 0.5, 0.5];
  return [
    parseInt(m[1].slice(0, 2), 16) / 255,
    parseInt(m[1].slice(2, 4), 16) / 255,
    parseInt(m[1].slice(4, 6), 16) / 255,
  ];
}

function wfLaunchMixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function wfLaunchThemeColors(theme) {
  const base = wfLaunchHexToRgb(theme.base);
  const deep = wfLaunchHexToRgb(theme.deep);
  const ink = wfLaunchHexToRgb(theme.ink);
  const accent = wfLaunchHexToRgb(theme.accent);
  const hi = wfLaunchHexToRgb(theme.hi);
  const colTop = wfLaunchMixRgb(wfLaunchMixRgb(deep, ink, 0.35), base, 0.1);
  const colBot = wfLaunchMixRgb(ink, [0, 0, 0], 0.35);
  const warm = theme.name === 'water'
    ? [1.0, 0.384, 0.22]
    : wfLaunchMixRgb([1.0, 0.52, 0.22], accent, 0.35);
  return { colTop, colBot, accent, hi, warm };
}

/**
 * Deterministic column layout.  Narrow columns finish earlier (smaller
 * travel/finish) and wide columns drain slowest, so the sheet tears into
 * uneven fingers at every moment of the drain.
 */
function wfLaunchBuildColumns(width) {
  const W = Math.max(1, width);
  const rng = wfLaunchRng(0x51a7c0de);
  const count = Math.max(26, Math.min(84, Math.round(W / 14)));
  const weights = [];
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const r = rng();
    let w;
    if (r < 0.16) w = 0.34 + rng() * 0.26;
    else if (r > 0.84) w = 1.55 + rng() * 0.75;
    else w = 0.72 + rng() * 0.62;
    weights.push(w);
    sum += w;
  }
  const avg = sum / count;
  let x = 0;
  const cols = [];
  for (let i = 0; i < count; i += 1) {
    const w = (weights[i] / sum) * W;
    const widthNorm = weights[i] / avg;
    const finish = wfLaunchClamp(
      0.50 + 0.17 * widthNorm + (rng() - 0.5) * 0.04,
      0.50,
      0.92
    );
    const delay = Math.min(0.13, rng() * 0.13);
    const dur = Math.max(0.3, finish - delay);
    cols.push({
      index: i,
      left: x,
      width: w,
      widthNorm,
      delay,
      dur,
      finish: delay + dur,
      seed: rng(),
      phase: rng(),
      edgeAmp: 0.7 + rng() * 0.6,
    });
    x += w;
  }
  return cols;
}

function wfLaunchBuildColumnTextures(cols, width) {
  const N = WF_LAUNCH_COL_BINS;
  const a = new Float32Array(N * 4);
  const b = new Float32Array(N * 4);
  let ci = 0;
  for (let i = 0; i < N; i += 1) {
    const px = ((i + 0.5) / N) * width;
    while (ci < cols.length - 1 && px >= cols[ci].left + cols[ci].width) ci += 1;
    const c = cols[ci];
    const local = wfLaunchClamp(((px - c.left) / Math.max(c.width, 0.001)) * 2 - 1, -1, 1);
    a[i * 4] = c.delay;
    a[i * 4 + 1] = c.dur;
    a[i * 4 + 2] = c.seed;
    a[i * 4 + 3] = c.widthNorm;
    b[i * 4] = local;
    b[i * 4 + 1] = c.edgeAmp;
    b[i * 4 + 2] = c.phase;
    b[i * 4 + 3] = c.finish;
  }
  return { a, b };
}

function wfLaunchCompileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('launch: shader allocation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'compile error';
    gl.deleteShader(shader);
    throw new Error(`launch: ${log}`);
  }
  return shader;
}

function wfLaunchInitGL(canvas) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
  } catch (err) {
    gl = null;
  }
  if (!gl) return { ok: false, reason: 'webgl2-unavailable' };
  let program = null;
  try {
    const vs = wfLaunchCompileShader(gl, gl.VERTEX_SHADER, WF_LAUNCH_VERT);
    const fs = wfLaunchCompileShader(gl, gl.FRAGMENT_SHADER, WF_LAUNCH_FRAG);
    program = gl.createProgram();
    if (!program) throw new Error('launch: program allocation failed');
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'link error';
      gl.deleteProgram(program);
      program = null;
      throw new Error(`launch: ${log}`);
    }
  } catch (err) {
    if (program) {
      try {
        gl.deleteProgram(program);
      } catch (e) {}
    }
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch (e) {}
    return { ok: false, reason: 'shader-failed' };
  }
  const loc = {
    uRes: gl.getUniformLocation(program, 'uRes'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uDrain: gl.getUniformLocation(program, 'uDrain'),
    uColA: gl.getUniformLocation(program, 'uColA'),
    uColB: gl.getUniformLocation(program, 'uColB'),
    uRivA: gl.getUniformLocation(program, 'uRivA[0]'),
    uRivB: gl.getUniformLocation(program, 'uRivB[0]'),
    uDropA: gl.getUniformLocation(program, 'uDropA[0]'),
    uDropB: gl.getUniformLocation(program, 'uDropB[0]'),
    uDropC: gl.getUniformLocation(program, 'uDropC[0]'),
    uWakes: gl.getUniformLocation(program, 'uWakes[0]'),
    uWakeCount: gl.getUniformLocation(program, 'uWakeCount'),
    uColTop: gl.getUniformLocation(program, 'uColTop'),
    uColBot: gl.getUniformLocation(program, 'uColBot'),
    uAccent: gl.getUniformLocation(program, 'uAccent'),
    uHi: gl.getUniformLocation(program, 'uHi'),
    uWarm: gl.getUniformLocation(program, 'uWarm'),
  };
  const vao = gl.createVertexArray();
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.BLEND);
  const texA = gl.createTexture();
  const texB = gl.createTexture();
  for (const tex of [texA, texB]) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { ok: true, gl, program, loc, vao, texA, texB };
}

function wfLaunchUploadColumns(session) {
  if (!session.gl || !session.textures) return;
  const gl = session.gl;
  gl.bindTexture(gl.TEXTURE_2D, session.texA);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WF_LAUNCH_COL_BINS, 1, 0, gl.RGBA, gl.FLOAT, session.textures.a);
  gl.bindTexture(gl.TEXTURE_2D, session.texB);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WF_LAUNCH_COL_BINS, 1, 0, gl.RGBA, gl.FLOAT, session.textures.b);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

function wfLaunchReducedMotion() {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (err) {
    return false;
  }
}

function wfLaunchStorageSeen() {
  try {
    return window.localStorage.getItem(WF_LAUNCH_STORAGE_KEY) === '1';
  } catch (err) {
    return false;
  }
}

function wfLaunchStorageMark() {
  try {
    window.localStorage.setItem(WF_LAUNCH_STORAGE_KEY, '1');
  } catch (err) {}
}

function wfLaunchText(value, fallback) {
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function wfLaunchResolveOptions(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const theme = wfResolveTheme(raw.theme);
  const durationRaw = Number(raw.duration);
  const duration = Number.isFinite(durationRaw) && durationRaw > 0
    ? Math.max(WF_LAUNCH_DURATION_MIN, Math.round(durationRaw))
    : WF_LAUNCH_DURATION_DEFAULT;
  const title = typeof raw.title === 'string' && raw.title.length ? raw.title : 'Waterflow UI';
  return {
    title,
    accent: typeof raw.accent === 'string' ? raw.accent : '',
    eyebrow: wfLaunchText(raw.eyebrow, 'WATER AS INTERFACE MATERIAL'),
    text: wfLaunchText(raw.text, 'Press the launch button to fill the pool. The water drains down the screen and the page opens.'),
    buttonLabel: typeof raw.buttonLabel === 'string' && raw.buttonLabel.length ? raw.buttonLabel : 'Tap to launch',
    hint: wfLaunchText(raw.hint, 'ENTER OR SPACE WORKS TOO'),
    note: wfLaunchText(raw.note, 'NO WEBGL? STILL WATER · REDUCED MOTION? THIS SCREEN IS SKIPPED'),
    theme,
    duration,
    once: !!raw.once,
    skip: !!raw.skip,
    focusTarget: raw.focusTarget === undefined ? null : raw.focusTarget,
    onFinish: typeof raw.onFinish === 'function' ? raw.onFinish : null,
  };
}

function wfLaunchOptionsFromElement(el) {
  if (!el || typeof el.getAttribute !== 'function') return {};
  const data = el.dataset || {};
  const has = (name) => el.hasAttribute(name);
  const boolAttr = (name) => {
    if (!has(name)) return undefined;
    const v = String(el.getAttribute(name) || '').trim().toLowerCase();
    return !(v === 'false' || v === '0' || v === 'off' || v === 'no');
  };
  const opts = {};
  if (data.waterLaunchTitle !== undefined) opts.title = data.waterLaunchTitle;
  if (data.waterLaunchAccent !== undefined) opts.accent = data.waterLaunchAccent;
  if (data.waterLaunchEyebrow !== undefined) opts.eyebrow = data.waterLaunchEyebrow;
  if (data.waterLaunchText !== undefined) opts.text = data.waterLaunchText;
  if (data.waterLaunchButton !== undefined) opts.buttonLabel = data.waterLaunchButton;
  if (data.waterLaunchHint !== undefined) opts.hint = data.waterLaunchHint;
  if (data.waterLaunchNote !== undefined) opts.note = data.waterLaunchNote;
  if (data.waterLaunchTheme !== undefined) opts.theme = data.waterLaunchTheme;
  if (data.waterLaunchDuration !== undefined) opts.duration = Number(data.waterLaunchDuration);
  if (data.waterLaunchFocus !== undefined) opts.focusTarget = data.waterLaunchFocus;
  const once = boolAttr('data-water-launch-once');
  if (once !== undefined) opts.once = once;
  const skip = boolAttr('data-water-launch-skip');
  if (skip !== undefined) opts.skip = skip;
  return opts;
}

function wfLaunchMakeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

function wfLaunchFillDots(el, text) {
  const parts = String(text || '').split('·');
  for (let i = 0; i < parts.length; i += 1) {
    if (i > 0) el.appendChild(wfLaunchMakeEl('span', null, '·'));
    if (parts[i]) el.appendChild(document.createTextNode(parts[i]));
  }
}

function wfLaunchRestoreSiblings(session) {
  const list = session.savedSiblings || [];
  for (const item of list) {
    const el = item.el;
    if (!el) continue;
    if (item.hadInert) {
      el.setAttribute('inert', '');
      try {
        el.inert = true;
      } catch (err) {}
    } else {
      el.removeAttribute('inert');
      try {
        el.inert = false;
      } catch (err) {}
    }
    if (item.ariaHidden === null) el.removeAttribute('aria-hidden');
    else el.setAttribute('aria-hidden', item.ariaHidden);
  }
  session.savedSiblings = [];
}

function wfLaunchRestoreFocus(session) {
  if (typeof document === 'undefined') return;
  let target = null;
  const ft = session.opts ? session.opts.focusTarget : null;
  if (ft) {
    if (typeof ft === 'string') {
      try {
        target = document.querySelector(ft);
      } catch (err) {
        target = null;
      }
    } else if (ft && ft.nodeType === 1) {
      target = ft;
    }
  }
  if (!target || !target.isConnected) {
    const prev = session.prevActive;
    if (prev && prev.isConnected && prev !== document.body) target = prev;
  }
  if (!target || !target.isConnected) {
    target = document.querySelector('main, [role="main"]');
  }
  if (!target) return;
  try {
    if (target.tabIndex < 0 && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
  } catch (err) {
    try {
      target.focus();
    } catch (e) {}
  }
}

function wfLaunchNotify(session) {
  if (session.notified) return;
  session.notified = true;
  const detail = {
    reason: session.finishReason,
    theme: session.theme.name,
    duration: session.duration,
    mode: session.mode,
  };
  try {
    if (typeof window !== 'undefined' && typeof window.CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('waterflow:launched', { detail }));
    }
  } catch (err) {}
  if (session.opts.onFinish) {
    try {
      session.opts.onFinish(detail);
    } catch (err) {}
  }
}

function wfLaunchBuildCssLayer(session) {
  const cssEl = session.cssEl;
  if (!cssEl) return;
  while (cssEl.firstChild) cssEl.removeChild(cssEl.firstChild);
  const cols = session.columns || [];
  const W = session.width || 1;
  const H = session.height || 1;
  const D = session.duration || WF_LAUNCH_DURATION_DEFAULT;
  if (!cols.length) return;
  const frag = document.createDocumentFragment();
  for (const c of cols) {
    const strip = document.createElement('span');
    strip.className = 'wf-launch__strip';
    strip.setAttribute('aria-hidden', 'true');
    strip.dataset.col = String(c.index);
    strip.dataset.widthNorm = c.widthNorm.toFixed(3);
    strip.dataset.finish = c.finish.toFixed(3);
    strip.style.left = `${c.left.toFixed(2)}px`;
    strip.style.width = `${(c.width + (c.index === cols.length - 1 ? 0.5 : 0.75)).toFixed(2)}px`;
    strip.style.setProperty('--wf-launch-x', `${c.left.toFixed(2)}px`);
    strip.style.setProperty('--wf-launch-bgx', `${(-c.left).toFixed(2)}px`);
    strip.style.setProperty('--wf-launch-delay', `${Math.round(c.delay * D)}ms`);
    strip.style.setProperty('--wf-launch-dur', `${Math.max(120, Math.round(c.dur * D))}ms`);
    const angle = 180 + (c.phase * 2 - 1) * 6.5;
    const stopA = (47 + (c.seed < 0.5 ? c.seed : 1 - c.seed) * 1.3).toFixed(2);
    const stopB = (53 - (c.phase < 0.5 ? c.phase : 1 - c.phase) * 1.3).toFixed(2);
    const grad = `linear-gradient(${angle.toFixed(1)}deg, transparent 0%, transparent ${stopA}%, rgba(0,0,0,0.45) ${(Number(stopA) + 2).toFixed(2)}%, #000 ${stopB}%, #000 100%)`;
    strip.style.setProperty('-webkit-mask-image', grad);
    strip.style.setProperty('mask-image', grad);
    frag.appendChild(strip);
  }
  for (let i = 0; i < WF_LAUNCH_RIVULETS; i += 1) {
    const fi = i;
    const s1 = wfLaunchSeedHash(fi * 7.13 + 1.7);
    const s2 = wfLaunchSeedHash(fi * 3.71 + 5.2);
    const s3 = wfLaunchSeedHash(fi * 9.29 + 2.3);
    const x = (0.035 + 0.93 * s1) * W;
    const ds = 0.04 + 0.28 * s2;
    const travel = 0.34 + 0.20 * s3;
    const trailEnd = 0.90 + 0.09 * s1;
    const stream = document.createElement('span');
    stream.className = 'wf-launch__stream';
    stream.setAttribute('aria-hidden', 'true');
    stream.style.left = `${x.toFixed(2)}px`;
    stream.style.setProperty('--wf-launch-delay', `${Math.round(ds * D)}ms`);
    stream.style.setProperty('--wf-launch-head-dur', `${Math.round(travel * D)}ms`);
    stream.style.setProperty('--wf-launch-trail-dur', `${Math.max(180, Math.round((trailEnd - ds) * D))}ms`);
    frag.appendChild(stream);
  }
  for (let i = 0; i < WF_LAUNCH_DROPS; i += 1) {
    const fi = i + 37;
    const s1 = wfLaunchSeedHash(fi * 5.31 + 2.4);
    const s2 = wfLaunchSeedHash(fi * 8.17 + 7.9);
    const s3 = wfLaunchSeedHash(fi * 2.73 + 4.1);
    const s4 = wfLaunchSeedHash(fi * 6.41 + 9.6);
    const x = (0.05 + 0.90 * s1) * W;
    const y0 = (0.02 + 0.50 * s4) * H;
    const ds = 0.06 + 0.62 * s2;
    const fd = 0.15 + 0.13 * s3;
    const trailEnd = 0.92 + 0.07 * s1;
    const drop = document.createElement('span');
    drop.className = 'wf-launch__drop';
    drop.setAttribute('aria-hidden', 'true');
    drop.style.left = `${x.toFixed(2)}px`;
    drop.style.top = `${y0.toFixed(2)}px`;
    drop.style.height = `${Math.max(1, H - y0).toFixed(2)}px`;
    drop.style.setProperty('--wf-launch-delay', `${Math.round(ds * D)}ms`);
    drop.style.setProperty('--wf-launch-head-dur', `${Math.round(fd * D)}ms`);
    drop.style.setProperty('--wf-launch-trail-dur', `${Math.max(180, Math.round((trailEnd - ds) * D))}ms`);
    frag.appendChild(drop);
  }
  cssEl.appendChild(frag);
}

function wfLaunchUseCssFallback(session, reason) {
  if (!session.rootEl) return;
  if (session.mode === 'webgl') {
    session.textures = null;
  }
  session.mode = 'css';
  session.modeReason = reason;
  session.rootEl.setAttribute('data-wf-launch-water', 'css');
  wfLaunchBuildCssLayer(session);
}

function wfLaunchResize(session) {
  if (!session.rootEl) return;
  const rect = session.rootEl.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width || (typeof window !== 'undefined' ? window.innerWidth : 1) || 1));
  const h = Math.max(1, Math.round(rect.height || (typeof window !== 'undefined' ? window.innerHeight : 1) || 1));
  let dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, WF_LAUNCH_DPR_CAP);
  if (w * h * dpr * dpr > WF_LAUNCH_PIXEL_BUDGET) dpr = Math.sqrt(WF_LAUNCH_PIXEL_BUDGET / (w * h));
  dpr = Math.max(0.5, dpr);
  const pw = Math.max(1, Math.round(w * dpr));
  const ph = Math.max(1, Math.round(h * dpr));
  const changed = w !== session.width || h !== session.height || dpr !== session.dpr;
  if (session.canvas && (session.canvas.width !== pw || session.canvas.height !== ph)) {
    session.canvas.width = pw;
    session.canvas.height = ph;
  }
  session.width = w;
  session.height = h;
  session.dpr = dpr;
  if (changed || !session.columns.length) {
    session.columns = wfLaunchBuildColumns(w);
    session.textures = wfLaunchBuildColumnTextures(session.columns, w);
    if (session.mode === 'webgl' && session.gl) wfLaunchUploadColumns(session);
    if (session.mode === 'css') wfLaunchBuildCssLayer(session);
  }
}

function wfLaunchDraw(session, drainValue) {
  const gl = session.gl;
  if (!gl || !session.program) return;
  const loc = session.loc;
  const colors = session.colors;
  const bufferW = gl.drawingBufferWidth || 0;
  const bufferH = gl.drawingBufferHeight || 0;
  if (bufferW < 1 || bufferH < 1) return;
  gl.useProgram(session.program);
  gl.bindVertexArray(session.vao);
  // Viewport in the clamped drawing buffer's pixels, not the requested canvas
  // attributes (see WaterRenderer.render: a clamping device would misplace the sheet).
  gl.viewport(0, 0, bufferW, bufferH);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(loc.uRes, session.width || 1, session.height || 1);
  gl.uniform1f(loc.uTime, session.time);
  gl.uniform1f(loc.uDrain, drainValue);
  gl.uniform3f(loc.uColTop, colors.colTop[0], colors.colTop[1], colors.colTop[2]);
  gl.uniform3f(loc.uColBot, colors.colBot[0], colors.colBot[1], colors.colBot[2]);
  gl.uniform3f(loc.uAccent, colors.accent[0], colors.accent[1], colors.accent[2]);
  gl.uniform3f(loc.uHi, colors.hi[0], colors.hi[1], colors.hi[2]);
  gl.uniform3f(loc.uWarm, colors.warm[0], colors.warm[1], colors.warm[2]);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, session.texA);
  gl.uniform1i(loc.uColA, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, session.texB);
  gl.uniform1i(loc.uColB, 1);
  const now = wfLaunchNow() / 1000;
  const data = session.wakeData;
  let count = 0;
  for (let i = 0; i < session.wakes.length && count < WF_LAUNCH_MAX_WAKES; i += 1) {
    const w = session.wakes[i];
    const age = Math.max(0, now - w.born);
    if (age > WF_LAUNCH_WAKE_LIFE) continue;
    data[count * 4] = w.x;
    data[count * 4 + 1] = w.y;
    data[count * 4 + 2] = age;
    data[count * 4 + 3] = w.amp;
    count += 1;
  }
  gl.uniform4fv(loc.uWakes, data);
  gl.uniform1i(loc.uWakeCount, count);
  if (session.rivA) {
    gl.uniform4fv(loc.uRivA, session.rivA);
    gl.uniform4fv(loc.uRivB, session.rivB);
    gl.uniform4fv(loc.uDropA, session.dropA);
    gl.uniform4fv(loc.uDropB, session.dropB);
    gl.uniform2fv(loc.uDropC, session.dropC);
  }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindVertexArray(null);
}

/* The private Button instance mounts its viewport-fixed canvas inside the
   control host.  The host carries a mask and, during the melt, a transform,
   so it is the containing block for fixed descendants: offset the canvas back
   to the viewport origin through CSS vars (consumed by
   `.wf-launch__control .wf-canvas`).  The host box is the spill margin around
   the slot, so the pool and its spill stay inside the masked host and melt
   with it.  The slot itself is never transformed, so its rect is stable. */
function wfLaunchSyncButtonCanvas(session) {
  if (!session || !session.rootEl || !session.slotEl) return;
  const sr = session.slotEl.getBoundingClientRect();
  const x = Math.round((sr.left - SPILL_MARGIN.x) * 100) / 100;
  const y = Math.round((sr.top - SPILL_MARGIN.top) * 100) / 100;
  if (x === session.canvasX && y === session.canvasY) return;
  session.canvasX = x;
  session.canvasY = y;
  session.rootEl.style.setProperty('--wf-launch-canvas-x', `${x}px`);
  session.rootEl.style.setProperty('--wf-launch-canvas-y', `${y}px`);
}

function wfLaunchPruneWakes(session, nowSec) {
  while (session.wakes.length && nowSec - session.wakes[0].born > WF_LAUNCH_WAKE_LIFE) {
    session.wakes.shift();
  }
}

function wfLaunchAddWake(session, clientX, clientY, amp) {
  if (session.destroyed || !session.rootEl) return;
  const rect = session.rootEl.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  const x = wfLaunchClamp(clientX - rect.left, 0, rect.width);
  const y = wfLaunchClamp(clientY - rect.top, 0, rect.height);
  session.wakes.push({ x, y, born: wfLaunchNow() / 1000, amp });
  while (session.wakes.length > WF_LAUNCH_MAX_WAKES) session.wakes.shift();
}

function wfLaunchFrame(session) {
  if (session.destroyed) return;
  session.raf = 0;
  if (session.state === 'done' || session.state === 'skipped' || session.state === 'destroyed') {
    session.running = false;
    return;
  }
  const nowMs = wfLaunchNow();
  if (!session.startNow) session.startNow = nowMs;
  session.time = Math.max(0, (nowMs - session.startNow) / 1000);
  session.steps += 1;
  if (session.rootEl && session.width
    && (Math.abs(session.rootEl.clientWidth - session.width) > 1
      || Math.abs(session.rootEl.clientHeight - session.height) > 1)) {
    wfLaunchResize(session);
  }
  wfLaunchSyncButtonCanvas(session);
  wfLaunchPruneWakes(session, nowMs / 1000);
  if (session.state === 'draining') {
    const elapsed = nowMs - session.drainStart;
    session.drainProgress = wfLaunchClamp(elapsed / session.duration, 0, 1);
    if (elapsed >= session.duration) {
      wfLaunchFinish(session, 'done');
      return;
    }
  }
  if (session.mode === 'webgl' && session.gl && !session.glLost) {
    wfLaunchDraw(session, session.state === 'draining' ? session.drainProgress : -1);
  }
  session.running = true;
  session.raf = window.requestAnimationFrame(() => wfLaunchFrame(session));
}

function wfLaunchTeardown(session, restoreFocus) {
  if (session.fillTimer) {
    window.clearTimeout(session.fillTimer);
    session.fillTimer = 0;
  }
  if (session.drainTimer) {
    window.clearTimeout(session.drainTimer);
    session.drainTimer = 0;
  }
  if (session.raf) {
    window.cancelAnimationFrame(session.raf);
    session.raf = 0;
  }
  session.running = false;
  const offs = session.offs || [];
  for (const [target, type, fn, opts] of offs) {
    try {
      target.removeEventListener(type, fn, opts);
    } catch (err) {}
  }
  session.offs = [];
  if (session.observer) {
    try {
      session.observer.disconnect();
    } catch (err) {}
    session.observer = null;
  }
  if (session.gl) {
    try {
      if (session.texA) session.gl.deleteTexture(session.texA);
      if (session.texB) session.gl.deleteTexture(session.texB);
      if (session.program) session.gl.deleteProgram(session.program);
      if (session.vao) session.gl.deleteVertexArray(session.vao);
    } catch (err) {}
  }
  session.gl = null;
  session.program = null;
  session.loc = null;
  session.vao = null;
  session.texA = null;
  session.texB = null;
  session.textures = null;
  // The Button component lives inside the overlay: destroy its private
  // Waterflow instance first so its canvas, pool wrapper, listeners and
  // observers are removed before the overlay element leaves the DOM.
  if (session.instance) {
    try {
      session.instance.destroy();
    } catch (err) {}
    session.instance = null;
  }
  if (session.rootEl && session.rootEl.parentNode) {
    session.rootEl.parentNode.removeChild(session.rootEl);
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('wf-launch-open');
  }
  wfLaunchRestoreSiblings(session);
  wfLaunchRestoreFocus(session);
  session.rootEl = null;
  session.stageEl = null;
  session.canvas = null;
  session.cssEl = null;
  session.button = null;
  if (session.controller) session.controller.element = null;
  if (wfLaunchActive === session) wfLaunchActive = null;
  session.wakes.length = 0;
}

function wfLaunchFinish(session, reason) {
  if (session.destroyed) return;
  if (session.state === 'done' || session.state === 'skipped' || session.state === 'destroyed') return;
  session.state = reason === 'done' ? 'done' : 'skipped';
  session.finishReason = reason;
  wfLaunchTeardown(session, true);
  wfLaunchNotify(session);
}

function wfLaunchSkip(session) {
  if (session.state === 'done' || session.state === 'skipped' || session.state === 'destroyed') return;
  wfLaunchFinish(session, 'skipped');
}

function wfLaunchDestroy(session) {
  if (session.destroyed) return;
  const wasFinished = session.state === 'done' || session.state === 'skipped';
  session.destroyed = true;
  session.finishReason = null;
  session.state = 'destroyed';
  if (!wasFinished) wfLaunchTeardown(session, true);
  else if (wfLaunchActive === session) wfLaunchActive = null;
}

function wfLaunchBeginFill(session) {
  if (session.destroyed || session.state !== 'ready' || !session.rootEl) return;
  session.state = 'filling';
  session.rootEl.setAttribute('data-wf-launch-state', 'filling');
  session.fillStart = wfLaunchNow();
  if (session.mode === 'webgl' && session.button && session.rootEl) {
    const br = session.button.getBoundingClientRect();
    wfLaunchAddWake(session, br.left + br.width / 2, br.top + br.height / 2, 1.15);
  }
}

function wfLaunchBeginDrain(session) {
  if (session.destroyed || session.state !== 'filling' || !session.rootEl) return;
  session.state = 'draining';
  session.rootEl.setAttribute('data-wf-launch-state', 'draining');
  session.drainStart = wfLaunchNow();
  session.drainProgress = 0;
  session.drainTimer = window.setTimeout(() => wfLaunchFinish(session, 'done'), session.duration + 30);
}

function wfLaunchButtonDebug(session) {
  if (!session || !session.instance) return null;
  try {
    const d = session.instance.debug();
    const pool = d.pools && d.pools.button ? d.pools.button : null;
    return {
      library: true,
      kind: 'button',
      instanceId: d.id,
      mode: d.mode,
      modeReason: d.reason,
      state: d.buttonState,
      label: d.buttonLabel,
      progress: d.buttonProgress,
      focused: !!(session.button && typeof document !== 'undefined' && document.activeElement === session.button),
      canvas: d.renderer ? d.renderer.canvas : null,
      pool: pool
        ? {
            fill: pool.fill,
            spillTime: pool.spillTime,
            energy: pool.energy,
            still: pool.still,
            theme: pool.theme,
            themeBase: pool.themeBase,
          }
        : null,
    };
  } catch (err) {
    return null;
  }
}

function wfLaunchDebug(session) {
  const nowMs = wfLaunchNow();
  let progress = 0;
  if (session.state === 'draining') progress = wfLaunchClamp((nowMs - session.drainStart) / session.duration, 0, 1);
  else if (session.state === 'done') progress = 1;
  const cols = session.columns || [];
  let cleared = 0;
  for (const c of cols) {
    if (session.state === 'done' || progress >= c.finish) cleared += 1;
  }
  const nowSec = nowMs / 1000;
  const live = session.destroyed || !session.wakes ? [] : session.wakes.filter((w) => nowSec - w.born <= WF_LAUNCH_WAKE_LIFE);
  let energy = 0;
  for (const w of live) energy += w.amp * Math.exp(-(nowSec - w.born) * 1.3);
  energy = Math.min(1, energy);
  return {
    state: session.state,
    finishReason: session.finishReason,
    mode: session.mode,
    modeReason: session.modeReason,
    destroyed: session.destroyed,
    running: !!session.running && !session.destroyed,
    steps: session.steps,
    time: wfLaunchRound(session.time, 3),
    drainProgress: wfLaunchRound(progress, 4),
    duration: session.duration,
    fillMs: WF_LAUNCH_FILL_MS,
    spillHoldMs: session.spillHoldMs,
    theme: session.theme.name,
    themeBase: session.theme.base,
    columns: cols.map((c) => ({
      left: wfLaunchRound(c.left, 2),
      width: wfLaunchRound(c.width, 2),
      delay: wfLaunchRound(c.delay, 3),
      dur: wfLaunchRound(c.dur, 3),
      finish: wfLaunchRound(c.finish, 3),
      widthNorm: wfLaunchRound(c.widthNorm, 3),
    })),
    columnCount: cols.length,
    clearedColumns: cleared,
    remainingColumns: cols.length - cleared,
    rivulets: WF_LAUNCH_RIVULETS,
    drops: WF_LAUNCH_DROPS,
    wakes: live.length,
    energy: wfLaunchRound(energy, 6),
    still: live.length === 0,
    width: session.width,
    height: session.height,
    dpr: wfLaunchRound(session.dpr, 3),
    canvasSize: session.canvas ? [session.canvas.width, session.canvas.height] : null,
    button: wfLaunchButtonDebug(session),
    buttonInstanceError: session.buttonInstanceError || null,
    buttonFocused: !!(session.button && typeof document !== 'undefined' && document.activeElement === session.button),
    htmlOpen: typeof document !== 'undefined' && document.documentElement.classList.contains('wf-launch-open'),
  };
}

function wfLaunchStart(options) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    throw new Error('Waterflow.launch requires a browser DOM (document is not available in this environment)');
  }
  const opts = wfLaunchResolveOptions(options);
  const theme = opts.theme;
  const session = {
    opts,
    theme,
    state: 'ready',
    finishReason: null,
    mode: 'none',
    modeReason: null,
    destroyed: false,
    running: false,
    notified: false,
    steps: 0,
    startNow: 0,
    fillStart: 0,
    drainStart: 0,
    drainProgress: 0,
    duration: opts.duration,
    spillHoldMs: 0,
    fillTimer: 0,
    drainTimer: 0,
    raf: 0,
    rootEl: null,
    stageEl: null,
    slotEl: null,
    controlEl: null,
    canvasX: null,
    canvasY: null,
    canvas: null,
    cssEl: null,
    button: null,
    instance: null,
    buttonInstanceError: null,
    gl: null,
    program: null,
    loc: null,
    vao: null,
    texA: null,
    texB: null,
    glLost: false,
    columns: [],
    textures: null,
    width: 0,
    height: 0,
    dpr: 1,
    colors: wfLaunchThemeColors(theme),
    offs: [],
    observer: null,
    savedSiblings: [],
    prevActive: null,
    wakes: [],
    wakeData: new Float32Array(WF_LAUNCH_MAX_WAKES * 4),
    rivA: null,
    rivB: null,
    dropA: null,
    dropB: null,
    dropC: null,
    pointer: { down: false, id: null, lastX: 0, lastY: 0, hoverX: 0, hoverY: 0, hoverOn: false },
    controller: null,
  };
  const controller = {
    element: null,
    skip() {
      wfLaunchSkip(session);
    },
    destroy() {
      wfLaunchDestroy(session);
    },
    debug() {
      return wfLaunchDebug(session);
    },
  };
  session.controller = controller;
  wfLaunchBuildStreams(session);

  // Keep the button host intact while the library Button shows its spill
  // (droplets, streams, "Spilled!") before the host melts with the rest of the
  // screen.  The drain and every other melt keep their schedule; the hold is
  // capped at 500 ms and scaled down on short durations so hold + melt still
  // end inside 94% of the drain (default: 500 + 2508 = 3008 ms of 3300 ms).
  const meltButtonMs = Math.round(opts.duration * 0.76);
  const spillHoldMs = Math.min(
    WF_LAUNCH_SPILL_HOLD_MS,
    Math.max(0, Math.round((opts.duration - meltButtonMs) * 0.75))
  );
  session.spillHoldMs = spillHoldMs;

  let skipReason = null;
  if (opts.skip) skipReason = 'skipped';
  else if (wfLaunchReducedMotion()) skipReason = 'reduced-motion';
  else if (opts.once && wfLaunchStorageSeen()) skipReason = 'once';
  if (skipReason) {
    session.state = 'skipped';
    session.finishReason = skipReason;
    session.mode = 'none';
    window.setTimeout(() => wfLaunchNotify(session), 0);
    return controller;
  }

  if (wfLaunchActive && wfLaunchActive !== session) {
    try {
      wfLaunchDestroy(wfLaunchActive);
    } catch (err) {}
  }
  wfLaunchActive = session;

  const uid = `wf-launch-${++wfLaunchSeq}`;
  const titleId = `${uid}-title`;
  const copyId = `${uid}-copy`;
  const rootEl = document.createElement('div');
  rootEl.className = 'wf-launch';
  rootEl.setAttribute('data-wf-launch', '');
  rootEl.setAttribute('data-wf-launch-state', 'ready');
  rootEl.setAttribute('role', 'dialog');
  rootEl.setAttribute('aria-modal', 'true');
  rootEl.setAttribute('aria-labelledby', titleId);
  rootEl.setAttribute('aria-describedby', copyId);
  rootEl.setAttribute('data-water-ui', '');
  rootEl.setAttribute('data-water-no-capture', '');
  const vars = wfThemeCssVars(theme);
  for (const key of Object.keys(vars)) rootEl.style.setProperty(key, vars[key]);
  rootEl.style.setProperty('--wf-launch-drain-ms', `${opts.duration}ms`);
  // The library Button pool renders its fill/spill inside the control host;
  // keep the host's spill margins in sync with the renderer's constants so
  // droplets are never clipped by the host box.
  rootEl.style.setProperty('--wf-launch-spill-x', `${SPILL_MARGIN.x}px`);
  rootEl.style.setProperty('--wf-launch-spill-top', `${SPILL_MARGIN.top}px`);
  rootEl.style.setProperty('--wf-launch-spill-bottom', `${SPILL_MARGIN.bottom}px`);
  rootEl.style.setProperty('--wf-launch-melt-title', `${Math.round(opts.duration * 0.86)}ms`);
  rootEl.style.setProperty('--wf-launch-melt-copy', `${Math.round(opts.duration * 0.68)}ms`);
  rootEl.style.setProperty('--wf-launch-melt-button', `${meltButtonMs}ms`);
  rootEl.style.setProperty('--wf-launch-spill-hold', `${spillHoldMs}ms`);
  rootEl.style.setProperty('--wf-launch-melt-small', `${Math.round(opts.duration * 0.56)}ms`);

  const stageEl = wfLaunchMakeEl('div', 'wf-launch__stage');
  const canvas = document.createElement('canvas');
  canvas.className = 'wf-launch__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const cssEl = wfLaunchMakeEl('div', 'wf-launch__css');
  cssEl.setAttribute('aria-hidden', 'true');
  const sunEl = wfLaunchMakeEl('div', 'wf-launch__sun');
  sunEl.setAttribute('aria-hidden', 'true');
  // Brand mark: decorative, themed through --wf-w-* (set on rootEl above).
  const markEl = wfLaunchMakeEl('div', 'wf-launch__mark');
  markEl.setAttribute('aria-hidden', 'true');
  markEl.innerHTML = WF_LAUNCH_MARK_SVG;
  const eyebrowEl = wfLaunchMakeEl('p', 'wf-launch__eyebrow');
  eyebrowEl.setAttribute('aria-hidden', 'true');
  if (opts.eyebrow) wfLaunchFillDots(eyebrowEl, opts.eyebrow);
  else eyebrowEl.hidden = true;
  const titleEl = wfLaunchMakeEl('p', 'wf-launch__title');
  titleEl.id = titleId;
  const titleMain = wfLaunchMakeEl('span', 'wf-launch__title-main', opts.title);
  titleEl.appendChild(titleMain);
  if (opts.accent) titleEl.appendChild(wfLaunchMakeEl('span', 'wf-launch__title-accent', opts.accent));
  // Plain-text twin for the constant-blur melt ghost (CSS ::after content).
  titleEl.setAttribute('data-wf-melt', titleEl.textContent || opts.title);
  const copyEl = wfLaunchMakeEl('p', 'wf-launch__copy', opts.text);
  copyEl.id = copyId;
  if (opts.text) copyEl.setAttribute('data-wf-melt', opts.text);
  if (!opts.text) copyEl.hidden = true;
  const bandEl = wfLaunchMakeEl('div', 'wf-launch__band');
  bandEl.setAttribute('aria-hidden', 'true');
  // The launch control is the library's own Button component: a real
  // <button data-water> that a private WaterflowInstance wraps in its pool,
  // adds the labels and announcer to, and drives with the same fill/spill,
  // wake/ripple and CSS fallback as every other button in the library.
  const slotEl = wfLaunchMakeEl('div', 'wf-launch__slot');
  const controlEl = wfLaunchMakeEl('div', 'wf-launch__control');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wf-launch__button';
  button.setAttribute('data-water', '');
  const buttonLabel = wfLaunchMakeEl('span', 'wf-button__label', opts.buttonLabel);
  buttonLabel.setAttribute('data-water-label', '');
  button.appendChild(buttonLabel);
  controlEl.appendChild(button);
  slotEl.appendChild(bandEl);
  slotEl.appendChild(controlEl);
  const hintEl = wfLaunchMakeEl('p', 'wf-launch__hint');
  hintEl.setAttribute('aria-hidden', 'true');
  if (opts.hint) wfLaunchFillDots(hintEl, opts.hint);
  else hintEl.hidden = true;
  const noteEl = wfLaunchMakeEl('p', 'wf-launch__note');
  noteEl.setAttribute('aria-hidden', 'true');
  if (opts.note) wfLaunchFillDots(noteEl, opts.note);
  else noteEl.hidden = true;
  const waveEl = wfLaunchMakeEl('div', 'wf-launch__wave');
  waveEl.setAttribute('aria-hidden', 'true');

  stageEl.appendChild(canvas);
  stageEl.appendChild(cssEl);
  stageEl.appendChild(sunEl);
  stageEl.appendChild(waveEl);
  stageEl.appendChild(markEl);
  stageEl.appendChild(eyebrowEl);
  stageEl.appendChild(titleEl);
  stageEl.appendChild(copyEl);
  stageEl.appendChild(slotEl);
  stageEl.appendChild(hintEl);
  stageEl.appendChild(noteEl);
  rootEl.appendChild(stageEl);

  session.rootEl = rootEl;
  session.stageEl = stageEl;
  session.slotEl = slotEl;
  session.controlEl = controlEl;
  session.canvas = canvas;
  session.cssEl = cssEl;
  session.button = button;
  controller.element = rootEl;
  session.prevActive = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;

  document.documentElement.classList.add('wf-launch-open');
  document.body.appendChild(rootEl);
  for (const node of Array.from(document.body.children)) {
    if (node === rootEl) continue;
    if (node.nodeType !== 1) continue;
    session.savedSiblings.push({
      el: node,
      hadInert: node.hasAttribute('inert') || node.inert === true,
      ariaHidden: node.getAttribute('aria-hidden'),
    });
    try {
      node.inert = true;
    } catch (err) {}
    node.setAttribute('inert', '');
    node.setAttribute('aria-hidden', 'true');
  }
  if (opts.once) wfLaunchStorageMark();

  const glTry = wfLaunchInitGL(canvas);
  if (glTry.ok) {
    session.gl = glTry.gl;
    session.program = glTry.program;
    session.loc = glTry.loc;
    session.vao = glTry.vao;
    session.texA = glTry.texA;
    session.texB = glTry.texB;
    session.mode = 'webgl';
    session.modeReason = null;
    rootEl.setAttribute('data-wf-launch-water', 'webgl');
  } else {
    wfLaunchUseCssFallback(session, glTry.reason);
  }
  wfLaunchResize(session);
  wfLaunchSyncButtonCanvas(session);
  if (session.mode === 'webgl' && session.gl) {
    wfLaunchDraw(session, -1);
  }

  // Mount the library Button component around the launch button.  This is a
  // private WaterflowInstance: it is not registered with getInstances() and
  // launch() never requires the page to call init().  Its state machine owns
  // the fill (labels "Filling N%", loading aria, announcer) and the spill
  // ("Spilled!"), and emits bubbling waterflow:state events that drive the
  // launch phases.
  try {
    session.instance = new WaterflowInstance({
      root: controlEl,
      selector: '[data-water]',
      theme,
      loadingMs: WF_LAUNCH_FILL_MS,
      successMs: opts.duration + 120,
      labels: { loading: 'Filling {percent}%', success: 'Spilled!' },
      announcements: { loading: 'Filling the launch pool.', success: 'Opening the page.' },
    });
  } catch (err) {
    session.instance = null;
    session.buttonInstanceError = String((err && err.message) || err);
  }
  let hasButtonControl = false;
  try {
    hasButtonControl = !!(session.instance && session.instance.elements && session.instance.elements.length > 0);
  } catch (err) {
    hasButtonControl = false;
  }
  if (session.instance && !hasButtonControl) {
    try {
      session.instance.destroy();
    } catch (err) {}
    session.instance = null;
    if (!session.buttonInstanceError) session.buttonInstanceError = 'control-not-mounted';
  }

  // Events: pointer wakes, resize, focus trap, component state, context loss.
  const onPointerDown = (event) => {
    if (session.destroyed) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const inside = session.rootEl && (event.target === session.rootEl
      || (session.rootEl.contains && session.rootEl.contains(event.target)));
    if (!inside) {
      const rect = session.rootEl ? session.rootEl.getBoundingClientRect() : null;
      if (!rect || event.clientX < rect.left - 1 || event.clientX > rect.right + 1
        || event.clientY < rect.top - 1 || event.clientY > rect.bottom + 1) return;
    }
    session.pointer.down = true;
    session.pointer.id = event.pointerId;
    session.pointer.lastX = event.clientX;
    session.pointer.lastY = event.clientY;
    wfLaunchAddWake(session, event.clientX, event.clientY, 1.0);
  };
  const onPointerMove = (event) => {
    if (session.destroyed || !session.rootEl) return;
    const rect = session.rootEl.getBoundingClientRect();
    const inside = event.clientX >= rect.left - 1 && event.clientX <= rect.right + 1
      && event.clientY >= rect.top - 1 && event.clientY <= rect.bottom + 1;
    const ptr = session.pointer;
    if (ptr.down && event.pointerId === ptr.id) {
      const dx = event.clientX - ptr.lastX;
      const dy = event.clientY - ptr.lastY;
      if (dx * dx + dy * dy >= 14 * 14) {
        ptr.lastX = event.clientX;
        ptr.lastY = event.clientY;
        wfLaunchAddWake(session, event.clientX, event.clientY, 0.72);
      }
      return;
    }
    if (event.pointerType === 'mouse' && event.buttons === 0 && inside) {
      const dx = event.clientX - (ptr.hoverOn ? ptr.hoverX : event.clientX);
      const dy = event.clientY - (ptr.hoverOn ? ptr.hoverY : event.clientY);
      if (!ptr.hoverOn || dx * dx + dy * dy >= 26 * 26) {
        ptr.hoverOn = true;
        ptr.hoverX = event.clientX;
        ptr.hoverY = event.clientY;
        wfLaunchAddWake(session, event.clientX, event.clientY, 0.34);
      }
    }
  };
  const onPointerEnd = (event) => {
    if (session.pointer.down && event.pointerId === session.pointer.id) {
      session.pointer.down = false;
      session.pointer.id = null;
    }
  };
  const onPointerLeave = () => {
    session.pointer.hoverOn = false;
    if (session.pointer.down && session.pointer.id === null) session.pointer.down = false;
  };
  const onResize = () => wfLaunchResize(session);
  const onKeyDown = (event) => {
    if (session.destroyed) return;
    if (event.key === 'Escape' || event.key === 'Esc') {
      if (session.state === 'ready' || session.state === 'filling' || session.state === 'draining') {
        event.preventDefault();
        wfLaunchSkip(session);
      }
      return;
    }
    if (event.key !== 'Tab') return;
    if ((session.state === 'ready' || session.state === 'filling' || session.state === 'draining') && session.button) {
      event.preventDefault();
      try {
        session.button.focus({ preventScroll: true });
      } catch (err) {}
    }
  };
  // Keep focus on the only control: a tap on the water backdrop must not drop
  // focus to <body>, or the next Enter/Space would no longer reach the button.
  const onButtonBlur = () => {
    if (session.destroyed) return;
    const active0 = session.state === 'ready' || session.state === 'filling' || session.state === 'draining';
    if (!active0 || !session.button) return;
    window.setTimeout(() => {
      if (session.destroyed || !session.button) return;
      if (!(session.state === 'ready' || session.state === 'filling' || session.state === 'draining')) return;
      const active = document.activeElement;
      if (active && active !== document.body && session.rootEl
        && session.rootEl.contains && session.rootEl.contains(active)) return;
      try {
        session.button.focus({ preventScroll: true });
      } catch (err) {}
    }, 0);
  };
  const onContextLost = (event) => {
    if (event && event.preventDefault) event.preventDefault();
    session.glLost = true;
    wfLaunchUseCssFallback(session, 'context-lost');
  };
  // The Button component drives the launch: loading fills the pool, success
  // (after loadingMs) spills and starts the full-screen drain.
  const onWaterState = (event) => {
    if (session.destroyed) return;
    const detail = event && event.detail;
    if (!detail) return;
    if (detail.state === 'loading') wfLaunchBeginFill(session);
    else if (detail.state === 'success') wfLaunchBeginDrain(session);
  };
  // Only if the component could not be constructed: a plain click still
  // runs the fill/drain sequence so the launch is never stuck.
  const onFallbackClick = () => {
    if (session.destroyed || session.state !== 'ready') return;
    wfLaunchBeginFill(session);
    if (session.fillTimer) window.clearTimeout(session.fillTimer);
    session.fillTimer = window.setTimeout(() => {
      session.fillTimer = 0;
      wfLaunchBeginDrain(session);
    }, WF_LAUNCH_FILL_MS);
  };

  window.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
  window.addEventListener('pointerup', onPointerEnd, true);
  window.addEventListener('pointercancel', onPointerEnd, true);
  window.addEventListener('pointerleave', onPointerLeave, true);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('keydown', onKeyDown, true);
  if (hasButtonControl) button.addEventListener('waterflow:state', onWaterState);
  else button.addEventListener('click', onFallbackClick);
  button.addEventListener('blur', onButtonBlur);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  session.offs.push(
    [window, 'pointerdown', onPointerDown, true],
    [window, 'pointermove', onPointerMove, true],
    [window, 'pointerup', onPointerEnd, true],
    [window, 'pointercancel', onPointerEnd, true],
    [window, 'pointerleave', onPointerLeave, true],
    [window, 'resize', onResize, undefined],
    [window, 'keydown', onKeyDown, true],
    [button, 'blur', onButtonBlur, undefined],
    [canvas, 'webglcontextlost', onContextLost, false]
  );
  if (hasButtonControl) session.offs.push([button, 'waterflow:state', onWaterState, undefined]);
  else session.offs.push([button, 'click', onFallbackClick, undefined]);
  if (typeof ResizeObserver === 'function') {
    try {
      session.observer = new ResizeObserver(() => wfLaunchResize(session));
      session.observer.observe(rootEl);
    } catch (err) {
      session.observer = null;
    }
  }

  try {
    button.focus({ preventScroll: true });
  } catch (err) {}
  session.startNow = wfLaunchNow();
  session.raf = window.requestAnimationFrame(() => wfLaunchFrame(session));
  return controller;
}

function wfLaunchAutoMount() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (wfLaunchActive) return;
  const el = document.querySelector('[data-water-launch]');
  if (!el) return;
  try {
    wfLaunchStart(wfLaunchOptionsFromElement(el));
  } catch (err) {
    window.setTimeout(() => {
      throw err;
    }, 0);
  }
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let wfLaunchAutoRan = false;
  const wfLaunchRunAuto = () => {
    if (wfLaunchAutoRan) return;
    wfLaunchAutoRan = true;
    wfLaunchAutoMount();
  };
  if (document.readyState === 'complete') {
    window.setTimeout(wfLaunchRunAuto, 0);
  } else {
    document.addEventListener('DOMContentLoaded', wfLaunchRunAuto, { once: true });
    window.setTimeout(wfLaunchRunAuto, 100);
  }
}
