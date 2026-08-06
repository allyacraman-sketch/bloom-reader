import { html, React } from '../html.js';

const THEME_STYLES = {
  dark: { body: { background: '#0B1F3A !important', color: '#E9F5FF !important' }, a: { color: '#FFB56B !important' } },
  light: { body: { background: '#FFFFFF !important', color: '#0B1F3A !important' } },
  sepia: { body: { background: '#F3E6D0 !important', color: '#43331C !important' } },
};
const HL_COLORS = { yellow: '#FFD54F', orange: '#FFB56B', blue: '#8CCBFF', pink: '#FFA3C8' };

export function EpubRenderer({ book, fileBlob, settings, tool, toolColor = 'yellow', startPosition, annotations = [], onReady, onProgress, onSelection, onCreateAnnotation, onDeleteAnnotation }) {
  const containerRef = React.useRef(null);
  const stateRef = React.useRef({ book: null, rendition: null });
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState(null);
  const toolRef = React.useRef(tool);
  const toolColorRef = React.useRef(toolColor);
  toolRef.current = tool; toolColorRef.current = toolColor;

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ePubMod = await import('epubjs');
        const ePub = ePubMod.default || ePubMod;
        const buf = await fileBlob.arrayBuffer();
        const epub = ePub(buf);
        const rendition = epub.renderTo(containerRef.current, { width: '100%', height: '100%', flow: 'paginated', spread: 'none' });
        stateRef.current = { book: epub, rendition };

        Object.entries(THEME_STYLES).forEach(([name, css]) => rendition.themes.register(name, css));
        rendition.themes.select(settings.readerTheme || 'dark');
        rendition.themes.fontSize((settings.fontSize || 19) + 'px');
        rendition.themes.override('line-height', String(settings.lineSpacing || 1.7));

        await epub.ready;
        await rendition.display(startPosition || undefined);
        try { await epub.locations.generate(1500); } catch {}
        if (cancelled) return;

        // restore existing highlights
        annotations.filter((a) => a.type === 'highlight' && a.cfi).forEach((a) => {
          try { rendition.annotations.highlight(a.cfi, {}, () => {}, '', { fill: HL_COLORS[a.color] || HL_COLORS.yellow, 'fill-opacity': '0.45' }); } catch {}
        });

        rendition.on('relocated', (loc) => {
          const cfi = loc.start.cfi;
          let percent = 0;
          try { percent = Math.round(epub.locations.percentageFromCfi(cfi) * 100); } catch {}
          let chapter = 'Reading';
          try {
            const item = epub.navigation.get(loc.start.href);
            if (item) chapter = item.label.trim();
          } catch {}
          onProgress && onProgress({ page: null, totalPages: null, percent, chapter, cfi });
        });

        rendition.on('selected', (cfiRange, contents) => {
          epub.getRange(cfiRange).then((range) => {
            const text = range ? range.toString().trim() : '';
            if (!text) return;
            if (toolRef.current === 'highlight') {
              onCreateAnnotation && onCreateAnnotation({ bookId: book.id, type: 'highlight', cfi: cfiRange, text, color: toolColorRef.current, createdAt: Date.now() });
              try { rendition.annotations.highlight(cfiRange, {}, () => {}, '', { fill: HL_COLORS[toolColorRef.current] || HL_COLORS.yellow, 'fill-opacity': '0.45' }); } catch {}
              contents.window.getSelection().removeAllRanges();
            } else {
              onSelection && onSelection({ text, cfi: cfiRange });
            }
          }).catch(() => {});
        });

        setReady(true);
      } catch (e) {
        console.error(e);
        setError('Could not load this EPUB (network or file issue).');
      }
    })();

    return () => {
      cancelled = true;
      try { stateRef.current.rendition && stateRef.current.rendition.destroy(); } catch {}
      try { stateRef.current.book && stateRef.current.book.destroy(); } catch {}
    };
  }, [fileBlob]);

  React.useEffect(() => {
    const { rendition } = stateRef.current;
    if (!rendition) return;
    rendition.themes.select(settings.readerTheme || 'dark');
  }, [settings.readerTheme]);

  React.useEffect(() => {
    const { rendition } = stateRef.current;
    if (!rendition) return;
    rendition.themes.fontSize((settings.fontSize || 19) + 'px');
    rendition.themes.override('line-height', String(settings.lineSpacing || 1.7));
  }, [settings.fontSize, settings.lineSpacing]);

  React.useEffect(() => {
    if (!ready) return;
    const { rendition, book: epub } = stateRef.current;
    onReady && onReady({
      next: () => rendition.next(),
      prev: () => rendition.prev(),
      jumpToPercent: (p) => { try { const cfi = epub.locations.cfiFromPercentage(p / 100); rendition.display(cfi); } catch {} },
      jumpToPage: () => {},
      jumpToCfi: (cfi) => rendition.display(cfi),
      setTheme: (t) => rendition.themes.select(t),
      applyFontSettings: (s) => { rendition.themes.fontSize((s.fontSize || 19) + 'px'); rendition.themes.override('line-height', String(s.lineSpacing || 1.7)); },
    });
  }, [ready]);

  return html`
    <div class="h-full w-full relative">
      ${!ready && !error ? html`<div class="absolute inset-0 flex items-center justify-center opacity-60 animate-pulse">Opening book…</div>` : null}
      ${error ? html`<div class="absolute inset-0 flex items-center justify-center text-center px-6 opacity-70">${error}</div>` : null}
      <div ref=${containerRef} class="h-full w-full page-flip-enter" style=${{ padding: `0 ${settings.margin}px`, maxWidth: settings.readingWidth + settings.margin * 2 + 'px', margin: '0 auto' }} />
    </div>
  `;
}
