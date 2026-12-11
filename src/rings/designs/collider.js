import { TAU, around, bag, bolt, box, brick, rod, round, turn } from '../engine/shapes';

// Collider: a particle detector, the measuring machine to end all measuring
// machines. Twelve-sided layers step down from the beam outward, with readout
// boards, coolant pipes and cables on their faces; sensors fire in bursts.
const SIDES = 12;

export default function collider({ group, set, solid, lamp }) {
  const body = group();
  const slab = (b, r0, r1, z1, share = 0.94) => around(b, SIDES, share, box(r0, r1, -0.3, z1, 0.01), { steps: 1 });
  // the layers are twelve-sided, so a side's middle is nearer the axis than its corners
  const flat = (r, share = 0.94) => r * Math.cos((Math.PI / SIDES) * share);
  // a small block on the face of a layer of radius r, at offset o along side a
  const chip = (b, r, a, o, z, w, d, h) => brick(b, a, flat(r), o, w, d, z - 0.002, z + h);
  const screw = (b, r, a, o, z, rad) => { const d = flat(r); bolt(b, Math.hypot(d, o), a + Math.atan2(o, d), z, rad, 0.009); };

  set(body, {
    steel: (b) => {
      turn(b, box(0.74, 0.757, -0.36, 0.2, 0.005));
      turn(b, box(0.955, 0.985, -0.33, 0.105, 0.008));
      slab(b, 1.075, 1.095, 0.066, 0.86);
      slab(b, 1.165, 1.182, 0.026, 0.86);
      slab(b, 1.262, 1.28, -0.02, 0.97);
      for (let i = 0; i < 60; i++) bolt(b, 0.9705, (i / 60) * TAU, 0.105, 0.0062, 0.005); // flange
      for (let i = 0; i < SIDES; i++) {
        const a = (i / SIDES) * TAU;
        for (const o of [-0.2, 0.2]) { screw(b, 1.033, a, o, 0.07, 0.009); screw(b, 1.222, a, o * 1.2, -0.005, 0.009); }
        for (let k = -2; k <= 2; k++) chip(b, 1.13, a, k * 0.085, 0.034, 0.05, 0.004, 0.003); // seams in the yoke
        for (const z of [-0.09, -0.17, -0.25]) brick(b, a, flat(1.28, 0.97), 0, 0.52, 0.008, z, z + 0.006); // ribs on the outside
      }
    },
    black: (b) => {
      turn(b, box(0.757, 0.822, -0.34, 0.16, 0.006));
      turn(b, box(0.94, 0.957, -0.32, 0.08, 0.003));
      turn(b, box(1.0, 1.25, -0.28, -0.03, 0.004), TAU / SIDES / 2, TAU / SIDES / 2 + TAU, SIDES);
      for (let i = 0; i < SIDES; i++) { // chips on the readout boards
        const a = (i / SIDES) * TAU;
        for (let k = -2; k <= 2; k++) { if ((i + k) % 3) chip(b, 1.035, a, k * 0.062, 0.07, 0.03, 0.018, 0.008); if ((i * 2 + k) % 3) chip(b, 1.222, a, k * 0.075, -0.005, 0.04, 0.014, 0.008); }
      }
    },
    copper: (b) => {
      around(b, SIDES * 8, 0.6, box(0.828, 0.885, -0.32, 0.145, 0.004), { steps: 1 }); // calorimeter cells
      turn(b, round(0.996, 0.0075, 0.092, 8)); // coolant
      turn(b, round(1.108, 0.006, 0.05, 8), 0, TAU, SIDES * 2);
    },
    brass: (b) => {
      around(b, SIDES * 4, 0.82, box(0.892, 0.938, -0.32, 0.115, 0.006), { steps: 1 });
      around(b, SIDES * 4, 0.3, box(0.905, 0.925, 0.114, 0.12, 0.002), { steps: 1 });
      for (let i = 0; i < SIDES; i++) { // cables out along every joint
        const a = ((i + 0.5) / SIDES) * TAU;
        for (const o of [-0.018, 0, 0.018]) {
          const at = (r, z) => [Math.cos(a + o / r) * r, Math.sin(a + o / r) * r, z];
          rod(b, at(0.97, 0.112), at(1.1, 0.085), 0.0045, 6);
          rod(b, at(1.1, 0.085), at(1.25, 0.0), 0.0045, 6);
        }
      }
    },
    graphite: (b) => {
      slab(b, 1.0, 1.065, 0.07); slab(b, 1.192, 1.252, -0.005);
      for (let i = 0; i < SIDES; i++) { const a = ((i + 0.5) / SIDES) * TAU; brick(b, a, 1.085, 0, 0.06, 0.02, 0.06, 0.099); brick(b, a, 1.17, 0, 0.06, 0.02, 0.02, 0.062); } // cable clamps
    },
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
      turn(b, box(1.008, 1.022, 0.07, 0.075, 0.001), a - 0.022, a + 0.022, 1);
      turn(b, box(1.2, 1.212, -0.005, 0, 0.001), a - 0.02, a + 0.02, 1);
    }
    const m = lamp(n % 2 ? 'ice' : 'ember');
    solid(body, b, m);
    return m;
  });

  let clock = 0;
  return (t, dt, { speed, x }) => {
    clock += dt * (0.8 + speed * 3);
    banks.forEach((m, n) => {
      const phase = (((clock - n * 0.16) % 1.6) + 1.6) % 1.6;
      m.emissiveIntensity = 0.35 + 1.3 * Math.exp(-phase * 3.5);
    });
    body.rotation.z = x * 0.25;
  };
}

collider.finish = 'stealth';
