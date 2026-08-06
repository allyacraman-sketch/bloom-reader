import { html, React } from '../html.js';
import { Icon } from '../icons.js';
import { BackgroundDecor } from './Background.js';

function useOnlineStatus() {
  const [online, setOnline] = React.useState(navigator.onLine);
  React.useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

const NAV = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'library', label: 'Library', icon: 'library' },
  { id: 'quotes', label: 'Quotes', icon: 'quote' },
  { id: 'bookmarks', label: 'Bookmarks', icon: 'bookmark' },
  { id: 'journal', label: 'Journal', icon: 'note' },
  { id: 'analytics', label: 'Insights', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export function Layout({ route, navigate, children, hideChrome }) {
  const online = useOnlineStatus();
  if (hideChrome) {
    return html`<div class="relative min-h-screen"><${BackgroundDecor} />${children}</div>`;
  }
  return html`
    <div class="relative min-h-screen flex">
      <${BackgroundDecor} />

      <aside class="hidden md:flex flex-col w-64 shrink-0 p-6 gap-8 relative z-10">
        <div class="flex items-center gap-2.5 px-2">
          <span class="text-2xl">🌸</span>
          <span class="font-serif-title text-xl tracking-wide">Bloom Reader</span>
        </div>
        <nav class="glass rounded-4xl p-3 flex flex-col gap-1">
          ${NAV.map((n) => html`
            <button key=${n.id} onClick=${() => navigate(n.id)}
              class=${`flex items-center gap-3 px-4 py-2.8 py-3 rounded-3xl text-sm transition ${route === n.id ? 'bg-bloom text-ocean font-semibold shadow-gold' : 'hover:bg-white/10 opacity-80 hover:opacity-100'}`}>
              <${Icon} name=${n.icon} size=${17} />
              <span>${n.label}</span>
            </button>
          `)}
        </nav>
        ${!online ? html`
          <div class="glass rounded-full px-4 py-2 text-[11px] flex items-center gap-2 text-bloom">
            <span class="w-1.5 h-1.5 rounded-full bg-bloom animate-pulse" /> Offline — your library still works
          </div>
        ` : null}

        <div class="mt-auto glass rounded-3xl p-4 text-xs opacity-70 leading-relaxed">
          "A room without books is like a body without a soul."
          <div class="mt-1 opacity-50">— Cicero</div>
        </div>
      </aside>

      <main class="flex-1 relative z-10 pb-24 md:pb-8">
        ${children}
      </main>

      <nav class="md:hidden fixed bottom-3 left-3 right-3 z-20 glass-strong rounded-4xl px-2 py-2 flex justify-between">
        ${NAV.slice(0, 5).map((n) => html`
          <button key=${n.id} onClick=${() => navigate(n.id)}
            class=${`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-2xl transition ${route === n.id ? 'text-bloom' : 'opacity-60'}`}>
            <${Icon} name=${n.icon} size=${18} />
            <span class="text-[9px]">${n.label}</span>
          </button>
        `)}
      </nav>
    </div>
  `;
}
