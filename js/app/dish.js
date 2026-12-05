// The dish page: recipe, servings, step-by-step 3D player, timers, fix-my-dish.
import { dishById, DISHES } from '../data/dishes.js';
import { techniqueById } from '../data/techniques.js';
import { $, $$, esc, rich, store, header, footer, ICONS, keepAwake, heatBadge, fmtMins, progress, setProgress } from './common.js';
import { startTimer, initTimers, onTimersChange } from './timers.js';
import { createStageBox } from './stage-ui.js';

const params = new URLSearchParams(location.search);
const dish = dishById[params.get('d')] || null;
const app = $('#app');

if (!dish) {
  app.innerHTML = `${header('dishes')}<main class="wrap"><h1>Dish not found</h1><p><a href="./">See all dishes</a></p></main>`;
} else {
  render(dish);
}

// ---------- quantities ----------
const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾', 0.33: '⅓', 0.67: '⅔' };
function frac(x, step = 0.25) {
  const v = Math.round(x / step) * step;
  const w = Math.floor(v + 1e-9);
  const r = Math.round((v - w) * 100) / 100;
  if (!r) return String(w || (x > 0 ? '¼' : '0'));
  return (w ? w : '') + (FR[r] || r.toString().slice(1));
}
export function formatQty(ing, factor) {
  if (ing.qty == null) return { amount: ing.text || '', unit: '' };
  const q = ing.qty * factor;
  const u = ing.unit || '';
  let amount, n;
  if (u === 'g' || u === 'ml') {
    n = q < 10 ? Math.max(1, Math.round(q)) : q < 100 ? Math.round(q / 5) * 5 : q < 1000 ? Math.round(q / 10) * 10 : Math.round(q / 50) * 50;
    if (n >= 1000) return { amount: `${+(n / 1000).toFixed(2)}`, unit: u === 'g' ? 'kg' : 'litres' };
    return { amount: String(n), unit: u };
  }
  if (u === 'tsp' || u === 'tbsp') {
    n = Math.round(q * 4) / 4;
    amount = frac(Math.max(0.25, n));
    return { amount, unit: u };
  }
  // countable things: halves are fine, quarters below 1
  n = q < 1 ? Math.max(0.25, Math.round(q * 4) / 4) : Math.round(q * 2) / 2;
  amount = frac(n, q < 1 ? 0.25 : 0.5);
  const unit = n <= 1 && ing.unit1 ? ing.unit1 : u;
  return { amount, unit };
}

