import { html, React } from '../html.js';

let ChartCtor = null;
async function loadChart() {
  if (ChartCtor) return ChartCtor;
  const mod = await import('chart.js/auto');
  ChartCtor = mod.default || mod.Chart || mod;
  return ChartCtor;
}

export function ChartCanvas({ type, data, options, height = 220 }) {
  const canvasRef = React.useRef(null);
  const chartRef = React.useRef(null);
  const [ok, setOk] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    loadChart().then((Chart) => {
      if (cancelled || !canvasRef.current) return;
      try {
        chartRef.current = new Chart(canvasRef.current, {
          type, data, options: { responsive: true, maintainAspectRatio: false, ...options },
        });
      } catch (e) { console.error(e); setOk(false); }
    }).catch((e) => { console.error(e); setOk(false); });
    return () => { cancelled = true; chartRef.current && chartRef.current.destroy(); };
  }, [JSON.stringify(data), type]);

  if (!ok) return html`<div class="text-xs opacity-40 flex items-center justify-center" style=${{ height: height + 'px' }}>Chart unavailable offline</div>`;
  return html`<div style=${{ height: height + 'px' }}><canvas ref=${canvasRef} /></div>`;
}

export const CHART_GRID = { color: 'rgba(217,241,255,0.08)' };
export const CHART_TICK = { color: 'rgba(217,241,255,0.55)', font: { family: 'Manrope' } };
