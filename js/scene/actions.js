// The library of reusable animation pieces. A dish step lists these by name, e.g.
//   scene: [{ a: 'dice', item: 'onion' }, { a: 'add', v: 'pan', items: ['onion'] }, 'stir']
// Each action: { dur, focus, label, start(ctx, opts) -> update(p, seconds, dt) }.
import * as THREE from '../vendor/three.js';
import {
  mat, COLORS, makeKnife, makeSpoon, makeSpatula, makeFork, makeWhisk, makeTongs, makeGrater, makeLadle,
  makeVessel, makeLid, makeWhole, makeBottle, makeJug, makeTin, makeEgg, makeShell, makeBread, makeBayLeaf,
} from './props.js';
import { ITEMS, Contents } from './kit.js';
import { clamp, lerp, kf, seg, bump, ease, rng, TAU } from './anim.js';
import { lumpy, sauceTex } from './looks.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HS = 0.85; // hand scale
const INLINE = V(0, -0.2, -0.55);
const CROSS = V(0, -0.24, -0.72);
const _eu = new THREE.Euler(0, 0, 0, 'YXZ');

/** Work out where the wrist must be so that a point on a held tool lands on `world`. */
function wristFor(world, local, r, anchor = INLINE, mirror = false) {
  _eu.set(r[0], r[1], r[2] || 0, 'YXZ');
  const off = anchor.clone().add(local).multiplyScalar(HS);
  if (mirror) off.x = -off.x;
  off.applyEuler(_eu);
  return [world[0] - off.x, world[1] - off.y, world[2] - off.z];
}

/** Put a hand so that the tool point `local` sits at world point `at`. */
function aim(h, at, local, r, g = 0.8, th = 0.7, anchor = INLINE) {
  h.set({ p: wristFor(at, local, r, anchor, h.hand.side === 'L'), r, g, th });
}

function hold(h, obj, where = 'inline') {
  h.hand[where].add(obj);
  return obj;
}

const wpos = (obj, local = V(0, 0, 0)) => obj.localToWorld(local.clone()).toArray();

function surfaceY(v) {
  return v.group.position.y + v.ud.floor + Math.max(0.05, v.contents.liquid.level) + 0.05;
}
function center(v) { return [v.group.position.x, v.group.position.z]; }

const LIQUIDS = {
  stock: { color: COLORS.stock, by: 'jug' },
  water: { color: COLORS.water, by: 'jug' },
  milk: { color: COLORS.milk, by: 'jug' },
  tomatoes: { color: COLORS.tomato, by: 'tin' },
  passata: { color: COLORS.sauce, by: 'tin' },
  oil: { color: COLORS.oil, by: 'bottle' },
  worcestershire: { color: '#3B1F12', by: 'bottle', bottle: '#5A3A22' },
  soy: { color: '#2A160C', by: 'bottle', bottle: '#3A2A20' },
  eggs: { color: COLORS.yolk, by: 'bowl' },
  coconut: { color: '#F7F3EA', by: 'tin' },
  beans: { color: '#B0462A', by: 'tin' },
};

/** Spaghetti: a bundle of thin sticks that can stand, soften and lie down. */
function makeSpaghetti(n = 36, len = 2.6) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.022, 0.022, len, 5);
  const m = mat(COLORS.pastaRaw, { roughness: 0.5 });
  const rand = rng(12);
  const sticks = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(geo, m);
    s.castShadow = true;
    const a = rand() * TAU;
    sticks.push({ mesh: s, a, d: rand() * 0.12, lie: rand() * TAU, lieR: 0.1 + rand() * 0.45, lift: rand() * 0.06 });
    g.add(s);
  }
  g.userData.sticks = sticks;
  g.userData.len = len;
  g.userData.mat = m;
  return g;
}
/** soft: 0 = bundle standing in a fan, 1 = lying in the water. */
function poseSpaghetti(g, fan, soft, floorY = 0) {
  const len = g.userData.len;
  for (const s of g.userData.sticks) {
    const lean = lerp(0.05, 0.38, fan);
    const standing = new THREE.Euler(Math.sin(s.a) * lean, 0, -Math.cos(s.a) * lean);
    const q1 = new THREE.Quaternion().setFromEuler(standing);
    const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, s.lie, 0, 'YXZ'));
    s.mesh.quaternion.copy(q1).slerp(q2, ease.inOut(soft));
    const up = new THREE.Vector3(0, len / 2, 0).applyQuaternion(s.mesh.quaternion);
    const baseX = Math.cos(s.a) * s.d, baseZ = Math.sin(s.a) * s.d;
    const lyingX = Math.cos(s.lie + 1.3) * s.lieR, lyingZ = Math.sin(s.lie + 1.3) * s.lieR;
    const bx = lerp(baseX, lyingX, soft), bz = lerp(baseZ, lyingZ, soft);
    const sc = lerp(1, 0.5, soft);
    s.mesh.scale.y = sc;
    up.multiplyScalar(sc);
    s.mesh.position.set(bx + up.x * (1 - soft), floorY + lerp(up.y, 0.06 + s.lift, soft), bz + up.z * (1 - soft));
  }
  g.userData.mat.color.set(soft > 0.5 ? COLORS.pasta : COLORS.pastaRaw);
}

/** Cooked pasta as a tangled nest of rings. */
function makeNest(r = 0.9, n = 16, color = COLORS.pasta, seed = 4) {
  const g = new THREE.Group();
  const rand = rng(seed);
  const m = mat(color, { roughness: 0.5 });
  for (let i = 0; i < n; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * (0.35 + rand() * 0.6), 0.03, 5, 28), m);
    t.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5, rand() * TAU);
    t.position.set((rand() - 0.5) * r * 0.4, 0.05 + rand() * r * 0.25, (rand() - 0.5) * r * 0.4);
    t.castShadow = true;
    g.add(t);
  }
  return g;
}

function sauceBlob(r = 0.6, color = COLORS.sauce) {
  // a lumpy, glossy mound of ragù with flecks of mince, carrot and herb in it
  const geo = lumpy(new THREE.SphereGeometry(r, 28, 12, 0, TAU, 0, Math.PI / 2), 0.07, 6 / r, 4);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, map: sauceTex(), roughness: 0.3 }));
  m.scale.y = 0.35;
  m.castShadow = true;
  const rand = rng(17);
  const bits = [[COLORS.minceBrown, 45, 0.05], ['#7A4027', 20, 0.035], ['#E07A2E', 8, 0.035], [COLORS.herb, 6, 0.025]];
  for (const [c, n, sz] of bits) {
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU, d = Math.sqrt(rand()) * r * 0.85;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(sz * (0.7 + rand() * 0.6), 1), mat(c, { roughness: 0.6 }));
      // sit on the dome surface (remember the parent is squashed in y)
      const h = Math.sqrt(Math.max(0, r * r - d * d));
      b.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
      b.scale.y = 1.8;
      m.add(b);
    }
  }
  return m;
}

// --------------------------------------------------------------------------------------
export const ACTIONS = {};

/** Instantly set up a vessel's contents at the start of a step (no animation). */
ACTIONS.has = {
  dur: 0,
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    for (const item of o.items || []) {
      const name = typeof item === 'string' ? item : item.item;
      c.add({ item: name, n: item.n ?? o.n ?? 30, tag: item.tag, color: item.color, size: item.size });
    }
    if (o.tint) for (const [tag, col] of Object.entries(o.tint)) c.tint(tag, col, 1);
    if (o.liquid) c.setLiquid(o.liquid.level ?? 0.3, o.liquid.color ?? COLORS.sauce, o.liquid.opacity ?? 1);
    if (o.fond) c.setFond(o.fond);
    if (o.heat != null) ctx.heat(v.spot, o.heat);
    if (o.lid) ctx.state[(o.v || 'pan') + 'Lid'] = o.lid;
    if (o.pasta) {
      const nest = makeNest(v.ud.radius * 0.8, 18);
      nest.position.y = v.ud.floor + 0.05;
      v.group.add(nest);
      ctx.state[(o.v || 'pan') + 'Pasta'] = nest;
    }
    if (o.spaghetti) {
      const sp = makeSpaghetti();
      v.group.add(sp);
      poseSpaghetti(sp, 1, 1, v.ud.floor + (c.liquid.level || 0.6) - 0.1);
      ctx.state.spaghetti = sp;
    }
    if (o.bay) {
      const leaves = [];
      for (let i = 0; i < o.bay; i++) {
        const l = makeBayLeaf();
        l.rotation.y = i * 1.2 + 0.4;
        l.position.set(-0.4 + i * 0.7, v.ud.floor + c.liquid.level + 0.04, 0.2 - i * 0.4);
        v.group.add(l);
        leaves.push(l);
      }
      ctx.state.bay = leaves;
    }
    if (o.food) {
      // larger whole things sitting in/on a vessel (e.g. potatoes on a tray)
      ctx.state[(o.v || 'pan') + 'Food'] = o.food;
    }
    return () => {};
  },
};

/** Show bowls of prepared ingredients lined up: mise en place. */
ACTIONS.mise = {
  dur: 4,
  focus: 'bowls',
  label: 'Everything prepared and in its place',
  start(ctx, o) {
    const items = o.items || ['onion', 'carrot', 'celery', 'mushroom', 'courgette', 'pepper'];
    const bowls = [];
    items.forEach((it, i) => {
      const spot = ctx.spots.bowls[i % ctx.spots.bowls.length];
      const b = makeVessel('bowl');
      b.position.set(spot[0], 0, spot[1]);
      ctx.layer.add(b);
      const c = new Contents(b, 11 + i);
      const list = Array.isArray(it) ? it : [it];
      list.forEach((x) => c.add({ item: x, n: Math.round(26 / list.length) }));
      bowls.push({ b, c, spot });
    });
    const last = bowls[bowls.length - 1];
    return (p, t, dt) => {
      bowls.forEach(({ c }) => c.update(10, dt));
      // the final bowl is carried into place
      const k = ease.out(seg(p, 0.05, 0.55));
      const from = [last.spot[0] + 2.6, 1.2, last.spot[1] + 2.4];
      last.b.position.set(lerp(from[0], last.spot[0], k), lerp(from[1], 0, ease.inOut(seg(p, 0.25, 0.55))), lerp(from[2], last.spot[1], k));
      if (p < 0.7) {
        const r = [-0.35, Math.PI / 2 - 0.15, 0.4];
        aim(ctx.R, [last.b.position.x + 0.78, last.b.position.y + 0.42, last.b.position.z], V(0, 0, 0), r, 0.55, 0.6, CROSS);
      }
    };
  },
};

