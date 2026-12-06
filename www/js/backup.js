import { db, getSettings, setSetting, resetSettings } from './db.js';

const FORMAT = 'kuroshelf-backup';
const VERSION = 1;

async function pack(value, zip, counter) {
  if (value instanceof Blob) {
    const path = `payload/blobs/${counter.value++}.bin`;
    zip.file(path, value);
    return { __kuroshelfBlob: path, type: value.type || 'application/octet-stream' };
  }
  if (Array.isArray(value)) return Promise.all(value.map(v => pack(v, zip, counter)));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, child] of Object.entries(value)) out[key] = await pack(child, zip, counter);
    return out;
  }
  return value;
}

async function unpack(value, zip) {
  if (Array.isArray(value)) return Promise.all(value.map(v => unpack(v, zip)));
  if (value && typeof value === 'object') {
    if (typeof value.__kuroshelfBlob === 'string') {
      const entry = zip.file(value.__kuroshelfBlob);
      if (!entry) throw new Error('Backup is missing an image or file payload.');
      return new Blob([await entry.async('uint8array')], { type: value.type || '' });
    }
    const out = {};
    for (const [key, child] of Object.entries(value)) out[key] = await unpack(child, zip);
    return out;
  }
  return value;
}

export async function createBackup() {
  if (!globalThis.JSZip) throw new Error('Backup engine is unavailable.');
  const zip = new JSZip();
  const counter = { value: 0 };
  const stores = {};
  for (const name of ['books', 'days']) {
    stores[name] = await pack(await db.all(name), zip, counter);
  }
  const kvKeys = await db.keys('kv');
  const kvValues = await db.all('kv');
  stores.kv = await pack(kvKeys.map((key, index) => ({ key, value: kvValues[index] })), zip, counter);
  const keys = await db.keys('files');
  const values = await db.all('files');
  stores.files = [];
  for (let i = 0; i < keys.length; i++) {
    const path = `payload/files/${i}.bin`;
    zip.file(path, values[i]);
    stores.files.push({ key: keys[i], path, type: values[i]?.type || '' });
  }
  zip.file('manifest.json', JSON.stringify({
    format: FORMAT,
    version: VERSION,
    createdAt: new Date().toISOString(),
    settings: getSettings(),
    stores,
  }));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

export async function restoreBackup(file) {
  if (!globalThis.JSZip) throw new Error('Backup engine is unavailable.');
  const zip = await JSZip.loadAsync(file);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) throw new Error('This is not a KuroShelf backup.');
  const manifest = JSON.parse(await manifestFile.async('string'));
  if (manifest.format !== FORMAT || manifest.version !== VERSION || !manifest.stores) {
    throw new Error('This backup version is not supported.');
  }
  const restored = {};
  for (const name of ['books', 'days', 'kv']) {
    restored[name] = await unpack(manifest.stores[name] || [], zip);
  }
  restored.files = [];
  for (const item of manifest.stores.files || []) {
    const entry = zip.file(item.path);
    if (!entry) throw new Error('Backup is missing an imported file.');
    restored.files.push([item.key, new Blob([await entry.async('uint8array')], { type: item.type || '' })]);
  }
  // Validate every store before touching the current library.
  for (const name of ['books', 'days', 'kv']) {
    if (!Array.isArray(restored[name])) throw new Error('Backup data is incomplete.');
  }
  if (!Array.isArray(restored.files)) throw new Error('Backup file index is incomplete.');
  if (restored.books.some(item => !item || typeof item.id !== 'string' || typeof item.title !== 'string')) {
    throw new Error('Backup contains an invalid library entry.');
  }
  if (restored.days.some(item => !item || typeof item.day !== 'string')) {
    throw new Error('Backup contains invalid reading statistics.');
  }
  if (restored.kv.some(item => !item || !('key' in item) || !('value' in item))) {
    throw new Error('Backup settings data is invalid.');
  }
  if (restored.files.some(item => !Array.isArray(item) || item.length !== 2)) {
    throw new Error('Backup contains an invalid imported-file entry.');
  }

  // One transaction means an interrupted/failed restore cannot leave a half-empty library.
  await db.replaceAll({
    books: restored.books,
    days: restored.days,
    kv: restored.kv.map(item => [item.key, item.value]),
    files: restored.files,
  });
  resetSettings();
  for (const [key, value] of Object.entries(manifest.settings || {})) setSetting(key, value);
  return { books: restored.books.length, createdAt: manifest.createdAt };
}