function render(d) {
  const baseTitle = `${d.title} · unicook`;
  document.title = baseTitle;
  initTimers(baseTitle);
  let serves = store.get('serves.' + d.id, d.serves.base);
  const prog = progress(d.id);

  app.innerHTML = `
  ${header('dishes')}
  <main class="dish-layout" id="main">
    <div class="stage-col" aria-label="3D view of the current step"></div>
    <div class="text-col">
      <section class="dish-hero">
        <div class="kicker">${d.flagship ? 'The flagship dish' : 'Uni staple'}</div>
        <h1>${esc(d.title)}</h1>
        <p class="lede">${rich(d.blurb)}</p>
        <div class="meta-row">
          <div><b>Serves</b>${esc(d.serves.label || d.serves.base)}</div>
          <div><b>Prep</b>${esc(d.times.prep)}</div>
          <div><b>Cooking</b>${esc(d.times.cook)}</div>
          ${d.level ? `<div><b>Difficulty</b>${esc(d.level)}</div>` : ''}
        </div>
        ${d.teaches?.length ? `<div class="chips" aria-label="Techniques you'll practise">${d.teaches.map((id) => techniqueById[id] ? `<a class="chip" href="technique.html?t=${id}">${esc(techniqueById[id].tag || techniqueById[id].title)}</a>` : '').join('')}</div>` : ''}
        <div class="memory-row">
          <a class="btn primary" href="#method">Start cooking</a>
          <button class="btn toggle-btn" id="memoryBtn" aria-pressed="false" title="Hide the details and test yourself">Test yourself</button>
        </div>
      </section>

      <section class="panel" id="ingredients" aria-labelledby="ing-h">
        <h2 id="ing-h">Ingredients</h2>
        <div class="servings">
          <div class="stepper" role="group" aria-label="Number of people">
            <button type="button" id="servLess" aria-label="Fewer people">−</button>
            <output id="servOut" aria-live="polite"></output>
            <button type="button" id="servMore" aria-label="More people">+</button>
          </div>
          <span class="muted" id="servNote"></span>
        </div>
        <ul class="ingredients" id="ingList"></ul>
        <p class="ing-hint">Tick things off as you get them out.</p>
      </section>

      <section class="panel method-panel" id="method" aria-labelledby="method-h">
        <div class="method-stage"></div>
        <h2 id="method-h">Method <small>Tap a step to see it</small></h2>
        <p class="memory-note">Test yourself: try to remember each step, then tap it to check.</p>
        <ol class="steps" id="steps">
          ${d.steps.map((s, i) => stepHTML(s, i)).join('')}
        </ol>
        <div class="memory-row" style="margin-top:18px">
          <button class="btn" id="cookedBtn">${ICONS.check}<span>I cooked this</span></button>
          <button class="btn toggle-btn" id="knownBtn" aria-pressed="${prog.known}">I know it by heart</button>
        </div>
      </section>

      ${d.fix ? `
      <section class="panel" id="fix" aria-labelledby="fix-h">
        <h2 id="fix-h">Fix my dish</h2>
        <p class="fix-intro">${rich(d.fix.intro)}</p>
        <div class="fix-list">
          ${d.fix.rows.map(([a, b]) => `<div class="fix-row"><span class="if">${esc(a.charAt(0).toLowerCase() + a.slice(1))}</span><span class="do">${rich(b)}</span></div>`).join('')}
        </div>
        ${d.fix.outro ? `<p class="muted">${rich(d.fix.outro)}</p>` : ''}
        <p><a href="technique.html?t=seasoning">More on tasting and seasoning</a></p>
      </section>` : ''}

      ${(d.notes || []).length ? `
      <section class="panel note-block">
        ${d.notes.map((n) => `<h3>${esc(n.title)}</h3><p>${rich(n.text)}</p>`).join('')}
      </section>` : ''}
      ${footer()}
    </div>
  </main>
  <nav class="player" id="player" aria-label="Step controls">
    <span class="count" id="count"></span>
    <button class="nav" id="prevBtn" aria-label="Previous step">${ICONS.prev}<span>Back</span></button>
    <button class="pp" id="ppBtn" aria-label="Pause animation">${ICONS.pause}</button>
    <button class="nav" id="nextBtn" aria-label="Next step"><span>Next</span>${ICONS.next}</button>
  </nav>`;

  // ---------- servings ----------
  const servOut = $('#servOut');
  const renderIngredients = () => {
    const f = serves / d.serves.base;
    servOut.textContent = `${serves} ${serves === 1 ? 'person' : 'people'}`;
    $('#servLess').disabled = serves <= 1;
    $('#servMore').disabled = serves >= 16;
    $('#servNote').textContent = serves === d.serves.base ? (d.serves.label && d.serves.label != d.serves.base ? `As written (serves ${d.serves.label})` : 'As written') : `Scaled from ${d.serves.base}`;
    const checked = store.get('ticks.' + d.id, []);
    $('#ingList').innerHTML = d.ingredients.map((ing, i) => {
      const { amount, unit } = formatQty(ing, f);
      return `<li><label><input type="checkbox" data-i="${i}" ${checked.includes(i) ? 'checked' : ''}><span class="qty">${esc(amount)} ${esc(unit)}</span><span class="nm">${esc(ing.name)}${ing.note ? ` <span class="note">(${esc(ing.note)})</span>` : ''}</span></label></li>`;
    }).join('');
  };
  renderIngredients();
  $('#servLess').onclick = () => { serves = Math.max(1, serves - 1); store.set('serves.' + d.id, serves); renderIngredients(); };
  $('#servMore').onclick = () => { serves = Math.min(16, serves + 1); store.set('serves.' + d.id, serves); renderIngredients(); };
  $('#ingList').addEventListener('change', () => {
    store.set('ticks.' + d.id, $$('#ingList input:checked').map((x) => +x.dataset.i));
  });

  // ---------- memory mode & progress ----------
  const memBtn = $('#memoryBtn');
  memBtn.onclick = () => {
    const on = memBtn.getAttribute('aria-pressed') !== 'true';
    memBtn.setAttribute('aria-pressed', on);
    document.body.classList.toggle('memory', on);
    $$('.step').forEach((s) => s.classList.remove('revealed'));
  };
  const cookedBtn = $('#cookedBtn');
  const showCooked = () => {
    const p = progress(d.id);
    cookedBtn.querySelector('span').textContent = p.cooked ? `Cooked ${p.cooked}×  (+1)` : 'I cooked this';
  };
  showCooked();
  cookedBtn.onclick = () => { const p = progress(d.id); p.cooked++; setProgress(d.id, p); showCooked(); };
  $('#knownBtn').onclick = (e) => {
    const p = progress(d.id); p.known = !p.known; setProgress(d.id, p);
    e.currentTarget.setAttribute('aria-pressed', p.known);
  };

  // ---------- stage ----------
  let ui = null;
  let current = -1;
  const steps = $$('.step');
  const player = $('#player');
  const ppBtn = $('#ppBtn');
  const desktop = matchMedia('(min-width: 900px)');

  createStageBox().then((u) => {
    ui = u;
    const place = () => (desktop.matches ? $('.stage-col') : $('.method-stage')).appendChild(ui.box);
    place();
    desktop.addEventListener('change', place);
    ui.box.addEventListener('click', () => { if (current < 0) go(0, { scroll: false }); else togglePause(); });
    ui.stage?.on('state', setPP);
    go(0, { scroll: false, open: false, quiet: true });
  });

  const setPP = () => {
    const on = ui?.playing;
    ppBtn.innerHTML = on ? ICONS.pause : ICONS.play;
    ppBtn.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    ui?.box.classList.toggle('is-paused', !on);
  };
  function togglePause() { ui?.toggle(); setPP(); keepAwake(); }

  function go(i, { scroll = true, open = true, quiet = false } = {}) {
    i = Math.max(0, Math.min(d.steps.length - 1, i));
    const s = d.steps[i];
    steps.forEach((el, k) => {
      el.classList.toggle('active', k === i);
      el.classList.toggle('done', k < i);
      el.querySelector('.play-hint').textContent = k === i ? 'Playing in the 3D view' : 'Tap to watch';
    });
    if (open) {
      const det = steps[i].querySelector('details.why');
      if (det) det.open = true;
      if (current >= 0 && current !== i) { const prev = steps[current].querySelector('details.why'); if (prev) prev.open = false; }
    }
    current = i;
    if (ui) { ui.setHeat(s.heat); ui.play(s.scene || []); setPP(); }
    $('#count').textContent = `Step ${i + 1} of ${d.steps.length}`;
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i === d.steps.length - 1;
    if (!quiet) keepAwake();
    if (scroll) steps[i].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  $('#steps').addEventListener('click', (e) => {
    const head = e.target.closest('.step-head');
    const tbtn = e.target.closest('.timer-btn');
    if (tbtn) {
      const t = d.steps[+tbtn.dataset.s].timers[+tbtn.dataset.t];
      startTimer({ label: t.label, min: t.min, max: t.max });
      tbtn.classList.add('running');
      keepAwake();
      return;
    }
    if (!head) return;
    const el = head.closest('.step');
    const i = steps.indexOf(el);
    if (document.body.classList.contains('memory')) el.classList.toggle('revealed');
    go(i, { scroll: !desktop.matches && i !== current });
  });
  onTimersChange((list) => {
    const running = new Set(list.filter((t) => !t.done).map((t) => t.label));
    $$('.timer-btn').forEach((b) => b.classList.toggle('running', running.has(b.dataset.label)));
  });

  $('#prevBtn').onclick = () => go(current - 1);
  $('#nextBtn').onclick = () => go(current + 1);
  ppBtn.onclick = togglePause;

  // show the player bar while the method is on screen (always on wide screens)
  const io = new IntersectionObserver((es) => {
    const vis = es[0].isIntersecting || desktop.matches;
    player.classList.toggle('show', vis);
  }, { rootMargin: '0px 0px -30% 0px' });
  io.observe($('#method'));
  if (desktop.matches) player.classList.add('show');
  desktop.addEventListener('change', () => player.classList.toggle('show', desktop.matches));

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'j') { go(current + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'k') { go(current - 1); e.preventDefault(); }
    if (e.key === ' ' && !e.target.closest('button, a, summary')) { togglePause(); e.preventDefault(); }
  });
}

