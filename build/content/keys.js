// Every key a content/ header may carry, in one table. The build checks each
// header against it (a misspelt or misplaced key fails), and the key tables
// in content/README.md are generated from it, so a key is described once,
// here, and nowhere else.
//
// `on` is where it may appear: 'index' (a folder's index.md, the section's own
// page), 'page' (any other page), or both.
// `values`, if set, is the only thing it may say; leaving it out is the other
// choice.
// `when`, if set, is a condition tree.js checks with the whole tree in view;
// it is only documentation here.

const KEYS = {
  title: {
    on: ['index', 'page'],
    required: true,
    doc: "The page's heading and its name in lists. The browser tab adds the site's name; don't write it.",
  },
  description: {
    on: ['index', 'page'],
    doc: "Meta description and social card. Defaults to `summary`, then to the nearest section's `description`.",
  },
  summary: {
    on: ['index', 'page'],
    doc: "The line under it in its section's list.",
  },
  eyebrow: {
    on: ['index', 'page'],
    doc: "The small line above the title. A page defaults to its `group`, else its section's `label`; a page straight in `content/` to `// <name>`; a section to its `label` if it has one, else `// <folder>`.",
  },
  date: {
    on: ['index', 'page'],
    when: 'required in a `sort: date` section',
    doc: '`YYYY-MM-DD`. Sorts the section newest first and is shown under the title and in lists.',
  },
  group: {
    on: ['index', 'page'],
    doc: "The heading it is listed under on its section's page; in a `sort: date` section, the word before its date instead. Items without one come first, with no heading.",
  },
  order: {
    on: ['index', 'page'],
    doc: "Position in its section's list, lower first; without it, by name, with numbers compared as numbers (`week-2` before `week-10`). On a `listed` section, and on a page with `nav`, its place in the menu instead (default 50 and 40).",
  },
  toc: {
    on: ['index', 'page'],
    doc: 'Adds a numbered contents list of the `##` headings before the first one. Its value is the label; `toc: true` means "Contents".',
  },
  ogImage: {
    on: ['index', 'page'],
    doc: "Social share image, for a listed page. Defaults to its section's, then the site's icon.",
  },
  label: {
    on: ['index'],
    doc: 'The section\'s short name: above its pages\' titles, in "← Back to …", in the menu and in lists. Defaults to `title`.',
  },
  sub: {
    on: ['index'],
    doc: 'A line under the title (`Fall 2026`), also shown beside its `label` in its parent\'s list.',
  },
  listed: {
    on: ['index'],
    values: ['true'],
    when: 'a folder straight in content/ only',
    doc: "`true` puts the section in the menu and the sitemap, lets search engines index it, and (with `sort: date`) its newest pages on the homepage. Everything inside it is listed too. Without it a section, and all it holds, is unlisted: reached only by typing its URL, `noindex, nofollow`.",
  },
  sort: {
    on: ['index'],
    values: ['date'],
    doc: '`date`: its pages are listed newest first, in one list, each with its date. Without it: by `order` and name, under `group` headings.',
  },
  groups: {
    on: ['index'],
    doc: 'The order of the `group` headings: `Review, Practice`. Groups not named here follow, in the order of their first page.',
  },
  copy: {
    on: ['index'],
    values: ['true'],
    doc: '`true` adds "Copy page" and "Copy question" (content/courses/course-copy.js) to its pages and those of any section inside it.',
  },
  width: {
    on: ['page'],
    values: ['wide'],
    doc: '`wide` removes the reading-width limit, for cards and columns.',
  },
  nav: {
    on: ['page'],
    when: 'in a listed section only',
    doc: 'Gives the page its own menu entry, with this label. A `.zh` twin\'s `nav` labels the Chinese menu.',
  },
  back: {
    on: ['page'],
    values: ['false'],
    doc: '`false` removes the "← Back to …" link.',
  },
};

// The first problem with `meta` as a header of `kind`, or null.
function checkKeys(meta, kind) {
  for (const key of Object.keys(meta)) {
    const spec = KEYS[key];
    if (!spec) return `unknown key "${key}:" (content/README.md lists them all)`;
    if (!spec.on.includes(kind)) {
      return `"${key}:" belongs in ${spec.on.includes('index') ? "a folder's index" : 'a page, not an index'}`;
    }
    if (spec.values && !spec.values.includes(meta[key])) {
      return `"${key}:" is ${spec.values.join(' or ')}, or left out`;
    }
  }
  for (const [key, spec] of Object.entries(KEYS)) {
    if (spec.required && spec.on.includes(kind) && !meta[key]) return `missing "${key}:" in the comment header`;
  }
  return null;
}

// The Markdown tables for content/README.md, one per kind.
function keyTables() {
  const table = (kind) => {
    const rows = Object.entries(KEYS)
      .filter(([, spec]) => spec.on.includes(kind))
      .map(([key, spec]) => {
        const note = [spec.required && '**Required.**', spec.when && `_${spec.when[0].toUpperCase()}${spec.when.slice(1)}._`]
          .filter(Boolean)
          .join(' ');
        return `| \`${key}\` | ${note ? `${note} ` : ''}${spec.doc} |`;
      });
    return ['| Key | |', '| --- | --- |', ...rows].join('\n');
  };
  return `### A folder's \`index.md\`\n\n${table('index')}\n\n### Any other page\n\n${table('page')}`;
}

module.exports = { KEYS, checkKeys, keyTables };
