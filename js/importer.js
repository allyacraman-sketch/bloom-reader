import { addBook } from './db.js';
import { readFileAsArrayBuffer } from './utils.js';

function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

function titleFromFilename(name) {
  return (name || 'Untitled')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractEpubMeta(buffer) {
  try {
    const ePubMod = await import('epubjs');
    const ePub = ePubMod.default || ePubMod;
    const book = ePub(buffer.slice(0));
    await book.ready;
    const meta = await book.loaded.metadata;
    let totalPages = 0;
    try {
      await book.locations.generate(1600);
      totalPages = book.locations.length() || 0;
    } catch {}
    return {
      title: meta?.title || null,
      author: meta?.creator || null,
      totalPages: totalPages || 0,
    };
  } catch (e) {
    console.warn('EPUB metadata extraction failed', e);
    return {};
  }
}

async function extractPdfMeta(buffer) {
  try {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@3.11.174/build/pdf.worker.mjs';
    const doc = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
    const meta = await doc.getMetadata().catch(() => null);
    return {
      title: meta?.info?.Title || null,
      author: meta?.info?.Author || null,
      totalPages: doc.numPages || 0,
    };
  } catch (e) {
    console.warn('PDF metadata extraction failed', e);
    return {};
  }
}

export async function importFile(file, extraMeta = {}) {
  const ext = extOf(file.name);
  const kind = ext === 'pdf' ? 'pdf' : ext === 'epub' ? 'epub' : ext === 'mobi' ? 'mobi' : 'unknown';
  const buffer = await readFileAsArrayBuffer(file);

  let meta = {};
  if (kind === 'pdf') meta = await extractPdfMeta(buffer);
  else if (kind === 'epub') meta = await extractEpubMeta(buffer);

  const now = Date.now();
  const book = {
    title: meta.title || titleFromFilename(file.name),
    author: meta.author || 'Unknown Author',
    kind,
    collections: extraMeta.collections || [],
    favorite: false,
    status: 'reading',
    addedAt: now,
    totalPages: meta.totalPages || 0,
    currentPage: 0,
    currentChapter: 'Beginning',
    percent: 0,
    readingMinutesTotal: 0,
    fileName: file.name,
    fileType: file.type || (kind === 'pdf' ? 'application/pdf' : 'application/epub+zip'),
  };

  const blob = new Blob([buffer], { type: book.fileType });
  const id = await addBook(book, blob);
  return id;
}

export function isSupportedFile(file) {
  const ext = extOf(file.name);
  return ext === 'pdf' || ext === 'epub' || ext === 'mobi';
}
