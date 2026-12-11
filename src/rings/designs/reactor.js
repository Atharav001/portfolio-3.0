import { TAU, around, bag, bolt, box, round, turn } from '../engine/shapes';

// Reactor: a powered core. Copper windings over a lit ring, held by armoured
// clamps and fed by conduits; a vaned rotor inside, vented split plates
// outside, and a finned heat sink behind.
const N = 10; // clamps

export default function reactor({ group, set, solid, glow, lamp, halo, shine, dark }) {
  const body = group(); const rotor = group(); const plates = group();
  set(body, {
    ice: (b) => {
      around(b, N, 0.07, box(1.105, 1.12, 0.142, 0.147, 0.001), { steps: 2 }); // a status light on every clamp
    },
    copper: (b) => {
      for (let i = 0; i < N; i++) {
        for (let k = -3; k <= 3; k++) {
          const a = ((i + 0.5) / N) * TAU + k * 0.04;
          turn(b, round(1, 0.1, 0, 12), a - 0.0155, a + 0.0155, 2);
        }
      }
    },
    graphite: (b) => {
      around(b, N, 0.33, box(0.86, 1.2, -0.13, 0.11, 0.035), { steps: 5 });
      turn(b, box(1.17, 1.24, -0.08, 0.06, 0.016));
      turn(b, box(0.84, 0.885, -0.1, 0.08, 0.01));
      turn(b, box(0.9, 1.16, -0.2, -0.17, 0.008)); // heat sink
      around(b, 96, 0.36, box(1.12, 1.22, -0.26, -0.17, 0.006), { steps: 1 });
    },
    steel: (b) => {
      around(b, N, 0.2, box(0.925, 1.155, 0.1, 0.126, 0.014), { steps: 4 });
      around(b, N, 0.12, box(1.05, 1.145, 0.124, 0.142, 0.008), { steps: 3 }); // raised boss
      turn(b, box(1.235, 1.262, -0.03, 0.03, 0.008));
      around(b, 120, 0.3, box(1.2, 1.232, 0.058, 0.066, 0.002), { steps: 1 }); // fine cooling fins
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU;
        for (const s of [-0.038, 0.038]) bolt(b, 0.948, a + s, 0.126, 0.0125, 0.012);
        for (const s of [-0.12, 0.12]) bolt(b, 1.178, a + s * 0.62, 0.11, 0.011, 0.01);
      }
    },
    black: (b) => {
      around(b, N, 0.12, box(0.975, 1.035, 0.125, 0.13, 0.002), { steps: 4 }); // recess in each clamp
      for (const r of [0.992, 1.018]) around(b, N, 0.1, box(r, r + 0.006, 0.13, 0.133, 0.001), { steps: 3 });
      turn(b, round(1.135, 0.0085, 0.07, 8)); // conduits, looping clamp to clamp
      turn(b, round(0.895, 0.0085, 0.085, 8));
      around(b, N * 2, 0.06, box(1.12, 1.152, 0.055, 0.086, 0.004), { steps: 2, offset: 0.5 }); // and their clips
    },
  });
  set(rotor, {
    steel: (b) => {
      turn(b, box(0.735, 0.756, -0.035, 0.035, 0.008));
      turn(b, box(0.82, 0.832, -0.03, 0.03, 0.005));
      around(b, 108, 0.35, box(0.738, 0.753, 0.034, 0.038, 0.001), { steps: 1 });
    },
    graphite: (b) => around(b, 36, 0.14, box(0.754, 0.822, -0.02, 0.026, 0.003), { steps: 1, offset: 0.5 }), // vanes
    ice: (b) => around(b, 36, 0.36, box(0.766, 0.81, -0.012, 0.016, 0.004), { steps: 1 }),
  });
  set(plates, {
    graphite: (b) => around(b, 5, 0.72, box(1.3, 1.37, -0.06, 0.045, 0.02), { steps: 18 }),
    steel: (b) => {
      around(b, 5, 0.5, box(1.315, 1.35, 0.044, 0.054, 0.004), { steps: 14 });
      for (let i = 0; i < 5; i++) for (const s of [-0.39, 0.39]) bolt(b, 1.335, (i / 5) * TAU + s, 0.045, 0.012, 0.009);
    },
    black: (b) => { // vents
      for (let i = 0; i < 5; i++) for (let k = -2; k <= 2; k++) { const a = (i / 5) * TAU + k * 0.07; turn(b, box(1.322, 1.343, 0.053, 0.057, 0.001), a - 0.022, a + 0.022, 2); }
    },
    ember: (b) => around(b, 5, 0.1, box(1.366, 1.376, -0.03, 0.02, 0.002), { steps: 4 }),
  });
  // The core: ten lengths of lit tube, so a surge can run round them, with the
  // light it throws into the air and onto the metal.
  const core = Array.from({ length: N }, (_, i) => {
    const b = bag();
    turn(b, round(1, 0.056, 0, 16), ((i + 0.16) / N) * TAU, ((i + 0.84) / N) * TAU, 14);
    const m = lamp('ice');
    solid(body, b, m);
    return m;
  });
  const BLUE = dark ? 0x6cc6ff : 0x2aa9ff;
  const air = halo(body, BLUE, 0.8, 1.2, 0.07);
  const inner = halo(rotor, BLUE, 0.7, 0.88, 0.03);
  const cast = shine(body, BLUE, -0.85, 0.42);

  let charge = 0;
  return (t, dt, { speed, near }) => {
    charge += (near * 0.5 + Math.min(1, speed) - charge) * Math.min(1, dt * 2);
    const breath = 0.85 + 0.15 * Math.sin(t * 2.1);
    core.forEach((m, i) => {
      const surge = Math.max(0, Math.cos(t * (1.6 + charge) - (i / N) * TAU)) ** 6; // one bright spot, going round
      m.emissiveIntensity = (0.72 + 0.6 * surge + 0.3 * charge) * breath;
    });
    air.opacity = (dark ? 0.3 : 0.62) * breath * (1 + 0.5 * charge);
    inner.opacity = (dark ? 0.22 : 0.5) * breath * (1 + 0.5 * charge);
    cast.intensity = (dark ? 0.45 : 4) * breath * (1 + 0.8 * charge);
    rotor.rotation.z -= dt * (0.5 + speed * 2.5);
    plates.rotation.z += dt * (0.12 + speed * 0.5);
    glow('ice', 0.82 + 0.12 * Math.sin(t * 2.1) + Math.min(0.5, speed * 0.6));
  };
}

reactor.finish = 'charged';
