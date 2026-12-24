import { RING as CHOSEN } from '../rings/config';
import { forge } from '../rings/engine/forge';
import { RINGS, ringNamed } from '../rings/engine/list';
import { makeStrands, strandPoint, smooth, REST, RING as RING_SIZE, TILT } from './signal';

/*
 * The hero's signal (see signal.js for the idea), drawn inside the tubes
 * cursor's own scene, so cursor and centrepiece share one renderer, one
 * material, one palette and one set of lights.
 *
 * The ring follows the pointer sideways; strands give way as it passes. Which
 * ring it is comes from src/rings/config.js.
 *
 * While the loading screen is up the ring sits under its gauge, facing out and
 * the same size. When the screen clears it assembles there: a wireframe
 * hologram extrudes into depth and its layers lock together, a band of light
 * scans along it, metal forms red-hot behind the scan and cools. Then it
 * swings into place.
 *
 * The tubes bundle only exports its setup function, so the three.js classes
 * are taken from objects it already made (a tube mesh, its geometry and
 * material). If any of that is missing, nothing is added.
 */
// Start fetching the selected design alongside the renderer.
export const preloadRing = () => RINGS[ringNamed(CHOSEN)].load();

const STRANDS = 16;
const SEGMENTS = 120; // points along a strand
const SIDES = 4; // points across it: only the half facing the camera is built
const CAMERA_Z = 5; // the bundle puts the camera at z = 5
const RANGE = [0.28, 0.76]; // how far the ring may travel, as shares of the width

