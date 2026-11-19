// The other built-in pages: About, the Projects listing, each project's
// detail page, and the 404.

const { FAVICON } = require('../data/site');
const { localePath, navbarDefault, backBar, langToggleFor, page } = require('./layout');
const { tagList, paragraphs, hero } = require('./lists');
const { projectCard, experienceCard } = require('./home');

// Detail page: the first link is the call to action, the rest are secondary.
function detailLinksHtml(ui, links) {
  return links
    .map((ext, i) => `<a href="${ext.url}" class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'}" target="_blank" rel="noopener noreferrer">${ui.external[ext.type]}</a>`)
    .join('\n            ');
}

function aboutPage(locale, site) {
  const s = site[locale];
  const a = s.about;
  const otherLocale = locale === 'en' ? 'zh' : 'en';

  const body = `${hero(a.pageEyebrow, a.pageTitle)}
  <!-- ===== Bio ===== -->
  <section class="section">
    <div class="container">
      <div class="about-card reveal-target">
        <div class="avatar"><img src="/assets/images/profile.webp" alt="${s.footer.name}" width="800" height="1176" loading="lazy" class="avatar-img"></div>
        <div class="about-text">
          ${paragraphs(a.bio)}
          <a href="${localePath(locale, '/#contact')}" class="btn btn-primary btn-sm">${a.getInTouch}</a>
        </div>
      </div>
    </div>
  </section>

  <!-- ===== Education ===== -->
  <section class="section section-alt">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${a.educationEyebrow}</div>
        <h2 class="section-title">${a.educationTitle}</h2>
      </div>
      <div class="education-card reveal-target">
        <div class="edu-header">
          <div>
            <h3>${a.education.school}</h3>
            <p class="edu-location">${a.education.location}</p>
          </div>
          <div class="edu-dates">${a.education.dates}</div>
        </div>
        <p class="edu-degree">${a.education.degree}</p>
        <div class="edu-details">
          ${a.education.badges.map((b) => `<span class="edu-badge">${b}</span>`).join('\n          ')}
        </div>
        <div>
          <p class="edu-coursework-label">${a.education.courseworkLabel}</p>
          <p class="edu-coursework-list">
            ${a.education.coursework}
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- ===== Work Experience ===== -->
  <section id="experience" class="section">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${a.experienceEyebrow}</div>
        <h2 class="section-title">${a.experienceTitle}</h2>
      </div>

${a.experiences.map(experienceCard).join('\n\n')}
    </div>
  </section>

  <!-- ===== Leadership ===== -->
  <section class="section section-alt">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${a.leadershipEyebrow}</div>
        <h2 class="section-title">${a.leadershipTitle}</h2>
      </div>

${experienceCard(a.leadership)}
    </div>
  </section>
`;

  return page({
    locale,
    site,
    title: a.title,
    description: a.description,
    canonicalPath: locale === 'en' ? '/about/' : '/zh/about/',
    alternatePath: localePath(otherLocale, '/about/'),
    ogImage: '/assets/images/profile.webp',
    nav: navbarDefault(locale, site, { current: 'about', exact: true, langToggle: langToggleFor(s, localePath(otherLocale, '/about/')) }),
    body,
    dent: true,
  });
}

function projectsListPage(locale, site, projects) {
  const s = site[locale];
  const pp = s.projectsPage;
  const otherLocale = locale === 'en' ? 'zh' : 'en';
  const cards = projects
    .filter((p) => p[locale].listing)
    .map((p) => projectCard(p, locale, 'listing', s.ui))
    .join('\n\n');

  const body = `${hero(pp.pageEyebrow, pp.pageTitle)}
  <!-- ===== Projects Grid ===== -->
  <section class="section">
    <div class="container">
      <div class="feat-grid">

${cards}

      </div>
    </div>
  </section>
`;

  return page({
    locale,
    site,
    title: pp.title,
    description: pp.description,
    canonicalPath: locale === 'en' ? '/projects/' : '/zh/projects/',
    alternatePath: localePath(otherLocale, '/projects/'),
    ogImage: '/assets/images/chromatic/ingame1.webp',
    nav: navbarDefault(locale, site, { current: 'projects', exact: true, langToggle: langToggleFor(s, localePath(otherLocale, '/projects/')) }),
    body,
    dent: true,
  });
}

