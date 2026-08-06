import { React } from './html.js';

function parseHash() {
  const raw = (location.hash || '#/home').slice(1); // "/home" or "/reader/12"
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const route = parts[0] || 'home';
  const param = parts[1] || null;
  const search = new URLSearchParams(query || '');
  return { route, param, search };
}

export function useRouter() {
  const [state, setState] = React.useState(parseHash());

  React.useEffect(() => {
    const onHashChange = () => setState(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = React.useCallback((route, param, query) => {
    let hash = `#/${route}`;
    if (param !== undefined && param !== null) hash += `/${param}`;
    if (query) hash += `?${new URLSearchParams(query).toString()}`;
    location.hash = hash;
  }, []);

  return { ...state, navigate };
}
