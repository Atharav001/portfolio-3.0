import { TAU, around, bag, bolt, box, cast, rod, round, sheet, turn } from '../engine/shapes';

// Turbine: a jet-engine intake. A deep polished lip on a satin nacelle; wide
// swept blades with metal leading edges, driven from the rim so the middle
// stays open; guide vanes and a hot ring behind; a chevron nozzle. It spools
// up hard when the page opens, then settles.
const BLADES = 22;

export default function turbine({ group, set, solid, glow, halo, shine, M, dark }) {
  const cowl = group(); const fan = group(); const stage = group();
  [M.blade, M.carbon, M.copper, M.steel, M.graphite, M.bright].forEach((m) => { m.side = 2; });

  set(cowl, {
    steel: (b) => cast(b, [ // the lip
      [1.12, 0.0], [1.094, 0.0], [1.084, 0.05], [1.083, 0.11], [1.09, 0.165], [1.105, 0.21], [1.126, 0.238], [1.15, 0.246],
      [1.176, 0.236], [1.202, 0.206], [1.227, 0.16], [1.248, 0.1], [1.262, 0.04], [1.267, 0.0],
    ], 160),
    graphite: (b) => {
      cast(b, [[1.267, -0.008], [1.278, -0.07], [1.283, -0.15], [1.28, -0.24], [1.268, -0.33], [1.246, -0.42], [1.215, -0.5], [1.19, -0.5], [1.13, -0.3], [1.11, -0.008]], 160);
      around(b, 6, 0.5, box(1.25, 1.2875, -0.245, -0.075, 0.006), { steps: 12 }); // access panels
      for (let k = 0; k < 4; k++) turn(b, round(1.088, 0.0045, 0.0 - k * 0.018, 6)); // liner grooves
    },
    black: (b) => {
      turn(b, box(1.25, 1.2705, -0.013, 0.003, 0.003)); // seam behind the lip
      turn(b, box(1.086, 1.11, -0.36, 0.01, 0.006)); // the duct
      turn(b, box(1.25, 1.281, -0.262, -0.257, 0.001));
      for (let i = 0; i < 6; i++) { // louvres in every other panel, latches in the rest
        const a = (i / 6) * TAU;
        if (i % 2) for (let k = 0; k < 4; k++) turn(b, box(1.285, 1.2895, -0.2 + k * 0.026, -0.19 + k * 0.026, 0.001), a - 0.12, a + 0.12, 6);
        else for (const o of [-0.19, 0.19]) turn(b, box(1.285, 1.29, -0.175, -0.145, 0.002), a + o - 0.018, a + o + 0.018, 1);
      }
    },
    brass: (b) => turn(b, box(1.08, 1.088, -0.235, -0.22, 0.002)),
    orange: (b) => { turn(b, box(1.24, 1.2765, -0.302, -0.288, 0.003)); turn(b, box(1.23, 1.273, -0.316, -0.311, 0.001)); },
    blade: (b) => {
      for (let i = 0; i < 72; i++) bolt(b, 1.202, (i / 72) * TAU, 0.2045, 0.004, 0.005); // rivets
      for (let i = 0; i < 20; i++) { // chevron nozzle
        const a0 = (i / 20) * TAU;
        sheet(b, (u, v) => {
          const a = a0 + (u - 0.5) * (TAU / 20) * (1 - v);
          const r = 1.213 - 0.04 * v;
          return [Math.cos(a) * r, Math.sin(a) * r, -0.492 - 0.1 * v];
        }, 6, 4);
      }
      for (const a of [0.62, 2.52]) { // strakes, one on each shoulder
        sheet(b, (u, v) => {
          const r = 1.275 + 0.05 * v * Math.sin(Math.PI * 0.5 * u) * (u > 0.86 ? (1 - u) / 0.14 : 1);
          return [Math.cos(a + v * 0.012) * r, Math.sin(a + v * 0.012) * r, -0.05 - 0.3 * u];
        }, 12, 3);
      }
      for (const a of [1.2, -0.35]) { // air-data probes
        const at = (r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
        rod(b, at(1.26, -0.05), at(1.3, -0.05), 0.006, 8);
        rod(b, at(1.298, -0.055), at(1.298, 0.005), 0.0045, 8);
      }
    },
  });

  // ---------- fan ----------
  const front = bag(); const back = bag(); const edge = bag();
  const wing = (i, lift, v0, v1) => (u, w) => {
    const v = v0 + (v1 - v0) * w;
    const r = 1.08 - 0.318 * u;
    const pitch = 0.5 + 0.48 * u; // flatter at the rim, steeper at the tip
    const chord = 0.36 - 0.12 * u + 0.05 * Math.sin(Math.PI * u); // scimitar
    const c = (v - 0.5) * chord;
    const a = (i / BLADES) * TAU + 0.4 * u ** 1.5 + (c * Math.cos(pitch)) / r;
    const camber = 0.036 * Math.sin(Math.PI * v) * (1 - 0.3 * u);
    return [Math.cos(a) * r, Math.sin(a) * r, -0.1 + c * Math.sin(pitch) + camber + lift];
  };
  for (let i = 0; i < BLADES; i++) {
    sheet(front, wing(i, 0, 0, 1), 14, 10);
    sheet(back, wing(i, -0.012, 0.02, 0.99), 14, 6);
    sheet(edge, wing(i, 0.0035, 0.9, 1.015), 14, 3);
  }
  solid(fan, front, M.graphite);
  solid(fan, back, M.carbon);
  solid(fan, edge, M.bright);
  set(fan, {
    blade: (b) => cast(b, [ // the ring the tips are fixed to
      [0.715, -0.2], [0.708, -0.12], [0.71, -0.03], [0.718, 0.015], [0.732, 0.034], [0.747, 0.028], [0.759, 0.004], [0.766, -0.05], [0.766, -0.15], [0.758, -0.2],
    ]),
    steel: (b) => {
      around(b, BLADES, 0.45, box(1.068, 1.082, -0.2, -0.01, 0.003), { steps: 3, offset: 0.1 });
      for (let i = 0; i < 36; i++) bolt(b, 0.747, (i / 36) * TAU, 0.027, 0.0045, 0.004);
    },
    black: (b) => { turn(b, box(0.7365, 0.7395, 0.028, 0.036, 0.001)); },
    ember: (b) => { turn(b, round(0.7145, 0.0036, 0.008, 6)); around(b, 3, 0.035, box(0.712, 0.772, -0.09, -0.055, 0.002), { steps: 3 }); },
    haze: (b) => turn(b, box(0.775, 1.075, -0.102, -0.1, 0.0005)),
  });

  // ---------- behind the fan ----------
  const vanes = bag();
  for (let i = 0; i < 40; i++) {
    sheet(vanes, (u, v) => {
      const r = 1.085 - 0.29 * u; const c = (v - 0.5) * 0.12;
      const a = (i / 40) * TAU - (c * 0.65) / r - 0.06 * u;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.315 + c * 0.76 + 0.01 * Math.sin(Math.PI * v)];
    }, 4, 4);
  }
  solid(stage, vanes, M.copper);
  set(stage, {
    graphite: (b) => cast(b, [[0.775, -0.45], [0.772, -0.3], [0.782, -0.262], [0.798, -0.258], [0.808, -0.3], [0.805, -0.45]]),
    copper: (b) => turn(b, box(1.05, 1.12, -0.46, -0.42, 0.008)),
    ember: (b) => { turn(b, round(1.045, 0.017, -0.43, 10)); turn(b, round(0.815, 0.007, -0.395, 8)); },
  });

  // the heat behind it, on the vanes and the backs of the blades
  const heat = shine(stage, 0xff7a3d, 0, -0.55);
  const bloom = halo(stage, 0xff6b3d, 0.86, 1.1, -0.36);

  let rate = 0; // radians a second
  return (t, dt, { speed, near, age }) => {
    // Spin up, then coast. Keep each step below half a blade pitch so
    // slower displays don't make the rotor appear to reverse direction.
    const launch = 3.6 * Math.exp(-Math.max(0, age - 0.32) / 0.45);
    const want = age < 0 ? 0 : Math.min(5.8, 2.25 + near * 0.65 + speed * 2 + launch);
    rate += (want - rate) * (1 - Math.exp(-dt * (want > rate ? 5 : 1.6)));
    fan.rotation.z -= Math.min(dt * rate, Math.PI * 0.94 / BLADES);
    stage.rotation.z += dt * rate * 0.08;
    glow('ember', 0.58 + Math.min(1.1, rate * 0.13));
    const hot = Math.min(1.4, 0.35 + rate * 0.12);
    heat.intensity = hot * (dark ? 0.6 : 4);
    bloom.opacity = hot * (dark ? 0.12 : 0.4);
    M.haze.opacity = 0.1 * Math.min(1, Math.max(0, (rate - 3.4) / 2.4));
  };
}

// The gauge's outer ticks align with the casing. Its inner circle at
// 80 / 95 of that radius lands on the inner lip (1.08).
turbine.gaugeRadius = 1.28;
turbine.finish = 'stealth';
