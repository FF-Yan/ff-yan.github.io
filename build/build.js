// Builds the whole site into _site/ from build/data/*.js, content/ and styles/.
// Usage: node build/build.js   (or: npm run build; preview with npm run serve)
//
// _site/ is wiped and rebuilt every time, so nothing generated ever sits next
// to the sources and nothing deleted from content/ lingers. The deploy
// workflow publishes _site/ as it is. The navbar and footer are rendered
// straight into every page; styles/ is merged into one style.css
// (build/styles.js); the files in STATIC are copied over unchanged, and so
// is every other file in content/ (course-copy.js in content/courses/, say).
//
// How content/ becomes pages is in build/content/tree.js; how to write them,
// in content/README.md.

const fs = require('fs');
const path = require('path');

const data = require('./data/site');
const { projects, homeFeaturedSlugs } = require('./data/projects');
const templates = require('./templates');
const { css } = require('./styles');
const { resolveLinks } = require('./prose');
const { readContent } = require('./content/tree');
const { CONTENT_DIR, PRIVATE, skipped } = require('./content/fragments');
const { keyTables } = require('./content/keys');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '_site');

// Published as they are. A new file meant for the live site joins this list
// (or goes in assets/); anything else at the repo root stays unpublished.
const STATIC = ['assets', 'script.js', 'robots.txt', 'CNAME'];

function write(relPath, content) {
  const abs = path.join(OUT, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  console.log('wrote', relPath);
}

// Every page goes out through here, at its URL (`urlPath` is the English one,
// '/about/'); `listed` pages also go in sitemap.xml, so the sitemap is exactly
// the listed pages that were built.
const sitemapUrls = [];
function writePage(locale, urlPath, html, { listed = true } = {}) {
  const url = templates.localePath(locale, urlPath);
  write(`${url.slice(1)}index.html`, html);
  if (listed) sitemapUrls.push(url);
}

function copyIn(from, to) {
  fs.cpSync(from, path.join(OUT, to), {
    recursive: true,
    filter: (src) => !skipped(src),
  });
  console.log('copied', to);
}

// ---- content/ ----
// Top-level names the rest of the site already builds into _site/.
const RESERVED = new Set(['about', 'projects', 'zh', 'style.css', ...STATIC]);
const { root, sections, pages } = readContent(RESERVED);
const nodes = [...sections, ...pages];

// Links in a body are written relative to its file; each page is published
// one folder deeper than its file, so they become absolute (build/prose.js).
for (const node of nodes) {
  const base = node.kind === 'section' ? node.path : node.parent.path;
  for (const twin of Object.values(node.twins)) twin.body = resolveLinks(twin.body, base);
}

// content/README.md's key tables are generated from build/content/keys.js,
// between these two lines, so they always match what the build accepts.
const README = path.join(CONTENT_DIR, 'README.md');
const KEYS_START = '<!-- keys:start — generated from build/content/keys.js by npm run build; edit it there -->';
const KEYS_END = '<!-- keys:end -->';
if (fs.existsSync(README)) {
  const readme = fs.readFileSync(README, 'utf8');
  const start = readme.indexOf(KEYS_START);
  const end = readme.indexOf(KEYS_END);
  if (start < 0 || end < start) throw new Error(`content/README.md: the key tables go between "${KEYS_START}" and "${KEYS_END}"`);
  const updated = `${readme.slice(0, start + KEYS_START.length)}\n\n${keyTables()}\n\n${readme.slice(end)}`;
  if (updated !== readme) {
    fs.writeFileSync(README, updated, 'utf8');
    console.log('updated the key tables in content/README.md');
  }
}

// A listed section joins the menu and the sitemap once there is something in
// it, not before; its URL builds (and works) either way.
const listed = root.items.filter((item) => item.kind === 'section' && item.listed && item.items.length);
const localesOf = (twins) => ({ en: 'en' in twins, zh: 'zh' in twins });
const labelsOf = (twins, pick) => ({ en: pick((twins.en || twins.zh).meta), zh: pick((twins.zh || twins.en).meta) });

// The menu's entries from content/ travel with the site data, so every page
// that is handed `site` shows the same menu (contentMenuRows in layout.js).
const site = {
  ...data.site,
  contentMenu: [
    ...listed.map((section) => ({
      path: section.path,
      order: Number(section.meta.order) || 50,
      label: labelsOf(section.twins, (meta) => meta.label || meta.title),
      locales: localesOf(section.twins),
    })),
    ...pages
      .filter((p) => p.meta.nav)
      .map((p) => ({
        path: p.path,
        order: Number(p.meta.order) || 40,
        label: labelsOf(p.twins, (meta) => meta.nav || p.meta.nav),
        locales: localesOf(p.twins),
      })),
  ],
};

// The homepage strip shows the listed sections sorted by date. Untranslated
// pages fall back to the language they exist in, so one page anywhere is
// enough for both locales to show the archive.
const archive = listed.filter((section) => section.dated);

// ---- _site/ ----
// Everything above only read, so a content error stops the build before this
// point and leaves the last good _site/ alone. From here on it writes, into an
// empty _site/.
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const name of STATIC) {
  if (!fs.existsSync(path.join(ROOT, name))) {
    throw new Error(`${name} is listed in STATIC (build/build.js) but missing from the repo root`);
  }
  copyIn(path.join(ROOT, name), name);
}
write('style.css', css);

