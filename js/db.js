import Dexie from 'dexie';

// ---------------------------------------------------------------------------
// Bloom Reader database — books, files, annotations, quotes, bookmarks,
// notes/journal entries, and reading sessions.
// ---------------------------------------------------------------------------
export const db = new Dexie('bloom-reader-db');

db.version(1).stores({
  books: '++id, title, author, kind, addedAt, favorite, status, *collections',
  files: 'bookId', // blob storage keyed by bookId
  annotations: '++id, bookId, type, page, cfi, createdAt',
  quotes: '++id, bookId, page, createdAt, favorite',
  bookmarks: '++id, bookId, page, cfi, createdAt',
  notes: '++id, bookId, page, createdAt, kind', // kind: 'note' | 'journal'
  sessions: '++id, bookId, startedAt, endedAt, dateKey',
});

// --- tiny change bus so React views can refresh after writes (no live-query addon needed) ---
const dbListeners = new Set();
export function onDbChange(fn) { dbListeners.add(fn); return () => dbListeners.delete(fn); }
export function touchDb() { dbListeners.forEach((fn) => fn()); }

export async function addBook(book, fileBlob) {
  const id = await db.books.add(book);
  if (fileBlob) await db.files.put({ bookId: id, blob: fileBlob });
  touchDb();
  return id;
}

export async function getBookFile(bookId) {
  const rec = await db.files.get(bookId);
  return rec ? rec.blob : null;
}

export async function updateBook(id, patch) {
  await db.books.update(id, patch);
  touchDb();
}

export async function deleteBook(id) {
  await db.books.delete(id);
  await db.files.delete(id);
  await db.annotations.where('bookId').equals(id).delete();
  await db.quotes.where('bookId').equals(id).delete();
  await db.bookmarks.where('bookId').equals(id).delete();
  await db.notes.where('bookId').equals(id).delete();
  await db.sessions.where('bookId').equals(id).delete();
  touchDb();
}

export function dateKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

// --- generic helpers for the small side tables, all emit touchDb() ---
export async function addQuote(rec) { const id = await db.quotes.add(rec); touchDb(); return id; }
export async function updateQuote(id, patch) { await db.quotes.update(id, patch); touchDb(); }
export async function deleteQuote(id) { await db.quotes.delete(id); touchDb(); }

export async function addBookmark(rec) { const id = await db.bookmarks.add(rec); touchDb(); return id; }
export async function deleteBookmark(id) { await db.bookmarks.delete(id); touchDb(); }

export async function addNote(rec) { const id = await db.notes.add(rec); touchDb(); return id; }
export async function updateNote(id, patch) { await db.notes.update(id, patch); touchDb(); }
export async function deleteNote(id) { await db.notes.delete(id); touchDb(); }

export async function addAnnotation(rec) { const id = await db.annotations.add(rec); touchDb(); return id; }
export async function deleteAnnotation(id) { await db.annotations.delete(id); touchDb(); }

export async function addSession(rec) { const id = await db.sessions.add(rec); touchDb(); return id; }
