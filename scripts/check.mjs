import { readdir, readFile, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const jsDir = join(root, 'www/js');
const scriptsDir = join(root, 'scripts');
const files = (await readdir(jsDir)).filter(x => x.endsWith('.js'));
let failed = false;

function fail(message) {
  failed = true;
  console.error(`CHECK FAILED: ${message}`);
}

for (const file of files) {
  const path = join(jsDir, file);
  const result = spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' });
  if (result.status !== 0) failed = true;

  // Catch broken relative module imports before the Android build starts.
  const source = await readFile(path, 'utf8');
  for (const match of source.matchAll(/(?:from|import)\s*\(?\s*['"](.+?)['"]\s*\)?/g)) {
    const specifier = match[1];
    if (!specifier.startsWith('.')) continue;
    const target = resolve(jsDir, specifier);
    try { await access(target); } catch { fail(`${file} imports missing file ${specifier}`); }
  }
}

for (const file of (await readdir(scriptsDir)).filter(x => x.endsWith('.mjs'))) {
  const path = join(scriptsDir, file);
  const result = spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' });
  if (result.status !== 0) failed = true;
}

const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const capacitorVersions = [
  packageJson.dependencies?.['@capacitor/android'],
  packageJson.dependencies?.['@capacitor/core'],
  packageJson.devDependencies?.['@capacitor/cli'],
];
if (capacitorVersions.some(version => version !== capacitorVersions[0])) {
  fail('Capacitor Android, core and CLI versions must match.');
}
const capacitorConfig = JSON.parse(await readFile(join(root, 'capacitor.config.json'), 'utf8'));
if (capacitorConfig.appId !== 'com.kuroshelf.reader') {
  fail('Unexpected Android application ID.');
}
await access(join(root, 'PRIVACY_POLICY.md'));
await access(join(root, 'THIRD_PARTY_NOTICES.md'));

const html = await readFile(join(root, 'www/index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
  const path = match[1];
  if (/^(https?:|data:|#)/i.test(path)) continue;
  const localPath = resolve(root, 'www', path);
  try { await access(localPath); } catch { fail(`index.html references missing asset ${path}`); }
}

if (failed) process.exit(1);
console.log(`KuroShelf checks passed: ${files.length} app modules, build scripts, package metadata, local imports and HTML assets.`);
