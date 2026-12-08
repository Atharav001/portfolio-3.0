/*
 * Hero core: a slow, liquid sphere drawn inside the tubes cursor's own scene,
 * so the two share one renderer, one set of lights and one bloom pass.
 *
 *  - It sits in the middle of the hero (centred on `.hero-stage`, sized to
 *    it), a little behind the plane the tubes move in, so they pass in front.
 *  - Its surface breathes with a few layered waves and swells toward the
 *    pointer when the pointer comes near.
 *  - One extra light hangs off the core on the pointer's side, so its
 *    highlight slides around the surface as the cursor moves.
 *  - Dark theme: smoked glossy metal picking up the four tube lights as
 *    coloured caustics, with a faint rim (bloom softens it into a halo).
 *    Light theme: a pale satin glaze tinted by the same lights.
 *
 * The tubes bundle only exports its setup function, so the three.js classes
 * are taken from objects it already made (a tube mesh, its geometry and
 * material, one of its lights). If any of that is missing, nothing is added.
 */

const DEPTH = -1.1; // world z of the core (the tubes move at z = 0)
const CAMERA_Z = 5; // the bundle puts the camera at z = 5
const SIZE = 0.3; // core radius as a share of the stage height
const DETAIL = 4; // icosphere subdivisions (2 562 vertices: smooth at this size, cheap to move)

const LOOK = {
  dark: { color: 0x3a3a46, metalness: 0.7, roughness: 0.28, rim: 0x35314a, light: 0xfff2e8, lightIntensity: 14 },
  light: { color: 0xe2dbcf, metalness: 0.12, roughness: 0.36, rim: 0xcbc2b3, light: 0xffffff, lightIntensity: 6 },
};

// Unit icosphere with shared vertices (smooth normals, no seam).
function icosphere(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let d = 0; d < detail; d++) {
    const cache = new Map();
    const mid = (a, b) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      let i = cache.get(key);
      if (i === undefined) {
        const [ax, ay, az] = verts[a];
        const [bx, by, bz] = verts[b];
        const x = ax + bx; const y = ay + by; const z = az + bz;
        const l = Math.hypot(x, y, z);
        i = verts.push([x / l, y / l, z / l]) - 1;
        cache.set(key, i);
      }
      return i;
    };
    const next = [];
    for (const [a, b, c] of faces) {
      const ab = mid(a, b); const bc = mid(b, c); const ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  return { dirs: Float32Array.from(verts.flat()), index: faces.flat() };
}

// Walk up a class chain to the first class whose prototype has `method`
// and whose parent's does not (e.g. TubeGeometry -> BufferGeometry).
function baseClass(Ctor, method) {
  let C = Ctor;
  while (C) {
    const parent = Object.getPrototypeOf(C);
    if (!parent?.prototype || typeof parent.prototype[method] !== 'function') return C;
    C = parent;
  }
  return null;
}

