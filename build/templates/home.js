// The homepage: its sections, the project and experience cards (which the
// About and Projects pages reuse), and the Archive strip.

const { localePath, navbarMain, langToggleFor, page } = require('./layout');
const { tagList, paragraphs } = require('./lists');
const { archiveItems, archiveLinks } = require('./sections');

// Card links: plain text links, in data order.
function externalLinksHtml(ui, links) {
  return links
    .map((ext) => `<a href="${ext.url}" class="project-link-ext" target="_blank" rel="noopener noreferrer">${ui.external[ext.type]}</a>`)
    .join('\n              ');
}

// Renders a home ("featured") or listing project card. `view` is 'home' or 'listing'.
function projectCard(project, locale, view, ui) {
  const p = project[locale];
  const v = p[view];
  const detailHref = localePath(locale, `/projects/${project.slug}/`);
  const detailsBtn = p.detail
    ? `<a href="${detailHref}" class="btn-pixel">${ui.details}</a>\n              `
    : '';
  const thumbInner = project.cardIcon
    ? `<div class="project-thumb-inner">
              <span class="thumb-icon">${project.cardIcon}</span>
              <span class="thumb-label">${p.thumbLabel}</span>
            </div>`
    : `<img src="${project.cardImage.src}" alt="${project.cardImage.alt}" width="${project.cardImage.width}" height="${project.cardImage.height}" loading="lazy" class="thumb-img">
            <div class="thumb-overlay">
              <span class="thumb-label">${p.thumbLabel}</span>
            </div>`;

  return `        <div class="project-card reveal-target">
          <div class="project-thumb">
            ${thumbInner}
          </div>
          <div class="project-body">
            <div class="project-type">${p.type}</div>
            <h3>${p.title}</h3>
            <p class="project-role-date">${p.role} &middot; ${p.period}</p>
            <p class="project-desc">
              ${v.desc}
            </p>
            <div class="project-tags">
              ${tagList(v.tags)}
            </div>
            <div class="project-links">
              ${detailsBtn}${externalLinksHtml(ui, project.externalLinks)}
            </div>
          </div>
        </div>`;
}

// Work-experience / leadership entry. `location` is optional.
function experienceCard(entry) {
  const location = entry.location
    ? `\n            <p class="exp-location">${entry.location}</p>`
    : '';
  return `      <div class="experience-card reveal-target">
        <div class="exp-header">
          <div class="exp-info">
            <h3>${entry.org}</h3>${location}
          </div>
          <div class="exp-dates">${entry.dates}</div>
        </div>
        <p class="exp-role">${entry.role}</p>
        <ul class="exp-bullets">
          ${entry.bullets.map((b) => `<li>${b}</li>`).join('\n          ')}
        </ul>
      </div>`;
}

// Horizontal, snap-scrolling strip. Native overflow scrolling, so the
// trackpad, shift+wheel, touch and keyboard all work without extra JS.
// The homepage is a way in, not the index: it shows the newest few pages of
// the listed `sort: date` sections (`archive`) and leaves the rest to them.
// They scroll inside a framed box as wide as the other sections, so more
// cards never make this section stick out past them.
const STRIP_LIMIT = 8;

function contentStrip(locale, site, archive) {
  const items = archiveItems(archive, locale).slice(0, STRIP_LIMIT);
  if (!items.length) return '';

  const s = site[locale];
  const h = s.home;

  const moreLinks = archiveLinks(archive, locale)
    .map(({ href, label }) => `        <a class="btn btn-outline btn-sm" href="${href}">${s.ui.allInSection.replace('{section}', label)}</a>`)
    .join('\n');
  const cards = items
    .map(
      (item) => `        <a class="strip-card" href="${item.href}">
          <span class="strip-kind">${item.kind}</span>
          <h3 class="strip-title">${item.title}</h3>${
            item.summary ? `\n          <p class="strip-summary">${item.summary}</p>` : ''
          }${item.date ? `\n          <span class="strip-date">${item.date}</span>` : ''}
        </a>`
    )
    .join('\n');

  return `
  <!-- ===== Archive ===== -->
  <section id="archive" class="section section-alt">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.contentEyebrow}</div>
        <h2 class="section-title">${h.contentTitle}</h2>
      </div>
      <div class="strip-scroll reveal-target">
        <div class="strip-track">
${cards}
        </div>
      </div>
      <div class="archive-more reveal-target">
${moreLinks}
      </div>
    </div>
  </section>
`;
}

