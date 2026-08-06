import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { EmptyState } from '../components/Basics.js';
import { Cover } from '../components/BookCard.js';
import { useBookmarks, useBooks } from '../hooks.js';
import { deleteBookmark } from '../db.js';

export function Bookmarks({ navigate }) {
  const bookmarks = useBookmarks();
  const books = useBooks();
  const bookMap = React.useMemo(() => {
    const m = {}; (books || []).forEach((b) => (m[b.id] = b)); return m;
  }, [books]);

  return html`
    <div class="p-5 md:p-10 max-w-3xl mx-auto route-enter">
      <h1 class="font-serif-title text-3xl mb-6">Bookmarks</h1>
      ${!bookmarks ? html`<div class="opacity-60">Loading…</div>` : bookmarks.length ? html`
        <div class="flex flex-col gap-3">
          ${bookmarks.map((b) => {
            const book = bookMap[b.bookId];
            return html`
              <button key=${b.id} onClick=${() => navigate('reader', b.bookId)}
                class="glass rounded-3xl p-4 flex items-center gap-4 text-left card-hover animate-fadeUp">
                ${book ? html`<${Cover} book=${book} className="w-12 h-16 shrink-0" />` : null}
                <div class="flex-1 min-w-0">
                  <div class="font-medium truncate">${book?.title || 'Unknown book'}</div>
                  <div class="text-xs opacity-60 truncate">${b.label || (b.page ? `Page ${b.page}` : 'Saved position')}</div>
                  <div class="text-[11px] opacity-40 mt-0.5">${new Date(b.createdAt).toLocaleDateString()}</div>
                </div>
                <span onClick=${(e) => { e.stopPropagation(); deleteBookmark(b.id); }}
                  class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 opacity-40 hover:opacity-70 transition">
                  <${Icon} name="trash" size=${13} />
                </span>
                <${Icon} name="chevronRight" size=${16} className="opacity-40 shrink-0" />
              </button>
            `;
          })}
        </div>
      ` : html`<${EmptyState} icon="bookmark" title="No bookmarks yet" subtitle="Tap the bookmark icon in the reader (or press b) to save your place." />`}
    </div>
  `;
}
