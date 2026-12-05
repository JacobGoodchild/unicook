// Simple, stylised 3D props built from basic shapes. 1 world unit = roughly 10 cm.
import * as THREE from '../vendor/three.js';
import { COLORS } from '../data/colors.js';
import { woodTex, skinTex, cutFaceTex, lumpy, mottleTex, roomEnv } from './looks.js';

const matCache = new Map();
/** Shared matte material by colour (and options). */
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts });
    // shiny metal needs something to reflect, or it looks flat and grey
    if (m.metalness > 0.2) { m.envMap = roomEnv(); m.envMapIntensity = 0.9; }
    matCache.set(key, m);
  }
  return matCache.get(key);
}

export { COLORS };

// ---------- Hands ----------

/**
 * A stylised floating hand. Local frame: wrist at origin, fingers point along -Z,
 * palm faces down (-Y). side = 'R' | 'L' (left hand is mirrored).
 */
export function makeHand(side = 'R') {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  root.add(body);
  body.scale.set(side === 'L' ? -0.85 : 0.85, 0.85, 0.85);
  const skin = mat(COLORS.skin, { roughness: 0.65 });

  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skin);
  palm.scale.set(0.47, 0.17, 0.5);
  palm.position.set(0, 0, -0.48);
  palm.castShadow = true;
  body.add(palm);

  const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.45, 6, 16), skin);
  wrist.rotation.x = Math.PI / 2;
  wrist.scale.set(1.25, 1, 0.75);
  wrist.position.set(0, 0.0, 0.12);
  wrist.castShadow = true;
  body.add(wrist);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 24, 1, true), mat(COLORS.cuff, { side: THREE.DoubleSide }));
  cuff.rotation.x = Math.PI / 2;
  cuff.scale.set(1.15, 1, 0.8);
  cuff.position.set(0, 0, 0.55);
  cuff.castShadow = true;
  body.add(cuff);
  const cuffCap = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), mat('#5F7588'));
  cuffCap.scale.set(1.15, 0.8, 1);
  cuffCap.position.set(0, 0, 0.72);
  body.add(cuffCap);

  const fingers = [];
  const fdef = [
    // x, z of knuckle, seg lengths, radius
    [-0.31, -0.86, 0.3, 0.26, 0.085],
    [-0.105, -0.93, 0.33, 0.28, 0.088],
    [0.105, -0.9, 0.31, 0.26, 0.085],
    [0.3, -0.8, 0.25, 0.21, 0.078],
  ];
  for (const [x, z, l1, l2, r] of fdef) {
    const f = fingerChain(skin, l1, l2, r);
    f.base.position.set(x, -0.02, z);
    body.add(f.base);
    fingers.push(f);
  }
  const thumb = fingerChain(skin, 0.3, 0.26, 0.1);
  thumb.base.position.set(-0.4, -0.05, -0.3);
  thumb.base.rotation.order = 'YXZ';
  body.add(thumb.base);

  // Anchors for held things: 'inline' tools run along -Z under the palm,
  // 'cross' handles run across the palm along X.
  const inline = new THREE.Group();
  inline.position.set(0, -0.2, -0.55);
  body.add(inline);
  const cross = new THREE.Group();
  cross.position.set(0, -0.24, -0.72);
  body.add(cross);
  const tip = new THREE.Group(); // fingertip pinch point
  tip.position.set(-0.2, -0.25, -1.2);
  body.add(tip);

  const hand = {
    side, root, body, fingers, thumb, inline, cross, tip,
    pose: { grip: 0.2, thumb: 0.3, spread: 0.1 },
    /** grip 0 = open flat, 1 = fist. thumb 0 = out, 1 = tucked. */
    setPose(grip = 0.2, thumbIn = 0.3, spread = 0.1) {
      this.pose.grip = grip; this.pose.thumb = thumbIn; this.pose.spread = spread;
      fingers.forEach((f, i) => {
        const g = grip * (1 + i * 0.04);
        f.base.rotation.x = -g * 1.25;
        f.mid.rotation.x = -g * 1.35;
        f.base.rotation.y = (1.5 - i) * spread * 0.18;
      });
      thumb.base.rotation.y = 0.75 - thumbIn * 0.55;
      thumb.base.rotation.x = -0.25 - thumbIn * 0.45;
      thumb.mid.rotation.x = -thumbIn * 0.8;
    },
  };
  hand.setPose(0.2, 0.3, 0.1);
  return hand;
}