export function installHeroCore(inst, initialTheme = 'dark') {
  const three = inst?.three;
  const tubes = inst?.tubes;
  const sample = tubes?.tubes?.[0];
  const sampleLight = tubes?.lights?.[0];
  if (!three || !tubes || !sample?.geometry || !sample.material || !sampleLight) return null;

  const Mesh = Object.getPrototypeOf(sample.constructor);
  const BufferGeometry = baseClass(sample.geometry.constructor, 'setIndex');
  const Attribute = sample.geometry.getAttribute('position')?.constructor;
  const Material = sample.material.constructor;
  const Light = sampleLight.constructor;
  if (typeof Mesh !== 'function' || !BufferGeometry || !Attribute) return null;

  const { dirs, index } = icosphere(DETAIL);
  const count = dirs.length / 3;
  const geometry = new BufferGeometry();
  // (the bundle's attribute class may copy the array, so write to its own)
  const posAttr = new Attribute(new Float32Array(dirs), 3);
  const positions = posAttr.array;
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('normal', new Attribute(new Float32Array(dirs), 3));
  geometry.setIndex(index);

  const material = new Material({ color: LOOK.dark.color, metalness: 1, roughness: 0.2 });
  const core = new Mesh(geometry, material);
  core.frustumCulled = false;
  core.visible = false;
  tubes.add(core);

  // Rim: a slightly larger back-facing shell, so the silhouette reads
  // against the page (a soft halo under bloom, a fine edge on paper).
  const rimMaterial = new Material({ color: 0x000000, emissive: LOOK.dark.rim, metalness: 0, roughness: 1, side: 1 /* BackSide */ });
  const rim = new Mesh(geometry, rimMaterial);
  rim.frustumCulled = false;
  rim.scale.setScalar(1.02);
  core.add(rim);

  // The highlight light: distance-limited so it lights the core, not the page
  const light = new Light(0xffffff, 0, 0, 2);
  tubes.add(light);

  let theme = initialTheme;
  const setTheme = (next) => {
    theme = next === 'light' ? 'light' : 'dark';
    const look = LOOK[theme];
    material.color.set(look.color);
    material.metalness = look.metalness;
    material.roughness = look.roughness;
    light.color.set(look.light);
    rimMaterial.emissive.set(look.rim);
  };
  setTheme(theme);

  // state (eased)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clock = 0;
  let pull = 0; // 0..1, how strongly the surface reaches for the pointer
  let grow = 0; // 0..1, entrance
  const dir = { x: 0, y: 0, z: 1 }; // local direction toward the pointer
  let stage = null;

  const update = (frame) => {
    const dt = Math.min(frame?.delta || 0.016, 0.05);
    if (!stage || !stage.isConnected) stage = document.querySelector('.hero-stage');
    const { width, height, wWidth, wHeight } = three.size;
    if (!stage || !width || !height) { core.visible = false; light.intensity = 0; return; }

    const r = stage.getBoundingClientRect();
    const onScreen = r.bottom > 0 && r.top < height && r.height > 40;
    const started = document.documentElement.classList.contains('intro-done');
    if (!onScreen) { core.visible = false; light.intensity = 0; return; }
    core.visible = true;

    // stage centre (px) -> world at the core's depth
    const k = (CAMERA_Z - DEPTH) / CAMERA_Z;
    const cx = ((r.left + r.width / 2) / width - 0.5) * wWidth * k;
    const cy = -((r.top + r.height / 2) / height - 0.5) * wHeight * k;
    const radius = Math.min(r.height, r.width * 0.8) * SIZE * (wHeight * k / height);

    grow += ((started ? 1 : 0) - grow) * Math.min(1, dt * 2.2);
    clock += dt * (reduce ? 0 : 1);

    // pointer, in world space (tubes.target is local to the scaled tubes group)
    const gs = tubes.scale.x || 1;
    const tx = tubes.target.x * gs;
    const ty = tubes.target.y * gs;
    const dx = tx - cx;
    const dy = ty - cy;
    const dist = Math.hypot(dx, dy);
    const near = Math.max(0, Math.min(1, 1 - (dist - radius * 1.1) / (radius * 2.2)));
    pull += (near - pull) * Math.min(1, dt * 3);
    const len = Math.hypot(dx, dy, radius * 1.4) || 1;
    dir.x += (dx / len - dir.x) * Math.min(1, dt * 5);
    dir.y += (dy / len - dir.y) * Math.min(1, dt * 5);
    dir.z += ((radius * 1.4) / len - dir.z) * Math.min(1, dt * 5);
    const dl = Math.hypot(dir.x, dir.y, dir.z) || 1;
    const ux = dir.x / dl; const uy = dir.y / dl; const uz = dir.z / dl;

    // surface: layered slow waves + a swell toward the pointer
    const t = clock;
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      const nx = dirs[j]; const ny = dirs[j + 1]; const nz = dirs[j + 2];
      let d = 1
        + 0.24 * Math.sin(2.1 * nx + 0.62 * t) * Math.sin(2.6 * ny + 0.47 * t) * Math.sin(1.9 * nz + 0.71 * t)
        + 0.03 * Math.sin(4.3 * nx + 3.1 * ny + 0.9 * t)
        + 0.016 * Math.sin(5.2 * nz - 3.7 * nx + 1.1 * t);
      const facing = nx * ux + ny * uy + nz * uz;
      if (facing > 0) d += 0.22 * pull * facing ** 5;
      positions[j] = nx * d; positions[j + 1] = ny * d; positions[j + 2] = nz * d;
    }
    posAttr.needsUpdate = true;
    geometry.computeVertexNormals();

    // place it (undo the tubes group's away-mode scale)
    const s = radius * (0.82 + 0.18 * grow) / gs;
    core.scale.setScalar(s * (grow > 0.001 ? 1 : 0.0001));
    core.position.set(cx / gs, cy / gs, DEPTH / gs);
    core.rotation.y = t * 0.06;
    core.rotation.x = Math.sin(t * 0.05) * 0.2;

    // highlight light: off the core on the pointer's side, toward the camera
    const lx = cx + ux * radius * 1.9;
    const ly = cy + uy * radius * 1.9;
    const lz = DEPTH + radius * 1.6 + uz * radius * 0.6;
    light.position.set(lx / gs, ly / gs, lz / gs);
    light.distance = (radius * 4.2) / gs;
    light.intensity = LOOK[theme].lightIntensity * (0.55 + 0.45 * pull) * grow;
  };

  return {
    update,
    setTheme,
    dispose() {
      tubes.remove(core);
      tubes.remove(light);
      geometry.dispose();
      material.dispose();
      rimMaterial.dispose();
    },
  };
}