function detailPage(project, locale, site) {
  const s = site[locale];
  const p = project[locale];
  const d = p.detail;
  const otherLocale = locale === 'en' ? 'zh' : 'en';
  const ui = s.ui;
  const contributionsHeading = d.contributionsHeading || ui.contributions;

  const overviewImgAttrs = `width="${d.overviewImage.width}" height="${d.overviewImage.height}"`;
  const overviewThumb = d.overviewImage.overlay
    ? `<img src="${d.overviewImage.src}" alt="${d.overviewImage.alt}" ${overviewImgAttrs} class="thumb-img">
          <div class="thumb-overlay">
            <span class="thumb-label">${p.thumbLabel}</span>
          </div>`
    : `<img src="${d.overviewImage.src}" alt="${d.overviewImage.alt}" ${overviewImgAttrs} class="thumb-img">`;

  const gallerySlides = d.gallery
    .map((g) => `          <div class="gallery-slide">
            <img src="${g.src}" alt="${g.alt}" width="${g.width}" height="${g.height}" loading="lazy">
          </div>`)
    .join('\n');
  const galleryDots = d.gallery
    .map((_, i) => `            <button type="button" class="gallery-dot${i === 0 ? ' active' : ''}" aria-label="${ui.dotAria.replace('{n}', i + 1)}"${i === 0 ? ' aria-current="true"' : ''}></button>`)
    .join('\n');
  const hasMultipleShots = d.gallery.length > 1;
  const galleryNav = hasMultipleShots
    ? `        <div class="gallery-nav">
          <button type="button" class="gallery-btn" data-dir="-1" aria-label="${ui.prevAria}">${ui.prev}</button>
          <button type="button" class="gallery-btn" data-dir="1" aria-label="${ui.nextAria}">${ui.next}</button>
        </div>
`
    : '';
  const galleryDotsBlock = hasMultipleShots
    ? `          <div class="gallery-dots">
${galleryDots}
          </div>
`
    : '';

  const body = `
${backBar(site, locale, localePath(locale, '/projects/'), s.menu.projects)}${hero(d.pageEyebrow, p.title)}
  <!-- ===== Detail Content ===== -->
  <section class="section">
    <div class="container">

      <!-- Overview -->
      <div class="game-overview reveal-target">
        <div class="game-overview-thumb">
          ${overviewThumb}
        </div>
        <div class="game-info">
          <h2>${ui.overview}</h2>
          <p>
            ${d.overview}
          </p>
          <p>
            <strong>${ui.role}</strong> ${p.role} &nbsp;&middot;&nbsp;
            <strong>${ui.period}</strong> ${p.period}
          </p>
          <div class="project-tags">
            ${tagList(d.tags)}
          </div>
          <div class="game-links">
            ${detailLinksHtml(ui, project.externalLinks)}
            <a href="${localePath(locale, '/projects/')}" class="btn btn-outline">${ui.allProjects}</a>
          </div>
        </div>
      </div>

      <!-- Screenshots -->
      <div class="screenshot-gallery reveal-target">
        <div class="gallery-slides">
${gallerySlides}
        </div>
${galleryNav}        <div class="gallery-footer">
${galleryDotsBlock}          <div class="gallery-caption">${ui.screenshots}</div>
        </div>
      </div>

      <!-- Contributions -->
      <div class="game-section reveal-target">
        <h2>${contributionsHeading}</h2>
        <ul>
          ${d.contributions.map((c) => `<li>${c}</li>`).join('\n          ')}
        </ul>
      </div>

      <!-- Technical Details -->
      <div class="game-section reveal-target">
        <h2>${ui.techStack}</h2>
        <div class="project-tags">
          ${tagList(d.techTags)}
        </div>
      </div>

    </div>
  </section>
`;

  return page({
    locale,
    site,
    title: p.name || p.title,
    description: p.seo,
    canonicalPath: localePath(locale, `/projects/${project.slug}/`),
    alternatePath: localePath(otherLocale, `/projects/${project.slug}/`),
    ogImage: project.cardImage ? project.cardImage.src : '/assets/images/profile.webp',
    nav: navbarDefault(locale, site, { current: 'projects', langToggle: langToggleFor(s, localePath(otherLocale, `/projects/${project.slug}/`)) }),
    body,
  });
}

// GitHub Pages serves this one file for every missing URL, in either language.
function notFoundPage(site, catSvg) {
  const nf = site.en.notFound;
  const body = `
  <main class="notfound-wrap">
    <div class="notfound-inner">

      <div class="notfound-text">
        <p class="notfound-code">${nf.code}</p>
        <h1 class="notfound-title">${nf.heading}</h1>
        <p class="notfound-sub">${nf.sub}</p>
        <div class="notfound-actions">
          <a href="/" class="btn btn-outline">${nf.home}</a>
        </div>
      </div>

      <figure class="notfound-art">
${catSvg.trimEnd()}
        <figcaption class="notfound-caption">${nf.caption}</figcaption>
      </figure>

    </div>
  </main>
`;

  return page({
    locale: 'en',
    site,
    title: nf.title,
    headHtml: `  <meta name="robots" content="noindex" />
  <link rel="icon" type="image/webp" href="${FAVICON}" />`,
    nav: navbarDefault('en', site, { langToggle: nf.langToggle }),
    body,
    dent: true,
  });
}

module.exports = { aboutPage, projectsListPage, detailPage, notFoundPage };
