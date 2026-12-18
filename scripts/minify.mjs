/**
 * Zero-dependency, conservative minifiers for the generated dist/ builds.
 *
 * JS: strips comments, collapses indentation/runs of spaces and blank lines,
 * keeping statement line breaks (so automatic semicolon insertion and
 * `return`/`throw` line semantics are untouched) and copying strings, template
 * literals and regex literals byte-for-byte.  A single space is kept only
 * where two tokens would otherwise merge (`return` + identifier, `1` + `.`,
 * `+` + `+`, `/` + `/`, …).
 *
 * CSS: strips comments (a space is kept when a comment separated two word
 * characters), collapses whitespace/newlines and drops it around `{ } ; ,`
 * and the optional `;` before `}`.  Strings, `url(…)` tokens, `calc()`
 * expressions (`+`/`-` spacing) and pseudo-class spacing are left untouched.
 */

const REGEX_KEYWORDS = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw',
  'case', 'do', 'else', 'yield', 'await',
]);

const PUNCT = [
  '>>>=', '===', '!==', '>>>', '<<=', '>>=', '**=', '&&=', '||=', '??=',
  '...', '=>', '==', '!=', '<=', '>=', '++', '--', '&&', '||', '??', '?.',
  '**', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>',
];

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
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

function isSpace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\v' || ch === '\u00a0' || ch === '\ufeff';
}

function allowsRegex(last) {
  if (!last) return true;
  if (last.type === 'word') return REGEX_KEYWORDS.has(last.text);
  if (last.type === 'number' || last.type === 'string' || last.type === 'template' || last.type === 'regex') return false;
  if (last.type === 'punct') {
    if (last.text === ')' || last.text === ']' || last.text === '}' || last.text === '++' || last.text === '--') {
      return false;
    }
    return true;
  }
  return true;
}

/** Return the index just past the closing backtick of the template starting at `start`. */
function readTemplate(src, start) {
  const n = src.length;
  let i = start + 1;
  while (i < n) {
    const c = src[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '`') return i + 1;
    if (c === '$' && src[i + 1] === '{') {
      i += 2;
      let depth = 1;
      while (i < n && depth > 0) {
        const d = src[i];
        if (d === '{') {
          depth += 1;
          i += 1;
        } else if (d === '}') {
          depth -= 1;
          i += 1;
        } else if (d === "'" || d === '"') {
          i += 1;
          while (i < n) {
            if (src[i] === '\\') i += 2;
            else if (src[i] === d) {
              i += 1;
              break;
            } else i += 1;
          }
        } else if (d === '`') {
          i = readTemplate(src, i);
        } else if (d === '/' && src[i + 1] === '/') {
          i += 2;
          while (i < n && src[i] !== '\n' && src[i] !== '\r') i += 1;
        } else if (d === '/' && src[i + 1] === '*') {
          i += 2;
          while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
          i = Math.min(n, i + 2);
        } else {
          i += 1;
        }
      }
      continue;
    }
    i += 1;
  }
  return n;
}

