// Builds the GitHub Pages website into out/site: the home page from site/home.html (with the hero
// tablet from site/tablet.svg inlined so its wedges can animate) and the privacy page from PRIVACY.md,
// both wrapped in site/layout.html, plus the styles, images, app icon and fonts.
// Run with `npm run site`; .github/workflows/pages.yml runs it to publish the site.

import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';

const projectRoot = path.resolve(import.meta.dirname, '..');
const siteSourceDir = path.join(projectRoot, 'site');
const outputDir = path.join(projectRoot, 'out', 'site');
const fontsDir = path.join(projectRoot, 'node_modules', '@fontsource-variable');

const FONT_FILES = {
  'instrument-sans.woff2': path.join(fontsDir, 'instrument-sans', 'files', 'instrument-sans-latin-wdth-normal.woff2'),
  'literata.woff2': path.join(fontsDir, 'literata', 'files', 'literata-latin-opsz-normal.woff2'),
};

const escapeAttribute = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function readSource(fileName) {
  return fs.readFileSync(path.join(siteSourceDir, fileName), 'utf8');
}

// root is the relative path from the page back to the site root, so the site works under any base path.
function renderPage({ title, description, content, root, bodyClass }) {
  const values = { title: escapeAttribute(title), description: escapeAttribute(description), content, root, bodyClass };
  return readSource('layout.html').replace(/\{\{(\w+)\}\}/g, (placeholder, key) => values[key] ?? placeholder);
}

function writePage(relativePath, html) {
  const targetPath = path.join(outputDir, relativePath);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, html);
}

function copyAssets() {
  for (const fileName of ['style.css', 'frieze.svg', 'frieze-glazed.svg', 'bricks.svg']) {
    fs.copyFileSync(path.join(siteSourceDir, fileName), path.join(outputDir, fileName));
  }
  fs.copyFileSync(path.join(projectRoot, 'public', 'app-icon.png'), path.join(outputDir, 'app-icon.png'));
  fs.mkdirSync(path.join(outputDir, 'fonts'), { recursive: true });
  for (const [fileName, sourcePath] of Object.entries(FONT_FILES)) fs.copyFileSync(sourcePath, path.join(outputDir, 'fonts', fileName));
  // Google Search Console proves site ownership with a file it names, served as is.
  for (const fileName of fs.readdirSync(siteSourceDir).filter((name) => /^google[\w-]*\.html$/.test(name))) {
    fs.copyFileSync(path.join(siteSourceDir, fileName), path.join(outputDir, fileName));
  }
  // Stops GitHub Pages running the files through Jekyll.
  fs.writeFileSync(path.join(outputDir, '.nojekyll'), '');
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

writePage('index.html', renderPage({
  title: 'GrapherMD: a local-first Markdown editor',
  description: 'A free, open-source Markdown editor that keeps your notes as plain files and syncs them through your own Google Drive.',
  content: readSource('home.html').replace('{{tablet}}', readSource('tablet.svg')),
  root: '',
  bodyClass: 'page--home',
}));

writePage('privacy/index.html', renderPage({
  title: 'Privacy Policy - GrapherMD',
  description: 'What the GrapherMD app does with your data.',
  content: marked.parse(fs.readFileSync(path.join(projectRoot, 'PRIVACY.md'), 'utf8')),
  root: '../',
  bodyClass: 'page--text',
}));

copyAssets();
console.log(`Built the website in ${path.relative(projectRoot, outputDir)}`);
