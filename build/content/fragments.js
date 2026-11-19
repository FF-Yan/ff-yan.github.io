// Reading one file of content/: its <!-- key: value --> header and its body,
// already turned into HTML. tree.js decides what each file is; this only reads.

const fs = require('fs');
const path = require('path');
const { finishBody } = require('../prose');
const { checkKeys } = require('./keys');

let marked;
try {
  ({ marked } = require('marked'));
} catch {
  throw new Error('build needs the "marked" package for Markdown in content/ — run `npm install` once, then build again');
}

const CONTENT_DIR = path.join(__dirname, '..', '..', 'content');

// A folder named _private, anywhere in the repo, is the author's own: git
// never commits it (see .gitignore), and the build never reads, lists or
// copies it, so the local preview matches the live site.
const PRIVATE = '_private';

// Every directory scan and copy passes over these.
function skipped(absPath) {
  const name = path.basename(absPath);
  return name === PRIVATE || name === '.DS_Store';
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Every content error names the file, relative to the repo, so the message
// can be clicked or pasted straight into an editor.
function fail(absPath, message) {
  throw new Error(`${path.relative(path.join(CONTENT_DIR, '..'), absPath)}: ${message}`);
}

// README.md is documentation, never content.
function isPageFile(name) {
  return /\.(html|md)$/.test(name) && !/^readme\.md$/i.test(name);
}

// thoughts.zh.md -> { name: 'thoughts', locale: 'zh' }
function pageName(file) {
  const base = file.slice(0, -path.extname(file).length);
  return base.endsWith('.zh') ? { name: base.slice(0, -'.zh'.length), locale: 'zh' } : { name: base, locale: 'en' };
}

const HEADER_RE = /^\s*<!--([\s\S]*?)-->/;

// Whether a file opens like a page: a header comment with a `key:` line.
// tree.js uses it to tell a section's index from a plain index.html in copied
// code, and to refuse a page in a copied folder (it would go out as raw source).
function looksLikePage(absPath) {
  const match = fs.readFileSync(absPath, 'utf8').match(HEADER_RE);
  return Boolean(match && /^\s*[A-Za-z][A-Za-z0-9]*\s*:/m.test(match[1]));
}

// Header values are plain text the author typed, but they land in attributes
// (<meta content="...">) and in text nodes, so they are escaped once here.
// Only the headers — a body is HTML (or Markdown) on purpose.
function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// One page or index: { meta, body, file }. `kind` is 'index' or 'page', for
// the key check (keys.js). A .md body goes through marked, then every body
// through finishBody (build/prose.js).
function readFragment(absPath, kind) {
  const source = fs.readFileSync(absPath, 'utf8');
  const match = source.match(HEADER_RE);
  if (!match) fail(absPath, 'missing the leading <!-- title: ... --> comment');
  const meta = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const kv = line.match(/^\s*([A-Za-z][A-Za-z0-9]*)\s*:\s*(.*?)\s*$/);
    if (!kv) fail(absPath, `"${line.trim()}" in the comment header is not a "key: value" line`);
    meta[kv[1]] = escapeHtml(kv[2]);
  }
  const problem = checkKeys(meta, kind);
  if (problem) fail(absPath, problem);

  let body = source.slice(match[0].length).trim();
  if (absPath.endsWith('.md')) body = marked.parse(body).trim();
  return { meta, body: finishBody(body, meta), file: absPath };
}

module.exports = { CONTENT_DIR, PRIVATE, SLUG_RE, skipped, fail, isPageFile, pageName, looksLikePage, readFragment };