/** Dice / chop a vegetable on the board. */
ACTIONS.dice = {
  dur: 4.2,
  focus: 'board',
  label: (o) => o.text || `${o.fine ? 'Finely chop' : o.chunky ? 'Chop' : 'Dice'} the ${o.name || o.item}`,
  start(ctx, o) {
    const item = o.item || 'onion';
    const whole = makeWhole(item);
    const veg = whole.group;
    const [bx, bz] = ctx.spots.board;
    const top = 0.18;
    const vx = bx + 0.2, vz = bz - 0.1;
    veg.position.set(vx, top, vz);
    ctx.layer.add(veg);
    const W = whole.w;
    // a board "vessel" that holds the chopped pile
    const pileHolder = new THREE.Group();
    pileHolder.position.set(0, top, 0);
    pileHolder.userData = { radius: 1.6, floor: 0, rim: 0.2, type: 'board' };
    ctx.layer.add(pileHolder);
    const pile = new Contents(pileHolder, 3);
    const knife = hold(ctx.R, makeKnife());
    const cuts = o.fine ? 14 : o.chunky ? 4 : 9;
    const right = vx + W / 2, left = vx - W / 2 + 0.15;
    let cutsDone = 0;
    const T0 = ctx.now();
    const def = ITEMS[item] || { size: 0.12 };
    return (p, t) => {
      const work = seg(p, 0.08, 0.92);
      const k = work * cuts;
      const ci = Math.floor(k);
      const cp = k - ci; // progress within this cut
      const knifeX = lerp(right - 0.1, left, Math.min(1, (ci + Math.min(1, cp * 1.6)) / cuts));
      // veg shrinks from the right as it is cut
      const remain = clamp((knifeX - (vx - W / 2)) / W, 0.08, 1);
      veg.scale.x = remain;
      veg.position.x = vx - W / 2 + (W * remain) / 2;
      if (p > 0.93) veg.visible = false;
      // add pieces as each cut finishes
      while (cutsDone < Math.min(cuts, ci) && p < 0.95) {
        const x = lerp(right - 0.1, left, (cutsDone + 1) / cuts) + 0.18;
        pile.add({ item, n: o.fine ? 5 : o.chunky ? 3 : 8, at: [x - 0.0, vz + 0.0], clump: 0.55, t0: T0 + t, dur: 0.1, size: o.chunky ? 0.32 : def.size });
        cutsDone++;
      }
      pile.update(T0 + t + 5, 0);
      // knife: up and down per cut, rocking slightly
      const lift = p < 0.08 || p > 0.92 ? 0.9 : Math.pow(Math.abs(Math.cos(cp * Math.PI)), 1.5) * (o.fine ? 0.45 : 0.7);
      const pitch = -0.1 + Math.sin(cp * TAU) * 0.06;
      aim(ctx.R, [knifeX, top + 0.02 + lift, vz], V(0, -0.31, -1.25), [pitch, 0.12, 0.45], 0.85, 0.8);
      // guide hand: claw grip on top of the veg, just left of the knife, fingertips tucked
      const gx = Math.max(left + 0.1, knifeX - 0.45);
      if (veg.visible && remain > 0.15) aim(ctx.L, [gx, top + 0.42, vz + 0.05], V(0, -0.25, -1.0), [-0.45, -1.1, 0.25], 0.85, 0.85, V(0, 0, 0));
    };
  },
};

/** Turn on a burner. */
ACTIONS.heat = {
  dur: 1.6,
  focus: (o) => o.spot || 'FL',
  label: (o) => `Heat: ${o.text || 'medium'}`,
  start(ctx, o) {
    const spot = o.spot || 'FL';
    if (o.v) ctx.vessel(o.v, o.type, o.spot);
    const knobX = { FL: 2.4, BL: 3.25, BR: 4.1, FR: 4.95 }[spot];
    return (p) => {
      ctx.heat(spot, (o.level ?? 0.7) * ease.out(seg(p, 0.3, 0.7)));
      ctx.R.set({ p: [knobX + 0.55, 1.0, 3.25], r: [-0.4, 0.3, 0], g: lerp(0.3, 0.65, bump(p, 0.15, 0.7)), th: 0.6 });
    };
  },
};

/** Pour oil into a pan from a bottle. */
ACTIONS.oil = {
  dur: 3,
  focus: (o) => o.spot || 'FL',
  label: 'A little oil in the pan',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    if (o.heat != null) ctx.heat(v.spot, o.heat);
    const bottle = makeBottle('#8DA35A');
    ctx.layer.add(bottle);
    const [cx, cz] = center(v);
    const c = v.contents;
    const startLevel = c.liquid.level;
    return (p, t) => {
      const tilt = kf(p, [[0, 0], [0.2, 0], [0.38, 1], [0.75, 1], [0.92, 0]]);
      const pos = [cx + 0.9, 1.9 + v.ud.rim, cz + 0.6];
      bottle.position.set(pos[0] + kf(p, [[0, 1.5], [0.2, 0]]), pos[1], pos[2]);
      bottle.rotation.set(0, 0.9, 0);
      bottle.rotateX(-tilt * 1.25 + 0.15);
      bottle.updateMatrixWorld();
      const spout = wpos(bottle, bottle.userData.spout);
      ctx.R.set({ p: wpos(bottle, V(0, 0.55, 0.9)), r: [-tilt * 1.25 + 0.15, 0.9, 0], g: 0.6, th: 0.5 });
      const flow = tilt > 0.85 ? 1 : 0;
      ctx.fx.stream.set(spout, [cx + 0.4, v.group.position.y + v.ud.floor, cz + 0.2], 0.035, COLORS.oil, flow);
      if (flow) c.setLiquid(Math.max(startLevel, 0.015), startLevel > 0.05 ? null : COLORS.oil, startLevel > 0.05 ? 1 : 0.28);
      if (p >= 1) ctx.fx.stream.hide();
    };
  },
};

/** Tip a bowl of prepared ingredients into a vessel. */
ACTIONS.add = {
  dur: 3,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || `Add the ${(o.items || []).map((x) => (typeof x === 'string' ? x : x.item)).join(', ').replace(/,([^,]*)$/, ' and$1')}`,
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const bowl = makeVessel('bowl');
    ctx.layer.add(bowl);
    const bc = new Contents(bowl, 21);
    const items = (o.items || ['onion']).map((x) => (typeof x === 'string' ? { item: x } : x));
    items.forEach((x) => bc.add({ item: x.item, n: Math.round((x.n ?? o.n ?? 36) * 0.6), color: x.color, tint: x.tint }));
    if (o.tintBowl) for (const [tag, col] of Object.entries(o.tintBowl)) bc.tint(tag, col, 1);
    const [cx, cz] = center(v);
    const R = v.ud.radius;
    const home = [cx - R - 1.6, v.group.position.y, cz + 0.9];
    const over = [cx - R * 0.45, v.group.position.y + v.ud.rim + 0.55, cz + 0.15];
    let added = false;
    const T0 = ctx.now();
    return (p, t, dt) => {
      const k = ease.inOut(seg(p, 0, 0.32));
      const back = ease.inOut(seg(p, 0.78, 1));
      const x = lerp(lerp(home[0], over[0], k), home[0], back);
      const y = lerp(lerp(home[1], over[1], k), home[1], back);
      const z = lerp(lerp(home[2], over[2], k), home[2], back);
      const tip = kf(p, [[0.28, 0], [0.45, 1.2], [0.68, 1.35], [0.8, 0]]);
      bowl.position.set(x, y, z);
      bowl.rotation.set(0, 0, -tip);
      bowl.updateMatrixWorld();
      if (!added && p > 0.42) {
        added = true;
        const lip = v.group.worldToLocal(new THREE.Vector3(...wpos(bowl, V(0.6, 0.5, 0))));
        items.forEach((x, i) => v.contents.add({ item: x.item, n: x.n ?? o.n ?? 36, from: lip.toArray(), t0: T0 + t + i * 0.05, dur: 0.6, color: x.color, size: x.size, tag: x.tag || x.item, spread: o.spread }));
        if (o.tint) for (const [tag, col] of Object.entries(o.tint)) v.contents.tint(tag, col, 1);
      }
      if (added) bc.pieces.forEach((pc) => (pc.alive = false));
      bc.update(10, dt);
      // left hand grips the far-left rim; right hand steadies the front
      ctx.L.set({ p: wpos(bowl, V(-1.55, 0.75, 0.15)), r: [-0.35, -Math.PI / 2, -tip], g: 0.45, th: 0.45 });
      ctx.R.set({ p: wpos(bowl, V(0.1, 0.45, 1.45)), r: [-0.3, 0.1, -tip * 0.5], g: 0.4, th: 0.4 });
    };
  },
};

/** Brown meat: high heat, leave it alone, then break it up and turn it once. */
ACTIONS.brown = {
  dur: 6,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Leave it to brown, then break it up',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    ctx.heat(v.spot, o.heat ?? 0.85);
    const c = v.contents;
    const tag = o.tag || 'mince';
    const spat = hold(ctx.R, makeSpatula());
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const from = o.from ?? 0;
    const to = o.to ?? 0.9;
    return (p, t, dt) => {
      c.tint(tag, COLORS.minceBrown, lerp(from, to, ease.inOut(p)));
      c.setFond(lerp(from, to, p) * 0.8);
      ctx.fx.steam.emit([cx, fy + 0.3, cz], 6, v.ud.radius * 0.7, 0.4);
      // spatula comes in once to break up and turn
      const act = seg(p, 0.5, 0.85);
      const inPan = act > 0 && act < 1;
      c.spinSpeed = inPan ? Math.sin(act * TAU * 2) * 1.2 : 0;
      const sx = cx + Math.sin(act * TAU * 2) * 0.5;
      const sz = cz + Math.cos(act * TAU * 1.5) * 0.4;
      const lift = inPan ? 0.05 + bump(act * 4 % 1, 0, 1) * 0.25 : 1.4;
      aim(ctx.R, [sx, fy + lift + 0.1, sz], V(0, 0, -2.2), [-0.5, 0.55, 0], 0.8, 0.7);
      if (p >= 1) c.spinSpeed = 0;
    };
  },
};

