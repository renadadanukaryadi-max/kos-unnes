#!/usr/bin/env node
'use strict';

/**
 * KosUNNES static project checks.
 * Run from any directory with: node scripts/verify-project.js
 * Uses only Node.js built-in modules.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'coverage']);
const errors = [];
const warnings = [];

function relative(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    errors.push('Tidak dapat membaca direktori ' + relative(dir) + ': ' + error.message);
    return [];
  }

  const found = [];
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(fullPath));
    else if (entry.isFile()) found.push(fullPath);
  }
  return found;
}

function localReference(raw, sourceFile) {
  const value = String(raw || '').trim();
  if (!value || value.startsWith('#') || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) return null;

  const clean = value.split(/[?#]/, 1)[0];
  if (!clean) return null;

  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch (_) {
    warnings.push(relative(sourceFile) + ': URL lokal tidak dapat di-decode: ' + value);
  }

  return decoded.startsWith('/')
    ? path.resolve(ROOT, '.' + decoded)
    : path.resolve(path.dirname(sourceFile), decoded);
}

function checkCssBraces(source, file) {
  let depth = 0;
  let state = 'normal';
  let quote = '';
  let escaped = false;
  let line = 1;
  let firstExtraClose = 0;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];

    if (char === '\n') line += 1;

    if (state === 'comment') {
      if (char === '*' && next === '/') {
        state = 'normal';
        i += 1;
      }
      continue;
    }

    if (state === 'string') {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) state = 'normal';
      continue;
    }

    if (char === '/' && next === '*') {
      state = 'comment';
      i += 1;
      continue;
    }
    if (char === '"' || char === "'") {
      state = 'string';
      quote = char;
      continue;
    }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth < 0 && !firstExtraClose) firstExtraClose = line;
    }
  }

  if (state === 'comment') warnings.push(relative(file) + ': komentar CSS belum ditutup.');
  if (state === 'string') warnings.push(relative(file) + ': string CSS belum ditutup.');
  if (firstExtraClose) errors.push(relative(file) + ': kurung } berlebih pada baris ' + firstExtraClose + '.');
  if (depth > 0) errors.push(relative(file) + ': ada ' + depth + ' kurung { yang belum ditutup.');
  if (depth < 0 && !firstExtraClose) errors.push(relative(file) + ': jumlah kurung CSS tidak seimbang.');

  return depth === 0 && !firstExtraClose && state === 'normal';
}

function getAttribute(tag, attribute) {
  const expected = attribute.toLowerCase();
  for (const match of tag.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    if (match[1].toLowerCase() === expected) return match[2] ?? match[3] ?? match[4] ?? null;
  }
  return null;
}

function checkHtml(source, file) {
  const cleanMarkup = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, '');

  const ids = new Map();
  for (const match of cleanMarkup.matchAll(/\sid\s*=\s*(["'])(.*?)\1/gi)) {
    const id = match[2].trim();
    if (!id) {
      errors.push(relative(file) + ': ditemukan atribut id kosong.');
      continue;
    }
    ids.set(id, (ids.get(id) || 0) + 1);
  }
  for (const [id, count] of ids) {
    if (count > 1) errors.push(relative(file) + ': id "' + id + '" muncul ' + count + ' kali.');
  }

  const scriptTags = [...source.matchAll(/<script\b[^>]*>/gi)].map((match) => match[0]);
  const scriptSources = [];
  for (const tag of scriptTags) {
    const src = getAttribute(tag, 'src');
    if (!src) continue;
    scriptSources.push(src);
    const target = localReference(src, file);
    if (target && !fs.existsSync(target)) {
      errors.push(relative(file) + ': script lokal tidak ditemukan: ' + src);
    }
  }

  const stylesheetTags = [...source.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => /\brel\s*=\s*["'][^"']*\bstylesheet\b[^"']*["']/i.test(tag));

  const stylesheetHrefs = [];
  for (const tag of stylesheetTags) {
    const href = getAttribute(tag, 'href');
    if (!href) continue;
    stylesheetHrefs.push(href);
    const target = localReference(href, file);
    if (target && !fs.existsSync(target)) {
      errors.push(relative(file) + ': stylesheet lokal tidak ditemukan: ' + href);
    }
  }

  const hasExperienceCss = stylesheetHrefs.some((href) => /(?:^|\/)experience\.css(?:[?#]|$)/i.test(href));
  if (hasExperienceCss) {
    const interactionIndex = scriptSources.findIndex((src) => /(?:^|\/)interactions\.js(?:[?#]|$)/i.test(src));
    const motionIndex = scriptSources.findIndex((src) => /(?:^|\/)experience-motion\.js(?:[?#]|$)/i.test(src));
    if (interactionIndex < 0 || motionIndex < 0 || motionIndex <= interactionIndex) {
      errors.push(relative(file) + ': experience-motion.js harus dimuat setelah interactions.js pada halaman yang memakai experience.css.');
    }
  }
}

const allFiles = walk(ROOT);
const jsFiles = allFiles.filter((file) => file.endsWith('.js'));
const cssFiles = allFiles.filter((file) => file.endsWith('.css'));
const htmlFiles = allFiles.filter((file) => file.endsWith('.html'));

for (const file of jsFiles) {
  const source = fs.readFileSync(file, 'utf8');
  try {
    new vm.Script(source, { filename: relative(file) });
  } catch (error) {
    errors.push(relative(file) + ': sintaks JavaScript gagal — ' + error.message);
  }
}

for (const file of cssFiles) {
  checkCssBraces(fs.readFileSync(file, 'utf8'), file);
}

for (const file of htmlFiles) {
  checkHtml(fs.readFileSync(file, 'utf8'), file);
}

console.log('\nKosUNNES Static QA');
console.log('==================');
console.log('HTML pages : ' + htmlFiles.length);
console.log('JS files   : ' + jsFiles.length);
console.log('CSS files  : ' + cssFiles.length);
console.log('Errors     : ' + errors.length);
console.log('Warnings   : ' + warnings.length);

for (const message of warnings) console.warn('WARN  ' + message);
for (const message of errors) console.error('FAIL  ' + message);

if (errors.length) {
  console.error('\nStatic QA FAILED.');
  process.exitCode = 1;
} else {
  console.log('\nStatic QA PASSED.');
}
