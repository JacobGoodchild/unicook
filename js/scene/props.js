// Simple, stylised 3D props built from basic shapes. 1 world unit = roughly 10 cm.
import * as THREE from '../vendor/three.js';
import { COLORS } from '../data/colors.js';

const matCache = new Map();
/** Shared matte material by colour (and options). */
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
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
  // handle sits in the palm; the blade runs forward (-Z) with its edge pointing down.
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 1.0), mat(COLORS.handle, { roughness: 0.5 }));
  handle.position.z = 0.1;
  g.add(handle);
  const steel = mat('#DDE2E6', { metalness: 0.55, roughness: 0.28 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 2.0), steel);
  blade.position.set(0, -0.08, -1.4);
  g.add(blade);
  const tipShape = new THREE.Shape();
  tipShape.moveTo(0, 0); tipShape.lineTo(0.46, 0); tipShape.quadraticCurveTo(0.3, 0.45, 0.0, 0.55); tipShape.lineTo(0, 0);
  const tip = new THREE.Mesh(new THREE.ExtrudeGeometry(tipShape, { depth: 0.035, bevelEnabled: false }), steel);
  // shape x -> down (y), shape y -> forward (-z)
  tip.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  tip.position.set(-0.0175, 0.15, -2.4);
  const tipHolder = new THREE.Group();
  tipHolder.add(tip);
  g.add(tipHolder);
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.08), mat('#AEB4BA', { metalness: 0.6, roughness: 0.3 }));
  bolster.position.set(0, -0.05, -0.4);
  g.add(bolster);
  g.userData.edge = new THREE.Vector3(0, -0.31, -1.6); // a point on the cutting edge
  return shadowAll(g);
}

export function makeSpoon() {
  // wooden spoon: handle from grip forward, bowl at the far end
  const g = new THREE.Group();
  const wood = mat(COLORS.wood, { roughness: 0.6 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 10), wood);
  h.rotation.x = Math.PI / 2;
  h.position.z = -0.9;
  g.add(h);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), wood);
  bowl.scale.set(0.9, 0.3, 1.3);
  bowl.position.z = -2.4;
  g.add(bowl);
  g.userData.tip = new THREE.Vector3(0, 0, -2.45);
  return shadowAll(g);
}