/** Spoon something out of a vessel into a bowl to set aside. */
ACTIONS.remove = {
  dur: 3.6,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Lift out and set aside',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const tag = o.tag || 'mince';
    const [cx, cz] = center(v);
    const bowl = makeVessel('bowl');
    bowl.position.set(cx - 2.4, 0, cz + 0.6);
    ctx.layer.add(bowl);
    const bc = new Contents(bowl, 8);
    const spoon = hold(ctx.R, makeSpoon());
    const fy = v.group.position.y + v.ud.floor;
    const scoops = 3;
    let done = 0;
    const T0 = ctx.now();
    return (p, t, dt) => {
      const k = p * scoops;
      const i = Math.min(scoops - 1, Math.floor(k));
      const f = k - i;
      // in pan -> over bowl -> back
      const inPan = [cx + 0.2 * (i - 1), fy + 0.15, cz + 0.1];
      const overBowl = [bowl.position.x + 0.1, 0.9, bowl.position.z];
      const pos = kf(f, [[0, [inPan[0], inPan[1] + 0.5, inPan[2]]], [0.2, inPan], [0.35, [inPan[0], inPan[1] + 1.2, inPan[2]]], [0.7, overBowl], [0.85, overBowl], [1, [inPan[0], inPan[1] + 0.5, inPan[2]]]]);
      if (f > 0.72 && done <= i) {
        done = i + 1;
        c_take(v.contents, tag, done / scoops);
        bc.add({ item: o.item || tag, n: 12, t0: T0 + t, dur: 0.15, from: [0, 0.8, 0], color: o.color });
        if (o.tint) bc.tint(o.item || tag, o.tint, 1);
      }
      bc.update(T0 + t, dt);
      const r = [-0.55 + (f > 0.4 && f < 0.85 ? 0.25 : 0), 1.15, 0];
      aim(ctx.R, pos, V(0, 0, -2.4), r, 0.8, 0.7);
    };
  },
};
function c_take(c, tag, frac) { c.take(tag, frac); }

/** General cooking: soften, sweat, sauté. Occasional stir, gentle steam, colours slowly change. */
ACTIONS.cook = {
  dur: 5,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Cook, stirring now and then',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    if (o.heat != null) ctx.heat(v.spot, o.heat);
    const c = v.contents;
    const spoon = o.stir === 'none' ? null : hold(ctx.R, o.tool === 'spatula' ? makeSpatula() : makeSpoon());
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const windows = o.stir === 'often' ? [[0.1, 0.45], [0.55, 0.9]] : [[0.45, 0.8]];
    const tints = o.tints || {};
    const T = v.ud.radius;
    return (p, t, dt) => {
      for (const [tag, spec] of Object.entries(tints)) {
        const [col, a, b] = Array.isArray(spec) ? spec : [spec, 0, 0.6];
        c.tint(tag, col, lerp(a, b, p));
      }
      if (o.steam !== 0) ctx.fx.steam.emit([cx, fy + 0.4, cz], o.steam ?? 3, T * 0.7, o.steamStrength ?? 0.35);
      if (o.bubbles) { c.bubbleRate = o.bubbles; c.bubbleSize = 0.08; }
      if (o.evaporate) c.setLiquid(lerp(o.evaporate[0], o.evaporate[1], p), null, c.liquid.opacity);
      let stirring = false, sp = 0;
      for (const [a, b] of windows) if (p >= a && p <= b) { stirring = true; sp = seg(p, a, b); }
      c.spinSpeed = stirring ? 1.6 : 0;
      if (spoon) {
        const ang = sp * TAU * 2;
        const rr = T * 0.45;
        const near = windows.some(([a, b]) => p > a - 0.08 && p < b + 0.04);
        spoon.visible = near;
        if (near) aim(ctx.R, [cx + Math.cos(ang) * rr, fy + 0.18 + c.liquid.level, cz + Math.sin(ang) * rr * 0.8], V(0, 0, -2.4), [-0.75, 0.75, 0], 0.8, 0.7);
      }
      if (p >= 1) c.spinSpeed = 0;
    };
  },
};

/** Keep stirring. */
ACTIONS.stir = {
  dur: 3,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Stir it through',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    hold(ctx.R, o.tool === 'fork' ? makeFork() : makeSpoon());
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const R = v.ud.radius;
    const tints = o.tints || {};
    return (p, t) => {
      for (const [tag, spec] of Object.entries(tints)) {
        const [col, a, b] = Array.isArray(spec) ? spec : [spec, 0, 1];
        c.tint(tag, col, lerp(a, b, p));
      }
      if (o.liquidTo) c.liquid.color.lerp(new THREE.Color(o.liquidTo), 0.02);
      const ang = p * TAU * (o.turns ?? 3);
      c.spinSpeed = p < 0.95 ? 2.0 : 0;
      const rr = R * 0.5;
      aim(ctx.R, [cx + Math.cos(ang) * rr, fy + 0.2 + c.liquid.level * 0.8, cz + Math.sin(ang) * rr * 0.8], V(0, 0, o.tool === 'fork' ? -1.4 : -2.4), [-0.8, 0.75, 0], 0.8, 0.7);
      if (p >= 1) c.spinSpeed = 0;
    };
  },
};

/** A spoonful of something thick (tomato purée) dolloped in, then stirred and cooked. */
ACTIONS.dollop = {
  dur: 4,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Add the tomato purée and cook it out',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const spoon = hold(ctx.R, makeSpoon());
    const blob = sauceBlob(0.2, o.color || '#9E2A17');
    spoon.add(blob);
    blob.position.set(0, 0.05, -2.4);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const blobs = [];
    for (let i = 0; i < 3; i++) {
      const b = sauceBlob(0.36, o.color || '#9E2A17');
      b.position.set(cx - 0.35 + i * 0.4, fy + 0.34, cz - 0.15 + (i % 2) * 0.3);
      b.visible = false;
      ctx.layer.add(b);
      blobs.push(b);
    }
    return (p) => {
      const drop = seg(p, 0, 0.35);
      blob.visible = p < 0.3;
      blobs.forEach((b, i) => {
        b.visible = p > 0.12 * (i + 1);
        const s = 1 - ease.inOut(seg(p, 0.45, 0.95));
        b.scale.set(s, s * 0.35, s);
      });
      if (p > 0.45) c.tint(o.tintTag || 'all', o.tintTo || '#A0522D', 0);
      for (const pc of c.pieces) {
        if (o.tintTags && !o.tintTags.includes(pc.tag)) continue;
        if (!pc.tint || pc.tintAmt < 0.3 || pc.tag !== 'mince') {
          pc.tint = pc.tint || new THREE.Color(pc.base);
          if (p > 0.45) { pc.tint.lerp(new THREE.Color('#B5482A'), 0.01); pc.tintAmt = Math.max(pc.tintAmt, 0.45 * seg(p, 0.45, 1)); }
        }
      }
      c.spinSpeed = p > 0.45 && p < 0.95 ? 1.4 : 0;
      let pos;
      if (p < 0.4) pos = kf(drop, [[0, [cx + 1.2, fy + 1.3, cz + 0.8]], [0.6, [cx, fy + 0.4, cz]], [1, [cx, fy + 0.7, cz]]]);
      else { const a = seg(p, 0.45, 0.95) * TAU * 2; pos = [cx + Math.cos(a) * 0.6, fy + 0.25, cz + Math.sin(a) * 0.5]; }
      aim(ctx.R, pos, V(0, 0, -2.4), [-0.75, 0.75, 0], 0.8, 0.7);
    };
  },
};

/** Pour a liquid in from a jug, tin or bottle. The level rises and the colour blends. */
ACTIONS.pour = {
  dur: 3.2,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || `Pour in the ${o.what || 'stock'}`,
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const L = LIQUIDS[o.what] || { color: o.color || COLORS.stock, by: 'jug' };
    const by = o.by || L.by;
    const obj = by === 'tin' ? makeTin(o.label) : by === 'bottle' ? makeBottle(L.bottle || '#8DA35A') : makeJug(L.color);
    ctx.layer.add(obj);
    const [cx, cz] = center(v);
    const surface = () => v.group.position.y + v.ud.floor + c.liquid.level;
    const startLevel = c.liquid.level;
    const target = o.level ?? startLevel + 0.15;
    const startColor = c.liquid.color.clone();
    const mix = new THREE.Color(o.mix || (startLevel > 0.02 ? startColor.clone().lerp(new THREE.Color(L.color), 0.3).getStyle() : L.color));
    const R = v.ud.radius;
    const T0 = ctx.now();
    let chunks = false;
    return (p, t) => {
      const tilt = kf(p, [[0.15, 0], [0.35, 1], [0.75, 1], [0.9, 0]]);
      const flow = tilt > 0.8 ? 1 : 0;
      if (by === 'bottle') {
        obj.position.set(cx + 0.9 + kf(p, [[0, 1.5], [0.15, 0], [0.9, 0], [1, 1.5]]), 1.9 + v.ud.rim, cz + 0.6);
        obj.rotation.set(0, 0.9, 0);
        obj.rotateX(-tilt * 1.25 + 0.15);
        obj.updateMatrixWorld();
        ctx.R.set({ p: wpos(obj, V(0, 0.55, 0.9)), r: [-tilt * 1.25 + 0.15, 0.9, 0], g: 0.6, th: 0.5 });
      } else {
        const ox = cx + R * 0.55 + 0.4, oz = cz + R * 0.2 + 0.3;
        obj.position.set(ox + kf(p, [[0, 1.8], [0.15, 0], [0.9, 0], [1, 1.8]]), v.ud.rim + 0.6 + v.group.position.y, oz);
        obj.rotation.set(0, 0, tilt * 1.6);
        obj.rotation.order = 'YXZ';
        obj.rotation.y = -0.4;
        obj.updateMatrixWorld();
        ctx.R.set({ p: wpos(obj, V(0.45, 0.7, 0.55)), r: [0.1, 1.2, -tilt * 1.2], g: 0.55, th: 0.4 });
      }
      const spout = by === 'bottle' ? wpos(obj, obj.userData.spout) : wpos(obj, V(-0.5, 1.05, 0));
      ctx.fx.stream.set(spout, [cx + 0.3, surface(), cz + 0.15], by === 'bottle' ? 0.035 : by === 'tin' ? 0.12 : 0.07, L.color, flow);
      const fp = seg(p, 0.35, 0.8);
      c.setLiquid(lerp(startLevel, target, fp), null, 1);
      if (startLevel < 0.02 && fp > 0) c.liquid.color.set(L.color);
      else c.liquid.color.copy(startColor).lerp(mix, fp);
      if (o.what === 'tomatoes' && !chunks && p > 0.4) {
        chunks = true;
        v.contents.add({ item: 'tomato', n: 26, t0: T0 + t, dur: 1, from: v.group.worldToLocal(new THREE.Vector3(...spout)).toArray() });
      }
      if (p >= 0.98) ctx.fx.stream.hide();
    };
  },
};

