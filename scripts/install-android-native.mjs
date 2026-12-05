import { cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
const root = new URL('../', import.meta.url).pathname;
const source = join(root, 'native/android/com/kuroshelf/reader');
const target = join(root, 'android/app/src/main/java/com/kuroshelf/reader');
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true, force: true });
console.log('Installed KuroShelf Android SAF plugin and MainActivity registration.');
