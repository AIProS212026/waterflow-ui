/**
 * Waterflow UI — public entry point.
 *
 * Declarative usage needs no JavaScript at all: add the stylesheet and this
 * module, then mark up real controls with [data-water]:
 *
 *   <link rel="stylesheet" href="waterflow.css">
 *   <button data-water>Dive in</button>
 *   <input type="range" data-water>
 *   <script type="module" src="waterflow.js"></script>
 *
 * On DOMContentLoaded the module finds every unclaimed [data-water] control,
 * groups them by their nearest [data-water-root] ancestor (or <body>) and
 * mounts one shared WebGL2 canvas per root.  Call init() from a module script
 * (which runs before DOMContentLoaded) for explicit control or to pass options.
 */

const version = '0.2.0';

const waterflowInstances = [];

function waterflowUnregisterInstance(instance) {
  const index = waterflowInstances.indexOf(instance);
  if (index >= 0) waterflowInstances.splice(index, 1);
}

function waterflowRootFor(target) {
  if (typeof document === 'undefined') {
    throw new Error('Waterflow.init requires a browser DOM (document is not available in this environment)');
  }
  if (target === undefined || target === null) return document.body;
  if (typeof target === 'string') {
    const found = document.querySelector(target);
    if (!found) throw new Error(`Waterflow.init: root not found: ${target}`);
    return found;
  }
  if (target && target.nodeType === 1) return target;
  throw new Error('Waterflow.init: root must be an Element or a CSS selector');
}

/**
 * Initialise Waterflow on a capture root.
 *
 * Calling init() again for the same root returns the existing instance
 * (idempotent).  Destroy that instance first to re-initialise with new
 * options.
 *
 * @param {object|string|Element} [options]
 * @returns {WaterflowInstance}
 */
function init(options = {}) {
  const opts = typeof options === 'string' || (options && options.nodeType === 1) ? { root: options } : options || {};
  const root = waterflowRootFor(opts.root);
  const existing = waterflowInstances.find((instance) => !instance.state.destroyed && instance.root === root);
  if (existing) return existing;
  const instance = new WaterflowInstance({ ...opts, root });
  waterflowInstances.push(instance);
  return instance;
}

/** All live Waterflow instances, in creation order. */
function getInstances() {
  return waterflowInstances.filter((instance) => !instance.state.destroyed);
}

/**
 * Show the full-viewport water launch screen.
 *
 * Self-contained: it does not need init().  Its start control is the library's
 * own Button component (a private, unregistered WaterflowInstance that is
 * destroyed with the overlay), so it looks, fills, spills and behaves like
 * every other button in the library.  The returned controller has skip(),
 * destroy() and debug().  Calling launch() without a browser DOM throws a
 * descriptive error; reduced motion, skip: true and an already-seen once: true
 * launch return a skipped controller.
 *
 * @param {object} [options]
 * @returns {WaterflowLaunch}
 */
function launch(options = {}) {
  return wfLaunchStart(options);
}

function waterflowAutoMount() {
  if (typeof document === 'undefined') return;
  const selector = '[data-water]';
  const nodes = Array.from(document.querySelectorAll(selector));
  const groups = new Map();
  for (const el of nodes) {
    if (!isWaterControl(el)) continue;
    if (el.closest('[data-water-pool], .wf-pool')) continue;
    const root = el.closest('[data-water-root]') || document.body;
    if (waterflowInstances.some((instance) => !instance.state.destroyed && instance.root === root)) continue;
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(el);
  }
  for (const [root] of groups) {
    try {
      init({ root });
    } catch (err) {
      window.setTimeout(() => {
        throw err;
      }, 0);
    }
  }
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let autoMountRan = false;
  const runAutoMount = () => {
    if (autoMountRan) return;
    autoMountRan = true;
    waterflowAutoMount();
  };
  if (document.readyState === 'complete') {
    // Dynamic import after load: let the importing code call init() first.
    window.setTimeout(runAutoMount, 0);
  } else {
    // Module scripts run while readyState is "interactive", before
    // DOMContentLoaded: an explicit init() in the same script wins.
    document.addEventListener('DOMContentLoaded', runAutoMount, { once: true });
    window.setTimeout(runAutoMount, 100);
  }
}

const Waterflow = { init, getInstances, launch, version };

export { init, getInstances, launch, version, Waterflow as default };
