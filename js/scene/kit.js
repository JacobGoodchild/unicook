// Reusable moving parts: food inside a vessel, steam, bubbles, falling bits, pouring streams.
import * as THREE from '../vendor/three.js';
import { mat, COLORS } from './props.js';
import { clamp, lerp, TAU, rng, ease } from './anim.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

/** What each ingredient looks like once it is chopped. */
export const ITEMS = {
  onion: { color: COLORS.onion, size: 0.13 },
  carrot: { color: COLORS.carrot, size: 0.12 },
  celery: { color: COLORS.celery, size: 0.12 },
  mushroom: { color: COLORS.mushroom, size: 0.15 },
  courgette: { color: COLORS.courgette, size: 0.15 },
  pepper: { color: COLORS.pepper, size: 0.14 },
  garlic: { color: COLORS.garlic, size: 0.07 },
  mince: { color: COLORS.minceRaw, size: 0.2, shape: 'blob' },
  browned: { color: COLORS.minceBrown, size: 0.2, shape: 'blob' },
  herbs: { color: COLORS.herb, size: 0.04 },
  chicken: { color: COLORS.chicken, size: 0.8, shape: 'thigh' },
  potato: { color: '#EBD9A6', size: 0.34 },
  rice: { color: COLORS.rice, size: 0.12, shape: 'grain' },
  peas: { color: '#7DB04B', size: 0.1, shape: 'blob' },
  egg: { color: COLORS.eggCooked, size: 0.16, shape: 'blob' },
  springonion: { color: '#8DBE5A', size: 0.08 },
  springwhite: { color: '#EDEFD8', size: 0.08 },
  lentil: { color: COLORS.lentil, size: 0.07, shape: 'blob' },
  spinach: { color: '#3F7A35', size: 0.22, shape: 'leaf' },
  tomato: { color: COLORS.tomato, size: 0.16 },
  beans: { color: '#8A3B2B', size: 0.12, shape: 'blob' },
  cheese: { color: COLORS.parmesan, size: 0.06 },
  ham: { color: '#E59A9A', size: 0.14 },
  sweetcorn: { color: '#F2CC3A', size: 0.08, shape: 'blob' },
  redonion: { color: '#C98AA8', size: 0.3 },
  ginger: { color: '#EED9A4', size: 0.06 },
  spices: { color: '#D9A441', size: 0.05 },
};

const geoms = {};
function geom(shape) {
  if (!geoms[shape]) {
    if (shape === 'blob') geoms[shape] = new THREE.IcosahedronGeometry(0.6, 0);
    else if (shape === 'grain') { geoms[shape] = new THREE.CapsuleGeometry(0.3, 0.9, 2, 6); geoms[shape].rotateZ(Math.PI / 2); }
    else if (shape === 'thigh') { geoms[shape] = new THREE.SphereGeometry(0.6, 14, 10); geoms[shape].scale(1.3, 0.55, 1); }
    else if (shape === 'leaf') { geoms[shape] = new THREE.CircleGeometry(0.6, 7); geoms[shape].rotateX(-Math.PI / 2); }
    else geoms[shape] = new THREE.BoxGeometry(1, 1, 1);
  }
  return geoms[shape];
}

/**
 * Pieces of food (and optional liquid) inside a vessel.
 * All motion is driven by update(time), so it replays identically every loop.
 */
