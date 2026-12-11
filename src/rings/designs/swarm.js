import { TAU, around, bag, box, round, turn } from '../engine/shapes';

// Swarm: the headline again, in metal. Loose fins ripple around a line of
// light, each on its own hinge; bring the pointer in and they lock into a
// perfect ring, framed by a fine scale that closes around them.
const FINS = 80;

export default function swarm({ group, set, geometry, place, glow, M }) {
  // one fin, in two parts: a slim tapered plate and a bright spine along it.
  // Built at the ring's edge along +x, then moved to its own centre, so it
  // can turn about its own length.
  const R0 = 0.985; const R1 = 1.23; const MID = (R0 + R1) / 2;
  const w = (TAU / FINS) * 0.82;
  const part = (profile, width) => {
    const b = bag();
    turn(b, profile, -width / 2, width / 2, 2);
    for (let i = 0; i < b.pos.length; i += 3) b.pos[i] -= MID;
    return geometry(b);
  };
  const plate = part([[R0, -0.006], [1.06, -0.018], [R1 - 0.02, -0.01], [R1, -0.004], [R1, 0.004], [R1 - 0.02, 0.01], [1.06, 0.018], [R0, 0.006]], w);
  const spine = part([[1.0, 0.008], [1.06, 0.018], [1.2, 0.01], [1.2, 0.014], [1.06, 0.024], [1.0, 0.014]], w * 0.1);

  const core = group(); const inner = group(); const scale = group();
  set(core, {
    ember: (b) => turn(b, round(0.93, 0.008, 0.012, 8)),
    graphite: (b) => { turn(b, box(0.872, 0.91, -0.06, 0.05, 0.012)); turn(b, box(0.94, 0.972, -0.035, 0.02, 0.006)); },
    steel: (b) => { turn(b, box(0.862, 0.876, -0.035, 0.035, 0.005)); around(b, 24, 0.1, box(0.88, 0.902, 0.049, 0.054, 0.002), { steps: 1 }); },
    black: (b) => around(b, FINS, 0.34, box(0.962, 0.988, -0.016, 0.024, 0.005), { steps: 1 }), // hinges
  });
  set(inner, {
    copper: (b) => around(b, 40, 0.42, box(0.832, 0.853, -0.014, 0.014, 0.004), { steps: 2 }),
    steel: (b) => turn(b, box(0.824, 0.83, -0.018, 0.018, 0.002)),
  });
  set(scale, {
    blade: (b) => turn(b, round(1.3, 0.0045, 0, 8)),
    steel: (b) => { around(b, 120, 0.06, box(1.278, 1.294, -0.002, 0.002, 0.0005), { steps: 1 }); around(b, 12, 0.02, box(1.262, 1.294, -0.003, 0.003, 0.0005), { steps: 1 }); },
    ember: (b) => around(b, 3, 0.006, box(1.272, 1.304, -0.004, 0.004, 0.001), { steps: 2 }),
  });

  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const fins = Array.from({ length: FINS }, (_, i) => {
    const accent = i % 10 === 0;
    const m = place(core, plate, M[accent ? 'orange' : 'blade']);
    place(m, spine, M.steel);
    m.rotation.order = 'ZYX'; // x is then the fin's own length
    return { m, a: (i / FINS) * TAU, out: 0.4 + 0.6 * Math.abs(rnd()), z: rnd(), roll: 0.7 + 0.3 * Math.abs(rnd()), loose: 1 };
  });

  let spin = 0; let lock = 0;
  return (t, dt, { near, speed }) => {
    lock += (near - lock) * Math.min(1, dt * 2);
    spin += dt * (0.08 + speed * 0.5);
    core.rotation.z = spin; inner.rotation.z = -spin * 2; scale.rotation.z = -spin * 0.5;
    scale.scale.setScalar(1.07 - 0.07 * lock);
    glow('ember', 0.75 + lock * 0.7);
    fins.forEach((f) => {
      // at rest two ripples travel round, turning and lifting the fins as they pass
      const wave = 0.5 + 0.5 * Math.sin(f.a * 2 - t * 1.1);
      const aim = (1 - lock) * (0.08 + 0.8 * wave * wave) + Math.min(0.5, speed * 0.35);
      f.loose += (aim - f.loose) * Math.min(1, dt * (3 + f.out * 3));
      const k = f.loose; const r = MID + k * 0.07 * f.out;
      f.m.position.set(Math.cos(f.a) * r, Math.sin(f.a) * r, k * 0.1 * f.z);
      f.m.rotation.set(k * f.roll * 1.7, k * 0.22 * f.z, f.a);
    });
  };
}
