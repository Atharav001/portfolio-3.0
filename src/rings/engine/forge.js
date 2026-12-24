import { bag, rod, round, turn } from './shapes';

/*
 * Turns a ring design into meshes: the materials, the studio they reflect,
 * and the helpers a design file gets. A design is a function that builds its
 * parts and returns step(t, dt, input), called every frame, where input is
 *   x, y   the pointer from the ring's centre, about -1..1
 *   near   0..1, whether the pointer is in the hero
 *   speed  how fast the ring is being moved
 *   age    seconds since the ring was revealed; negative until then
 *
 * A design may also name a finish (see FINISHES), as design.finish.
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

// How light falls away either side of a lamp
function feather() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const g = c.getContext('2d');
  for (let y = 0; y < 128; y++) {
    const d = Math.abs(y - 63.5) / 63.5;
    const v = Math.round(255 * (1 - d) ** 2.2);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, y, 4, 1);
  }
  return c;
}

// Each metal, per theme: [colour, metalness, roughness, reflection, glow].
// Colours are kept dark and reflections strong, so metal takes its shine from
// the neutral studio more than from the scene's coloured lamps, which would
// tint it. On paper it is paler and more satin, as those lamps are far stronger.
// `bright` is for polished edges and `mark` for engraving.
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
    bright: [0x9a9ca2, 1, 0.22, 4],
    mark: [0x9a9ca2, 1, 0.3, 3],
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
    bright: [0xd6d6d8, 1, 0.32, 2],
    mark: [0x8f9198, 0.8, 0.4, 1.4],
  },
};

// Finishes a design can ask for by name (design.finish), over the metals above
const FINISHES = {
  // Matte black, in either theme: soft black bodies, gunmetal where parts
  // move, polished edges, pale engraving, and warm colour only as an accent.
  stealth: {
    dark: {
      steel: [0x30333b, 0.95, 0.28, 5.4],
      graphite: [0x1b1e25, 0.9, 0.36, 4.8],
      black: [0x08080a, 0.6, 0.6, 2],
      carbon: [0x111215, 0.85, 0.42, 3.8],
      blade: [0x484c55, 1, 0.26, 4.6],
      bright: [0xa7a9b0, 1, 0.2, 4],
      mark: [0xcfcabf, 0.1, 0.6, 0.6, 0x2a2926],
      orange: [0xd2471c, 0.6, 0.38, 2.6],
    },
    light: {
      steel: [0x1c1d21, 0.85, 0.44, 1.5],
      graphite: [0x131418, 0.8, 0.56, 1.3],
      black: [0x08080a, 0.5, 0.65, 0.7],
      carbon: [0x17181c, 0.85, 0.46, 1.5],
      blade: [0x35373d, 1, 0.36, 1.6],
      bright: [0xb4b6bc, 1, 0.26, 1.6],
      mark: [0xe9e4d8, 0, 0.7, 0.4, 0x4a4842],
      copper: [0xc4672f, 1, 0.34, 1.9],
      brass: [0xb88a3c, 1, 0.34, 1.8],
      orange: [0xe0501f, 0.5, 0.44, 1.3],
    },
  },
  // Powered up: hot copper and a blue-white core against a dark body
  charged: {
    dark: {
      copper: [0xd8743a, 1, 0.24, 4, 0x2a0d02],
      steel: [0x8e9095, 1, 0.24, 3.8],
    },
    light: {
      steel: [0x9c9fa8, 1, 0.32, 1.7],
      graphite: [0x2b2d35, 0.95, 0.42, 1.8],
      black: [0x121317, 0.7, 0.55, 1],
      copper: [0xf08a4b, 1, 0.26, 2.2, 0x4a1a04],
      orange: [0xf0602c, 0.5, 0.4, 1.4],
      bright: [0xd6d6d8, 1, 0.24, 2],
    },
    lights: { ice: [0xb4e4ff, 0xd9f5ff] },
  },
};
const LIGHTS = { ember: [0xff6b3d, 0xf0551a], ice: [0xa9dcff, 0x7cbfe8] }; // dark, light theme

export function forge(design, kit, theme) {
  const { Mesh, Object3D, BufferGeometry, Attribute, Material, Texture, Light } = kit;
  const finishes = FINISHES[design.finish] ?? {};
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
  const mode = dark ? 'dark' : 'light';
  Object.entries({ ...METALS[mode], ...finishes[mode] }).forEach(([name, [color, metalness, roughness, reflect, emissive = 0]]) => {
    M[name] = keep(new Material({ color, metalness, roughness, emissive, ...(env ? { envMap: env, envMapIntensity: reflect } : {}), ...(finish && TURNED.has(name) ? { roughnessMap: finish } : {}) }));
  });
  Object.entries({ ...LIGHTS, ...finishes.lights }).forEach(([name, colors]) => {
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
    const n = b.pos.length / 3; const uv = new Float32Array(b.uv ?? n * 2);
    for (let k = 0; k < n && !b.uv; k++) {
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

  // A soft ring of light in the air, from radius r0 to r1. The page's dark
  // theme blooms on its own; on paper this is what makes a lamp look lit.
  let falloff = null;
  const halo = (parent, color, r0, r1, z) => {
    if (!Texture) return new Material();
    if (!falloff) { falloff = keep(new Texture(feather())); falloff.needsUpdate = true; }
    const b = bag(); b.uv = [];
    const N = 120;
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
      b.pos.push(c * r0, s * r0, z, c * r1, s * r1, z); b.nor.push(0, 0, 1, 0, 0, 1); b.uv.push(0.5, 0, 0.5, 1);
      if (k) { const m = k * 2; b.idx.push(m - 2, m - 1, m, m, m - 1, m + 1); }
    }
    const material = keep(new Material({ color: 0x000000, emissive: color, roughness: 1, metalness: 0, alphaMap: falloff, transparent: true, depthWrite: false, side: 2, blending: dark ? 2 : 1 }));
    place(parent, geometry(b), material).renderOrder = 2;
    return material;
  };
  // A real light, so a glow falls on the metal around it. The scene's own
  // lamps are far brighter on paper, so it has to be brighter there too. Keep
  // it behind the strands (they run through the middle), or it burns them white.
  const shine = (parent, color, x, z) => {
    if (!Light) return { intensity: 0 };
    const l = new Light(color, 0, 0, 2);
    l.position.set(x, 0, z);
    parent.add(l);
    return l;
  };

  const step = design({ root, group, set, solid, geometry, place, glow, lamp, halo, shine, M, dark });

  // Showing and hiding a part never touches its lights. The renderer builds
  // every shader for one exact set of lights, so a light coming or going
  // recompiles the whole scene: a long freeze, mid-animation.
  const lit = new WeakMap();
  const show = (o, on) => {
    if (o.isLight) return;
    if (!lit.has(o)) { let found = false; o.traverse((x) => { if (x.isLight) found = true; }); lit.set(o, found); }
    if (!lit.get(o)) { o.visible = on; return; }
    o.visible = true;
    o.children.forEach((c) => show(c, on));
  };

  const machine = { root, step, show, dispose() { trash.forEach((x) => x.dispose()); } };
  // A matching metal intake can take over from the dial directly. Skip
  // building and compiling the separate wireframe and scan for this path.
  if (design.gaugeRadius) return { ...machine, gaugeRadius: design.gaugeRadius };

  // Heat: the whole machine glowing as it forms (k from 1, white-hot, to 0)
  const Color = M.steel.color.constructor;
  const heat = new Color(dark ? 0xff7a45 : 0xf26a2e);
  const metals = Object.keys(METALS.dark).map((name) => M[name]).filter(Boolean);
  const cold = metals.map((m) => m.emissive.clone());
  const energize = (k) => metals.forEach((m, i) => { m.emissive.copy(cold[i]).lerp(heat, k); });

  // ---------- the assembly: a blueprint hologram, a scan, then metal ----------
  // A sparse schematic of the machine (rings at each depth, spokes, struts)
  // glows first. A ring of light sweeps outward across it, and each part
  // appears as the sweep reaches it, warm, then cools. Everything has been
  // drawn once under the loading screen, so nothing compiles mid-animation.
  const parts = [...root.children].map((group) => {
    let sum = 0; let n = 0; // how far out the part sits, on average
    group.traverse((o) => {
      const p = o.isMesh && o.geometry.getAttribute('position');
      if (p) for (let k = 0; k < p.count; k += 7) { sum += Math.hypot(p.getX(k), p.getY(k)); n += 1; }
    });
    return { group, r: n ? sum / n : 1 };
  });
  const HOLO = dark ? 0x6cc6ff : 0x2f7cff;
  const holoLight = keep(new Material({ color: 0x000000, emissive: HOLO, roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false, blending: dark ? 2 : 1 }));
  const plan = bag();
  const Z = [0.22, 0.02, -0.22, -0.46];
  Z.forEach((z, k) => [0.72, 0.9, 1.08, 1.26].forEach((r, n) => { if ((k + n) % 2 === 0 || n === 0 || n === 3) turn(plan, round(r, 0.0045, z, 4), 0, Math.PI * 2, 96); }));
  for (let k = 0; k < 24; k++) { // spokes on the face
    const a = (k / 24) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    rod(plan, [c * 0.72, s * 0.72, 0.22], [c * 1.26, s * 1.26, 0.22], 0.0035, 3);
  }
  for (let k = 0; k < 12; k++) { // struts along the body
    const a = ((k + 0.5) / 12) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    rod(plan, [c * 1.26, s * 1.26, 0.22], [c * 1.26, s * 1.26, -0.46], 0.0035, 3);
    rod(plan, [c * 0.72, s * 0.72, 0.22], [c * 0.72, s * 0.72, -0.46], 0.003, 3);
  }
  const blueprint = place(root, geometry(plan), holoLight);
  blueprint.renderOrder = 2;
  // the sweep: a ring of light that grows outward across the face
  const band = bag(); band.uv = [];
  for (let k = 0; k <= 120; k++) {
    const a = (k / 120) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    band.pos.push(c * 0.9, s * 0.9, 0, c * 1.1, s * 1.1, 0); band.nor.push(0, 0, 1, 0, 0, 1); band.uv.push(0.5, 0, 0.5, 1);
    if (k) { const m = k * 2; band.idx.push(m - 2, m - 1, m, m, m - 1, m + 1); }
  }
  if (!falloff && Texture) { falloff = keep(new Texture(feather())); falloff.needsUpdate = true; }
  const scanLight = keep(new Material({ color: 0x000000, emissive: HOLO, roughness: 1, metalness: 0, alphaMap: falloff, transparent: true, opacity: 0, depthWrite: false, side: 2, blending: dark ? 2 : 1 }));
  const scan = place(root, geometry(band), scanLight);
  scan.renderOrder = 3;
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // b: 0 = not started (the finished machine, hidden under the loading
  // screen), then the build, to 1 = done
  const assemble = (b) => {
    const glow = b > 0 ? ease(0, 0.14, b) * (1 - ease(0.62, 0.9, b)) : 0;
    holoLight.opacity = (dark ? 0.95 : 0.85) * glow;
    // before the build, drawn at zero opacity so their shaders are ready: a
    // first draw compiles them, which would freeze the opening of the build
    blueprint.visible = b === 0 || glow > 0.005;
    const s = ease(0.2, 0.62, b);
    const reach = 0.5 + 0.95 * s; // the sweep's radius
    scan.scale.set(reach, reach, 1);
    scan.position.z = 0.26;
    scanLight.opacity = Math.sin(Math.PI * s) * (dark ? 0.9 : 0.75);
    scan.visible = b === 0 || (s > 0 && s < 1);
    // each part appears as the sweep passes it
    parts.forEach((p) => show(p.group, b === 0 || reach >= p.r));
    energize(b > 0 ? 0.3 * ease(0.26, 0.34, b) * (1 - ease(0.42, 0.82, b)) : 0); // warm as it forms, then cooling
  };
  assemble(0);

  return { ...machine, assemble };
}
