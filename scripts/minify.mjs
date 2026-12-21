/**
 * Build-time minifiers for dist/ and the built site assets.
 *
 * JS: uses the vendored Terser 5.51.4 single-file bundle (scripts/vendor/
 * terser.min.js, BSD-2-Clause — see terser.LICENSE) loaded in a Node vm
 * sandbox, so the build still has zero npm dependencies.  Terser
 * compresses and mangles both the ESM and UMD outputs; the build script
 * syntax-checks and imports every minified bundle afterwards.
 *
 * CSS: a dependency-free, syntax-aware minifier.  It strips comments,
 * collapses whitespace, drops whitespace around `{ } ; , ( )`, removes the
 * optional `;` before `}`, drops spaces around declaration colons and
 * selector combinators, strips leading zeros on decimals (`0.5` → `.5`),
 * shortens `#rrggbb` to `#rgb` when possible, and trims the space before
 * `!important`.  Custom property (`--*`) values, strings, `url(...)` tokens
 * and `calc()` spacing are left untouched; a comment between two word
 * characters keeps a separating space.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
let terserSandbox = null;

function loadTerser() {
  if (terserSandbox) return terserSandbox;
  const bundle = readFileSync(join(HERE, 'vendor', 'terser.min.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(bundle, sandbox, { filename: 'scripts/vendor/terser.min.js' });
  if (!sandbox.Terser || typeof sandbox.Terser.minify_sync !== 'function') {
    throw new Error('vendored terser bundle did not expose minify_sync');
  }
  terserSandbox = sandbox.Terser;
  return terserSandbox;
}

export function minifyJs(source, { banner = '', module = true } = {}) {
  const Terser = loadTerser();
  const result = Terser.minify_sync(source, {
    module,
    compress: true,
    mangle: true,
  });
  if (result.error) throw result.error;
  const code = result.code.trim();
  return `${banner ? `${banner}\n` : ''}${code}\n`;
}

function isSpace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\v' || ch === '\u00a0' || ch === '\ufeff';
}

function isWordChar(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return (
    (c >= 48 && c <= 57) ||
    (c >= 65 && c <= 90) ||
    (c >= 97 && c <= 122) ||
    ch === '_' ||
    ch === '$' ||
    c >= 0x80
  );
}

const GROUP_AT_RULE = /^@(?:media|supports|keyframes|layer|container|document|scope)\b/i;

export function minifyCss(source, { banner = '' } = {}) {
  const n = source.length;
  let i = 0;
  let out = '';
  let pendingSpace = false;
  let lastChar = '';
  // Block context stack: 'group' blocks hold rules/selectors (@media, @keyframes…),
  // 'decl' blocks hold declarations (a style rule, keyframe step, @font-face…).
  const stack = [];
  let prelude = '';
  let declProp = '';
  let inDeclValue = false;
  let colonKeepsSpace = false;
  let parenDepth = 0;

  const context = () => (stack.length ? stack[stack.length - 1] : 'top');

  const transformDeclValue = (text) => {
    let t = text.replace(/(^|[^\w.#])0\.(\d)/g, '$1.$2');
    t = t.replace(/(#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, (hex) =>
      hex[1] === hex[2] && hex[3] === hex[4] && hex[5] === hex[6]
        ? `#${hex[1]}${hex[3]}${hex[5]}`
        : hex
    );
    return t;
  };

  const emit = (text, kind = 'sym') => {
    if (!text) return;
    const ctx = context();
    const first = text[0];
    let keepSpace = pendingSpace && lastChar && lastChar !== '\n';
    if (keepSpace) {
      if (lastChar === ':' && colonKeepsSpace) keepSpace = true;
      else if (lastChar === ':' && ctx === 'decl' && !colonKeepsSpace) keepSpace = false;
      else if (first === ':' && ctx === 'decl' && !inDeclValue) keepSpace = false;
      else if (first === ':' && ctx === 'decl' && inDeclValue) keepSpace = true;
      else if ('{ };,)'.includes(first)) keepSpace = false;
      else if ('{};,('.includes(lastChar)) keepSpace = false;
      else if (ctx !== 'decl' && parenDepth === 0 && '>+~'.includes(first)) keepSpace = false;
      else if (ctx !== 'decl' && parenDepth === 0 && '>+~'.includes(lastChar)) keepSpace = false;
      else if (first === '!' && ctx === 'decl' && inDeclValue) keepSpace = false;
    }
    pendingSpace = false;
    let body = text;
    if (kind === 'text' && ctx === 'decl' && inDeclValue && !colonKeepsSpace) {
      body = transformDeclValue(body);
    }
    if (keepSpace) out += ' ';
    out += body;
    lastChar = body[body.length - 1];
    if (kind !== 'sym') {
      if (ctx !== 'decl') prelude += body;
      else if (!inDeclValue && kind === 'text') declProp += body;
    }
  };

  while (i < n) {
    const ch = source[i];

    if (isSpace(ch)) {
      while (i < n && isSpace(source[i])) i += 1;
      pendingSpace = true;
      continue;
    }

    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i = Math.min(n, i + 2);
      // A comment between two word characters separates tokens: keep a space.
      if (isWordChar(lastChar) && isWordChar(source[i])) pendingSpace = true;
      continue;
    }

    if (ch === "'" || ch === '"') {
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') j += 2;
        else if (source[j] === ch) {
          j += 1;
          break;
        } else j += 1;
      }
      emit(source.slice(i, j), 'raw');
      i = j;
      continue;
    }

    if (ch === ';') {
      let k = i + 1;
      while (k < n && isSpace(source[k])) k += 1;
      if (source[k] === '}') {
        i = k;
        continue;
      }
      if (context() === 'decl') {
        declProp = '';
        inDeclValue = false;
        colonKeepsSpace = false;
      }
      emit(';');
      if (context() !== 'decl') prelude = '';
      i += 1;
      continue;
    }

    // Copy url(...) raw through its closing paren (data URIs, spaces, quotes).
    if ((ch === 'u' || ch === 'U') && /^url\(/i.test(source.slice(i, i + 4))) {
      let k = i + 4;
      while (k < n && isSpace(source[k])) k += 1;
      if (source[k] === "'" || source[k] === '"') {
        const q = source[k];
        k += 1;
        while (k < n) {
          if (source[k] === '\\') k += 2;
          else if (source[k] === q) {
            k += 1;
            break;
          } else k += 1;
        }
        while (k < n && source[k] !== ')') k += 1;
        if (source[k] === ')') k += 1;
      } else {
        while (k < n && source[k] !== ')') {
          if (source[k] === '\\') k += 2;
          else k += 1;
        }
        if (source[k] === ')') k += 1;
      }
      emit(source.slice(i, k), 'raw');
      i = k;
      continue;
    }

    if (ch === '{') {
      const pre = prelude.trim();
      stack.push(GROUP_AT_RULE.test(pre) ? 'group' : 'decl');
      declProp = '';
      inDeclValue = false;
      colonKeepsSpace = false;
      parenDepth = 0;
      emit('{');
      prelude = '';
      i += 1;
      continue;
    }

    if (ch === '}') {
      if (stack.length) stack.pop();
      declProp = '';
      inDeclValue = false;
      colonKeepsSpace = false;
      parenDepth = 0;
      emit('}');
      prelude = '';
      i += 1;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
      emit('(');
      i += 1;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      emit(')');
      i += 1;
      continue;
    }
    if (ch === ',' || ch === '>' || ch === '+' || ch === '~') {
      emit(ch);
      i += 1;
      continue;
    }

    if (ch === ':') {
      const ctx = context();
      if (ctx === 'decl' && !inDeclValue && parenDepth === 0) {
        // Declaration colon: `--custom` values keep their leading space.
        pendingSpace = false;
        colonKeepsSpace = declProp.trim().startsWith('--');
        emit(':');
        declProp = '';
        inDeclValue = true;
      } else {
        emit(':');
      }
      i += 1;
      continue;
    }

    // Ordinary character run (identifiers, numbers, punctuation, selectors).
    let j = i + 1;
    while (j < n) {
      const c = source[j];
      if (isSpace(c) || c === '/' || c === "'" || c === '"' || c === '{' || c === '}' || c === ';' || c === ',' || c === '(' || c === ')' || c === ':') break;
      j += 1;
    }
    emit(source.slice(i, j), 'text');
    i = j;
  }

  const body = out.trim();
  return `${banner ? `${banner}\n` : ''}${body}\n`;
}