const LOOK = {
  // gain lifts the strands' colours to match the cursor, which is lit up close
  dark: { metalness: 0.24, roughness: 0.37, gain: 1.35 },
  light: { metalness: 0.1, roughness: 0.45, gain: 1 },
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
  const Object3D = Object.getPrototypeOf(Mesh);
  const kit = {
    Mesh, Object3D, BufferGeometry, Attribute, Material,
    // not exported either: borrowed from one of the bloom pass's buffers
    Texture: inst.bloomPass?._renderTargetBright?.texture?.constructor,
    Light: tubes.lights?.[0]?.constructor,
  };
  const ring = new Object3D();
  ring.visible = false;
  tubes.add(ring);
  let hardware = null;
  let design = null; // the loaded design function
  let themeNow = initialTheme;
  const RING = ringNamed(CHOSEN);
  let wanted = null;
  let gone = false;
  // One machine per theme, built the first time that theme is shown and then
  // kept: switching theme swaps them, rather than rebuilding (and recompiling)
  // the ring on every switch.
  const forged = new Map();
  const scrap = () => { forged.forEach((h) => h.dispose()); forged.clear(); };
  const rebuild = () => {
    if (hardware) ring.remove(hardware.root);
    hardware = null;
    if (!design) return;
    if (!forged.has(themeNow)) forged.set(themeNow, forge(design, kit, themeNow));
    hardware = forged.get(themeNow);
    ring.add(hardware.root);
  };
  const choose = async (name) => {
    wanted = name;
    const module = await RINGS[name].load();
    if (gone || wanted !== name) return;
    design = module.default;
    scrap();
    rebuild();
  };
  // Warm-up: a part's first draw compiles its shaders, tens of milliseconds
  // each. Under the loading screen the parts come in one per frame, so that
  // cost is spread out rather than one long freeze, and the page is only
  // called ready once every part has been drawn.
  let warmed = 0;
  let onWarm = null;
  const warm = new Promise((resolve) => { onWarm = resolve; });
  let settled = false; // loaded, or failed, in which case it is simply not there
  const ready = choose(RING).catch(() => {})
    .then(() => (hardware ? Promise.race([warm, new Promise((r) => { setTimeout(r, 2500); })]) : null))
    .then(() => { settled = true; });
  // local comparison tool
  let closeSwitcher = null;
  if (['localhost', '127.0.0.1'].includes(window.location.hostname) && new URLSearchParams(window.location.search).has('rings')) {
    import('../rings/engine/switcher').then(({ ringSwitcher }) => { if (!gone) closeSwitcher = ringSwitcher(RING, choose); });
  }
  let lastX = null;
  let speed = 0; // how fast the ring is being moved

  let look = LOOK.dark;
  let colors = initialColors;
  const setTheme = (theme) => {
    look = LOOK[theme === 'light' ? 'light' : 'dark'];
    if (theme !== themeNow) { themeNow = theme; rebuild(); }
    material.metalness = look.metalness;
    material.roughness = look.roughness;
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
  window.addEventListener('blur', onLeave);
  const onLift = (e) => { if (e.pointerType !== 'mouse') onLeave(); };
  window.addEventListener('pointerup', onLift, { passive: true });
  window.addEventListener('pointercancel', onLift, { passive: true });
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
  let ringX = null; // px
  let touch = 0; // 0..1, how much the strands give way to the pointer

  // ---------- where the cursor rests when the pointer is away ----------
  const lair = { x: 0, y: 0, w: 1, h: 1 }; // the tangle, in world units
  const swimmer = { x: 0, y: 0, z: 0 };
  let swum = 0;
  // a slow, wide loop just behind the strands, which it leaves alone
  const swim = (dt) => {
    swum += dt * 0.85;
    swimmer.x = lair.x + lair.w * 0.7 * Math.sin(swum);
    swimmer.y = lair.y + lair.h * (0.5 * Math.cos(swum) + 0.14 * Math.sin(swum * 0.37));
    swimmer.z = -0.3;
    return swimmer;
  };

  // ---------- the ring's outline on screen ----------
  // Found by projecting the two rims of a drum that encloses it
  const cover = { x: 0, y: 0, a: 1, b: 1, depth: 0 };
  const outline = () => {
    const { x: X, y: Y } = ring.position; const S = ring.scale.x;
    const c = Math.cos(ring.rotation.y); const d = Math.sin(ring.rotation.y);
    let x0 = 1e9; let x1 = -1e9; let y0 = 1e9; let y1 = -1e9; let back = 0;
    for (const lz of [0.26, -0.56]) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2; const lx = Math.cos(a) * 1.34; const ly = Math.sin(a) * 1.34;
        const z = (lz * c - lx * d) * S; const k = CAMERA_Z / (CAMERA_Z - z);
        const x = (X + (lx * c + lz * d) * S) * k; const y = (Y + ly * S) * k;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); back = Math.min(back, z);
      }
    }
    cover.x = (x0 + x1) / 2; cover.y = (y0 + y1) / 2; cover.a = (x1 - x0) / 2; cover.b = (y1 - y0) / 2;
    cover.depth = 0.12 - back;
  };

  // the entrance
  let swingStart = null;
  let docked = false; // waited under the loading screen
  let built = 0; // 0 = a flat glowing ring, 1 = the finished machine
  let buildStart = null;
  const dock = { x: 0, y: 0, r: 0 }; // the loading screen's gauge, in px
  let loader = document.getElementById('loader');
  let gauge = null;
  const BUILD_MS = 620;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

  const state = { visible: false, cover: null, reveal: 0 };
  const hide = () => {
    mesh.visible = false; ring.visible = false; state.visible = false; state.cover = null;
    if (hardware) onWarm(); // not on screen: nothing to warm up now
  };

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
    const revealed = document.documentElement.classList.contains('intro-done');
    // Measure the gauge itself rather than assume where it is: on phones the
    // browser's bars make the screen's height a moving target. (Only while the
    // loading screen is up: after that there is nothing to look for.)
    if (loader) {
      if (!loader.isConnected) loader = null;
      else {
        gauge = gauge ?? loader.querySelector('.loader-gauge');
        if (gauge) {
          const g = gauge.getBoundingClientRect();
          dock.x = g.left + g.width / 2; dock.y = g.top + g.height / 2; dock.r = g.width * 0.475; // the tick ring
        }
        docked = docked || loader.classList.contains('is-morph');
      }
    }
    // Assemble and turn in a single movement. When the page beats the GPU,
    // enter at the stage directly, without replaying the gauge in midair.
    const now = performance.now();
    const building = revealed || docked;
    if (building && hardware) {
      buildStart ??= now;
      built = docked ? Math.min(1, (now - buildStart + 1) / BUILD_MS) : 1;
    }
    if (revealed && settled && (!docked || built >= 0.58)) swingStart ??= now;
    const age = swingStart === null ? -1 : (now - swingStart) / 1000;
    const drawn = Math.max(0, Math.min(1, (age - 0.08) / 0.82));
    state.visible = true;
    state.reveal = smooth(0.12, 0.55, drawn);

    // px -> world, and band units -> world
    const perPx = wHeight / height;
    const cy = -((r.top + r.height / 2) / height - 0.5) * wHeight;
    const half = (r.height / 2) * perPx;
    const toX = (px) => ((px / width) - 0.5) * wWidth;

    const inside = pointer.on && pointer.y >= r.top && pointer.y < r.bottom;
    // Leave room for the near rim when the pointer reaches the viewport edge.
    const margin = Math.min(width * 0.44, r.height * 0.44);
    const minX = Math.max(RANGE[0] * width, margin);
    const maxX = Math.min(RANGE[1] * width, width - margin);
    const aim = inside ? Math.min(maxX, Math.max(minX, pointer.x)) : REST * width;
    if (ringX === null) ringX = REST * width;
    ringX = Math.min(maxX, Math.max(minX, ringX));
    ringX += (aim - ringX) * (1 - Math.exp(-dt * 4.8));
    touch += ((inside ? 1 : 0) - touch) * (1 - Math.exp(-dt * 6));

    const gx = toX(ringX) / half;
    const px = toX(pointer.x) / half;
    const py = (-((pointer.y / height) - 0.5) * wHeight - cy) / half;
    const left = (-wWidth / 2) / half - 0.4;
    // the tangle: from the window's edge to just short of the ring
    const l = left + 0.75; const e = Math.max(l + 0.8, gx - 1.1);
    lair.x = ((l + e) / 2) * half; lair.w = ((e - l) / 2) * half; lair.y = cy; lair.h = 0.62 * half;
    const right = (wWidth / 2) / half + 0.4;
    // the strands run in from the left
    const run = 1 - (1 - drawn) ** 2;
    const head = left + (right - left) * run;

    const pos = posAttr.array;
    const nor = norAttr.array;
    let v = 0;
    for (let n = 0; drawn > 0 && n < STRANDS; n++) {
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
    if (drawn > 0) { posAttr.needsUpdate = true; norAttr.needsUpdate = true; }

    // undo the away-mode scale of the tubes group these are children of
    const gs = tubes.scale.x || 1;
    mesh.scale.setScalar(1 / gs);

    // The ring. Docked, it lies under the loading screen's gauge (see
    // .loader-gauge), face on, the gauge's ticks on its lip; then it swings
    // round into place.
    const swing = age < 0 ? 0 : easeInOut(Math.min(1, age / (docked ? 0.68 : 0.54)));
    const lean = inside ? Math.max(-1, Math.min(1, py)) * 0.12 * touch : 0;
    const size = RING_SIZE * half;
    const at = (a, b) => a + (b - a) * swing;
    const dx = ((dock.x / width) - 0.5) * wWidth; const dy = -((dock.y / height) - 0.5) * wHeight;
    const S = at(docked ? (dock.r * perPx) / 1.17 : size * 0.84, size) / gs; // the gauge's ticks on the lip
    // it extrudes from flat
    const depth = 0.025 + 0.975 * (1 - (1 - smooth(0.04, 0.72, built)) ** 3);
    ring.position.set(at(docked ? dx : gx * half, gx * half) / gs, at(docked ? dy : cy, cy) / gs, 0);
    ring.scale.set(S, S, S * depth);
    ring.rotation.x = at(0, lean + 0.03 * Math.sin(clock * 0.5));
    ring.rotation.y = at(docked ? 0 : -0.15, -(TILT + 0.04 * Math.sin(clock * 0.37)));
    ring.visible = !revealed || docked || age >= 0;
    if (ring.visible) { outline(); state.cover = cover; } else state.cover = null;
    if (lastX === null) lastX = gx;
    speed += (Math.min(1.5, Math.abs(gx - lastX) / Math.max(dt, 0.001)) - speed) * Math.min(1, dt * 4);
    lastX = gx;
    const limit = (v) => Math.max(-1, Math.min(1, v));
    // its layers come apart along the axis and turn, then lock together
    const parts = hardware?.root.children ?? [];
    parts.forEach((p) => { p.rotation.z -= p.userData.turn ?? 0; p.position.z -= p.userData.lift ?? 0; });
    hardware?.step(clock, dt, {
      x: (inside ? limit(px - gx) * touch : 0) + gx * 0.5,
      y: inside ? limit(py) * touch : 0,
      near: touch,
      speed,
      age,
    });
    parts.forEach((p, i) => {
      const order = parts.length > 1 ? i / (parts.length - 1) : 0;
      const t = Math.min(1, Math.max(0, (built - 0.12 - order * 0.3) / 0.5));
      const lock = t === 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // overshoots a touch, like a part seating
      p.userData.turn = (1 - lock) * (i % 2 ? -1.15 : 1.15);
      p.userData.lift = (1 - lock) * 0.55 * (order - 0.35);
      p.rotation.z += p.userData.turn; p.position.z += p.userData.lift;
    });
    hardware?.assemble(built);
    if (hardware && !building) {
      if (warmed > parts.length) onWarm();
      parts.forEach((part, i) => { if (i >= warmed) hardware.show(part, false); });
      warmed += 1;
    } else if (building) onWarm();
  };

  return {
    update,
    ready,
    swim,
    get visible() { return state.visible; },
    get reveal() { return state.reveal; },
    get cover() { return state.cover; },
    setTheme,
    setColors,
    dispose() {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('pointerup', onLift);
      window.removeEventListener('pointercancel', onLift);
      tubes.remove(mesh);
      tubes.remove(ring);
      gone = true;
      closeSwitcher?.();
      scrap();
      geometry.dispose();
      material.dispose();
    },
  };
}
