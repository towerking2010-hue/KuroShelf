import { db, getSettings, setSetting } from './db.js';
import { createBackup, restoreBackup } from './backup.js';

const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast = message => {
  const node = $('#toast');
  if (!node) return;
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => node.hidden = true, 2600);
};
const download = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
const themeAccents = { washi:'#9b6b70', sakura:'#c87991', matcha:'#71876a', ink:'#596d80' };
let activeCollection = '';\nconst themeNames = [
  ['washi','Washi paper'], ['sakura','Sakura'], ['matcha','Matcha'], ['ink','Ink wash']
];

function applyUpgradeTheme() {
  const settings = getSettings();
  if (!settings.japaneseTheme) { setSetting('japaneseTheme', 'washi'); setSetting('accent', themeAccents.washi); }
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.dataset.japanese = settings.japaneseTheme || 'washi';
  if (settings.accent) document.documentElement.style.setProperty('--accent', settings.accent);
}

function applyCollectionFilter(books) {\n  const grid = $('#grid');\n  if (!grid) return;\n  [...grid.querySelectorAll('.card')].forEach(card => {\n    const book = books.find(item => item.id === card.dataset.id);\n    card.dataset.collection = book?.collection || '';\n    card.hidden = !!activeCollection && card.dataset.collection !== activeCollection;\n  });\n  const title = $('#all-title');\n  if (title) title.textContent = activeCollection || 'All books';\n}\n\nasync function renderCollections() {
  const books = await db.all('books');
  const stored = await db.get('kv', 'kuroshelf.collections');
  const collections = Array.isArray(stored) ? stored : ['Currently reading','Plan to read','Completed'];
  let root = $('#kuroshelf-collections');
  if (!root) {
    root = document.createElement('section');
    root.id = 'kuroshelf-collections';
    root.className = 'ks-collections';
    const library = $('#view-library');
    const chips = $('#chips');
    library?.insertBefore(root, chips || library.firstChild);
  }
  root.innerHTML = `
    <div class="ks-collection-head"><div><span class="ks-kicker">本棚 · HONDANA</span><h2>Your collections</h2></div><button class="ks-small-btn" id="ks-add-collection">＋ New</button></div>
    <div class="ks-collection-list">
      <button class="ks-collection-pill active" data-collection="">All books <b>${books.length}</b></button>
      ${collections.map(name => `<button class="ks-collection-pill" data-collection="${esc(name)}">${esc(name)} <b>${books.filter(book => book.collection === name).length}</b></button>`).join('')}
    </div>
    <div class="ks-assign-wrap"><label for="ks-assign-book">Organize a book</label><select id="ks-assign-book"><option value="">Choose a title…</option>${books.map(book => `<option value="${esc(book.id)}">${esc(book.title)}</option>`).join('')}</select><select id="ks-assign-collection" aria-label="Choose collection"><option value="">No collection</option>${collections.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select><button class="ks-small-btn" id="ks-assign-save">Save</button></div>`;
  root.querySelector('#ks-add-collection').onclick = async () => {
    const name = prompt('Name your collection');
    if (!name?.trim()) return;
    const next = [...new Set([...collections, name.trim()])];
    await db.put('kv', next, 'kuroshelf.collections');
    renderCollections();
  };
  root.querySelector('#ks-assign-save').onclick = async () => {
    const id = $('#ks-assign-book', root).value;
    if (!id) return toast('Choose a book first');
    const collection = $('#ks-assign-collection', root).value;
    await db.update('books', id, book => book ? ({ ...book, collection: collection || '' }) : undefined);
    toast('Collection updated');
    renderCollections();
  };
  root.querySelectorAll('[data-collection]').forEach(button => {\n    button.classList.toggle('active', button.dataset.collection === activeCollection);\n    button.onclick = () => {
    root.querySelectorAll('[data-collection]').forEach(item => item.classList.toggle('active', item === button));
    const selected = button.dataset.collection;
    const grid = $('#grid');
    if (!grid) return;
    [...grid.querySelectorAll('.card')].forEach(card => {
      const book = books.find(item => item.id === card.dataset.id);
      card.hidden = !!selected && book?.collection !== selected;
    });
    const title = $('#all-title');
    if (title) title.textContent = selected || 'All books';
  });
}

async function injectSettings() {
  const body = $('#settings-body');
  if (!body || $('#ks-upgrade-settings')) return;
  const settings = getSettings();
  const block = document.createElement('div');
  block.id = 'ks-upgrade-settings';
  block.innerHTML = `
    <div class="group ks-japanese-settings"><h4>Japanese Minimal · 和</h4>
      <p class="ks-settings-note">Soft paper tones, calm contrast and a little Japanese character.</p>
      <div class="ks-theme-grid">${themeNames.map(([id,label]) => `<button data-jtheme="${id}" class="${(settings.japaneseTheme || 'washi') === id ? 'selected' : ''}"><i class="ks-theme-dot ${id}"></i><span>${label}</span></button>`).join('')}</div>
      <div class="srow"><span>Reading page transitions<small>Gentle page fade and slide</small></span><button class="switch ${settings.pageAnimations === false ? '' : 'on'}" id="ks-animations" role="switch" aria-checked="${settings.pageAnimations !== false}"></button></div>
    </div>
    <div class="group"><h4>Backup & restore</h4>
      <p class="ks-settings-note">Back up your library, reading progress, stats, tags, collection assignments, cover images and app preferences. Your original Android files remain in their existing locations.</p>
      <button class="btn wide" id="ks-export">Create backup file</button>
      <label class="btn wide ghost ks-file-label">Restore from backup<input id="ks-import" type="file" accept=".zip,application/zip" hidden></label>
      <p class="ks-settings-note">Restoring replaces the current KuroShelf library and progress. Export a backup first if you want to keep both.</p>
    </div>`;
  body.append(block);
  block.querySelectorAll('[data-jtheme]').forEach(button => button.onclick = () => {
    setSetting('japaneseTheme', button.dataset.jtheme);
    setSetting('accent', themeAccents[button.dataset.jtheme]);
    applyUpgradeTheme();
    block.querySelectorAll('[data-jtheme]').forEach(item => item.classList.toggle('selected', item === button));
  });
  $('#ks-animations', block).onclick = event => {
    const enabled = getSettings().pageAnimations === false;
    setSetting('pageAnimations', enabled);
    event.currentTarget.classList.toggle('on', enabled);
    event.currentTarget.setAttribute('aria-checked', String(enabled));
  };
  $('#ks-export', block).onclick = async () => {
    const button = $('#ks-export', block);
    button.disabled = true; button.textContent = 'Preparing backup…';
    try {
      const blob = await createBackup();
      download(blob, `KuroShelf-backup-${new Date().toISOString().slice(0,10)}.zip`);
      toast('Backup created');
    } catch (error) { toast(error.message || 'Could not create backup'); }
    finally { button.disabled = false; button.textContent = 'Create backup file'; }
  };
  $('#ks-import', block).onchange = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!confirm('Restore this backup? Your current KuroShelf library, reading progress and stats will be replaced.')) return;
    try {
      const result = await restoreBackup(file);
      toast(`Restored ${result.books} books. Restarting library…`);
      setTimeout(() => location.reload(), 700);
    } catch (error) { toast(error.message || 'Could not restore backup'); }
  };
}

function watchSettings() {
  const target = $('#settings-body');
  if (!target) return;
  new MutationObserver(() => injectSettings()).observe(target, { childList: true });
}
function watchLibrary() {
  const target = $('#view-library');
  if (!target) return;
  new MutationObserver(() => renderCollections()).observe(target, { childList: true });\n  const grid = $('#grid');\n  if (grid) new MutationObserver(() => renderCollections()).observe(grid, { childList: true });
}
applyUpgradeTheme();
watchSettings();
watchLibrary();
renderCollections();
