// content/ as a tree of sections. One rule everywhere:
//
//   a folder with an index.md (or .html) is a section at the same URL;
//   every other .md / .html in it is one of its pages, at <folder>/<name>/;
//   a folder in it without an index is copied as it is, like any other file;
//   content/ itself is the root: its pages stand alone (/<name>/), its
//   folders are the top-level sections, and nothing else may sit in it.
//
// Any page may have a .zh twin (name.zh.md), built under /zh/. Anything that
// would otherwise be silently left out fails the build instead. What each
// header key does is in keys.js; how to write pages, in content/README.md.

const fs = require('fs');
const path = require('path');
const { CONTENT_DIR, SLUG_RE, skipped, fail, isPageFile, pageName, looksLikePage, readFragment } = require('./fragments');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const byName = new Intl.Collator('en', { numeric: true }).compare;

// A page or section: { kind, slug, path, twins: { en?, zh? }, meta, parent },
// and on a section also dir, items (its pages and sections, in list order),
// files (names copied as-is) and the settings listed / dated / copy.
// `meta` is the English header, or the Chinese one when there is no English:
// it is the one settings are read from.
function node(kind, slug, parent, twins) {
  return {
    kind,
    slug,
    path: parent ? `${parent.path}${slug}/` : '/',
    twins,
    meta: (twins.en || twins.zh || { meta: {} }).meta,
    parent,
  };
}

// The .md / .html files in `dir`, grouped into twins: Map name -> { en, zh }.
function readTwins(dir, kindOf) {
  const byPage = new Map();
  for (const file of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, file);
    if (skipped(abs) || !isPageFile(file) || !fs.statSync(abs).isFile()) continue;
    const { name, locale } = pageName(file);
    if (!SLUG_RE.test(name)) fail(abs, `"${name}" must be lowercase words joined by hyphens`);
    const twins = byPage.get(name) || {};
    if (twins[locale]) fail(abs, `${path.basename(twins[locale].file)} is the same page — keep one of the two`);
    twins[locale] = readFragment(abs, kindOf(name));
    byPage.set(name, twins);
  }
  return byPage;
}

// A plain index.html (a web demo in copied code) does not make a section;
// one that opens with a header does.
function hasIndex(dir) {
  return fs.readdirSync(dir).some((f) => isPageFile(f) && pageName(f).name === 'index' && looksLikePage(path.join(dir, f)));
}

// A folder copied as it is can hold anything but a page, which would go out
// as raw source.
function checkCopied(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (skipped(abs)) continue;
    if (entry.isDirectory()) checkCopied(abs);
    else if (isPageFile(entry.name) && looksLikePage(abs)) {
      fail(abs, `is a page, but ${path.basename(dir)}/ has no index.md, so it would be copied as raw source — add an index.md to make the folder a section`);
    }
  }
}

function readSection(dir, slug, parent) {
  const byPage = readTwins(dir, (name) => (name === 'index' ? 'index' : 'page'));
  const section = node('section', slug, parent, byPage.get('index') || {});
  byPage.delete('index');
  section.dir = dir;

  const { meta } = section;
  const where = (section.twins.en || section.twins.zh).file;
  if (meta.listed && parent.parent) fail(where, '"listed:" goes on a folder straight in content/; everything inside it is listed with it');
  section.listed = meta.listed === 'true' || parent.listed;
  section.dated = meta.sort === 'date';
  section.copy = meta.copy === 'true' || parent.copy;

  const items = [...byPage].map(([name, twins]) => node('page', name, section, twins));
  section.files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (skipped(abs) || (entry.isFile() && isPageFile(entry.name))) continue;
    if (entry.isDirectory() && hasIndex(abs)) {
      if (!SLUG_RE.test(entry.name)) fail(abs, 'a section\'s folder name must be lowercase words joined by hyphens');
      items.push(readSection(abs, entry.name, section));
      continue;
    }
    if (entry.isDirectory()) checkCopied(abs);
    section.files.push(entry.name);
  }

  // Each item builds <section>/<slug>/, so a copied file or folder of the same
  // name would land in (or on) it. Compared without case, as macOS does.
  for (const name of section.files) {
    const item = items.find((i) => i.slug === name.toLowerCase());
    if (item) fail(path.join(dir, name), `has the same name as ${item.kind === 'page' ? 'the page' : 'the section'} ${item.slug}/ — rename one of them`);
  }
  for (const item of items.filter((i) => i.kind === 'section')) {
    if (byPage.has(item.slug)) fail(item.dir, `${item.slug}.md would build the same /${item.slug}/ — keep one of the two`);
  }

  for (const item of items) checkItem(item, section);
  section.items = sortItems(items, section);
  return section;
}

