import { DISHES } from '../data/dishes.js';
import { TECHNIQUES } from '../data/techniques.js';
import { $, esc, header, footer, progress } from './common.js';

document.title = 'unicook · learn a handful of dishes by heart';

const card = (d) => {
  const p = progress(d.id);
  const badge = p.known ? '<span class="badge known">Known by heart</span>' : p.cooked ? `<span class="badge">Cooked ${p.cooked}×</span>` : '';
  const sw = `<div class="swatch" aria-hidden="true">${(d.swatch || []).map((c) => `<i style="background:${c}"></i>`).join('')}</div>`;
  if (d.flagship) {
    return `<a class="dish-card flagship" href="dish.html?d=${d.id}">${badge}
      <div class="txt">
        <div class="kicker" style="margin:0">Start here</div>
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.blurb.split('. ')[0])}. It teaches most of the skills the other dishes use.</p>
        <div class="meta"><span>Serves ${esc(d.serves.label || d.serves.base)}</span><span>Prep ${esc(d.times.prep)}</span><span>Cook ${esc(d.times.cook)}</span></div>
      </div>
      <div class="flag-art" aria-hidden="true"></div></a>`;
  }
  return `<a class="dish-card" href="dish.html?d=${d.id}">${badge}${sw}
    <h3>${esc(d.title)}</h3>
    <p>${esc(d.card || d.blurb.split('. ')[0] + '.')}</p>
    <div class="meta"><span>Serves ${esc(d.serves.label || d.serves.base)}</span><span>${esc(d.times.total || d.times.cook)}</span></div></a>`;
};

const known = DISHES.filter((d) => progress(d.id).known).length;

$('#app').innerHTML = `
${header()}
<main class="wrap">
  <section class="home-hero">
    <div class="kicker">A cookbook you can watch</div>
    <h1>Learn a handful of good dishes, until you can cook them from memory.</h1>
    <p class="lede">Every step is acted out on a 3D kitchen bench, so you can see how it’s done, not just read about it. Prop your phone up, tap a step, and cook along.</p>
    ${known ? `<p class="muted">You know ${known} of ${DISHES.length} dish${DISHES.length > 1 ? 'es' : ''} by heart.</p>` : ''}
  </section>

  <div class="section-head" id="dishes"><h2>Dishes</h2></div>
  <div class="dish-grid-cards">${DISHES.map(card).join('')}</div>

  <div class="section-head"><h2>How to use it</h2></div>
  <div class="how">
    <div><h3>Before you start</h3><p>Read the whole recipe once and set the servings. Ingredient amounts scale automatically.</p></div>
    <div><h3>Tap a step</h3><p>It plays on a loop in the 3D view until you move on. Big Back / Next buttons sit at the bottom for a floury thumb.</p></div>
    <div><h3>Start a timer</h3><p>Steps with a time have a timer button. It beeps and buzzes when it’s done, and you can run several at once.</p></div>
    <div><h3>Learn the why</h3><p>Each step explains why it matters. Techniques link to short explainers you can reuse in any dish.</p></div>
  </div>

  <div class="section-head"><h2>Techniques</h2><a href="techniques.html">All techniques</a></div>
  <div class="tech-grid">${TECHNIQUES.map((t) => `<a class="tech-card" href="technique.html?t=${t.id}"><h3>${esc(t.title)}</h3><p>${esc(t.short)}</p></a>`).join('')}</div>
</main>
${footer()}`;
