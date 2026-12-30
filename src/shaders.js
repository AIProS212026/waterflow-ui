/**
 * GLSL ES 3.00 shaders for the shared Waterflow WebGL2 canvas.
 *
 * The canvas is a viewport-sized fixed layer, so QUAD_VERT draws a quad in
 * viewport CSS pixels and hands the fragment shader both the pool-relative
 * position (vRel) and the viewport position (vPage).  The fragment shaders
 * map vPage through uWindowOrigin/uWindowSize into the captured backdrop
 * window texture, so the refracted pixels are the page's own content.
 */

export const QUAD_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aCorner;

uniform vec2 uCanvasSize; // viewport size in CSS px
uniform vec2 uCenter;     // pool centre in viewport CSS px (canvas aligned to viewport)
uniform vec2 uQuadMin;    // top-left of drawn quad, relative to pool centre
uniform vec2 uQuadSize;   // size of drawn quad in CSS px

out vec2 vRel;            // CSS px relative to the pool centre (y down)
out vec2 vPage;           // CSS px in the canvas / viewport (y down)

void main() {
  vec2 rel = uQuadMin + aCorner * uQuadSize;
  vec2 page = uCenter + rel;
  vec2 clip = (page / uCanvasSize) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vRel = rel;
  vPage = page;
}
`;

const COMMON = `
const float PI = 3.14159265;

float sdCapsule(vec2 p, vec2 halfSize) {
  // Pill = points within radius r of the horizontal segment [-hx, hx] on y=0.
  float r = halfSize.y;
  float hx = max(halfSize.x - r, 0.0);
  vec2 q = vec2(max(abs(p.x) - hx, 0.0), p.y);
  return length(q) - r;
}

