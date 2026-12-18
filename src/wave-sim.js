/**
 * WaveSim — a small 2D height-field wave simulation for one water pool.
 *
 * The field lives in normalized pool space but is stepped on a coarse grid
 * (96 × 28 cells for a button pool, 128 × 26 for a slider channel).  Edges are pinned to zero,
 * which makes waves reflect off the rim.  Damping removes energy until the
 * field falls under a threshold, at which point the whole field is snapped
 * to zero so the pool truly rests (and the renderer can stop its frame loop).
 *
 * Height values are unitless.  The shader scales them into CSS pixels.
 */

const TAU = Math.PI * 2;

function clampSim(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class WaveSim {
  constructor({ cols, rows, damping = 0.9915, waveSpeed = 0.112, threshold = 2.0e-4, stepHz = 120, maxSubsteps = 6 }) {
    this.cols = cols;
    this.rows = rows;
    this.size = cols * rows;
    this.cur = new Float32Array(this.size);
    this.prev = new Float32Array(this.size);
    this.next = new Float32Array(this.size);
    this.damping = damping;
    this.c2 = waveSpeed;
    this.threshold = threshold;
    this.stepDt = 1 / stepHz;
    this.maxSubsteps = maxSubsteps;

    this.energy = 0;
    this.still = true;
    this.fresh = false;
    this.textureDirty = true;
    this.stepCount = 0;
    this.accumulator = 0;
  }

  clear() {
    this.cur.fill(0);
    this.prev.fill(0);
    this.next.fill(0);
    this.energy = 0;
    this.still = true;
    this.fresh = false;
    this.textureDirty = true;
    this.accumulator = 0;
  }

  /**
   * Advance the simulation on fixed 1/120 s substeps (up to maxSubsteps per
   * animation frame).  Call once per animation frame while the pool is active.
   * Returns true when numerical work was done this call.
   */
  tick(dt) {
    if (this.still) return false;
    this.accumulator += Math.min(dt, 0.05);
    const stepDt = this.stepDt;
    let steps = 0;
    let worked = false;

    while (this.accumulator >= stepDt && steps < this.maxSubsteps) {
      this.accumulator -= stepDt;
      steps += 1;
      worked = true;
      const alive = this.#stepOnce();
      if (!alive) break;
    }

    if (this.accumulator > stepDt * 4) this.accumulator = 0;
    return worked || !this.still;
  }

  #stepOnce() {
    const { cols, rows, cur, prev, next, c2, damping } = this;
    next.fill(0);

    let energySum = 0;
    const innerCols = cols - 2;

    for (let y = 1; y < rows - 1; y += 1) {
      let i = y * cols + 1;
      for (let x = 1; x < cols - 1; x += 1, i += 1) {
        const h = cur[i];
        const lap = cur[i - 1] + cur[i + 1] + cur[i - cols] + cur[i + cols] - 4 * h;
        const val = (2 * h - prev[i] + c2 * lap) * damping;
        next[i] = val;

        const vel = val - h;
        const gx = cur[i + 1] - cur[i - 1];
        const gy = cur[i + cols] - cur[i - cols];
        energySum += vel * vel + 0.16 * (gx * gx + gy * gy) + 0.002 * h * h;
      }
    }

    // Rotate buffers: prev <- cur, cur <- next, next <- old prev.
    this.prev = cur;
    this.cur = next;
    this.next = prev;

    this.energy = energySum / Math.max(1, innerCols * (rows - 2));
    this.stepCount += 1;
    this.textureDirty = true;

    if (this.energy < this.threshold) {
      // A field that was just stamped always gets one step to evolve: a light,
      // smooth wake (e.g. a short hover on a small pool) can start marginally
      // below the rest threshold and would otherwise be discarded before its
      // first oscillation.  After that one step the normal rest test applies.
      if (this.fresh) {
        this.fresh = false;
        return true;
      }
      this.clear();
      return false;
    }
    this.fresh = false;
    return true;
  }

  /**
   * Add a Gaussian splash (plus optional positive ring) to the field.
   * Coordinates are normalized pool coordinates (0..1, top-left origin).
   * Sizes are given in CSS pixels so waves stay round on non-square pools.
   */
  stamp(u, v, {
    amp = -0.3,
    sigmaPx = 10,
    ring = 0,
    ringRadiusPx = 0,
    poolW = 250,
    poolH = 68,
    prevFactor = 0.8,
  } = {}) {
    const { cols, rows, cur, prev } = this;
    const gx = clampSim(u, 0.02, 0.98) * (cols - 1);
    const gy = clampSim(v, 0.06, 0.94) * (rows - 1);
    const cellW = poolW / (cols - 1);
    const cellH = poolH / (rows - 1);
    const px = gx * cellW;
    const py = gy * cellH;

    const sigma = Math.max(1.2, sigmaPx);
    const inv2s2 = 1 / (2 * sigma * sigma);
    const ringR = ringRadiusPx > 0 ? ringRadiusPx : sigma * 1.8;
    const ringS = Math.max(2.2, sigma * 0.72);
    const inv2rs2 = 1 / (2 * ringS * ringS);
    const reach = Math.ceil(Math.max(sigma * 3.2, ring !== 0 ? ringR + ringS * 3.2 : 0));

    const minX = Math.max(1, Math.floor(gx - reach / Math.max(cellW, 0.5)));
    const maxX = Math.min(cols - 2, Math.ceil(gx + reach / Math.max(cellW, 0.5)));
    const minY = Math.max(1, Math.floor(gy - reach / Math.max(cellH, 0.5)));
    const maxY = Math.min(rows - 2, Math.ceil(gy + reach / Math.max(cellH, 0.5)));

    if (maxX < minX || maxY < minY) return;

    for (let y = minY; y <= maxY; y += 1) {
      const dy = y * cellH - py;
      let i = y * cols + minX;
      for (let x = minX; x <= maxX; x += 1, i += 1) {
        const dx = x * cellW - px;
        const r2 = dx * dx + dy * dy;
        let shape = Math.exp(-r2 * inv2s2);
        if (ring !== 0) {
          const dr = Math.sqrt(r2) - ringR;
          shape += ring * Math.exp(-(dr * dr) * inv2rs2);
        }
        const add = amp * shape;
        cur[i] += add;
        prev[i] += add * prevFactor;
      }
    }

    this.still = false;
    this.fresh = true;
    this.textureDirty = true;
    if (this.energy === 0) this.energy = 1e-3;
  }

  /** A press: a strong dimple with a raised ring that rolls outward. */
  splash(u, v, opts = {}) {
    this.stamp(u, v, {
      amp: -1.15,
      sigmaPx: 9.5,
      ring: 0.34,
      ringRadiusPx: 19,
      prevFactor: 0.55,
      ...opts,
    });
  }

  /** A low, long trough left along a dragging or hovering pointer path. */
  wakeSegment(u0, v0, u1, v1, opts = {}) {
    const poolW = opts.poolW || 250;
    const poolH = opts.poolH || 68;
    const dist = Math.hypot((u1 - u0) * poolW, (v1 - v0) * poolH);
    const spacing = opts.spacingPx || 4.2;
    const steps = Math.max(1, Math.min(28, Math.ceil(dist / spacing)));
    const { amp = -0.16, sigmaPx = 9.5, ring = 0.07, ringRadiusPx = 15, prevFactor = 0.9 } = opts;

    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      this.stamp(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, {
        amp,
        sigmaPx,
        ring,
        ringRadiusPx,
        prevFactor,
        poolW,
        poolH,
      });
    }
  }

  /** The moving thumb piles water up in front of it and dips behind. */
  pushObstacle(thumbU, dir, strength, opts = {}) {
    const poolW = opts.poolW || 320;
    const poolH = opts.poolH || 64;
    const aheadU = clampSim(thumbU + dir * (opts.aheadPx || 29) / poolW, 0.03, 0.97);
    const behindU = clampSim(thumbU - dir * (opts.behindPx || 21) / poolW, 0.03, 0.97);
    const s = clampSim(strength, 0.2, 1.2);
    this.stamp(aheadU, 0.5, {
      amp: 0.52 * s,
      sigmaPx: 11,
      ring: 0.12,
      ringRadiusPx: 17,
      prevFactor: 0.7,
      poolW,
      poolH,
    });
    this.stamp(behindU, 0.5, {
      amp: -0.22 * s,
      sigmaPx: 9.5,
      ring: 0,
      prevFactor: 0.85,
      poolW,
      poolH,
    });
  }
}

export { TAU };
