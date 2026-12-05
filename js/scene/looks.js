// Surface detail drawn in code (no image files to download): wood grain, onion skin,
// the rings you see on a cut vegetable, a glossy sauce surface, and a soft "room" for metal to reflect.
// Plus a few shape helpers that make food look less like boxes.
import * as THREE from '../vendor/three.js';
import { rng, TAU } from './anim.js';

const cache = new Map();
function canvasTex(key, w, h, draw, opts = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? '' : THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

/** Light warm "room" that shiny metal reflects: bright ceiling, a window, darker floor. */
export function roomEnv() {
  const t = canvasTex('env', 256, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#FFFFFF'); grd.addColorStop(0.45, '#F2ECE2'); grd.addColorStop(0.55, '#B9AE9E'); grd.addColorStop(1, '#6E6558');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fillRect(40, 18, 46, 30); g.fillRect(150, 14, 60, 22);
    g.fillStyle = 'rgba(90,80,70,0.35)'; g.fillRect(0, 62, w, 6);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/** Chopping-board wood: long soft grain lines and a few knife scratches. */
export function woodTex() {
  return canvasTex('wood', 512, 512, (g, w, h) => {
    g.fillStyle = '#D7AF82'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 90; i++) {
      const y0 = r() * h, amp = 4 + r() * 10, f = 0.004 + r() * 0.01, ph = r() * TAU;
      g.strokeStyle = r() < 0.5 ? `rgba(160,105,60,${0.12 + r() * 0.22})` : `rgba(240,205,160,${0.15 + r() * 0.2})`;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x * f + ph) * amp);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(255,240,220,${0.15 + r() * 0.2})`;
      g.lineWidth = 0.6;
      const x = r() * w, y = r() * h, a = -0.4 + r() * 0.8, l = 20 + r() * 60;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
}

/** Fine speckle and mottling, used to break up flat colours (worktop, sauce, mince, potato). */
export function mottleTex(key = 'mottle', { base = '#ffffff', spots = ['rgba(0,0,0,0.06)'], n = 900, size = [1, 5], blobs = 0 } = {}) {
  return canvasTex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(key.length * 13 + 7);
    for (let i = 0; i < blobs; i++) {
      const x = r() * w, y = r() * h, s = 12 + r() * 40;
      const grd = g.createRadialGradient(x, y, 0, x, y, s);
      const c = spots[i % spots.length];
      grd.addColorStop(0, c); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.save(); g.translate(dx, dy); g.fillRect(x - s, y - s, s * 2, s * 2); g.restore(); }
    }
    for (let i = 0; i < n; i++) {
      g.fillStyle = spots[i % spots.length];
      const s = size[0] + r() * (size[1] - size[0]);
      g.beginPath(); g.arc(r() * w, r() * h, s / 2, 0, TAU); g.fill();
    }
  }, { repeat: true });
}

/** Sauce / soup surface: glossy mottling with tiny flecks of herb and oil. Multiplies the liquid colour. */
export function sauceTex() {
  return canvasTex('sauce', 512, 512, (g, w, h) => {
    g.fillStyle = '#E8E8E8'; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 220; i++) {
      const x = r() * w, y = r() * h, s = 10 + r() * 50;
      const grd = g.createRadialGradient(x, y, 0, x, y, s);
      const light = r() < 0.5;
      grd.addColorStop(0, light ? 'rgba(255,255,255,0.3)' : 'rgba(110,60,40,0.12)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    // oil droplets: little bright rings
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, s = 2 + r() * 6;
      g.strokeStyle = 'rgba(255,230,160,0.55)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(90,40,25,0.35)' : 'rgba(255,255,255,0.4)';
      g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 1.8, 0, TAU); g.fill();
    }
  });
}

/** Papery onion skin: stripes running from root to tip. */
export function skinTex(key, base, line, hi) {
  return canvasTex('skin-' + key, 256, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(key.length * 3 + 1);
    for (let i = 0; i < 70; i++) {
      const x = r() * w;
      g.strokeStyle = r() < 0.6 ? line : hi;
      g.globalAlpha = 0.25 + r() * 0.45;
      g.lineWidth = 0.8 + r() * 2.2;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.7, x + (r() - 0.5) * 8, h); g.stroke();
    }
    g.globalAlpha = 1;
  });
}

/** The face of a cut vegetable: rings for onions, a lighter core for carrots, seeds for courgette. */
export function cutFaceTex(kind, outer, inner) {
  return canvasTex('face-' + kind + outer, 128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = inner; g.fillRect(0, 0, w, h);
    if (kind === 'rings') {
      for (let i = 9; i >= 1; i--) {
        const rr = (i / 9) * 62;
        g.beginPath(); g.arc(cx, cy, rr, 0, TAU);
        g.fillStyle = i % 2 ? inner : 'rgba(255,255,255,0.0)'; g.fill();
        g.lineWidth = i === 9 ? 5 : 2.2; g.strokeStyle = i === 9 ? outer : 'rgba(150,120,80,0.35)';
        if (outer.startsWith('#7') || outer.startsWith('#8')) g.strokeStyle = i === 9 ? outer : 'rgba(140,40,90,0.55)';
        g.stroke();
      }
    } else if (kind === 'core') {
      g.fillStyle = outer; g.beginPath(); g.arc(cx, cy, 62, 0, TAU); g.fill();
      g.fillStyle = inner; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1;
      for (let a = 0; a < TAU; a += TAU / 16) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); g.stroke(); }
    } else if (kind === 'seeds') {
      g.fillStyle = outer; g.beginPath(); g.arc(cx, cy, 64, 0, TAU); g.fill();
      g.fillStyle = inner; g.beginPath(); g.arc(cx, cy, 57, 0, TAU); g.fill();
      g.fillStyle = 'rgba(200,210,150,0.9)';
      for (let a = 0; a < TAU; a += TAU / 9) { g.beginPath(); g.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 5, 2.5, a, 0, TAU); g.fill(); }
    } else if (kind === 'flesh') {
      g.fillStyle = outer; g.beginPath(); g.arc(cx, cy, 64, 0, TAU); g.fill();
      g.fillStyle = inner; g.beginPath(); g.arc(cx, cy, 58, 0, TAU); g.fill();
    }
  });
}

// ---------- geometry helpers ----------

/** Cheap smooth 3D noise from a few sines (good enough for lumpy food). */
export function noise3(x, y, z, seed = 0) {
  return (
    Math.sin(x * 1.7 + seed) * Math.cos(y * 2.3 + seed * 0.7) * 0.5 +
    Math.sin(y * 3.1 + z * 1.3 + seed * 1.3) * 0.3 +
    Math.cos(z * 2.9 + x * 0.9 + seed * 2.1) * 0.2
  );
}

/** Push each vertex in or out along its direction from the centre. */
export function lumpy(geo, amount = 0.15, freq = 3, seed = 0) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * freq, v.y * freq, v.z * freq, seed);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** A box with rounded edges (like a real diced vegetable), size 1. */
export function roundedCube(r = 0.18, seg = 2) {
  const s = new THREE.Shape();
  const a = 0.5 - r;
  s.moveTo(-a, -0.5 + 0); s.lineTo(a, -0.5);
  s.quadraticCurveTo(0.5, -0.5, 0.5, -a); s.lineTo(0.5, a);
  s.quadraticCurveTo(0.5, 0.5, a, 0.5); s.lineTo(-a, 0.5);
  s.quadraticCurveTo(-0.5, 0.5, -0.5, a); s.lineTo(-0.5, -a);
  s.quadraticCurveTo(-0.5, -0.5, -a, -0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1 - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: 0, bevelSegments: seg, curveSegments: 3 });
  geo.translate(0, 0, -(1 - 2 * r) / 2);
  return geo;
}

/** Paint a geometry with a colour per vertex, chosen by a function of position. */
export function paint(geo, fn) {
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(fn(v));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
