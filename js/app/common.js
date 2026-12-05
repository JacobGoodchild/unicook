// Shared helpers for every page: header/footer, rich text, storage, icons, screen wake lock.
import { techniqueById } from '../data/techniques.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Tiny markup: [[technique-id]] or [[technique-id|link text]], **bold**, *italic*. */
export function rich(text) {
  let s = esc(text);
  s = s.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (m, id, label) => {
    const t = techniqueById[id];
    const txt = label || (t ? t.title.toLowerCase() : id);
    if (!t) { console.warn('Unknown technique', id); return txt; }
    return `<a href="technique.html?t=${id}" class="tlink">${txt}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('unicook.' + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('unicook.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

export function progress(id) {
  const all = store.get('progress', {});
  return all[id] || { cooked: 0, known: false };
}
export function setProgress(id, p) {
  const all = store.get('progress', {});
  all[id] = p;
  store.set('progress', all);
}

export function header(current = '') {
  return `
  <header class="site-header">
    <a class="wordmark" href="./"><span class="dot" aria-hidden="true"></span>unicook</a>
    <nav class="site-nav" aria-label="Main">
      <a href="./#dishes" ${current === 'dishes' ? 'aria-current="page"' : ''}>Dishes</a>
      <a href="techniques.html" ${current === 'techniques' ? 'aria-current="page"' : ''}>Techniques</a>
    </nav>
  </header>`;
}

export function footer() {
  return `<footer class="site-footer">unicook · a small cookbook for learning a handful of dishes by heart. Recipes are a starting point: taste as you go.</footer>`;
}

export const ICONS = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14.5 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 6l6 6-6 6"/></svg>',
  timer: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9.5v4l2.5 2M10 2.5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  flame: '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 0c.6 2.4 4.8 4.4 4.8 8.2A4.8 4.8 0 0 1 1.2 8.2C1.2 6 2.6 4.8 3.4 3.8c.2 1.3.7 2.2 1.6 2.6C5 4.4 5.2 2 6 0z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M14.5 6l-6 6 6 6"/></svg>',
};

/** Keep the phone screen awake while cooking (where supported). */
let lock = null;
let wantLock = false;
export async function keepAwake() {
  wantLock = true;
  if (!('wakeLock' in navigator) || lock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* not allowed right now */ }
}
document.addEventListener('visibilitychange', () => {
  if (wantLock && document.visibilityState === 'visible') keepAwake();
});

const HEAT_LEVELS = { low: 1, 'medium-low': 2, medium: 3, 'medium-high': 4, high: 5 };
/** "medium-high" -> 4 (out of 5). Uses the first heat mentioned. */
export function heatLevel(text) {
  if (!text) return 0;
  const m = text.toLowerCase().match(/medium-high|medium-low|medium|high|low/);
  return m ? HEAT_LEVELS[m[0]] : 0;
}
export function heatBadge(text) {
  const n = heatLevel(text);
  const flames = Array.from({ length: 5 }, (_, i) => ICONS.flame.replace('<svg', `<svg class="${i < n ? 'on' : ''}"`)).join('');
  return `<span class="flames">${flames}</span><span>${esc(heatText(text))}</span>`;
}

export function heatText(text) {
  const t = text.charAt(0).toUpperCase() + text.slice(1);
  if (/^oven/i.test(text)) return t;
  if (/^off/i.test(text)) return 'Heat off';
  return `${t} heat`;
}

export function fmtMins(m) {
  if (m >= 60) {
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} hr ${r} min` : `${h} hr`;
  }
  return `${m} min`;
}
