// Wraps the 3D Stage with its on-screen extras: caption, heat badge, progress dots, pause overlay.
import { heatBadge } from './common.js';
import { ACTIONS } from '../scene/actions.js';

export async function createStageBox() {
  const box = document.createElement('div');
  box.className = 'stage-box';
  box.innerHTML = `
    <div class="stage-top"><span class="heat-badge" hidden></span><span class="substeps"></span></div>
    <div class="stage-caption"><span class="label" aria-live="polite"></span></div>
    <div class="stage-paused"><span>Paused · tap to play</span></div>`;
  const ui = {
    box,
    stage: null,
    label: box.querySelector('.label'),
    heat: box.querySelector('.heat-badge'),
    dots: box.querySelector('.substeps'),
    visible: [],
    setHeat(text) {
      if (!text) { ui.heat.hidden = true; return; }
      ui.heat.hidden = false;
      ui.heat.innerHTML = heatBadge(text);
    },
    play(seq) {
      if (!ui.stage) return;
      const list = (seq || []).map((x) => (typeof x === 'string' ? { a: x } : x));
      ui.visible = list.map((x, i) => ((x.dur ?? ACTIONS[x.a]?.dur ?? 1) > 0 ? i : -1)).filter((i) => i >= 0);
      ui.dots.innerHTML = ui.visible.length > 1 ? ui.visible.map(() => '<i></i>').join('') : '';
      ui.stage.play(list);
      ui.stage.resume();
      box.classList.remove('is-paused');
    },
    toggle() {
      if (!ui.stage) return true;
      const on = ui.stage.toggle();
      box.classList.toggle('is-paused', !on);
      return on;
    },
    get playing() { return ui.stage ? ui.stage.playing : false; },
  };
  try {
    const { Stage } = await import('../scene/stage.js');
    ui.stage = new Stage(box);
    ui.stage.on('label', (text, idx) => {
      ui.label.textContent = text || '';
      const k = ui.visible.indexOf(idx);
      [...ui.dots.children].forEach((d, i) => d.classList.toggle('on', i === k));
    });
  } catch (e) {
    console.error(e);
    box.insertAdjacentHTML('beforeend', '<div class="stage-fallback">The 3D view needs WebGL, which this browser doesn’t seem to support. The written steps below have everything you need.</div>');
  }
  return ui;
}