export class Contents {
  constructor(vessel, seed = 7) {
    this.vessel = vessel;
    this.ud = vessel.userData;
    this.pieces = [];
    this.meshes = {};
    this.rand = rng(seed);
    this.liquid = { level: 0, color: new THREE.Color(COLORS.sauce), opacity: 1 };
    this.angle = 0; // stirring rotation
    this.spinSpeed = 0;
    this.layerJitter = 1;
    const r = this.ud.radius;
    const liqGeo = this.ud.rect
      ? new THREE.BoxGeometry(this.ud.rect[0], 0.02, this.ud.rect[1])
      : new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.02, 40);
    this.liqMesh = new THREE.Mesh(liqGeo, new THREE.MeshStandardMaterial({ color: COLORS.sauce, roughness: 0.35, transparent: true }));
    this.liqMesh.visible = false;
    this.liqMesh.receiveShadow = true;
    vessel.add(this.liqMesh);
    // bubbles live on the liquid surface
    this.bubbleRate = 0;
    this.bubbleSize = 0.08;
    this.bubbleColor = null;
    this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6, 0, TAU, 0, Math.PI / 2), mat('#ffffff', { roughness: 0.2, transparent: true, opacity: 0.75 }), 40);
    this.bubbles.count = 0;
    this.bubbles.frustumCulled = false;
    vessel.add(this.bubbles);
    this.bubbleList = [];
    this.lastBubble = 0;
    this.fond = null;
  }

  mesh(shape) {
    if (!this.meshes[shape]) {
      const m = new THREE.InstancedMesh(geom(shape), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 700);
      m.count = 0;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.vessel.add(m);
      this.meshes[shape] = m;
    }
    return this.meshes[shape];
  }

  /**
   * Add pieces. opts: { item, n, from:[x,y,z] (vessel-local), t0, dur, spread, tag, color, size, clump }
   */
  add(opts) {
    const def = ITEMS[opts.item] || { color: opts.color || '#ccc', size: opts.size || 0.12 };
    const n = opts.n ?? 40;
    const r = this.ud.radius * (opts.spread ?? 0.88);
    const rand = this.rand;
    const shape = opts.shape || def.shape || 'cube';
    for (let i = 0; i < n; i++) {
      let px, pz;
      if (this.ud.rect) {
        px = (rand() - 0.5) * this.ud.rect[0] * 0.85;
        pz = (rand() - 0.5) * this.ud.rect[1] * 0.85;
      } else {
        const a = rand() * TAU;
        const d = Math.sqrt(rand()) * r;
        px = Math.cos(a) * d; pz = Math.sin(a) * d;
      }
      if (opts.at) { px = opts.at[0] + (rand() - 0.5) * (opts.clump ?? 0.6); pz = opts.at[1] + (rand() - 0.5) * (opts.clump ?? 0.6); }
      const size = (opts.size || def.size) * (0.75 + rand() * 0.5);
      this.pieces.push({
        r: Math.hypot(px, pz), a: Math.atan2(pz, px), size,
        h: rand(), // stacking height jitter
        rot: [rand() * TAU, rand() * TAU, rand() * TAU],
        base: new THREE.Color(opts.color || def.color),
        tint: null, tintAmt: 0,
        tag: opts.tag || opts.item,
        shape,
        from: opts.from || null,
        t0: (opts.t0 ?? 0) + (i / n) * (opts.dur ?? 0.6),
        fall: 0.45,
        alive: true,
        flat: shape === 'leaf',
      });
    }
  }

  /** Set a colour shift on pieces with a tag. amt 0..1. */
  tint(tag, color, amt) {
    _c.set(color);
    for (const p of this.pieces) if (p.tag === tag) { p.tint = p.tint || new THREE.Color(); p.tint.copy(_c); p.tintAmt = amt; }
  }

  /** Remove (hide) a fraction of pieces with a tag. */
  take(tag, frac) {
    const list = this.pieces.filter((p) => p.tag === tag);
    const k = Math.floor(list.length * frac);
    list.forEach((p, i) => { p.alive = i >= k; });
  }

  retag(from, to) { for (const p of this.pieces) if (p.tag === from) p.tag = to; }

  setLiquid(level, color, opacity = 1) {
    this.liquid.level = level;
    if (color) this.liquid.color.set(color);
    this.liquid.opacity = opacity;
  }

  /** Brown "fond" patches stuck to the pan base. */
  setFond(amount) {
    if (!this.fond) {
      this.fond = new THREE.Group();
      const rand = rng(31);
      for (let i = 0; i < 14; i++) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.12 + rand() * 0.18, 10), new THREE.MeshStandardMaterial({ color: '#5A3216', transparent: true, roughness: 0.8 }));
        s.rotation.x = -Math.PI / 2;
        const a = rand() * TAU, d = Math.sqrt(rand()) * this.ud.radius * 0.85;
        s.position.set(Math.cos(a) * d, this.ud.floor + 0.012, Math.sin(a) * d);
        this.fond.add(s);
      }
      this.vessel.add(this.fond);
    }
    this.fond.children.forEach((s) => { s.material.opacity = amount; });
    this.fond.visible = amount > 0.01;
  }

  update(time, dt) {
    this.angle += this.spinSpeed * dt;
    const ud = this.ud;
    const level = this.liquid.level;
    const counts = {};
    for (const k in this.meshes) counts[k] = 0;
    const alive = this.pieces.filter((p) => p.alive);
    // piles: pieces stack a little when there are many
    const area = ud.rect ? ud.rect[0] * ud.rect[1] : Math.PI * ud.radius * ud.radius;
    const density = alive.length / (area * 45);
    for (const p of alive) {
      const m = this.mesh(p.shape);
      const i = counts[p.shape]++;
      if (i >= 700) continue;
      const a = p.a + (ud.rect ? 0 : this.angle * (0.6 + 0.4 * (1 - p.r / (ud.radius || 1))));
      let x = ud.rect ? p.r * Math.cos(p.a) : p.r * Math.cos(a);
      let z = ud.rect ? p.r * Math.sin(p.a) : p.r * Math.sin(a);
      let y = ud.floor + p.size * 0.5 + p.h * Math.min(0.45, density * 0.5);
      if (level > 0.02) y = Math.max(y, ud.floor + level - p.size * 0.25 + p.h * 0.05);
      let sc = 1;
      if (p.from && time < p.t0 + p.fall) {
        const t = clamp((time - p.t0) / p.fall);
        if (time < p.t0) { sc = 0; }
        const e = ease.in(t);
        x = lerp(p.from[0], x, t);
        z = lerp(p.from[2], z, t);
        y = lerp(p.from[1], y, e) + Math.sin(t * Math.PI) * 0.15;
      }
      _c.copy(p.base);
      if (p.tint) _c.lerp(p.tint, p.tintAmt);
      m.setColorAt(i, _c);
      _e.set(p.flat ? 0 : p.rot[0], p.rot[1] + a, p.flat ? 0 : p.rot[2]);
      _q.setFromEuler(_e);
      _s.set(p.size * sc, p.size * sc * (p.shape === 'blob' ? 0.8 : 1), p.size * sc);
      _m.compose(_v.set(x, y, z), _q, _s);
      m.setMatrixAt(i, _m);
    }
    for (const k in this.meshes) {
      const m = this.meshes[k];
      m.count = Math.min(counts[k], 700);
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    // liquid
    this.liqMesh.visible = level > 0.005;
    if (this.liqMesh.visible) {
      this.liqMesh.position.y = ud.floor + level;
      this.liqMesh.material.color.copy(this.liquid.color);
      this.liqMesh.material.opacity = this.liquid.opacity;
      const s = ud.rect ? 1 : (ud.type === 'frypan' ? 0.92 + level * 0.25 : 1);
      this.liqMesh.scale.set(s, 1, s);
    }
    // bubbles
    if (this.bubbleRate > 0 && level > 0.01 && time - this.lastBubble > 1 / this.bubbleRate) {
      this.lastBubble = time;
      const [bx, bz] = [(this.rand() - 0.5) * 2, (this.rand() - 0.5) * 2];
      const rr = ud.radius * 0.85;
      if (bx * bx + bz * bz < 1) this.bubbleList.push({ x: bx * rr, z: bz * rr, t0: time, life: 0.5 + this.rand() * 0.6, s: this.bubbleSize * (0.6 + this.rand() * 0.8) });
    }
    this.bubbleList = this.bubbleList.filter((b) => time - b.t0 < b.life && time >= b.t0);
    let bi = 0;
    for (const b of this.bubbleList) {
      if (bi >= 40) break;
      const t = (time - b.t0) / b.life;
      const s = b.s * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) * (t > 0.85 ? (1 - t) / 0.15 : 1);
      _m.compose(_v.set(b.x, ud.floor + level, b.z), _q.identity(), _s.set(s, s * 0.8, s));
      this.bubbles.setMatrixAt(bi++, _m);
    }
    this.bubbles.count = bi;
    this.bubbles.instanceMatrix.needsUpdate = true;
    if (this.bubbleColor) this.bubbles.material.color.set(this.bubbleColor);
  }
}

