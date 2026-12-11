import { TAU, around, bag, box, round, turn } from './shapes';

// Swarm: the headline again, in metal. Seventy-two loose fins ripple around a
// line of light; bring the pointer in and they lock into a perfect ring.
const FINS = 72;

export default function swarm({ group, set, geometry, place, glow, M }) {
  // one fin: a slim tapered plate, built at the ring's edge along +x and then
  // moved to its own centre, so it can turn about its own length
  const R0 = 0.97; const R1 = 1.24; const MID = (R0 + R1) / 2;
  const fin = bag();
  const w = (TAU / FINS) * 0.8;
  turn(fin, [[R0, -0.006], [1.06, -0.02], [R1, -0.007], [R1, 0.007], [1.06, 0.02], [R0, 0.006]], -w / 2, w / 2, 2);
  for (let i = 0; i < fin.pos.length; i += 3) fin.pos[i] -= MID;
  const geo = geometry(fin);

  const core = group(); const inner = group();
  set(core, {
    ember: (b) => turn(b, round(0.925, 0.0085, 0, 8)),
    graphite: (b) => turn(b, box(0.875, 0.9, -0.05, 0.05, 0.01)),
    steel: (b) => { turn(b, round(0.95, 0.006, 0, 8)); turn(b, box(0.862, 0.876, -0.03, 0.03, 0.005)); },
  });
  set(inner, { copper: (b) => around(b, 36, 0.4, box(0.83, 0.852, -0.012, 0.012, 0.004), { steps: 2 }) });

  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const fins = Array.from({ length: FINS }, (_, i) => {
    const m = place(core, geo, M[i % 9 === 0 ? 'orange' : 'steel']);
    m.rotation.order = 'ZYX'; // x is then the fin's own length
    return { m, a: (i / FINS) * TAU, out: 0.4 + 0.6 * Math.abs(rnd()), z: rnd(), roll: 0.7 + 0.3 * Math.abs(rnd()), loose: 1 };
  });

  let spin = 0; let lock = 0;
  return (t, dt, { near, speed }) => {
    lock += (near - lock) * Math.min(1, dt * 2);
    spin += dt * (0.08 + speed * 0.5);
    core.rotation.z = spin; inner.rotation.z = -spin * 2;
    glow('ember', 0.75 + lock * 0.7);
    fins.forEach((f) => {
      // at rest two ripples travel round, turning and lifting the fins as they pass
      const wave = 0.5 + 0.5 * Math.sin(f.a * 2 - t * 1.2);
      const aim = (1 - lock) * (0.12 + 0.88 * wave * wave) + Math.min(0.6, speed * 0.4);
      f.loose += (aim - f.loose) * Math.min(1, dt * (3 + f.out * 3));
      const k = f.loose; const r = MID + k * 0.13 * f.out;
      f.m.position.set(Math.cos(f.a) * r, Math.sin(f.a) * r, k * 0.16 * f.z);
      f.m.rotation.set(k * f.roll * 1.9, k * 0.3 * f.z, f.a);
    });
  };
}
