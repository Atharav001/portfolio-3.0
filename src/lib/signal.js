/*
 * The hero's centrepiece draws the headline: "I build AI systems and measure
 * whether they actually work". Strands come in tangled from the left, pass
 * through a ring (the measure, in the accent colour of that word) and leave
 * as clean, evenly spaced lines.
 *
 * This file is the shared geometry. heroSignal.js draws it in WebGL with the
 * cursor's own material; components/HeroSignal.jsx draws it on a 2D canvas
 * where the WebGL scene is off.
 *
 * Units: 1 = half the height of the hero's middle band; x and y run from the
 * band's centre, y up.
 */
export const REST = 0.54; // where the ring rests, as a share of the window's width
export const RING = 0.62; // ring radius
export const TILT = 0.86; // how far the ring is turned from facing the viewer (rad)
const LANES = 0.32; // the ordered lines fill this much of the band, either side

const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Small seeded generator, so the strands are the same on every visit
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeStrands(count, seed = 7) {
  const rnd = random(seed);
  const between = (a, b) => a + rnd() * (b - a);
  return Array.from({ length: count }, (_, i) => ({
    mix: count > 1 ? i / (count - 1) : 0.5, // place in the colour gradient
    lane: count > 1 ? (i / (count - 1)) * 2 - 1 : 0,
    weight: between(0.55, 1),
    k1: between(0.9, 1.7), k2: between(2, 3.4), k3: between(4, 6.2),
    s1: between(0.35, 0.6), s2: between(0.5, 0.85), s3: between(0.7, 1.1),
    p1: between(0, 6.28), p2: between(0, 6.28), p3: between(0, 6.28),
    z: between(0, 6.28),
  }));
}

/*
 * One point of a strand: where it is at x, with the ring at gx, at time t.
 * Writes [x, y, z] into out.
 */
export function strandPoint(s, x, gx, t, out) {
  // 0 = untouched, 1 = measured; it happens as the strand crosses the ring
  const order = smooth(gx - 0.75, gx + 0.28, x);
  const calm = s.lane * LANES + 0.045 * Math.sin(x * 1.15 - t * 0.8);
  if (order >= 1) { out[0] = x; out[1] = calm; out[2] = 0; return out; }

  const reach = 0.86 - 0.41 * smooth(gx - 2.6, gx - 0.4, x); // drawn in toward the ring
  const wild = reach * (
    0.56 * Math.sin(x * s.k1 - t * s.s1 + s.p1)
    + 0.3 * Math.sin(x * s.k2 - t * s.s2 + s.p2)
    + 0.14 * Math.sin(x * s.k3 - t * s.s3 + s.p3));
  const loose = 1 - order;
  // a sideways sway, enough for the strands to fold over themselves
  out[0] = x + loose * 0.14 * Math.sin(x * 2.9 - t * 0.6 + s.p3);
  out[1] = wild + (calm - wild) * order;
  out[2] = loose * 0.2 * Math.sin(x * 2.1 + t * 0.4 + s.z);
  return out;
}
