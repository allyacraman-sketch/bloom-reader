import { html, React } from '../html.js';

const HL_CLASS = { yellow: 'hl-yellow', orange: 'hl-orange', blue: 'hl-blue', pink: 'hl-pink' };

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Wrap the first occurrence of each highlight's text in a <mark>, escaping everything else.
function buildHighlightedHtml(text, pageHighlights) {
  if (!pageHighlights.length) return escapeHtml(text);
  let html = escapeHtml(text);
  pageHighlights.forEach((h) => {
    const needle = escapeHtml(h.text || '');
    if (!needle) return;
    const cls = HL_CLASS[h.color] || 'hl-yellow';
    const i = html.indexOf(needle);
    if (i !== -1) {
      html = html.slice(0, i) + `<mark class="${cls}">` + needle + `</mark>` + html.slice(i + needle.length);
    }
  });
  return html;
}

// Renders our lightweight demo "text" book format: [{ title, pages: [string, ...] }, ...]
// Flattens to a single linear page list so page numbers are stable across chapters.
export function TextRenderer({ book, settings, tool = 'none', toolColor = 'yellow', startPage = 0, onReady, onProgress, onSelection, onCreateAnnotation, highlights = [] }) {
  const flat = React.useMemo(() => {
    const arr = [];
    (book.content || []).forEach((ch, ci) => (ch.pages || []).forEach((p, pi) => arr.push({ chapter: ch.title, text: p, ci, pi })));
    return arr;
  }, [book]);

  const [idx, setIdx] = React.useState(Math.min(startPage, Math.max(0, flat.length - 1)));
  const containerRef = React.useRef(null);
  const toolRef = React.useRef(tool); toolRef.current = tool;
  const toolColorRef = React.useRef(toolColor); toolColorRef.current = toolColor;

  const goto = React.useCallback((n) => setIdx(Math.max(0, Math.min(flat.length - 1, n))), [flat.length]);

  React.useEffect(() => {
    onReady && onReady({
      next: () => goto(idx + 1),
      prev: () => goto(idx - 1),
      jumpToPercent: (p) => goto(Math.round((p / 100) * (flat.length - 1))),
      jumpToPage: (n) => goto(n),
      setTheme: () => {},
      applyFontSettings: () => {},
    });
  }, [idx, flat.length]);

  React.useEffect(() => {
    if (!flat.length) return;
    const percent = Math.round(((idx + 1) / flat.length) * 100);
    onProgress && onProgress({ page: idx + 1, totalPages: flat.length, percent, chapter: flat[idx]?.chapter, cfi: null });
  }, [idx, flat.length]);

  function handleMouseUp() {
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : '';
    if (text.length < 2) return;
    if (toolRef.current === 'highlight') {
      onCreateAnnotation && onCreateAnnotation({ bookId: book.id, type: 'highlight', page: idx + 1, text, color: toolColorRef.current, createdAt: Date.now() });
      sel.removeAllRanges();
    } else {
      onSelection && onSelection({ text, page: idx + 1 });
    }
  }

  const current = flat[idx];
  const pageHighlights = highlights.filter((h) => h.page === idx + 1 && h.type === 'highlight');
  const html_ = buildHighlightedHtml(current?.text || '', pageHighlights);

  return html`
    <div class="h-full flex flex-col items-center justify-center px-4">
      <div ref=${containerRef} onMouseUp=${handleMouseUp}
        class=${`w-full mx-auto page-flip-enter ${tool === 'highlight' ? 'cursor-text' : 'select-text'}`}
        style=${{ maxWidth: settings.readingWidth + 'px', padding: `0 ${settings.margin}px` }}>
        <div class="text-xs uppercase tracking-widest opacity-50 mb-4 text-center">${current?.chapter}</div>
        <p style=${{
          fontSize: settings.fontSize + 'px',
          lineHeight: settings.lineSpacing,
          fontFamily: settings.fontFamily === 'serif' ? "'Cormorant Garamond', serif" : "'Manrope', sans-serif",
          whiteSpace: 'pre-line',
        }} dangerouslySetInnerHTML=${{ __html: html_ }} />
      </div>
    </div>
  `;
}