float sdRoundBox(vec2 p, vec2 halfSize, float radius) {
  // Rounded rectangle (used by the Select option list); radius is clamped to
  // the shorter half side so small pools stay valid.
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Warped sine networks → thin bright caustic veins under the surface.
float causticPattern(vec2 p, float t) {
  vec2 q = p;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    q = vec2(
      p.x + 0.38 * sin(q.y * 1.7 + t * 0.55 + fi * 0.9) + 0.16 * cos(q.y * 3.1 - q.x * 0.7 + fi),
      p.y + 0.34 * cos(q.x * 1.5 - t * 0.45 + fi * 0.7) + 0.14 * sin(q.x * 2.9 + q.y * 0.9 + fi * 0.4)
    );
  }
  float r1 = abs(sin(q.x * 2.6 + sin(q.y * 2.2 + t * 0.3) * 1.3 + t * 0.2));
  float r2 = abs(sin(q.y * 2.9 + cos(q.x * 2.4 - t * 0.35) * 1.25 - t * 0.25));
  float v1 = pow(max(0.0, 1.0 - r1), 14.0);
  float v2 = pow(max(0.0, 1.0 - r2), 14.0);
  float net = pow(max(0.0, 1.0 - abs(r1 * r2)), 10.0);
  return clamp(max(v1, v2) * 0.55 + net * 0.72, 0.0, 1.4);
}
`;

export const POOL_FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;

in vec2 vRel;
in vec2 vPage;
out vec4 outColor;

uniform sampler2D uBackdrop;
uniform sampler2D uHeight;
uniform vec2 uCanvasSize;
uniform vec2 uWindowOrigin;  // window top-left in canvas CSS px (root origin + window offset)
uniform vec2 uWindowSize;    // captured window size in CSS px
uniform vec2 uPoolSize;
uniform vec2 uGrid;
uniform int uKind;          // 0 button, 1 slider, 2 switch, 3 tabs, 4 progress, 5 toast, 6 field, 7 disclosure, 8 radios, 9 meter, 10 checkbox, 11 select, 12 toggle, 13 select menu, 14 textarea, 15 menu, 16 dialog, 17 tooltip, 18 badge, 19 card, 20 table, 21 combobox, 22 number, 23 code, 24 search, 25 date, 26 time, 27 color, 28 filedrop, 29 range, 30 rating, 31 tag, 32 password, 33 calendar, 34 breadcrumb, 35 pagination, 36 stepper, 37 tree, 38 bottomtabs, 39 commandpalette, 40 toc, 41 notifications, 42 drawer, 43 popover, 44 alert, 45 skeleton, 46 spinner, 47 empty, 48 avatar, 49 progressring, 50 datagrid, 51 accordion, 52 list, 53 timeline, 54 stat, 55 sparkline, 56 codeblock, 57 carousel, 58 imagezoom, 59 divider, 60 scrollarea, 61 split, 62 backtotop, 63 sticky, 64 wave, 65 gauge, 66 bubbles, 67 driptooltip, 68 fountainmenu, 69 streamlist, 70 puddledialog, 71 frozen, 72 rain, 73 tidechart
uniform float uTime;        // advances only while this pool is active
uniform float uFlowPhase;   // slider current advection (radians-ish)
uniform float uCurrent;     // 0..1 recent interaction strength
uniform float uFill;        // 0..1 vessel fill (button, switch, progress, toast, field, disclosure, radios, meter, checkbox, select, toggle, select menu)
uniform float uEnergy;      // 0..1 wave energy hint
uniform float uDpr;
uniform float uFocus;       // 0..1 active lens centre x (tabs, radios, toggle, field caret, select chevron; select menu active row x; textarea/table row bands use y)
uniform float uFocusY;      // 0..1 active lens centre y from the top (textarea caret line, table row, row portals); 0.5 neutral
uniform float uIndeterminate;// 1 while a progress bar has no known value
uniform float uZone;        // 0 optimum, 1 suboptimum, 2 poor (meter)
uniform vec2 uRange;        // 0..1 thumb positions of the dual-thumb range (lo, hi)
uniform float uAlpha;       // 0..1 pool presence (toast hides by fading)
uniform vec3 uTint;         // depth multiply tint (0..1 RGB, from the active theme)
uniform vec3 uDeep;         // deep-water mix colour
uniform vec3 uBase;         // theme base colour (progress fill gradient)
uniform vec3 uMid;          // theme mid colour (progress fill gradient front)
uniform vec3 uHi;           // caustic / ribbon / waterline / rim highlight colour
uniform vec3 uHover;        // xy: pointer in pool uv (0..1), z: hover 0..1 (every hoverable pool)
uniform float uWave;        // 1 while the height field is active, 0 when it is at rest (all zeros)

${COMMON}

vec3 hiMix(float t) { return mix(uHi, vec3(1.0), clamp(t, 0.0, 1.0)); }
vec3 hiSoft() { return uHi * vec3(0.933, 1.0, 0.99); }
vec3 hiCaustic() { return uHi * vec3(0.87, 1.0, 0.97); }

float shapeRadius(vec2 halfP) {
  if (uKind == 48 || uKind == 49 || uKind == 62) return min(halfP.x, halfP.y);
  if (uKind == 13 || uKind == 28) return min(24.0, min(halfP.x, halfP.y));
  if (uKind == 14 || uKind == 19) return min(26.0, min(halfP.x, halfP.y));
  if (uKind == 20) return min(24.0, min(halfP.x, halfP.y));
  if (uKind == 31 || uKind == 33 || uKind == 34 || uKind == 37) return min(24.0, min(halfP.x, halfP.y));
  if (uKind == 47 || uKind == 50 || uKind == 51 || uKind == 52 || uKind == 53 || uKind == 54 || uKind == 55 || uKind == 56 || uKind == 57 || uKind == 58 || uKind == 59 || uKind == 60 || uKind == 61 || uKind == 63 || uKind == 64 || uKind == 65 || uKind == 66 || uKind == 69 || uKind == 72 || uKind == 73) return min(24.0, min(halfP.x, halfP.y));
  if (uKind == 40 || uKind == 44 || uKind == 45) return min(24.0, min(halfP.x, halfP.y));
  return halfP.y;
}

float sdPoolShape(vec2 p, vec2 halfP) {
  if (uKind == 48 || uKind == 49 || uKind == 62) {
    return length(p) - min(halfP.x, halfP.y);
  }
  if (uKind == 13 || uKind == 14 || uKind == 19 || uKind == 20 || uKind == 28 || uKind == 31 || uKind == 33 || uKind == 34 || uKind == 37 || uKind == 40 || uKind == 44 || uKind == 45 || uKind == 47 || uKind == 50 || uKind == 51 || uKind == 52 || uKind == 53 || uKind == 54 || uKind == 55 || uKind == 56 || uKind == 57 || uKind == 58 || uKind == 59 || uKind == 60 || uKind == 61 || uKind == 63 || uKind == 64 || uKind == 65 || uKind == 66 || uKind == 69 || uKind == 72 || uKind == 73) {
    return sdRoundBox(p, halfP, shapeRadius(halfP));
  }
  return sdCapsule(p, halfP);
}

vec2 sdGrad(vec2 p, vec2 halfP) {
  float e = 0.5;
  float dx = sdPoolShape(p + vec2(e, 0.0), halfP) - sdPoolShape(p - vec2(e, 0.0), halfP);
  float dy = sdPoolShape(p + vec2(0.0, e), halfP) - sdPoolShape(p - vec2(0.0, e), halfP);
  return vec2(dx, dy) / (2.0 * e);
}

float fetchH(ivec2 c) {
  ivec2 lim = ivec2(uGrid) - 1;
  c = clamp(c, ivec2(0), lim);
  return texelFetch(uHeight, c, 0).r;
}

float sampleHeight(vec2 uv) {
  vec2 g = uGrid;
  vec2 st = clamp(uv, vec2(0.0), vec2(1.0)) * g - 0.5;
  vec2 i0 = floor(st);
  vec2 f = st - i0;
  ivec2 ib = ivec2(i0);

  float h00 = fetchH(ib);
  float h10 = fetchH(ib + ivec2(1, 0));
  float h01 = fetchH(ib + ivec2(0, 1));
  float h11 = fetchH(ib + ivec2(1, 1));

  return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
}

// Bilinear height + gradient averaged across a cell boundary (height-units
// per CSS px).  The wider finite difference keeps refraction smooth instead of
// showing bilinear cell facets when slopes are steep.
void sampleWave(vec2 uv, out float h, out vec2 grad) {
  h = sampleHeight(uv);
  vec2 e = 0.8 / uGrid;
  float hL = sampleHeight(uv - vec2(e.x, 0.0));
  float hR = sampleHeight(uv + vec2(e.x, 0.0));
  float hU = sampleHeight(uv - vec2(0.0, e.y));
  float hD = sampleHeight(uv + vec2(0.0, e.y));
  grad = vec2(
    (hR - hL) / (2.0 * e.x) / uPoolSize.x,
    (hD - hU) / (2.0 * e.y) / uPoolSize.y
  );
}

void main() {
  vec2 halfP = uPoolSize * 0.5;
  float r = max(shapeRadius(halfP), 1.0);
  float d = sdPoolShape(vRel, halfP);
  float aa = 0.8 / max(uDpr, 1.0) + 0.16;
  if (d > aa) {
    outColor = vec4(0.0);
    return;
  }
  float mask = 1.0 - smoothstep(-aa, aa, d);

  float depth = clamp(-d / r, 0.0, 1.0);
  float aspect = uPoolSize.x / uPoolSize.y;
  vec2 luv = vRel / uPoolSize + 0.5;

  // Pointer hover lens: the surface domes up under the cursor. Every hoverable
  // pool sets uHover.z; display-only pools never do, so their lens is zero.
  // Button keeps its exact height-relative geometry; other pools use their
  // short side clamped to 28-56 px so a 56 px control gets a button-sized lens
  // and tall lists/tables keep the same scale instead of ballooning.
  float hoverAmt = clamp(uHover.z, 0.0, 1.0);
  vec2 hoverD = vec2(0.0);
  float hoverR = 0.0;

  // --- wave field + shallow resting lens --------------------------------
  // A rested pool's height field is exactly zero, so skip the height texture
  // sampling entirely; at rest the optical profile is lens + dome + meniscus.
  float h = 0.0;
  vec2 gw = vec2(0.0);
  if (uWave > 0.5) {
    sampleWave(luv, h, gw);
  }
  vec2 gradWave = gw * 15.5;                 // css px / css px

  // Resting lens: a shallow dome (so the rim bends content across the whole
  // width) plus a meniscus that steepens toward the pill rim.  The wave field
  // itself is flat at rest; this fixed optical profile keeps still water
  // visibly curved without keeping the simulation running.
  vec2 gD = sdGrad(vRel, halfP);
  float baseAmp = 5.5;                       // meniscus sag in css px
  float dbase = 2.0 * baseAmp * (1.0 - depth);
  vec2 gradMeniscus = (-gD / r) * dbase * 0.75;
  vec2 gradDome = vec2(-0.38 * vRel.x / halfP.x, -0.16 * vRel.y / halfP.y);
  vec2 slope = gradWave + gradDome + gradMeniscus;
  // A local dome rises under the hovering pointer so the page behind bulges.
  if (hoverAmt > 0.0) {
    vec2 hoverPx = vRel - (uHover.xy - 0.5) * uPoolSize;
    float hoverUnit = (uKind == 0) ? uPoolSize.y : clamp(min(uPoolSize.x, uPoolSize.y), 28.0, 56.0);
    hoverD = hoverPx / hoverUnit;
    hoverR = length(hoverD);
    slope += -hoverD * (1.5 * hoverAmt * exp(-hoverR * hoverR * 3.0));
  }

  float offLen = length(slope * 26.0);
  vec2 offPx = -slope * 26.0;
  if (offLen > 38.0) offPx *= 38.0 / offLen;

  // --- refract the captured page behind the pool ------------------------
  // Keep the refracted sample inside the pool's own rectangle in the captured
  // window: the rim slope can push the UV 10-17 px past the pool border, which
  // would otherwise pull the label above the pool (and anything else sitting
  // there) into the top-rim water.  The snapshot blanks pools to a hidden
  // placeholder, so the clamped UVs still read the real page surface behind.
  // Inset the clamped rectangle by 1 CSS px so a sub-pixel rounding difference
  // between the snapshot layout and the live pool rect cannot reach across the
  // pool border into the content above it.
  vec2 pageUv = (vPage - uWindowOrigin) / uWindowSize;
  vec2 duv = offPx / uWindowSize;
  vec2 poolCenterPage = vPage - vRel;
  vec2 halfInset = max(halfP - vec2(1.0), vec2(0.0));
  vec2 poolUvA = (poolCenterPage - halfInset - uWindowOrigin) / uWindowSize;
  vec2 poolUvB = (poolCenterPage + halfInset - uWindowOrigin) / uWindowSize;
  vec2 poolUvMin = clamp(min(poolUvA, poolUvB), vec2(0.001), vec2(0.999));
  vec2 poolUvMax = clamp(max(poolUvA, poolUvB), vec2(0.001), vec2(0.999));
  poolUvMax = max(poolUvMax, poolUvMin);
  vec3 refr = vec3(
    texture(uBackdrop, clamp(pageUv + duv * 1.06, poolUvMin, poolUvMax)).r,
    texture(uBackdrop, clamp(pageUv + duv, poolUvMin, poolUvMax)).g,
    texture(uBackdrop, clamp(pageUv + duv * 0.94, poolUvMin, poolUvMax)).b
  );

  // --- tint by depth: clear at the rim, deeper teal in the middle --------
  float deep = smoothstep(0.0, 1.0, depth);
  float fill = (uKind == 29) ? 0.0 : clamp(uFill, 0.0, 1.0);
  float fromBottom = clamp(0.5 - vRel.y / uPoolSize.y, 0.0, 1.0);
  float fromLeft = clamp(vRel.x / uPoolSize.x + 0.5, 0.0, 1.0);
  // Every vessel fills bottom-up except the progress bar, which fills left -> right:
  // 0% at the left edge, 100% at the right edge (fillLine runs slightly past 1 so
  // the water reaches the right rim at 100%).
  bool isProgress = (uKind == 4);
  float along = isProgress ? fromLeft : fromBottom;
  float fillLine = isProgress ? (-0.03 + fill * 1.09) : (fill * 0.955);
  float slosh;
  if (isProgress) {
    // Wavy vertical front: the crest ripples along the height of the bar, and the
    // centre bows slightly ahead of the top/bottom edges (a rounded water front).
    float bow = 1.0 - abs(luv.y - 0.5) * 2.0;
    slosh = (sin(luv.y * 9.0 - uTime * 4.2) * 0.016 + sin(luv.y * 4.0 + uTime * 2.3) * 0.010) * fill;
    fillLine += bow * 0.022 + slosh;
  } else {
    slosh = (sin(luv.x * 18.0 + uTime * 4.6) * 0.012 + sin(luv.x * 7.0 - uTime * 2.4) * 0.010) * fill;
    fillLine += slosh;
  }
  fillLine += h * 0.03;

  float below = 0.0;
  float waterline = 0.0;
  if (fill > 0.002) {
    below = smoothstep(fillLine + 0.03, fillLine - 0.03, along);
    below *= smoothstep(0.0, 0.07, fill);
    waterline = smoothstep(0.05, 0.0, abs(along - fillLine));
  }

  float waveEnergy = clamp(abs(h) * 0.9 + uEnergy, 0.0, 1.0);
  float deepAmt = clamp(deep * 0.9 + below * 0.55 * smoothstep(0.0, 1.0, fill), 0.0, 1.0);
  // Text-bearing pools (tabs, toast, field, disclosure, radios, select, toggle) sit darker so labels stay legible.
  if (uKind == 3) deepAmt = max(deepAmt, 0.6);
  if (uKind == 5) deepAmt = max(deepAmt, 0.78);
  if (uKind == 6) deepAmt = max(deepAmt, 0.5);
  if (uKind == 7) deepAmt = max(deepAmt, 0.56);
  if (uKind == 8) deepAmt = max(deepAmt, 0.64);
  if (uKind == 11) deepAmt = max(deepAmt, 0.5);
  if (uKind == 12) deepAmt = max(deepAmt, 0.58);
  if (uKind == 13) deepAmt = max(deepAmt, 0.62);
  if (uKind == 14) deepAmt = max(deepAmt, 0.5);
  if (uKind == 15) deepAmt = max(deepAmt, 0.58);
  if (uKind == 16) deepAmt = max(deepAmt, 0.58);
  if (uKind == 17) deepAmt = max(deepAmt, 0.56);
  if (uKind == 18) deepAmt = max(deepAmt, 0.54);
  if (uKind == 19) deepAmt = max(deepAmt, 0.58);
  if (uKind == 20) deepAmt = max(deepAmt, 0.64);
  if (uKind == 21) deepAmt = max(deepAmt, 0.5);
  if (uKind == 22) deepAmt = max(deepAmt, 0.5);
  if (uKind == 23) deepAmt = max(deepAmt, 0.5);
  if (uKind == 24) deepAmt = max(deepAmt, 0.5);
  if (uKind == 25) deepAmt = max(deepAmt, 0.5);
  if (uKind == 26) deepAmt = max(deepAmt, 0.5);
  if (uKind == 27) deepAmt = max(deepAmt, 0.5);
  if (uKind == 28) deepAmt = max(deepAmt, 0.56);
  if (uKind == 30) deepAmt = max(deepAmt, 0.56);
  if (uKind == 31) deepAmt = max(deepAmt, 0.6);
  if (uKind == 32) deepAmt = max(deepAmt, 0.6);
  if (uKind == 33) deepAmt = max(deepAmt, 0.6);
  if (uKind == 34) deepAmt = max(deepAmt, 0.58);
  if (uKind == 35) deepAmt = max(deepAmt, 0.58);
  if (uKind == 36) deepAmt = max(deepAmt, 0.58);
  if (uKind == 37) deepAmt = max(deepAmt, 0.56);
  if (uKind == 38) deepAmt = max(deepAmt, 0.6);
  if (uKind == 39) deepAmt = max(deepAmt, 0.56);
  if (uKind == 40) deepAmt = max(deepAmt, 0.56);
  if (uKind == 41) deepAmt = max(deepAmt, 0.54);
  if (uKind == 42) deepAmt = max(deepAmt, 0.58);
  if (uKind == 43) deepAmt = max(deepAmt, 0.58);
  if (uKind == 44) deepAmt = max(deepAmt, 0.6);
  if (uKind == 45) deepAmt = max(deepAmt, 0.5);
  if (uKind == 46) deepAmt = max(deepAmt, 0.5);
  if (uKind == 47) deepAmt = max(deepAmt, 0.5);
  if (uKind == 48) deepAmt = max(deepAmt, 0.46);
  if (uKind == 49) deepAmt = max(deepAmt, 0.42);
  if (uKind == 50) deepAmt = max(deepAmt, 0.62);
  if (uKind == 51) deepAmt = max(deepAmt, 0.58);
  if (uKind == 52) deepAmt = max(deepAmt, 0.56);
  if (uKind == 53) deepAmt = max(deepAmt, 0.58);
  if (uKind == 54) deepAmt = max(deepAmt, 0.5);
  if (uKind == 55) deepAmt = max(deepAmt, 0.46);
  if (uKind == 56) deepAmt = max(deepAmt, 0.58);
  if (uKind == 57) deepAmt = max(deepAmt, 0.54);
  if (uKind == 58) deepAmt = max(deepAmt, 0.46);
  if (uKind == 59) deepAmt = max(deepAmt, 0.5);
  if (uKind == 60) deepAmt = max(deepAmt, 0.54);
  if (uKind == 61) deepAmt = max(deepAmt, 0.52);
  if (uKind == 62) deepAmt = max(deepAmt, 0.5);
  if (uKind == 63) deepAmt = max(deepAmt, 0.54);
  if (uKind == 64) deepAmt = max(deepAmt, 0.5);
  if (uKind == 65) deepAmt = max(deepAmt, 0.52);
  if (uKind == 66) deepAmt = max(deepAmt, 0.54);
  if (uKind == 67) deepAmt = max(deepAmt, 0.56);
  if (uKind == 68) deepAmt = max(deepAmt, 0.56);
  if (uKind == 69) deepAmt = max(deepAmt, 0.56);
  if (uKind == 70) deepAmt = max(deepAmt, 0.58);
  if (uKind == 71) deepAmt = max(deepAmt, 0.5);
  if (uKind == 72) deepAmt = max(deepAmt, 0.52);
  if (uKind == 73) deepAmt = max(deepAmt, 0.54);
  // Pools that carry text keep their highlights quieter so labels stay legible
  // under the scrim without draining the colour out of the water.
  float textQuiet = (uKind == 0 || uKind == 3 || uKind == 5 || uKind == 6 || uKind == 7 || uKind == 8 || uKind == 11 || uKind == 12 || uKind == 13 || uKind == 14 || uKind == 15 || uKind == 16 || uKind == 17 || uKind == 18 || uKind == 19 || uKind == 20 || uKind == 21 || uKind == 22 || uKind == 23 || uKind == 24 || uKind == 25 || uKind == 26 || uKind == 27 || uKind == 28 || uKind == 30 || uKind == 31 || uKind == 32 || uKind == 33 || uKind == 34 || uKind == 35 || uKind == 36 || uKind == 37 || uKind == 38 || uKind == 39 || uKind == 40 || uKind == 41 || uKind == 42 || uKind == 43 || uKind == 44 || uKind == 47 || uKind == 48 || uKind == 49 || uKind == 50 || uKind == 51 || uKind == 52 || uKind == 53 || uKind == 54 || uKind == 55 || uKind == 56 || uKind == 57 || uKind == 58 || uKind == 59 || uKind == 60 || uKind == 61 || uKind == 62 || uKind == 63 || uKind == 65 || uKind == 66 || uKind == 67 || uKind == 68 || uKind == 69 || uKind == 70 || uKind == 71 || uKind == 73) ? 1.0 : 0.0;

  vec3 col = refr;
  col *= mix(vec3(1.0), uTint, deepAmt * 0.66);
  col = mix(col, uDeep, deepAmt * 0.38);
  // Toast text sits over any page: keep the drop deep enough to read on.
  if (uKind == 5) col = mix(col, uDeep * 0.55, 0.5);

  // A rising, slightly wavy waterline while the vessel fills.
  float lineGain = (0.36 + 0.4 * below) * smoothstep(0.0, 0.08, fill) * (1.0 - 0.55 * textQuiet);
  if (uKind == 6) lineGain *= 0.4;
  col += hiMix(0.05) * waterline * lineGain;
  col *= 1.0 + 0.08 * below * fill;

  // --- progress fill body -------------------------------------------------
  // A semi-transparent water body built from the theme's deep/base/mid tokens:
  // deep at the resting end, base along the run and mid at the leading front.
  // It sits over the refracted page (keeping the page visible through it) and
  // under the caustics; at 0% it is absent so the resting glass trough stays
  // visible, and indeterminate keeps its own sweeping crest below.
  if (isProgress && uIndeterminate <= 0.5) {
    float run = clamp(along / max(fillLine, 0.08), 0.0, 1.0);
    vec3 body = mix(uDeep, uBase, smoothstep(0.0, 0.5, run));
    body = mix(body, uMid, smoothstep(0.55, 1.0, run));
    float refrLum = clamp(dot(refr, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
    col = mix(col, body * (0.9 + 0.16 * refrLum), below * 0.30);
  }

  // --- caustic veins ------------------------------------------------------
  vec2 cp = vec2(luv.x * aspect * 1.75, luv.y * 1.55);
  cp += gw * 10.0;
  float caustT = 0.85 + uTime * 0.85;
  if (uKind == 1) {
    cp.x -= uFlowPhase * 0.85;
    caustT += 1.7;
  } else {
    cp.x += uTime * 0.04;
  }
  float caust = causticPattern(cp, caustT);
  float caustGain = (0.15 + 0.3 * waveEnergy + 0.25 * below * fill) * (1.0 - 0.5 * textQuiet);
  if (uKind == 5) caustGain *= 0.45;
  col += hiCaustic() * caust * caustGain;

  // --- slider channel: flowing current ribbons ---------------------------
  if (uKind == 1) {
    float x = luv.x * aspect;
    float warp = sin(x * 1.7 - uFlowPhase * 1.35 + uTime * 0.55) * 0.75
               + 0.35 * sin(x * 3.6 + uFlowPhase * 0.65);
    float ribbon = pow(max(0.0, 1.0 - abs(sin(luv.y * 5.2 + warp))), 13.0);
    float flowGain = 0.17 + 0.55 * uCurrent;
    col += hiSoft() * ribbon * flowGain;
  }

  // --- switch channel: sluice ribbons as the gate opens -------------------
  if (uKind == 2) {
    float gate = smoothstep(0.0, 0.5, fill);
    float sx = luv.x * aspect;
    float warp = sin(sx * 2.6 - uFlowPhase * 1.9 + uTime * 0.8) * 0.62
               + 0.28 * sin(sx * 5.2 + uFlowPhase * 0.7);
    float ribbon = pow(max(0.0, 1.0 - abs(sin(luv.y * 5.6 + warp))), 12.0);
    col += hiSoft() * ribbon * (0.05 + 0.5 * uCurrent + 0.14 * gate);
  }

  // --- tabs: a bright lens under the selected tab -------------------------
  if (uKind == 3) {
    float ax = (luv.x - uFocus) * aspect;
    float lens = exp(-ax * ax * 2.6);
    col += hiSoft() * lens * (0.05 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.2 - uFlowPhase * 1.4 + luv.y * 2.6))), 12.0);
    col += hiSoft() * streak * (0.02 + 0.28 * uCurrent);
  }

  // --- progress bar: a vertical leading crest, or ripples travelling left -> right ---
  if (uKind == 4) {
    if (uIndeterminate > 0.5) {
      // One broad crest sweeps left -> right across the full bar, with a lighter
      // ripple riding ahead of it (same phase speed) and a wavy lip along its height.
      float ph = luv.x * 3.1416 - uFlowPhase * 0.9 - uTime * 0.55
               + sin(luv.y * 5.0 + uTime * 1.4) * 0.30;
      float band = pow(max(0.0, 1.0 - abs(sin(ph))), 5.0);
      col += uHi * band * 0.46;
      float ph2 = luv.x * 6.2832 - uFlowPhase * 1.8 - uTime * 1.1 + 1.0
                + sin(luv.y * 7.0 - uTime * 1.8) * 0.5;
      col += hiMix(0.35) * pow(max(0.0, 1.0 - abs(sin(ph2))), 9.0) * 0.15;
    } else {
      // The front accents fade out once the bar is full so 100% reads as full water.
      float frontVis = 1.0 - smoothstep(0.92, 1.0, fill);
      float edgeVis = smoothstep(0.0, 0.06, fill) * frontVis;
      float frontD = abs(along - fillLine);
      // A soft crest plus a crisp core gives the leading lip clear definition
      // while filling, then fades with frontVis as the bar reaches 100%.
      float crest = smoothstep(0.06, 0.0, frontD) * edgeVis;
      float lipCore = smoothstep(0.026, 0.0, frontD) * edgeVis;
      col += hiMix(0.55) * crest * 0.28;
      col += hiMix(0.2) * lipCore * 0.6;
      // A thin ripple just behind the front so the edge reads as moving water.
      float behind = along - fillLine;
      float lip = smoothstep(0.085, 0.02, abs(behind + 0.085)) * smoothstep(0.0, 0.2, fill) * frontVis;
      col += hiMix(0.3) * lip * 0.14;
      col *= 1.0 - 0.08 * smoothstep(0.03, 0.0, abs(behind + 0.17)) * smoothstep(0.0, 0.3, fill) * frontVis;
    }
  }

  // --- toast: concentric drop rings fading from the landing point ---------
  if (uKind == 5) {
    vec2 dv = (luv - vec2(0.5, 0.32)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 21.0 - uTime * 10.5))), 8.0);
    col += hiMix(0.3) * rings * uCurrent * 0.6 * smoothstep(1.2, 0.05, rr) * (1.0 - 0.55 * textQuiet);
  }

  // --- field: a reading lens follows the caret ----------------------------
  if (uKind == 6) {
    float fx = (luv.x - uFocus) * aspect;
    float lens = exp(-fx * fx * 5.0);
    col += hiSoft() * lens * (0.035 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 6.5 - uFlowPhase * 1.3 + luv.y * 3.0))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.2 * uCurrent);
  }

  // --- disclosure: poured column and splash rings -------------------------
  if (uKind == 7) {
    float px = (luv.x - 0.5) * aspect;
    float column = exp(-px * px * 9.0);
    float pour = smoothstep(0.06, 0.0, abs(luv.y - 0.55)) * column;
    col += hiMix(0.05) * column * (0.02 + 0.2 * uCurrent) * smoothstep(0.0, 0.3, fill);
    col += hiMix(0.375) * pour * uCurrent * 0.28;
    vec2 dr = (luv - vec2(0.5, 0.48)) * vec2(aspect, 1.0);
    float rr = length(dr);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 16.0 - uTime * 7.0 - uFlowPhase * 1.5))), 9.0);
    col += hiMix(0.25) * rings * uCurrent * 0.38 * smoothstep(1.1, 0.05, rr);
  }

  // --- radios: bright lens under the selected option ----------------------
  if (uKind == 8) {
    float rx = (luv.x - uFocus) * aspect;
    float lens = exp(-rx * rx * 2.8);
    col += hiSoft() * lens * (0.045 + 0.17 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.6 - uFlowPhase * 1.5 + luv.y * 2.8))), 12.0);
    col += hiSoft() * streak * (0.015 + 0.26 * uCurrent);
  }

  // --- meter: zone-tinted water body, trough and waterline crest -----------
  if (uKind == 9) {
    vec3 zoneCol = uZone < 0.5
      ? hiSoft()
      : (uZone < 1.5 ? vec3(1.0, 0.86, 0.5) : vec3(1.0, 0.55, 0.36));
    vec3 zoneDeep = uZone < 0.5
      ? uDeep * 0.8
      : (uZone < 1.5 ? vec3(0.42, 0.27, 0.05) : vec3(0.47, 0.15, 0.05));
    float refrLum = clamp(dot(refr, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
    // Filled water: a solid zone-tinted body (deeper at the bottom, brighter
    // toward the surface) so it reads clearly against the empty trough.
    vec3 body = mix(zoneCol, zoneDeep, smoothstep(0.55, 1.0, 1.0 - fromBottom) * 0.5);
    col = mix(col, body * (1.0 + 0.26 * refrLum), below * 0.9);
    // Empty trough: darken the refracted page down so the filled level stands out.
    col = mix(col, col * 0.45, (1.0 - below) * 0.62);
    float crest = smoothstep(0.07, 0.0, abs(fromBottom - fillLine)) * smoothstep(0.0, 0.06, fill);
    col += mix(zoneCol, vec3(1.0), 0.35) * crest * 0.5;
  }

  // --- select: bright lens under the chevron plus a quiet sheen -----------
  if (uKind == 11) {
    float sx = (luv.x - uFocus) * aspect;
    float lens = exp(-sx * sx * 3.2);
    col += hiSoft() * lens * (0.04 + 0.15 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.4 - uFlowPhase * 1.4 + luv.y * 2.8))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.22 * uCurrent);
  }

  // --- select menu: a horizontal lens band under the active option row -----
  if (uKind == 13) {
    float my = luv.y - uFocus;
    float mx = luv.x - 0.5;
    float lens = exp(-my * my * 38.0) * (0.72 + 0.28 * exp(-mx * mx * 1.4));
    col += hiSoft() * lens * (0.04 + 0.17 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 5.4 + luv.x * 2.1 - uFlowPhase * 1.5 - uTime * 0.35))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.05 * uCurrent);
  }

  // --- toggle group: a bright lens under the last toggled button ---------
  if (uKind == 12) {
    float tx = (luv.x - uFocus) * aspect;
    float lens = exp(-tx * tx * 2.8);
    col += hiSoft() * lens * (0.045 + 0.17 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.6 - uFlowPhase * 1.5 + luv.y * 2.8))), 12.0);
    col += hiSoft() * streak * (0.015 + 0.26 * uCurrent);
  }

  // --- textarea: a reading lens at the caret's x and current line y ---------
  if (uKind == 14) {
    float dx = (luv.x - uFocus) * aspect;
    float dy = luv.y - uFocusY;
    float lens = exp(-dx * dx * 5.0 - dy * dy * 28.0);
    col += hiSoft() * lens * (0.04 + 0.17 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 6.0 - uFlowPhase * 1.2 + luv.y * 5.0))), 12.0);
    col += hiSoft() * streak * (0.01 + 0.16 * uCurrent);
  }

  // --- menu: a quiet horizontal swell under the open/closed label -----------
  if (uKind == 15) {
    float my = luv.y - 0.5;
    float swell = exp(-my * my * 7.0) * (0.72 + 0.28 * sin(luv.x * aspect * 3.0 + uFlowPhase));
    col += hiSoft() * swell * (0.025 + 0.14 * uCurrent);
  }

  // --- dialog: an opening ring spreading from the centre --------------------
  if (uKind == 16) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float ring = smoothstep(0.09, 0.0, abs(rr - (0.18 + 0.22 * fill))) * uCurrent;
    col += hiMix(0.25) * ring * 0.34;
  }

  // --- tooltip: a soft bead of light near the trigger label -----------------
  if (uKind == 17) {
    float tx = (luv.x - 0.5) * aspect;
    float ty = luv.y - 0.5;
    float bead = exp(-tx * tx * 3.6 - ty * ty * 6.0);
    col += hiSoft() * bead * (0.035 + 0.16 * uCurrent);
  }

  // --- badge: a small level glint that follows fill -------------------------
  if (uKind == 18) {
    float gx = luv.x * aspect * 0.9 + luv.y * 0.6;
    float glint = pow(max(0.0, 1.0 - abs(sin(gx * 4.0 - uFlowPhase * 0.9))), 12.0);
    col += hiSoft() * glint * (0.015 + 0.12 * uCurrent);
  }

  // --- card: a slow diagonal wash across the reading panel ------------------
  if (uKind == 19) {
    float diag = sin((luv.x * aspect + luv.y) * 3.2 - uTime * 0.12);
    col += hiSoft() * (0.5 + 0.5 * diag) * (0.012 + 0.05 * uCurrent);
    float sheen = exp(-pow((luv.y - 0.22) * 3.0, 2.0));
    col += hiSoft() * sheen * 0.03;
  }

  // --- table: a soft horizontal band under the hovered/focused row ----------
  if (uKind == 20) {
    float ty = luv.y - uFocusY;
    float band = exp(-ty * ty * 26.0) * (0.78 + 0.22 * exp(-pow((luv.x - 0.5) * 1.6, 2.0)));
    col += hiSoft() * band * (0.035 + 0.14 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 5.0 + luv.x * 2.0 - uFlowPhase * 1.2))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.04 * uCurrent);
  }

  // --- combobox: a caret lens like Field plus a quiet sheen -----------------
  if (uKind == 21) {
    float fx = (luv.x - uFocus) * aspect;
    float lens = exp(-fx * fx * 5.0);
    col += hiSoft() * lens * (0.035 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 6.2 - uFlowPhase * 1.3 + luv.y * 3.0))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.18 * uCurrent);
  }

  // --- number stepper: level swell and stepping current ---------------------
  if (uKind == 22) {
    float nx = (luv.x - 0.5) * aspect;
    float swell = exp(-nx * nx * 1.6) * (0.6 + 0.4 * sin(luv.x * aspect * 3.2 - uFlowPhase * 1.6));
    col += hiSoft() * swell * (0.03 + 0.15 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * 4.8 + luv.x * aspect * 2.4 - uFlowPhase * 1.4))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.2 * uCurrent);
  }

  // --- one-time code: active-cell lens and fill streak ----------------------
  if (uKind == 23) {
    float cx = (luv.x - uFocus) * aspect;
    float lens = exp(-cx * cx * 6.0);
    col += hiSoft() * lens * (0.05 + 0.2 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 5.4 - uFlowPhase * 1.4 + luv.y * 2.6))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.2 * uCurrent);
  }

  // --- search: caret lens plus a magnifier ring -----------------------------
  if (uKind == 24) {
    float sx2 = (luv.x - uFocus) * aspect;
    float lens = exp(-sx2 * sx2 * 5.0);
    col += hiSoft() * lens * (0.035 + 0.16 * uCurrent);
    vec2 mv = (luv - vec2(uFocus, 0.5)) * vec2(aspect, 1.0);
    float ring = smoothstep(0.05, 0.0, abs(length(mv) - 0.3));
    col += hiSoft() * ring * (0.012 + 0.09 * uCurrent);
  }

  // --- date picker: a gentle calendar wash and hovered-day lens ------------
  if (uKind == 25) {
    float dy = luv.y - uFocus;
    float band = exp(-dy * dy * 34.0) * (0.78 + 0.22 * exp(-pow((luv.x - 0.5) * 1.6, 2.0)));
    col += hiSoft() * band * (0.035 + 0.15 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 5.0 + luv.x * 2.0 - uFlowPhase * 1.2))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.04 * uCurrent);
  }

  // --- time picker: clock ring plus an active hand --------------------------
  if (uKind == 26) {
    vec2 tv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(tv);
    float ringT = smoothstep(0.07, 0.0, abs(rr - 0.36)) * 0.5;
    col += hiSoft() * ringT * (0.03 + 0.12 * uCurrent);
    float hand = smoothstep(0.05, 0.0, abs(luv.y - uFocus)) * (0.6 + 0.4 * exp(-pow((luv.x - 0.5) * 1.8, 2.0)));
    col += hiSoft() * hand * (0.03 + 0.15 * uCurrent);
  }

  // --- colour picker: a swatch bead and row sheen ---------------------------
  if (uKind == 27) {
    float kx = (luv.x - 0.26) * aspect;
    float ky = luv.y - 0.5;
    float bead = exp(-kx * kx * 9.0 - ky * ky * 9.0);
    col += hiSoft() * bead * (0.06 + 0.22 * uCurrent);
    float grid = pow(max(0.0, 1.0 - abs(sin(luv.y * 4.6 - uFocusY * 3.0))), 12.0);
    col += hiSoft() * grid * (0.006 + 0.05 * uCurrent);
  }

  // --- file drop: concentric drop rings from the centre ---------------------
  if (uKind == 28) {
    vec2 fv = (luv - vec2(0.5, 0.56)) * vec2(aspect, 1.0);
    float rr = length(fv);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 15.0 - uTime * 5.5 - uFlowPhase * 1.2))), 9.0);
    col += hiMix(0.25) * rings * (0.05 + 0.42 * uCurrent) * smoothstep(1.2, 0.05, rr);
  }

  // --- dual-thumb range: a glowing band between the two thumbs --------------
  if (uKind == 29) {
    float a = clamp(min(uRange.x, uRange.y), 0.0, 1.0);
    float b = clamp(max(uRange.x, uRange.y), 0.0, 1.0);
    float inBand = smoothstep(a - 0.02, a + 0.02, luv.x) * (1.0 - smoothstep(b - 0.02, b + 0.02, luv.x));
    float bandY = exp(-pow((luv.y - 0.5) * 4.2, 2.0));
    col += hiSoft() * bandY * inBand * (0.06 + 0.2 * uCurrent);
    float edgeA = smoothstep(0.035, 0.0, abs(luv.x - a)) + smoothstep(0.035, 0.0, abs(luv.x - b));
    col += hiMix(0.3) * edgeA * bandY * (0.08 + 0.22 * uCurrent);
    float hx = (luv.x - uFocus) * aspect;
    float lens = exp(-hx * hx * 14.0) * exp(-pow((luv.y - 0.5) * 3.2, 2.0));
    col += hiSoft() * lens * (0.09 + 0.26 * uCurrent);
  }

  // --- rating: a bead lens under the chosen drop plus ripple rings ----------
  if (uKind == 30) {
    vec2 rv = (luv - vec2(uFocus, 0.5)) * vec2(aspect, 1.0);
    float rr = length(rv);
    float lens = exp(-rr * rr * 7.0);
    col += hiSoft() * lens * (0.05 + 0.2 * uCurrent);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 17.0 - uTime * 5.0 - uFlowPhase * 1.3))), 9.0);
    col += hiMix(0.25) * rings * (0.02 + 0.26 * uCurrent) * smoothstep(1.0, 0.05, rr);
  }

  // --- tag input: chip swell row and a caret lens ---------------------------
  if (uKind == 31) {
    float sx = (luv.x - uFocus) * aspect;
    float lens = exp(-sx * sx * 4.6);
    col += hiSoft() * lens * (0.035 + 0.16 * uCurrent);
    float chips = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.4 + luv.y * 3.2 - uFlowPhase * 1.3))), 12.0);
    col += hiSoft() * chips * (0.012 + 0.2 * uCurrent);
  }

  // --- password field: a caret lens with concentric drop rings --------------
  if (uKind == 32) {
    float px = (luv.x - uFocus) * aspect;
    float lens = exp(-px * px * 5.0);
    col += hiSoft() * lens * (0.04 + 0.17 * uCurrent);
    vec2 dv = (luv - vec2(uFocus, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 16.0 - uTime * 4.4))), 9.0);
    col += hiSoft() * rings * (0.012 + 0.18 * uCurrent) * smoothstep(0.9, 0.05, rr);
  }

  // --- calendar: a lens band on the active week row -------------------------
  if (uKind == 33) {
    float cy = luv.y - uFocusY;
    float cx = (luv.x - 0.5) * aspect;
    float band = exp(-cy * cy * 38.0) * (0.74 + 0.26 * exp(-cx * cx * 1.2));
    col += hiSoft() * band * (0.04 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 5.0 + luv.x * 2.0 - uFlowPhase * 1.2))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.04 * uCurrent);
  }

  // --- breadcrumb: a trailing lens and current-page sheen -------------------
  if (uKind == 34) {
    float bx = (luv.x - uFocus) * aspect;
    float lens = exp(-bx * bx * 3.6);
    col += hiSoft() * lens * (0.04 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 4.2 - uFlowPhase * 1.3 + luv.y * 2.4))), 12.0);
    col += hiSoft() * streak * (0.012 + 0.2 * uCurrent);
  }

  // --- pagination: pager lens with a quiet stepping swell -------------------
  if (uKind == 35) {
    float gx = (luv.x - uFocus) * aspect;
    float lens = exp(-gx * gx * 4.8);
    col += hiSoft() * lens * (0.045 + 0.18 * uCurrent);
    float dots = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 6.0 - uFlowPhase * 1.4))), 12.0);
    col += hiSoft() * dots * (0.01 + 0.18 * uCurrent);
  }

  // --- stepper: a trail running along the step track ------------------------
  if (uKind == 36) {
    float sx = (luv.x - uFocus) * aspect;
    float lens = exp(-sx * sx * 4.4);
    col += hiSoft() * lens * (0.045 + 0.18 * uCurrent);
    float trail = pow(max(0.0, 1.0 - abs(sin(luv.x * aspect * 3.4 - uFlowPhase * 1.6 + luv.y * 2.2))), 10.0);
    col += hiSoft() * trail * (0.015 + 0.22 * uCurrent);
  }

  // --- tree view: a row band under the selected node ------------------------
  if (uKind == 37) {
    float ty = luv.y - uFocusY;
    float band = exp(-ty * ty * 32.0) * (0.78 + 0.22 * exp(-pow((luv.x - 0.5) * 1.6, 2.0)));
    col += hiSoft() * band * (0.04 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 5.0 + luv.x * 2.0 - uFlowPhase * 1.2))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.04 * uCurrent);
  }

  // --- bottom tab bar: a lens under the active tab and a top glint ----------
  if (uKind == 38) {
    float bx = (luv.x - uFocus) * aspect;
    float lens = exp(-bx * bx * 3.2);
    col += hiSoft() * lens * (0.05 + 0.2 * uCurrent);
    float glint = pow(max(0.0, 1.0 - abs(sin(luv.y * 9.0 - uFlowPhase * 1.2 + luv.x * 2.0))), 12.0);
    col += hiSoft() * glint * (0.03 + 0.16 * uCurrent);
  }

  // --- command palette: an opening ring (mirrors dialog) --------------------
  if (uKind == 39) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float ring = smoothstep(0.085, 0.0, abs(rr - (0.18 + 0.22 * fill))) * uCurrent;
    col += hiMix(0.25) * ring * 0.34;
  }

  // --- table of contents: a row lens band on the active entry ---------------
  if (uKind == 40) {
    float ty = luv.y - uFocusY;
    float fx = (luv.x - uFocus) * aspect;
    float band = exp(-ty * ty * 30.0) * (0.66 + 0.34 * exp(-fx * fx * 2.2));
    col += hiSoft() * band * (0.04 + 0.16 * uCurrent);
    float streak = pow(max(0.0, 1.0 - abs(sin(luv.y * aspect * 4.6 + luv.x * 2.0 - uFlowPhase * 1.2))), 12.0);
    col += hiSoft() * streak * (0.006 + 0.04 * uCurrent);
  }

  // --- notification centre: a bell spark and ripple rings -------------------
  if (uKind == 41) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float spark = exp(-dot(dv, dv) * 9.0);
    col += hiSoft() * spark * (0.05 + 0.16 * uCurrent);
    float ripple = smoothstep(0.07, 0.0, abs(rr - (0.2 + 0.24 * fill))) * uCurrent;
    col += hiMix(0.3) * ripple * 0.3;
  }

  // --- drawer: an edge sweep from the anchored side --------------------------
  if (uKind == 42) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float ring = smoothstep(0.085, 0.0, abs(rr - (0.18 + 0.22 * fill))) * uCurrent;
    col += hiMix(0.25) * ring * 0.34;
    float ex = (luv.x - 0.5) * aspect * 0.9;
    float edge = exp(-ex * ex);
    col += hiSoft() * edge * (0.02 + 0.1 * uCurrent);
  }

  // --- popover: a soft bead of light under the trigger -----------------------
  if (uKind == 43) {
    float tx = (luv.x - 0.5) * aspect;
    float ty = luv.y - 0.5;
    float bead = exp(-tx * tx * 3.4 - ty * ty * 5.6);
    col += hiSoft() * bead * (0.035 + 0.16 * uCurrent);
  }

  // --- alert banner: a zone-tinted crest (info, success, warning, error) -----
  if (uKind == 44) {
    vec3 zoneTint = uZone < 0.5 ? uHi : (uZone < 1.5 ? vec3(0.42, 0.86, 0.5) : (uZone < 2.5 ? vec3(1.0, 0.78, 0.32) : vec3(1.0, 0.48, 0.36)));
    float cr = (luv.y - (0.5 - 0.32 * fill)) * 5.0;
    float crest = exp(-cr * cr) * (0.5 + 0.5 * smoothstep(0.0, 0.5, fill));
    col += zoneTint * crest * (0.07 + 0.18 * uCurrent);
    float ax = (luv.x - 0.5) * aspect * 0.8;
    float sweep = exp(-ax * ax);
    col += zoneTint * sweep * (0.018 + 0.08 * uCurrent);
  }

  // --- skeleton loader: a gentle diagonal wash across the placeholder --------
  if (uKind == 45) {
    float wash = pow(max(0.0, 1.0 - abs(sin((luv.x + luv.y * 0.6) * 3.2 - uFlowPhase * 1.4))), 8.0);
    col += hiSoft() * wash * (0.02 + 0.06 * uCurrent);
    col *= 1.0 - 0.08 * smoothstep(0.4, 1.0, abs(luv.y - 0.5) * 2.0);
  }

  // --- spinner: a rotating arc driven by time and flow phase -----------------
  if (uKind == 46) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float ang = atan(dv.y, dv.x);
    float spin = ang + uTime * 3.2 + uFlowPhase * 0.6;
    float arc = smoothstep(0.25, 1.0, cos(spin));
    float band = smoothstep(0.16, 0.06, abs(rr - 0.32));
    col = mix(col, hiMix(0.45), band * arc * 0.85);
    col += hiSoft() * exp(-dot(dv, dv) * 5.0) * 0.06;
  }

  // --- empty state: quiet concentric basin rings + action lens --------------
  if (uKind == 47) {
    vec2 dv = (luv - vec2(0.5, 0.62)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float rings = pow(max(0.0, 1.0 - abs(sin(rr * 17.0 - uTime * 1.6))), 10.0);
    col += hiSoft() * rings * smoothstep(1.1, 0.1, rr) * (0.045 + 0.1 * uCurrent);
    float fx = (luv.x - uFocus) * aspect;
    float fy = (luv.y - uFocusY) * 4.0;
    col += hiSoft() * exp(-fx * fx * 4.0 - fy * fy) * (0.03 + 0.12 * uCurrent);
  }

  // --- avatar: presence ring and core bead tinted by zone -------------------
  if (uKind == 48) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    vec3 presence = uZone < 0.5 ? vec3(0.72, 0.78, 0.80) : (uZone < 1.5 ? vec3(1.0, 0.78, 0.32) : vec3(0.42, 0.86, 0.5));
    float ring = smoothstep(0.075, 0.0, abs(rr - 0.36));
    col += presence * ring * (0.16 + 0.2 * uCurrent);
    col += presence * exp(-dot(dv, dv) * 6.0) * (0.05 + 0.1 * uCurrent);
  }

  // --- progress ring: a circular arc from the top, clockwise ----------------
  if (uKind == 49) {
    vec2 dv = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float rr = length(dv);
    float ang = atan(dv.x, -dv.y);
    ang = ang < 0.0 ? ang + 6.28318 : ang;
    float frac = ang / 6.28318;
    float on = 0.0;
    if (uIndeterminate > 0.5) {
      on = smoothstep(0.15, 0.9, sin(ang * 1.0 + uTime * 3.4 + uFlowPhase * 0.6));
      float tail = smoothstep(0.2, 0.85, sin(ang * 2.0 + uTime * 3.4 + uFlowPhase * 0.6 + 1.3));
      on = clamp(on * 0.75 + tail * 0.35, 0.0, 1.0);
    } else {
      on = smoothstep(0.01, 0.03, fill - frac) * step(0.002, fill);
    }
    float band = smoothstep(0.095, 0.035, abs(rr - 0.36));
    col = mix(col, hiMix(0.4), band * on * 0.78);
    col += hiSoft() * exp(-dot(dv, dv) * 6.0) * 0.05;
  }

  // --- data grid: row band, cell lens and faint row rules -------------------
  if (uKind == 50) {
    float ty = luv.y - uFocusY;
    float fx = (luv.x - uFocus) * aspect;
    float band = exp(-ty * ty * 34.0) * (0.68 + 0.32 * exp(-fx * fx * 2.2));
    col += hiSoft() * band * (0.035 + 0.15 * uCurrent);
    float rule = pow(max(0.0, 1.0 - abs(sin(luv.y * 9.0))), 16.0);
    col += hiSoft() * rule * 0.022;
  }

  // --- accordion: a rising crest for the open panel --------------------------
  if (uKind == 51) {
    float ty = luv.y - (0.5 - 0.3 * fill);
    float crest = exp(-ty * ty * 30.0) * (0.3 + 0.7 * smoothstep(0.0, 0.5, fill));
    col += hiSoft() * crest * (0.055 + 0.15 * uCurrent);
    float ax = (luv.x - 0.5) * aspect;
    col += hiSoft() * exp(-ax * ax) * (0.018 + 0.08 * uCurrent);
  }

  // --- list: the row lens band and selected-row glint -----------------------
  if (uKind == 52) {
    float ty = luv.y - uFocusY;
    float fx = (luv.x - uFocus) * aspect;
    float band = exp(-ty * ty * 28.0) * (0.72 + 0.28 * exp(-fx * fx * 2.0));
    col += hiSoft() * band * (0.04 + 0.16 * uCurrent);
  }

  // --- timeline: a vertical water channel with node beads -------------------
  if (uKind == 53) {
    float cx = (luv.x - 0.22) * aspect;
    float channel = exp(-cx * cx * 42.0);
    col += hiSoft() * channel * (0.035 + 0.1 * uCurrent);
    float nodes = pow(max(0.0, 1.0 - abs(sin(luv.y * 7.0 + 0.5))), 20.0);
    col += hiMix(0.3) * channel * nodes * (0.1 + 0.12 * uCurrent);
    float ty = luv.y - uFocusY;
    col += hiSoft() * exp(-ty * ty * 30.0) * (0.025 + 0.12 * uCurrent);
  }

  // --- stat tile: a zone-tinted crest over the KPI reading -------------------
  if (uKind == 54) {
    vec3 statTint = uZone < 0.5 ? uHi : (uZone < 1.5 ? vec3(0.42, 0.86, 0.5) : vec3(1.0, 0.48, 0.36));
    float cr = (luv.y - (0.5 - 0.32 * fill)) * 5.0;
    float crest = exp(-cr * cr) * (0.4 + 0.6 * smoothstep(0.0, 0.5, fill));
    col += statTint * crest * (0.055 + 0.15 * uCurrent);
    float ax = (luv.x - 0.5) * aspect * 0.8;
    col += statTint * exp(-ax * ax) * (0.015 + 0.07 * uCurrent);
  }

  // --- sparkline: a bright pulsing crest that follows the authored line ------
  if (uKind == 55) {
    float sx = (luv.x - 0.5) * aspect;
    col += hiSoft() * exp(-sx * sx * 1.2) * (0.02 + 0.07 * uCurrent);
    float syv = (luv.y - (0.45 - 0.05 * sin(luv.x * 8.0 + uTime * 0.7))) * 9.0;
    col += hiMix(0.4) * exp(-syv * syv) * (0.028 + 0.06 * uCurrent);
  }

  // --- codeblock: a soft scan sheen sweeping down the lines ----------------
  if (uKind == 56) {
    float band = sin((luv.y + uTime * 0.06) * 12.566) * 0.5 + 0.5;
    col += hiSoft() * band * band * (0.012 + 0.045 * uCurrent);
    float edgeX = (luv.x - 0.04) * aspect;
    col += hiSoft() * exp(-edgeX * edgeX * 1.5) * 0.02;
  }

  // --- carousel: a lens under the active slide window -----------------------
  if (uKind == 57) {
    float cfx = (luv.x - uFocus) * aspect;
    float lens = exp(-cfx * cfx * 3.2);
    col += hiSoft() * lens * (0.04 + 0.12 * uCurrent);
    float cty = (luv.y - 0.18) * 11.0;
    col += hiSoft() * exp(-cty * cty) * (0.012 + 0.04 * uCurrent);
  }

  // --- image zoom: a focus ring around the centre frame ---------------------
  if (uKind == 58) {
    vec2 iq = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    float irr = length(iq);
    float ird = (irr - 0.32) * 8.0;
    col += hiSoft() * exp(-ird * ird) * (0.035 + 0.12 * uCurrent + 0.04 * fill);
  }

  // --- divider: a meniscus highlight along the centre line ------------------
  if (uKind == 59) {
    float ly = luv.y - 0.5;
    col += hiSoft() * exp(-ly * ly * 64.0) * (0.08 + 0.1 * fill);
    float lx = (luv.x - 0.5) * aspect;
    col += hiMix(0.3) * exp(-lx * lx * 1.6) * 0.03;
  }

  // --- scroll area: edge sheen at the top and bottom of the viewport ---------
  if (uKind == 60) {
    float stv = luv.y * 9.0;
    float sbv = (1.0 - luv.y) * 9.0;
    col += hiSoft() * (exp(-stv * stv * 1.4) + exp(-sbv * sbv * 1.4)) * (0.028 + 0.05 * uCurrent);
  }

  // --- split panels: a glowing seam at the draggable handle ------------------
  if (uKind == 61) {
    float spx = (luv.x - uFocus) * aspect;
    col += hiMix(0.4) * exp(-spx * spx * 260.0) * (0.1 + 0.16 * uCurrent);
    col += hiSoft() * exp(-spx * spx * 16.0) * (0.02 + 0.06 * uCurrent);
  }

  // --- back to top: a round progress ring around the button ------------------
  if (uKind == 62) {
    vec2 bq = (luv - vec2(0.5, 0.5)) * 2.0;
    float brr = length(bq);
    float brd = (brr - 0.78) * 10.0;
    col += hiMix(0.35) * exp(-brd * brd) * (0.14 + 0.22 * fill);
    col *= mix(0.92, 1.0, fill);
  }

  // --- sticky header: a thin top sheen that deepens when condensed ----------
  if (uKind == 63) {
    float sk = smoothstep(0.22, 0.0, luv.y);
    col += hiSoft() * sk * (0.05 + 0.08 * fill + 0.05 * uCurrent);
    float sx2 = (luv.x - 0.5) * aspect;
    col += hiMix(0.3) * exp(-sx2 * sx2 * 1.4) * 0.025;
  }

  // --- wave divider: layered sine crests across the strip -------------------
  if (uKind == 64) {
    float wy = 0.5 + 0.16 * sin(luv.x * 9.0 + uTime * 0.8) + 0.07 * sin(luv.x * 17.0 - uTime * 1.1);
    float wd = (luv.y - wy) * 18.0;
    col += hiMix(0.35) * exp(-wd * wd) * (0.08 + 0.1 * uCurrent);
    col += hiSoft() * smoothstep(0.55, 0.0, luv.y) * 0.035;
  }

  // --- water-level gauge: concentric depth rings around the vessel centre ---
  if (uKind == 65) {
    vec2 gq = (luv - vec2(0.5, 0.5)) * 2.0;
    float gr = length(gq);
    float gd = (gr - (0.55 + 0.18 * fill)) * 9.0;
    col += hiMix(0.35) * exp(-gd * gd) * (0.08 + 0.12 * fill);
    col += hiSoft() * exp(-gr * gr * 3.0) * 0.03;
  }

  // --- bubble loader: soft rising bubble glints ------------------------------
  if (uKind == 66) {
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 bp = vec2(0.28 + 0.22 * fi + 0.04 * sin(uTime * 0.9 + fi * 2.1), fract(0.2 + 0.27 * fi + uTime * 0.09) - 0.1);
      float bd = length((luv - bp) * vec2(aspect, 1.0));
      col += hiMix(0.4) * smoothstep(0.075, 0.02, bd) * (0.1 + 0.08 * uCurrent);
      col += vec3(1.0, 0.99, 0.94) * smoothstep(0.032, 0.0, length(luv - bp - vec2(-0.022, -0.03))) * 0.16;
    }
  }

  // --- drip tooltip: a hanging droplet below the top edge --------------------
  if (uKind == 67) {
    vec2 dq = (luv - vec2(0.5, 0.72)) * vec2(aspect * 0.9, 1.0);
    float dd = length(dq);
    col += hiMix(0.4) * smoothstep(0.16, 0.04, dd) * (0.09 + 0.12 * fill);
    vec2 dr = luv - vec2(0.5, 0.22);
    col += hiSoft() * exp(-dot(dr, dr) * 40.0) * 0.04;
  }

  // --- fountain menu: three upward jets at the trigger -----------------------
  if (uKind == 68) {
    for (int i = -1; i <= 1; i++) {
      float fi = float(i);
      float fx = (luv.x - 0.5) * aspect - fi * 0.16;
      float fr = (luv.y - (0.45 + 0.12 * cos(fi * 1.4))) * 1.8;
      col += hiSoft() * exp(-fx * fx * 34.0 - fr * fr * 6.0) * (0.06 + 0.08 * fill + 0.05 * uCurrent);
    }
    float crest = (luv.y - 0.36) * 22.0;
    col += hiMix(0.35) * exp(-crest * crest) * 0.06;
  }

  // --- stream list: flowing vertical current streaks -------------------------
  if (uKind == 69) {
    float stx = (luv.x - 0.12) * aspect * 1.2 + 0.08 * sin(luv.y * 5.0 + uTime * 0.5);
    col += hiSoft() * exp(-stx * stx * 7.0) * (0.04 + 0.06 * fill);
    float sty = fract(luv.y * 2.0 - uTime * 0.12);
    col += hiMix(0.3) * smoothstep(0.16, 0.0, abs(sty - 0.5)) * 0.025;
  }

  // --- puddle dialog: a spreading ripple in the panel centre -----------------
  if (uKind == 70) {
    vec2 pq = (luv - vec2(0.5, 0.5)) * vec2(aspect, 1.0) * 1.6;
    float pr = length(pq);
    float phase = fract(pr * 1.6 - uTime * 0.1);
    col += hiMix(0.35) * smoothstep(0.14, 0.0, abs(phase - 0.35)) * (0.05 + 0.08 * fill);
    col += hiSoft() * exp(-pr * pr * 1.8) * 0.035;
  }

  // --- frozen state: cool crystalline streaks across the ice ----------------
  if (uKind == 71) {
    float icy = sin(luv.x * aspect * 7.0 + luv.y * 4.0) * 0.5 + 0.5;
    float ice = pow(icy, 6.0) * smoothstep(0.9, 0.15, luv.y);
    col += vec3(0.84, 0.96, 1.0) * ice * (0.07 + 0.05 * uCurrent);
    col += vec3(0.9, 0.98, 1.0) * smoothstep(0.16, 0.0, luv.y) * 0.06;
  }

  // --- rain layer: diagonal falling streaks ----------------------------------
  if (uKind == 72) {
    float rx = (luv.x + luv.y * 0.22 + uTime * 0.04) * 11.0;
    float streak = pow(max(0.0, sin(rx * 3.14159)), 14.0);
    float fall = fract(luv.y * 2.2 + uTime * 0.35);
    col += hiSoft() * streak * smoothstep(0.75, 0.1, fall) * (0.06 + 0.06 * uCurrent);
    float mist = smoothstep(0.35, 0.0, luv.y);
    col += hiMix(0.3) * mist * 0.03;
  }

  // --- tide chart: a travelling swell along the lower half -------------------
  if (uKind == 73) {
    float ty2 = 0.68 + 0.07 * sin(luv.x * 8.0 + uTime * 0.6) + 0.035 * sin(luv.x * 15.0 - uTime * 0.9);
    float td = (luv.y - ty2) * 20.0;
    col += hiMix(0.35) * exp(-td * td) * (0.07 + 0.09 * fill);
    col += hiSoft() * smoothstep(ty2, 1.0, luv.y) * 0.04;
  }

  // --- hover lens: a meniscus ring, a soft centre and a small glint --------
  if (hoverAmt > 0.001) {
    // Deepen the water slightly under the lens so any label keeps its contrast.
    col *= mix(1.0, 0.88, hoverAmt);
    float ringD = (hoverR - 0.3) * 5.2;
    col += hiMix(0.35) * exp(-ringD * ringD) * 0.12 * hoverAmt;
    col += hiSoft() * exp(-hoverR * hoverR * 4.0) * 0.04 * hoverAmt;
    vec2 gl = hoverD - vec2(-0.09, -0.1);
    col += vec3(1.0, 0.99, 0.94) * exp(-dot(gl, gl) * 55.0) * 0.17 * hoverAmt;
  }

  // --- light, rim and edge ------------------------------------------------
  vec3 N = normalize(vec3(-slope.x, -slope.y, 1.0));
  vec3 L = normalize(vec3(-0.38, -0.72, 0.58));
  float spec = pow(max(dot(N, L), 0.0), 28.0);
  // Text-bearing pools keep a quieter highlight so labels stay legible over the water.
  spec *= (uKind == 5) ? 0.12 : mix(1.0, 0.3, textQuiet);
  col += vec3(1.0, 0.99, 0.94) * spec * (0.55 + 0.5 * waveEnergy);

  float topness = smoothstep(0.1, 0.95, 0.5 - vRel.y / uPoolSize.y);
  float rim = smoothstep(1.7, 0.25, abs(d + 1.0));
  if (isProgress) {
    // Defined vessel rim for the trough: a deep-token inner outline and a
    // crisper top glint keep the resting bar legible on near-white pages
    // without an opaque track; the centre stays clear refracted water.
    float rimLine = smoothstep(2.2, 0.15, abs(d + 1.15));
    col = mix(col, uDeep, rimLine * 0.34);
  }
  col += hiMix(0.45) * rim * (0.1 + 0.18 * topness) * (isProgress ? 1.15 : 1.0);

  float bottomness = smoothstep(0.0, 0.95, 0.5 + vRel.y / uPoolSize.y);
  float edgeDark = smoothstep(4.5, 0.0, abs(d + 0.6));
  col *= 1.0 - 0.2 * edgeDark * bottomness;

  col = clamp(col, 0.0, 1.0);
  float alpha = mask * 0.985 * clamp(uAlpha, 0.0, 1.0);
  outColor = vec4(col * alpha, alpha);
}
`;

