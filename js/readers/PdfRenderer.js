import { html, React } from '../html.js';

const WORKER_SRC = 'https://esm.sh/pdfjs-dist@3.11.174/build/pdf.worker.mjs';
const COLORS = { yellow: 'rgba(255,213,79,.55)', orange: 'rgba(255,181,107,.55)', blue: 'rgba(140,203,255,.5)', pink: 'rgba(255,163,200,.5)' };

export function PdfRenderer({ book, fileBlob, settings, tool, toolColor = 'yellow', startPosition, annotations = [], onReady, onProgress, onSelection, onCreateAnnotation, onDeleteAnnotation }) {
  const canvasRef = React.useRef(null);
  const overlayRef = React.useRef(null);
  const wrapRef = React.useRef(null);
  const [docState, setDocState] = React.useState(null); // {doc, numPages}
  const [pageNum, setPageNum] = React.useState(startPosition || 1);
  const [scale, setScale] = React.useState((settings.fontSize || 19) / 19);
  const [error, setError] = React.useState(null);
  const [drag, setDrag] = React.useState(null);
  const drawingRef = React.useRef(null); // in-progress freehand points

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_SRC;
        const buf = await fileBlob.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        if (cancelled) return;
        setDocState({ doc, numPages: doc.numPages });
      } catch (e) {
        console.error(e);
        setError('Could not load this PDF (network or file issue).');
      }
    })();
    return () => { cancelled = true; };
  }, [fileBlob]);

  const renderPage = React.useCallback(async (n) => {
    if (!docState) return;
    const page = await docState.doc.getPage(n);
    const viewport = page.getViewport({ scale: scale * 1.4 });
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    if (overlayRef.current) { overlayRef.current.width = viewport.width; overlayRef.current.height = viewport.height; }
    drawStrokes(n);
  }, [docState, scale]);

  React.useEffect(() => { if (docState) renderPage(pageNum); }, [docState, pageNum, scale]);

  React.useEffect(() => {
    if (!docState) return;
    const percent = Math.round((pageNum / docState.numPages) * 100);
    onProgress && onProgress({ page: pageNum, totalPages: docState.numPages, percent, chapter: `Page ${pageNum}`, cfi: null });
  }, [pageNum, docState]);

  function goto(n) { if (docState) setPageNum(Math.max(1, Math.min(docState.numPages, n))); }

  React.useEffect(() => {
    onReady && onReady({
      next: () => goto(pageNum + 1),
      prev: () => goto(pageNum - 1),
      jumpToPercent: (p) => docState && goto(Math.max(1, Math.round((p / 100) * docState.numPages))),
      jumpToPage: (n) => goto(n),
      setTheme: () => {},
      applyFontSettings: (s) => setScale((s.fontSize || 19) / 19),
    });
  }, [docState, pageNum]);

  function drawStrokes(n) {
    const ov = overlayRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, ov.width, ov.height);
    annotations.filter((a) => a.page === n && a.type === 'drawing').forEach((a) => {
      ctx.strokeStyle = a.color || '#FFB56B'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      (a.points || []).forEach((pt, i) => {
        const x = pt.x * ov.width, y = pt.y * ov.height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
  }
  React.useEffect(() => { if (docState) drawStrokes(pageNum); }, [annotations, pageNum, docState]);

  function relCoords(e) {
    const rect = overlayRef.current.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  }

  function onPointerDown(e) {
    if (tool === 'highlight') { setDrag({ start: relCoords(e), end: relCoords(e) }); }
    else if (tool === 'draw') { drawingRef.current = [relCoords(e)]; }
    else if (tool === 'note') {
      const { x, y } = relCoords(e);
      const text = window.prompt('Sticky note text:');
      if (text) onCreateAnnotation && onCreateAnnotation({ bookId: book.id, type: 'note', page: pageNum, x, y, text, createdAt: Date.now() });
    } else if (tool === 'erase') {
      const { x, y } = relCoords(e);
      const near = annotations.find((a) => a.page === pageNum && (
        (a.type === 'highlight' && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) ||
        (a.type === 'note' && Math.hypot(a.x - x, a.y - y) < 0.03)
      ));
      if (near) onDeleteAnnotation && onDeleteAnnotation(near.id);
    }
  }
  function onPointerMove(e) {
    if (tool === 'highlight' && drag) setDrag((d) => ({ ...d, end: relCoords(e) }));
    else if (tool === 'draw' && drawingRef.current) {
      drawingRef.current.push(relCoords(e));
      const ov = overlayRef.current, ctx = ov.getContext('2d');
      const pts = drawingRef.current;
      const last = pts[pts.length - 2], cur = pts[pts.length - 1];
      if (last) {
        ctx.strokeStyle = toolColor === 'yellow' ? '#FFB56B' : toolColor;
        ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(last.x * ov.width, last.y * ov.height); ctx.lineTo(cur.x * ov.width, cur.y * ov.height); ctx.stroke();
      }
    }
  }
  function onPointerUp() {
    if (tool === 'highlight' && drag) {
      const x = Math.min(drag.start.x, drag.end.x), y = Math.min(drag.start.y, drag.end.y);
      const w = Math.abs(drag.end.x - drag.start.x), h = Math.abs(drag.end.y - drag.start.y);
      if (w > 0.01 && h > 0.005) {
        onCreateAnnotation && onCreateAnnotation({ bookId: book.id, type: 'highlight', page: pageNum, x, y, w, h, color: toolColor, createdAt: Date.now() });
      }
      setDrag(null);
    } else if (tool === 'draw' && drawingRef.current) {
      if (drawingRef.current.length > 1) {
        onCreateAnnotation && onCreateAnnotation({ bookId: book.id, type: 'drawing', page: pageNum, points: drawingRef.current, color: '#FFB56B', createdAt: Date.now() });
      }
      drawingRef.current = null;
    }
  }

  function handleMouseUpForSelection() {
    if (tool !== 'none') return;
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : '';
    if (text.length > 2) onSelection && onSelection({ text, page: pageNum });
  }

  if (error) return html`<div class="h-full flex items-center justify-center text-center px-6 opacity-70">${error}</div>`;
  if (!docState) return html`<div class="h-full flex items-center justify-center opacity-60 animate-pulse">Opening PDF…</div>`;

  const pageHighlights = annotations.filter((a) => a.page === pageNum && a.type === 'highlight');
  const pageNotes = annotations.filter((a) => a.page === pageNum && a.type === 'note');
  const filter = settings.readerTheme === 'dark' ? 'invert(0.92) hue-rotate(180deg)' : settings.readerTheme === 'sepia' ? 'sepia(0.35)' : 'none';

  return html`
    <div class="h-full flex items-center justify-center overflow-auto p-4" onMouseUp=${handleMouseUpForSelection}>
      <div ref=${wrapRef} class="relative page-flip-enter shadow-2xl rounded-lg overflow-hidden" style=${{ filter }}>
        <canvas ref=${canvasRef} class="block bg-white" />
        <canvas ref=${overlayRef} class="absolute inset-0"
          style=${{ cursor: tool !== 'none' ? 'crosshair' : 'text' }}
          onMouseDown=${onPointerDown} onMouseMove=${onPointerMove} onMouseUp=${onPointerUp} onMouseLeave=${onPointerUp} />
        ${pageHighlights.map((h) => html`
          <div key=${h.id} class="absolute rounded-sm pointer-events-none"
            style=${{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, width: `${h.w * 100}%`, height: `${h.h * 100}%`, background: COLORS[h.color] || COLORS.yellow }} />
        `)}
        ${pageNotes.map((n) => html`
          <div key=${n.id} title=${n.text}
            class="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bloom text-ocean text-xs flex items-center justify-center shadow-lg"
            style=${{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}>📝</div>
        `)}
        ${drag ? html`
          <div class="absolute rounded-sm pointer-events-none border border-bloom"
            style=${{
              left: `${Math.min(drag.start.x, drag.end.x) * 100}%`, top: `${Math.min(drag.start.y, drag.end.y) * 100}%`,
              width: `${Math.abs(drag.end.x - drag.start.x) * 100}%`, height: `${Math.abs(drag.end.y - drag.start.y) * 100}%`,
              background: COLORS[toolColor] || COLORS.yellow,
            }} />
        ` : null}
      </div>
    </div>
  `;
}