export function minifyJs(source, { banner = '' } = {}) {
  const n = source.length;
  let i = 0;
  let out = '';
  let pendingSpace = false;
  let last = null;
  let lastChar = '';

  const needsSpace = (nextText) => {
    if (!last) return false;
    const prev = last.text[last.text.length - 1];
    const next = nextText[0];
    if ((isWordChar(prev) && (isWordChar(next) || next === '\\')) || (isWordChar(prev) && isWordChar(next))) return true;
    if (last.type === 'number' && next === '.') return true;
    if (last.type === 'regex' && isWordChar(next)) return true;
    if (REGEX_KEYWORDS.has(last.text) && next === '/') return true;
    if ((prev === '+' && next === '+') || (prev === '-' && next === '-')) return true;
    if (prev === '/' && (next === '/' || next === '*')) return true;
    if (prev === '<' && next === '!') return true;
    return false;
  };

  const emit = (text, type) => {
    if (!text) return;
    if (pendingSpace && lastChar !== '\n' && lastChar !== '' && needsSpace(text)) out += ' ';
    pendingSpace = false;
    out += text;
    lastChar = text[text.length - 1];
    last = { type, text };
  };

  const emitNewline = () => {
    pendingSpace = false;
    if (out.length && out[out.length - 1] !== '\n') {
      out += '\n';
      lastChar = '\n';
    }
  };

  while (i < n) {
    const ch = source[i];

    if (isSpace(ch)) {
      let hasNl = false;
      while (i < n && isSpace(source[i])) {
        if (source[i] === '\n' || source[i] === '\r') hasNl = true;
        i += 1;
      }
      if (hasNl) emitNewline();
      else pendingSpace = true;
      continue;
    }

    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      let hasNl = false;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n' || source[i] === '\r') hasNl = true;
        i += 1;
      }
      i = Math.min(n, i + 2);
      if (hasNl) emitNewline();
      else pendingSpace = true;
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
      emit(source.slice(i, j), 'string');
      i = j;
      continue;
    }

    if (ch === '`') {
      const j = readTemplate(source, i);
      emit(source.slice(i, j), 'template');
      i = j;
      continue;
    }

    if (ch === '/' && allowsRegex(last)) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < n) {
        const c = source[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          j += 1;
          closed = true;
          break;
        } else if (c === '\n' || c === '\r') break;
        j += 1;
      }
      if (closed) {
        while (j < n && isWordChar(source[j])) j += 1;
        emit(source.slice(i, j), 'regex');
        i = j;
        continue;
      }
    }

    if (isDigit(ch) || (ch === '.' && isDigit(source[i + 1]))) {
      let j = i;
      if (ch === '0' && 'xXbBoO'.includes(source[i + 1] || '')) {
        j = i + 2;
        while (j < n && /[0-9a-fA-F_]/.test(source[j])) j += 1;
      } else {
        while (j < n && (isDigit(source[j]) || source[j] === '_')) j += 1;
        if (source[j] === '.') {
          j += 1;
          while (j < n && (isDigit(source[j]) || source[j] === '_')) j += 1;
        }
        if (source[j] === 'e' || source[j] === 'E') {
          let k = j + 1;
          if (source[k] === '+' || source[k] === '-') k += 1;
          if (isDigit(source[k])) {
            j = k;
            while (j < n && isDigit(source[j])) j += 1;
          }
        }
        if (source[j] === 'n') j += 1;
      }
      emit(source.slice(i, j), 'number');
      i = j;
      continue;
    }

    if (isWordChar(ch)) {
      let j = i + 1;
      while (j < n && isWordChar(source[j])) j += 1;
      emit(source.slice(i, j), 'word');
      i = j;
      continue;
    }

    let matched = null;
    for (const p of PUNCT) {
      if (source.startsWith(p, i)) {
        matched = p;
        break;
      }
    }
    if (matched) {
      emit(matched, 'punct');
      i += matched.length;
    } else {
      emit(ch, 'punct');
      i += 1;
    }
  }

  const body = out.replace(/^\n+/, '').replace(/\n+$/, '');
  return `${banner ? `${banner}\n` : ''}${body}\n`;
}

export function minifyCss(source, { banner = '' } = {}) {
  const n = source.length;
  let i = 0;
  let out = '';
  let pendingSpace = false;
  let lastChar = '';

  const dropsBefore = (c) => c === '{' || c === '}' || c === ';' || c === ',';
  const dropsAfter = (c) => c === '{' || c === '}' || c === ';' || c === ',';

  const emit = (text) => {
    if (!text) return;
    if (
      pendingSpace &&
      lastChar &&
      !dropsAfter(lastChar) &&
      !dropsBefore(text[0]) &&
      lastChar !== '\n'
    ) {
      out += ' ';
    }
    pendingSpace = false;
    out += text;
    lastChar = text[text.length - 1];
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
      emit(source.slice(i, j));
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
      emit(';');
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
      emit(source.slice(i, k));
      i = k;
      continue;
    }

    if (ch === '{' || ch === '}' || ch === ',' || ch === ')' || ch === '(') {
      emit(ch);
      i += 1;
      continue;
    }

    // Ordinary character run (identifiers, numbers, punctuation, selectors).
    let j = i + 1;
    while (j < n) {
      const c = source[j];
      if (isSpace(c) || c === '/' || c === "'" || c === '"' || c === '{' || c === '}' || c === ';' || c === ',' || c === '(' || c === ')') break;
      j += 1;
    }
    emit(source.slice(i, j));
    i = j;
  }

  const body = out.trim();
  return `${banner ? `${banner}\n` : ''}${body}\n`;
}