/** Deglaze: scrape the browned bits off the bottom with a wooden spoon. */
ACTIONS.scrape = {
  dur: 4,
  focus: (o) => o.spot || 'FL',
  label: 'Scrape up the browned bits (deglazing)',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    hold(ctx.R, makeSpoon());
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const R = v.ud.radius;
    const fond0 = c.fond ? c.fond.children[0].material.opacity : 0.7;
    if (!c.fond) c.setFond(0.7);
    return (p) => {
      c.setFond(lerp(fond0, 0, ease.inOut(seg(p, 0.1, 0.9))));
      ctx.fx.steam.emit([cx, fy + 0.3, cz], p < 0.5 ? 12 : 4, R * 0.7, 0.6);
      const zig = (p * 6) % 1;
      const row = Math.floor(p * 6);
      const x = cx + lerp(-R * 0.6, R * 0.6, row % 2 ? 1 - zig : zig);
      const z = cz + lerp(-R * 0.5, R * 0.5, row / 5);
      aim(ctx.R, [x, fy + 0.08 + c.liquid.level * 0.5, z], V(0, 0, -2.4), [-0.85, 0.75, 0], 0.85, 0.7);
    };
  },
};

/** Sprinkle something in with fingers (salt, herbs, pepper, cheese). */
ACTIONS.sprinkle = {
  dur: 2.6,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || `Add the ${o.what || 'seasoning'}`,
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const [cx, cz] = center(v);
    const top = surfaceY(v);
    const colors = { salt: '#FFFFFF', pepper: '#2B2623', herbs: COLORS.herb, oregano: COLORS.herb, thyme: '#6F8A45', chilli: '#B3261E', cheese: COLORS.parmesan, sugar: '#FFFFFF', spices: '#C9822F', cumin: '#9C6B30', turmeric: '#E0A526', paprika: '#B8432A' };
    const color = o.color || colors[o.what] || '#FFFFFF';
    const T0 = ctx.now();
    let fired = false;
    const hx = cx + 0.2, hz = cz + 0.3;
    return (p, t) => {
      const h = 1.6;
      if (!fired && p > 0.25) {
        fired = true;
        const big = o.what === 'cheese' || o.what === 'herbs' || o.what === 'oregano' || o.what === 'thyme';
        ctx.fx.sprinkles.burst([hx - 0.25, top + h - 0.3, hz - 0.75], [cx, top, cz], { n: o.n ?? 40, t0: T0 + t, dur: 1.1, color, size: big ? 0.07 : 0.035, spread: v.ud.radius * 0.55, fall: 0.45 });
      }
      const rub = p > 0.25 && p < 0.7 ? Math.sin(t * 22) * 0.12 : 0;
      ctx.R.set({ p: [hx + kf(p, [[0, 1.6], [0.2, 0], [0.8, 0], [1, 1.6]]), top + h + 0.2, hz + 0.4], r: [-0.6, 0.45, 0.2], g: 0.6 + rub, th: 0.95 });
    };
  },
};

/** Place a couple of bay leaves (or similar) on top. */
ACTIONS.drop = {
  dur: 2.2,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Tuck in the bay leaves',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const [cx, cz] = center(v);
    const leaves = [];
    for (let i = 0; i < (o.n ?? 2); i++) {
      const l = makeBayLeaf();
      l.rotation.y = i * 1.2 + 0.4;
      v.group.add(l);
      leaves.push(l);
    }
    ctx.state.bay = leaves;
    return (p) => {
      leaves.forEach((l, i) => {
        const k = ease.inOut(seg(p, 0.15 + i * 0.25, 0.4 + i * 0.25));
        l.position.set(-0.4 + i * 0.7, lerp(1.6, v.ud.floor + v.contents.liquid.level + 0.04, k), 0.2 - i * 0.4);
      });
      const i = p < 0.45 ? 0 : 1;
      ctx.R.set({ p: [cx - 0.4 + i * 0.7 + 0.4, v.group.position.y + 1.9, cz + 0.2 - i * 0.4 + 1.2], r: [-0.6, 0.3, 0], g: 0.45, th: 0.9 });
    };
  },
};

/** Gentle simmer, lid ajar, small lazy bubbles. */
ACTIONS.simmer = {
  dur: 5,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Gentle simmer: small, lazy bubbles',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    ctx.heat(v.spot, o.heat ?? 0.35);
    const rolling = o.bubbles === 'rolling';
    c.bubbleRate = rolling ? 30 : 3.5;
    c.bubbleSize = rolling ? 0.14 : 0.1;
    c.bubbleColor = o.bubbleColor || null;
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    let lid = null;
    if (o.lid && o.lid !== 'off') {
      lid = makeLid(v.ud.radius + 0.15);
      ctx.layer.add(lid);
      const ajar = o.lid === 'ajar';
      lid.position.set(cx + (ajar ? 0.45 : 0), v.group.position.y + v.ud.rim + 0.06, cz + (ajar ? -0.35 : 0));
      lid.rotation.z = ajar ? -0.06 : 0;
    }
    const spoon = o.stirAt ? hold(ctx.R, makeSpoon()) : null;
    return (p, t) => {
      ctx.fx.steam.emit(lid ? [cx - v.ud.radius * 0.7, fy + 1, cz + v.ud.radius * 0.4] : [cx, fy + 0.5, cz], rolling ? 10 : lid ? 2.5 : 3, lid ? 0.4 : v.ud.radius * 0.6, rolling ? 0.6 : 0.35);
      if (o.reduce) c.setLiquid(lerp(o.reduce[0], o.reduce[1], p), null, 1);
      if (o.tints) for (const [tag, spec] of Object.entries(o.tints)) { const [col, a, b] = Array.isArray(spec) ? spec : [spec, 0, 1]; c.tint(tag, col, lerp(a, b, p)); }
      if (o.liquidTo) c.liquid.color.lerp(new THREE.Color(o.liquidTo), 0.01);
      if (spoon) {
        const s = seg(p, o.stirAt[0], o.stirAt[1]);
        const on = s > 0 && s < 1;
        c.spinSpeed = on ? 1.2 : 0;
        if (lid) lid.visible = !on;
        const a = s * TAU * 1.5;
        const near = p > o.stirAt[0] - 0.08 && p < o.stirAt[1] + 0.04;
        spoon.visible = near;
        if (near) aim(ctx.R, [cx + Math.cos(a) * 0.6, fy + c.liquid.level + 0.15, cz + Math.sin(a) * 0.5], V(0, 0, -2.4), [-0.75, 0.75, 0], 0.8, 0.7);
      }
    };
  },
};

/** Taste with a teaspoon: dip, lift, think. */
ACTIONS.taste = {
  dur: 3.6,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Taste, and adjust',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const spoon = hold(ctx.R, makeSpoon());
    spoon.scale.setScalar(0.65);
    const blob = sauceBlob(0.15, o.color || COLORS.sauce);
    blob.position.set(0, 0.04, -2.4);
    spoon.add(blob);
    const [cx, cz] = center(v);
    const fy = surfaceY(v);
    return (p) => {
      blob.visible = p > 0.3;
      const pos = kf(p, [[0, [cx + 0.6, fy + 1.0, cz + 0.6]], [0.25, [cx + 0.2, fy - 0.02, cz + 0.2]], [0.32, [cx + 0.2, fy + 0.02, cz + 0.2]], [0.6, [cx + 1.0, fy + 1.6, cz + 1.5]], [0.85, [cx + 1.0, fy + 1.7, cz + 1.5]], [1, [cx + 0.8, fy + 1.2, cz + 0.8]]]);
      aim(ctx.R, pos, V(0, 0, -1.6), [kf(p, [[0.3, -0.7], [0.6, -0.1]]), 0.7, 0], 0.8, 0.7);
    };
  },
};

/** A big pot of water at a rolling boil, salted generously. */
ACTIONS.boil = {
  dur: 4,
  focus: (o) => o.spot || 'BR',
  label: (o) => o.text || 'Big pot, rolling boil, plenty of salt',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pot', o.type || 'pot', o.spot || 'BR');
    const c = v.contents;
    ctx.heat(v.spot, 1);
    if (c.liquid.level < 0.1) c.setLiquid(0.95, COLORS.water, 0.75);
    c.bubbleRate = 40; c.bubbleSize = 0.13;
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const T0 = ctx.now();
    let fired = false;
    return (p, t) => {
      ctx.fx.steam.emit([cx, fy + 1.2, cz], 9, v.ud.radius * 0.6, 0.55);
      if (o.salt !== false) {
        if (!fired && p > 0.45) { fired = true; ctx.fx.sprinkles.burst([cx + 0.2, fy + 2.6, cz + 0.3], [cx, fy + c.liquid.level, cz], { n: 50, t0: T0 + t, dur: 0.6, color: '#FFFFFF', size: 0.045, spread: 0.6, fall: 0.4 }); }
        ctx.R.set({ p: [cx + 0.6 + kf(p, [[0.2, 1.8], [0.4, 0], [0.75, 0], [0.95, 1.8]]), fy + 3.0, cz + 1.0], r: [-0.6, 0.4, 0.2], g: p > 0.45 && p < 0.7 ? 0.75 + Math.sin(t * 22) * 0.1 : 0.7, th: 0.95 });
      }
    };
  },
};

