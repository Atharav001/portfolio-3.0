import { TAU, around, bag, bolt, box, cast, round, sheet, turn } from './shapes';

// Turbine: a jet-engine intake. A polished lip, composite blades with metal
// leading edges, driven from the rim so the middle stays open; a copper guide
// stage and a hot ring behind that glow as it spools up; a chevron nozzle.
export default function turbine({ group, set, solid, glow, M }) {
  const cowl = group(); const fan = group(); const stage = group();
  M.blade.side = 2; M.carbon.side = 2; M.copper.side = 2; M.steel.side = 2;

  set(cowl, {
    steel: (b) => cast(b, [
      [1.07, 0.02], [1.066, 0.08], [1.078, 0.13], [1.106, 0.164], [1.142, 0.175], [1.176, 0.158], [1.204, 0.114], [1.221, 0.06],
      [1.226, 0.02], [1.085, 0.01],
    ]),
    graphite: (b) => {
      cast(b, [[1.225, 0.006], [1.232, -0.06], [1.225, -0.16], [1.2, -0.27], [1.168, -0.35], [1.14, -0.35], [1.08, -0.3], [1.075, 0.006]]);
      around(b, 6, 0.5, box(1.2, 1.2375, -0.2, -0.05, 0.01), { steps: 10 }); // access panels
    },
    black: (b) => {
      turn(b, box(1.222, 1.2335, -0.004, 0.016, 0.003)); // seam behind the lip
      turn(b, box(1.064, 1.09, -0.3, 0.03, 0.006));
      turn(b, box(1.19, 1.2215, -0.222, -0.216, 0.001));
      for (let i = 0; i < 6; i++) { // louvres in every other panel, latches in the rest
        const a = (i / 6) * TAU;
        if (i % 2) for (let k = 0; k < 4; k++) turn(b, box(1.236, 1.2395, -0.16 + k * 0.026, -0.15 + k * 0.026, 0.001), a - 0.12, a + 0.12, 6);
        else for (const o of [-0.18, 0.18]) turn(b, box(1.236, 1.24, -0.14, -0.11, 0.002), a + o - 0.018, a + o + 0.018, 1);
      }
    },
    orange: (b) => { turn(b, box(1.2, 1.2175, -0.25, -0.236, 0.003)); turn(b, box(1.19, 1.211, -0.262, -0.257, 0.001)); },
    blade: (b) => {
      for (let i = 0; i < 60; i++) bolt(b, 1.142, (i / 60) * TAU, 0.172, 0.0055, 0.006);
      for (let i = 0; i < 18; i++) { // chevron nozzle
        const a0 = (i / 18) * TAU;
        sheet(b, (u, v) => {
          const a = a0 + (u - 0.5) * (TAU / 18) * (1 - v);
          const r = 1.166 - 0.035 * v;
          return [Math.cos(a) * r, Math.sin(a) * r, -0.345 - 0.095 * v];
        }, 6, 4);
      }
    },
  });

  const N = 28;
  const skin = bag(); const edge = bag();
  const wing = (i, lift, v0, v1) => (u, w) => {
    const v = v0 + (v1 - v0) * w;
    const r = 1.07 - 0.32 * u;
    const pitch = 0.62 + 0.42 * u; // flatter at the rim, steeper at the tip
    const c = (v - 0.5) * (0.235 - 0.07 * u);
    const a = (i / N) * TAU + 0.36 * u ** 1.4 + (c * Math.cos(pitch)) / r;
    return [Math.cos(a) * r, Math.sin(a) * r, -0.07 + c * Math.sin(pitch) + 0.024 * Math.sin(Math.PI * v) + lift];
  };
  for (let i = 0; i < N; i++) {
    sheet(skin, wing(i, 0, 0, 1), 10, 6);
    sheet(edge, wing(i, 0.004, 0.86, 1.03), 10, 2);
  }
  solid(fan, skin, M.carbon);
  solid(fan, edge, M.steel);
  set(fan, {
    blade: (b) => { turn(b, box(0.728, 0.75, -0.13, -0.005, 0.008)); around(b, N, 0.3, box(1.052, 1.066, -0.1, -0.03, 0.003), { steps: 2, offset: 0.1 }); },
    black: (b) => around(b, N, 0.4, box(0.724, 0.732, -0.1, -0.035, 0.002), { steps: 2 }),
    ember: (b) => around(b, 3, 0.05, box(0.722, 0.753, -0.085, -0.045, 0.003), { steps: 3 }),
  });

  const guides = bag();
  for (let i = 0; i < 46; i++) {
    sheet(guides, (u, v) => {
      const r = 1.05 - 0.255 * u; const c = (v - 0.5) * 0.09;
      const a = (i / 46) * TAU - (c * 0.75) / r;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.235 + c * 0.7];
    }, 3, 2);
  }
  solid(stage, guides, M.copper);
  set(stage, {
    graphite: (b) => turn(b, box(0.772, 0.797, -0.29, -0.2, 0.008)),
    ember: (b) => { turn(b, round(1.035, 0.013, -0.315, 8)); turn(b, round(0.784, 0.005, -0.196, 8)); },
  });

  let rpm = 0.5;
  return (t, dt, { speed, near }) => {
    rpm += (0.5 + near * 0.9 + speed * 5 - rpm) * Math.min(1, dt * 1.4); // heavy: spools up and down slowly
    fan.rotation.z -= dt * rpm;
    stage.rotation.z += dt * rpm * 0.15;
    glow('ember', Math.min(1.7, 0.55 + rpm * 0.32));
  };
}
