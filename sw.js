// Bloom Reader service worker — caches the app shell + the pinned CDN modules it
// depends on, so that after one successful online visit, the app (and your
// currently-imported books, which live in IndexedDB, not the network) keeps
// working with no connection at all.
const CACHE = 'bloom-reader-v3';

const LOCAL_ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './js/main.js', './js/App.js', './js/html.js', './js/icons.js', './js/db.js',
  './js/hooks.js', './js/router.js', './js/store.js', './js/stats.js', './js/utils.js',
  './js/importer.js', './js/seed.js',
  './js/components/Layout.js', './js/components/Background.js', './js/components/Basics.js',
  './js/components/BookCard.js', './js/components/Chart.js', './js/components/StreakCalendar.js',
  './js/pages/Home.js', './js/pages/Library.js', './js/pages/Reader.js', './js/pages/Quotes.js',
  './js/pages/Bookmarks.js', './js/pages/Journal.js', './js/pages/Analytics.js', './js/pages/Settings.js',
  './js/readers/TextRenderer.js', './js/readers/PdfRenderer.js', './js/readers/EpubRenderer.js',
];

// Pinned CDN modules — matches the versions in index.html's import map exactly.
// Fetched with cors mode so the (non-opaque) responses are safe to replay offline.
const CDN_ASSETS = [
  'https://esm.sh/react@18.2.0',
  'https://esm.sh/react-dom@18.2.0/client?deps=react@18.2.0',
  'https://esm.sh/react-dom@18.2.0?deps=react@18.2.0',
  'https://esm.sh/htm@3.1.1',
  'https://esm.sh/dexie@3.2.4',
  'https://cdn.tailwindcss.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(LOCAL_ASSETS.map((url) => cache.add(url).catch(() => {})));
      await Promise.allSettled(
        CDN_ASSETS.map((url) => fetch(url, { mode: 'cors' }).then((res) => res.ok && cache.put(url, res)).catch(() => {}))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Network-first for same-origin navigations/HTML so edits during dev show up;
  // cache-first (with background refresh) for everything else — this is what
  // lets previously-visited CDN modules, fonts, and book covers work offline.
  const isNavigation = req.mode === 'navigate';

  if (isNavigation) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      const network = fetch(req.mode === 'cors' || req.url.startsWith(self.location.origin) ? req : new Request(req.url, { mode: 'cors' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
