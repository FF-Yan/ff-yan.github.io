# content/

Everything written by hand lives here. Run `npm run build` after any change
(it rebuilds the whole site into `_site/`, so a deleted file disappears from
the site too) and `npm run serve` to preview it.

## One rule: the folder is the URL

```
content/
  test-page.md              ->  /test-page/                a page on its own
  extras/                   ->  /extras/                   a section
    index.html              ->  /extras/                   the section's own page
    index.zh.html           ->  /zh/extras/
    hello.md                ->  /extras/hello/             one of its pages
    hello.zh.md             ->  /zh/extras/hello/
  courses/                  ->  /courses/
    index.md
    cs4530/                 ->  /courses/cs4530/           a section inside a section
      index.md
      practice-1.md         ->  /courses/cs4530/practice-1/
      diagram.png           ->  /courses/cs4530/diagram.png        copied as-is
      starter/              ->  /courses/cs4530/starter/           copied as-is
      _private/             ->  never committed, never published
```

- **A folder with an `index.md` (or `.html`) is a section.** Its index is the
  section's own page: the body is the intro, and the build lists the
  section's pages and sections under it.
- **Every other `.md` / `.html` in it is one of its pages**, at
  `<folder>/<name>/`, with a back link to the section.
- **Anything else in a section is copied as it is**: images, PDFs, code, and
  folders without an index. Link to them relative to the page's own file, as
  in an editor or on GitHub: `![](diagram.png)`, `[starter](starter/main.ts)`.
- **Straight in `content/`** sit only pages (each on its own, `uses.md` ->
  `/uses/`) and sections. There is no `content/index.md`: the homepage is
  built from `build/data/`.
- **Names** of pages and sections are lowercase words joined by hyphens, and
  cannot be one the site already uses (`about`, `projects`, `zh`, `assets`).

Whatever the build cannot place fails it, with the file and the reason,
instead of being silently left out: a file straight in `content/`, a folder
there without an index, a page in a copied folder (it would go out as raw
source), a page and a folder of the same name, a misspelt or misplaced header
key. `README.md` files are documentation and are always skipped.

## The comment header

Every page and index opens with one HTML comment carrying its settings, one
`key: value` per line; the rest of the file is the body:

```markdown
<!-- title: Why puzzle bosses beat health bars
     date: 2026-10-21
     summary: One line shown in the listing. -->

Prose goes here, as Markdown.
```