function fingerChain(material, l1, l2, r) {
  const base = new THREE.Group();
  const g1 = new THREE.CapsuleGeometry(r, l1, 4, 10);
  g1.rotateX(-Math.PI / 2);
  g1.translate(0, 0, -l1 / 2);
  const s1 = new THREE.Mesh(g1, material);
  s1.castShadow = true;
  base.add(s1);
  const mid = new THREE.Group();
  mid.position.z = -l1;
  base.add(mid);
  const g2 = new THREE.CapsuleGeometry(r * 0.94, l2, 4, 10);
  g2.rotateX(-Math.PI / 2);
  g2.translate(0, 0, -l2 / 2);
  const s2 = new THREE.Mesh(g2, material);
  s2.castShadow = true;
  mid.add(s2);
  return { base, mid };
}

// ---------- Utensils (built along -Z from the grip point, so they suit the 'inline' anchor) ----------

function shadowAll(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

export function makeKnife() {
  // A chef's knife. Handle sits in the palm; the blade runs forward (-Z) with its edge pointing down.
  const g = new THREE.Group();
  const steel = mat('#D9DEE3', { metalness: 0.85, roughness: 0.22 });
  // blade side profile, drawn in (z forward, y up) then extruded thinly
  const s = new THREE.Shape();
  s.moveTo(0, 0.12); // spine at the heel
  s.lineTo(2.05, 0.1); // straight spine...
  s.quadraticCurveTo(2.35, 0.06, 2.5, -0.06); // ...dropping to the point
  s.quadraticCurveTo(2.2, -0.3, 1.5, -0.36); // the curved belly
  s.lineTo(0.1, -0.38); // straight edge back to the heel
  s.quadraticCurveTo(0, -0.38, 0, -0.3);
  s.lineTo(0, 0.12);
  const bladeGeo = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 12 });
  bladeGeo.translate(0, 0, -0.011);
  const blade = new THREE.Mesh(bladeGeo, steel);
  blade.rotation.y = Math.PI / 2; // shape x -> -z
  blade.position.set(0, 0.03, -0.42);
  g.add(blade);
  // a faint bright bevel line along the edge
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 1.45), mat('#F4F7F9', { metalness: 0.9, roughness: 0.12 }));
  edge.position.set(0, -0.34, -1.2);
  g.add(edge);
  // bolster
  const bolster = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 10), mat('#C8CDD2', { metalness: 0.8, roughness: 0.25 }));
  bolster.position.set(0, -0.04, -0.4);
  g.add(bolster);
  // handle: rounded, slightly fatter at the back, with three rivets
  const hShape = new THREE.Shape();
  hShape.moveTo(0, 0.1); hShape.lineTo(0.95, 0.13); hShape.quadraticCurveTo(1.12, 0.12, 1.12, -0.02);
  hShape.quadraticCurveTo(1.12, -0.17, 0.95, -0.16); hShape.lineTo(0, -0.11); hShape.lineTo(0, 0.1);
  const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 8 });
  hGeo.translate(0, 0, -0.05);
  const handle = new THREE.Mesh(hGeo, mat('#26221F', { roughness: 0.42 }));
  handle.rotation.y = -Math.PI / 2; // shape x -> +z (back towards the wrist)
  handle.position.set(0, 0.0, -0.38);
  g.add(handle);
  for (const z of [-0.05, 0.25, 0.55]) {
    for (const x of [-0.101, 0.101]) {
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), mat('#D8DCE0', { metalness: 0.9, roughness: 0.2 }));
      r.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      r.position.set(x, 0.0, z);
      g.add(r);
    }
  }
  g.userData.edge = new THREE.Vector3(0, -0.31, -1.6); // a point on the cutting edge
  return shadowAll(g);
}

export function makeSpoon() {
  // wooden spoon: a long, slightly flattened handle widening into a shallow oval bowl
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTex(), color: '#E2B07A', roughness: 0.6 });
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2(0.055 + 0.03 * t + (t > 0.9 ? (t - 0.9) * 0.3 : 0), -1.3 + t * 2.6)); }
  pts.unshift(new THREE.Vector2(0.001, -1.3)); pts.push(new THREE.Vector2(0.001, 1.3));
  const hg = new THREE.LatheGeometry(pts, 12);
  hg.scale(1, 1, 0.7);
  const h = new THREE.Mesh(hg, wood);
  h.rotation.x = -Math.PI / 2;
  h.position.z = -0.9;
  g.add(h);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.25, 10), wood);
  neck.rotation.x = Math.PI / 2; neck.position.z = -2.2;
  g.add(neck);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wood);
  bowl.scale.set(0.95, 0.32, 1.35);
  bowl.position.set(0, 0.05, -2.62);
  g.add(bowl);
  const dish = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), new THREE.MeshStandardMaterial({ map: woodTex(), color: '#C9935C', roughness: 0.7 }));
  dish.rotation.x = -Math.PI / 2; dish.scale.set(0.95, 1.35, 1); dish.position.set(0, 0.045, -2.62);
  g.add(dish);
  g.userData.tip = new THREE.Vector3(0, 0, -2.7);
  return shadowAll(g);
}

