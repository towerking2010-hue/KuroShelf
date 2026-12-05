import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const dir = new URL('../www/js/', import.meta.url);
const files = (await readdir(dir)).filter(x => x.endsWith('.js'));
let failed = false;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', join(dir.pathname, file)], { stdio: 'inherit' });
  if (result.status !== 0) failed = true;
}
if (failed) process.exit(1);
console.log(`Syntax check passed: ${files.length} JavaScript modules.`);
