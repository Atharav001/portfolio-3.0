/*
 * Shapes the rings are machined from. Everything is gathered into a "bag" of
 * positions, normals and indices; forge.js turns a bag into a mesh. Rings are
 * built around the z axis (the way the strands travel), with radius 1 as the
 * size of the bore and nothing inside about 0.7, so the strands have room.
 */
export const TAU = Math.PI * 2;

export const bag = () => ({ pos: [], nor: [], idx: [] });
export const vert = (b, p, n) => { b.pos.push(...p); b.nor.push(...n); return b.pos.length / 3 - 1; };
// adds a triangle wound so that it faces the way its normals say
export function tri(b, i, j, k) {
  const P = (m) => [b.pos[m * 3], b.pos[m * 3 + 1], b.pos[m * 3 + 2]];
  const [a, c, d] = [P(i), P(j), P(k)];
  const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const s = n[0] * b.nor[i * 3] + n[1] * b.nor[i * 3 + 1] + n[2] * b.nor[i * 3 + 2];
  if (s >= 0) b.idx.push(i, j, k); else b.idx.push(i, k, j);
}

// Revolves a closed profile of [r, z] points around the z axis, between two
// angles; hard edges, so bevels catch the light. Open arcs get end caps.
export function turn(b, profile, from = 0, to = TAU, steps = 120) {
  const n = profile.length;
  let area = 0;
  for (let k = 0; k < n; k++) {
    const [r0, z0] = profile[k]; const [r1, z1] = profile[(k + 1) % n];
    area += r0 * z1 - r1 * z0;
  }
  const sign = area > 0 ? 1 : -1;
  for (let k = 0; k < n; k++) {
    const [r0, z0] = profile[k]; const [r1, z1] = profile[(k + 1) % n];
    const l = Math.hypot(r1 - r0, z1 - z0);
    if (l < 1e-6) continue;
    const nr = (sign * (z1 - z0)) / l; const nz = (sign * -(r1 - r0)) / l;
    let p0 = -1; let p1 = -1;
    for (let i = 0; i <= steps; i++) {
      const a = from + ((to - from) * i) / steps;
      const c = Math.cos(a); const s = Math.sin(a);
      const q0 = vert(b, [r0 * c, r0 * s, z0], [nr * c, nr * s, nz]);
      const q1 = vert(b, [r1 * c, r1 * s, z1], [nr * c, nr * s, nz]);
      if (i) { tri(b, p0, p1, q0); tri(b, q0, p1, q1); }
      p0 = q0; p1 = q1;
    }
  }
  if (to - from < TAU - 1e-4) {
    for (const [a, d] of [[from, -1], [to, 1]]) {
      const c = Math.cos(a); const s = Math.sin(a);
      const ids = profile.map(([r, z]) => vert(b, [r * c, r * s, z], [-s * d, c * d, 0]));
      for (let k = 1; k < n - 1; k++) tri(b, ids[0], ids[k], ids[k + 1]);
    }
  }
}

// Bevelled rectangle profile
export const box = (r0, r1, z0, z1, e = 0.012) => [
  [r0 + e, z0], [r1 - e, z0], [r1, z0 + e], [r1, z1 - e],
  [r1 - e, z1], [r0 + e, z1], [r0, z1 - e], [r0, z0 + e],
];
// Round profile
export const round = (R, rad, z = 0, k = 14) => Array.from({ length: k }, (_, i) => [R + rad * Math.cos((i / k) * TAU), z + rad * Math.sin((i / k) * TAU)]);

// n copies of an arc, each `share` of its slot wide
export function around(b, n, share, profile, { steps = 3, offset = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = ((i + offset) / n) * TAU; const w = (TAU / n) * share;
    turn(b, profile, a - w / 2, a + w / 2, steps);
  }
}