export function makeSpatula() {
  // fish-slice style spatula: rounded handle, angled neck, slotted head
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 1.5, 4, 10), mat(COLORS.handle, { roughness: 0.45 }));
  h.rotation.x = Math.PI / 2;
  h.position.z = -0.6;
  g.add(h);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.5), mat('#C8CED3', { metalness: 0.7, roughness: 0.3 }));
  neck.position.set(0, -0.02, -1.55);
  g.add(neck);
  const sh = new THREE.Shape();
  sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0.4, 0.75); sh.quadraticCurveTo(0.4, 0.85, 0.3, 0.85); sh.lineTo(-0.3, 0.85); sh.quadraticCurveTo(-0.4, 0.85, -0.4, 0.75); sh.lineTo(-0.3, 0);
  for (let i = 0; i < 3; i++) {
    const x = -0.18 + i * 0.18, hole = new THREE.Shape();
    hole.moveTo(x - 0.03, 0.15); hole.lineTo(x + 0.03, 0.15); hole.lineTo(x + 0.03, 0.7); hole.lineTo(x - 0.03, 0.7); hole.lineTo(x - 0.03, 0.15);
    sh.holes.push(hole);
  }
  const hg = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false });
  hg.rotateX(Math.PI / 2);
  const head = new THREE.Mesh(hg, mat('#2E3236', { roughness: 0.45 }));
  head.position.set(0, -0.02, -1.75);
  head.rotation.y = Math.PI;
  head.position.z = -1.78;
  g.add(head);
  return shadowAll(g);
}

export function makeFork() {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.6, roughness: 0.3 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.4), steel);
  h.position.z = -0.4;
  g.add(h);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.5), steel);
    t.position.set(-0.09 + i * 0.06, 0, -1.3);
    g.add(t);
  }
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.15), steel);
  neck.position.z = -1.07;
  g.add(neck);
  return shadowAll(g);
}

export function makeWhisk() {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.6, roughness: 0.3 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 10), mat(COLORS.handle));
  h.rotation.x = Math.PI / 2; h.position.z = -0.2;
  g.add(h);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 6, 20, Math.PI), steel);
    loop.rotation.set(0, Math.PI / 2, (i / 4) * Math.PI);
    const holder = new THREE.Group();
    holder.add(loop);
    holder.rotation.z = (i / 4) * Math.PI;
    holder.position.z = -0.75;
    loop.rotation.set(Math.PI / 2, 0, 0);
    loop.scale.set(1, 2.2, 1);
    holder.add(loop);
    g.add(holder);
  }
  return shadowAll(g);
}

export function makeTongs() {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.6, roughness: 0.35 });
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 2.3), steel);
    arm.position.set(s * 0.12, 0, -0.9);
    arm.rotation.y = -s * 0.04;
    g.add(arm);
  }
  return shadowAll(g);
}

export function makeGrater() {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.5, roughness: 0.4 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 1.6), steel);
  plate.position.z = -1.0;
  g.add(plate);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.5), mat(COLORS.handle));
  h.position.z = 0.0;
  g.add(h);
  for (let i = 0; i < 6; i++) {
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), mat('#8C9198'));
    hole.position.set(0, 0.005, -0.4 - i * 0.22);
    g.add(hole);
  }
  return shadowAll(g);
}

export function makeLadle() {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.6, roughness: 0.3 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), steel);
  h.rotation.x = Math.PI / 2; h.position.z = -0.9;
  g.add(h);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(COLORS.steel, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
  cup.position.z = -2.25;
  g.add(cup);
  return shadowAll(g);
}

// ---------- Kitchen furniture ----------

