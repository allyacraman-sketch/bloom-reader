export function formatTime(date = new Date()) {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
export function formatDate(date = new Date()) {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
export function greeting(name, date = new Date()) {
  const h = date.getHours();
  const part = h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening';
  return `${part}, ${name}`;
}
export function minutesToLabel(mins) {
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}
export function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
export function pct(a, b) { return b ? clamp(Math.round((a / b) * 100), 0, 100) : 0; }

export function dateKeyOf(d) { return new Date(d).toISOString().slice(0, 10); }
export function todayKey() { return dateKeyOf(new Date()); }

export function daysAgoKey(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKeyOf(d);
}

// Compute current streak (consecutive days incl. today or yesterday) from a set of dateKeys with activity.
export function computeStreak(dateKeySet) {
  let streak = 0;
  let cursor = new Date();
  // if no activity today, streak can still count if yesterday had activity (grace for "today not read yet")
  if (!dateKeySet.has(dateKeyOf(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateKeySet.has(dateKeyOf(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function longestStreak(dateKeySet) {
  const days = [...dateKeySet].map((k) => new Date(k).getTime()).sort((a, b) => a - b);
  let longest = 0, run = 0, prev = null;
  for (const t of days) {
    if (prev !== null && t - prev === 86400000) run += 1; else run = 1;
    longest = Math.max(longest, run);
    prev = t;
  }
  return longest;
}

export function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsArrayBuffer(file);
  });
}

export const GENRES = ['Fantasy', 'Romance', 'Self Help', 'Business', 'Programming', 'Sci-Fi', 'Memoir', 'Mystery', 'Poetry', 'Classics'];

export const COVER_PALETTES = [
  ['#0B1F3A', '#FFB56B'], ['#12324f', '#8CCBFF'], ['#3a2412', '#FFD4A3'],
  ['#2a1a3a', '#E8C97A'], ['#1f3a2a', '#D9F1FF'], ['#3a1f2a', '#FFB56B'],
];

export function paletteFor(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return COVER_PALETTES[h % COVER_PALETTES.length];
}
