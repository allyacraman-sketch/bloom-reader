import { html, React } from '../html.js';
import { dateKeyOf } from '../utils.js';

// Small GitHub-style activity grid for the last ~14 weeks.
export function StreakCalendar({ dateSet, weeks = 14 }) {
  const days = React.useMemo(() => {
    const arr = [];
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - weeks * 7 + 1);
    // align to Sunday
    start.setDate(start.getDate() - start.getDay());
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push({ key: dateKeyOf(d), active: dateSet.has(dateKeyOf(d)), future: d > today });
    }
    return arr;
  }, [dateSet, weeks]);

  const cols = [];
  for (let w = 0; w < weeks; w++) cols.push(days.slice(w * 7, w * 7 + 7));

  return html`
    <div class="flex gap-1 overflow-x-auto pb-1">
      ${cols.map((col, ci) => html`
        <div key=${ci} class="flex flex-col gap-1">
          ${col.map((d) => html`
            <div key=${d.key} title=${d.key}
              class=${`w-2.5 h-2.5 rounded-[3px] ${d.future ? 'opacity-0' : d.active ? 'bg-bloom' : 'bg-white/10'}`} />
          `)}
        </div>
      `)}
    </div>
  `;
}
