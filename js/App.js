import { html, React } from './html.js';
import { useRouter } from './router.js';
import { Layout } from './components/Layout.js';
import { useSettings } from './store.js';
import { seedIfNeeded } from './seed.js';

import { Home } from './pages/Home.js';
import { Library } from './pages/Library.js';
import { Reader } from './pages/Reader.js';
import { Quotes } from './pages/Quotes.js';
import { Bookmarks } from './pages/Bookmarks.js';
import { Journal } from './pages/Journal.js';
import { Analytics } from './pages/Analytics.js';
import { Settings } from './pages/Settings.js';

export function App() {
  const { route, param, navigate } = useRouter();
  const [settings] = useSettings();
  const [booted, setBooted] = React.useState(false);

  React.useEffect(() => { seedIfNeeded().finally(() => setBooted(true)); }, []);

  React.useEffect(() => {
    document.body.classList.toggle('theme-light', settings.theme === 'light');
  }, [settings.theme]);

  if (!booted) {
    return html`
      <div class="boot-screen">
        <div class="boot-flower">🌸</div>
        <p class="boot-text">Blooming your library…</p>
      </div>
    `;
  }

  const isReader = route === 'reader';
  let page;
  if (route === 'library') page = html`<${Library} navigate=${navigate} />`;
  else if (route === 'reader') page = html`<${Reader} bookId=${param} navigate=${navigate} />`;
  else if (route === 'quotes') page = html`<${Quotes} navigate=${navigate} />`;
  else if (route === 'bookmarks') page = html`<${Bookmarks} navigate=${navigate} />`;
  else if (route === 'journal') page = html`<${Journal} navigate=${navigate} />`;
  else if (route === 'analytics') page = html`<${Analytics} navigate=${navigate} />`;
  else if (route === 'settings') page = html`<${Settings} navigate=${navigate} />`;
  else page = html`<${Home} navigate=${navigate} />`;

  return html`
    <${Layout} route=${route} navigate=${navigate} hideChrome=${isReader}>
      ${page}
    <//>
  `;
}