function stepHTML(s, i) {
  const timers = (s.timers || []).map((t, k) => `
    <button class="timer-btn" type="button" data-s="${i}" data-t="${k}" data-label="${esc(t.label)}">
      ${ICONS.timer}<span><b>${t.max ? `${t.min}–${fmtMins(t.max)}` : fmtMins(t.min)}</b><span>${esc(t.label)} · tap to start</span></span>
    </button>`).join('');
  const tips = s.tips?.length ? `<h4>Tips</h4><ul>${s.tips.map((t) => `<li>${rich(t)}</li>`).join('')}</ul>` : '';
  const techs = (s.techniques || []).filter((id) => techniqueById[id]);
  return `
  <li class="step" id="step-${i + 1}">
    <button class="step-head" type="button" aria-label="Step ${i + 1}: ${esc(s.title)}. Show in 3D">
      <span class="step-num" aria-hidden="true">${i + 1}</span>
      <span class="step-title">${esc(s.title)}<span class="play-hint">Tap to watch</span></span>
    </button>
    <div class="step-body">
      ${s.heat ? `<div class="step-heat">${esc(s.heat.charAt(0).toUpperCase() + s.heat.slice(1))} heat</div>` : ''}
      <p class="step-text">${rich(s.text)}</p>
      ${timers ? `<div class="timers">${timers}</div>` : ''}
      ${s.why || tips ? `
      <details class="why">
        <summary>Why this matters${tips ? ' &amp; tips' : ''}</summary>
        <div class="why-in">${s.why ? `<p>${rich(s.why)}</p>` : ''}${tips}</div>
      </details>` : ''}
      ${techs.length ? `<div class="chips">${techs.map((id) => `<a class="chip" href="technique.html?t=${id}">Technique: ${esc(techniqueById[id].title)}</a>`).join('')}</div>` : ''}
    </div>
  </li>`;
}