/** Lower spaghetti into the pot; it softens and slides under the water. */
ACTIONS.pasta = {
  dur: 4.5,
  focus: (o) => o.spot || 'BR',
  label: 'In goes the spaghetti; it softens and slides under',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pot', 'pot', o.spot || 'BR');
    const c = v.contents;
    if (c.liquid.level < 0.1) c.setLiquid(0.95, COLORS.water, 0.75);
    c.bubbleRate = 25; c.bubbleSize = 0.12;
    ctx.heat(v.spot, 1);
    const sp = ctx.state.spaghetti || makeSpaghetti();
    ctx.state.spaghetti = sp;
    v.group.add(sp);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const water = v.ud.floor + c.liquid.level;
    return (p) => {
      ctx.fx.steam.emit([cx, fy + 1.2, cz], 6, v.ud.radius * 0.6, 0.45);
      const lower = ease.inOut(seg(p, 0, 0.25));
      const fan = ease.out(seg(p, 0.2, 0.35));
      const soft = ease.inOut(seg(p, 0.4, 0.95));
      poseSpaghetti(sp, fan, soft, lerp(v.ud.floor + 1.6, v.ud.floor, lower));
      if (soft > 0.5) poseSpaghetti(sp, fan, soft, lerp(v.ud.floor, water - 0.08, seg(soft, 0.5, 1)));
      if (p < 0.3) ctx.R.set({ p: [cx + 0.25, fy + 2.1 - lower * 0.9 + 0.8, cz + 0.6], r: [-1.0, 0.3, 0], g: 0.75, th: 0.8 });
    };
  },
};

/** Fish out a strand and bite it to check it's al dente. */
ACTIONS.bite = {
  dur: 3.4,
  focus: (o) => o.spot || 'BR',
  label: 'Test a strand: tender, with a little bite',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pot', 'pot', o.spot || 'BR');
    const fork = hold(ctx.R, makeFork());
    const strand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 5, 20, Math.PI * 1.6), mat(COLORS.pasta));
    strand.rotation.x = Math.PI / 2;
    strand.position.set(0, -0.15, -1.3);
    fork.add(strand);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor + v.contents.liquid.level;
    return (p) => {
      strand.visible = p > 0.3;
      const pos = kf(p, [[0, [cx + 0.6, fy + 1.4, cz + 0.6]], [0.25, [cx + 0.1, fy, cz + 0.1]], [0.6, [cx + 0.4, fy + 3.4, cz + 2.6]], [0.85, [cx + 0.4, fy + 3.4, cz + 2.6]], [1, [cx + 1.6, fy + 2.0, cz + 2.0]]]);
      aim(ctx.R, pos, V(0, 0, -1.3), [kf(p, [[0.25, -0.8], [0.6, -0.15]]), 0.6, 0], 0.8, 0.7);
    };
  },
};

/** Save a mug of the starchy cooking water. */
ACTIONS.scoop = {
  dur: 3.2,
  focus: (o) => o.spot || 'BR',
  label: 'Save a mug of the cooking water',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pot', 'pot', o.spot || 'BR');
    const mug = makeVessel('mug');
    ctx.layer.add(mug);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 20), mat('#E8E0C8', { transparent: true, opacity: 0.85 }));
    mug.add(fill);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor + v.contents.liquid.level;
    const home = [cx - 2.4, 0, cz + 2.2];
    return (p) => {
      const pos = kf(p, [[0, home], [0.3, [cx + 0.3, fy - 0.3, cz + 0.2]], [0.45, [cx + 0.3, fy - 0.3, cz + 0.2]], [0.75, [cx + 0.5, fy + 0.8, cz + 0.4]], [1, home]]);
      mug.position.set(...pos);
      mug.rotation.z = kf(p, [[0.2, 0], [0.3, 0.6], [0.45, 0.6], [0.55, 0]]);
      fill.visible = p > 0.42;
      fill.position.y = 0.75;
      mug.updateMatrixWorld();
      ctx.R.set({ p: wpos(mug, V(1.2, 0.6, 0.3)), r: [-0.15, 1.5, mug.rotation.z], g: 0.7, th: 0.6 });
    };
  },
};

/** Drain the pot into a colander in the sink. */
ACTIONS.drain = {
  dur: 5,
  focus: 'sinkhob',
  label: 'Drain in a colander in the sink',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pot', 'pot', o.spot || 'BR');
    const c = v.contents;
    const col = ctx.vessel('colander', 'colander', 'sink');
    const sp = ctx.state.spaghetti;
    const start = v.group.position.clone();
    const sinkPos = [ctx.spots.sink[0] + 2.0, 1.6, ctx.spots.sink[1] + 0.2];
    const level0 = c.liquid.level || 0.95;
    let nest = null;
    ctx.heat(v.spot, 0);
    return (p) => {
      const move = ease.inOut(seg(p, 0, 0.3));
      const back = ease.inOut(seg(p, 0.8, 1));
      v.group.position.set(lerp(lerp(start.x, sinkPos[0], move), start.x, back), lerp(lerp(start.y, sinkPos[1], move), start.y, back), lerp(lerp(start.z, sinkPos[2], move), start.z, back));
      const tilt = kf(p, [[0.28, 0], [0.42, 1.2], [0.72, 1.4], [0.82, 0]]);
      v.group.rotation.z = tilt;
      v.group.updateMatrixWorld();
      const pour = seg(p, 0.4, 0.7);
      c.setLiquid(lerp(level0, 0, pour), null, c.liquid.opacity);
      if (sp) sp.visible = p < 0.5 || p > 0.98 ? p < 0.5 : false;
      if (p > 0.5 && !nest) {
        nest = makeNest(0.85, 16);
        col.group.add(nest);
        nest.position.y = 0.15;
        ctx.state.colanderPasta = nest;
      }
      const flow = pour > 0 && pour < 1 ? 1 : 0;
      const lip = wpos(v.group, V(-1.45, 1.3, 0));
      ctx.fx.stream.set(lip, [col.group.position.x + 0.3, 0.3, col.group.position.z], 0.3, COLORS.water, flow);
      ctx.fx.steam.emit([col.group.position.x, 0.8, col.group.position.z], flow ? 14 : 2, 0.8, 0.7);
      const L = wpos(v.group, V(-1.55, 1.2, 0.2)), R = wpos(v.group, V(1.55, 1.2, 0.2));
      ctx.L.set({ p: [L[0] - 0.2, L[1] + 0.2, L[2] + 1.1], r: [-0.3, -0.15, tilt], g: 0.7, th: 0.5 });
      ctx.R.set({ p: [R[0] + 0.2, R[1] + 0.2, R[2] + 1.1], r: [-0.3, 0.15, tilt], g: 0.7, th: 0.5 });
      if (p >= 1) { ctx.fx.stream.hide(); v.group.rotation.z = 0; }
    };
  },
};

/** Toss pasta with sauce (and a splash of pasta water) using tongs. */
ACTIONS.toss = {
  dur: 4,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Toss the pasta through the sauce',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    let nest = ctx.state[(o.v || 'pan') + 'Pasta'];
    if (!nest) {
      nest = makeNest(v.ud.radius * 0.75, 18);
      v.group.add(nest);
      ctx.state[(o.v || 'pan') + 'Pasta'] = nest;
    }
    hold(ctx.R, makeTongs());
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const tint = new THREE.Color(o.tint || '#E0A26A');
    return (p) => {
      const k = (p * 3) % 1;
      const lift = bump(k, 0.1, 0.7) * 0.5;
      nest.position.y = v.ud.floor + Math.max(0.1, c.liquid.level - 0.05) + lift;
      nest.rotation.y = p * TAU * 0.8;
      nest.children.forEach((r) => r.material.color.lerpColors(new THREE.Color(COLORS.pasta), tint, seg(p, 0, 0.8) * 0.8));
      c.spinSpeed = 1.2;
      aim(ctx.R, [cx + Math.cos(p * TAU) * 0.2, fy + 0.4 + lift, cz + 0.1], V(0, 0, -2.2), [-0.7, 0.65, 0], 0.8, 0.7);
      if (p >= 1) c.spinSpeed = 0;
    };
  },
};

/** Twist pasta onto a plate and spoon sauce on top. */
ACTIONS.plate = {
  dur: 4.5,
  focus: 'plate',
  label: (o) => o.text || 'Plate up',
  start(ctx, o) {
    const plate = ctx.vessel('plate', 'plate', 'plate');
    const [px, pz] = center(plate);
    const nest = makeNest(0.7, 14, o.pastaColor || '#E9BE82', 9);
    nest.position.y = 0.12;
    plate.group.add(nest);
    const sauce = sauceBlob(0.55, o.sauce || COLORS.sauce);
    sauce.position.y = 0.32;
    plate.group.add(sauce);
    const sc = new Contents(plate.group, 41);
    const tongs = hold(ctx.R, makeTongs());
    ctx.state.plated = true;
    return (p, t, dt) => {
      const k = ease.out(seg(p, 0.05, 0.45));
      nest.scale.setScalar(Math.max(0.01, k));
      nest.rotation.y = k * 4;
      const s = ease.out(seg(p, 0.55, 0.9));
      sauce.visible = o.sauce !== false && s > 0.01;
      sauce.scale.set(s, s * 0.35, s);
      if (p < 0.5) aim(ctx.R, [px + 0.1, 0.5 + (1 - k) * 0.8, pz], V(0, 0, -2.2), [-0.9, 0.6, 0], 0.8, 0.7);
      else ctx.R.set({ p: [px + 1.4, 1.6, pz + 1.4], r: [-0.4, 0.6, 0], g: 0.4, th: 0.4 });
    };
  },
};

