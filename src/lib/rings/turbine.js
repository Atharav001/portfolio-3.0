import { TAU, around, bag, bolt, box, cast, round, sheet, turn } from './shapes';

// Turbine: a jet-engine intake. A polished lip, swept blades driven from the
// rim (so the middle stays open), and a hot ring behind that glows as it
// spools up.
export default function turbine({ group, set, solid, glow, M }) {
  const cowl = group(); const fan = group(); const stator = group();
  set(cowl, {
    steel: (b) => cast(b, [
      [1.02, 0.02], [1.015, 0.09], [1.03, 0.15], [1.07, 0.19], [1.12, 0.2], [1.165, 0.18], [1.2, 0.13], [1.222, 0.06],
      [1.226, 0.02], [1.05, 0.01],
    ]),
    graphite: (b) => {
      cast(b, [[1.225, 0.012], [1.232, -0.06], [1.225, -0.16], [1.2, -0.27], [1.165, -0.36], [1.14, -0.36], [1.04, -0.3], [1.03, 0.012]]);
      around(b, 12, 0.3, box(1.2, 1.238, -0.2, -0.06, 0.012), { steps: 5 });
    },
    black: (b) => {
      turn(b, box(1.222, 1.236, -0.004, 0.016, 0.003));
      turn(b, box(1.205, 1.235, -0.232, -0.222, 0.002));
      turn(b, box(1.0, 1.035, -0.3, 0.03, 0.006));
    },
    orange: (b) => turn(b, box(1.2, 1.2365, -0.262, -0.24, 0.004)),
    blade: (b) => { for (let i = 0; i < 36; i++) bolt(b, 1.142, (i / 36) * TAU, 0.188, 0.009, 0.008); },
  });

  const N = 26;
  const blades = bag();
  for (let i = 0; i < N; i++) {
    sheet(blades, (u, v) => {
      const r = 1.02 - 0.275 * u;
      const pitch = 0.62 + 0.42 * u; // flatter at the rim, steeper at the tip
      const c = (v - 0.5) * (0.24 - 0.07 * u);
      const a = (i / N) * TAU + 0.34 * u ** 1.4 + (c * Math.cos(pitch)) / r;
      const z = -0.07 + c * Math.sin(pitch) + 0.022 * Math.sin(Math.PI * v);
      return [Math.cos(a) * r, Math.sin(a) * r, z];
    }, 9, 5);
  }
  M.blade.side = 2;
  solid(fan, blades, M.blade);
  set(fan, {
    steel: (b) => turn(b, box(0.725, 0.75, -0.13, 0, 0.01)),
    ember: (b) => around(b, 3, 0.05, box(0.722, 0.753, -0.09, -0.04, 0.003), { steps: 3 }),
    brass: (b) => around(b, N, 0.16, box(1.0, 1.016, -0.1, -0.03, 0.003), { steps: 1, offset: 0.1 }),
  });
  set(stator, {
    graphite: (b) => around(b, 10, 0.09, box(0.8, 1.02, -0.3, -0.22, 0.01), { steps: 1 }),
    copper: (b) => turn(b, box(0.775, 0.8, -0.3, -0.21, 0.008)),
    ember: (b) => { turn(b, round(0.99, 0.013, -0.31, 8)); turn(b, round(0.787, 0.006, -0.205, 8)); },
  });

  let rpm = 0.5;
  return (t, dt, { speed, near }) => {
    rpm += (0.5 + near * 0.9 + speed * 5 - rpm) * Math.min(1, dt * 1.4); // heavy: spools up and down slowly
    fan.rotation.z -= dt * rpm;
    glow('ember', Math.min(1.7, 0.55 + rpm * 0.32));
  };
}
