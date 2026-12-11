import { bag } from './shapes';

/*
 * Turns a ring design into meshes: the materials, the studio they reflect,
 * and the helpers a design file gets. A design is a function that builds its
 * parts and returns step(t, dt, input), called every frame, where input is
 *   x, y   the pointer from the ring's centre, about -1..1
 *   near   0..1, whether the pointer is in the hero
 *   speed  how fast the ring is being moved
 *   age    seconds since the ring was revealed; negative until then
 *
 * The kit supplies the three.js classes (see heroSignal.js).
 */

// A small photo studio, drawn once per theme. Reflections of it are what make
// the metal read as metal: big soft boxes for the sweep of light across a
// curve, thin strips for the crisp line along an edge.
function studio(dark) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 512);
  // dark: a black room with bright lamps. light: a bright room with soft greys
  (dark ? ['#34373f', '#121317', '#060607'] : ['#f3f0ea', '#b9b5ae', '#6f6a64'])
    .forEach((col, k) => base.addColorStop(k / 2, col));
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  const lamp = (x, y, w, h, col, blur) => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (!dark) { // flags: something dark to reflect, or bright metal has no edges
    lamp(600, 208, 300, 88, '#2a2826', 30);
    lamp(40, 300, 260, 60, '#4a4642', 30);
  }
  lamp(70, 44, 250, 96, '#ffffff', 14); // key soft box
  lamp(96, 160, 200, 10, dark ? '#9aa0ad' : '#ffffff', 5); // and its lower edge
  lamp(450, 18, 350, 44, '#f6f4ff', 10); // overhead strip
  lamp(560, 92, 190, 5, '#ffffff', 2); // a thin tube below it, for sharp edges
  lamp(846, 140, 44, 240, dark ? '#ffb58a' : '#ffe2cf', 16); // warm side
  lamp(918, 120, 7, 260, '#ffffff', 2); // with a hard strip beside it
  lamp(0, 220, 40, 220, dark ? '#b4bfe6' : '#e6e9f5', 18); // cool side
  lamp(350, 236, 310, 16, '#ffffff', 8); // horizon line
  lamp(520, 410, 300, 44, dark ? '#ff8a52' : '#e8b79a', 26); // warm bounce from below
  return c;
}

// The finish a lathe leaves: fine rings of slightly rougher and smoother metal
function turned() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  let seed = 5; let y = 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  while (y < 256) {
    const h = 1 + Math.floor(rnd() * 3);
    const v = 168 + Math.floor(rnd() * 87);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, y, 4, h);
    y += h;
  }
  return c;
}
const TURNED = new Set(['steel', 'graphite', 'blade', 'copper', 'brass']);

// Each metal, per theme: [colour, metalness, roughness, reflection].
// Colours are kept dark and reflections strong, so metal takes its shine from
// the neutral studio more than from the scene's coloured lamps, which would
// tint it. On paper it is paler and more satin, as those lamps are far stronger.
const METALS = {
  dark: {
    steel: [0x8e9095, 1, 0.24, 3.8],
    graphite: [0x36383d, 1, 0.34, 4.4],
    black: [0x111215, 0.8, 0.5, 2.6],
    carbon: [0x1b1c20, 0.7, 0.4, 3.4],
    blade: [0x5f6167, 1, 0.28, 4],
    copper: [0xa85c30, 1, 0.28, 3.8],
    brass: [0xb08438, 1, 0.26, 3.6],
    orange: [0xc9431c, 0.8, 0.34, 3],
  },
  light: { // a touch cool, to balance the theme's warm lamps
    steel: [0xcdcdce, 1, 0.36, 1.9],
    graphite: [0x9a9ca2, 1, 0.42, 2],
    black: [0x4a4b51, 0.8, 0.48, 1.4],
    carbon: [0x666870, 0.75, 0.44, 1.7],
    blade: [0xb2b3b6, 1, 0.4, 1.9],
    copper: [0xc59a80, 1, 0.4, 1.8],
    brass: [0xc6b394, 1, 0.4, 1.8],
    orange: [0xd4805f, 0.75, 0.44, 1.5],
  },
};
const LIGHTS = { ember: [0xff6b3d, 0xf0551a], ice: [0xa9dcff, 0x7cbfe8] }; // dark, light theme

export function forge(design, kit, theme) {
  const { Mesh, Object3D, BufferGeometry, Attribute, Material, Texture } = kit;
  const dark = theme !== 'light';
  const trash = [];
  const keep = (x) => { trash.push(x); return x; };

  let env = null;
  if (Texture) {
    env = keep(new Texture(studio(dark)));
    env.mapping = 303; // EquirectangularReflectionMapping
    env.colorSpace = 'srgb';
    env.needsUpdate = true;
  }
  let finish = null;
  if (Texture) {
    finish = keep(new Texture(turned()));
    finish.wrapS = 1000; finish.wrapT = 1000; // RepeatWrapping
    finish.anisotropy = 8;
    finish.needsUpdate = true;
  }
  const M = {};
  Object.entries(METALS[dark ? 'dark' : 'light']).forEach(([name, [color, metalness, roughness, reflect]]) => {
    M[name] = keep(new Material({ color, metalness, roughness, ...(env ? { envMap: env, envMapIntensity: reflect } : {}), ...(finish && TURNED.has(name) ? { roughnessMap: finish } : {}) }));
  });
  Object.entries(LIGHTS).forEach(([name, colors]) => {
    M[name] = keep(new Material({ color: 0x000000, emissive: colors[dark ? 0 : 1], roughness: 1, metalness: 0 }));
  });

  // the smear of something spinning too fast to see; designs set its opacity
  M.haze = keep(new Material({ color: dark ? 0x6a6c72 : 0xb9babd, metalness: 0.6, roughness: 0.5, transparent: true, opacity: 0, depthWrite: false, side: 2, ...(env ? { envMap: env, envMapIntensity: dark ? 3 : 1.6 } : {}) }));

  const root = new Object3D();
  const group = (parent = root) => { const o = new Object3D(); parent.add(o); return o; };
  const geometry = (b) => {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Attribute(new Float32Array(b.pos), 3));
    g.setAttribute('normal', new Attribute(new Float32Array(b.nor), 3));
    // texture runs along the radius and the depth, so it turns into rings
    const n = b.pos.length / 3; const uv = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) {
      const x = b.pos[k * 3]; const y = b.pos[k * 3 + 1]; const z = b.pos[k * 3 + 2];
      uv[k * 2] = Math.atan2(y, x); uv[k * 2 + 1] = Math.hypot(x, y) + z;
    }
    g.setAttribute('uv', new Attribute(uv, 2));
    g.setIndex(b.idx);
    return g;
  };
  const place = (parent, geo, material) => {
    const m = new Mesh(geo, material);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  const solid = (parent, b, material) => place(parent, geometry(b), material);
  // set(parent, { steel: (b) => ..., black: (b) => ... })
  const set = (parent, parts) => Object.entries(parts).forEach(([name, draw]) => {
    const b = bag();
    draw(b);
    solid(parent, b, M[name]);
  });
  const glow = (name, value) => { M[name].emissiveIntensity = value; };
  // a separate copy of a light, so it can pulse on its own
  const lamp = (name) => keep(M[name].clone());

  const step = design({ root, group, set, solid, geometry, place, glow, lamp, M });
  return { root, step, dispose() { trash.forEach((x) => x.dispose()); } };
}