/** Grate cheese over the top. */
ACTIONS.grate = {
  dur: 3.2,
  focus: (o) => (o.v && o.v !== 'plate' ? o.spot || 'FL' : 'plate'),
  label: (o) => o.text || 'Grate over some Parmesan',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'plate', o.v === 'plate' || !o.v ? 'plate' : o.type, o.v && o.v !== 'plate' ? o.spot : 'plate');
    if (!ctx.state.plated && (!o.v || o.v === 'plate')) {
      const nest = makeNest(0.7, 14, '#E9BE82', 9);
      nest.position.y = 0.12; v.group.add(nest);
      const sauce = sauceBlob(0.55, o.sauce || COLORS.sauce);
      sauce.position.y = 0.32; v.group.add(sauce);
      if (o.sauce === false) sauce.visible = false;
    }
    const [px, pz] = center(v);
    const grater = makeGrater();
    ctx.layer.add(grater);
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.7), mat(COLORS.parmesan));
    cheese.castShadow = true;
    ctx.layer.add(cheese);
    const T0 = ctx.now();
    let fired = false;
    return (p, t) => {
      grater.position.set(px + 0.3, 1.5, pz - 0.2);
      grater.rotation.set(-0.5, 0.3, 0);
      const rub = Math.sin(seg(p, 0.15, 0.85) * TAU * 4);
      grater.updateMatrixWorld();
      const cp = wpos(grater, V(0, 0.2, -1.0 + rub * 0.4));
      cheese.position.set(...cp);
      cheese.rotation.copy(grater.rotation);
      if (!fired && p > 0.15) { fired = true; ctx.fx.sprinkles.burst([px + 0.3, 1.1, pz - 0.3], [px, 0.45, pz], { n: 70, t0: T0 + t, dur: 1.8, color: COLORS.parmesan, size: 0.06, spread: 0.6, fall: 0.5 }); }
      ctx.L.set({ p: wpos(grater, V(0, 0.3, 0.6)), r: [-0.5, 0.3, 0], g: 0.75, th: 0.6 });
      ctx.R.set({ p: [cp[0] + 0.9, cp[1] + 0.4, cp[2] + 0.4], r: [-0.3, 1.2, 0.3], g: 0.75, th: 0.7 });
    };
  },
};

// ---------- Eggs (omelette, scrambled, fried rice) ----------

/** Crack an egg on the side of a bowl. */
ACTIONS.crack = {
  dur: 3,
  focus: (o) => (o.v === 'pan' ? o.spot || 'FL' : 'bowlsFront'),
  label: (o) => o.text || 'Crack the eggs into a bowl',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'bowl', o.type || 'bigbowl', o.spot || 'side');
    const c = v.contents;
    const egg = makeEgg();
    ctx.layer.add(egg);
    const s1 = makeShell(), s2 = makeShell();
    s1.visible = s2.visible = false;
    ctx.layer.add(s1, s2);
    const [cx, cz] = center(v);
    const rim = v.group.position.y + v.ud.rim;
    const yolkStart = c.liquid.level;
    const T0 = ctx.now();
    let yolks = ctx.state.yolks || [];
    ctx.state.yolks = yolks;
    return (p, t) => {
      const pos = kf(p, [[0, [cx + 1.8, rim + 1.4, cz + 1.2]], [0.25, [cx + v.ud.radius + 0.1, rim + 0.5, cz]], [0.32, [cx + v.ud.radius - 0.05, rim + 0.25, cz]], [0.38, [cx + v.ud.radius + 0.1, rim + 0.55, cz]], [0.5, [cx + 0.2, rim + 0.7, cz]]]);
      const split = seg(p, 0.5, 0.65);
      egg.visible = p < 0.5;
      egg.position.set(...pos);
      s1.visible = s2.visible = p >= 0.5 && p < 0.95;
      s1.position.set(pos[0] - 0.1 - split * 0.35, pos[1] + 0.1, pos[2]);
      s2.position.set(pos[0] + 0.1 + split * 0.35, pos[1] + 0.1, pos[2]);
      s1.rotation.z = -0.6 - split; s2.rotation.z = 0.6 + split;
      s2.rotation.x = Math.PI;
      if (p > 0.55) {
        if (c.liquid.level < 0.05) c.setLiquid(0.08, '#F8EFD5', 0.9);
        const k = seg(p, 0.55, 0.75);
        if (!o.keepYolks || yolks.length === 0 || ctx.state.lastYolkT !== T0) {
          if (ctx.state.lastYolkT !== T0) {
            ctx.state.lastYolkT = T0;
            const y = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), mat(COLORS.yolk, { roughness: 0.3 }));
            y.scale.y = 0.6;
            v.group.add(y);
            yolks.push(y);
            y.userData.x = (yolks.length - 1) * 0.35 - 0.3;
          }
        }
        const y = yolks[yolks.length - 1];
        y.position.set(y.userData.x + 0.1, lerp(rim + 0.4 - v.group.position.y, v.ud.floor + c.liquid.level + 0.02, ease.in(k)), 0.1);
      }
      ctx.R.set({ p: [pos[0] + 0.45, pos[1] + 0.35, pos[2] + 0.75], r: [-0.4, 0.5, 0.3], g: 0.6, th: 0.75 });
      if (p > 0.5) ctx.L.set({ p: [s1.position.x - 0.5, s1.position.y + 0.35, s1.position.z + 0.75], r: [-0.4, -0.5, -0.3], g: 0.6, th: 0.75 });
    };
  },
};

/** Beat eggs with a fork until even. */
ACTIONS.whisk = {
  dur: 3.2,
  focus: (o) => (o.v === 'pan' ? o.spot || 'FL' : 'bowlsFront'),
  label: (o) => o.text || 'Beat with a fork until smooth',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'bowl', o.type || 'bigbowl', o.spot || 'side');
    const c = v.contents;
    hold(ctx.R, o.tool === 'whisk' ? makeWhisk() : makeFork());
    const [cx, cz] = center(v);
    const y = v.group.position.y + v.ud.floor + Math.max(0.08, c.liquid.level);
    const yolks = ctx.state.yolks || [];
    const start = c.liquid.color.clone();
    const end = new THREE.Color(o.color || '#F4C64A');
    return (p) => {
      const a = p * TAU * 7;
      const k = ease.inOut(seg(p, 0, 0.8));
      c.liquid.color.copy(start).lerp(end, k);
      c.setLiquid(Math.max(c.liquid.level, 0.12), null, 1);
      yolks.forEach((yk) => { yk.scale.set(1 - k, (1 - k) * 0.6, 1 - k); yk.visible = k < 0.98; });
      ctx.L.set({ p: [cx - v.ud.radius - 0.5, v.group.position.y + v.ud.rim + 0.3, cz + 0.5], r: [-0.3, -1.2, -0.4], g: 0.55, th: 0.4 });
      aim(ctx.R, [cx + Math.cos(a) * 0.35, y + 0.08 + Math.max(0, Math.sin(a)) * 0.18, cz + Math.sin(a) * 0.25], V(0, 0, -1.3), [-0.7, 0.6, 0], 0.8, 0.7);
    };
  },
};

// ---------- Oven ----------

/** Slide a tray into a hot oven. */
ACTIONS.oven = {
  dur: 4.5,
  focus: 'oven',
  label: (o) => o.text || 'Into the hot oven',
  start(ctx, o) {
    ctx.oven.visible = true;
    const tray = ctx.vessel(o.v || 'tray', o.type || 'tray', o.spot || [3.6, 0.6]);
    const start = tray.group.position.clone();
    const inside = new THREE.Vector3(ctx.spots.oven[0] + 0.2, 0.32, -0.6);
    ctx.ovenGlow.material.opacity = 0.0;
    return (p) => {
      ctx.ovenGlow.material.opacity = 0.15 + 0.2 * seg(p, 0, 0.3);
      const k = ease.inOut(seg(p, 0.15, 0.6));
      tray.group.position.lerpVectors(start, inside, k);
      tray.group.scale.setScalar(lerp(1, 0.52, k));
      if (o.out) { tray.group.position.lerpVectors(inside, start, k); tray.group.scale.setScalar(lerp(0.52, 1, k)); }
      const gy = tray.group.position.y + 0.4;
      const tx = tray.group.position.x, tz = tray.group.position.z;
      const w = 2.0 * tray.group.scale.x;
      if (p < 0.65) {
        ctx.L.set({ p: [tx - w - 0.5, gy + 0.3, tz + 0.4], r: [-0.3, -1.4, 0], g: 0.6, th: 0.4 });
        ctx.R.set({ p: [tx + w + 0.5, gy + 0.3, tz + 0.4], r: [-0.3, 1.4, 0], g: 0.6, th: 0.4 });
      }
      if (o.roast) {
        const c = tray.contents;
        for (const [tag, col] of Object.entries(o.roast)) c.tint(tag, col, seg(p, 0.5, 1));
      }
    };
  },
};

/** Something roasting in the oven: glow, a bit of sizzle, colour changing. */
ACTIONS.roast = {
  dur: 5,
  focus: 'oven',
  label: (o) => o.text || 'Roasting',
  start(ctx, o) {
    ctx.oven.visible = true;
    const tray = ctx.vessel(o.v || 'tray', o.type || 'tray', [ctx.spots.oven[0] + 0.2, -0.6]);
    tray.group.position.set(ctx.spots.oven[0] + 0.2, 0.32, -0.6);
    tray.group.scale.setScalar(0.52);
    const c = tray.contents;
    return (p) => {
      ctx.ovenGlow.material.opacity = 0.32 + Math.sin(p * TAU * 2) * 0.05;
      if (o.tints) for (const [tag, spec] of Object.entries(o.tints)) { const [col, a, b] = Array.isArray(spec) ? spec : [spec, 0, 1]; c.tint(tag, col, lerp(a, b, p)); }
      ctx.fx.steam.emit([ctx.spots.oven[0] + 0.2, 0.6, -0.6], 1.5, 0.8, 0.25);
    };
  },
};