Every key is in the [tables at the end](#every-key).

## HTML or Markdown

- **`.md`** is converted at build time (GitHub-flavoured Markdown, via
  `marked`). Best for prose. Raw HTML still works inside it.
- **`.html`** is inserted as-is. Best when most of the body is markup.

A name exists as one or the other: `notes.md` next to `notes.html` fails the
build. The two languages of a pair may differ (`notes.md` + `notes.zh.html`).

## One language or two

Every page and index may have a Chinese twin, `name.zh.md`, built under
`/zh/`. With a twin the two get `hreflang` both ways and the navbar's language
button swaps between them. Without one the page is in one language only: no
language button, no `hreflang`. Lists in the other language still show it,
linking to the language it exists in.

A section's settings (`listed`, `sort`, `copy`…) are read from its English
index; the Chinese index only needs its own wording (`title`, `label`,
`description`…).

## Listed or unlisted

A section is **unlisted** unless its index says `listed: true`: no menu entry,
no homepage link, no sitemap entry, and `noindex, nofollow` on every page.
The only way in is typing the URL. Pages straight in `content/` are unlisted.

`listed: true` goes on a folder straight in `content/`, and covers everything
in it. The section then joins the sub-page menu (once it holds a page), its
pages go in the sitemap, and with `sort: date` its newest pages appear in the
homepage's Archive strip (`STRIP_LIMIT` in `build/templates/home.js`).

Unlisted is not access control: anyone with the URL can open it, and the
sources are visible in the public GitHub repository.
- `robots.txt` deliberately does **not** mention unlisted paths: a `Disallow`
  line would advertise them, and stop crawlers from ever seeing the `noindex`.
- PDFs and other files cannot carry a `noindex` tag (GitHub Pages cannot set
  headers). They stay out of search only as long as nothing public links to
  them; the unlisted pages that do are `nofollow`.

### Menu order

Built-in entries sit at fixed numbers; the `01 02 03…` shown is generated.

```
sub-page menu          homepage menu
10  Home               10  Home       (#hero)
20  Projects           20  Projects   (#featured)
30  About              30  Experience (#experience)
                       40  About      (#about)
                       50  Skills     (#skills)
                       55  Archive    (#archive)
                       60  Contact    (#contact)
```

A listed section takes its place from `order:` (default 50; `25` sits between
Projects and About), and a page in it with `nav:` gets an entry of its own
(default 40). The homepage menu lists only the homepage's own sections.

## Private material

**A folder named `_private`, anywhere in the repo**, stays on this computer:
never committed (the root `.gitignore`), never read or published by the
build, so it isn't in the preview either. Everything outside one, PDFs
included, is committed and published. `npm run build` lists any page that
links into `_private/`, or to anything else that doesn't exist, under
"Broken links" (the build still finishes).

## Writing the body

The body sits in an `<article class="entry-body">`. Its prose styling (heading
sizes, blue list markers, quote bar, code boxes, framed images) reaches only
the article's **own** content: its top-level elements, and lists nested in
its top-level lists. Anything you wrap in your own element keeps its own
look, so the site's classes from `styles/` work directly; set `width: wide`
if they need room:

```html
<div class="projects-grid">
  <div class="project-card">…</div>
</div>
<a class="btn btn-primary" href="…">A button</a>
```

### Tables, callouts and a contents list

````markdown
<!-- title: Exam 1 Review
     toc: Contents -->

## Async

| Term | Meaning |
| --- | --- |
| `await` | Pauses only the current function |

> [!NOTE] Key idea
> Code between two awaits is never interrupted.

> [!WARNING] Common mistakes
> - `setTimeout(f, 0)` does not run right away.
````

- **`toc:`** adds a numbered list of the page's `##` headings just before the
  first one, and numbers the headings to match.
- **Headings** get an id by GitHub's rule (`## Async` becomes `#async`, a
  Chinese heading keeps its Chinese), so `[see Async](#async)` works. An id
  you write yourself in HTML is kept.
- **Tables** scroll sideways inside their frame on a phone.
- **Callouts**: `> [!NOTE]`, `[!TIP]` and `[!IMPORTANT]` are green;
  `[!WARNING]` and `[!CAUTION]` are red. The rest of the first line is the
  label. On GitHub the same Markdown shows as GitHub's own alert boxes.

In an `.html` file write the same as HTML: `<table>` (wrapped for you), and
`<div class="callout">` or `<div class="callout callout-trap">` with a
`<p class="callout-label">` first. `test-page.md` and
`courses/cs4530/exam-1-study-guide.html` use all of them.

### Folded answers

Wrap an answer in `<details>` so it stays closed until the reader opens it.
Markdown works inside: keep a blank line after `<summary>` and before
`</details>`. A summary that starts with **Answer**, **Solution**, **答案** or
**解答** marks an answer; any other `<details>` (a hint, starter code) still
folds, but counts as part of the question.

```markdown
## Question 1

What does `add(1, 2)` return?

<details>
<summary>Answer</summary>

`3`

</details>
```

### Answering and copying into Claude (`copy: true`)

In a section with `copy: true` (and any section inside it), every page shows
a **Your answer** box with a **Copy question** link above each folded answer,
and a **Copy page** button above the text. Write your answers, then paste
into Claude (claude.ai, the app, or Claude Code), so it runs on your plan with
no API key.

- **Copy question**: one question (everything since the previous heading),
  your answer under **My answer:**, the folded reference answer, and a line
  naming the page.
