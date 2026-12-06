import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const run = promisify(execFile);
const source = resolve('assets/kuroshelf-icon.png');
const androidRes = resolve('android/app/src/main/res');
const manifestPath = resolve('android/app/src/main/AndroidManifest.xml');
const playAssetDir = resolve('build/release-assets');
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

await run('convert', ['-version']);
await mkdir(playAssetDir, { recursive: true });
for (const [density, size] of Object.entries(densities)) {
  const dir = resolve(androidRes, `mipmap-${density}`);
  await mkdir(dir, { recursive: true });
  await run('convert', [
    source, '-resize', `${Math.round(size * 0.8)}x${Math.round(size * 0.8)}`,
    '-gravity', 'center', '-background', '#0b1020', '-extent', `${size}x${size}`,
    resolve(dir, 'kuroshelf_icon.png'),
  ]);
}

const drawableDir = resolve(androidRes, 'drawable');
const adaptiveDir = resolve(androidRes, 'mipmap-anydpi-v26');
await mkdir(drawableDir, { recursive: true });
await mkdir(resolve(androidRes, 'values'), { recursive: true });
await mkdir(adaptiveDir, { recursive: true });
await run('convert', [
  source, '-resize', '72%x72%', '-gravity', 'center', '-background', 'none',
  '-extent', '432x432', resolve(drawableDir, 'kuroshelf_icon_foreground.png'),
]);
await writeFile(resolve(androidRes, 'values/kuroshelf.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="kuroshelf_icon_background">#0b1020</color></resources>\n`);
await writeFile(resolve(adaptiveDir, 'kuroshelf_icon.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/kuroshelf_icon_background"/><foreground android:drawable="@drawable/kuroshelf_icon_foreground"/></adaptive-icon>\n`);

let manifest = await readFile(manifestPath, 'utf8');
manifest = manifest.replace(/android:icon="@mipmap\/[^"]+"/, 'android:icon="@mipmap/kuroshelf_icon"');
manifest = manifest.replace(/android:roundIcon="@mipmap\/[^"]+"/, 'android:roundIcon="@mipmap/kuroshelf_icon"');
if (!manifest.includes('android:icon="@mipmap/kuroshelf_icon"')) {
  throw new Error('Could not set the KuroShelf launcher icon in AndroidManifest.xml');
}
await writeFile(manifestPath, manifest);

await run('convert', [
  source, '-resize', '512x512^', '-gravity', 'center', '-background', '#0b1020',
  '-extent', '512x512', resolve(playAssetDir, 'kuroshelf-play-store-icon-512.png'),
]);
console.log('Installed KuroShelf launcher icons and generated the 512px Play listing icon.');