export const SPILL_FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;

in vec2 vRel;
in vec2 vPage;
out vec4 outColor;

uniform sampler2D uBackdrop;
uniform vec2 uCanvasSize;
uniform vec2 uWindowOrigin;
uniform vec2 uWindowSize;
uniform vec2 uPoolSize;
uniform float uSpillTime;
uniform float uDpr;
uniform vec3 uTint;
uniform vec3 uDeep;
uniform vec3 uHi;

${COMMON}

vec3 hiMix(float t) { return mix(uHi, vec3(1.0), clamp(t, 0.0, 1.0)); }

const float GRAV = 520.0;

void addDroplet(inout float dAll, vec2 p, float t, vec2 start, vec2 vel, float r0, float delay) {
  float tau = t - delay;
  if (tau <= 0.001 || tau >= 1.48) return;
  vec2 pos = start + vel * tau + vec2(0.0, 0.5 * GRAV * tau * tau);
  float env = smoothstep(0.0, 0.055, tau) * (1.0 - smoothstep(1.12, 1.42, tau));
  float r = r0 * env;
  if (r < 0.25) return;
  vec2 v = vel + vec2(0.0, GRAV * tau);
  float sp = length(v);
  vec2 dir = v / max(sp, 0.0001);
  float tail = min(sp * 0.045, 15.0) * env;
  float d = length(p - pos) - r;
  d = smin(d, sdSegment(p, pos - dir * tail, pos) - r * 0.56, 2.0);
  dAll = smin(dAll, d, 2.2);
}

