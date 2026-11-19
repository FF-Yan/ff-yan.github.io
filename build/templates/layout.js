// What every page shares: page(), its <head>, the navbar and menu, the
// footer, the back link, and the versioned URLs of the site's CSS and JS.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { BASE_URL, FAVICON } = require('../data/site');
const { css } = require('../styles');

// Cloudflare and browsers cache /style.css and /script.js for hours, so an
// unchanged URL keeps serving the old file after a deploy. Each URL carries a
// fingerprint of the file's contents instead: it changes exactly when the file
// does, so a fix reaches readers on the next page load and nothing else is
// ever re-downloaded. style.css is fingerprinted as merged from styles/
// (build/styles.js), which is what _site/style.css holds.
const ROOT = path.join(__dirname, '..', '..');
function fingerprint(source) {
  return crypto.createHash('sha256').update(source).digest('hex').slice(0, 10);
}
// `source` is the file in the repo that is published at `url`.
function assetUrl(url, source) {
  return `${url}?v=${fingerprint(fs.readFileSync(path.join(ROOT, source)))}`;
}
const STYLE_URL = `/style.css?v=${fingerprint(css)}`;
const SCRIPT_URL = assetUrl('/script.js', 'script.js');
// The courses' own script, copied with content/courses/ like any of its files.
const COPY_URL = assetUrl('/courses/course-copy.js', 'content/courses/course-copy.js');

function localePath(locale, path) {
  // path starts with "/", e.g. "/projects/chromatic" or "/"
  if (locale === 'en') return path;
  return path === '/' ? '/zh/' : `/zh${path}`;
}

// Which language to send a reader to: this one if it exists, otherwise
// whichever does. `twins` is any object keyed by locale.
function linkLocaleFor(twins, locale) {
  if (twins[locale]) return locale;
  if (twins.en) return 'en';
  return twins.zh ? 'zh' : null;
}

// `monolingual` is for pages that exist in one language only (a content page
// with no .zh twin): they get a canonical but no hreflang alternates,
// because pointing at a translation that does not exist is worse than none.
function head({ locale, s, title, description, canonicalPath, alternatePath, ogImage, monolingual = false }) {
  const url = `${BASE_URL}${canonicalPath}`;
  const altUrl = `${BASE_URL}${alternatePath}`;
  const image = `${BASE_URL}${ogImage}`;
  const enUrl = locale === 'en' ? url : altUrl;
  const zhUrl = locale === 'en' ? altUrl : url;
  const alternates = monolingual
    ? ''
    : `
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />`;
  return `  <meta name="description" content="${description}" />
  <link rel="canonical" href="${url}" />${alternates}
  <link rel="icon" type="image/webp" href="${FAVICON}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:locale" content="${s.ogLocale}" />${monolingual ? '' : `
  <meta property="og:locale:alternate" content="${s.altOgLocale}" />`}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />`;
}

// Pages of an unlisted section (anything in content/ without `listed: true`)
// are found only by typing their URL. They name no canonical URL or
// translation, and robots keeps them (and whatever they link to, like a
// course's PDFs) out of search results. Title and description stay, so a
// link pasted into a chat still previews; a page without a description
// simply has none.
function unlistedHead({ title, description }) {
  const describe = (tag) => (description ? `\n  ${tag.replace('{}', description)}` : '');
  return `  <meta name="robots" content="noindex, nofollow" />${describe('<meta name="description" content="{}" />')}
  <link rel="icon" type="image/webp" href="${FAVICON}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />${describe('<meta property="og:description" content="{}" />')}`;
}

// The current menu entry is highlighted; `exact` means the page IS that
// entry, so its link is inert. On a page *below* it (anything under
// /extras/) it stays clickable, which is how you get back up to the listing.
function currentAttrs(isCurrent, exact) {
  if (!isCurrent) return '';
  return ` class="is-current" aria-current="page"${exact ? ' aria-disabled="true" data-disabled-nav="true"' : ''}`;
}

// Menu rows carry a sequence number; generating it here means adding or
// reordering an item never requires renumbering anything by hand.
function renderMenuLinks(rows) {
  return rows
    .map(({ href, label, attrs = '' }, i) => {
      const num = String(i + 1).padStart(2, '0');
      return `      <a href="${href}"${attrs}><span class="menu-num">${num}</span> ${label}</a>`;
    })
    .join('\n');
}

// Menu rows from content/ for `locale`: `site.contentMenu`, which build.js
// adds to the site data (every listed section, and any page in one with
// `nav:`). Each entry: { path, order, label: {en, zh}, locales: {en, zh} }.
// A page with no twin in this locale still appears, pointing at the language
// it does exist in.
function contentMenuRows(site, locale, current, exact) {
  return (site.contentMenu || []).map((entry) => ({
    order: entry.order,
    href: localePath(linkLocaleFor(entry.locales, locale), entry.path),
    label: entry.label[locale] || entry.label.en,
    attrs: currentAttrs(entry.path === current, exact),
  }));
}

