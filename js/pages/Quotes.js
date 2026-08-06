import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { EmptyState, Pill } from '../components/Basics.js';
import { useQuotes, useBooks } from '../hooks.js';
import { updateQuote, deleteQuote } from '../db.js';

export function Quotes({ navigate }) {
  const quotes = useQuotes();
  const books = useBooks();
  const [query, setQuery] = React.useState('');
  const [onlyFav, setOnlyFav] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState(null);

  const bookMap = React.useMemo(() => {
    const m = {};
    (books || []).forEach((b) => (m[b.id] = b));
    return m;
  }, [books]);

  const filtered = React.useMemo(() => {
    if (!quotes) return [];
    let list = quotes;
    if (onlyFav) list = list.filter((q) => q.favorite);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((qt) => qt.text.toLowerCase().includes(q) || bookMap[qt.bookId]?.title?.toLowerCase().includes(q));
    }
    return list;
  }, [quotes, query, onlyFav, bookMap]);

  async function copy(q) {
    try { await navigator.clipboard.writeText(`"${q.text}" — ${bookMap[q.bookId]?.title || ''}`); setCopiedId(q.id); setTimeout(() => setCopiedId(null), 1500); } catch {}
  }
  async function share(q) {
    const text = `"${q.text}" — ${bookMap[q.bookId]?.title || ''}`;
    if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { copy(q); }
  }

  return html`
    <div class="p-5 md:p-10 max-w-4xl mx-auto route-enter">
      <h1 class="font-serif-title text-3xl mb-6">Saved Quotes</h1>

      <div class="flex flex-col sm:flex-row gap-3 mb-6">
        <div class="glass rounded-full flex items-center gap-2 px-4 py-2.5 flex-1">
          <${Icon} name="search" size=${16} className="opacity-50" />
          <input value=${query} onInput=${(e) => setQuery(e.target.value)} placeholder="Search quotes…"
            class="bg-transparent outline-none text-sm flex-1 placeholder:opacity-40" />
        </div>
        <${Pill} active=${onlyFav} onClick=${() => setOnlyFav(!onlyFav)}>♥ Favorites Only<//>
      </div>

      ${!quotes ? html`<div class="opacity-60">Loading…</div>` : filtered.length ? html`
        <div class="grid sm:grid-cols-2 gap-4">
          ${filtered.map((q) => html`
            <div key=${q.id} class="glass rounded-3xl p-6 flex flex-col animate-fadeUp">
              <${Icon} name="quote" size=${20} className="text-bloom mb-3 opacity-70" />
              <p class="font-serif-title text-lg leading-snug flex-1">"${q.text}"</p>
              <div class="mt-4 text-xs opacity-60">
                <div class="font-medium opacity-90">${bookMap[q.bookId]?.title || 'Unknown book'}</div>
                <div>${bookMap[q.bookId]?.author || ''} ${q.page ? `· p. ${q.page}` : ''}</div>
                <div class="opacity-50 mt-0.5">${new Date(q.createdAt).toLocaleDateString()}</div>
              </div>
              <div class="mt-4 flex items-center gap-2">
                <button onClick=${() => updateQuote(q.id, { favorite: !q.favorite })}
                  class=${`w-8 h-8 rounded-full flex items-center justify-center transition ${q.favorite ? 'text-bloom bg-white/10' : 'hover:bg-white/10 opacity-60'}`}>
                  <${Icon} name="heartFill" size=${14} fill=${!!q.favorite} />
                </button>
                <button onClick=${() => copy(q)} class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 opacity-60 transition">
                  <${Icon} name=${copiedId === q.id ? 'check' : 'copy'} size=${14} />
                </button>
                <button onClick=${() => share(q)} class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 opacity-60 transition">
                  <${Icon} name="share" size=${14} />
                </button>
                <button onClick=${() => navigate('reader', q.bookId)} class="ml-auto text-xs opacity-60 hover:opacity-100 flex items-center gap-1">
                  Open book <${Icon} name="arrowRight" size=${12} />
                </button>
                <button onClick=${() => deleteQuote(q.id)} class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 opacity-40 hover:opacity-70 transition">
                  <${Icon} name="trash" size=${13} />
                </button>
              </div>
            </div>
          `)}
        </div>
      ` : html`<${EmptyState} icon="quote" title="No quotes saved yet" subtitle="While reading, select any passage and tap Save Quote to collect it here." />`}
    </div>
  `;
}
