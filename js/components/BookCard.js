import { html } from '../html.js';
import { Icon } from '../icons.js';
import { ProgressBar } from './Basics.js';
import { paletteFor } from '../utils.js';

export function Cover({ book, className = '', rounded = 'rounded-2xl' }) {
  const [c1, c2] = paletteFor(book.title || 'book');
  return html`
    <div class=${`relative overflow-hidden ${rounded} ${className} flex items-end p-3`}
      style=${{ background: `linear-gradient(160deg, ${c1}, ${c2})` }}>
      <div class="absolute inset-0 opacity-20" style=${{
        backgroundImage: 'radial-gradient(circle at 30% 20%, rgba(255,255,255,.5), transparent 40%)',
      }} />
      <span class="relative font-serif-title text-white/95 text-sm leading-tight drop-shadow">${book.title}</span>
    </div>
  `;
}

export function BookCard({ book, onOpen, onToggleFavorite, onEdit }) {
  const percent = book.percent || 0;
  return html`
    <div class="glass rounded-3xl overflow-hidden card-hover animate-fadeUp group">
      <div class="relative">
        <button onClick=${() => onOpen(book)} class="block w-full text-left">
          <${Cover} book=${book} className="w-full aspect-[3/4]" rounded="rounded-none" />
        </button>
        <button onClick=${() => onToggleFavorite(book)}
          class=${`absolute top-2.5 right-2.5 w-8 h-8 rounded-full glass flex items-center justify-center transition ${book.favorite ? 'text-bloom' : 'text-white/70 opacity-0 group-hover:opacity-100'}`}>
          <${Icon} name="heartFill" size=${14} fill=${!!book.favorite} />
        </button>
        ${book.status === 'finished' ? html`<span class="absolute top-2.5 left-2.5 text-[10px] px-2 py-1 rounded-full bg-gold text-ocean font-semibold">Finished</span>` : null}
      </div>
      <div class="p-4">
        <h4 class="font-serif-title text-base leading-tight truncate">${book.title}</h4>
        <p class="text-xs opacity-60 mt-0.5 truncate">${book.author}</p>
        ${book.kind !== 'wishlist' ? html`
          <div class="mt-3">
            <${ProgressBar} percent=${percent} />
            <div class="flex justify-between text-[11px] opacity-55 mt-1.5">
              <span>${percent}% read</span>
              <span>${book.readingMinutesTotal ? Math.round(book.readingMinutesTotal / 60 * 10) / 10 + 'h' : '—'}</span>
            </div>
          </div>
        ` : html`<span class="inline-block mt-3 text-[11px] px-2 py-1 rounded-full bg-white/10">Wishlist</span>`}
      </div>
    </div>
  `;
}
