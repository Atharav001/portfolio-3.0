import { TAU, around, bag, bolt, box, cast, round, turn, vert } from '../engine/shapes';

// Iris: a shutter that closes down around the strands.
export default function iris({ group, set, solid, M }) {
  const body = group(); const blades = group(); const cog = group();
  set(body, {
    graphite: (b) => {
      turn(b, box(1.04, 1.17, -0.16, 0.09, 0.02));
      around(b, 9, 0.2, box(1.15, 1.225, -0.11, 0.05, 0.018), { steps: 5 });
    },
    steel: (b) => {
      cast(b, [[1.0, 0.09], [1.16, 0.09], [1.163, 0.11], [1.145, 0.129], [1.1, 0.141], [1.05, 0.148], [1.015, 0.15], [1.0, 0.142]]);
      for (let i = 0; i < 9; i++) bolt(b, 1.188, (i / 9) * TAU, 0.05, 0.02, 0.014);
      turn(b, box(1.165, 1.185, -0.145, -0.12, 0.006));
    },
    mark: (b) => around(b, 54, 0.12, [[1.07, 0.143], [1.11, 0.138], [1.11, 0.143], [1.07, 0.148]], { steps: 1 }),
    ember: (b) => turn(b, round(1.005, 0.0075, 0.148, 8)),
  });
  set(cog, {
    copper: (b) => { turn(b, box(1.0, 1.045, -0.23, -0.17, 0.01)); around(b, 60, 0.5, box(1.04, 1.085, -0.225, -0.175, 0.008), { steps: 1 }); },
  });
  // blades: circle segments cut by a straight edge, each tilted so that it
  // tucks under the next; redrawn as they open and close
  const COUNT = 9; const ARC = 16; const R = 1.03;
  const b = bag(); const edge = bag();
  for (let i = 0; i < COUNT; i++) {
    const c = vert(b, [0, 0, 0], [0, 0, 1]);
    for (let k = 0; k <= ARC; k++) { const m = vert(b, [0, 0, 0], [0, 0, 1]); if (k) b.idx.push(c, m - 1, m); }
    const e = [0, 1, 2, 3].map(() => vert(edge, [0, 0, 0], [0, 0, 1]));
    edge.idx.push(e[0], e[1], e[2], e[0], e[2], e[3]);
  }
  M.blade.side = 2; M.ember.side = 2;
  const bm = solid(blades, b, M.blade); const em = solid(blades, edge, M.ember);
  const bp = bm.geometry.getAttribute('position'); const bn = bm.geometry.getAttribute('normal'); const ep = em.geometry.getAttribute('position');
  let shut = 0.72;
  const draw = () => {
    let v = 0; let w = 0;
    for (let i = 0; i < COUNT; i++) {
      const f = (i / COUNT) * TAU; const fx = [Math.cos(f), Math.sin(f)]; const fy = [-fx[1], fx[0]];
      const half = Math.acos(shut / R); const lean = 0.13;
      const put = (along, side, lift = 0) => [fx[0] * along + fy[0] * side, fx[1] * along + fy[1] * side, side * lean + 0.02 + lift];
      const n = [-fy[0] * lean, -fy[1] * lean, 1];
      const pts = [put(shut, 0)];
      for (let k = 0; k <= ARC; k++) { const a = -half + (2 * half * k) / ARC; pts.push(put(R * Math.cos(a), R * Math.sin(a))); }
      for (const q of pts) { bp.array.set(q, v); bn.array.set(n, v); v += 3; }
      const s = R * Math.sin(half);
      for (const q of [put(shut, -s, 0.004), put(shut, s, 0.004), put(shut + 0.008, s, 0.004), put(shut + 0.008, -s, 0.004)]) { ep.array.set(q, w); w += 3; }
    }
    bp.needsUpdate = true; bn.needsUpdate = true; ep.needsUpdate = true;
  };
  draw();
  return (t, dt, { near }) => {
    shut += (0.74 + 0.03 * Math.sin(t * 0.8) - near * 0.06 - shut) * Math.min(1, dt * 3);
    blades.rotation.z = (0.74 - shut) * 3; cog.rotation.z = -(0.74 - shut) * 8 + t * 0.05;
    draw();
  };
}

iris.finish = 'stealth';