/** Pause on a vessel with nothing happening but heat: e.g. resting, cooling. */
ACTIONS.wait = {
  dur: 2.5,
  focus: (o) => o.spot || o.focus || 'FL',
  label: (o) => o.text || 'Leave it',
  start(ctx, o) {
    if (o.v) ctx.vessel(o.v, o.type, o.spot);
    return () => {};
  },
};

// ---------- Omelette specifics ----------

/** Melt butter: a knob that slides around and disappears into foam. */
ACTIONS.butter = {
  dur: 3,
  focus: (o) => o.spot || 'FL',
  label: 'Melt a knob of butter until it foams',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    if (o.heat != null) ctx.heat(v.spot, o.heat);
    const c = v.contents;
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.35), mat(COLORS.butter));
    knob.castShadow = true;
    v.group.add(knob);
    return (p) => {
      const m = ease.inOut(seg(p, 0.2, 0.9));
      knob.position.set(Math.sin(p * 5) * 0.4, v.ud.floor + 0.12 * (1 - m) + 0.02, Math.cos(p * 4) * 0.3);
      knob.scale.set(1 - m * 0.95, 1 - m * 0.95, 1 - m * 0.95);
      c.setLiquid(0.012 + m * 0.01, '#F6E3A0', 0.15 + m * 0.25);
      c.bubbleRate = m * 12; c.bubbleSize = 0.05; c.bubbleColor = '#FFF6DA';
      ctx.R.set({ p: [v.group.position.x + 0.2, 0.9, v.group.position.z + 3.9], r: [-0.25, 0, 0], g: 0.75, th: 0.6 });
      if (p >= 1) knob.visible = false;
    };
  },
};

/** Pour beaten eggs into the pan. */
ACTIONS.eggs = {
  dur: 3,
  focus: (o) => o.spot || 'FL',
  label: 'Pour in the eggs',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const bowl = makeVessel('bigbowl');
    ctx.layer.add(bowl);
    const bc = new Contents(bowl);
    bc.setLiquid(0.25, '#F4C64A');
    const [cx, cz] = center(v);
    return (p, t, dt) => {
      const tip = kf(p, [[0.2, 0], [0.4, 1.1], [0.75, 1.2], [0.9, 0]]);
      bowl.position.set(cx + 2.0 - tip * 0.6, v.group.position.y + v.ud.rim + 0.5, cz - 0.1);
      bowl.rotation.set(0, 0, tip);
      bowl.updateMatrixWorld();
      bc.setLiquid(lerp(0.25, 0, seg(p, 0.35, 0.8)), null, 1);
      bc.update(0, dt);
      const fp = seg(p, 0.35, 0.8);
      c.setLiquid(lerp(0.02, 0.1, fp), null, 1);
      if (fp > 0) c.liquid.color.set('#F4C64A');
      ctx.fx.stream.set(wpos(bowl, V(-1.1, 0.75, 0)), [cx + 0.4, v.group.position.y + v.ud.floor, cz], 0.15, '#F4C64A', fp > 0 && fp < 1 ? 1 : 0);
      ctx.R.set({ p: wpos(bowl, V(1.25, 0.8, 0.4)), r: [0, 1.5, tip], g: 0.55, th: 0.4 });
      if (p >= 0.98) ctx.fx.stream.hide();
    };
  },
};

/** Omelette: push set egg in from the edges, tilt so runny egg fills the gaps. */
ACTIONS.swirl = {
  dur: 4.5,
  focus: (o) => o.spot || 'FL',
  label: 'Push the edges in, tilt to fill the gaps',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const spat = hold(ctx.R, makeSpatula());
    spat.scale.setScalar(0.7);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const R = v.ud.radius;
    // curds: soft folds of set egg
    c.pieces = c.pieces.filter((pc) => pc.tag !== 'curd');
    c.add({ item: 'egg', n: 45, tag: 'curd', spread: 0.8, size: 0.3 });
    const curds = c.pieces.filter((pc) => pc.tag === 'curd');
    curds.forEach((pc) => (pc.alive = false));
    const base = c.liquid.color.clone();
    return (p) => {
      const k = seg(p, 0.05, 0.95);
      const shown = Math.floor(curds.length * k);
      curds.forEach((pc, i) => (pc.alive = i < shown));
      c.liquid.color.copy(base).lerp(new THREE.Color(COLORS.eggCooked), k * 0.6);
      const push = (p * 4) % 1;
      const ang = Math.floor(p * 4) * 1.6 + 0.3;
      const r = lerp(R * 0.9, R * 0.25, ease.inOut(push));
      aim(ctx.R, [cx + Math.cos(ang) * r, fy + 0.12 + c.liquid.level, cz + Math.sin(ang) * r], V(0, 0, -2.2), [-0.6, 0.7, 0], 0.8, 0.7);
      v.group.rotation.x = Math.sin(p * TAU * 2) * 0.06;
      ctx.L.set({ p: wpos(v.group, V(0, 0.4, R + 2.3)), r: [-0.1 + v.group.rotation.x, 0, 0], g: 0.75, th: 0.5 });
      if (p >= 1) v.group.rotation.x = 0;
    };
  },
};

/** Fold the omelette in half. */
ACTIONS.fold = {
  dur: 3.5,
  focus: (o) => o.spot || 'FL',
  label: 'Fold it in half while the top is still a little soft',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const R = v.ud.radius * 0.95;
    c.setLiquid(0, null);
    c.pieces.forEach((pc) => (pc.alive = false));
    const make = (start) => {
      const g = new THREE.Mesh(new THREE.CircleGeometry(R, 32, start, Math.PI), mat(COLORS.eggCooked, { side: THREE.DoubleSide, roughness: 0.6 }));
      g.rotation.x = -Math.PI / 2;
      g.receiveShadow = true; g.castShadow = true;
      return g;
    };
    const fixed = make(Math.PI / 2);
    fixed.position.y = v.ud.floor + 0.04;
    v.group.add(fixed);
    const hinge = new THREE.Group();
    hinge.position.y = v.ud.floor + 0.05;
    v.group.add(hinge);
    const flap = make(-Math.PI / 2);
    hinge.add(flap);
    if (o.filling) {
      const fc = new Contents(fixed.parent, 77);
      // filling sits on the fixed half
    }
    ctx.state.omelette = { fixed, hinge };
    const spat = hold(ctx.R, makeSpatula());
    spat.scale.setScalar(0.7);
    const [cx, cz] = center(v);
    return (p) => {
      const k = ease.inOut(seg(p, 0.2, 0.7));
      hinge.rotation.z = k * Math.PI * 0.98;
      hinge.position.y = v.ud.floor + 0.05 + Math.sin(k * Math.PI) * 0.02;
      const a = Math.PI - k * Math.PI;
      aim(ctx.R, [cx + Math.cos(a) * R * 0.6, v.group.position.y + v.ud.floor + 0.1 + Math.sin(a) * R * 0.6 + 0.05, cz + 0.2], V(0, 0, -2.2), [-0.5, 1.0, 0], 0.8, 0.7);
    };
  },
};

/** Slide from the pan onto a plate. */
ACTIONS.slide = {
  dur: 3.5,
  focus: 'FLplate',
  label: 'Slide it onto a warm plate',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const plate = ctx.vessel('plate', 'plate', [0.0, 1.6]);
    const start = v.group.position.clone();
    const om = ctx.state.omelette;
    const food = ctx.state.panFood;
    let moved = false;
    return (p) => {
      const k = ease.inOut(seg(p, 0, 0.35));
      const back = ease.inOut(seg(p, 0.8, 1));
      v.group.position.set(lerp(lerp(start.x, plate.group.position.x + 2.2, k), start.x, back), lerp(lerp(start.y, 1.0, k), start.y, back), start.z + lerp(lerp(0, 0.4, k), 0, back));
      v.group.rotation.z = kf(p, [[0.3, 0], [0.5, 0.6], [0.7, 0.6], [0.8, 0]]);
      if (!moved && p > 0.55 && om) {
        moved = true;
        for (const part of [om.fixed, om.hinge]) { plate.group.attach(part); }
        om.fixed.position.set(0, 0.12, 0); om.hinge.position.set(0, 0.13, 0);
        om.fixed.rotation.set(-Math.PI / 2, 0, 0); om.hinge.rotation.set(0, 0, Math.PI * 0.98);
        om.fixed.scale.setScalar(0.85); om.hinge.scale.setScalar(0.85);
      }
      v.group.updateMatrixWorld();
      ctx.R.set({ p: wpos(v.group, V(0.0, 0.6, v.ud.radius + 2.7)), r: [-0.1, 0, v.group.rotation.z], g: 0.75, th: 0.5 });
      if (p >= 1) v.group.rotation.z = 0;
    };
  },
};

// ---------- More pieces for the staple dishes ----------

