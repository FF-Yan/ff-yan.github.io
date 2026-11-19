// Small pieces of markup more than one kind of page uses.

function tagList(tags) {
  return tags.map((t) => `<span class="tag">${t}</span>`).join('\n              ');
}

function paragraphs(list) {
  return list.map((t) => `<p>\n            ${t}\n          </p>`).join('\n          ');
}

// The ruled list of whole-row links on every section's page.
// Each row: { href, label, title, summary }; label and summary may be empty.
function entryList(rows) {
  const html = rows
    .map(({ href, label, title, summary }) => {
      const kicker = label ? `\n            <span class="entry-kicker">${label}</span>` : '';
      const line = summary ? `\n            <p class="entry-summary">${summary}</p>` : '';
      return `          <a class="entry-row reveal-target" href="${href}">${kicker}
            <h3 class="entry-title">${title}</h3>${line}
          </a>`;
    })
    .join('\n');
  return `        <div class="entry-list">\n${html}\n        </div>`;
}

function emptyList(site, locale) {
  return `        <p class="entry-empty">${site[locale].ui.sectionEmpty}</p>`;
}

// The title block at the top of every page but the homepage: a small line,
// the h1, and optionally one more line of markup under it.
function hero(eyebrow, title, sub) {
  return `
  <div class="page-hero">
    <div class="container">
      <div class="page-eyebrow">${eyebrow}</div>
      <h1 class="page-title">${title}</h1>${sub ? `\n      ${sub}` : ''}
    </div>
  </div>
`;
}

module.exports = { tagList, paragraphs, entryList, emptyList, hero };