- **Copy page**: the title, the section, the URL and the whole body, with each
  of your answers under its question and the folded answers included.
  It leaves the contents list out.
- What you write is kept in your browser per page and per question, filed
  under the question's text: editing a question's wording starts its box over.

The logic is `content/courses/course-copy.js`, kept with the courses since they
are its only users; it is published at `/courses/course-copy.js` like any other
file in the folder.

## Every key

<!-- keys:start — generated from build/content/keys.js by npm run build; edit it there -->

### A folder's `index.md`

| Key | |
| --- | --- |
| `title` | **Required.** The page's heading and its name in lists. The browser tab adds the site's name; don't write it. |
| `description` | Meta description and social card. Defaults to `summary`, then to the nearest section's `description`. |
| `summary` | The line under it in its section's list. |
| `eyebrow` | The small line above the title. A page defaults to its `group`, else its section's `label`; a page straight in `content/` to `// <name>`; a section to its `label` if it has one, else `// <folder>`. |
| `date` | _Required in a `sort: date` section._ `YYYY-MM-DD`. Sorts the section newest first and is shown under the title and in lists. |
| `group` | The heading it is listed under on its section's page; in a `sort: date` section, the word before its date instead. Items without one come first, with no heading. |
| `order` | Position in its section's list, lower first; without it, by name, with numbers compared as numbers (`week-2` before `week-10`). On a `listed` section, and on a page with `nav`, its place in the menu instead (default 50 and 40). |
| `toc` | Adds a numbered contents list of the `##` headings before the first one. Its value is the label; `toc: true` means "Contents". |
| `ogImage` | Social share image, for a listed page. Defaults to its section's, then the site's icon. |
| `label` | The section's short name: above its pages' titles, in "← Back to …", in the menu and in lists. Defaults to `title`. |
| `sub` | A line under the title (`Fall 2026`), also shown beside its `label` in its parent's list. |
| `listed` | _A folder straight in content/ only._ `true` puts the section in the menu and the sitemap, lets search engines index it, and (with `sort: date`) its newest pages on the homepage. Everything inside it is listed too. Without it a section, and all it holds, is unlisted: reached only by typing its URL, `noindex, nofollow`. |
| `sort` | `date`: its pages are listed newest first, in one list, each with its date. Without it: by `order` and name, under `group` headings. |
| `groups` | The order of the `group` headings: `Review, Practice`. Groups not named here follow, in the order of their first page. |
| `copy` | `true` adds "Copy page" and "Copy question" (content/courses/course-copy.js) to its pages and those of any section inside it. |

### Any other page

| Key | |
| --- | --- |
| `title` | **Required.** The page's heading and its name in lists. The browser tab adds the site's name; don't write it. |
| `description` | Meta description and social card. Defaults to `summary`, then to the nearest section's `description`. |
| `summary` | The line under it in its section's list. |
| `eyebrow` | The small line above the title. A page defaults to its `group`, else its section's `label`; a page straight in `content/` to `// <name>`; a section to its `label` if it has one, else `// <folder>`. |
| `date` | _Required in a `sort: date` section._ `YYYY-MM-DD`. Sorts the section newest first and is shown under the title and in lists. |
| `group` | The heading it is listed under on its section's page; in a `sort: date` section, the word before its date instead. Items without one come first, with no heading. |
| `order` | Position in its section's list, lower first; without it, by name, with numbers compared as numbers (`week-2` before `week-10`). On a `listed` section, and on a page with `nav`, its place in the menu instead (default 50 and 40). |
| `toc` | Adds a numbered contents list of the `##` headings before the first one. Its value is the label; `toc: true` means "Contents". |
| `ogImage` | Social share image, for a listed page. Defaults to its section's, then the site's icon. |
| `width` | `wide` removes the reading-width limit, for cards and columns. |
| `nav` | _In a listed section only._ Gives the page its own menu entry, with this label. A `.zh` twin's `nav` labels the Chinese menu. |
| `back` | `false` removes the "← Back to …" link. |

<!-- keys:end -->
