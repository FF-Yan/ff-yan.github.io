// Every page built from content/: a section's own page and its pages, in
// either language. Nodes come from build/content/tree.js. A listed section
// (and all it holds) gets the full head, the menu and the sitemap; any other
// is unlisted (unlistedHead in layout.js). The homepage's Archive strip reads
// the listed `sort: date` sections through archiveItems.

const { FAVICON } = require('../data/site');
const { COPY_URL, localePath, linkLocaleFor, navbarDefault, backBar, langToggleFor, page } = require('./layout');
const { entryList, emptyList, hero } = require('./lists');

// A node's header in `locale`, or in the language it exists in, so a list or
// back link never promises Chinese and then lands on English.
function metaIn(node, locale) {
  return node.twins[linkLocaleFor(node.twins, locale)].meta;
}

function hrefOf(node, locale) {
  return localePath(linkLocaleFor(node.twins, locale), node.path);
}

function labelOf(section, locale) {
  const meta = metaIn(section, locale);
  return meta.label || meta.title;
}

// The folder straight in content/ that `node` is in (or is).
function topOf(node) {
  let top = node;
  while (top.parent.parent) top = top.parent;
  return top;
}

// The first of `key` up the tree: the node's own, then each section's.
function inherited(node, locale, key) {
  for (let n = node.parent; n.parent; n = n.parent) {
    const value = metaIn(n, locale)[key];
    if (value) return value;
  }
  return '';
}

// One row of a section's list. Its small line names what a reader scans for:
// a section's label and `sub`, and in a dated list the group and the date.
function row(item, section, locale) {
  const meta = metaIn(item, locale);
  const label = [
    item.kind === 'section' && meta.label,
    section.dated && meta.group,
    item.kind === 'section' && meta.sub,
    section.dated && meta.date,
  ]
    .filter(Boolean)
    .join(' &middot; ');
  return { href: hrefOf(item, locale), label, title: meta.title, summary: meta.summary || '' };
}

// A dated section is one list, newest first. Any other is listed under its
// `group:` headings: items without one first, with no heading; then the groups
// `groups:` names, in that order; then any other, in the order of its first item.
function sectionLists(section, locale) {
  if (section.dated) {
    return section.items.length ? entryList(section.items.map((item) => row(item, section, locale))) : '';
  }
  const declared = (metaIn(section, locale).groups || '').split(',').map((g) => g.trim()).filter(Boolean);
  const groups = new Map(['', ...declared].map((name) => [name, []]));
  for (const item of section.items) {
    const name = metaIn(item, locale).group || '';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(row(item, section, locale));
  }
  return [...groups]
    .filter(([, rows]) => rows.length)
    .map(([name, rows]) => `${name ? `      <h2 class="section-group reveal-target">${name}</h2>\n` : ''}${entryList(rows)}`)
    .join('\n\n');
}

// Shared chrome for every page built from content/. `title` is the tab's name.
function contentPage(node, locale, site, { title, body, extraHead }) {
  const meta = node.twins[locale].meta;
  const other = locale === 'en' ? 'zh' : 'en';
  const hasTwin = Boolean(node.twins[other]);
  const alternatePath = localePath(other, node.path);
  const top = topOf(node);

  // A page with its own `nav:` is its own menu entry; anything else in a
  // listed section sits under the section's, which stays clickable as the
  // way back up.
  let current = null;
  let exact = false;
  if (node.kind === 'page' && node.meta.nav) [current, exact] = [node.path, true];
  else if (top.listed) [current, exact] = [top.path, node === top];

  return page({
    locale,
    site,
    title,
    description: meta.description || meta.summary || inherited(node, locale, 'description'),
    unlisted: !top.listed,
    canonicalPath: localePath(locale, node.path),
    alternatePath,
    monolingual: !hasTwin,
    ogImage: meta.ogImage || inherited(node, locale, 'ogImage') || FAVICON,
    nav: navbarDefault(locale, site, { current, exact, langToggle: hasTwin ? langToggleFor(site[locale], alternatePath) : null }),
    extraHead,
    body,
  });
}

