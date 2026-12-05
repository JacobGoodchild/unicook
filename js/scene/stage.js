// The 3D kitchen bench: renderer, camera, lights, fixed furniture, hands, and the action player.
import * as THREE from '../vendor/three.js';
import { mat, COLORS, makeHand, makeBoard, makeVessel } from './props.js';
import { clamp, lerp, ease } from './anim.js';
import { Contents, Steam, Sprinkles, Stream } from './kit.js';
import { mottleTex } from './looks.js';
import { ACTIONS } from './actions.js';

// Where things live on the bench (x right, z towards the viewer).
export const SPOTS = {
  board: [-3.0, 0.9],
  bowls: [[-4.3, -2.55], [-2.85, -2.55], [-1.4, -2.55], [0.05, -2.55], [-3.55, -1.2], [-2.1, -1.2]],
  FL: [2.5, 1.0], FR: [4.95, 1.0], BL: [2.5, -1.45], BR: [4.95, -1.45],
  sink: [-6.6, -0.9],
  plate: [-0.1, 2.4],
  side: [0.0, 0.9],
  oven: [7.3, 0.3],
  tray: [3.7, 0.3],
  side2: [0.1, -1.0],
};

const FOCUS = {
  board: { c: [-3.0, 0.7], s: [5.4, 4.0] },
  FL: { c: [2.5, 1.0], s: [5.0, 4.2] },
  BR: { c: [4.8, -1.0], s: [5.0, 4.2] },
  BL: { c: [2.6, -1.25], s: [5.0, 4.4] },
  hob: { c: [3.6, -0.1], s: [6.6, 5.4] },
  sink: { c: [-5.6, -0.4], s: [6.0, 4.6] },
  plate: { c: [-0.1, 2.0], s: [4.4, 3.6] },
  bowls: { c: [-1.8, -1.6], s: [7.0, 4.6] },
  bench: { c: [-1.0, -0.4], s: [10.5, 7.0] },
  wide: { c: [0, -0.2], s: [15.5, 8.0] },
  oven: { c: [5.6, 0.0], s: [7.6, 5.6] },
  tray: { c: [3.7, 0.4], s: [5.6, 4.4] },
  sinkhob: { c: [-1.6, 0.0], s: [12.0, 6.5] },
  bowlsFront: { c: [0.2, 0.6], s: [4.4, 3.6] },
  FLplate: { c: [1.4, 1.2], s: [6.4, 4.4] },
};

const REST = {
  R: { p: [6.5, 3.2, 5.5], r: [0, 0.6, 0], g: 0.2, th: 0.3 },
  L: { p: [-6.5, 3.2, 5.5], r: [0, -0.6, 0], g: 0.2, th: 0.3 },
};

class HandCtl {
  constructor(hand, rest) {
    this.hand = hand;
    this.rest = rest;
    this.cur = structuredClone(rest);
    this.snap = structuredClone(rest);
    this.tgt = null;
    this.used = false;
  }
  /** Called by actions each frame. p position, r rotation [pitch, yaw, roll], g grip, th thumb. */
  set({ p, r = [0, 0, 0], g = 0.2, th = 0.3 }) {
    this.tgt = { p, r, g, th };
    this.used = true;
  }
  apply(blend, dt) {
    let t;
    if (this.used && !this.lastUsed) { this.snapshot(); this.local = 0; }
    this.local = (this.local ?? 1) + dt / 0.45;
    if (this.local < 1) blend = Math.min(blend, this.local);
    this.lastUsed = this.used;
    if (this.used && this.tgt) {
      const b = ease.inOut(clamp(blend));
      t = {
        p: this.snap.p.map((v, i) => lerp(v, this.tgt.p[i], b)),
        r: this.snap.r.map((v, i) => lerp(v, this.tgt.r[i], b)),
        g: lerp(this.snap.g, this.tgt.g, b),
        th: lerp(this.snap.th, this.tgt.th, b),
      };
    } else {
      const k = 1 - Math.exp(-dt * 4);
      const c = this.cur, r = this.rest;
      t = { p: c.p.map((v, i) => lerp(v, r.p[i], k)), r: c.r.map((v, i) => lerp(v, r.r[i], k)), g: lerp(c.g, r.g, k), th: lerp(c.th, r.th, k) };
    }
    this.cur = t;
    const root = this.hand.root;
    root.position.set(...t.p);
    root.rotation.set(t.r[0], t.r[1], t.r[2]);
    this.hand.setPose(t.g, t.th);
    this.used = false;
  }
  snapshot() { this.snap = structuredClone(this.cur); this.local = 1; }
}