export function makeBoard(w = 4.0, d = 2.8) {
  // end-grain-free wooden board with rounded corners, soft grain and a juice groove
  const g = new THREE.Group();
  const r = 0.22;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -d / 2); sh.lineTo(w / 2 - r, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  sh.lineTo(w / 2, d / 2 - r); sh.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); sh.lineTo(-w / 2 + r, d / 2);
  sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); sh.lineTo(-w / 2, -d / 2 + r); sh.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);
  // top-down UVs so the grain runs along the board
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getZ(i) / d + 0.5);
  const tex = woodTex();
  const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 }));
  top.position.y = 0.03;
  top.receiveShadow = true; top.castShadow = true;
  g.add(top);
  // juice groove: a thin darker rounded rectangle just inside the edge
  const gw = w - 0.45, gd = d - 0.45, gr = 0.3;
  const outer = new THREE.Shape(), inner = new THREE.Shape();
  const rr = (P, W, D, R) => { P.moveTo(-W / 2 + R, -D / 2); P.lineTo(W / 2 - R, -D / 2); P.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + R); P.lineTo(W / 2, D / 2 - R); P.quadraticCurveTo(W / 2, D / 2, W / 2 - R, D / 2); P.lineTo(-W / 2 + R, D / 2); P.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - R); P.lineTo(-W / 2, -D / 2 + R); P.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + R, -D / 2); };
  rr(outer, gw, gd, gr); rr(inner, gw - 0.07, gd - 0.07, gr - 0.035);
  outer.holes.push(inner);
  const groove = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.002, bevelEnabled: false, curveSegments: 6 }), mat('#B4875A', { roughness: 0.9 }));
  groove.rotation.x = -Math.PI / 2; groove.position.y = 0.184;
  g.add(groove);
  g.userData.top = 0.18;
  return g;
}

/**
 * Cooking vessels. Each returns a group with userData { radius, floor, rim } in local units.
 * types: frypan, casserole, saucepan, pot, bowl, plate, colander, mug, tray
 */
export function makeVessel(type) {
  const g = new THREE.Group();
  let radius = 1, floor = 0.1, rim = 0.5;
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (type === 'frypan' || type === 'casserole' || type === 'saucepan' || type === 'pot') {
    const spec = {
      frypan: { r: 1.45, h: 0.38, color: COLORS.pan, inner: COLORS.panInner },
      casserole: { r: 1.5, h: 0.95, color: COLORS.castIron, inner: '#E9E3D6' },
      saucepan: { r: 1.05, h: 0.85, color: COLORS.steel, inner: '#A9AEB4' },
      pot: { r: 1.45, h: 1.35, color: COLORS.steel, inner: '#A9AEB4' },
    }[type];
    const metal = type === 'saucepan' || type === 'pot';
    const outer = mat(spec.color, metal ? { metalness: 0.55, roughness: 0.35 } : { roughness: 0.45 });
    const inner = mat(spec.inner, metal ? { metalness: 0.4, roughness: 0.45 } : { roughness: 0.7 });
    const wall = add(new THREE.Mesh(new THREE.CylinderGeometry(spec.r, spec.r * (type === 'frypan' ? 0.85 : 0.97), spec.h, 40, 1, true), outer));
    wall.position.y = spec.h / 2;
    const innerWall = add(new THREE.Mesh(new THREE.CylinderGeometry(spec.r - 0.06, spec.r * (type === 'frypan' ? 0.85 : 0.97) - 0.06, spec.h, 40, 1, true), inner));
    innerWall.material = inner.clone(); innerWall.material.side = THREE.BackSide;
    innerWall.position.y = spec.h / 2;
    const lip = add(new THREE.Mesh(new THREE.TorusGeometry(spec.r - 0.03, 0.04, 6, 40), outer));
    lip.rotation.x = Math.PI / 2; lip.position.y = spec.h;
    const base = add(new THREE.Mesh(new THREE.CylinderGeometry(spec.r * (type === 'frypan' ? 0.85 : 0.97) - 0.05, spec.r * (type === 'frypan' ? 0.85 : 0.97), 0.08, 40), inner));
    base.position.y = 0.04;
    radius = spec.r * (type === 'frypan' ? 0.85 : 0.95) - 0.08;
    floor = 0.09;
    rim = spec.h;
    if (type === 'frypan' || type === 'saucepan') {
      const hg = new THREE.CapsuleGeometry(0.1, 2.0, 4, 12);
      hg.rotateX(Math.PI / 2); hg.scale(1.3, 0.85, 1);
      const handle = add(new THREE.Mesh(hg, mat(COLORS.handle, { roughness: 0.45 })));
      handle.position.set(0, spec.h * 0.75, spec.r + 1.05);
      handle.rotation.x = -0.12;
      g.userData.handle = handle;
    } else {
      for (const s of [-1, 1]) {
        const ear = add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 14, Math.PI), outer));
        ear.rotation.set(Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
        ear.position.set(s * (spec.r + 0.02), spec.h * 0.85, 0);
      }
    }
  } else if (type === 'bowl') {
    radius = 0.62; rim = 0.5; floor = 0.08;
    const b = add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(COLORS.bowl, { side: THREE.DoubleSide, roughness: 0.5 })));
    b.scale.set(1, 0.72, 1);
    b.position.y = 0.54;
    const foot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 20), mat(COLORS.bowl)));
    foot.position.y = 0.0;
    floor = 0.12;
  } else if (type === 'bigbowl') {
    radius = 1.0; rim = 0.75; floor = 0.12;
    const b = add(new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#DCE3E8', { side: THREE.DoubleSide, roughness: 0.45 })));
    b.scale.set(1, 0.68, 1);
    b.position.y = 0.78;
  } else if (type === 'plate') {
    radius = 1.05; rim = 0.12; floor = 0.07;
    const p = add(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.9, 0.1, 40), mat(COLORS.plate, { roughness: 0.4 })));
    p.position.y = 0.05;
    const well = add(new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), mat('#F7F4EE', { roughness: 0.4 })));
    well.rotation.x = -Math.PI / 2; well.position.y = 0.101;
  } else if (type === 'colander') {
    radius = 1.05; rim = 0.7; floor = 0.12;
    const c = add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#E8EDF0', { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 })));
    c.scale.set(1, 0.62, 1); c.position.y = 0.74;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const hole = add(new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), mat('#9AA3AA')));
      hole.position.set(Math.cos(a) * 0.55, 0.2, Math.sin(a) * 0.55);
      hole.rotation.x = -Math.PI / 2;
    }
  } else if (type === 'mug') {
    radius = 0.38; rim = 0.95; floor = 0.06;
    const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.95, 24, 1, true), mat('#E9D9C2', { side: THREE.DoubleSide })));
    m.position.y = 0.475;
    const b = add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), mat('#E9D9C2')));
    b.rotation.x = -Math.PI / 2; b.position.y = 0.05;
    const h = add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), mat('#E9D9C2')));
    h.position.set(0.55, 0.5, 0);
  } else if (type === 'tray') {
    radius = 1.6; rim = 0.2; floor = 0.06;
    const t = add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 2.8), mat('#6E747B', { metalness: 0.4, roughness: 0.5 })));
    t.position.y = 0.04;
    for (const [w, d, x, z] of [[4.0, 0.08, 0, -1.36], [4.0, 0.08, 0, 1.36], [0.08, 2.8, -1.96, 0], [0.08, 2.8, 1.96, 0]]) {
      const e = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), mat('#6E747B', { metalness: 0.4, roughness: 0.5 })));
      e.position.set(x, 0.11, z);
    }
    g.userData.rect = [3.6, 2.4];
  }
  g.userData.type = type;
  g.userData.radius = radius;
  g.userData.floor = floor;
  g.userData.rim = rim;
  return g;
}

