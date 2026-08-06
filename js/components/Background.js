import { html, React } from '../html.js';

const FLORAL_SVG = (color) => `
<svg width="280" height="280" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${color}" stroke-width="1.4">
    <circle cx="100" cy="100" r="14"/>
    ${Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const x = 100 + Math.cos(a) * 34;
      const y = 100 + Math.sin(a) * 34;
      return `<ellipse cx="${x}" cy="${y}" rx="20" ry="12" transform="rotate(${(a * 180) / Math.PI} ${x} ${y})"/>`;
    }).join('')}
  </g>
</svg>`;

export function BackgroundDecor({ theme = 'ocean' }) {
  const isLight = theme === 'light';
  const color = isLight ? '#0B1F3A' : '#D9F1FF';
  const particles = React.useMemo(() => Array.from({ length: 10 }).map((_, i) => ({
    id: i,
    size: 4 + Math.random() * 10,
    top: Math.random() * 100,
    left: Math.random() * 100,
    delay: Math.random() * 6,
    dur: 16 + Math.random() * 14,
  })), []);

  return html`
    <div class="floral-bg">
      <div style=${{ position: 'absolute', top: '-60px', left: '-60px' }} dangerouslySetInnerHTML=${{ __html: FLORAL_SVG(color) }} />
      <div style=${{ position: 'absolute', bottom: '-80px', right: '-40px' }} dangerouslySetInnerHTML=${{ __html: FLORAL_SVG('#FFB56B') }} />
      <div style=${{ position: 'absolute', top: '40%', right: '10%', opacity: 0.5 }} dangerouslySetInnerHTML=${{ __html: FLORAL_SVG(color) }} />
      ${particles.map((p) => html`
        <span key=${p.id} class="particle" style=${{
          width: p.size + 'px', height: p.size + 'px', top: p.top + '%', left: p.left + '%',
          animationDelay: `${p.delay}s, ${p.delay}s`, animationDuration: `${p.dur}s, 7s`,
        }} />
      `)}
    </div>
  `;
}