// What only makes sense given where an item sits.
function checkItem(item, section) {
  const file = (item.twins.en || item.twins.zh).file;
  const { meta } = item;
  if (section.dated && !DATE_RE.test(meta.date || '')) {
    fail(file, `needs "date: YYYY-MM-DD" — ${path.basename(section.dir)}/ is sorted by date`);
  }
  if (meta.date && !DATE_RE.test(meta.date)) fail(file, '"date:" is YYYY-MM-DD');
  if (meta.order && !Number.isFinite(Number(meta.order))) fail(file, '"order:" must be a number');
  if (meta.nav && !section.listed) fail(file, '"nav:" gives a menu entry, so it only works in a listed section');
}

function sortItems(items, section) {
  if (section.dated) {
    return items.sort((a, b) => b.meta.date.localeCompare(a.meta.date) || byName(a.slug, b.slug));
  }
  const order = (i) => (i.meta.order ? Number(i.meta.order) : Number.MAX_SAFE_INTEGER);
  return items.sort((a, b) => order(a) - order(b) || byName(a.slug, b.slug));
}

// content/ itself: a section with no page of its own. `reserved` are the
// top-level names the rest of the site already builds.
function readContent(reserved) {
  const root = { kind: 'section', slug: '', path: '/', twins: {}, meta: {}, parent: null, dir: CONTENT_DIR, listed: false, dated: false, copy: false, files: [] };
  if (!fs.existsSync(CONTENT_DIR)) return { root, sections: [], pages: [] };

  const byPage = readTwins(CONTENT_DIR, () => 'page');
  if (byPage.has('index')) {
    fail((byPage.get('index').en || byPage.get('index').zh).file, 'the homepage is built from build/data/ — name a page after its URL (uses.md -> /uses/)');
  }
  const items = [...byPage].map(([name, twins]) => node('page', name, root, twins));

  for (const entry of fs.readdirSync(CONTENT_DIR, { withFileTypes: true })) {
    const abs = path.join(CONTENT_DIR, entry.name);
    if (skipped(abs) || (entry.isFile() && isPageFile(entry.name)) || /^readme\.md$/i.test(entry.name)) continue;
    if (!entry.isDirectory()) fail(abs, 'only pages and folders sit straight in content/ — put a file in the section that links to it, or in assets/');
    if (!hasIndex(abs)) fail(abs, 'a folder straight in content/ is a section and needs an index.md');
    if (!SLUG_RE.test(entry.name)) fail(abs, 'folder name must be lowercase words joined by hyphens');
    if (byPage.has(entry.name)) fail(abs, `${entry.name}.md would build the same /${entry.name}/ — keep one of the two`);
    items.push(readSection(abs, entry.name, root));
  }
  for (const item of items) {
    if (reserved.has(item.slug)) {
      fail(item.dir || (item.twins.en || item.twins.zh).file, `/${item.slug}/ is already part of the site — pick another name`);
    }
    checkItem(item, root);
  }
  root.items = sortItems(items, root);

  const sections = [];
  const pages = [];
  (function walk(section) {
    for (const item of section.items) {
      if (item.kind === 'page') pages.push(item);
      else {
        sections.push(item);
        walk(item);
      }
    }
  })(root);
  return { root, sections, pages };
}

module.exports = { readContent };