void addStream(inout float dAll, vec2 p, float t, float x, float bottomY, float delay, float r0) {
  float tau = clamp((t - delay) / 1.06, 0.0, 1.0);
  if (tau <= 0.0 || tau >= 0.999) return;
  float rise = smoothstep(0.0, 0.14, tau);
  float fade = 1.0 - smoothstep(0.7, 1.0, tau);
  float r = r0 * rise * fade;
  if (r < 0.2) return;
  float yHead = bottomY - 5.0 + 62.0 * pow(tau, 1.4);
  yHead += sin(tau * 9.0 + x * 0.07) * 1.6;
  float d = sdSegment(p, vec2(x, bottomY - 9.0), vec2(x, yHead)) - r;
  d = smin(d, length(p - vec2(x, yHead)) - r * 1.3, 3.5);
  dAll = smin(dAll, d, 5.0);
}

float spillSDF(vec2 p, float t, float hw, float hh) {
  vec2 halfP = vec2(hw, hh);
  float d0 = sdCapsule(p, halfP);

  // Water swells just past the rim, then settles back into the pool.
  float swell = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.92, 1.3, t));
  float bulge = swell * (5.2 + 1.7 * sin(p.x * 0.085 + t * 10.0) * sin(p.y * 0.11 - t * 8.0) + 0.8);
  float dAll = d0 - bulge;

  // A modest lip of water rising around the top rim.
  float cr = 13.0 * swell;
  if (cr > 0.4) {
    float c1 = length(p - vec2(0.0, -hh + 8.0 - 4.0 * swell)) - cr;
    dAll = smin(dAll, c1, 12.0);
    float c2 = length(p - vec2(-hw * 0.56, -hh + 9.0 - 2.0 * swell)) - cr * 0.62;
    dAll = smin(dAll, c2, 9.0);
    float c3 = length(p - vec2(hw * 0.56, -hh + 9.0 - 2.0 * swell)) - cr * 0.62;
    dAll = smin(dAll, c3, 9.0);
    float c4 = length(p - vec2(-hw + 4.0, 2.0)) - cr * 0.42;
    dAll = smin(dAll, c4, 9.0);
    float c5 = length(p - vec2(hw - 4.0, 2.0)) - cr * 0.42;
    dAll = smin(dAll, c5, 9.0);
  }

  // Water pouring off the lower lip.
  addStream(dAll, p, t, -hw * 0.72, hh, 0.05, 5.2);
  addStream(dAll, p, t, -hw * 0.34, hh, 0.10, 4.2);
  addStream(dAll, p, t,  hw * 0.03, hh, 0.02, 6.2);
  addStream(dAll, p, t,  hw * 0.40, hh, 0.08, 4.4);
  addStream(dAll, p, t,  hw * 0.74, hh, 0.04, 5.0);

  // Ballistic droplets: up and sideways, then falling under gravity.
  addDroplet(dAll, p, t, vec2(-hw * 0.56, -hh + 4.0), vec2(-82.0, -226.0), 8.8, 0.02);
  addDroplet(dAll, p, t, vec2(-hw * 0.16, -hh + 2.0), vec2(-34.0, -274.0), 10.5, 0.00);
  addDroplet(dAll, p, t, vec2( hw * 0.22, -hh + 2.0), vec2( 40.0, -262.0), 8.2, 0.03);
  addDroplet(dAll, p, t, vec2( hw * 0.58, -hh + 5.0), vec2( 96.0, -218.0), 9.4, 0.05);
  addDroplet(dAll, p, t, vec2( hw * 0.80, -4.0), vec2( 92.0, -150.0), 7.2, 0.08);
  addDroplet(dAll, p, t, vec2(-hw * 0.80, -4.0), vec2(-90.0, -160.0), 7.6, 0.06);
  addDroplet(dAll, p, t, vec2( hw * 0.40, -hh + 2.0), vec2( 22.0, -290.0), 6.0, 0.10);
  addDroplet(dAll, p, t, vec2(-hw * 0.34, -hh + 2.0), vec2(-48.0, -286.0), 6.4, 0.12);
  addDroplet(dAll, p, t, vec2( hw * 0.74, hh - 8.0), vec2( 78.0, -198.0), 6.6, 0.05);
  addDroplet(dAll, p, t, vec2(-hw * 0.74, hh - 8.0), vec2(-78.0, -190.0), 6.2, 0.07);

  return dAll;
}