/** Push things aside, pour beaten egg into the gap and scramble it in. */
ACTIONS.scramble = {
  dur: 5,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'Push it aside, scramble the egg in the gap',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const c = v.contents;
    const R = v.ud.radius;
    const spat = hold(ctx.R, makeSpatula());
    spat.scale.setScalar(0.7);
    const [cx, cz] = center(v);
    const fy = v.group.position.y + v.ud.floor;
    const gap = [-R * 0.45, R * 0.2];
    const pool = new THREE.Mesh(new THREE.CircleGeometry(R * 0.4, 24), mat('#F4C64A', { roughness: 0.4 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(gap[0], v.ud.floor + 0.03, gap[1]);
    v.group.add(pool);
    const pieces0 = c.pieces.map((pc) => [pc.r, pc.a]);
    let curds = false;
    const T0 = ctx.now();
    return (p, t) => {
      // 1. push everything to one side
      const push = ease.inOut(seg(p, 0, 0.2));
      c.pieces.forEach((pc, i) => {
        if (!pieces0[i] || pc.tag === 'egg') return;
        const [r, a] = pieces0[i];
        const x = r * Math.cos(a), z = r * Math.sin(a);
        const nx = lerp(x, Math.max(x, -R * 0.05) + R * 0.25, push * (x < R * 0.1 ? 1 : 0.3));
        pc.r = Math.hypot(nx, z); pc.a = Math.atan2(z, nx);
      });
      const pour = seg(p, 0.2, 0.35);
      pool.scale.setScalar(Math.max(0.01, ease.out(pour)) * (1 - seg(p, 0.55, 0.75)));
      pool.visible = p > 0.2 && p < 0.75;
      if (!curds && p > 0.5) {
        curds = true;
        c.add({ item: 'egg', n: o.n ?? 40, at: gap, clump: R * 0.7, t0: T0 + t, dur: 0.6, tag: 'egg' });
      }
      const mix = seg(p, 0.75, 1);
      c.spinSpeed = mix > 0 && mix < 1 ? 2.2 : 0;
      if (p < 0.2) aim(ctx.R, [cx + lerp(-R * 0.6, R * 0.1, push), fy + 0.15, cz + 0.2], V(0, 0, -2.2), [-0.6, 0.7, 0], 0.8, 0.7);
      else if (p < 0.5) ctx.R.set({ p: [cx + R + 1.2, fy + 2, cz + 1.6], r: [-0.5, 0.7, 0], g: 0.6, th: 0.6 });
      else {
        const a = seg(p, 0.5, 1) * TAU * 3;
        aim(ctx.R, [cx + gap[0] + Math.cos(a) * 0.3 * (1 + mix * 2), fy + 0.15, cz + gap[1] + Math.sin(a) * 0.3], V(0, 0, -2.2), [-0.6, 0.7, 0], 0.8, 0.7);
      }
      if (p < 0.4 && p > 0.15) {
        const bowl = ctx.state.eggBowl ||= (() => { const b = makeVessel('bowl'); ctx.layer.add(b); const bc = new Contents(b); bc.setLiquid(0.2, '#F4C64A'); bc.update(0, 0); return b; })();
        bowl.visible = true;
        const tip = kf(pour, [[0, 0.3], [0.5, 1.3], [1, 0.3]]);
        bowl.position.set(cx + gap[0] - 0.9, fy + 1.1, cz + gap[1] + 0.2);
        bowl.rotation.set(0, 0, -tip);
        bowl.updateMatrixWorld();
        ctx.L.set({ p: wpos(bowl, V(-1.4, 0.7, 0.2)), r: [-0.3, -Math.PI / 2, -tip], g: 0.45, th: 0.45 });
        ctx.fx.stream.set(wpos(bowl, V(0.6, 0.55, 0)), [cx + gap[0], fy + 0.05, cz + gap[1]], 0.13, '#F4C64A', pour > 0.1 && pour < 0.9 ? 1 : 0);
      } else {
        if (ctx.state.eggBowl) ctx.state.eggBowl.visible = false;
        ctx.fx.stream.hide();
      }
    };
  },
};

/** Check the temperature in the thickest part with a probe thermometer. */
ACTIONS.probe = {
  dur: 3.6,
  focus: (o) => o.focus || 'tray',
  label: (o) => o.text || 'Check the thickest part: 75 °C or above',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'tray', o.type || 'tray', o.spot || 'tray');
    const g = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), mat(COLORS.steel, { metalness: 0.6, roughness: 0.3 }));
    stick.position.y = -0.65;
    g.add(stick);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.75), mat('#E9E4DA'));
    head.position.y = 0.05;
    g.add(head);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), new THREE.MeshBasicMaterial({ color: '#2B3A2E' }));
    screen.rotation.x = -Math.PI / 2; screen.position.set(0, 0.15, -0.1);
    g.add(screen);
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    ctx.layer.add(g);
    const target = v.contents.pieces.find((pc) => pc.tag === (o.tag || 'chicken'));
    const s = v.group.scale.x;
    const [tx, tz] = target ? [v.group.position.x + Math.cos(target.a) * target.r * s, v.group.position.z + Math.sin(target.a) * target.r * s] : center(v);
    const ty = v.group.position.y + 0.35;
    return (p) => {
      const pos = kf(p, [[0, [tx + 1.2, ty + 2.2, tz + 1]], [0.3, [tx, ty + 1.1, tz]], [0.45, [tx, ty + 0.75, tz]], [0.85, [tx, ty + 0.75, tz]], [1, [tx + 1, ty + 2, tz + 1]]]);
      g.position.set(...pos);
      g.rotation.set(0.25, 0, -0.2);
      screen.material.color.set(p > 0.5 && p < 0.9 ? '#5FB760' : '#2B3A2E');
      ctx.R.set({ p: [pos[0] + 0.15, pos[1] + 0.45, pos[2] + 0.9], r: [-0.5, 0.15, 0], g: 0.7, th: 0.7 });
    };
  },
};

/** Lift a small pan and tip its contents (e.g. a tarka of spiced oil) over another vessel. */
ACTIONS.tip = {
  dur: 3.6,
  focus: (o) => o.focus || 'hob',
  label: (o) => o.text || 'Tip it over',
  start(ctx, o) {
    const src = ctx.vessel(o.from || 'small', o.fromType || 'frypan', o.fromSpot || 'FR');
    const dst = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const start = src.group.position.clone();
    const [dx, dz] = center(dst);
    const color = o.color || '#C9822F';
    let moved = false;
    const T0 = ctx.now();
    return (p, t) => {
      const k = ease.inOut(seg(p, 0, 0.35));
      const back = ease.inOut(seg(p, 0.8, 1));
      const over = new THREE.Vector3(dx + 1.6, dst.group.position.y + dst.ud.rim + 0.6, dz - 0.2);
      src.group.position.lerpVectors(start, over, k).lerp(start, back);
      src.group.rotation.z = kf(p, [[0.3, 0], [0.5, 0.9], [0.75, 0.9], [0.85, 0]]);
      src.group.updateMatrixWorld();
      const flow = p > 0.45 && p < 0.75;
      ctx.fx.stream.set(wpos(src.group, V(-src.ud.radius - 0.05, 0.3, 0)), [dx + 0.3, dst.group.position.y + dst.ud.floor + dst.contents.liquid.level, dz], 0.08, color, flow ? 1 : 0);
      if (!moved && p > 0.55) {
        moved = true;
        src.contents.pieces.forEach((pc) => (pc.alive = false));
        src.contents.setLiquid(0, null);
        if (o.adds) dst.contents.add({ item: o.adds, n: o.n ?? 30, at: [0.3, 0], clump: 1.4, color: o.addColor, t0: T0 + t, dur: 0.3, from: [1.4, 1.2, 0] });
        if (o.sizzle !== false) ctx.fx.steam.emit([dx, dst.group.position.y + dst.ud.rim, dz], 14, 0.8, 0.6);
      }
      if (p > 0.8) ctx.fx.steam.stop();
      ctx.R.set({ p: wpos(src.group, V(0, 0.6, src.ud.radius + 2.0)), r: [-0.15, 0, src.group.rotation.z], g: 0.75, th: 0.5 });
      if (p >= 1) { ctx.fx.stream.hide(); src.group.rotation.z = 0; }
    };
  },
};

/** Squeeze half a lemon over. */
ACTIONS.squeeze = {
  dur: 2.8,
  focus: (o) => o.spot || 'FL',
  label: (o) => o.text || 'A squeeze of lemon',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'pan', o.type, o.spot);
    const [cx, cz] = center(v);
    const top = surfaceY(v);
    const lemon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10, 0, TAU, 0, Math.PI / 2), mat('#F2D33B', { roughness: 0.5 }));
    lemon.scale.set(1, 0.7, 1);
    lemon.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), mat('#FBEFA0'));
    face.rotation.x = Math.PI / 2;
    lemon.add(face);
    ctx.layer.add(lemon);
    const T0 = ctx.now();
    let fired = false;
    return (p, t) => {
      const pos = [cx + 0.2 + kf(p, [[0, 1.5], [0.25, 0], [0.8, 0], [1, 1.5]]), top + 1.3, cz + 0.2];
      lemon.position.set(...pos);
      lemon.rotation.x = Math.PI;
      const sq = p > 0.3 && p < 0.7 ? 0.85 + Math.sin(t * 14) * 0.08 : 1;
      lemon.scale.set(sq, 0.7, 1 / sq);
      if (!fired && p > 0.3) { fired = true; ctx.fx.sprinkles.burst([pos[0], pos[1] - 0.2, pos[2]], [cx, top, cz], { n: 14, t0: T0 + t, dur: 1, color: '#FFF3A6', size: 0.06, spread: 0.4, fall: 0.35 }); }
      ctx.R.set({ p: [pos[0] + 0.1, pos[1] + 0.3, pos[2] + 0.8], r: [-0.4, 0.2, 0], g: 0.5 + (1 - sq) * 2, th: 0.8 });
    };
  },
};

/** Mix things on a tray with your hands (coating veg and chicken in oil and seasoning). */
ACTIONS.mix = {
  dur: 3.5,
  focus: (o) => o.focus || 'tray',
  label: (o) => o.text || 'Toss everything together with your hands',
  start(ctx, o) {
    const v = ctx.vessel(o.v || 'tray', o.type || 'tray', o.spot || 'tray');
    const c = v.contents;
    const [cx, cz] = center(v);
    const base = c.pieces.map((pc) => pc.h);
    return (p, t) => {
      c.pieces.forEach((pc, i) => { pc.rot[1] += Math.sin(t * 8 + i) * 0.02; pc.h = base[i] + Math.max(0, Math.sin(t * 6 + i)) * 0.5; });
      const a = p * TAU * 2;
      ctx.L.set({ p: [cx - 0.8 + Math.cos(a) * 0.5, 1.0, cz + 1.0 + Math.sin(a) * 0.3], r: [-0.7, -0.4, 0], g: 0.45 + Math.sin(a * 2) * 0.2, th: 0.5 });
      ctx.R.set({ p: [cx + 0.8 - Math.cos(a) * 0.5, 1.0, cz + 1.0 - Math.sin(a) * 0.3], r: [-0.7, 0.4, 0], g: 0.45 + Math.cos(a * 2) * 0.2, th: 0.5 });
      if (p >= 1) c.pieces.forEach((pc, i) => (pc.h = base[i]));
    };
  },
};
