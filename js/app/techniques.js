import { TECHNIQUES } from '../data/techniques.js';
import { DISHES } from '../data/dishes.js';
import { $, esc, header, footer } from './common.js';

document.title = 'Techniques · unicook';

const usedIn = (id) => DISHES.filter((d) => (d.teaches || []).includes(id) || d.steps.some((s) => (s.techniques || []).includes(id)));

$('#app').innerHTML = `
${header('techniques')}
<main class="wrap">
  <section class="home-hero">
    <div class="kicker">Techniques</div>
    <h1>The skills behind every dish</h1>
    <p class="lede">Recipes change; techniques don’t. Learn these once and they carry over to almost anything you cook. Each one has a short 3D demo.</p>
  </section>
  <div class="tech-grid">
    ${TECHNIQUES.map((t) => {
      const u = usedIn(t.id);
      return `<a class="tech-card" href="technique.html?t=${t.id}"><h3>${esc(t.title)}</h3><p>${esc(t.short)}</p>${u.length ? `<p style="margin-top:8px;font-size:.8rem">Used in: ${u.map((d) => esc(d.short || d.title)).join(', ')}</p>` : ''}</a>`;
    }).join('')}
  </div>
</main>
${footer()}`;
