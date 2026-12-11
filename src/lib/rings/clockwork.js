import { TAU, around, bag, bolt, box, gear, rod, round, turn } from './shapes';

// Clockwork: an open watch movement. A toothed ring drives gears that mesh
// with it at their true ratios; ruby bearings, blued screws, a balance wheel
// that beats, and a hand that follows the pointer.
const TEETH = 132; // on the driving ring
const PITCH = 0.9; // its pitch radius
const BRIDGES = [[1.02, 0.34], [2.68, 0.38], [4.88, 0.4]]; // [angle, width]

export default function clockwork({ group, set, solid, M }) {
  const plate = group(); const ring = group(); const hand = group();
  set(plate, {
    graphite: (b) => turn(b, box(0.84, 1.27, -0.1, -0.05, 0.012)),
    black: (b) => { around(b, 120, 0.34, box(0.98, 1.2, -0.051, -0.047, 0.001), { steps: 1 }); },
    steel: (b) => {
      turn(b, [[1.235, -0.12], [1.3, -0.12], [1.315, -0.1], [1.315, 0.03], [1.29, 0.07], [1.245, 0.08], [1.235, 0.07]]);
      turn(b, box(0.79, 0.825, -0.1, 0.04, 0.008));
      rod(b, [1.315, 0, -0.03], [1.36, 0, -0.03], 0.03); // crown stem
      // bridges, across the gears
      for (const [a, w] of BRIDGES) turn(b, box(1.0, 1.065, 0.045, 0.075, 0.012), a - w / 2, a + w / 2, 24);
    },
    brass: (b) => {
      around(b, 24, 0.3, box(1.385, 1.4, -0.07, 0.01, 0.003), { steps: 1 });
      rod(b, [1.35, 0, -0.03], [1.4, 0, -0.03], 0.075, 28); // crown
    },
    blued: (b) => {
      for (const [a, w] of BRIDGES) for (const s of [-0.4, 0.4]) bolt(b, 1.032, a + w * s, 0.075, 0.017, 0.012);
      for (let i = 0; i < 6; i++) bolt(b, 1.2, (i / 6) * TAU + 0.4, -0.05, 0.018, 0.012);
    },
    copper: (b) => { around(b, 60, 0.1, [[1.256, 0.079], [1.285, 0.071], [1.285, 0.076], [1.256, 0.084]], { steps: 1 }); around(b, 12, 0.05, [[1.243, 0.08], [1.288, 0.07], [1.288, 0.078], [1.243, 0.088]], { steps: 1 }); },
  });
  set(ring, {
    brass: (b) => gear(b, TEETH, PITCH, 0.845, -0.045, 0.005, 0.016),
    steel: (b) => around(b, 12, 0.3, box(0.852, 0.872, 0.004, 0.01, 0.002), { steps: 3 }),
  });

  // gears that run off the ring: [teeth, angle, metal]
  const wheels = [[22, 0.75, 'steel'], [16, 1.3, 'brass'], [26, 2.35, 'brass'], [18, 3.0, 'steel'], [20, 3.75, 'copper'], [26, 4.55, 'brass'], [16, 5.2, 'steel']].map(([teeth, a, metal]) => {
    const r = (PITCH * teeth) / TEETH;
    const g = group();
    g.position.set(Math.cos(a) * (PITCH + r), Math.sin(a) * (PITCH + r), 0);
    const b = bag();
    gear(b, teeth, r, r * 0.66, -0.04, 0.005, 0.016);
    for (let k = 0; k < 5; k++) { // spokes
      const s = (k / 5) * TAU;
      turn(b, [[r * 0.2, -0.03], [r * 0.72, -0.03], [r * 0.72, 0], [r * 0.2, 0]], s - 0.13, s + 0.13, 2);
    }
    turn(b, box(r * 0.12, r * 0.27, -0.045, 0.02, 0.004), 0, TAU, 24);
    solid(g, b, M[metal]);
    const j = bag(); turn(j, round(r * 0.07, r * 0.065, 0.022, 10), 0, TAU, 20);
    solid(g, j, M.ruby);
    return { g, a, teeth };
  });

  // balance wheel, beating
  const balance = group();
  balance.position.set(Math.cos(6.0) * 1.07, Math.sin(6.0) * 1.07, 0.03);
  set(balance, {
    brass: (b) => { turn(b, round(0.125, 0.012, 0, 8), 0, TAU, 60); for (let k = 0; k < 3; k++) { const s = (k / 3) * TAU; rod(b, [0, 0, 0], [Math.cos(s) * 0.125, Math.sin(s) * 0.125, 0], 0.007, 8); } },
    blued: (b) => { for (let k = 0; k < 5; k++) turn(b, round(0.03 + k * 0.014, 0.0022, 0.015, 5), 0, TAU, 40); },
    ruby: (b) => turn(b, round(0.013, 0.012, 0.02, 10), 0, TAU, 20),
  });

  set(hand, { ember: (b) => { turn(b, box(1.2, 1.3, 0.092, 0.1, 0.002), -0.014, 0.014, 2); turn(b, round(1.24, 0.004, 0.09, 6)); } });

  let turned = 0;
  return (t, dt, { x, speed }) => {
    // the ring moves in ticks, as an escapement lets it
    const beat = t * 5; const eased = Math.floor(beat) + Math.min(1, (beat % 1) * 3.2);
    turned += dt * speed * 0.9;
    const a = eased * (TAU / TEETH) * 0.5 + turned;
    ring.rotation.z = a;
    wheels.forEach((w) => { w.g.rotation.z = w.a + Math.PI + ((w.a - a) * TEETH - Math.PI) / w.teeth; });
    balance.rotation.z = 1.5 * Math.sin(beat * Math.PI);
    hand.rotation.z = Math.PI / 2 - x * 1.8;
  };
}
