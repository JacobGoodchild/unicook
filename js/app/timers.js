// Kitchen timers: several can run at once, they survive a page reload,
// and they beep, vibrate and (if allowed) show a notification when done.
import { esc, ICONS, store } from './common.js';

let timers = store.get('timers', []);
let tray;
let audio;
let tick;
const listeners = new Set();

export function onTimersChange(fn) { listeners.add(fn); }

function save() {
  store.set('timers', timers);
  listeners.forEach((f) => f(timers));
}

function ensureTray() {
  if (tray) return tray;
  tray = document.createElement('div');
  tray.className = 'timer-tray';
  tray.setAttribute('role', 'region');
  tray.setAttribute('aria-label', 'Timers');
  tray.setAttribute('aria-live', 'polite');
  document.body.appendChild(tray);
  tray.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const id = b.closest('[data-id]').dataset.id;
    const t = timers.find((x) => x.id === id);
    if (!t) return;
    const act = b.dataset.act;
    if (act === 'remove') timers = timers.filter((x) => x.id !== id);
    if (act === 'pause') {
      if (t.paused) { t.end = Date.now() + t.left; t.paused = false; } else { t.left = Math.max(0, t.end - Date.now()); t.paused = true; }
    }
    if (act === 'more') { t.end = Date.now() + 60_000; t.done = false; t.paused = false; t.acked = false; }
    save();
    render();
  });
  return tray;
}

function unlockAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* no audio */ }
}

function beep() {
  if (!audio) return;
  const now = audio.currentTime;
  for (let i = 0; i < 3; i++) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, now + i * 0.22);
    g.gain.exponentialRampToValueAtTime(0.35, now + i * 0.22 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.18);
    o.connect(g).connect(audio.destination);
    o.start(now + i * 0.22);
    o.stop(now + i * 0.22 + 0.2);
  }
}

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

function ring(frac) {
  const r = 9, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="3"/><circle cx="11" cy="11" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}" transform="rotate(-90 11 11)" stroke-linecap="round"/></svg>`;
}

let lastKey = '';
function render() {
  ensureTray();
  const now = Date.now();
  const key = timers.map((t) => `${t.id}:${t.done}:${t.paused}`).join('|');
  if (key === lastKey) {
    // same timers in the same states: only update the numbers, so buttons stay put under a finger
    for (const t of timers) {
      const el = tray.querySelector(`[data-id="${t.id}"]`);
      if (!el || t.done) continue;
      const left = t.paused ? t.left : t.end - now;
      el.querySelector('.t').textContent = fmt(left);
      const c = el.querySelectorAll('.ring circle')[1];
      if (c) c.setAttribute('stroke-dashoffset', 2 * Math.PI * 9 * (1 - Math.max(0, Math.min(1, left / t.total))));
    }
  } else {
    lastKey = key;
    tray.innerHTML = timers.map((t) => {
    const left = t.paused ? t.left : t.end - now;
    const frac = Math.max(0, Math.min(1, left / t.total));
    if (t.done) {
      return `<div class="timer-chip done" data-id="${t.id}" role="alert">
        <span class="l"><b>${esc(t.label)}</b> · ${esc(t.doneText || 'done!')}</span>
        <button data-act="more" aria-label="One more minute">+1</button>
        <button data-act="remove" aria-label="Dismiss timer">${ICONS.check}</button></div>`;
    }
    return `<div class="timer-chip ${t.paused ? 'paused' : ''}" data-id="${t.id}" style="color:var(--accent)">
      ${ring(frac)}<span class="l" style="color:var(--ink-2)">${esc(t.label)}</span>
      <span class="t" style="color:var(--ink)">${fmt(left)}</span>
      <button data-act="pause" aria-label="${t.paused ? 'Resume' : 'Pause'} timer" style="color:var(--ink)">${t.paused ? ICONS.play : ICONS.pause}</button>
      <button data-act="remove" aria-label="Cancel timer" style="color:var(--ink)">${ICONS.close}</button></div>`;
    }).join('');
  }
  const running = timers.filter((t) => !t.done && !t.paused);
  const done = timers.filter((t) => t.done);
  if (done.length) document.title = `⏰ ${done[0].label} · done`;
  else if (running.length) document.title = `${fmt(Math.min(...running.map((t) => t.end - now)))} · ${baseTitle}`;
  else document.title = baseTitle;
}

let baseTitle = document.title;
let lastBeep = 0;

function loop() {
  const now = Date.now();
  let changed = false;
  for (const t of timers) {
    if (!t.done && !t.paused && t.end <= now) {
      t.done = true;
      changed = true;
      alertDone(t);
    }
  }
  if (changed) save();
  const ringing = timers.some((t) => t.done);
  if (ringing && now - lastBeep > 2500) {
    const oldest = Math.min(...timers.filter((t) => t.done).map((t) => t.end));
    if (now - oldest < 90_000) { lastBeep = now; beep(); navigator.vibrate?.([200, 100, 200]); }
  }
  render();
  if (!timers.length) { clearInterval(tick); tick = null; }
}

function alertDone(t) {
  beep();
  navigator.vibrate?.([300, 120, 300, 120, 300]);
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try { new Notification(`${t.label}: time’s up`, { body: t.doneText || 'Check on it.', tag: t.id }); } catch { /* some phones need a service worker */ }
  }
}

/** Start a timer. min (minutes), label, optional max for a range. */
export function startTimer({ label, min, max }) {
  unlockAudio();
  if ('Notification' in window && Notification.permission === 'default') {
    try { Notification.requestPermission(); } catch { /* ignore */ }
  }
  const total = min * 60_000;
  const id = Math.random().toString(36).slice(2, 9);
  const doneText = max && max > min ? `check it: up to ${max - min} min more if needed` : 'done!';
  timers.push({ id, label, total, end: Date.now() + total, done: false, paused: false, doneText });
  save();
  if (!tick) tick = setInterval(loop, 250);
  render();
  return id;
}

export function runningLabels() { return timers.filter((t) => !t.done).map((t) => t.label); }

export function initTimers(title) {
  baseTitle = title || document.title;
  // resume timers from a previous visit, dropping ones that finished long ago
  const now = Date.now();
  timers = timers.filter((t) => t.paused || t.end > now - 10 * 60_000);
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  if (timers.length) { tick = setInterval(loop, 250); render(); } else ensureTray();
}
