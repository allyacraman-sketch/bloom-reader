import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { EmptyState, Modal, Stars, Pill } from '../components/Basics.js';
import { useNotes, useBooks } from '../hooks.js';
import { addNote, deleteNote } from '../db.js';

export function Journal({ navigate }) {
  const notes = useNotes();
  const books = useBooks();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState({ bookId: '', summary: '', quote: '', feeling: '', rating: 4, kind: 'journal' });

  const bookMap = React.useMemo(() => { const m = {}; (books || []).forEach((b) => (m[b.id] = b)); return m; }, [books]);

  const filtered = React.useMemo(() => {
    if (!notes) return [];
    if (!query.trim()) return notes;
    const q = query.toLowerCase();
    return notes.filter((n) =>
      n.summary?.toLowerCase().includes(q) || n.quote?.toLowerCase().includes(q) ||
      n.feeling?.toLowerCase().includes(q) || bookMap[n.bookId]?.title?.toLowerCase().includes(q)
    );
  }, [notes, query, bookMap]);

  async function submit() {
    if (!draft.bookId) return;
    await addNote({ ...draft, bookId: Number(draft.bookId), createdAt: Date.now(), page: null });
    setOpen(false);
    setDraft({ bookId: '', summary: '', quote: '', feeling: '', rating: 4, kind: 'journal' });
  }

  return html`
    <div class="p-5 md:p-10 max-w-3xl mx-auto route-enter">
      <div class="flex items-center justify-between mb-6 gap-3">
        <h1 class="font-serif-title text-3xl">Reading Journal</h1>
        <button onClick=${() => setOpen(true)} class="bg-bloom text-ocean font-semibold px-4 py-2.5 rounded-full flex items-center gap-2 shrink-0">
          <${Icon} name="plus" size=${14} /> New Entry
        </button>
      </div>

      <div class="glass rounded-full flex items-center gap-2 px-4 py-2.5 mb-6">
        <${Icon} name="search" size=${16} className="opacity-50" />
        <input value=${query} onInput=${(e) => setQuery(e.target.value)} placeholder="Search your reading diary…"
          class="bg-transparent outline-none text-sm flex-1 placeholder:opacity-40" />
      </div>

      ${!notes ? html`<div class="opacity-60">Loading…</div>` : filtered.length ? html`
        <div class="flex flex-col gap-4">
          ${filtered.map((n) => html`
            <div key=${n.id} class="glass rounded-3xl p-6 animate-fadeUp">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="text-sm font-medium">${bookMap[n.bookId]?.title || 'Unknown book'}</div>
                  <div class="text-[11px] opacity-50">${new Date(n.createdAt).toLocaleString()} ${n.page ? `· page ${n.page}` : ''}</div>
                </div>
                <div class="flex items-center gap-2">
                  ${n.rating ? html`<${Stars} value=${n.rating} size=${13} onChange=${() => {}} />` : null}
                  <button onClick=${() => deleteNote(n.id)} class="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 opacity-40 hover:opacity-70">
                    <${Icon} name="trash" size=${12} />
                  </button>
                </div>
              </div>
              ${n.summary ? html`<p class="text-sm mt-3 opacity-90 leading-relaxed">${n.summary}</p>` : null}
              ${n.quote ? html`<p class="font-serif-title text-base mt-3 text-gradient-gold">"${n.quote}"</p>` : null}
              ${n.feeling ? html`<div class="mt-3 inline-flex items-center gap-1.5 text-xs bg-white/10 px-3 py-1 rounded-full"><${Icon} name="sparkle" size=${11} /> Felt ${n.feeling}</div>` : null}
              <button onClick=${() => navigate('reader', n.bookId)} class="mt-4 text-xs opacity-60 hover:opacity-100 flex items-center gap-1">
                Jump back in <${Icon} name="arrowRight" size=${12} />
              </button>
            </div>
          `)}
        </div>
      ` : html`<${EmptyState} icon="note" title="Your diary is empty" subtitle="Reflections you save after reading sessions — or write yourself — will appear here as a searchable diary." />`}

      <${Modal} open=${open} onClose=${() => setOpen(false)} title="New Journal Entry">
        <div class="space-y-4">
          <select value=${draft.bookId} onChange=${(e) => setDraft({ ...draft, bookId: e.target.value })}
            class="w-full bg-white/5 rounded-2xl p-3 text-sm outline-none">
            <option value="" class="text-ocean">Choose a book…</option>
            ${(books || []).map((b) => html`<option key=${b.id} value=${b.id} class="text-ocean">${b.title}</option>`)}
          </select>
          <textarea value=${draft.summary} onInput=${(e) => setDraft({ ...draft, summary: e.target.value })}
            rows="3" placeholder="What happened in this chapter?" class="w-full bg-white/5 rounded-2xl p-3 text-sm outline-none" />
          <input value=${draft.quote} onInput=${(e) => setDraft({ ...draft, quote: e.target.value })}
            placeholder="Favorite quote (optional)" class="w-full bg-white/5 rounded-2xl p-3 text-sm outline-none" />
          <input value=${draft.feeling} onInput=${(e) => setDraft({ ...draft, feeling: e.target.value })}
            placeholder="How did it make you feel?" class="w-full bg-white/5 rounded-2xl p-3 text-sm outline-none" />
          <${Stars} value=${draft.rating} onChange=${(v) => setDraft({ ...draft, rating: v })} />
          <button onClick=${submit} class="w-full py-2.5 rounded-full bg-bloom text-ocean font-semibold text-sm">Save Entry</button>
        </div>
      <//>
    </div>
  `;
}
