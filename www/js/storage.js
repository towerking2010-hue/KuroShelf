import { db, getSettings, setSetting } from './db.js';

const native = () => globalThis.Capacitor?.Plugins?.KuroShelfStorage || null;
const isNative = () => !!native();
const MiB = 1024 * 1024;

export const Storage = {
  isNative,
  async pickSources() {
    const plugin = native();
    if (plugin?.pickFiles) return (await plugin.pickFiles()).files || [];
    return null; // caller opens the browser file picker fallback
  },
  async addNativeFiles(files) {
    let added = 0;
    const errors = [];
    for (const file of files) {
      try {
        const id = crypto.randomUUID();
        const staged = await native().stageFile({ uri: file.uri, cacheKey: id, bookId: id, cacheLimitBytes: (getSettings().cacheLimitMiB || 512) * MiB });
        const response = await fetch(globalThis.Capacitor.convertFileSrc(staged.path));
        if (!response.ok) throw new Error('Could not read selected file');
        const blob = await response.blob();
        const { openBook, makeCover, sniff, extOf } = await import('./archive.js');
        const arch = await openBook(blob, file.name);
        const cover = await makeCover(await arch.getPage(0));
        const pageCount = arch.count;
        const kind = (await sniff(blob, file.name)) === 'pdf' ? 'PDF' : extOf(file.name).toUpperCase();
        arch.close();
        await db.put('books', {
          id, title: file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim(),
          filename: file.name, size: file.size || blob.size, kind, pageCount,
          page: 0, maxPage: 0, added: Date.now(), lastRead: 0, finished: false,
          favorite: false, tags: [], cover, seconds: 0,
          source: { type: 'document', uri: file.uri, provider: file.provider || 'device', mimeType: file.mimeType || '' },
          cacheKey: id, offline: false,
        });
        await native().deleteCache({ cacheKey: id });
        added++;
      } catch (e) { errors.push(`${file.name}: ${e.message || 'failed'}`); }
    }
    return { added, errors };
  },
  async getBlob(book) {
    const legacy = await db.get('files', book.id);
    if (legacy) return { blob: legacy, release: async () => {} };
    if (!book.source?.uri) throw new Error('The original file is unavailable. Re-link it from Storage settings.');
    const plugin = native();
    if (!plugin) throw new Error('This source needs the Android storage integration.');
    const staged = await plugin.stageFile({
      uri: book.source.uri,
      cacheKey: book.cacheKey || book.id,
      bookId: book.id,
      cacheLimitBytes: (getSettings().cacheLimitMiB || 512) * MiB,
    });
    const response = await fetch(globalThis.Capacitor.convertFileSrc(staged.path));
    if (!response.ok) { await plugin.deleteCache({ cacheKey: book.cacheKey || book.id }); throw new Error('Could not open the selected file. Check its storage permission.'); }
    const blob = await response.blob();
    return { blob, release: () => plugin.deleteCache({ cacheKey: book.cacheKey || book.id }) };
  },
  async relink(book) {
    const plugin = native();
    if (!plugin) throw new Error('Relinking document sources requires Android.');
    const picked = (await this.pickSources()) || [];
    const match = picked.find(f => f.name.toLowerCase() === book.filename.toLowerCase());
    if (!match) throw new Error(`Select the original file named ${book.filename}.`);
    await db.update('books', book.id, b => b ? ({ ...b, source: { ...b.source, uri: match.uri, provider: match.provider || 'document' } }) : undefined);
  },
  async pin(book) {
    if (!book.source?.uri || !native()) throw new Error('Offline pinning requires an Android file source.');
    await native().pinFile({ uri: book.source.uri, bookId: book.id, filename: book.filename });
    await db.update('books', book.id, b => b ? ({ ...b, offline: true }) : undefined);
  },
  async unpin(book) {
    await native()?.unpinFile?.({ bookId: book.id });
    await db.update('books', book.id, b => b ? ({ ...b, offline: false }) : undefined);
  },
  async stats() {
    const plugin = native();
    let nativeStats = { cacheBytes: 0, offlineBytes: 0 };
    try { if (plugin?.storageStats) nativeStats = await plugin.storageStats(); } catch {}
    let estimate = {};
    try { estimate = await navigator.storage?.estimate?.() || {}; } catch {}
    const books = await db.all('books');
    const legacyBytes = books.reduce((n, b) => n + (b.source ? 0 : Number(b.size || 0)), 0);
    return { ...nativeStats, legacyBytes, usage: estimate.usage || 0, quota: estimate.quota || 0, bookCount: books.length, cacheLimit: getSettings().cacheLimitMiB || 512 };
  },
  async clearCache() { await native()?.clearCache?.(); },
  setCacheLimit(value) { setSetting('cacheLimitMiB', value); },
};

export const formatBytes = n => {
  if (!n) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
};
