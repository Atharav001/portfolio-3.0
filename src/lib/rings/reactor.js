import { TAU, around, bolt, box, round, turn } from './shapes';

// Reactor: a powered core. Copper windings over a lit ring, held by armoured
// clamps; a vaned rotor inside and split plates outside.
export default function reactor({ group, set, glow }) {
  const body = group(); const rotor = group(); const plates = group();
  const N = 10;
  set(body, {
    ice: (b) => {
      turn(b, round(1, 0.05, 0, 16));
      around(b, N, 0.09, box(1.09, 1.135, 0.128, 0.146, 0.004), { steps: 2 });
    },
    copper: (b) => {
      for (let i = 0; i < N; i++) {
        for (let k = -2; k <= 2; k++) {
          const a = ((i + 0.5) / N) * TAU + k * 0.056;
          turn(b, round(1, 0.1, 0, 10), a - 0.021, a + 0.021, 2);
        }
      }
    },
    graphite: (b) => {
      around(b, N, 0.33, box(0.86, 1.2, -0.13, 0.11, 0.035), { steps: 5 });
      turn(b, box(1.17, 1.24, -0.08, 0.06, 0.016));
      turn(b, box(0.84, 0.885, -0.1, 0.08, 0.01));
    },
    steel: (b) => {
      around(b, N, 0.19, box(0.93, 1.15, 0.1, 0.13, 0.016), { steps: 4 });
      turn(b, box(1.235, 1.262, -0.03, 0.03, 0.008));
      for (let i = 0; i < N; i++) {
        bolt(b, 0.965, (i / N) * TAU, 0.13, 0.02, 0.014);
        for (const o of [-0.07, 0.07]) bolt(b, 1.205, (i / N) * TAU + o, 0.06, 0.015, 0.012);
      }
    },
    black: (b) => around(b, N, 0.22, box(1.03, 1.085, 0.127, 0.134, 0.003), { steps: 4 }),
  });
  set(rotor, {
    steel: (b) => { turn(b, box(0.735, 0.758, -0.035, 0.035, 0.008)); turn(b, box(0.818, 0.832, -0.03, 0.03, 0.005)); },
    ice: (b) => around(b, 36, 0.34, box(0.764, 0.812, -0.012, 0.02, 0.004), { steps: 1 }),
  });
  set(plates, {
    graphite: (b) => around(b, 5, 0.72, box(1.3, 1.37, -0.06, 0.045, 0.02), { steps: 18 }),
    steel: (b) => around(b, 5, 0.5, box(1.315, 1.35, 0.044, 0.056, 0.004), { steps: 14 }),
    ember: (b) => around(b, 5, 0.1, box(1.366, 1.376, -0.03, 0.02, 0.002), { steps: 4 }),
  });
  return (t, dt, { speed }) => {
    rotor.rotation.z -= dt * (0.5 + speed * 2.5);
    plates.rotation.z += dt * (0.12 + speed * 0.5);
    glow('ice', 0.82 + 0.12 * Math.sin(t * 2.1) + Math.min(0.5, speed * 0.6));
  };
}