// ---- Pages ----
for (const locale of ['en', 'zh']) {
  writePage(locale, '/', templates.homePage(locale, site, projects, homeFeaturedSlugs, archive));
  writePage(locale, '/about/', templates.aboutPage(locale, site));
  writePage(locale, '/projects/', templates.projectsListPage(locale, site, projects));
  for (const project of projects) {
    if (project[locale].detail) writePage(locale, `/projects/${project.slug}/`, templates.detailPage(project, locale, site));
  }
}

// ---- content/: every section, its files, every page, in each language it has ----
for (const section of sections) {
  for (const name of section.files) copyIn(path.join(section.dir, name), `${section.path}${name}`);
}
// Only listed content goes in the sitemap: the rest is reached only by typing its URL.
const inListed = (node) => listed.some((section) => node.path.startsWith(section.path));
for (const node of nodes) {
  const render = node.kind === 'section' ? templates.sectionPage : templates.sectionItemPage;
  for (const locale of Object.keys(node.twins)) {
    writePage(locale, node.path, render(node, locale, site), { listed: inListed(node) });
  }
}

// A page may link to something that never reaches _site/: a file in
// _private/, or a typo. The link would be broken on the site (and in the
// preview), so say which, without failing the build.
const brokenLinks = [];
for (const node of nodes) {
  for (const { file, body } of Object.values(node.twins)) {
    for (const [, url] of body.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) {
      if (fs.existsSync(path.join(OUT, decodeURI(url)))) continue;
      const why = url.split('/').includes(PRIVATE) ? 'it is in _private/' : 'it does not exist';
      brokenLinks.push(`  ${path.relative(ROOT, file)} links to ${url}, but ${why}`);
    }
  }
}

// ---- 404 (single English page; the pixel cat lives in its own partial) ----
const catSvg = fs.readFileSync(path.join(__dirname, 'partials/pixel-cat.svg'), 'utf8');
write('404.html', templates.notFoundPage(site, catSvg));

// ---- sitemap.xml: every listed page writePage wrote ----
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url>\n    <loc>${data.BASE_URL}${u}</loc>\n  </url>`).join('\n')}
</urlset>
`;
write('sitemap.xml', sitemap);

if (brokenLinks.length) console.warn(`\nBroken links (the build still finished):\n${brokenLinks.join('\n')}`);
console.log('\nDone.');
