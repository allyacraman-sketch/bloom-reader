import { html, React } from '../html.js';
import { Icon } from '../icons.js';

export function ProgressBar({ percent = 0, className = '', height = 'h-2.5' }) {
  return html`
    <div class=${`progress-track ${height} w-full ${className}`}>
      <div class=${`progress-fill ${height}`} style=${{ width: `${percent}%` }} />
    </div>
  `;
}

export function StatCard({ icon, label, value, sub, accent = 'text-bloom' }) {
  return html`
    <div class="glass rounded-3xl p-5 card-hover animate-fadeUp">
      <div class=${`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 bg-white/10 ${accent}`}>
        <${Icon} name=${icon} size=${18} />
      </div>
      <div class="text-2xl font-serif-title font-semibold">${value}</div>
      <div class="text-xs uppercase tracking-wider opacity-60 mt-1">${label}</div>
      ${sub ? html`<div class="text-[11px] opacity-50 mt-1">${sub}</div>` : null}
    </div>
  `;
}

export function EmptyState({ icon = 'sparkle', title, subtitle, action }) {
  return html`
    <div class="glass rounded-4xl p-12 flex flex-col items-center text-center gap-3 animate-fadeUp">
      <div class="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-bloom animate-float">
        <${Icon} name=${icon} size=${28} />
      </div>
      <h3 class="font-serif-title text-xl">${title}</h3>
      ${subtitle ? html`<p class="opacity-60 text-sm max-w-sm">${subtitle}</p>` : null}
      ${action || null}
    </div>
  `;
}

export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return html`
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4" onClick=${onClose}>
      <div class="absolute inset-0 bg-ocean-dark/60 backdrop-blur-sm" />
      <div
        class=${`relative glass-strong rounded-4xl p-6 md:p-8 w-full ${wide ? 'max-w-3xl' : 'max-w-md'} max-h-[88vh] overflow-y-auto animate-popIn`}
        onClick=${(e) => e.stopPropagation()}
      >
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-serif-title text-xl">${title}</h3>
          <button onClick=${onClose} class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition"><${Icon} name="x" size=${16} /></button>
        </div>
        ${children}
      </div>
    </div>
  `;
}

export function Pill({ active, onClick, children }) {
  return html`
    <button onClick=${onClick}
      class=${`px-4 py-1.5 rounded-full text-xs font-medium transition whitespace-nowrap border ${active ? 'bg-bloom text-ocean border-bloom shadow-gold' : 'border-white/15 opacity-70 hover:opacity-100 hover:border-white/30'}`}>
      ${children}
    </button>
  `;
}

export function IconButton({ name, onClick, active, title, size = 18, className = '' }) {
  return html`
    <button title=${title} onClick=${onClick}
      class=${`w-10 h-10 rounded-2xl flex items-center justify-center transition ${active ? 'bg-bloom text-ocean' : 'bg-white/5 hover:bg-white/10'} ${className}`}>
      <${Icon} name=${name} size=${size} />
    </button>
  `;
}

export function Stars({ value = 0, onChange, size = 18 }) {
  return html`
    <div class="flex gap-1">
      ${[1, 2, 3, 4, 5].map((n) => html`
        <button key=${n} onClick=${() => onChange && onChange(n)} class=${`transition ${n <= value ? 'text-bloom' : 'opacity-30'}`}>
          <${Icon} name="starFill" size=${size} fill=${n <= value} />
        </button>
      `)}
    </div>
  `;
}
