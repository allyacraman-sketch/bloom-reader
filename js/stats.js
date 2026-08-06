import { todayKey, computeStreak, longestStreak } from './utils.js';

export function computeStats(books = [], sessions = []) {
  const finished = books.filter((b) => b.status === 'finished').length;
  const dateSet = new Set(sessions.map((s) => s.dateKey));
  const streak = computeStreak(dateSet);
  const longest = longestStreak(dateSet);

  const today = todayKey();
  const todaysSessions = sessions.filter((s) => s.dateKey === today);
  const minutesToday = todaysSessions.reduce((n, s) => n + (s.minutes || 0), 0);
  const pagesToday = todaysSessions.reduce((n, s) => n + (s.pages || 0), 0);

  const totalMinutes = sessions.reduce((n, s) => n + (s.minutes || 0), 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
  const weeklyMinutes = sessions.filter((s) => new Date(s.dateKey) >= weekAgo).reduce((n, s) => n + (s.minutes || 0), 0);
  const monthAgo = new Date(now); monthAgo.setMonth(now.getMonth() - 1);
  const monthlyMinutes = sessions.filter((s) => new Date(s.dateKey) >= monthAgo).reduce((n, s) => n + (s.minutes || 0), 0);
  const weeklyPages = sessions.filter((s) => new Date(s.dateKey) >= weekAgo).reduce((n, s) => n + (s.pages || 0), 0);

  const avgSession = sessions.length ? Math.round(totalMinutes / sessions.length) : 0;

  // genre tally
  const genreCount = {};
  for (const b of books) {
    for (const c of b.collections || []) genreCount[c] = (genreCount[c] || 0) + 1;
  }
  const favoriteGenres = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // last 6 months history
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString(undefined, { month: 'short' });
    const monthMinutes = sessions.filter((s) => {
      const sd = new Date(s.dateKey);
      return sd.getFullYear() === d.getFullYear() && sd.getMonth() === d.getMonth();
    }).reduce((n, s) => n + (s.minutes || 0), 0);
    const monthFinished = books.filter((b) => b.finishedAt && (() => {
      const fd = new Date(b.finishedAt);
      return fd.getFullYear() === d.getFullYear() && fd.getMonth() === d.getMonth();
    })()).length;
    months.push({ label, minutes: monthMinutes, finished: monthFinished });
  }

  return {
    finished, streak, longest, minutesToday, pagesToday, totalHours, totalMinutes,
    weeklyMinutes, monthlyMinutes, weeklyPages, avgSession, favoriteGenres, months, dateSet,
  };
}
