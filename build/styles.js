// styles/*.css, joined in this order into the one stylesheet the site loads
// (_site/style.css). Later files may override earlier ones, as in one file.
// A file in styles/ that is not listed here fails the build rather than
// silently never loading.

const fs = require('fs');
const path = require('path');

const STYLES_DIR = path.join(__dirname, '..', 'styles');
const ORDER = ['base.css', 'layout.css', 'home.css', 'pages.css', 'prose.css', 'courses.css'];

function mergedCss() {
  const present = fs.readdirSync(STYLES_DIR).filter((f) => f.endsWith('.css'));
  for (const file of present) {
    if (!ORDER.includes(file)) throw new Error(`styles/${file}: add it to ORDER in build/styles.js, or it never loads`);
  }
  return ORDER.map((file) => {
    const abs = path.join(STYLES_DIR, file);
    if (!fs.existsSync(abs)) throw new Error(`styles/${file} is listed in build/styles.js but missing`);
    return `/* ---- styles/${file} ---- */\n\n${fs.readFileSync(abs, 'utf8').trim()}\n`;
  }).join('\n');
}

module.exports = { css: mergedCss() };