void main() {
  float t = uSpillTime;
  float hw = uPoolSize.x * 0.5;
  float hh = uPoolSize.y * 0.5;
  float d0 = sdCapsule(vRel, vec2(hw, hh));
  float d = spillSDF(vRel, t, hw, hh);

  // The screen-space derivative of the distance field is the outward normal
  // of the spill shape — the same domed-lens gradient the old four extra SDF
  // samples gave, at one fifth of the fragment cost.  vRel.y points down while
  // window y points up, hence the negated dFdy.
  vec2 g = vec2(dFdx(d), -dFdy(d)) * uDpr;
  float gl = length(g);
  if (gl > 1.8) g *= 1.8 / gl;

  float aa = 0.8 / max(uDpr, 1.0) + 0.16;
  float outside = smoothstep(-0.4, 1.0, d0);
  float mask = (1.0 - smoothstep(-aa, aa, d)) * outside;
  if (mask <= 0.002) {
    outColor = vec4(0.0);
    return;
  }

  vec2 slope = -g * 0.7;
  slope += vec2(sin(vRel.y * 0.11 + t * 7.0), cos(vRel.x * 0.09 - t * 6.0)) * 0.08;

  float depth = clamp(-d / 11.0, 0.0, 1.0);
  vec2 offPx = -slope * 15.0;
  float offLen = length(offPx);
  if (offLen > 16.0) offPx *= 16.0 / offLen;

  vec2 pageUv = (vPage - uWindowOrigin) / uWindowSize;
  vec2 duv = offPx / uWindowSize;
  vec3 refr = vec3(
    texture(uBackdrop, clamp(pageUv + duv * 1.07, vec2(0.001), vec2(0.999))).r,
    texture(uBackdrop, clamp(pageUv + duv, vec2(0.001), vec2(0.999))).g,
    texture(uBackdrop, clamp(pageUv + duv * 0.93, vec2(0.001), vec2(0.999))).b
  );

  float deep = smoothstep(0.0, 1.0, depth);
  vec3 col = refr;
  col *= mix(vec3(1.0), uTint, 0.42 + deep * 0.3);
  col = mix(col, uDeep * vec3(1.2, 1.15, 1.12), 0.2 + deep * 0.25);

  vec2 cp = vRel * 0.048 + vec2(-t * 0.9, t * 0.35);
  float caust = causticPattern(cp, t * 2.2 + 0.6);
  col += uHi * vec3(0.917, 1.0, 0.99) * caust * (0.22 + 0.28 * deep);

  vec3 N = normalize(vec3(-slope.x, -slope.y, 1.0));
  vec3 L = normalize(vec3(-0.36, -0.74, 0.56));
  float spec = pow(max(dot(N, L), 0.0), 22.0);
  col += vec3(1.0, 0.99, 0.94) * spec * 0.85;

  float rim = smoothstep(1.8, 0.25, abs(d + 1.0));
  col += hiMix(0.45) * rim * 0.22;

  col = clamp(col, 0.0, 1.0);
  float alpha = mask * 0.97;
  outColor = vec4(col * alpha, alpha);
}
`;

// Per-kind pool fragment sources.  POOL_FRAG carries one `if (uKind == N)`
// accent block per kind plus a long chain of uniform `uKind` branches (shape,
// depth floor, text quieting).  Every per-kind program previously kept all of
// those branches, so each kind was a ~26 KB fragment shader that ANGLE/FXC
// took ~0.5 s to compile the first time a pool of that kind scrolled into view.
// The split + specialization below produces a ~9 KB program per kind with the
// dead branches folded out at build time and the same pixel output.  Falls back
// to the unsplit source if the marker comments are absent.
const WF_POOL_CIRCLE_KINDS = new Set([48, 49, 62]);
const WF_POOL_ROUND_KINDS = new Set([
  13, 14, 19, 20, 28, 31, 33, 34, 37, 40, 44, 45, 47,
  50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 63, 64, 65, 66, 69, 72, 73,
]);
const WF_POOL_CORNER_26_KINDS = new Set([14, 19]);
const WF_POOL_DEEP_MIN = Object.freeze({
  3: 0.6, 5: 0.78, 6: 0.5, 7: 0.56, 8: 0.64, 11: 0.5, 12: 0.58, 13: 0.62,
  14: 0.5, 15: 0.58, 16: 0.58, 17: 0.56, 18: 0.54, 19: 0.58, 20: 0.64,
  21: 0.5, 22: 0.5, 23: 0.5, 24: 0.5, 25: 0.5, 26: 0.5, 27: 0.5, 28: 0.56,
  30: 0.56, 31: 0.6, 32: 0.6, 33: 0.6, 34: 0.58, 35: 0.58, 36: 0.58,
  37: 0.56, 38: 0.6, 39: 0.56, 40: 0.56, 41: 0.54, 42: 0.58, 43: 0.58,
  44: 0.6, 45: 0.5, 46: 0.5, 47: 0.5, 48: 0.46, 49: 0.42, 50: 0.62,
  51: 0.58, 52: 0.56, 53: 0.58, 54: 0.5, 55: 0.46, 56: 0.58, 57: 0.54,
  58: 0.46, 59: 0.5, 60: 0.54, 61: 0.52, 62: 0.5, 63: 0.54, 64: 0.5,
  65: 0.52, 66: 0.54, 67: 0.56, 68: 0.56, 69: 0.56, 70: 0.58, 71: 0.5,
  72: 0.52, 73: 0.54,
});
const WF_POOL_QUIET_KINDS = new Set([
  0, 3, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
  26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 47,
  48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 65, 66, 67,
  68, 69, 70, 71, 73,
]);

const WF_POOL_KIND_SPLIT = (() => {
  const src = POOL_FRAG;
  const regionStart = src.indexOf('  // --- slider channel');
  const regionEnd = src.indexOf('  // --- hover lens', regionStart);
  if (regionStart < 0 || regionEnd < 0) return null;
  const blocks = [];
  const re = /^  if \(uKind == (\d+)\) \{/gm;
  re.lastIndex = regionStart;
  let m;
  while ((m = re.exec(src)) && m.index < regionEnd) {
    let depth = 0;
    let i = m.index + m[0].length - 1;
    let end = -1;
    while (i < regionEnd) {
      const ch = src[i];
      if (ch === '/' && src[i + 1] === '/') {
        const nl = src.indexOf('\n', i);
        if (nl < 0 || nl >= regionEnd) break;
        i = nl + 1;
        continue;
      }
      if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
      i += 1;
    }
    if (end < 0) return null;
    blocks.push({ kind: Number(m[1]), start: m.index, end });
    re.lastIndex = end;
  }
  if (!blocks.length) return null;
  return { src, regionStart, regionEnd, blocks };
})();

const WF_POOL_KIND_CACHE = new Map();

function specializePoolFrag(source, kind) {
  const circle = WF_POOL_CIRCLE_KINDS.has(kind);
  const round = WF_POOL_ROUND_KINDS.has(kind);
  const radius = circle
    ? 'min(halfP.x, halfP.y)'
    : round
      ? `min(${WF_POOL_CORNER_26_KINDS.has(kind) ? '26.0' : '24.0'}, min(halfP.x, halfP.y))`
      : 'halfP.y';
  const shape = circle
    ? 'length(p) - min(halfP.x, halfP.y)'
    : round
      ? 'sdRoundBox(p, halfP, shapeRadius(halfP))'
      : 'sdCapsule(p, halfP)';
  const quiet = WF_POOL_QUIET_KINDS.has(kind) ? '1.0' : '0.0';
  const spec = kind === 5 ? '0.12' : WF_POOL_QUIET_KINDS.has(kind) ? '0.3' : '1.0';
  const deepMin = WF_POOL_DEEP_MIN[kind] || 0;

  let out = source;
  out = out.replace(
    /float shapeRadius\(vec2 halfP\) \{[\s\S]*?\n\}/,
    `float shapeRadius(vec2 halfP) {\n  return ${radius};\n}`
  );
  out = out.replace(
    /float sdPoolShape\(vec2 p, vec2 halfP\) \{[\s\S]*?\n\}/,
    `float sdPoolShape(vec2 p, vec2 halfP) {\n  return ${shape};\n}`
  );
  out = out.replace(/^[ \t]*if \(uKind == \d+\) deepAmt = max\(deepAmt, [0-9.]+\);\r?\n/gm, '');
  if (deepMin > 0) {
    out = out.replace(
      /^([ \t]*float deepAmt = [^\n]*)$/m,
      `$1\n  deepAmt = max(deepAmt, ${deepMin.toFixed(2)});`
    );
  }
  out = out.replace(/^[ \t]*float textQuiet = [^\n]*$/m, `  float textQuiet = ${quiet};`);
  out = out.replace(
    'spec *= (uKind == 5) ? 0.12 : mix(1.0, 0.3, textQuiet);',
    `spec *= ${spec};`
  );
  out = out.replace(/^[ \t]*uniform int uKind;[^\n]*\r?\n/m, '');
  out = out.replace(/\buKind\b/g, String(kind));
  return out
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, '').trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

export function poolFragForKind(kind) {
  const split = WF_POOL_KIND_SPLIT;
  if (!split) return POOL_FRAG;
  const key = Number(kind) || 0;
  const cached = WF_POOL_KIND_CACHE.get(key);
  if (cached) return cached;
  let out = split.src.slice(0, split.regionStart);
  let pos = split.regionStart;
  for (const block of split.blocks) {
    out += split.src.slice(pos, block.start);
    if (block.kind === key) out += split.src.slice(block.start, block.end);
    pos = block.end;
  }
  out += split.src.slice(pos);
  out = specializePoolFrag(out, key);
  WF_POOL_KIND_CACHE.set(key, out);
  return out;
}

// One parameterized program for browsers without KHR_parallel_shader_compile
// (Firefox): compiling a separate per-kind program serially blocks the main
// thread ~0.1 s per kind (~7 s for all 73 kinds).  Folding the per-kind shape,
// depth-floor, text-quieting and highlight constants into uniforms lets one
// program serve every kind with the same pixel output.  Cached after first use.
let WF_POOL_UNIVERSAL_SRC = null;

export function poolFragForAllKinds() {
  if (WF_POOL_UNIVERSAL_SRC) return WF_POOL_UNIVERSAL_SRC;
  let out = POOL_FRAG;
  out = out.replace(
    /float shapeRadius\(vec2 halfP\) \{[\s\S]*?\n\}/,
    `float shapeRadius(vec2 halfP) {
  if (uShapeMode == 3) return min(halfP.x, halfP.y);
  if (uShapeMode >= 1) return min(uShapeRadius, min(halfP.x, halfP.y));
  return halfP.y;
}`
  );
  out = out.replace(
    /float sdPoolShape\(vec2 p, vec2 halfP\) \{[\s\S]*?\n\}/,
    `float sdPoolShape(vec2 p, vec2 halfP) {
  if (uShapeMode == 3) return length(p) - min(halfP.x, halfP.y);
  if (uShapeMode >= 1) return sdRoundBox(p, halfP, shapeRadius(halfP));
  return sdCapsule(p, halfP);
}`
  );
  out = out.replace(/^[ \t]*if \(uKind == \d+\) deepAmt = max\(deepAmt, [0-9.]+\);\r?\n/gm, '');
  out = out.replace(
    /^([ \t]*float deepAmt = [^\n]*)$/m,
    '$1\n  deepAmt = max(deepAmt, uDeepMin);'
  );
  out = out.replace(/^[ \t]*float textQuiet = [^\n]*$/m, '  float textQuiet = uTextQuiet;');
  out = out.replace(
    'spec *= (uKind == 5) ? 0.12 : mix(1.0, 0.3, textQuiet);',
    'spec *= uSpecMul;'
  );
  out = out.replace(
    /^([ \t]*uniform int uKind;[^\n]*)$/m,
    `$1
