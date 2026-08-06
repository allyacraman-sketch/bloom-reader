import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { useSettings, useGoals, THEME_PRESETS } from '../store.js';
import { useBooks, useQuotes, useNotes, useSessions } from '../hooks.js';
import { computeStats } from '../stats.js';
import { db } from '../db.js';

const ACCENTS = [
  { id: 'bloom', label: 'Summer Orange', color: '#FFB56B' },
  { id: 'gold', label: 'Gold', color: '#E8C97A' },
  { id: 'ice', label: 'Ice Blue', color: '#8CCBFF' },
];
const FONTS = [{ id: 'serif', label: 'Elegant Serif' }, { id: 'sans', label: 'Clean Sans' }];

const BADGES = [
  { id: 'first', label: 'First Page', icon: 'sparkle', test: (s) => s.totalMinutes > 0 },
  { id: 'streak7', label: '7-Day Streak', icon: 'flame', test: (s) => s.longest >= 7 },
  { id: 'streak30', label: '30-Day Streak', icon: 'flame', test: (s) => s.longest >= 30 },
  { id: 'finished5', label: '5 Books Finished', icon: 'trophy', test: (s) => s.finished >= 5 },
  { id: 'finished10', label: '10 Books Finished', icon: 'trophy', test: (s) => s.finished >= 10 },
  { id: 'hours10', label: '10 Hours Read', icon: 'clock', test: (s) => s.totalHours >= 10 },
  { id: 'quotes10', label: '10 Quotes Saved', icon: 'quote', test: (s) => s.quoteCount >= 10 },
];

function Toggle({ on, onClick }) {
  return html`
    <button onClick=${onClick} class=${`w-12 h-7 rounded-full transition relative ${on ? 'bg-bloom' : 'bg-white/15'}`}>
      <span class=${`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`} />
    </button>
  `;
}

function Section({ title, children }) {
  return html`
    <div class="glass rounded-4xl p-6 mb-5 animate-fadeUp">
      <h3 class="text-sm uppercase tracking-widest opacity-60 mb-4">${title}</h3>
      ${children}
    </div>
  `;
}

