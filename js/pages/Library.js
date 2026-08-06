import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { BookCard } from '../components/BookCard.js';
import { EmptyState, Pill, Modal } from '../components/Basics.js';
import { useBooks } from '../hooks.js';
import { updateBook, deleteBook } from '../db.js';
import { importFile, isSupportedFile } from '../importer.js';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'reading', label: 'Currently Reading' },
  { id: 'finished', label: 'Finished' },
  { id: 'favorite', label: 'Favorites' },
  { id: 'wishlist', label: 'Wishlist' },
];

const SORTS = [
  { id: 'recent', label: 'Recently Added' },
  { id: 'title', label: 'Title A–Z' },
  { id: 'progress', label: 'Progress' },
  { id: 'author', label: 'Author' },
];

export function Library({ navigate }) {
  const books = useBooks();
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [collection, setCollection] = React.useState('all');
  const [sort, setSort] = React.useState('recent');
  const [dragOver, setDragOver] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const collections = React.useMemo(() => {
    if (!books) return [];
    const set = new Set();
    books.forEach((b) => (b.collections || []).forEach((c) => set.add(c)));
    return [...set];
  }, [books]);

  const filtered = React.useMemo(() => {
    if (!books) return [];
    let list = [...books];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((b) => b.title?.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q));
    }
    if (status === 'favorite') list = list.filter((b) => b.favorite);
    else if (status !== 'all') list = list.filter((b) => b.status === status);
    if (collection !== 'all') list = list.filter((b) => (b.collections || []).includes(collection));

    switch (sort) {
      case 'title': list.sort((a, b) => (a.title || '').localeCompare(b.title || '')); break;
      case 'author': list.sort((a, b) => (a.author || '').localeCompare(b.author || '')); break;
      case 'progress': list.sort((a, b) => (b.percent || 0) - (a.percent || 0)); break;
      default: list.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    }
    return list;
  }, [books, query, status, collection, sort]);

  const recentlyImported = React.useMemo(() => {
    if (!books) return [];
    return [...books].filter(b => b.kind === 'pdf' || b.kind === 'epub' || b.kind === 'mobi')
      .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 5);
  }, [books]);

  async function handleFiles(fileList) {
    const files = Array.from(fileList).filter(isSupportedFile);
    if (!files.length) return;
    setImporting(true);
    try {
      for (const f of files) await importFile(f);
    } finally {
      setImporting(false);
      setImportOpen(false);
    }
  }

  async function toggleFavorite(book) { await updateBook(book.id, { favorite: !book.favorite }); }

  return html`
    <div class="p-5 md:p-10 max-w-6xl mx-auto route-enter"
      onDragOver=${(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave=${() => setDragOver(false)}
      onDrop=${(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}>

      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <h1 class="font-serif-title text-3xl">My Library</h1>
        <div class="flex gap-2">
          <button onClick=${() => setImportOpen(true)}
            class="bg-bloom text-ocean font-semibold px-5 py-2.5 rounded-full shadow-gold flex items-center gap-2 hover:brightness-105 transition">
            <${Icon} name="upload" size=${15} /> Import Books
          </button>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-3 mb-5">
        <div class="glass rounded-full flex items-center gap-2 px-4 py-2.5 flex-1">
          <${Icon} name="search" size=${16} className="opacity-50" />
          <input value=${query} onInput=${(e) => setQuery(e.target.value)}
            placeholder="Search titles or authors…"
            class="bg-transparent outline-none text-sm flex-1 placeholder:opacity-40" />
        </div>
        <div class="glass rounded-full flex items-center gap-2 px-4 py-2.5">
          <${Icon} name="filter" size=${15} className="opacity-50" />
          <select value=${sort} onChange=${(e) => setSort(e.target.value)}
            class="bg-transparent outline-none text-sm">
            ${SORTS.map((s) => html`<option key=${s.id} value=${s.id} class="text-ocean">${s.label}</option>`)}
          </select>
        </div>
      </div>

      <div class="flex gap-2 overflow-x-auto pb-1 mb-3">
        ${STATUS_FILTERS.map((f) => html`<${Pill} key=${f.id} active=${status === f.id} onClick=${() => setStatus(f.id)}>${f.label}<//>`)}
      </div>

      ${collections.length ? html`
        <div class="flex gap-2 overflow-x-auto pb-1 mb-6">
          <${Pill} active=${collection === 'all'} onClick=${() => setCollection('all')}>All Collections<//>
          ${collections.map((c) => html`<${Pill} key=${c} active=${collection === c} onClick=${() => setCollection(c)}>${c}<//>`)}
        </div>
      ` : html`<div class="mb-6" />`}

      ${recentlyImported.length ? html`
        <div class="mb-8">
          <h3 class="text-xs uppercase tracking-widest opacity-60 mb-3">Recently Imported</h3>
          <div class="carousel">
            ${recentlyImported.map((b) => html`
              <button key=${b.id} onClick=${() => navigate('reader', b.id)}
                class="glass rounded-2xl px-4 py-3 flex items-center gap-3 shrink-0">
                <${Icon} name=${b.kind === 'pdf' ? 'book' : 'library'} size=${16} className="text-bloom" />
                <div class="text-left">
                  <div class="text-xs font-medium max-w-[10rem] truncate">${b.title}</div>
                  <div class="text-[10px] opacity-50 uppercase">${b.kind}</div>
                </div>
              </button>
            `)}
          </div>
        </div>
      ` : null}

      ${!books ? html`<div class="opacity-60">Loading…</div>` : filtered.length ? html`
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          ${filtered.map((b) => html`
            <${BookCard} key=${b.id} book=${b}
              onOpen=${() => navigate('reader', b.id)}
              onToggleFavorite=${toggleFavorite} />
          `)}
        </div>
      ` : html`
        <${EmptyState} icon="library" title="No books match here yet"
          subtitle="Try a different filter, or import a PDF/EPUB to add it to your shelf."
          action=${html`<button onClick=${() => setImportOpen(true)} class="mt-2 bg-bloom text-ocean font-semibold px-5 py-2.5 rounded-full">Import a Book</button>`} />
      `}

      ${dragOver ? html`
        <div class="fixed inset-0 z-40 bg-ocean/70 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div class="glass-strong rounded-4xl px-10 py-8 text-center">
            <${Icon} name="upload" size=${32} className="mx-auto mb-3 text-bloom" />
            <p class="font-serif-title text-xl">Drop to add to your library</p>
          </div>
        </div>
      ` : null}

      <${Modal} open=${importOpen} onClose=${() => setImportOpen(false)} title="Import Books">
        <div
          onDragOver=${(e) => e.preventDefault()}
          onDrop=${(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
          class="border-2 border-dashed border-white/20 rounded-3xl p-8 text-center flex flex-col items-center gap-3">
          <${Icon} name="upload" size=${28} className="text-bloom" />
          <p class="text-sm opacity-70">Drag &amp; drop PDF or EPUB files here</p>
          <span class="text-xs opacity-40">or</span>
          <button onClick=${() => fileInputRef.current?.click()}
            class="bg-white/10 hover:bg-white/15 transition px-4 py-2 rounded-full text-sm">Browse Files</button>
          <input ref=${fileInputRef} type="file" accept=".pdf,.epub,.mobi" multiple class="hidden"
            onChange=${(e) => handleFiles(e.target.files)} />
        </div>
        ${importing ? html`<p class="text-center text-sm opacity-60 mt-4 animate-pulse">Importing your book…</p>` : null}
        <p class="text-[11px] opacity-40 mt-4 text-center">Import books you already own, or public-domain titles. Supports PDF and EPUB (MOBI experimental).</p>
      <//>
    </div>
  `;
}