// Cylinder between two points
export function rod(b, p, q, rad, k = 16) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const l = Math.hypot(...d) || 1; const w = d.map((x) => x / l);
  const h = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const caps = [vert(b, p, w.map((x) => -x)), vert(b, q, w)];
  let last = null;
  for (let i = 0; i <= k; i++) {
    const a = (i / k) * TAU; const n = u.map((x, m) => x * Math.cos(a) + v[m] * Math.sin(a));
    const A = p.map((x, m) => x + n[m] * rad); const B = q.map((x, m) => x + n[m] * rad);
    const now = [vert(b, A, n), vert(b, B, n), vert(b, A, w.map((x) => -x)), vert(b, B, w)];
    if (last) {
      tri(b, last[0], now[0], last[1]); tri(b, now[0], now[1], last[1]);
      tri(b, caps[0], last[2], now[2]); tri(b, caps[1], last[3], now[3]);
    }
    last = now;
  }
}
// A hex bolt head on a face at height z
export function bolt(b, r, a, z, rad = 0.022, h = 0.014) {
  const c = [r * Math.cos(a), r * Math.sin(a)];
  rod(b, [...c, z], [...c, z + h], rad, 6);
}

// Revolves a profile with rounded shading, for cast or blown shapes
export function cast(b, profile, steps = 120) {
  const n = profile.length;
  let area = 0;
  profile.forEach(([r, z], k) => { const [r1, z1] = profile[(k + 1) % n]; area += r * z1 - r1 * z; });
  const sign = area > 0 ? 1 : -1;
  const normals = profile.map((_, k) => {
    const [r0, z0] = profile[(k - 1 + n) % n]; const [r1, z1] = profile[(k + 1) % n];
    const l = Math.hypot(r1 - r0, z1 - z0) || 1;
    return [(sign * (z1 - z0)) / l, (sign * -(r1 - r0)) / l];
  });
  let last = null;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU; const c = Math.cos(a); const s = Math.sin(a);
    const now = profile.map(([r, z], k) => vert(b, [r * c, r * s, z], [normals[k][0] * c, normals[k][0] * s, normals[k][1]]));
    if (last) for (let k = 0; k < n; k++) { const m = (k + 1) % n; tri(b, last[k], last[m], now[k]); tri(b, now[k], last[m], now[m]); }
    last = now;
  }
}

// A curved sheet: f(u, v) gives a point for u, v in 0..1
export function sheet(b, f, nu = 8, nv = 5) {
  const e = 1e-3; const ids = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const u = i / nu; const v = j / nv;
      const p = f(u, v); const pu = f(u + e, v); const pv = f(u, v + e);
      const A = p.map((x, k) => pu[k] - x); const B = p.map((x, k) => pv[k] - x);
      let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
      const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
      ids.push(vert(b, p, n));
    }
  }
  const at = (i, j) => ids[i * (nv + 1) + j];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { tri(b, at(i, j), at(i + 1, j), at(i, j + 1)); tri(b, at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
}

// A toothed wheel: teeth point out from `r` (the pitch radius), hollow inside `hole`
export function gear(b, teeth, r, hole, z0, z1, depth = 0.018) {
  const out = [];
  for (let i = 0; i < teeth; i++) {
    for (const [f, d] of [[-0.3, -1], [-0.16, 1], [0.16, 1], [0.3, -1]]) {
      const a = ((i + f) / teeth) * TAU; const R = r + d * depth;
      out.push([Math.cos(a) * R, Math.sin(a) * R, a]);
    }
  }
  const n = out.length;
  for (const [z, d] of [[z0, -1], [z1, 1]]) {
    const o = out.map(([x, y]) => vert(b, [x, y, z], [0, 0, d]));
    const h = out.map(([, , a]) => vert(b, [Math.cos(a) * hole, Math.sin(a) * hole, z], [0, 0, d]));
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; tri(b, o[k], o[m], h[k]); tri(b, o[m], h[m], h[k]); }
  }
  for (let k = 0; k < n; k++) {
    const [x0, y0] = out[k]; const [x1, y1] = out[(k + 1) % n];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1; const nn = [(y1 - y0) / l, -(x1 - x0) / l, 0];
    const q = [vert(b, [x0, y0, z0], nn), vert(b, [x1, y1, z0], nn), vert(b, [x0, y0, z1], nn), vert(b, [x1, y1, z1], nn)];
    tri(b, q[0], q[1], q[2]); tri(b, q[1], q[3], q[2]);
    const a0 = out[k][2]; const a1 = out[(k + 1) % n][2];
    const hn = [-Math.cos(a0), -Math.sin(a0), 0];
    const w = [[a0, z0], [a1, z0], [a0, z1], [a1, z1]].map(([a, z]) => vert(b, [Math.cos(a) * hole, Math.sin(a) * hole, z], hn));
    tri(b, w[0], w[1], w[2]); tri(b, w[1], w[3], w[2]);
  }
}
