// Small maths helpers for animation. Everything is driven by a progress value p (0..1).

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  back: (t) => {
    const c1 = 1.4, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

/** Progress through the window [a, b] of p, clamped to 0..1. */
export const seg = (p, a, b) => clamp((p - a) / (b - a));

/** Up-and-back bump over [a, b]: 0 -> 1 -> 0. */
export const bump = (p, a, b) => {
  const t = seg(p, a, b);
  return Math.sin(t * Math.PI);
};

/**
 * Keyframes. keys = [[time, value], ...] with numbers or arrays as values.
 * Eases between neighbouring keys.
 */
export function kf(p, keys, e = ease.inOut) {
  if (p <= keys[0][0]) return copy(keys[0][1]);
  const last = keys[keys.length - 1];
  if (p >= last[0]) return copy(last[1]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (p >= t0 && p <= t1) {
      const t = e((p - t0) / (t1 - t0 || 1));
      if (Array.isArray(v0)) return v0.map((v, j) => lerp(v, v1[j], t));
      return lerp(v0, v1, t);
    }
  }
  return copy(last[1]);
}
const copy = (v) => (Array.isArray(v) ? v.slice() : v);

/** Seeded random so every loop of an animation looks the same. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Uniform random point in a disc. */
export function inDisc(r, rand) {
  const a = rand() * TAU;
  const d = Math.sqrt(rand()) * r;
  return [Math.cos(a) * d, Math.sin(a) * d];
}
