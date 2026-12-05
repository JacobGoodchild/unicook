import { TECHNIQUES, techniqueById } from '../data/techniques.js';
import { DISHES } from '../data/dishes.js';
import { $, esc, rich, header, footer, ICONS } from './common.js';

const id = new URLSearchParams(location.search).get('t');
const t = techniqueById[id];
const app = $('#app');

if (!t) {
  app.innerHTML = `${header('techniques')}<main class="wrap"><h1>Technique not found</h1><p><a href="techniques.html">See all techniques</a></p></main>`;
} else {
  document.title = `${t.title} · unicook`;
  const i = TECHNIQUES.indexOf(t);
  const prev = TECHNIQUES[i - 1], next = TECHNIQUES[i + 1];
  const used = DISHES.filter((d) => (d.teaches || []).includes(t.id) || d.steps.some((s) => (s.techniques || []).includes(t.id)));
  app.innerHTML = `
  ${header('techniques')}
  <main class="tech-layout">
    <a class="back-link" href="techniques.html">${ICONS.back} All techniques</a>
    <section class="tech-hero">
      <div class="kicker">Technique</div>
      <h1>${esc(t.title)}</h1>
      ${t.say ? `<div class="say">Say it: ${esc(t.say)}</div>` : ''}
      <p class="lede" style="margin-top:12px">${rich(t.short)}</p>
    </section>
    ${t.demo ? `<div id="demo"></div>
      <div class="demo-controls"><button class="btn" id="demoPP">${ICONS.pause}<span>Pause</span></button><span class="muted" style="font-size:.88rem">The demo loops. Tap the scene to pause.</span></div>` : ''}
    <div class="tech-body" style="margin-top:22px">${t.body.map((p) => `<p>${rich(p)}</p>`).join('')}</div>
    ${t.points?.length ? `<div class="key-points"><h2>Remember</h2><ul>${t.points.map((p) => `<li>${rich(p)}</li>`).join('')}</ul></div>` : ''}
    ${used.length ? `<div class="used-in"><h3 style="margin-bottom:10px">Practise it in</h3><div class="chips">${used.map((d) => `<a class="chip" href="dish.html?d=${d.id}">${esc(d.title)}</a>`).join('')}</div></div>` : ''}
    <nav class="tech-nav" aria-label="More techniques">
      ${prev ? `<a class="btn" href="technique.html?t=${prev.id}">${ICONS.prev} ${esc(prev.title)}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="technique.html?t=${next.id}">${esc(next.title)} ${ICONS.next}</a>` : ''}
    </nav>
  </main>
  ${footer()}`;

  if (t.demo) {
    import('./stage-ui.js').then(async ({ createStageBox }) => {
      const ui = await createStageBox();
      ui.box.classList.add('tech-stage');
      $('#demo').appendChild(ui.box);
      ui.play(t.demo);
      const btn = $('#demoPP');
      const sync = () => { btn.innerHTML = ui.playing ? `${ICONS.pause}<span>Pause</span>` : `${ICONS.play}<span>Play</span>`; };
      btn.onclick = () => { ui.toggle(); sync(); };
      ui.box.onclick = () => { ui.toggle(); sync(); };
    });
  }
}
