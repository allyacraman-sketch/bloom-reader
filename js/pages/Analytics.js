import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { StatCard, EmptyState } from '../components/Basics.js';
import { ChartCanvas, CHART_GRID, CHART_TICK } from '../components/Chart.js';
import { StreakCalendar } from '../components/StreakCalendar.js';
import { useBooks, useSessions } from '../hooks.js';
import { computeStats } from '../stats.js';
import { minutesToLabel } from '../utils.js';

const GENRE_COLORS = ['#FFB56B', '#8CCBFF', '#E8C97A', '#FFA3C8', '#9BE3C4'];

export function Analytics() {
  const books = useBooks();
  const sessions = useSessions();

  if (!books || !sessions) return html`<div class="p-10 opacity-60">Loading…</div>`;
  if (!sessions.length) {
    return html`
      <div class="p-5 md:p-10 max-w-4xl mx-auto route-enter">
        <h1 class="font-serif-title text-3xl mb-6">Reading Insights</h1>
        <${EmptyState} icon="chart" title="Not enough data yet" subtitle="Read a little each day and your stats, streaks and charts will bloom here." />
      </div>
    `;
  }

  const stats = computeStats(books, sessions);

  const monthsData = {
    labels: stats.months.map((m) => m.label),
    datasets: [
      { label: 'Minutes read', data: stats.months.map((m) => m.minutes), backgroundColor: '#FFB56B', borderRadius: 8, yAxisID: 'y' },
    ],
  };
  const genreData = {
    labels: stats.favoriteGenres.map(([g]) => g),
    datasets: [{ data: stats.favoriteGenres.map(([, n]) => n), backgroundColor: GENRE_COLORS, borderWidth: 0 }],
  };
  const finishedData = {
    labels: stats.months.map((m) => m.label),
    datasets: [{ label: 'Books finished', data: stats.months.map((m) => m.finished), borderColor: '#E8C97A', backgroundColor: 'rgba(232,201,122,.25)', tension: 0.4, fill: true }],
  };

  const barOptions = { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: CHART_TICK }, y: { grid: CHART_GRID, ticks: CHART_TICK } } };
  const lineOptions = { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: CHART_TICK }, y: { grid: CHART_GRID, ticks: CHART_TICK, beginAtZero: true, ticks2: {} } } };
  const doughnutOptions = { plugins: { legend: { position: 'bottom', labels: { color: 'rgba(217,241,255,0.7)', boxWidth: 10, font: { size: 11 } } } } };

  return html`
    <div class="p-5 md:p-10 max-w-5xl mx-auto route-enter">
      <h1 class="font-serif-title text-3xl mb-6">Reading Insights</h1>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <${StatCard} icon="check" label="Books Finished" value=${stats.finished} />
        <${StatCard} icon="flame" label="Longest Streak" value=${`${stats.longest}d`} />
        <${StatCard} icon="clock" label="Avg Session" value=${minutesToLabel(stats.avgSession)} />
        <${StatCard} icon="book" label="Total Hours" value=${stats.totalHours} />
      </div>

      <div class="grid lg:grid-cols-3 gap-5 mb-6">
        <div class="lg:col-span-2 glass rounded-4xl p-6 animate-fadeUp">
          <h3 class="text-sm uppercase tracking-widest opacity-60 mb-4">Monthly Reading Minutes</h3>
          <${ChartCanvas} type="bar" data=${monthsData} options=${barOptions} />
        </div>
        <div class="glass rounded-4xl p-6 animate-fadeUp">
          <h3 class="text-sm uppercase tracking-widest opacity-60 mb-4">Favorite Genres</h3>
          ${stats.favoriteGenres.length ? html`<${ChartCanvas} type="doughnut" data=${genreData} options=${doughnutOptions} />`
            : html`<p class="text-xs opacity-40 text-center py-10">Add books to collections to see this chart.</p>`}
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-5 mb-6">
        <div class="lg:col-span-2 glass rounded-4xl p-6 animate-fadeUp">
          <h3 class="text-sm uppercase tracking-widest opacity-60 mb-4">Books Finished per Month</h3>
          <${ChartCanvas} type="line" data=${finishedData} options=${lineOptions} height=${180} />
        </div>
        <div class="glass rounded-4xl p-6 animate-fadeUp">
          <h3 class="text-sm uppercase tracking-widest opacity-60 mb-4 flex items-center gap-2">
            <${Icon} name="flame" size=${14} className="text-bloom" /> Reading Streak
          </h3>
          <${StreakCalendar} dateSet=${stats.dateSet} weeks=${12} />
          <div class="mt-4 text-xs opacity-60">Current streak: <span class="text-bloom font-semibold">${stats.streak} days</span></div>
        </div>
      </div>
    </div>
  `;
}
