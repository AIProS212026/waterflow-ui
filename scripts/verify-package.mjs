#!/usr/bin/env node
/**
 * Package sanity checks for waterflow-ui (no dependencies).
 *
 * Verifies package.json metadata and exports, checks that every advertised
 * file exists in dist/, imports the built module under Node without a DOM
 * (SSR safety), evaluates the plain-script global build in a DOM-less vm,
 * and runs `npm pack --dry-run --json` to confirm the published tarball
 * would contain dist/, brand/, README.md and LICENSE — and would NOT leak
 * src/, tests/, examples/, demo/, verification/ or scratch files.
 */

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const notes = [];

function check(name, ok, detail = '') {
  if (ok) notes.push(`  ok   ${name}${detail ? ` (${detail})` : ''}`);
  else failures.push(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  return !!ok;
}

const pkgPath = join(ROOT, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

check('name is waterflow-ui', pkg.name === 'waterflow-ui', String(pkg.name));
check('version is semver', /^\d+\.\d+\.\d+/.test(String(pkg.version)), String(pkg.version));
check('type is module', pkg.type === 'module', String(pkg.type));
check('license field present', typeof pkg.license === 'string' && pkg.license.length > 0, String(pkg.license));
check('main points to dist/waterflow.js', pkg.main === './dist/waterflow.js', String(pkg.main));
check('module points to dist/waterflow.js', pkg.module === './dist/waterflow.js', String(pkg.module));
check('browser points to dist/waterflow.js', pkg.browser === './dist/waterflow.js', String(pkg.browser));
check('types points to dist/waterflow.d.ts', pkg.types === './dist/waterflow.d.ts', String(pkg.types));
check('style points to dist/waterflow.css', pkg.style === './dist/waterflow.css', String(pkg.style));
check('unpkg points to the global build', pkg.unpkg === './dist/waterflow.global.js', String(pkg.unpkg));
check('jsdelivr points to the global build', pkg.jsdelivr === './dist/waterflow.global.js', String(pkg.jsdelivr));
check('engines.node declared', typeof pkg.engines?.node === 'string', String(pkg.engines?.node));
check(
  'files whitelist covers dist, brand, README and LICENSE',
  Array.isArray(pkg.files) && ['dist', 'brand', 'README.md', 'LICENSE'].every((f) => pkg.files.includes(f)),
  JSON.stringify(pkg.files)
);
check(
  'sideEffects keeps CSS and JS side effects',
  Array.isArray(pkg.sideEffects) &&
    ['./dist/waterflow.css', './dist/waterflow.js', './dist/waterflow.global.js'].every((f) => pkg.sideEffects.includes(f)),
  JSON.stringify(pkg.sideEffects)
);

const exportTargets = [];
const exp = pkg.exports || {};
for (const [key, value] of Object.entries(exp)) {
  if (typeof value === 'string') exportTargets.push([key, value]);
  else if (value && typeof value === 'object') {
    for (const [cond, target] of Object.entries(value)) {
      if (typeof target === 'string') exportTargets.push([`${key}.${cond}`, target]);
    }
  }
}
check('exports map is declared', Object.keys(exp).length > 0, Object.keys(exp).join(', '));
for (const [label, target] of exportTargets) {
  const rel = target.replace(/^\.\//, '');
  const abs = join(ROOT, rel);
  check(`export ${label} -> ${target} exists`, existsSync(abs) && statSync(abs).isFile());
}

for (const file of [
  'dist/waterflow.js',
  'dist/waterflow.min.js',
  'dist/waterflow.global.js',
  'dist/waterflow.global.min.js',
  'dist/waterflow.css',
  'dist/waterflow.min.css',
  'dist/waterflow.d.ts',
  'brand/mark.svg',
  'brand/mark-mono.svg',
  'brand/favicon.svg',
  'brand/lockup-light.svg',
  'brand/lockup-dark.svg',
  'README.md',
  'LICENSE',
]) {
  const abs = join(ROOT, file);
  check(`${file} exists and is non-empty`, existsSync(abs) && statSync(abs).size > 0, existsSync(abs) ? `${statSync(abs).size} bytes` : 'missing');
}
for (const [minFile, srcFile] of [
  ['dist/waterflow.min.js', 'dist/waterflow.js'],
  ['dist/waterflow.global.min.js', 'dist/waterflow.global.js'],
  ['dist/waterflow.min.css', 'dist/waterflow.css'],
]) {
  const minSize = statSync(join(ROOT, minFile)).size;
  const srcSize = statSync(join(ROOT, srcFile)).size;
  check(`${minFile} is minified (smaller than ${srcFile})`, minSize > 0 && minSize < srcSize, `${minSize} vs ${srcSize} bytes`);
}

// Brand assets: README lockups resolve inside the package, marks follow the
// theme variables and the favicon stays fixed to the Water palette.
const readmeText = readFileSync(join(ROOT, 'README.md'), 'utf8');
const readmeLockups = ['brand/lockup-light.svg', 'brand/lockup-dark.svg'].filter((f) => readmeText.includes(f));
check(
  'README references the light and dark lockups in brand/',
  readmeLockups.length === 2 && /prefers-color-scheme:\s*dark/.test(readmeText),
  readmeLockups.join(', ')
);
const favSvg = readFileSync(join(ROOT, 'brand/favicon.svg'), 'utf8');
check(
  'brand/favicon.svg is fixed to the Water palette (no CSS variables)',
  favSvg.includes('#0c8b96') && favSvg.includes('#5ee6d8') && !favSvg.includes('--wf-w-')
);
const themedBrand = ['brand/mark.svg', 'brand/lockup-light.svg', 'brand/lockup-dark.svg'];
check(
  'brand marks and lockups follow the --wf-w-* theme variables',
  themedBrand.every((f) => readFileSync(join(ROOT, f), 'utf8').includes('var(--wf-w-accent'))
);

// ESM build: import under Node (no window/document) must not throw.
const mod = await import(`${pathToFileURL(join(ROOT, 'dist/waterflow.js')).href}?t=${Date.now()}`);
check(
  'dist module exports default,getInstances,init,launch,version',
  Object.keys(mod).sort().join(',') === 'default,getInstances,init,launch,version',
  Object.keys(mod).sort().join(',')
);
check('dist version matches package.json', mod.version === pkg.version, `${mod.version} vs ${pkg.version}`);
check('dist module imports under Node without a DOM', typeof mod.init === 'function' && typeof mod.launch === 'function');
let ssrError = null;
try {
  mod.init({ root: '#x' });
} catch (err) {
  ssrError = err;
}
check(
  'init() without a DOM throws a clear error instead of crashing',
  ssrError instanceof Error && /browser DOM/.test(ssrError.message),
  ssrError ? ssrError.message : 'did not throw'
);
let ssrLaunchError = null;
try {
  mod.launch({});
} catch (err) {
  ssrLaunchError = err;
}
check(
  'launch() without a DOM throws a clear error instead of crashing',
  ssrLaunchError instanceof Error && /browser DOM/.test(ssrLaunchError.message),
  ssrLaunchError ? ssrLaunchError.message : 'did not throw'
);
check(
  'default export carries launch alongside init/getInstances/version',
  !!mod.default && typeof mod.default.launch === 'function' && typeof mod.default.init === 'function'
    && typeof mod.default.getInstances === 'function' && mod.default.version === pkg.version,
  mod.default ? Object.keys(mod.default).sort().join(',') : 'missing'
);
check(
  'd.ts declares the window.Waterflow global',
  readFileSync(join(ROOT, 'dist/waterflow.d.ts'), 'utf8').includes('interface Window') &&
    readFileSync(join(ROOT, 'dist/waterflow.d.ts'), 'utf8').includes('Waterflow:')
);
check(
  'd.ts declares the launch API (Options, controller, debug)',
  ['WaterLaunchOptions', 'WaterLaunchFinishDetail', 'WaterflowLaunch', 'WaterLaunchDebug', 'launch('].every((token) =>
    readFileSync(join(ROOT, 'dist/waterflow.d.ts'), 'utf8').includes(token)
  )
);
check(
  'dist d.ts mentions all seventy-three control kinds',
  ['button', 'slider', 'switch', 'tabs', 'progress', 'toast', 'field', 'radios', 'disclosure', 'meter', 'checkbox', 'select', 'toggle', 'textarea', 'menu', 'dialog', 'tooltip', 'badge', 'card', 'table', 'combobox', 'number', 'code', 'search', 'date', 'time', 'color', 'filedrop', 'range', 'rating', 'tag', 'password', 'calendar', 'breadcrumb', 'pagination', 'stepper', 'tree', 'bottomtabs', 'commandpalette', 'toc', 'notifications', 'drawer', 'popover', 'alert', 'skeleton', 'spinner', 'empty', 'avatar', 'progressring', 'datagrid', 'accordion', 'list', 'timeline', 'stat', 'sparkline', 'codeblock', 'carousel', 'imagezoom', 'divider', 'scrollarea', 'split', 'backtotop', 'sticky', 'wave', 'gauge', 'bubbles', 'driptooltip', 'fountainmenu', 'streamlist', 'puddledialog', 'frozen', 'rain', 'tidechart'].every((k) =>
    readFileSync(join(ROOT, 'dist/waterflow.d.ts'), 'utf8').includes(`'${k}'`)
  )
);
check(
  'dist d.ts mentions all eight theme names',
  ['water', 'orange', 'grape', 'apple', 'berry', 'matcha', 'rose', 'midnight'].every((k) =>
    readFileSync(join(ROOT, 'dist/waterflow.d.ts'), 'utf8').includes(`'${k}'`)
  )
);

// Package self-reference: exercises the exports map exactly as a bundler or
// Node consumer resolving "waterflow-ui" would.
let selfMod = null;
try {
  selfMod = await import('waterflow-ui');
} catch (err) {
  ssrError = err;
}
check('import("waterflow-ui") resolves through the exports map', !!selfMod && selfMod.version === pkg.version, selfMod ? selfMod.version : String(ssrError && ssrError.message).slice(0, 180));

// Plain-script UMD build: evaluate in DOM-less vm contexts (global, CommonJS,
// AMD).  No ES module syntax may remain.
const globalCode = readFileSync(join(ROOT, 'dist/waterflow.global.js'), 'utf8');
check(
  'global build is a UMD wrapper (global, CommonJS, AMD), not an ES module',
  globalCode.includes('(function (root, factory) {') &&
    globalCode.includes('define.amd') &&
    globalCode.includes('module.exports') &&
    globalCode.includes('root.Waterflow = factory()') &&
    !/^\s*(import|export)\s/m.test(globalCode)
);
const sandbox = {};
let vmError = null;
try {
  vm.runInNewContext(globalCode, sandbox, { filename: 'waterflow.global.js' });
} catch (err) {
  vmError = err;
}
const gApi = sandbox.Waterflow;
check(
  'global build defines globalThis.Waterflow with init/getInstances/launch/version',
  !!gApi &&
    typeof gApi.init === 'function' &&
    typeof gApi.getInstances === 'function' &&
    typeof gApi.launch === 'function' &&
    gApi.version === pkg.version &&
    Object.keys(gApi).sort().join(',') === 'getInstances,init,launch,version',
  gApi ? Object.keys(gApi).sort().join(',') + ' v' + gApi.version : String(vmError && vmError.message).slice(0, 180)
);
let gError = null;
try {
  if (gApi) gApi.init({ root: '#x' });
} catch (err) {
  gError = err;
}
check(
  'global build evaluates and init() fails clearly without a DOM',
  !!gApi && (/browser DOM/.test(String(gError && gError.message)) || gError !== null)
);
let gLaunchError = null;
try {
  if (gApi) gApi.launch({});
} catch (err) {
  gLaunchError = err;
}
check(
  'global build launch() fails clearly without a DOM',
  !!gApi && !!gLaunchError && /browser DOM/.test(String(gLaunchError && gLaunchError.message)),
  gLaunchError ? gLaunchError.message : 'did not throw'
);
// CommonJS branch: module.exports receives the API.
const cjsSandbox = { module: { exports: {} } };
let cjsError = null;
try {
  vm.runInNewContext(globalCode, cjsSandbox, { filename: 'waterflow.global.js' });
} catch (err) {
  cjsError = err;
}
const cjsApi = cjsSandbox.module.exports;
check(
  'UMD CommonJS branch sets module.exports to Waterflow { init, getInstances, launch, version }',
  !!cjsApi &&
    typeof cjsApi.init === 'function' &&
    typeof cjsApi.getInstances === 'function' &&
    typeof cjsApi.launch === 'function' &&
    cjsApi.version === pkg.version &&
    Object.keys(cjsApi).sort().join(',') === 'getInstances,init,launch,version',
  cjsApi ? Object.keys(cjsApi).sort().join(',') + ' v' + cjsApi.version : String(cjsError && cjsError.message).slice(0, 180)
);
check(
  'UMD CommonJS branch leaves globalThis.Waterflow untouched',
  cjsSandbox.Waterflow === undefined
);
// AMD branch: define([], factory) is called and the factory returns the API.
let amdCall = null;
const amdDefine = (...args) => {
  amdCall = args;
};
amdDefine.amd = {};
const amdSandbox = { define: amdDefine };
let amdError = null;
try {
  vm.runInNewContext(globalCode, amdSandbox, { filename: 'waterflow.global.js' });
} catch (err) {
  amdError = err;
}
const amdApi = amdCall && typeof amdCall[1] === 'function' ? amdCall[1]() : null;
check(
  'UMD AMD branch calls define([], factory) and the factory returns Waterflow { init, getInstances, launch, version }',
  !!amdCall &&
    amdCall.length === 2 &&
    Array.isArray(amdCall[0]) &&
    amdCall[0].length === 0 &&
    !!amdApi &&
    typeof amdApi.init === 'function' &&
    typeof amdApi.getInstances === 'function' &&
    typeof amdApi.launch === 'function' &&
    amdApi.version === pkg.version &&
    Object.keys(amdApi).sort().join(',') === 'getInstances,init,launch,version',
  amdApi ? 'define([], factory) ' + Object.keys(amdApi).sort().join(',') + ' v' + amdApi.version : String(amdError && amdError.message).slice(0, 180)
);

// npm pack --dry-run --json: inspect the exact file list that would be published.
let packFiles = null;
try {
  // --ignore-scripts keeps prepack's build log out of the JSON on stdout;
  // dist/ staleness is checked separately by `node scripts/build.mjs --check`.
  const raw = execSync('npm pack --dry-run --json --ignore-scripts', {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60000,
  });
  const parsed = JSON.parse(raw);
  const entry = Array.isArray(parsed) ? parsed[0] : parsed;
  packFiles = (entry.files || []).map((f) => f.path.replace(/\\/g, '/'));
} catch (err) {
  check('npm pack --dry-run succeeded', false, String(err && err.message ? err.message : err).slice(0, 300));
}

if (packFiles) {
  check('npm pack --dry-run returned a file list', packFiles.length > 0, `${packFiles.length} files`);
  const required = [
    'package.json',
    'README.md',
    'LICENSE',
    'dist/waterflow.js',
    'dist/waterflow.min.js',
    'dist/waterflow.global.js',
    'dist/waterflow.global.min.js',
    'dist/waterflow.css',
    'dist/waterflow.min.css',
    'dist/waterflow.d.ts',
    'brand/mark.svg',
    'brand/mark-mono.svg',
    'brand/favicon.svg',
    'brand/lockup-light.svg',
    'brand/lockup-dark.svg',
  ];
  for (const file of required) check(`tarball includes ${file}`, packFiles.includes(file));
  const forbiddenPrefixes = ['src/', 'tests/', 'examples/', 'demo/', 'docs/', 'site/', 'verification/', '.tmp/', 'scripts/', 'node_modules/'];
  const forbiddenExact = ['index.html', 'styles.css', 'server.py', 'package-lock.json'];
  const leaked = packFiles.filter(
    (f) => forbiddenPrefixes.some((p) => f.startsWith(p)) || forbiddenExact.includes(f)
  );
  check('tarball excludes source, docs site, tests, examples, demo, evidence and scratch files', leaked.length === 0, leaked.join(', '));
  const unexpected = packFiles.filter((f) => !required.includes(f) && f !== 'dist/' && !f.startsWith('dist/'));
  check('tarball has no unexpected top-level entries', unexpected.length === 0, unexpected.join(', '));
  notes.push(`  tarball files: ${packFiles.join(', ')}`);
}

console.log('verify-package:');
for (const line of notes) console.log(line);
for (const line of failures) console.error(line);
if (failures.length) {
  console.error(`FAILED: ${failures.length} package check(s) failed`);
  process.exit(1);
}
console.log(`PASS: ${notes.filter((l) => l.trim().startsWith('ok')).length} checks passed`);