export function makeSpatula() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 10), mat(COLORS.handle));
  h.rotation.x = Math.PI / 2;
  h.position.z = -0.7;
  g.add(h);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.85), mat('#30343A', { roughness: 0.5 }));
  head.position.z = -2.2;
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
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), mat(COLORS.board, { roughness: 0.85 }));
  top.position.y = 0.09;
  top.receiveShadow = true; top.castShadow = true;
  g.add(top);
  // grain lines
  for (let i = 0; i < 7; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(w * (0.5 + ((i * 37) % 40) / 100), 0.002, 0.02), mat(COLORS.boardEdge));
    line.position.set(((i * 53) % 10) / 10 - 0.5, 0.181, -d / 2 + 0.3 + i * (d - 0.6) / 6);
    g.add(line);
  }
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
      const handle = add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 2.2), mat(COLORS.handle, { roughness: 0.5 })));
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
  const g = new THREE.Group();
  const add = (geo, color, opts) => { const m = new THREE.Mesh(geo, mat(color, opts)); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  switch (item) {
    case 'onion': {
      const half = add(new THREE.SphereGeometry(0.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), COLORS.onionSkin, { roughness: 0.6 });
      half.scale.set(1.1, 0.95, 0.9);
      return { group: g, color: COLORS.onion, w: 1.3 };
    }
    case 'redonion': {
      const half = add(new THREE.SphereGeometry(0.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#7A2F4E', { roughness: 0.6 });
      half.scale.set(1.1, 0.95, 0.9);
      return { group: g, color: '#C98AA8', w: 1.3 };
    }
    case 'springonion': {
      const w = add(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), '#F1F0E0');
      w.rotation.z = Math.PI / 2; w.position.set(0.75, 0.08, 0);
      const gr = add(new THREE.CylinderGeometry(0.075, 0.06, 1.5, 8), '#6FA544');
      gr.rotation.z = Math.PI / 2; gr.position.set(-0.35, 0.08, 0);
      return { group: g, color: '#8DBE5A', w: 2.2 };
    }
    case 'ginger': {
      for (let i = 0; i < 3; i++) {
        const k = add(new THREE.SphereGeometry(0.2, 10, 8), '#D8B07A');
        k.scale.set(1.5, 0.8, 1); k.position.set(-0.3 + i * 0.3, 0.15, (i % 2) * 0.15 - 0.05);
      }
      return { group: g, color: '#EED9A4', w: 1.0 };
    }
    case 'carrot': {
      const c = add(new THREE.CylinderGeometry(0.22, 0.1, 2.0, 14), COLORS.carrot);
      c.rotation.z = Math.PI / 2; c.position.y = 0.2;
      return { group: g, color: COLORS.carrot, w: 2.0 };
    }
    case 'celery': {
      const c = add(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 10, 1, false, 0, Math.PI * 1.3), COLORS.celery, { side: THREE.DoubleSide });
      c.rotation.z = Math.PI / 2; c.position.y = 0.1;
      return { group: g, color: COLORS.celery, w: 2.2 };
    }
    case 'courgette': {
      const c = add(new THREE.CapsuleGeometry(0.28, 1.6, 6, 14), COLORS.courgetteSkin);
      c.rotation.z = Math.PI / 2; c.position.y = 0.28;
      return { group: g, color: COLORS.courgette, w: 2.1 };
    }
    case 'pepper': {
      const p = add(new THREE.SphereGeometry(0.6, 18, 14), COLORS.pepper, { roughness: 0.35 });
      p.scale.set(1, 0.75, 0.9); p.position.y = 0.42;
      const stem = add(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), '#4E7A2E');
      stem.position.set(0, 0.88, 0);
      return { group: g, color: COLORS.pepper, w: 1.2 };
    }
    case 'mushroom': {
      for (let i = 0; i < 3; i++) {
        const cap = add(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), COLORS.mushroomCap);
        cap.position.set(-0.5 + i * 0.5, 0.15, (i % 2) * 0.15);
        cap.scale.set(1, 0.7, 1);
      }
      return { group: g, color: COLORS.mushroom, w: 1.5 };
    }
    case 'garlic': {
      for (let i = 0; i < 3; i++) {
        const c = add(new THREE.SphereGeometry(0.16, 10, 8), COLORS.garlic);
        c.scale.set(1.6, 0.8, 1);
        c.position.set(-0.3 + i * 0.3, 0.12, (i % 2) * 0.1);
      }
      return { group: g, color: COLORS.garlic, w: 0.9 };
    }
    case 'chicken': {
      const c = add(new THREE.SphereGeometry(0.5, 14, 10), COLORS.chicken);
      c.scale.set(1.3, 0.4, 1); c.position.y = 0.18;
      return { group: g, color: COLORS.chicken, w: 1.3 };
    }
    case 'potato': {
      const c = add(new THREE.SphereGeometry(0.55, 16, 12), COLORS.potato);
      c.scale.set(1.35, 0.85, 1); c.position.y = 0.45;
      return { group: g, color: '#F2E3B3', w: 1.4 };
    }
    case 'tomato': {
      const c = add(new THREE.SphereGeometry(0.45, 16, 12), COLORS.tomato, { roughness: 0.35 });
      c.scale.set(1, 0.85, 1); c.position.y = 0.38;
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
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20), mat(COLORS.steel, { metalness: 0.6, roughness: 0.3 }));
  body.position.y = 0.5;
  g.add(body);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.62, 20), mat(label));
  lab.position.y = 0.5;
  g.add(lab);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), mat(COLORS.sauce));
  top.rotation.x = -Math.PI / 2; top.position.y = 1.0;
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
