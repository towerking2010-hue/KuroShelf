import { readdir, readFile, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const jsDir = join(root, 'www/js');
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
  for (const match of source.matchAll(/(?:from|import)\\s*\\(?\\s*['"](.+?)['"]\\s*\\)?/g)) {
    const specifier = match[1];
    if (!specifier.startsWith('.')) continue;
    const target = resolve(jsDir, specifier);
    try { await access(target); } catch { fail(`${file} imports missing file ${specifier}`); }
  }
}

const html = await readFile(join(root, 'www/index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
  const path = match[1];
  if (/^(https?:|data:|#)/i.test(path)) continue;
  const localPath = resolve(root, 'www', path);
  try { await access(localPath); } catch { fail(`index.html references missing asset ${path}`); }
}

if (failed) process.exit(1);
console.log(`KuroShelf checks passed: ${files.length} JavaScript modules, local imports and HTML assets.`);
