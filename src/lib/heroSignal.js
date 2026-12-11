import { makeStrands, strandPoint, smooth, REST, RING, TILT } from './signal';

/*
 * The hero's signal (see signal.js for the idea), drawn inside the tubes
 * cursor's own scene, so cursor and centrepiece share one renderer, one
 * material, one palette and one set of lights.
 *
 * The ring follows the pointer sideways; strands give way as it passes.
 *
 * The tubes bundle only exports its setup function, so the three.js classes
 * are taken from objects it already made (a tube mesh, its geometry and
 * material). If any of that is missing, nothing is added.
 */
const STRANDS = 20;
const SEGMENTS = 120; // points along a strand
const SIDES = 4; // points across it: only the half facing the camera is built
const RANGE = [0.28, 0.76]; // how far the ring may travel, as shares of the width

const LOOK = {
  // gain lifts the strands' colours to match the cursor, which is lit up close
  dark: { metalness: 0.3, roughness: 0.42, gain: 1.05, ring: 0xff6b3d, ringGlow: 0x7a2c12, tick: 0x4a4845 },
  light: { metalness: 0.1, roughness: 0.45, gain: 1, ring: 0xd9480f, ringGlow: 0x8f2f0a, tick: 0x8d867b },
};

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

// Ring of radius 1 in the xy plane, plus short radial ticks around it
function ringShape() {
  const pos = []; const nor = []; const idx = [];
  const U = 96; const V = 8; const tube = 0.0085;
  for (let i = 0; i <= U; i++) {
    const a = (i / U) * Math.PI * 2;
    for (let j = 0; j <= V; j++) {
      const b = (j / V) * Math.PI * 2;
      const r = 1 + tube * Math.cos(b);
      pos.push(Math.cos(a) * r, Math.sin(a) * r, tube * Math.sin(b));
      nor.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      if (i < U && j < V) {
        const p = i * (V + 1) + j; const q = p + V + 1;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  return { pos, nor, idx };
}
function tickShape() {
  const pos = []; const nor = []; const idx = [];
  const N = 72;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const cx = Math.cos(a); const sy = Math.sin(a);
    const w = 0.006; const base = pos.length / 3;
    for (const [r, side] of [[1.1, -w], [1.1, w], [1.16, w], [1.16, -w]]) {
      pos.push(cx * r - sy * side, sy * r + cx * side, 0);
      nor.push(0, 0, 1);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { pos, nor, idx };
}

export function installHeroSignal(inst, initialTheme, initialColors) {
  const three = inst?.three;
  const tubes = inst?.tubes;
  const sample = tubes?.tubes?.[0];
  if (!three || !tubes || !sample?.geometry || !sample.material?.color) return null;

  const Mesh = Object.getPrototypeOf(sample.constructor);
  const BufferGeometry = baseClass(sample.geometry.constructor, 'setIndex');
  const Attribute = sample.geometry.getAttribute('position')?.constructor;
  const Material = sample.material.constructor;
  const Color = sample.material.color.constructor;
  if (typeof Mesh !== 'function' || !BufferGeometry || !Attribute) return null;

  // ---------- strands: one mesh, moved on the CPU ----------
  const strands = makeStrands(STRANDS);
  const rows = SEGMENTS + 1;
  const count = STRANDS * rows * SIDES;
  const geometry = new BufferGeometry();
  // (the attribute class may copy the array, so always write to its own)
  const posAttr = new Attribute(new Float32Array(count * 3), 3);
  const norAttr = new Attribute(new Float32Array(count * 3), 3);
  const colAttr = new Attribute(new Float32Array(count * 3), 3);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('normal', norAttr);
  geometry.setAttribute('color', colAttr);
  const index = [];
  for (let s = 0; s < STRANDS; s++) {
    for (let i = 0; i < SEGMENTS; i++) {
      for (let j = 0; j < SIDES - 1; j++) {
        const a = (s * rows + i) * SIDES + j;
        const b = a + SIDES;
        // wound to face the camera, or the normals flip and it goes black
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  geometry.setIndex(index);
  const material = new Material({ color: 0xffffff, vertexColors: true, side: 2 /* DoubleSide */ });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  tubes.add(mesh);

  // ---------- ring ----------
  const build = ({ pos, nor, idx }, mat) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Attribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new Attribute(new Float32Array(nor), 3));
    g.setIndex(idx);
    const m = new Mesh(g, mat);
    m.frustumCulled = false;
    return m;
  };
  const ringMaterial = new Material({ metalness: 0.2, roughness: 0.45 });
  const tickMaterial = new Material({ color: 0x000000, metalness: 0, roughness: 1, side: 2 });
  const ring = build(ringShape(), ringMaterial);
  const ticks = build(tickShape(), tickMaterial);
  ring.add(ticks);
  ring.visible = false;
  tubes.add(ring);

  let look = LOOK.dark;
  let colors = initialColors;
  const setTheme = (theme) => {
    look = LOOK[theme === 'light' ? 'light' : 'dark'];
    material.metalness = look.metalness;
    material.roughness = look.roughness;
    ringMaterial.color.set(look.ring);
    ringMaterial.emissive.set(look.ringGlow);
    tickMaterial.emissive.set(look.tick);
    paint();
  };

  // the palette runs across the lanes, so order on the right is a clean gradient
  const paint = () => {
    const stops = colors.map((c) => new Color(c));
    const col = colAttr.array;
    strands.forEach((s, n) => {
      const at = s.mix * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(at));
      const f = at - i;
      const a = stops[i]; const b = stops[i + 1];
      const r = a.r + (b.r - a.r) * f; const g = a.g + (b.g - a.g) * f; const bl = a.b + (b.b - a.b) * f;
      for (let k = n * rows * SIDES * 3, end = (n + 1) * rows * SIDES * 3; k < end; k += 3) {
        col[k] = r * look.gain; col[k + 1] = g * look.gain; col[k + 2] = bl * look.gain;
      }
    });
    colAttr.needsUpdate = true;
  };
  const setColors = (next) => { colors = next; paint(); };
  setTheme(initialTheme);

  // ---------- pointer ----------
  const pointer = { x: 0, y: 0, on: false };
  const onMove = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; };
  const onLeave = () => { pointer.on = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);

  // the tube's half-circle cross-section
  const across = Array.from({ length: SIDES }, (_, j) => {
    const a = (j / (SIDES - 1)) * Math.PI;
    return [Math.cos(a), Math.sin(a)];
  });
  const spine = new Float32Array(rows * 3);
  const p = [0, 0, 0];
  let stage = null;
  let clock = 0;
  let drawn = 0; // entrance: how far along the strands have run (0..1)
  let ringX = null; // px
  let touch = 0; // 0..1, how much the strands give way to the pointer
  let spin = 0;

  const hide = () => { mesh.visible = false; ring.visible = false; };

  const update = (frame) => {
    const dt = Math.min(frame?.delta || 0.016, 0.05);
    if (!stage?.isConnected) stage = document.querySelector('.hero-stage');
    const { width, height, wWidth, wHeight } = three.size;
    if (!stage || !width || !height) { hide(); return; }
    const r = stage.getBoundingClientRect();
    if (r.bottom < -80 || r.top > height || r.height < 40) { hide(); return; }
    mesh.visible = true;
    ring.visible = true;

    clock += dt;
    if (document.documentElement.classList.contains('intro-done')) drawn = Math.min(1, drawn + dt / 1.9);

    // px -> world, and band units -> world
    const perPx = wHeight / height;
    const cy = -((r.top + r.height / 2) / height - 0.5) * wHeight;
    const half = (r.height / 2) * perPx;
    const toX = (px) => ((px / width) - 0.5) * wWidth;

    const inside = pointer.on && pointer.y < r.bottom;
    const aim = inside ? Math.min(RANGE[1] * width, Math.max(RANGE[0] * width, pointer.x)) : REST * width;
    if (ringX === null) ringX = REST * width;
    ringX += (aim - ringX) * Math.min(1, dt * 2.4);
    touch += ((inside ? 1 : 0) - touch) * Math.min(1, dt * 3);

    const gx = toX(ringX) / half;
    const px = toX(pointer.x) / half;
    const py = (-((pointer.y / height) - 0.5) * wHeight - cy) / half;
    const left = (-wWidth / 2) / half - 0.4;
    const right = (wWidth / 2) / half + 0.4;
    // the strands run in from the left
    const run = 1 - (1 - drawn) ** 2;
    const head = left + (right - left) * run;

    const pos = posAttr.array;
    const nor = norAttr.array;
    let v = 0;
    for (let n = 0; n < STRANDS; n++) {
      const s = strands[n];
      for (let i = 0; i < rows; i++) {
        const x = Math.min(head, left + ((right - left) * i) / SEGMENTS);
        strandPoint(s, x, gx, clock, p);
        // give way to the pointer
        const ox = p[0] - px; const oy = p[1] - py;
        const d2 = ox * ox + oy * oy;
        if (touch > 0.01 && d2 < 0.5) p[1] += (oy / (Math.abs(oy) + 0.1)) * 0.2 * touch * Math.exp(-d2 * 11);
        spine[i * 3] = p[0] * half;
        spine[i * 3 + 1] = cy + p[1] * half;
        spine[i * 3 + 2] = p[2] * half;
      }
      const thick = (0.5 + 2.6 * s.weight ** 2) * perPx;
      for (let i = 0; i < rows; i++) {
        const a = Math.max(0, i - 1) * 3; const b = Math.min(rows - 1, i + 1) * 3; const c = i * 3;
        let tx = spine[b] - spine[a]; let ty = spine[b + 1] - spine[a + 1];
        const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        // taper to nothing at the running head
        const u = i / SEGMENTS; // finer toward both edges of the window
        const rad = thick * (0.3 + 0.7 * smooth(0, 0.3, u) * (1 - 0.8 * smooth(0.7, 1, u)))
          * (run < 1 ? smooth(0, 0.5, head - spine[c] / half) : 1);
        for (let j = 0; j < SIDES; j++) {
          const ca = across[j][0]; const sa = across[j][1];
          const nx = -ty * ca; const ny = tx * ca;
          nor[v] = nx; nor[v + 1] = ny; nor[v + 2] = sa;
          pos[v] = spine[c] + nx * rad; pos[v + 1] = spine[c + 1] + ny * rad; pos[v + 2] = spine[c + 2] + sa * rad;
          v += 3;
        }
      }
    }
    posAttr.needsUpdate = true;
    norAttr.needsUpdate = true;

    // undo the away-mode scale of the tubes group these are children of
    const gs = tubes.scale.x || 1;
    mesh.scale.setScalar(1 / gs);

    const open = smooth(0.2, 0.75, drawn); // the ring opens as the strands reach it
    const lean = inside ? Math.max(-1, Math.min(1, py)) * 0.12 * touch : 0;
    ring.position.set((gx * half) / gs, cy / gs, 0);
    ring.scale.setScalar(Math.max(0.0001, (RING * half * (0.86 + 0.14 * open)) / gs));
    ring.rotation.x = lean + 0.03 * Math.sin(clock * 0.5);
    ring.rotation.y = -(TILT + 0.04 * Math.sin(clock * 0.37));
    spin += dt * 0.08;
    ticks.rotation.z = spin;
    ring.visible = open > 0.01;
  };

  return {
    update,
    setTheme,
    setColors,
    dispose() {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      tubes.remove(mesh);
      tubes.remove(ring);
      [geometry, ring.geometry, ticks.geometry, material, ringMaterial, tickMaterial].forEach((x) => x.dispose());
    },
  };
}
