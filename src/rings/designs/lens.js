import { TAU, around, bolt, box, cast, round, turn } from '../engine/shapes';

// Precision lens: a measuring instrument. A deep barrel with a ribbed grip and
// a scale window, stepped baffles inside, and an engraved bezel that
// turns like a focus ring.
export default function lens({ group, set }) {
  const barrel = group(); const bezel = group(); const aperture = group();

  // the bezel's face slopes inward; marks sit on it
  const face = (r) => 0.165 + (1.135 - r) * 0.184;
  const mark = (r0, r1, h = 0.004) => [[r0, face(r0) - 0.002], [r1, face(r1) - 0.002], [r1, face(r1) + h], [r0, face(r0) + h]];
  const WINDOW = [-0.02, 0.44]; // the scale window, on the side that shows

  set(barrel, {
    graphite: (b) => {
      turn(b, box(0.97, 1.118, -0.31, 0.1, 0.014));
      turn(b, box(1.1, 1.17, 0.042, 0.1, 0.012)); // front collar
      turn(b, box(0.94, 1.06, -0.37, -0.31, 0.012));
    },
    black: (b) => {
      turn(b, box(0.9, 0.975, -0.34, 0.13, 0.008));
      around(b, 64, 0.58, box(1.112, 1.146, -0.088, 0.032, 0.008), { steps: 2 }); // grip
      around(b, 168, 0.5, box(1.112, 1.128, -0.272, -0.232, 0.004), { steps: 1 }); // fine grip
      turn(b, box(1.112, 1.127, -0.208, -0.126, 0.003), ...WINDOW, 14);
      for (let k = 0; k < 8; k++) turn(b, [[0.902, -0.3 + k * 0.05], [0.884, -0.292 + k * 0.05], [0.902, -0.284 + k * 0.05]]); // baffles
    },
    steel: (b) => {
      turn(b, box(1.112, 1.158, -0.112, -0.098, 0.004));
      turn(b, box(1.112, 1.135, -0.226, -0.216, 0.003));
      turn(b, box(0.885, 0.915, 0.13, 0.17, 0.008));
      turn(b, box(0.955, 1.03, -0.392, -0.37, 0.006)); // mount
      around(b, 3, 0.5, box(1.02, 1.062, -0.388, -0.376, 0.004), { steps: 14 });
      for (let i = 0; i < 6; i++) bolt(b, 1.006, (i / 6) * TAU + 0.26, 0.1, 0.015, 0.01);
      // window frame, and the engraving along the smooth band
      for (const z of [-0.214, -0.126]) turn(b, box(1.114, 1.132, z, z + 0.006, 0.002), WINDOW[0] - 0.02, WINDOW[1] + 0.02, 14);
    },
    mark: (b) => {
      for (let k = 0; k < 13; k++) turn(b, box(1.126, 1.13, -0.2, k % 3 ? -0.175 : -0.15, 0.001), WINDOW[0] + 0.03 + k * 0.034, WINDOW[0] + 0.036 + k * 0.034, 1);
      around(b, 90, 0.07, box(1.116, 1.12, -0.208, -0.19, 0.001), { steps: 1 });
    },
    orange: (b) => turn(b, box(1.112, 1.122, -0.292, -0.283, 0.002)),
    ember: (b) => {
      turn(b, round(0.902, 0.0075, 0.176, 8));
      turn(b, box(1.126, 1.133, -0.206, -0.13, 0.001), 0.2, 0.21, 1); // the reading
      turn(b, [[1.06, 0.205], [1.15, 0.185], [1.15, 0.195], [1.06, 0.215]], Math.PI / 2 - 0.018, Math.PI / 2 + 0.018, 2);
      turn(b, round(1.15, 0.012, 0.07, 8), Math.PI / 2 - 0.012, Math.PI / 2 + 0.012, 2);
    },
  });
  set(bezel, {
    steel: (b) => cast(b, [[0.945, 0.1], [1.135, 0.1], [1.15, 0.112], [1.15, 0.15], [1.143, 0.161], [1.11, 0.171], [1.05, 0.1825], [0.99, 0.193], [0.962, 0.197], [0.945, 0.188]]),
    mark: (b) => {
      around(b, 180, 0.12, mark(1.09, 1.112), { steps: 1 });
      around(b, 36, 0.045, mark(1.062, 1.112), { steps: 1 });
      around(b, 12, 0.024, mark(1.012, 1.112), { steps: 1 });
      around(b, 36, 0.06, mark(0.978, 0.988), { steps: 1 }); // inner scale, dots
      turn(b, mark(1.118, 1.1215));
      turn(b, mark(1.0, 1.0025));
    },
    black: (b) => around(b, 72, 0.5, box(1.146, 1.158, 0.114, 0.151, 0.003), { steps: 1 }),
    ember: (b) => around(b, 4, 0.012, mark(1.0, 1.112, 0.005), { steps: 1 }),
  });
  set(aperture, {
    graphite: (b) => turn(b, box(0.917, 0.942, 0.12, 0.185, 0.006)),
    bright: (b) => around(b, 96, 0.4, box(0.921, 0.938, 0.184, 0.189, 0.001), { steps: 1 }),
  });
  return (t, dt, { x }) => {
    bezel.rotation.z = x * 2.4 + Math.sin(t * 0.25) * 0.12;
    aperture.rotation.z = -bezel.rotation.z * 1.6;
  };
}

lens.finish = 'stealth';
