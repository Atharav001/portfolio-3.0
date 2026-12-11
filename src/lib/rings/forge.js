import { bag } from './shapes';

/*
 * Turns a ring design into meshes: the materials, the studio they reflect,
 * and the helpers a design file gets. A design is a function that builds its
 * parts and returns step(t, dt, input), called every frame, where input is
 *   x, y   the pointer from the ring's centre, about -1..1
 *   near   0..1, whether the pointer is in the hero
 *   speed  how fast the ring is being moved
 *
 * The kit supplies the three.js classes (see heroSignal.js).
 */

// A small photo studio, drawn once per theme. Reflections of it are what make
// the metal read as metal.
function studio(dark) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 256);
  (dark ? ['#3a3d48', '#15161b', '#08080a'] : ['#d9d6d0', '#8d8a86', '#4b4743'])
    .forEach((col, i) => base.addColorStop(i / 2, col));
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  const lamp = (x, y, w, h, col, blur) => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (!dark) lamp(330, 120, 120, 60, '#1d1c20', 14); // something dark to reflect, for contrast
  lamp(40, 24, 120, 46, '#ffffff', 10); // key
  lamp(230, 10, 170, 22, '#f4f1ff', 8); // overhead strip
  lamp(420, 70, 26, 120, '#ffb58a', 12); // warm side
  lamp(0, 110, 22, 110, '#8fa2ff', 12); // cool side
  lamp(180, 118, 150, 10, '#ffffff', 6); // horizon line
  lamp(260, 205, 150, 22, '#ff8a52', 16); // warm bounce from below
  return c;
}

//            colour    metal  rough reflect
const METALS = {
  steel: [0xb9bcc4, 1, 0.26, 1.15],
  graphite: [0x565a65, 0.9, 0.36, 1.1],
  black: [0x15161a, 0.7, 0.5, 0.7],
  blade: [0x8a8d97, 0.95, 0.3, 1.1],
  copper: [0xd07a43, 1, 0.3, 1.2],
  brass: [0xe0ac4f, 1, 0.27, 1.2],
  blued: [0x3350d8, 0.9, 0.25, 1.2],
  orange: [0xe2562a, 0.75, 0.34, 1],
  ruby: [0xd1224a, 0.35, 0.12, 1.4],
};
const LIGHTS = { ember: [0xff6b3d, 0xf0551a], ice: [0xa9dcff, 0x4aa8e8] }; // dark, light theme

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
  const M = {};
  Object.entries(METALS).forEach(([name, [color, metalness, roughness, reflect]]) => {
    M[name] = keep(new Material({ color, metalness, roughness, ...(env ? { envMap: env, envMapIntensity: reflect * (dark ? 2.3 : 1.5) } : {}) }));
  });
  Object.entries(LIGHTS).forEach(([name, colors]) => {
    M[name] = keep(new Material({ color: 0x000000, emissive: colors[dark ? 0 : 1], roughness: 1, metalness: 0 }));
  });

  const root = new Object3D();
  const group = (parent = root) => { const o = new Object3D(); parent.add(o); return o; };
  const geometry = (b) => {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Attribute(new Float32Array(b.pos), 3));
    g.setAttribute('normal', new Attribute(new Float32Array(b.nor), 3));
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