export function makeLid(r = 1.5) {
  const g = new THREE.Group();
  const l = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 10, 0, Math.PI * 2, 0, 0.45), mat('#C9D3DA', { transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.2 }));
  l.scale.y = 0.6;
  l.position.y = -r * 0.6 * Math.cos(0.45);
  g.add(l);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat(COLORS.handle));
  knob.position.y = r * 0.6 * (1 - Math.cos(0.45)) + 0.05;
  g.add(knob);
  return shadowAll(g);
}

// ---------- Whole ingredients ----------

export function makeWhole(item) {
  // Each lies along X with the end that gets cut first on the right (+X).
  const g = new THREE.Group();
  const add = (geo, m, opts) => { const mesh = new THREE.Mesh(geo, m.isMaterial ? m : mat(m, opts)); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const tex = (map, opts = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...opts });
  switch (item) {
    case 'onion':
    case 'redonion': {
      // half an onion, cut side down, papery skin with root-to-tip stripes; rings on the cut end
      const red = item === 'redonion';
      const skin = red ? skinTex('red', '#7E2B50', '#4F1430', '#B4628A') : skinTex('brown', '#C98E4A', '#8A5524', '#EBC48A');
      const dg = new THREE.SphereGeometry(0.62, 28, 16, 0, Math.PI);
      dg.rotateZ(Math.PI / 2); // poles (root and tip) now at the ends, so the stripes run lengthways
      dg.rotateX(-Math.PI / 2); // keep the top half: cut side down on the board
      const dome = add(dg, tex(skin, { roughness: 0.55 }));
      dome.scale.set(1.1, 0.95, 0.92);
      // root tuft on the left, dry tip on the right
      const root = add(new THREE.CylinderGeometry(0.1, 0.13, 0.08, 10), red ? '#5A2A36' : '#8A6A44');
      root.rotation.z = Math.PI / 2; root.position.set(-0.68, 0.12, 0);
      const ringMap = cutFaceTex('rings', red ? '#7B2550' : '#D8B88A', red ? '#F2DDE8' : '#F6EED6');
      const cut = add(new THREE.CircleGeometry(0.6, 28, -Math.PI / 2, Math.PI), tex(ringMap, { roughness: 0.35 }));
      cut.rotation.y = Math.PI / 2; cut.scale.set(0.92, 0.95, 1); cut.position.set(0.66, 0.0, 0);
      return { group: g, color: red ? '#E9C6D7' : COLORS.onion, w: 1.35 };
    }
    case 'springonion': {
      for (let i = 0; i < 3; i++) {
        const o = new THREE.Group();
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.75, 10), mat('#F3F2E2', { roughness: 0.4 }));
        w.rotation.z = Math.PI / 2; w.position.set(0.8, 0, 0);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#F6F5E8', { roughness: 0.4 }));
        bulb.position.set(1.18, 0, 0); bulb.scale.set(1.2, 1, 1);
        const roots = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.14, 8), mat('#E2DCC4'));
        roots.rotation.z = Math.PI / 2; roots.position.set(1.32, 0, 0);
        const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 1.6, 10), mat('#5E9E38', { roughness: 0.5 }));
        gr.rotation.z = Math.PI / 2; gr.position.set(-0.4, 0, 0);
        const fade = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.075, 0.2, 10), mat('#B5D28A', { roughness: 0.5 }));
        fade.rotation.z = Math.PI / 2; fade.position.set(0.37, 0, 0);
        o.add(w, bulb, roots, gr, fade);
        o.position.set(0, 0.08, (i - 1) * 0.17); o.rotation.y = (i - 1) * 0.04;
        shadowAll(o); g.add(o);
      }
      return { group: g, color: '#8DBE5A', w: 2.4 };
    }
    case 'ginger': {
      const m = tex(mottleTex('ginger', { base: '#D9B27C', spots: ['rgba(120,80,40,0.25)', 'rgba(250,230,190,0.4)'], n: 500, size: [1, 4] }));
      for (let i = 0; i < 4; i++) {
        const k = add(lumpy(new THREE.SphereGeometry(0.2, 14, 10), 0.15, 5, i), m);
        k.scale.set(1.6, 0.8, 1); k.position.set(-0.35 + i * 0.25, 0.15, (i % 2) * 0.2 - 0.1); k.rotation.y = i * 0.6;
      }
      return { group: g, color: '#EED9A4', w: 1.0 };
    }
    case 'carrot': {
      // tapered, with faint growth rings along its length and a green stalk stub on the fat end
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const r = (0.05 + 0.19 * Math.pow(1 - t, 0.8)) * (1 + 0.04 * Math.sin(t * 60));
        pts.push(new THREE.Vector2(r, t * 2.0 - 1.0));
      }
      pts.push(new THREE.Vector2(0.001, 1.0));
      pts.unshift(new THREE.Vector2(0.001, -1.0));
      const geo = new THREE.LatheGeometry(pts, 18);
      const c = add(geo, mat(COLORS.carrot, { roughness: 0.5 }));
      c.rotation.z = -Math.PI / 2; c.position.y = 0.2; // fat end on the left, tip on the right
      for (let i = 0; i < 4; i++) {
        const st = add(new THREE.CylinderGeometry(0.025, 0.035, 0.35, 6), '#4E8A2E');
        st.rotation.z = Math.PI / 2 + (i - 1.5) * 0.25; st.rotation.y = (i - 1.5) * 0.3;
        st.position.set(-1.12, 0.22, (i - 1.5) * 0.04);
      }
      return { group: g, color: COLORS.carrot, w: 2.0 };
    }
    case 'celery': {
      // a curved stalk: a "U" cross-section with ridges, leaves at the top end
      const sh = new THREE.Shape();
      sh.absarc(0, 0, 0.2, Math.PI + 0.25, -0.25, false);
      sh.absarc(0, 0, 0.13, -0.3, Math.PI + 0.3, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false, curveSegments: 10 });
      geo.translate(0, 0, -1.05);
      const stalk = add(geo, mat(COLORS.celery, { roughness: 0.45 }));
      stalk.rotation.set(Math.PI, Math.PI / 2, 0); // hollow side down, along X
      stalk.position.y = 0.2;
      for (let i = 0; i < 5; i++) {
        const rib = add(new THREE.CylinderGeometry(0.015, 0.015, 2.1, 5), '#93B85A');
        rib.rotation.z = Math.PI / 2; const a = 0.5 + i * 0.5;
        rib.position.set(0, 0.2 + Math.sin(a) * 0.195, Math.cos(a) * 0.195);
      }
      for (let i = 0; i < 5; i++) {
        const lf = add(new THREE.CircleGeometry(0.2, 7), mat('#6E9E3C', { side: THREE.DoubleSide }));
        lf.rotation.x = -Math.PI / 2; lf.scale.set(1.2, 0.8, 1);
        lf.position.set(-1.2 - (i % 2) * 0.2, 0.3, (i - 2) * 0.13);
      }
      return { group: g, color: COLORS.celery, w: 2.2 };
    }
    case 'courgette': {
      const skin = skinTex('courgette', '#3C6A2A', '#2C5220', '#7FA35A');
      const geo = new THREE.CapsuleGeometry(0.28, 1.6, 6, 18);
      geo.rotateZ(Math.PI / 2);
      const c = add(geo, tex(skin, { roughness: 0.35 }));
      c.position.y = 0.28;
      const stem = add(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8), '#7A8A4A');
      stem.rotation.z = Math.PI / 2; stem.position.set(-1.15, 0.28, 0);
      const cut = add(new THREE.CircleGeometry(0.28, 20), tex(cutFaceTex('seeds', '#3C6A2A', '#EEF0CC')));
      cut.rotation.y = Math.PI / 2; cut.position.set(1.08, 0.28, 0);
      return { group: g, color: COLORS.courgette, w: 2.1 };
    }
    case 'pepper': {
      // four soft lobes, glossy, with a green stalk
      const geo = new THREE.SphereGeometry(0.6, 32, 20);
      const p = geo.attributes.position; const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const a = Math.atan2(v.z, v.x);
        const k = 1 + 0.08 * Math.cos(a * 4) * (0.5 + 0.5 * Math.max(0, -v.y / 0.6));
        v.x *= k; v.z *= k; if (v.y < -0.3) v.y *= 0.85;
        p.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      const body = add(geo, mat(COLORS.pepper, { roughness: 0.22 }));
      body.scale.set(1, 0.85, 0.95); body.position.y = 0.48;
      const stem = add(new THREE.CylinderGeometry(0.05, 0.11, 0.3, 8), '#3F6E26');
      stem.position.set(0, 1.0, 0); stem.rotation.z = 0.25;
      const cap = add(new THREE.CylinderGeometry(0.16, 0.2, 0.05, 10), '#4E7A2E');
      cap.position.set(0, 0.92, 0);
      return { group: g, color: COLORS.pepper, w: 1.2 };
    }
    case 'mushroom': {
      const capTex = mottleTex('mushcap', { base: '#C9A27C', spots: ['rgba(120,80,50,0.25)', 'rgba(250,235,215,0.35)'], n: 400, size: [1, 6] });
      for (let i = 0; i < 3; i++) {
        const cap = add(new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), tex(capTex, { roughness: 0.7 }));
        cap.position.set(-0.5 + i * 0.5, 0.12, (i % 2) * 0.16 - 0.05); cap.scale.set(1, 0.72, 1);
        const rim = add(new THREE.TorusGeometry(0.33, 0.035, 6, 20), '#D9BFA0');
        rim.rotation.x = Math.PI / 2; rim.position.copy(cap.position); rim.position.y = 0.13;
      }
      return { group: g, color: COLORS.mushroom, w: 1.5 };
    }
    case 'garlic': {
      // peeled cloves: plump teardrops, slightly curved, ivory
      for (let i = 0; i < 3; i++) {
        const pts = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.15 * (1 - t * 0.35) + 0.001, t * 0.55 - 0.27)); }
        const geo = new THREE.LatheGeometry(pts, 14);
        geo.scale(1, 1, 0.75);
        const c = add(geo, mat(COLORS.garlic, { roughness: 0.35 }));
        c.rotation.z = Math.PI / 2; c.rotation.x = 0.3;
        c.position.set(-0.3 + i * 0.3, 0.12, (i % 2) * 0.12 - 0.05);
        const tip = add(new THREE.SphereGeometry(0.03, 6, 4), '#D8CDB0'); tip.position.set(-0.3 + i * 0.3 + 0.28, 0.12, (i % 2) * 0.12 - 0.05);
      }
      return { group: g, color: COLORS.garlic, w: 0.9 };
    }
    case 'chicken': {
      const m = tex(mottleTex('chicken', { base: '#EFC1A6', spots: ['rgba(255,240,225,0.6)', 'rgba(220,140,120,0.25)'], n: 160, size: [3, 14] }), { roughness: 0.45 });
      const c = add(lumpy(new THREE.SphereGeometry(0.5, 20, 14), 0.12, 3, 4), m);
      c.scale.set(1.3, 0.4, 1); c.position.y = 0.18;
      return { group: g, color: COLORS.chicken, w: 1.3 };
    }
    case 'potato': {
      const m = tex(mottleTex('potato', { base: '#D2B27A', spots: ['rgba(110,80,40,0.35)', 'rgba(240,220,170,0.4)'], n: 260, size: [1, 4] }), { roughness: 0.8 });
      const c = add(lumpy(new THREE.SphereGeometry(0.55, 22, 16), 0.09, 3, 2), m);
      c.scale.set(1.35, 0.85, 1); c.position.y = 0.45;
      return { group: g, color: '#F2E3B3', w: 1.4 };
    }
    case 'tomato': {
      const geo = new THREE.SphereGeometry(0.45, 24, 16);
      const p = geo.attributes.position; const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x); const k = 1 + 0.04 * Math.cos(a * 5); v.x *= k; v.z *= k; if (v.y > 0.38) v.y = 0.38 + (v.y - 0.38) * 0.3; p.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals();
      const c = add(geo, mat(COLORS.tomato, { roughness: 0.2 }));
      c.scale.set(1, 0.85, 1); c.position.y = 0.38;
      for (let i = 0; i < 5; i++) {
        const sep = add(new THREE.CircleGeometry(0.09, 3), mat('#4E7A2E', { side: THREE.DoubleSide }));
        sep.rotation.x = -Math.PI / 2; sep.scale.set(0.5, 1.6, 1); sep.rotation.z = (i / 5) * Math.PI * 2;
        sep.position.set(Math.sin((i / 5) * Math.PI * 2) * 0.08, 0.74, Math.cos((i / 5) * Math.PI * 2) * 0.08);
      }
      return { group: g, color: COLORS.tomato, w: 0.9 };
    }
    default: {
      const c = add(new THREE.SphereGeometry(0.4, 12, 10), '#ccc');
      c.position.y = 0.35;
      return { group: g, color: '#ccc', w: 0.8 };
    }
  }
}

