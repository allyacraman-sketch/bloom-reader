// ---------------------------------------------------------------------------
// Lightweight localStorage-backed settings/state store + small pub/sub.
// ---------------------------------------------------------------------------
import React from 'react';

const LS_KEY = 'bloom.settings.v1';
const GOALS_KEY = 'bloom.goals.v1';
const PROGRESS_KEY = 'bloom.progress.v1'; // per-book last position cache (fast path, mirrors DB)

const defaultSettings = {
  theme: 'ocean', // ocean | ice | summer | light
  readerTheme: 'dark', // dark | light | sepia
  accent: 'bloom', // bloom | gold | ice
  fontFamily: 'serif',
  fontSize: 19,
  lineSpacing: 1.7,
  margin: 64,
  readingWidth: 680,
  animations: true,
  cloudBackup: false,
  notifications: true,
  seeded: false,
};

const defaultGoals = {
  dailyMinutes: 30,
  weeklyPages: 150,
  booksPerYear: 24,
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function getSettings() { return read(LS_KEY, defaultSettings); }
export function setSettings(patch) {
  const next = { ...getSettings(), ...patch };
  write(LS_KEY, next);
  emit('settings', next);
  return next;
}

export function getGoals() { return read(GOALS_KEY, defaultGoals); }
export function setGoals(patch) {
  const next = { ...getGoals(), ...patch };
  write(GOALS_KEY, next);
  emit('goals', next);
  return next;
}

export function getLastPosition(bookId) {
  const all = read(PROGRESS_KEY, {});
  return all[bookId] || null;
}
export function setLastPosition(bookId, pos) {
  const all = read(PROGRESS_KEY, {});
  all[bookId] = pos;
  write(PROGRESS_KEY, all);
}

// --- tiny event bus so unrelated components can react to settings changes ---
const listeners = {};
function emit(evt, payload) { (listeners[evt] || []).forEach((fn) => fn(payload)); }
export function on(evt, fn) {
  listeners[evt] = listeners[evt] || [];
  listeners[evt].push(fn);
  return () => { listeners[evt] = listeners[evt].filter((f) => f !== fn); };
}

// --- React hook wrapper around settings ---
export function useSettings() {
  const [settings, setLocal] = React.useState(getSettings());
  React.useEffect(() => on('settings', setLocal), []);
  const update = React.useCallback((patch) => setSettings(patch), []);
  return [settings, update];
}

export function useGoals() {
  const [goals, setLocal] = React.useState(getGoals());
  React.useEffect(() => on('goals', setLocal), []);
  const update = React.useCallback((patch) => setGoals(patch), []);
  return [goals, update];
}

export const THEME_PRESETS = {
  ocean: { name: 'Dark Ocean', bg: 'from-[#0B1F3A] to-[#132B4D]', accent: '#FFB56B' },
  ice: { name: 'Ice Blue', bg: 'from-[#0B1F3A] to-[#12324f]', accent: '#8CCBFF' },
  summer: { name: 'Summer Orange', bg: 'from-[#2a1a0f] to-[#3a2412]', accent: '#FFB56B' },
  light: { name: 'Light', bg: 'from-[#FBFDFF] to-[#EFF9FF]', accent: '#F49A45' },
};