// A section's own page (/<folder>/): back to the section above it, if any;
// its index's body as the intro, then its pages and sections. With nothing to
// list, a dated section (a feed) says "Nothing here yet"; any other does only
// when it has no intro either, so a folder with just an index is that page.
function sectionPage(section, locale, site) {
  const { meta, body: intro } = section.twins[locale];
  const label = meta.label || meta.title;
  const parent = section.parent;
  const back = parent.parent ? backBar(site, locale, hrefOf(parent, locale), labelOf(parent, locale)) : '';
  const lists = sectionLists(section, locale);
  const introHtml = intro ? `      <div class="entry-intro reveal-target">\n${intro}\n      </div>\n\n` : '';

  return contentPage(section, locale, site, {
    title: label === meta.title ? meta.title : `${label} &middot; ${meta.title}`,
    body: `${back}${hero(meta.eyebrow || meta.label || `// ${section.slug}`, meta.title, meta.sub && `<p class="page-date">${meta.sub}</p>`)}
  <section class="section">
    <div class="container">
${introHtml}${lists || (intro && !section.dated ? '' : emptyList(site, locale))}
    </div>
  </section>
`,
  });
}

// Any other page: back to its section, the page's group (else the section's
// name, which the back link already shows) above the title, the date under
// it in a dated section, then the body as an article. A page straight in content/ has no section: no back
// link, `// <name>` above it. In a `copy: true` section, course-copy.js adds
// "Copy page" above the article and "Copy question" above each folded
// answer; data-course names the section there. The script is the courses'
// own (content/courses/course-copy.js), as they are its only users so far.
function sectionItemPage(item, locale, site) {
  const { meta, body } = item.twins[locale];
  const section = item.parent;
  const atRoot = !section.parent;
  const name = atRoot ? '' : labelOf(section, locale);
  const back = !atRoot && meta.back !== 'false' ? backBar(site, locale, hrefOf(section, locale), name) : '';
  const eyebrow = meta.eyebrow || (atRoot ? `// ${item.slug}` : meta.group || name);
  const date = section.dated && `<time class="page-date" datetime="${meta.date}">${meta.date}</time>`;
  const bodyClass = meta.width === 'wide' ? 'entry-body entry-body-wide' : 'entry-body';
  const sectionTitle = atRoot ? '' : metaIn(section, locale).title;
  const copy = section.copy ? ` data-course="${name === sectionTitle ? name : `${name}: ${sectionTitle}`}"` : '';

  return contentPage(item, locale, site, {
    title: atRoot ? meta.title : `${meta.title} &middot; ${name}`,
    extraHead: section.copy ? `  <script type="module" src="${COPY_URL}"></script>` : '',
    body: `${back}${hero(eyebrow, meta.title, date)}
  <section class="section">
    <div class="container">
      <article class="${bodyClass} reveal-target"${copy}>
${body}
      </article>
    </div>
  </section>
`,
  });
}

// The pages of the listed `sort: date` sections, newest first, as the
// homepage strip shows them. Untranslated pages still appear, pointing at the
// language they exist in.
function archiveItems(sections, locale) {
  return sections
    .flatMap((section) => section.items.filter((i) => i.kind === 'page').map((item) => ({ item, section })))
    .sort((a, b) => b.item.meta.date.localeCompare(a.item.meta.date))
    .map(({ item, section }) => {
      const meta = metaIn(item, locale);
      return {
        kind: meta.group || labelOf(section, locale),
        href: hrefOf(item, locale),
        title: meta.title,
        summary: meta.summary || meta.description || '',
        date: meta.date,
      };
    });
}

// The strip's "All <section> →" buttons.
function archiveLinks(sections, locale) {
  return sections.map((section) => ({ href: hrefOf(section, locale), label: labelOf(section, locale) }));
}

module.exports = { sectionPage, sectionItemPage, archiveItems, archiveLinks };
