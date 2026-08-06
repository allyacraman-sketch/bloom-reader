import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { Cover } from '../components/BookCard.js';
import { ProgressBar, StatCard, EmptyState } from '../components/Basics.js';
import { useBooks, useQuotes, useSessions } from '../hooks.js';
import { computeStats } from '../stats.js';
import { greeting, formatDate, formatTime, minutesToLabel } from '../utils.js';
import { useGoals } from '../store.js';

export function Home({ navigate }) {
  const books = useBooks();
  const quotes = useQuotes();
  const sessions = useSessions();
  const [goals] = useGoals();
  const [now, setNow] = React.useState(new Date());
  const [quoteIdx, setQuoteIdx] = React.useState(0);

  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  if (!books || !sessions) {
    return html`<div class="p-6 md:p-10 opacity-60">Loading your library…</div>`;
  }

  const currentBook = books.find((b) => b.status === 'reading') || books[0];
  const stats = computeStats(books, sessions);
  const bookQuotes = quotes ? quotes.filter((q) => q.bookId === currentBook?.id) : [];
  const activeQuote = bookQuotes[quoteIdx % (bookQuotes.length || 1)];
  const recent = [...books].sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 8);

  const dailyGoalPct = Math.min(100, Math.round((stats.minutesToday / (goals.dailyMinutes || 1)) * 100));

  return html`
    <div class="p-5 md:p-10 max-w-6xl mx-auto route-enter">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 class="font-serif-title text-3xl md:text-4xl">${greeting('Alyssah', now)}</h1>
          <p class="opacity-60 mt-1.5 text-sm">${formatDate(now)} · ${formatTime(now)}</p>
        </div>
        <button onClick=${() => navigate('library')}
          class="glass rounded-full px-5 py-2.5 text-sm flex items-center gap-2 hover:bg-white/10 transition self-start">
          <${Icon} name="plus" size=${15} /> Add a book
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <div class="lg:col-span-2 glass rounded-4xl p-7 relative overflow-hidden animate-fadeUp">
          <div class="absolute -top-10 -right-10 text-8xl opacity-10 select-none">❝</div>
          <div class="flex items-center gap-2 text-xs uppercase tracking-widest opacity-60 mb-4">
            <${Icon} name="sparkle" size=${14} /> Daily Inspiration
          </div>
          ${activeQuote ? html`
            <blockquote class="font-serif-title text-xl md:text-2xl leading-snug text-gradient-gold">
              "${activeQuote.text}"
            </blockquote>
            <div class="mt-4 flex items-center justify-between">
              <p class="text-sm opacity-60">— ${currentBook?.title}</p>
              <button onClick=${() => setQuoteIdx((i) => i + 1)}
                class="w-9 h-9 rounded-full glass flex items-center justify-center hover:bg-white/10 transition"
                title="Refresh quote">
                <${Icon} name="refresh" size=${15} />
              </button>
            </div>
          ` : html`
            <blockquote class="font-serif-title text-xl md:text-2xl leading-snug text-gradient-gold">
              "She remembered who she was, and the game changed."
            </blockquote>
            <p class="text-sm opacity-60 mt-4">— Start reading to collect your own quotes</p>
          `}
        </div>

        <div class="glass rounded-4xl p-7 animate-fadeUp flex flex-col">
          <div class="flex items-center gap-2 text-xs uppercase tracking-widest opacity-60 mb-4">
            <${Icon} name="trophy" size=${14} /> Today's Goal
          </div>
          <div class="flex-1 flex items-center justify-center">
            <div class="relative w-32 h-32">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="9" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="#FFB56B" stroke-width="9" stroke-linecap="round"
                  stroke-dasharray=${2 * Math.PI * 42} stroke-dashoffset=${2 * Math.PI * 42 * (1 - dailyGoalPct / 100)} />
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-2xl font-serif-title">${stats.minutesToday}</span>
                <span class="text-[10px] opacity-60">of ${goals.dailyMinutes}m</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      ${currentBook ? html`
        <div class="glass rounded-4xl p-6 md:p-7 mb-8 flex flex-col md:flex-row gap-6 items-center animate-fadeUp">
          <${Cover} book=${currentBook} className="w-28 h-36 shrink-0" />
          <div class="flex-1 w-full">
            <div class="text-xs uppercase tracking-widest opacity-60 mb-1">Continue Reading</div>
            <h3 class="font-serif-title text-2xl">${currentBook.title}</h3>
            <p class="text-sm opacity-60">${currentBook.author} · ${currentBook.currentChapter || 'Chapter One'}</p>
            <div class="mt-4">
              <${ProgressBar} percent=${currentBook.percent || 0} />
              <div class="flex justify-between text-xs opacity-60 mt-1.5">
                <span>Page ${currentBook.currentPage || 1} of ${currentBook.totalPages || '—'}</span>
                <span>${currentBook.percent || 0}% finished</span>
              </div>
            </div>
          </div>
          <button onClick=${() => navigate('reader', currentBook.id)}
            class="shrink-0 bg-bloom text-ocean font-semibold px-6 py-3 rounded-full shadow-gold hover:brightness-105 transition flex items-center gap-2">
            <${Icon} name="play" size=${15} /> Continue Reading
          </button>
        </div>
      ` : html`<${EmptyState} icon="book" title="Your shelf is waiting"
          subtitle="Import a book or explore the demo in your library to begin your reading journey."
          action=${html`<button onClick=${() => navigate('library')} class="mt-2 bg-bloom text-ocean font-semibold px-5 py-2.5 rounded-full">Go to Library</button>`} />`}

      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        <${StatCard} icon="check" label="Books Finished" value=${stats.finished} accent="text-emerald-300" />
        <${StatCard} icon="flame" label="Reading Streak" value=${`${stats.streak}d`} accent="text-bloom" />
        <${StatCard} icon="layers" label="Pages Today" value=${stats.pagesToday} accent="text-ice" />
        <${StatCard} icon="clock" label="Minutes Today" value=${stats.minutesToday} accent="text-gold" />
        <${StatCard} icon="book" label="Total Hours" value=${stats.totalHours} accent="text-bloom" />
      </div>

      <div class="mb-10">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-serif-title text-xl">Recent Books</h3>
          <button onClick=${() => navigate('library')} class="text-xs opacity-60 hover:opacity-100 flex items-center gap-1">
            See all <${Icon} name="arrowRight" size=${13} />
          </button>
        </div>
        ${recent.length ? html`
          <div class="carousel">
            ${recent.map((b) => html`
              <button key=${b.id} onClick=${() => navigate('reader', b.id)} class="w-36 shrink-0 text-left">
                <${Cover} book=${b} className="w-36 h-48" />
                <div class="mt-2 text-xs font-medium truncate">${b.title}</div>
                <div class="text-[11px] opacity-50 truncate">${b.author}</div>
              </button>
            `)}
          </div>
        ` : html`<p class="opacity-50 text-sm">No books yet — import your first one from the Library.</p>`}
      </div>
    </div>
  `;
}