// `langToggle` = { label, aria, href }: the button that switches to the other
// language version of the current page (or, on the 404 page, to 首页). Pass null
// when the page has no twin — offering a switch that only dumps the reader on
// another homepage is worse than offering none.
function navbarInner(locale, site, { menuLinks, langToggle }) {
  const s = site[locale];
  const homeHref = localePath(locale, '/');
  const langButton = langToggle
    ? `
      <button class="lang-toggle" data-lang-href="${langToggle.href}" aria-label="${langToggle.aria}">${langToggle.label}</button>`
    : '';
  return `<header class="navbar">
  <div class="nav-inner">
    <a href="${homeHref}" class="nav-logo">${s.logo.first}${s.logo.separator}<span>${s.logo.last}</span></a>
    <div class="nav-right">${langButton}
      <button class="hamburger" aria-label="${s.hamburgerAria}" aria-expanded="false" aria-controls="menuOverlay">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>

<div class="menu-overlay" id="menuOverlay">
  <div class="menu-backdrop"></div>
  <div class="menu-panel">
    <button class="menu-close" aria-label="${s.menuCloseAria}">&times;</button>

    <div class="menu-logo">${s.logo.first}${s.logo.separator}<span>${s.logo.last}</span></div>
    <div class="menu-tagline">${s.tagline}</div>

    <nav class="menu-nav">
${menuLinks}
    </nav>

    <div class="menu-bottom">
      <div class="menu-bottom-label">${s.contactLabel}</div>
      <div class="menu-contacts">
        <a href="mailto:${s.email}">${s.email}</a>
        <a href="${s.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${s.resume.url}" target="_blank" rel="noopener noreferrer" download>${s.resume.label}</a>
      </div>
    </div>
  </div>
</div>`;
}

// Menu for every page except the homepage. `current` is the top-level entry
// the page belongs to ('projects', 'about', a content page's or listed
// section's path, or null); `exact` as in currentAttrs.
function navbarDefault(locale, site, { current = null, exact = false, langToggle }) {
  const s = site[locale];
  const builtIn = [
    ['home', 10, localePath(locale, '/'), s.menu.home],
    ['projects', 20, localePath(locale, '/projects/'), s.menu.projects],
    ['about', 30, localePath(locale, '/about/'), s.menu.about],
  ].map(([key, order, href, label]) => ({ order, href, label, attrs: currentAttrs(key === current, exact) }));

  const rows = [...builtIn, ...contentMenuRows(site, locale, current, exact)].sort((a, b) => a.order - b.order);
  return navbarInner(locale, site, { menuLinks: renderMenuLinks(rows), langToggle });
}

// `hasArchive`: whether the homepage shows its Archive strip; without it the
// menu's #archive would point at an id that is not on the page.
function navbarMain(locale, site, { langToggle, hasArchive }) {
  const s = site[locale];
  const builtIn = [
    ['#hero', 10, s.menu.home],
    ['#featured', 20, s.menu.projects],
    ['#experience', 30, s.menu.experience],
    ['#about', 40, s.menu.about],
    ['#skills', 50, s.menu.skills],
    ['#archive', 55, s.menu.archive],
    ['#contact', 60, s.menu.contact],
  ]
    .filter(([href]) => href !== '#archive' || hasArchive)
    .map(([href, order, label]) => ({ order, href, label }));

  // Only the homepage's own sections. Listed content is reachable through
  // #archive, so it is not repeated here; the sub-page menu (navbarDefault)
  // carries the real links instead.
  const rows = builtIn.sort((a, b) => a.order - b.order);
  return navbarInner(locale, site, { menuLinks: renderMenuLinks(rows), langToggle });
}

// The year is rendered at build time and refreshed by script.js at runtime.
function footerHtml(locale, site) {
  const s = site[locale];
  return `<footer class="footer">
  <div class="footer-inner">
    <div class="footer-name">${s.footer.name}</div>
    <div class="footer-contacts">
      <a href="mailto:${s.email}">${s.email}</a>
      <a href="${s.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="${s.resume.url}" target="_blank" rel="noopener noreferrer" download>${s.resume.label}</a>
    </div>
    <p class="footer-copy">&copy; <span id="year">${new Date().getFullYear()}</span> ${s.footer.name} &mdash; ${s.footer.copy}</p>
  </div>
</footer>`;
}

// The "← Back to <section>" button every sub-page opens with: project details
// back to Projects, a section's pages back to the section. It sits just above
// the hero, close to the title; CSS pulls in the following .page-hero's top
// padding, which otherwise assumes it is first on the page.
function backBar(site, locale, href, name) {
  return `
  <div class="section-back">
    <div class="container">
      <div class="back-link">
        <a href="${href}">${site[locale].ui.backTo.replace('{name}', name)}</a>
      </div>
    </div>
  </div>
`;
}

// Language-toggle props for a page whose other-language twin lives at `alternatePath`.
function langToggleFor(s, alternatePath) {
  return { label: s.langToggle.label, aria: s.langToggle.aria, href: alternatePath };
}

// `headHtml` replaces the SEO/social block for pages that should not be
// indexed (404), and `unlisted` swaps it for unlistedHead;
// everything else gets the full canonical/hreflang/OG set.
// `title` is the page's bare name; every tab and social card reads
// "<title> | <site name>", built here and nowhere else.
// `dent` turns on script.js's cursor-follow dent: only the homepage, About,
// the Projects listing and the 404 page have it.
function page({ locale, site, title: name, description, canonicalPath, alternatePath, ogImage, nav, extraHead, headHtml, body, monolingual = false, unlisted = false, dent = false }) {
  const s = site[locale];
  const title = `${name} | ${s.footer.name}`;
  const seoHead = unlisted
    ? unlistedHead({ title, description })
    : head({ locale, s, title, description, canonicalPath, alternatePath, ogImage, monolingual });
  return `<!DOCTYPE html>
<html lang="${s.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
${headHtml || seoHead}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@500;600;700&display=swap" />
  <link rel="stylesheet" href="${STYLE_URL}" />${extraHead ? `\n${extraHead}` : ''}
</head>
<body${dent ? ' data-dent' : ''}>

${nav}
${body}
${footerHtml(locale, site)}

  <script src="${SCRIPT_URL}"></script>
</body>
</html>
`;
}

module.exports = {
  COPY_URL,
  localePath,
  linkLocaleFor,
  navbarDefault,
  navbarMain,
  backBar,
  langToggleFor,
  page,
};
