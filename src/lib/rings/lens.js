import { TAU, around, bolt, box, round, turn } from './shapes';

// Precision lens: a measuring instrument. Deep barrel, knurled grip, an
// engraved bezel that turns like a focus ring, one orange index.
export default function lens({ group, set }) {
  const barrel = group(); const bezel = group();
  set(barrel, {
    graphite: (b) => {
      turn(b, box(0.97, 1.12, -0.3, 0.1, 0.02));
      turn(b, box(0.93, 1.04, -0.38, -0.31, 0.014));
      turn(b, box(1.1, 1.17, 0.045, 0.1, 0.012));
    },
    black: (b) => {
      turn(b, box(0.9, 0.975, -0.34, 0.13, 0.008));
      around(b, 132, 0.56, box(1.11, 1.148, -0.2, 0.03, 0.007), { steps: 1 });
    },
    steel: (b) => {
      turn(b, box(1.105, 1.155, -0.245, -0.215, 0.008));
      turn(b, box(0.885, 0.915, 0.13, 0.17, 0.008));
      for (let i = 0; i < 6; i++) bolt(b, 1.008, (i / 6) * TAU + 0.26, 0.1, 0.016, 0.01);
    },
    ember: (b) => {
      turn(b, round(0.902, 0.0075, 0.176, 8));
      turn(b, [[1.06, 0.205], [1.15, 0.185], [1.15, 0.195], [1.06, 0.215]], Math.PI / 2 - 0.018, Math.PI / 2 + 0.018, 2);
    },
  });
  set(bezel, {
    steel: (b) => turn(b, [[0.925, 0.1], [1.135, 0.1], [1.15, 0.115], [1.15, 0.15], [1.135, 0.165], [0.945, 0.2], [0.925, 0.19]]),
    black: (b) => {
      around(b, 120, 0.16, [[1.075, 0.174], [1.11, 0.168], [1.11, 0.173], [1.075, 0.179]], { steps: 1 });
      around(b, 24, 0.07, [[1.02, 0.184], [1.11, 0.168], [1.11, 0.174], [1.02, 0.19]], { steps: 1 });
      around(b, 60, 0.5, box(1.146, 1.158, 0.112, 0.153, 0.003), { steps: 1 });
    },
    ember: (b) => around(b, 4, 0.016, [[0.97, 0.193], [1.11, 0.168], [1.11, 0.175], [0.97, 0.2]], { steps: 1 }),
  });
  return (t, dt, { x }) => { bezel.rotation.z = x * 2.4 + Math.sin(t * 0.25) * 0.12; };
}
