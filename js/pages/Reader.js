import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { IconButton, Modal, Stars, EmptyState } from '../components/Basics.js';
import { db, getBookFile, updateBook, addQuote, addBookmark, deleteBookmark, addAnnotation, deleteAnnotation, addNote, addSession } from '../db.js';
import { useBook, useLiveQuery } from '../hooks.js';
import { useSettings, useGoals } from '../store.js';
import { todayKey, clamp, minutesToLabel } from '../utils.js';
import { TextRenderer } from '../readers/TextRenderer.js';
import { PdfRenderer } from '../readers/PdfRenderer.js';
import { EpubRenderer } from '../readers/EpubRenderer.js';

const READER_THEMES = [
  { id: 'dark', icon: 'moon', label: 'Dark' },
  { id: 'light', icon: 'sun', label: 'Light' },
  { id: 'sepia', icon: 'coffee', label: 'Sepia' },
];
const HL_COLORS = ['yellow', 'orange', 'blue', 'pink'];

export function Reader({ bookId, navigate }) {
  const id = Number(bookId);
  const book = useBook(id);
  const [settings, updateSettings] = useSettings();
  const [goals] = useGoals();
  const annotations = useLiveQuery(() => (id ? db.annotations.where('bookId').equals(id).toArray() : Promise.resolve([])), [id]) || [];
  const bookmarks = useLiveQuery(() => (id ? db.bookmarks.where('bookId').equals(id).toArray() : Promise.resolve([])), [id]) || [];
  const todaySessions = useLiveQuery(() => db.sessions.where('dateKey').equals(todayKey()).toArray(), []) || [];

  const [fileBlob, setFileBlob] = React.useState(null);
  React.useEffect(() => {
    if (book && (book.kind === 'pdf' || book.kind === 'epub')) getBookFile(id).then(setFileBlob);
  }, [book?.id, book?.kind]);

  const readerApiRef = React.useRef(null);
  const [progress, setProgress] = React.useState({ page: 1, totalPages: 0, percent: 0, chapter: '', cfi: null });
  const [tool, setTool] = React.useState('none');
  const [toolColor, setToolColor] = React.useState('yellow');
  const [colorPickerOpen, setColorPickerOpen] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [panel, setPanel] = React.useState(null);
  const [selection, setSelection] = React.useState(null);
  const [journalOpen, setJournalOpen] = React.useState(false);
  const [journalDraft, setJournalDraft] = React.useState({ summary: '', quote: '', feeling: '', rating: 4 });
  const wrapRef = React.useRef(null);

  // ---- reading timer ----
  const [seconds, setSeconds] = React.useState(0);
  const [running, setRunning] = React.useState(true);
  const lastActivity = React.useRef(Date.now());
  const manualPause = React.useRef(false);
  const secondsRef = React.useRef(0);
  const progressRef = React.useRef(progress);
  const bookRef = React.useRef(book);
  const savedRef = React.useRef(false);
  const sessionStart = React.useRef(Date.now());
  const startPage = React.useRef(book?.currentPage || 0);

  React.useEffect(() => { secondsRef.current = seconds; }, [seconds]);
  React.useEffect(() => { progressRef.current = progress; }, [progress]);
  React.useEffect(() => { bookRef.current = book; }, [book]);

  React.useEffect(() => {
    const t = setInterval(() => {
      if (Date.now() - lastActivity.current > 180000) { setRunning(false); return; }
      setRunning((r) => { if (r) setSeconds((s) => s + 1); return r; });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  React.useEffect(() => {
    function bump() {
      lastActivity.current = Date.now();
      if (!manualPause.current) setRunning(true);
    }
    window.addEventListener('mousemove', bump);
    window.addEventListener('keydown', bump);
    window.addEventListener('scroll', bump, true);
    return () => {
      window.removeEventListener('mousemove', bump);
      window.removeEventListener('keydown', bump);
      window.removeEventListener('scroll', bump, true);
    };
  }, []);

  const finalize = React.useCallback(async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const secs = secondsRef.current;
    if (secs < 8 || !bookRef.current) return;
    const minutes = Math.round((secs / 60) * 10) / 10;
    const pagesRead = Math.max(0, (progressRef.current.page || 0) - (startPage.current || 0));
    await addSession({ bookId: id, dateKey: todayKey(), startedAt: sessionStart.current, endedAt: Date.now(), minutes, pages: pagesRead });
    await updateBook(id, { readingMinutesTotal: (bookRef.current.readingMinutesTotal || 0) + minutes });
  }, [id]);

  React.useEffect(() => () => { finalize(); }, [finalize]);

  // ---- persist position ----
  const saveTimer = React.useRef(null);
  const handleProgress = React.useCallback((p) => {
    setProgress(p);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      updateBook(id, {
        currentPage: p.page || undefined,
        currentChapter: p.chapter || undefined,
        percent: p.percent ?? undefined,
        totalPages: p.totalPages || undefined,
        positionToken: p.cfi || p.page,
        status: (p.percent || 0) >= 99 ? 'finished' : 'reading',
        finishedAt: (p.percent || 0) >= 99 ? Date.now() : undefined,
      });
    }, 900);
  }, [id]);

  // ---- fullscreen ----
  function toggleFullscreen() {
    if (!fullscreen) { wrapRef.current?.requestFullscreen?.().catch(() => {}); setFullscreen(true); }
    else { document.exitFullscreen?.().catch(() => {}); setFullscreen(false); }
  }
  React.useEffect(() => {
    const onFsChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // ---- keyboard shortcuts ----
  React.useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') readerApiRef.current?.next();
      else if (e.key === 'ArrowLeft') readerApiRef.current?.prev();
      else if (e.key.toLowerCase() === 'f') toggleFullscreen();
      else if (e.key.toLowerCase() === 'b') toggleBookmark();
      else if (e.key === 'Escape' && panel) setPanel(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // no deps: always latest closures (cheap listeners, reader-only page)

  const currentBookmark = bookmarks.find((b) => (progress.cfi ? b.cfi === progress.cfi : b.page === progress.page));
  async function toggleBookmark() {
    if (currentBookmark) await deleteBookmark(currentBookmark.id);
    else await addBookmark({ bookId: id, page: progress.page, cfi: progress.cfi, label: progress.chapter, createdAt: Date.now() });
  }

  async function saveQuoteFromSelection() {
    if (!selection) return;
    await addQuote({ bookId: id, text: selection.text, page: selection.page || progress.page, cfi: selection.cfi || progress.cfi, createdAt: Date.now(), favorite: false });
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }

  function applyFontDelta(delta) {
    const next = { ...settings, fontSize: clamp(settings.fontSize + delta, 13, 30) };
    updateSettings({ fontSize: next.fontSize });
    readerApiRef.current?.applyFontSettings(next);
  }
  function applyLineDelta(delta) {
    const next = { ...settings, lineSpacing: Math.round(clamp(settings.lineSpacing + delta, 1.2, 2.4) * 10) / 10 };
    updateSettings({ lineSpacing: next.lineSpacing });
    readerApiRef.current?.applyFontSettings(next);
  }
  function setReaderTheme(t) {
    updateSettings({ readerTheme: t });
    readerApiRef.current?.setTheme(t);
  }

  async function openJournalAndEnd() {
    manualPause.current = true; setRunning(false);
    await finalize();
    setJournalOpen(true);
  }
  async function submitJournal() {
    await addNote({
      bookId: id, kind: 'journal', page: progress.page, cfi: progress.cfi, createdAt: Date.now(),
      summary: journalDraft.summary, quote: journalDraft.quote, feeling: journalDraft.feeling, rating: journalDraft.rating,
    });
    setJournalOpen(false);
    setJournalDraft({ summary: '', quote: '', feeling: '', rating: 4 });
    navigate('journal');
  }

  const todayMinutes = todaySessions.reduce((n, s) => n + (s.minutes || 0), 0) + Math.round((seconds / 60) * 10) / 10;

  if (!book) return html`<div class="p-10 opacity-60">Loading…</div>`;

  if (book.kind === 'wishlist') {
    return html`
      <div class="p-10 max-w-xl mx-auto">
        <${EmptyState} icon="upload" title="On your wishlist"
          subtitle=${`${book.title} isn't imported yet. Add the PDF or EPUB from your Library to start reading.`}
          action=${html`<button onClick=${() => navigate('library')} class="mt-2 bg-bloom text-ocean font-semibold px-5 py-2.5 rounded-full">Go to Library</button>`} />
      </div>
    `;
  }

  const readerThemeClass = settings.readerTheme === 'light' ? 'reader-surface-light' : settings.readerTheme === 'sepia' ? 'reader-surface-sepia' : 'reader-surface-dark';

  return html`
    <div ref=${wrapRef} class=${`h-screen flex flex-col ${readerThemeClass} ${fullscreen ? 'reader-fullscreen' : ''}`}>
      <div class="glass flex items-center gap-2 px-3 md:px-5 py-3 shrink-0 z-20 flex-wrap">
        <${IconButton} name="chevronLeft" onClick=${() => navigate('library')} title="Back to Library" />
        <div class="min-w-0 mr-auto pl-1">
          <div class="text-sm font-serif-title truncate max-w-[40vw]">${book.title}</div>
          <div class="text-[11px] opacity-55 truncate max-w-[40vw]">${progress.chapter || book.currentChapter || ''} · ${progress.percent || 0}%</div>
        </div>

        <div class="flex items-center gap-1 glass rounded-full px-1.5 py-1">
          <${Icon} name="clock" size=${13} className="opacity-50 ml-1" />
          <span class="text-xs tabular-nums px-1">${minutesToLabel(seconds / 60)}</span>
          ${running
            ? html`<${IconButton} name="pause" size=${13} onClick=${() => { manualPause.current = true; setRunning(false); }} title="Pause" />`
            : html`<${IconButton} name="play" size=${13} onClick=${() => { manualPause.current = false; lastActivity.current = Date.now(); setRunning(true); }} title="Resume" />`}
          <${IconButton} name="stop" size=${13} onClick=${openJournalAndEnd} title="End session & reflect" />
        </div>

        ${READER_THEMES.map((t) => html`<${IconButton} key=${t.id} name=${t.icon} active=${settings.readerTheme === t.id} onClick=${() => setReaderTheme(t.id)} title=${t.label} />`)}

        <${IconButton} name="minus" onClick=${() => applyFontDelta(-1)} title="Smaller text" />
        <${IconButton} name="plus" onClick=${() => applyFontDelta(1)} title="Larger text" />

        <div class="relative">
          <${IconButton} name="highlighter" active=${tool === 'highlight'} onClick=${() => { setTool(tool === 'highlight' ? 'none' : 'highlight'); setColorPickerOpen(tool !== 'highlight'); }} title="Highlight" />
          ${colorPickerOpen && tool === 'highlight' ? html`
            <div class="absolute top-12 right-0 glass rounded-2xl p-2 flex gap-1.5 z-30">
              ${HL_COLORS.map((c) => html`
                <button key=${c} onClick=${() => { setToolColor(c); setColorPickerOpen(false); }}
                  class=${`w-6 h-6 rounded-full border-2 ${toolColor === c ? 'border-white' : 'border-transparent'}`}
                  style=${{ background: c === 'yellow' ? '#FFD54F' : c === 'orange' ? '#FFB56B' : c === 'blue' ? '#8CCBFF' : '#FFA3C8' }} />
              `)}
            </div>
          ` : null}
        </div>
        ${book.kind === 'pdf' ? html`
          <${IconButton} name="pen" active=${tool === 'draw'} onClick=${() => setTool(tool === 'draw' ? 'none' : 'draw')} title="Draw" />
          <${IconButton} name="note" active=${tool === 'note'} onClick=${() => setTool(tool === 'note' ? 'none' : 'note')} title="Sticky note" />
        ` : null}
        <${IconButton} name="eraser" active=${tool === 'erase'} onClick=${() => setTool(tool === 'erase' ? 'none' : 'erase')} title="Erase annotation" />

        <${IconButton} name=${currentBookmark ? 'bookmarkFill' : 'bookmark'} active=${!!currentBookmark} onClick=${toggleBookmark} title="Bookmark (b)" />
        <${IconButton} name="note" active=${panel === 'notes'} onClick=${() => setPanel(panel === 'notes' ? null : 'notes')} title="Notes & bookmarks" />
        <${IconButton} name="settings" active=${panel === 'appearance'} onClick=${() => setPanel(panel === 'appearance' ? null : 'appearance')} title="Reading preferences" />
        <${IconButton} name=${fullscreen ? 'fullscreenExit' : 'fullscreen'} onClick=${toggleFullscreen} title="Fullscreen (f)" />
      </div>

      <div class="flex-1 relative overflow-hidden flex">
        <div class="flex-1 relative">
          ${book.kind === 'text' ? html`
            <${TextRenderer} book=${book} settings=${settings} tool=${tool} toolColor=${toolColor}
              startPage=${(book.currentPage || 1) - 1} onReady=${(api) => (readerApiRef.current = api)}
              onProgress=${handleProgress} onSelection=${setSelection} onCreateAnnotation=${addAnnotation}
              highlights=${annotations} />
          ` : book.kind === 'pdf' ? (fileBlob ? html`
            <${PdfRenderer} book=${book} fileBlob=${fileBlob} settings=${settings} tool=${tool} toolColor=${toolColor}
              startPosition=${book.currentPage || 1} onReady=${(api) => (readerApiRef.current = api)}
              onProgress=${handleProgress} onSelection=${setSelection} annotations=${annotations}
              onCreateAnnotation=${addAnnotation} onDeleteAnnotation=${deleteAnnotation} />
          ` : html`<div class="h-full flex items-center justify-center opacity-60 animate-pulse">Loading file…</div>`)
          : book.kind === 'epub' ? (fileBlob ? html`
            <${EpubRenderer} book=${book} fileBlob=${fileBlob} settings=${settings} tool=${tool} toolColor=${toolColor}
              startPosition=${book.positionToken} onReady=${(api) => (readerApiRef.current = api)}
              onProgress=${handleProgress} onSelection=${setSelection} annotations=${annotations}
              onCreateAnnotation=${addAnnotation} onDeleteAnnotation=${deleteAnnotation} />
          ` : html`<div class="h-full flex items-center justify-center opacity-60 animate-pulse">Loading file…</div>`)
          : html`<div class="h-full flex items-center justify-center opacity-60 px-6 text-center">This format isn't supported yet.</div>`}

          <button onClick=${() => readerApiRef.current?.prev()} class="absolute left-0 top-0 bottom-0 w-14 flex items-center justify-start pl-1 opacity-0 hover:opacity-60 transition"><${Icon} name="chevronLeft" /></button>
          <button onClick=${() => readerApiRef.current?.next()} class="absolute right-0 top-0 bottom-0 w-14 flex items-center justify-end pr-1 opacity-0 hover:opacity-60 transition"><${Icon} name="chevronRight" /></button>

          ${selection ? html`
            <div class="absolute bottom-6 left-1/2 -translate-x-1/2 glass-strong rounded-full px-2 py-2 flex items-center gap-2 z-30 animate-popIn">
              <span class="text-xs opacity-70 max-w-[40vw] truncate pl-2">"${selection.text}"</span>
              <button onClick=${saveQuoteFromSelection} class="bg-bloom text-ocean text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1">
                <${Icon} name="quote" size=${12} /> Save Quote
              </button>
              <button onClick=${() => setSelection(null)} class="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center"><${Icon} name="x" size=${13} /></button>
            </div>
          ` : null}
        </div>

        ${panel ? html`
          <div class="w-full sm:w-80 shrink-0 glass-strong p-5 overflow-y-auto animate-fadeUp">
            ${panel === 'appearance' ? html`
              <h4 class="font-serif-title text-lg mb-4">Reading Preferences</h4>
              <label class="text-xs opacity-60">Font size — ${settings.fontSize}px</label>
              <input type="range" min="13" max="30" value=${settings.fontSize} class="w-full mb-4"
                onInput=${(e) => applyFontDelta(Number(e.target.value) - settings.fontSize)} />
              <label class="text-xs opacity-60">Line spacing — ${settings.lineSpacing}</label>
              <input type="range" min="1.2" max="2.4" step="0.1" value=${settings.lineSpacing} class="w-full mb-4"
                onInput=${(e) => applyLineDelta(Number(e.target.value) - settings.lineSpacing)} />
              <label class="text-xs opacity-60">Margins — ${settings.margin}px</label>
              <input type="range" min="16" max="140" value=${settings.margin} class="w-full mb-4"
                onInput=${(e) => updateSettings({ margin: Number(e.target.value) })} />
              <label class="text-xs opacity-60">Reading width — ${settings.readingWidth}px</label>
              <input type="range" min="420" max="900" value=${settings.readingWidth} class="w-full mb-2"
                onInput=${(e) => updateSettings({ readingWidth: Number(e.target.value) })} />

              <div class="mt-6 pt-4 border-t border-white/10">
                <div class="text-xs opacity-60 mb-2">Today's Reading</div>
                <div class="text-2xl font-serif-title">${minutesToLabel(todayMinutes)}</div>
                <div class="progress-track h-2 mt-2"><div class="progress-fill h-2" style=${{ width: `${Math.min(100, (todayMinutes / (goals.dailyMinutes || 1)) * 100)}%` }} /></div>
                <div class="text-[11px] opacity-50 mt-1">Goal: ${goals.dailyMinutes} minutes/day</div>
              </div>
            ` : html`
              <h4 class="font-serif-title text-lg mb-4">Notes &amp; Bookmarks</h4>
              <div class="mb-5">
                <div class="text-xs uppercase tracking-widest opacity-50 mb-2">Bookmarks</div>
                ${bookmarks.length ? bookmarks.map((b) => html`
                  <button key=${b.id} onClick=${() => (b.cfi ? readerApiRef.current?.jumpToCfi?.(b.cfi) : readerApiRef.current?.jumpToPage?.(b.page))}
                    class="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2 mb-1">
                    <${Icon} name="bookmarkFill" size=${13} fill=${true} className="text-bloom" />
                    ${b.label || `Page ${b.page || ''}`}
                  </button>
                `) : html`<p class="text-xs opacity-40">No bookmarks yet — press b to add one.</p>`}
              </div>
              <div>
                <div class="text-xs uppercase tracking-widest opacity-50 mb-2">Highlights</div>
                ${annotations.filter((a) => a.type === 'highlight').length ? annotations.filter((a) => a.type === 'highlight').map((a) => html`
                  <div key=${a.id} class="text-sm px-3 py-2 rounded-xl bg-white/5 mb-1.5">
                    <mark class=${`hl-${a.color || 'yellow'}`}>${a.text || 'highlighted region'}</mark>
                  </div>
                `) : html`<p class="text-xs opacity-40">Select text and use the highlighter to mark passages.</p>`}
              </div>
            `}
          </div>
        ` : null}
      </div>

    <${Modal} open=${journalOpen} onClose=${() => setJournalOpen(false)} title="Reflect on this session">
      <div class="space-y-4">
        <div>
          <label class="text-xs opacity-60">What happened in this chapter?</label>
          <textarea value=${journalDraft.summary} onInput=${(e) => setJournalDraft({ ...journalDraft, summary: e.target.value })}
            rows="3" class="w-full mt-1 bg-white/5 rounded-2xl p-3 text-sm outline-none focus:bg-white/10" placeholder="A quick recap…" />
        </div>
        <div>
          <label class="text-xs opacity-60">Favorite quote?</label>
          <input value=${journalDraft.quote} onInput=${(e) => setJournalDraft({ ...journalDraft, quote: e.target.value })}
            class="w-full mt-1 bg-white/5 rounded-2xl p-3 text-sm outline-none focus:bg-white/10" placeholder="Optional" />
        </div>
        <div>
          <label class="text-xs opacity-60">How did this chapter make you feel?</label>
          <input value=${journalDraft.feeling} onInput=${(e) => setJournalDraft({ ...journalDraft, feeling: e.target.value })}
            class="w-full mt-1 bg-white/5 rounded-2xl p-3 text-sm outline-none focus:bg-white/10" placeholder="e.g. hopeful, nostalgic, tense…" />
        </div>
        <div>
          <label class="text-xs opacity-60 block mb-1">Rating</label>
          <${Stars} value=${journalDraft.rating} onChange=${(v) => setJournalDraft({ ...journalDraft, rating: v })} />
        </div>
        <div class="flex gap-2 pt-2">
          <button onClick=${() => setJournalOpen(false)} class="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-sm">Skip</button>
          <button onClick=${submitJournal} class="flex-1 py-2.5 rounded-full bg-bloom text-ocean font-semibold text-sm">Save Entry</button>
        </div>
      </div>
    <//>
    </div>
  `;
}
