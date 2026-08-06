import { React } from './html.js';
import { db, onDbChange } from './db.js';

// Generic "live" query hook: re-runs `queryFn` whenever the DB changes.
export function useLiveQuery(queryFn, deps = []) {
  const [data, setData] = React.useState(undefined);
  const run = React.useCallback(() => {
    Promise.resolve(queryFn()).then(setData).catch((e) => { console.error(e); setData(null); });
  }, deps); // eslint-disable-line

  React.useEffect(() => {
    run();
    return onDbChange(run);
  }, [run]);

  return data;
}

export function useBooks() {
  return useLiveQuery(() => db.books.orderBy('addedAt').reverse().toArray(), []);
}

export function useBook(id) {
  return useLiveQuery(() => (id ? db.books.get(Number(id)) : Promise.resolve(null)), [id]);
}

export function useQuotes() {
  return useLiveQuery(() => db.quotes.orderBy('createdAt').reverse().toArray(), []);
}

export function useBookmarks() {
  return useLiveQuery(() => db.bookmarks.orderBy('createdAt').reverse().toArray(), []);
}

export function useNotes(kind) {
  return useLiveQuery(
    () => db.notes.orderBy('createdAt').reverse().toArray().then((r) => (kind ? r.filter((n) => n.kind === kind) : r)),
    [kind]
  );
}

export function useSessions() {
  return useLiveQuery(() => db.sessions.toArray(), []);
}
