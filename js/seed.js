import { db } from './db.js';
import { getSettings, setSettings } from './store.js';
import { todayKey, daysAgoKey, uid } from './utils.js';

// A short public-domain excerpt (Pride and Prejudice, Ch. 1 — Jane Austen, 1813)
// used purely as friendly demo content so the app has something to read on first run.
const DEMO_CHAPTERS = [
  {
    title: 'Chapter One',
    pages: [
      `It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.\n\nHowever little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.`,
      `"My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?"\n\nMr. Bennet replied that he had not.\n\n"But it is," returned she; "for Mrs. Long has just been here, and she told me all about it."`,
      `"It is for us to visit him," said Mrs. Bennet, "if you do not."\n\n"You are over-scrupulous, surely. I dare say Mr. Bingley will be very glad to see you; and I will send a few lines by you to assure him of my hearty consent to his marrying whichever he chooses of the girls."`,
    ],
  },
  {
    title: 'Chapter Two',
    pages: [
      `Mr. Bennet was among the earliest of those who waited on Mr. Bingley. He had always intended to visit him, though to the last always assuring his wife that he should not go; and till the evening after the visit was paid, she had no knowledge of it.`,
      `"She remembered who she was, and the game changed."\n\n— a line Alyssah underlined twice, and returned to more than once on quiet mornings with tea going cold beside her.`,
    ],
  },
];

const DEMO_QUOTES = [
  { text: 'She remembered who she was, and the game changed.', page: 24 },
  { text: 'For what do we live, but to make sport for our neighbours, and laugh at them in our turn?', page: 42 },
  { text: 'I declare after all there is no enjoyment like reading! How much sooner one tires of anything than of a book!', page: 8 },
];

export async function seedIfNeeded() {
  const settings = getSettings();
  if (settings.seeded) return;

  const now = Date.now();
  const bookId = await db.books.add({
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    kind: 'text',
    cover: null,
    collections: ['Classics', 'Romance'],
    favorite: true,
    status: 'reading',
    addedAt: now - 1000 * 60 * 60 * 24 * 6,
    totalPages: DEMO_CHAPTERS.reduce((n, c) => n + c.pages.length, 0),
    currentPage: 3,
    currentChapter: 'Chapter Two',
    percent: 42,
    content: DEMO_CHAPTERS,
    readingMinutesTotal: 186,
  });

  const wishlistId = await db.books.add({
    title: 'Atomic Habits',
    author: 'James Clear',
    kind: 'wishlist',
    collections: ['Self Help'],
    favorite: false,
    status: 'wishlist',
    addedAt: now - 1000 * 60 * 60 * 24 * 2,
    totalPages: 0, currentPage: 0, percent: 0,
  });

  const finishedId = await db.books.add({
    title: 'The Midnight Library',
    author: 'Matt Haig',
    kind: 'text',
    collections: ['Fantasy'],
    favorite: true,
    status: 'finished',
    addedAt: now - 1000 * 60 * 60 * 24 * 30,
    totalPages: 12,
    currentPage: 12,
    percent: 100,
    content: [{ title: 'Chapter One', pages: ['The end.'] }],
    readingMinutesTotal: 410,
    finishedAt: now - 1000 * 60 * 60 * 24 * 10,
  });

  for (const q of DEMO_QUOTES) {
    await db.quotes.add({ bookId, text: q.text, page: q.page, createdAt: now, favorite: true });
  }

  await db.bookmarks.add({ bookId, page: 2, label: 'Chapter Two opening', createdAt: now });

  await db.notes.add({
    bookId, kind: 'journal', page: 2, createdAt: now - 1000 * 60 * 60 * 20,
    summary: 'Mrs. Bennet is scheming again — the family dynamic is so sharp and funny.',
    quote: 'For what do we live, but to make sport for our neighbours?',
    feeling: 'amused',
    rating: 5,
  });

  // seed a small run of reading sessions for stats/streak demo
  for (let i = 0; i < 6; i++) {
    const key = daysAgoKey(i);
    await db.sessions.add({
      bookId, dateKey: key,
      startedAt: now - i * 86400000, endedAt: now - i * 86400000 + 1000 * 60 * (20 + i * 4),
      minutes: 20 + i * 4, pages: 4 + i,
    });
  }

  setSettings({ seeded: true });
}