export function Settings() {
  const [settings, update] = useSettings();
  const [goals, updateGoals] = useGoals();
  const books = useBooks();
  const quotes = useQuotes();
  const notes = useNotes();
  const sessions = useSessions();

  async function exportMarkdown() {
    const bookMap = {}; (books || []).forEach((b) => (bookMap[b.id] = b));
    let md = `# Bloom Reader Export\n\n_Exported ${new Date().toLocaleString()}_\n\n`;
    md += `## Quotes\n\n`;
    (quotes || []).forEach((q) => { md += `> ${q.text}\n\n— *${bookMap[q.bookId]?.title || 'Unknown'}*${q.page ? `, p. ${q.page}` : ''}\n\n`; });
    md += `## Journal & Notes\n\n`;
    (notes || []).forEach((n) => {
      md += `### ${bookMap[n.bookId]?.title || 'Unknown'} — ${new Date(n.createdAt).toLocaleDateString()}\n\n`;
      if (n.summary) md += `${n.summary}\n\n`;
      if (n.quote) md += `> ${n.quote}\n\n`;
      if (n.feeling) md += `_Felt: ${n.feeling}_\n\n`;
      if (n.rating) md += `Rating: ${'⭐'.repeat(n.rating)}\n\n`;
    });
    const blob = new Blob([md], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bloom-reader-export.md';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function exportBackup() {
    const [allBooks, allAnn, allQuotes, allBm, allNotes, allSessions] = await Promise.all([
      db.books.toArray(), db.annotations.toArray(), db.quotes.toArray(), db.bookmarks.toArray(), db.notes.toArray(), db.sessions.toArray(),
    ]);
    const payload = { books: allBooks, annotations: allAnn, quotes: allQuotes, bookmarks: allBm, notes: allNotes, sessions: allSessions, settings, goals };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bloom-reader-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const stats = books && sessions ? { ...computeStats(books, sessions), quoteCount: (quotes || []).length, totalMinutes: sessions.reduce((n, s) => n + (s.minutes || 0), 0) } : null;

  return html`
    <div class="p-5 md:p-10 max-w-3xl mx-auto route-enter">
      <h1 class="font-serif-title text-3xl mb-6">Settings</h1>

      <${Section} title="Theme">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${Object.entries(THEME_PRESETS).map(([id, t]) => html`
            <button key=${id} onClick=${() => update({ theme: id })}
              class=${`rounded-2xl p-3 text-left border transition ${settings.theme === id ? 'border-bloom shadow-gold' : 'border-white/10'}`}
              style=${{ background: `linear-gradient(135deg, ${t.bg.includes('0B1F3A') ? '#0B1F3A' : '#FBFDFF'}, ${t.accent}22)` }}>
              <div class="w-6 h-6 rounded-full mb-2" style=${{ background: t.accent }} />
              <div class="text-xs font-medium">${t.name}</div>
            </button>
          `)}
        </div>
      <//>

      <${Section} title="Accent Color">
        <div class="flex gap-3">
          ${ACCENTS.map((a) => html`
            <button key=${a.id} onClick=${() => update({ accent: a.id })}
              class=${`w-10 h-10 rounded-full border-2 transition ${settings.accent === a.id ? 'border-white scale-110' : 'border-transparent'}`}
              style=${{ background: a.color }} title=${a.label} />
          `)}
        </div>
      <//>

      <${Section} title="Font">
        <div class="flex gap-3">
          ${FONTS.map((f) => html`
            <button key=${f.id} onClick=${() => update({ fontFamily: f.id })}
              class=${`px-4 py-2 rounded-full text-sm border transition ${settings.fontFamily === f.id ? 'bg-bloom text-ocean border-bloom' : 'border-white/15 opacity-70'}`}
              style=${{ fontFamily: f.id === 'serif' ? "'Cormorant Garamond', serif" : "'Manrope', sans-serif" }}>
              ${f.label}
            </button>
          `)}
        </div>
      <//>

      <${Section} title="Reading Goals">
        <div class="grid sm:grid-cols-3 gap-4">
          <div>
            <label class="text-xs opacity-60">Daily minutes</label>
            <input type="number" value=${goals.dailyMinutes} onInput=${(e) => updateGoals({ dailyMinutes: Number(e.target.value) })}
              class="w-full mt-1 bg-white/5 rounded-xl p-2.5 text-sm outline-none" />
          </div>
          <div>
            <label class="text-xs opacity-60">Weekly pages</label>
            <input type="number" value=${goals.weeklyPages} onInput=${(e) => updateGoals({ weeklyPages: Number(e.target.value) })}
              class="w-full mt-1 bg-white/5 rounded-xl p-2.5 text-sm outline-none" />
          </div>
          <div>
            <label class="text-xs opacity-60">Books per year</label>
            <input type="number" value=${goals.booksPerYear} onInput=${(e) => updateGoals({ booksPerYear: Number(e.target.value) })}
              class="w-full mt-1 bg-white/5 rounded-xl p-2.5 text-sm outline-none" />
          </div>
        </div>
        ${stats ? html`
          <div class="mt-5 text-xs opacity-60">Books this year: ${stats.finished} / ${goals.booksPerYear}</div>
          <div class="progress-track h-2 mt-1"><div class="progress-fill h-2" style=${{ width: `${Math.min(100, (stats.finished / (goals.booksPerYear || 1)) * 100)}%` }} /></div>
        ` : null}
      <//>

      <${Section} title="Preferences">
        <div class="flex items-center justify-between py-2">
          <span class="text-sm">Animations</span>
          <${Toggle} on=${settings.animations} onClick=${() => update({ animations: !settings.animations })} />
        </div>
        <div class="flex items-center justify-between py-2">
          <span class="text-sm">Cloud Backup</span>
          <${Toggle} on=${settings.cloudBackup} onClick=${() => update({ cloudBackup: !settings.cloudBackup })} />
        </div>
        <div class="flex items-center justify-between py-2">
          <span class="text-sm">Notifications</span>
          <${Toggle} on=${settings.notifications} onClick=${() => update({ notifications: !settings.notifications })} />
        </div>
      <//>

      <${Section} title="Backup & Export">
        <div class="flex flex-wrap gap-3">
          <button onClick=${exportMarkdown} class="bg-white/10 hover:bg-white/15 transition px-4 py-2.5 rounded-full text-sm flex items-center gap-2">
            <${Icon} name="note" size=${14} /> Export Highlights &amp; Notes (Markdown)
          </button>
          <button onClick=${exportBackup} class="bg-white/10 hover:bg-white/15 transition px-4 py-2.5 rounded-full text-sm flex items-center gap-2">
            <${Icon} name="cloud" size=${14} /> Export Full Backup (JSON)
          </button>
        </div>
      <//>

      ${stats ? html`
        <${Section} title="Achievements">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            ${BADGES.map((b) => {
              const earned = b.test(stats);
              return html`
                <div key=${b.id} class=${`rounded-2xl p-4 flex flex-col items-center text-center gap-2 border ${earned ? 'border-bloom/50 bg-bloom/10' : 'border-white/10 opacity-40'}`}>
                  <${Icon} name=${b.icon} size=${20} className=${earned ? 'text-bloom' : ''} />
                  <span class="text-[11px] font-medium">${b.label}</span>
                </div>
              `;
            })}
          </div>
        <//>
      ` : null}
    </div>
  `;
}
