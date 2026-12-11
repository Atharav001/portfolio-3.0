import { TAU, around, bag, bolt, box, rod, turn } from './shapes';

// Collider: a particle detector, the measuring machine to end all measuring
// machines. Twelve-sided layers step down from the beam outward; cables run
// over the face, and the sensors fire in bursts.
const SIDES = 12;

export default function collider({ group, set, solid, lamp }) {
  const body = group();
  const slab = (b, r0, r1, z1, share = 0.94) => around(b, SIDES, share, box(r0, r1, -0.3, z1, 0.01), { steps: 1 });
  set(body, {
    steel: (b) => {
      turn(b, box(0.74, 0.757, -0.36, 0.2, 0.005));
      turn(b, box(0.955, 0.985, -0.33, 0.105, 0.008));
      slab(b, 1.075, 1.095, 0.066, 0.86);
      slab(b, 1.165, 1.182, 0.026, 0.86);
      slab(b, 1.262, 1.28, -0.02, 0.97);
      for (let i = 0; i < SIDES; i++) for (const o of [-0.15, 0.15]) bolt(b, 1.03, (i / SIDES) * TAU + o, 0.07, 0.012, 0.012);
    },
    black: (b) => {
      turn(b, box(0.757, 0.822, -0.34, 0.16, 0.006));
      turn(b, box(0.94, 0.957, -0.32, 0.08, 0.003));
      turn(b, box(1.0, 1.25, -0.28, -0.03, 0.004), 0, TAU, SIDES);
    },
    copper: (b) => around(b, SIDES * 8, 0.6, box(0.828, 0.885, -0.32, 0.145, 0.004), { steps: 1 }), // calorimeter cells
    brass: (b) => {
      around(b, SIDES * 4, 0.82, box(0.892, 0.938, -0.32, 0.115, 0.006), { steps: 1 });
      for (let i = 0; i < SIDES; i++) { // cables out along every joint
        const a = ((i + 0.5) / SIDES) * TAU;
        for (const o of [-0.013, 0.013]) {
          const at = (r, z) => [Math.cos(a + o / r) * r, Math.sin(a + o / r) * r, z];
          rod(b, at(0.97, 0.112), at(1.1, 0.085), 0.0055, 6);
          rod(b, at(1.1, 0.085), at(1.25, 0.0), 0.0055, 6);
        }
      }
    },
    graphite: (b) => { slab(b, 1.0, 1.065, 0.07); slab(b, 1.192, 1.252, -0.005); },
    orange: (b) => slab(b, 1.103, 1.157, 0.034),
  });

  // sensors, in four interleaved banks that fire one after another
  const banks = [0, 1, 2, 3].map((n) => {
    const b = bag();
    for (let i = 0; i < 24; i++) {
      const a = ((i * 4 + n) / 96) * TAU;
      [[0.765, 0.78], [0.787, 0.8], [0.805, 0.817]].forEach(([r0, r1], row) => {
        if ((i * 7 + n * 3 + row * 2) % 3 === 0) return;
        turn(b, box(r0, r1, 0.159, 0.166, 0.001), a - 0.024, a + 0.024, 1);
      });
    }
    // a few hits further out, as if a particle had gone right through
    for (let i = 0; i < 3; i++) {
      const a = ((i / 3) + n * 0.09) * TAU + 0.07;
      turn(b, box(1.012, 1.052, 0.07, 0.075, 0.001), a - 0.02, a + 0.02, 1);
      turn(b, box(1.203, 1.24, -0.005, 0, 0.001), a - 0.016, a + 0.016, 1);
    }
    const m = lamp(n % 2 ? 'ice' : 'ember');
    solid(body, b, m);
    return m;
  });

  let clock = 0;
  return (t, dt, { speed, x }) => {
    clock += dt * (0.9 + speed * 3);
    banks.forEach((m, n) => {
      const phase = (((clock - n * 0.16) % 1.6) + 1.6) % 1.6;
      m.emissiveIntensity = 0.35 + 1.5 * Math.exp(-phase * 4);
    });
    body.rotation.z = x * 0.25;
  };
}
