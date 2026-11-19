// Every page template, for build/build.js (require('./templates')).
//   layout.js   page(), head, navbar, footer, back link, asset versions
//   lists.js    small pieces several pages share, the title block among them
//   home.js     the homepage, project and experience cards, Archive strip
//   pages.js    About, Projects, project details, 404
//   sections.js everything built from content/

const { localePath } = require('./layout');
const { homePage } = require('./home');
const { aboutPage, projectsListPage, detailPage, notFoundPage } = require('./pages');
const { sectionPage, sectionItemPage } = require('./sections');

module.exports = {
  localePath,
  homePage,
  aboutPage,
  projectsListPage,
  detailPage,
  notFoundPage,
  sectionPage,
  sectionItemPage,
};
