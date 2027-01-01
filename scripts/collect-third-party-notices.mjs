// Writes src/features/about/third-party-notices.txt: the license text of every package that ships
// in the app, found by walking the runtime (non-dev) dependency tree from package.json.
// Run with `npm run notices`; `npm run build` runs it first so releases always carry current notices.

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(import.meta.dirname, '..');
const outputPath = path.join(projectRoot, 'src/features/about/third-party-notices.txt');
const LICENSE_FILE_PATTERN = /^(licen[sc]e|copying|notice)([.-].*)?$/i;
const RULE = '='.repeat(80);

function readPackageJson(packageDir) {
  return JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
}

// Node's lookup: the nearest node_modules folder, walking up from the package that depends on it.
function findPackageDir(packageName, fromDir) {
  for (let searchDir = fromDir; ; searchDir = path.dirname(searchDir)) {
    const candidate = path.join(searchDir, 'node_modules', packageName);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
    if (searchDir === path.dirname(searchDir)) return null;
  }
}

function runtimeDependencyNames(packageJson) {
  return [...Object.keys(packageJson.dependencies ?? {}), ...Object.keys(packageJson.optionalDependencies ?? {})];
}

function collectPackageDirs() {
  const packageDirs = new Map();
  const pending = runtimeDependencyNames(readPackageJson(projectRoot)).map((name) => ({ name, fromDir: projectRoot }));
  while (pending.length > 0) {
    const { name, fromDir } = pending.pop();
    const packageDir = findPackageDir(name, fromDir);
    if (!packageDir || packageDirs.has(packageDir)) continue;
    packageDirs.set(packageDir, readPackageJson(packageDir));
    for (const childName of runtimeDependencyNames(packageDirs.get(packageDir))) pending.push({ name: childName, fromDir: packageDir });
  }
  return packageDirs;
}

function repositoryUrl(packageJson) {
  const repository = typeof packageJson.repository === 'string' ? packageJson.repository : packageJson.repository?.url;
  if (!repository) return packageJson.homepage ?? null;
  return repository.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/');
}

function licenseTexts(packageDir, declaredLicense) {
  const licenseFiles = fs.readdirSync(packageDir).filter((fileName) => LICENSE_FILE_PATTERN.test(fileName)).sort();
  if (licenseFiles.length === 0) return `No license file is included in this package. Its package.json declares: ${declaredLicense}.`;
  return licenseFiles.map((fileName) => fs.readFileSync(path.join(packageDir, fileName), 'utf8').trim()).join('\n\n');
}

function noticeEntry(packageDir, packageJson) {
  const declaredLicense = typeof packageJson.license === 'string' ? packageJson.license : 'not stated';
  const source = repositoryUrl(packageJson);
  const heading = [`${packageJson.name} ${packageJson.version}`, `License: ${declaredLicense}`];
  if (source) heading.push(`Source: ${source}`);
  return `${RULE}\n${heading.join('\n')}\n${'-'.repeat(80)}\n${licenseTexts(packageDir, declaredLicense)}\n`;
}

function buildNotices() {
  const entries = new Map();
  for (const [packageDir, packageJson] of collectPackageDirs()) {
    entries.set(`${packageJson.name}@${packageJson.version}`, noticeEntry(packageDir, packageJson));
  }
  const sortedEntries = [...entries.keys()].sort().map((key) => entries.get(key));
  const introduction = [
    'GrapherMD third-party notices',
    '',
    'GrapherMD includes the open-source software listed below. Each package keeps its own',
    'license, reproduced here as its authors published it.',
    '',
    'Electron and Chromium, which run the app, ship their own notices in the app folder:',
    'LICENSE.electron.txt and LICENSES.chromium.html.',
    '',
  ].join('\n');
  return `${introduction}\n${sortedEntries.join('\n')}`;
}

const notices = buildNotices();
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, notices);
console.log(`Wrote ${path.relative(projectRoot, outputPath)} (${(notices.match(/^={80}$/gm) ?? []).length} packages)`);