let _soft;
function softTexture() {
  if (_soft) return _soft;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  _soft = new THREE.CanvasTexture(c);
  return _soft;
}

/** Soft steam puffs rising out of a spot (world space). */
export class Steam {
  constructor(parent, max = 24) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.items = [];
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    const tex = softTexture();
    for (let i = 0; i < max; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', map: tex, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      this.group.add(m);
      this.items.push({ m, t0: -10, life: 1, x: 0, z: 0, dx: 0, dz: 0 });
    }
    this.rand = rng(99);
    this.last = 0;
    this.sources = [];
  }
  /** rate per second, spread radius, strength (opacity) */
  emit(origin, rate, spread = 1, strength = 0.5) {
    this.sources = [{ origin, rate, spread, strength }];
  }
  stop() { this.sources = []; }
  update(time) {
    for (const s of this.sources) {
      if (s.rate > 0 && time - this.last > 1 / s.rate) {
        this.last = time;
        const it = this.items.find((x) => time - x.t0 > x.life);
        if (it) {
          const a = this.rand() * TAU, d = Math.sqrt(this.rand()) * s.spread;
          Object.assign(it, { t0: time, life: 1.6 + this.rand(), x: s.origin[0] + Math.cos(a) * d, y: s.origin[1], z: s.origin[2] + Math.sin(a) * d, dx: (this.rand() - 0.5) * 0.4, dz: (this.rand() - 0.5) * 0.4 - 0.2, str: s.strength, size: 0.25 + this.rand() * 0.25 });
        }
      }
    }
    for (const it of this.items) {
      const t = (time - it.t0) / it.life;
      if (t < 0 || t > 1) { it.m.visible = false; continue; }
      it.m.visible = true;
      it.m.position.set(it.x + it.dx * t, it.y + t * 2.2, it.z + it.dz * t);
      const s = it.size * (1 + t * 2.2);
      it.m.scale.set(s, 1, s);
      it.m.material.opacity = it.str * Math.sin(t * Math.PI) * 0.7;
    }
  }
}