uniform int uShapeMode;
uniform float uShapeRadius;
uniform float uDeepMin;
uniform float uTextQuiet;
uniform float uSpecMul;`
  );
  out = out
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, '').trim())
    .filter((line) => line.length > 0)
    .join('\n');
  WF_POOL_UNIVERSAL_SRC = out;
  return out;
}

const WF_POOL_PARAM_CACHE = [];

export function poolKindUniforms(kind) {
  const key = Number(kind) || 0;
  const cached = WF_POOL_PARAM_CACHE[key];
  if (cached) return cached;
  const circle = WF_POOL_CIRCLE_KINDS.has(key);
  const round = WF_POOL_ROUND_KINDS.has(key);
  const quiet = WF_POOL_QUIET_KINDS.has(key);
  const params = {
    shapeMode: circle ? 3 : round ? (WF_POOL_CORNER_26_KINDS.has(key) ? 2 : 1) : 0,
    shapeRadius: WF_POOL_CORNER_26_KINDS.has(key) ? 26 : 24,
    deepMin: WF_POOL_DEEP_MIN[key] || 0,
    textQuiet: quiet ? 1 : 0,
    specMul: key === 5 ? 0.12 : quiet ? 0.3 : 1,
  };
  WF_POOL_PARAM_CACHE[key] = params;
  return params;
}