export function makeBottle(color = '#7C9A4B', liquid = COLORS.oil) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 18), mat(color, { roughness: 0.25, transparent: true, opacity: 0.9 }));
  body.position.z = 0.0; body.rotation.x = Math.PI / 2;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 0.5, 14), mat(color, { roughness: 0.25 }));
  neck.rotation.x = -Math.PI / 2; neck.position.z = -1.05;
  g.add(neck);
  g.userData.spout = new THREE.Vector3(0, 0, -1.3);
  g.userData.liquid = liquid;
  return shadowAll(g);
}

export function makeJug(liquid = COLORS.stock) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.1, 20, 1, true), mat('#EDF2F5', { transparent: true, opacity: 0.6, roughness: 0.1, side: THREE.DoubleSide }));
  body.position.y = 0.55;
  g.add(body);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.43, 0.7, 20), mat(liquid, { roughness: 0.3 }));
  fill.position.y = 0.38;
  g.add(fill);
  g.userData.fill = fill;
  g.userData.spout = new THREE.Vector3(0, 1.1, -0.5);
  return shadowAll(g);
}

export function makeTin(label = '#C9412A') {
  const g = new THREE.Group();
  const steel = mat(COLORS.steel, { metalness: 0.75, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 24, 1, true), steel);
  body.position.y = 0.5;
  g.add(body);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.426, 0.426, 0.66, 24, 1, true), mat(label, { roughness: 0.5 }));
  lab.position.y = 0.48;
  g.add(lab);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.428, 0.428, 0.12, 24, 1, true), mat('#F3EBD9'));
  band.position.y = 0.5;
  g.add(band);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), steel);
  base.rotation.x = Math.PI / 2; base.position.y = 0.0;
  g.add(base);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.025, 6, 28), steel);
  rimT.rotation.x = Math.PI / 2; rimT.position.y = 1.0;
  g.add(rimT);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), mat(COLORS.sauce, { roughness: 0.3 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.95;
  g.add(top);
  g.userData.spout = new THREE.Vector3(0, 1.0, -0.4);
  return shadowAll(g);
}

export function makeEgg() {
  const g = new THREE.Group();
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat('#F2E2C9', { roughness: 0.5 }));
  e.scale.set(1, 1.3, 1);
  g.add(e);
  return shadowAll(g);
}

export function makeShell() {
  const g = new THREE.Group();
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#F2E2C9', { roughness: 0.5, side: THREE.DoubleSide }));
  e.scale.set(1, 1.3, 1);
  g.add(e);
  return shadowAll(g);
}

export function makeBread() {
  const g = new THREE.Group();
  const crust = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.4), mat('#C48A4A'));
  crust.position.y = 0.09;
  g.add(crust);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.19, 1.25), mat('#F1DEB3'));
  inner.position.y = 0.09;
  g.add(inner);
  g.userData.inner = inner;
  return shadowAll(g);
}

export function makeBayLeaf() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), mat(COLORS.bay));
  m.scale.set(0.35, 0.05, 1);
  return m;
}