/** Little bits that fall from a point (salt, herbs, cheese, flour). World space. */
export class Sprinkles {
  constructor(parent) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 160);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    parent.add(this.mesh);
    this.list = [];
    this.rand = rng(5);
  }
  /** Burst of n bits from `from` landing around `to` (world), starting at time t0 over dur. */
  burst(from, to, { n = 30, t0 = 0, dur = 0.6, color = '#fff', size = 0.05, spread = 0.5, fall = 0.5 } = {}) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const a = this.rand() * TAU, d = Math.sqrt(this.rand()) * spread;
      this.list.push({ from: from.slice(), to: [to[0] + Math.cos(a) * d, to[1], to[2] + Math.sin(a) * d], t0: t0 + (i / n) * dur, fall, c, size: size * (0.6 + this.rand() * 0.8), rot: this.rand() * TAU });
    }
  }
  clear() { this.list = []; }
  update(time) {
    let i = 0;
    for (const b of this.list) {
      if (time < b.t0 || i >= 160) continue;
      const t = clamp((time - b.t0) / b.fall);
      const x = lerp(b.from[0], b.to[0], t), z = lerp(b.from[2], b.to[2], t);
      const y = lerp(b.from[1], b.to[1], t * t);
      const fade = time > b.t0 + b.fall + 1.2 ? 0 : 1;
      _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(b.rot, b.rot * 2, 0)), _s.set(b.size * fade, b.size * fade * 0.6, b.size * fade));
      this.mesh.setMatrixAt(i, _m);
      this.mesh.setColorAt(i, b.c);
      i++;
    }
    this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** A pouring stream between two world points. */
export class Stream {
  constructor(parent) {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    geo.translate(0, -0.5, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.3, transparent: true, opacity: 0.92 }));
    this.mesh.visible = false;
    parent.add(this.mesh);
  }
  set(from, to, width, color, amount = 1) {
    if (amount <= 0.01) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    this.mesh.material.color.set(color);
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const len = a.distanceTo(b) * amount;
    this.mesh.position.copy(a);
    this.mesh.scale.set(width, len, width);
    const dir = b.clone().sub(a).normalize();
    this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  }
  hide() { this.mesh.visible = false; }
}