export class Stage {
  constructor(container, opts = {}) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(new THREE.Color(opts.background || '#F3EEE6'));
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-hidden', 'true');

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
    this.view = { c: [0, 0], s: [14, 8] };
    this.viewTarget = { c: [0, 0], s: [14, 8] };

    const hemi = new THREE.HemisphereLight('#FFF9F0', '#BFB2A0', 1.5);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#FFFFFF', 2.0);
    sun.position.set(-6, 16, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 4;
    this.scene.add(sun);

    this.buildKitchen();

    this.hands = { R: new HandCtl(makeHand('R'), REST.R), L: new HandCtl(makeHand('L'), REST.L) };
    this.scene.add(this.hands.R.hand.root, this.hands.L.hand.root);

    this.fxRoot = new THREE.Group();
    this.scene.add(this.fxRoot);

    this.seq = [];
    this.playing = false;
    this.speed = 1;
    this.listeners = {};
    this.clock = new THREE.Timer();
    this.visible = true;
    this.running = true;

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; });
    this.io.observe(container);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  on(name, fn) { (this.listeners[name] ||= []).push(fn); }
  emit(name, ...a) { (this.listeners[name] || []).forEach((f) => f(...a)); }

  buildKitchen() {
    const s = this.scene;
    // worktop
    const stone = mottleTex('bench', { base: '#EEE7DB', spots: ['rgba(120,100,80,0.07)', 'rgba(255,255,255,0.35)', 'rgba(150,130,105,0.06)'], n: 2200, size: [0.6, 2] });
    stone.repeat.set(5, 2.4);
    const top = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 8.0), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.7 }));
    top.position.set(0, -0.25, 0);
    top.receiveShadow = true;
    s.add(top);
    const front = new THREE.Mesh(new THREE.BoxGeometry(17, 0.12, 0.25), mat(COLORS.benchEdge));
    front.position.set(0, -0.04, 3.9);
    s.add(front);
    // back wall upstand
    const wall = new THREE.Mesh(new THREE.BoxGeometry(17, 1.2, 0.4), mat(COLORS.wall));
    wall.position.set(0, 0.6, -4.2);
    wall.receiveShadow = true; wall.castShadow = true;
    s.add(wall);
    // floor around (far below) so the edges feel grounded
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#E9E2D6'));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -6;
    s.add(ground);

    // chopping board
    const board = makeBoard();
    board.position.set(SPOTS.board[0], 0, SPOTS.board[1]);
    s.add(board);
    this.board = board;

    // hob
    const hob = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 4.8), mat(COLORS.hob, { roughness: 0.25, metalness: 0.1 }));
    glass.position.set(3.72, 0.04, -0.22);
    glass.receiveShadow = true;
    hob.add(glass);
    this.burners = {};
    for (const key of ['FL', 'FR', 'BL', 'BR']) {
      const [x, z] = SPOTS[key];
      const r = key === 'FL' ? 1.55 : key === 'BR' ? 1.55 : 1.15;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r, 48), mat(COLORS.ring));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.085, z);
      hob.add(ring);
      const glowMat = new THREE.MeshBasicMaterial({ color: '#FF5A1F', transparent: true, opacity: 0 });
      const glow = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r + 0.18, 48), glowMat);
      glow.rotation.x = -Math.PI / 2; glow.position.set(x, 0.088, z);
      hob.add(glow);
      this.burners[key] = { glow, level: 0, target: 0 };
    }
    // control dots
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), mat('#6B6F76'));
      d.rotation.x = -Math.PI / 2; d.position.set(2.4 + i * 0.85, 0.085, 2.05);
      hob.add(d);
    }
    s.add(hob);

    // sink
    const sink = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 3.4), mat('#D5DADE', { metalness: 0.4, roughness: 0.35 }));
    rim.position.set(SPOTS.sink[0], 0.02, SPOTS.sink[1]);
    sink.add(rim);
    const basin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 2.9), mat('#9FA7AE', { metalness: 0.4, roughness: 0.4 }));
    basin.position.set(SPOTS.sink[0], 0.035, SPOTS.sink[1]);
    sink.add(basin);
    const drain = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), mat('#6A7178'));
    drain.rotation.x = -Math.PI / 2; drain.position.set(SPOTS.sink[0], 0.07, SPOTS.sink[1]);
    sink.add(drain);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 10), mat('#C8CED3', { metalness: 0.6, roughness: 0.3 }));
    tap.rotation.x = Math.PI / 2; tap.position.set(SPOTS.sink[0], 1.3, SPOTS.sink[1] - 1.6);
    tap.castShadow = true;
    sink.add(tap);
    const tapPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.3, 10), mat('#C8CED3', { metalness: 0.6, roughness: 0.3 }));
    tapPost.position.set(SPOTS.sink[0], 0.65, SPOTS.sink[1] - 2.25);
    tapPost.castShadow = true;
    sink.add(tapPost);
    s.add(sink);

    // oven: a built-in oven seen from above, as a tall unit at the right end with a glass top window
    const oven = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 5.6), mat('#3A3D42', { roughness: 0.5 }));
    body.position.set(SPOTS.oven[0] + 0.2, 0.15, -0.3);
    body.receiveShadow = true;
    oven.add(body);
    const window_ = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.02, 3.4), mat('#1B1C1F', { roughness: 0.2 }));
    window_.position.set(SPOTS.oven[0] + 0.2, 0.31, -0.6);
    oven.add(window_);
    const ovenGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.3), new THREE.MeshBasicMaterial({ color: '#FF9A3C', transparent: true, opacity: 0 }));
    ovenGlow.rotation.x = -Math.PI / 2;
    ovenGlow.position.set(SPOTS.oven[0] + 0.2, 0.325, -0.6);
    oven.add(ovenGlow);
    this.ovenGlow = ovenGlow;
    const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.14), mat('#B9BEC4', { metalness: 0.6, roughness: 0.3 }));
    ovenHandle.position.set(SPOTS.oven[0] + 0.2, 0.36, 1.85);
    oven.add(ovenHandle);
    oven.visible = false; // only shown by oven actions
    this.oven = oven;
    s.add(oven);
  }

  setHeat(key, level) {
    if (this.burners[key]) this.burners[key].target = level;
  }

  resize() {
    const w = this.container.clientWidth || 300;
    const h = this.container.clientHeight || 200;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  setFocus(name, instant = false) {
    const f = typeof name === 'string' ? FOCUS[name] || FOCUS.bench : name;
    this.viewTarget = { c: f.c.slice(), s: f.s.slice() };
    if (instant) this.view = structuredClone(this.viewTarget);
  }

  updateCamera(dt) {
    const k = 1 - Math.exp(-dt * 3);
    const v = this.view, t = this.viewTarget;
    for (let i = 0; i < 2; i++) { v.c[i] = lerp(v.c[i], t.c[i], k); v.s[i] = lerp(v.s[i], t.s[i], k); }
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = this.camera.aspect;
    const hNeedForDepth = v.s[1] / (2 * Math.tan(fov / 2));
    const hNeedForWidth = v.s[0] / (2 * Math.tan(fov / 2) * aspect);
    const dist = Math.max(hNeedForDepth, hNeedForWidth) + 1.5;
    const tilt = THREE.MathUtils.degToRad(20);
    this.camera.position.set(v.c[0], Math.cos(tilt) * dist, v.c[1] + Math.sin(tilt) * dist);
    this.camera.lookAt(v.c[0], 0.4, v.c[1]);
  }

  // ---------- Playback ----------

  /** Play a list of action specs, e.g. [{ a: 'dice', item: 'onion' }, 'stir']. Loops by default. */
  play(seq, { loop = true } = {}) {
    this.seq = (seq || []).map((x) => (typeof x === 'string' ? { a: x } : x)).filter((x) => ACTIONS[x.a] || console.warn('Unknown action', x.a));
    this.loopSeq = loop;
    this.playing = true;
    this.snapFocus = true;
    this.startRun();
  }

  pause() { this.playing = false; this.emit('state', false); }
  resume() { this.playing = true; this.emit('state', true); }
  toggle() { this.playing ? this.pause() : this.resume(); return this.playing; }

  startRun() {
    if (this.run) this.disposeRun();
    const layer = new THREE.Group();
    this.scene.add(layer);
    this.run = { layer, vessels: {}, idx: -1, t: 0, total: 0, local: null };
    this.fx = { steam: new Steam(layer), sprinkles: new Sprinkles(layer), stream: new Stream(layer), stream2: new Stream(layer) };
    for (const k in this.burners) this.burners[k].target = 0;
    this.ovenGlow.material.opacity = 0;
    this.oven.visible = false;
    this.nextAction(0);
  }

  disposeRun() {
    const { layer } = this.run;
    this.scene.remove(layer);
    layer.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) {
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.();
      }
    });
    for (const h of Object.values(this.hands)) {
      h.hand.inline.clear(); h.hand.cross.clear(); h.hand.tip.clear();
    }
    this.run = null;
  }

  nextAction(leftover) {
    const run = this.run;
    if (run.actionLayer) { run.layer.remove(run.actionLayer); }
    for (const h of Object.values(this.hands)) { h.hand.inline.clear(); h.hand.cross.clear(); h.hand.tip.clear(); h.snapshot(); }
    run.idx++;
    if (run.idx >= this.seq.length) {
      if (!this.seq.length) return;
      if (!this.loopSeq) { run.idx = this.seq.length - 1; run.done = true; return; }
      this.startRun();
      return;
    }
    const spec = this.seq[run.idx];
    const def = ACTIONS[spec.a];
    run.spec = spec;
    run.def = def;
    run.at = leftover;
    run.dur = (spec.dur ?? def.dur ?? 3) ;
    run.actionLayer = new THREE.Group();
    run.layer.add(run.actionLayer);
    const ctx = this.ctx();
    run.update = def.start(ctx, spec) || (() => {});
    const focus = spec.focus || (typeof def.focus === 'function' ? def.focus(spec) : def.focus);
    if (focus) this.setFocus(focus, this.snapFocus);
    this.snapFocus = false;
    const label = spec.label ?? (typeof def.label === 'function' ? def.label(spec) : def.label) ?? '';
    this.emit('label', label, run.idx, this.seq.length);
    if (run.dur <= 0) { run.update(1, 0, 0); this.nextAction(0); }
  }

  ctx() {
    const stage = this;
    const run = this.run;
    return {
      THREE,
      stage,
      layer: run.actionLayer,
      runLayer: run.layer,
      R: this.hands.R, L: this.hands.L,
      fx: this.fx,
      spots: SPOTS,
      heat: (key, level) => stage.setHeat(key, level),
      vessel: (key, type, spot) => stage.vessel(key, type, spot),
      hasVessel: (key) => !!run.vessels[key],
      dropVessel: (key) => { const v = run.vessels[key]; if (v) { run.layer.remove(v.group); delete run.vessels[key]; } },
      oven: stage.oven, ovenGlow: stage.ovenGlow,
      board: stage.board,
      now: () => (stage.run ? stage.run.t || 0 : 0),
      /** Shared state that lasts for the whole step loop. */
      state: (run.state ||= {}),
    };
  }

  /** A vessel that persists through the step (pan, pot, bowl...). */
  vessel(key, type, spot) {
    const run = this.run;
    if (!run.vessels[key]) {
      const defaults = { pan: ['frypan', 'FL'], pot: ['pot', 'BR'], plate: ['plate', 'plate'], colander: ['colander', 'sink'], bowl: ['bowl', 'side'], tray: ['tray', 'tray'], small: ['frypan', 'FR'] };
      const [t, s] = defaults[key] || ['bowl', 'side'];
      const g = makeVessel(type || t);
      const sp = spot || s;
      const pos = Array.isArray(sp) ? sp : SPOTS[sp] || SPOTS.side;
      g.position.set(pos[0], ['frypan', 'casserole', 'pot', 'saucepan', 'tray'].includes(type || t) ? 0.08 : 0, pos[1]);
      run.layer.add(g);
      const contents = new Contents(g, key.length * 13 + 3);
      run.vessels[key] = { key, group: g, contents, ud: g.userData, spot: sp };
    }
    return run.vessels[key];
  }

  loop() {
    requestAnimationFrame(this.loop);
    this.clock.update();
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.visible || document.hidden || !this.running) return;
    const run = this.run;
    if (run && this.playing && this.seq.length) {
      run.at += dt * this.speed;
      run.t = (run.t || 0) + dt * this.speed;
      if (run.at >= run.dur && !run.done) {
        run.update(1, run.at, dt);
        this.nextAction(run.at - run.dur);
      }
    }
    if (this.run && this.seq.length) {
      const r = this.run;
      const p = r.dur > 0 ? clamp(r.at / r.dur) : 1;
      if (this.playing || this.forceStep) r.update(p, r.at, this.playing ? dt * this.speed : 0);
      this.forceStep = false;
      const blend = r.at / 0.45;
      this.hands.R.apply(blend, dt);
      this.hands.L.apply(blend, dt);
      const tt = r.t || 0;
      for (const v of Object.values(r.vessels)) v.contents.update(tt, this.playing ? dt * this.speed : 0);
      if (this.playing) {
        this.fx.steam.update(tt);
        this.fx.sprinkles.update(tt);
      }
    } else {
      this.hands.R.apply(1, dt);
      this.hands.L.apply(1, dt);
    }
    for (const b of Object.values(this.burners)) {
      b.level = lerp(b.level, b.target, 1 - Math.exp(-dt * 2));
      b.glow.material.opacity = b.level * 0.85;
      b.glow.material.color.setHSL(0.03 + b.level * 0.02, 1, 0.45 + b.level * 0.1);
    }
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Absolute time within the current loop (seconds). */
  get time() { return this.run?.t || 0; }

  destroy() {
    this.running = false;
    this.ro.disconnect();
    this.io.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