function homePage(locale, site, projects, homeFeaturedSlugs, archive) {
  const s = site[locale];
  const strip = contentStrip(locale, site, archive);
  const h = s.home;
  const otherLocale = locale === 'en' ? 'zh' : 'en';
  const cards = homeFeaturedSlugs
    .map((slug) => projects.find((p) => p.slug === slug))
    .map((p) => projectCard(p, locale, 'home', s.ui))
    .join('\n\n');

  const body = `
  <!-- ===== Hero ===== -->
  <section id="hero" class="hero">
    <div class="hero-bg" aria-hidden="true">
      <span class="hero-orb hero-orb-1"></span>
      <span class="hero-orb hero-orb-2"></span>
      <span class="hero-orb hero-orb-3"></span>
      <span class="hero-grid"></span>
    </div>
    <div class="hero-inner">
      <div class="hero-eyebrow">${h.heroEyebrow}</div>
      <h1 class="hero-name">${h.heroNameFirst}<br><span class="accent">${h.heroNameLast}</span></h1>
      <p class="hero-desc">
        ${h.heroDesc}
      </p>
      <div class="hero-cta">
        <a href="#featured" class="btn btn-primary">${h.heroCta.primary}</a>
        <a href="#contact" class="btn btn-outline">${h.heroCta.secondary}</a>
        <a href="${s.resume.url}" class="btn btn-outline" target="_blank" rel="noopener noreferrer" download>${h.heroCta.resume}</a>
      </div>
      <div class="hero-meta">
        <span class="hero-meta-item">${h.heroLocation}</span>
        <span class="hero-meta-item">${h.heroAvailability}</span>
      </div>
    </div>
    <span class="hero-scroll" aria-hidden="true"></span>
  </section>

  <!-- ===== Featured Projects ===== -->
  <section id="featured" class="section section-alt">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.featuredEyebrow}</div>
        <h2 class="section-title">${h.featuredTitle}</h2>
      </div>

      <div class="feat-grid">

${cards}
      </div>
      <div class="projects-more">
        <a href="${localePath(locale, '/projects/')}" class="btn btn-outline">${h.seeAllProjects}</a>
      </div>
    </div>
  </section>

  <!-- ===== Experience ===== -->
  <section id="experience" class="section">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.experienceEyebrow}</div>
        <h2 class="section-title">${h.experienceTitle}</h2>
      </div>

${s.about.experiences.filter((e) => e.featured).map(experienceCard).join('\n\n')}
      <div class="projects-more">
        <a href="${localePath(locale, '/about/#experience')}" class="btn btn-outline">${h.seeAllExperience}</a>
      </div>
    </div>
  </section>

  <!-- ===== About ===== -->
  <section id="about" class="section section-alt">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.aboutEyebrow}</div>
        <h2 class="section-title">${h.aboutTitle}</h2>
      </div>

      <div class="about-card reveal-target">
        <div class="avatar"><img src="/assets/images/profile.webp" alt="${s.footer.name}" width="800" height="1176" loading="lazy" class="avatar-img"></div>
        <div class="about-text">
          ${paragraphs(h.aboutText)}
          <a href="${localePath(locale, '/about/')}" class="btn btn-outline btn-sm">${h.fullProfile}</a>
        </div>
      </div>
    </div>
  </section>

  <!-- ===== Skills ===== -->
  <section id="skills" class="section">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.skillsEyebrow}</div>
        <h2 class="section-title">${h.skillsTitle}</h2>
      </div>

      <div class="skills-grid">
        <div class="skill-card reveal-target">
          <div class="skill-card-title">${h.skills.languagesTitle}</div>
          <ul class="skill-list">
            ${h.skills.languages.map((l) => `<li>${l}</li>`).join('\n            ')}
          </ul>
        </div>

        <div class="skill-card reveal-target">
          <div class="skill-card-title">${h.skills.toolsTitle}</div>
          <div class="tags-cloud">
            ${tagList(h.skills.tools)}
          </div>
        </div>

        <div class="skill-card reveal-target">
          <div class="skill-card-title">${h.skills.workflowTitle}</div>
          <div class="tags-cloud">
            ${tagList(h.skills.workflow)}
          </div>
        </div>

        <div class="skill-card reveal-target">
          <div class="skill-card-title">${h.skills.spokenTitle}</div>
          <ul class="skill-list">
            ${h.skills.spoken.map((l) => `<li>${l}</li>`).join('\n            ')}
          </ul>
        </div>
      </div>
    </div>
  </section>

${strip}
  <!-- ===== Contact ===== -->
  <section id="contact" class="section">
    <div class="container">
      <div class="section-header reveal-target">
        <div class="section-num">${h.contactEyebrow}</div>
        <h2 class="section-title">${h.contactTitle}</h2>
      </div>
      <p class="contact-intro reveal-target">
        ${h.contactIntro}
      </p>

      <form class="contact-form reveal-target">
        <div class="contact-form-row">
          <label class="form-field">
            <span class="form-label">${h.form.name}</span>
            <input class="contact-input" type="text" name="name" autocomplete="name" required />
          </label>
          <label class="form-field">
            <span class="form-label">${h.form.email}</span>
            <input class="contact-input" type="email" name="email" autocomplete="email" required />
          </label>
        </div>

        <label class="form-field">
          <span class="form-label">${h.form.subject}</span>
          <input class="contact-input" type="text" name="subject" required />
        </label>

        <label class="form-field">
          <span class="form-label">${h.form.message}</span>
          <textarea class="contact-input contact-textarea" name="message" rows="6" required></textarea>
        </label>

        <div class="contact-captcha">
          <div id="turnstile-container"></div>
        </div>

        <div class="contact-form-actions">
          <button
            type="submit"
            class="btn btn-primary"
            data-text-default="${h.form.submitDefault}"
            data-text-success="${h.form.submitSuccess}"
            data-text-error="${h.form.submitError}"
            data-text-captcha="${h.form.submitCaptcha}"
          >${h.form.submitDefault}</button>
        </div>
        <div class="contact-form-status" aria-live="polite"></div>
      </form>
    </div>
  </section>
`;

  return page({
    locale,
    site,
    title: h.title,
    description: h.description,
    canonicalPath: locale === 'en' ? '/' : '/zh/',
    alternatePath: localePath(otherLocale, '/'),
    ogImage: '/assets/images/profile.webp',
    nav: navbarMain(locale, site, { langToggle: langToggleFor(s, localePath(otherLocale, '/')), hasArchive: Boolean(strip) }),
    extraHead: '  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" defer></script>',
    body,
    dent: true,
  });
}

module.exports = { projectCard, experienceCard, homePage };
