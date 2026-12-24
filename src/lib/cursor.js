import { smooth } from './signal';

/*
 * The tubes cursor: where its head goes, frame by frame.
 *
 *  - Pointer on the page: the tubes follow it.
 *  - Pointer gone, hero's signal on screen: they slip in behind the tangled
 *    strands and drift there quietly (signal.swim).
 *  - Pointer gone, anywhere else on the page: they draw a slow infinity.
 *  - Pointer back: they run to it.
 *
 * Near the hero's ring the tubes drop back and pass behind it, so they never
 * cut through solid metal. They stay exactly under the pointer as seen on
 * screen; only their depth changes.
 */
const CAMERA_Z = 5; // the bundle puts the camera at z = 5
const LOOP_SECONDS = 2.6; // one infinity
const LEAVE_SECONDS = 1.5; // from where the pointer left to the new path

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

// Builds each tube's surface straight from its points, every frame.
//
// The library rebuilds each tube by fitting a spline through the points and
// sampling it twice per ring of vertices, about a third of the page's whole
// main-thread time. The points are already where the vertices go, so the
// frames are worked out from them directly (parallel transport) and the rings
// use a precomputed circle. Same surface, a fraction of the work.
//
// It also keeps the tubes behind the hero's ring: near the ring's outline a
// point is pushed back in depth and scaled so it stays at the same place on
// screen, so the tubes never cut through solid metal.
function fastTubes(tubes, cover, thickness) {
  tubes.tubes.forEach((tube) => {
    const { geometry, points } = tube;
    const { tubularSegments: n, radius: R, radialSegments: m } = geometry.parameters ?? {};
    const posAttr = geometry.getAttribute('position');
    const norAttr = geometry.getAttribute('normal');
    // anything unexpected: leave the library's own builder in place
    if (!n || !m || !posAttr || !norAttr || points.length !== n + 1 || posAttr.count !== (n + 1) * (m + 1)) return;
    const P = posAttr.array; const N = norAttr.array;
    const cos = new Float32Array(m + 1); const sin = new Float32Array(m + 1);
    for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2; sin[j] = Math.sin(a); cos[j] = -Math.cos(a); }
    const taper = new Float32Array(n + 1); // thin at both ends, as the library draws it
    for (let i = 0; i <= n; i++) taper[i] = Math.sin((i / n) * Math.PI) * R;
    const S = new Float32Array((n + 1) * 3); // the spine, after the ring's push-back

    geometry.update = () => {
      const c = cover();
      const width = thickness();
      const gs = tubes.scale.x || 1;
      for (let i = 0; i <= n; i++) {
        const p = points[i]; let { x, y, z } = p;
        if (c) {
          // 1 over the ring's outline, 0 well clear of it
          const q = Math.hypot((x * gs - c.x) / c.a, (y * gs - c.y) / c.b);
          const under = 1 - smooth(1.04, 1.75, q);
          if (under > 0) {
            const zz = z * gs - under * c.depth;
            const keep = (CAMERA_Z - zz) / (CAMERA_Z - z * gs); // same place on screen
            x *= keep; y *= keep; z = zz / gs;
          }
        }
        S[i * 3] = x; S[i * 3 + 1] = y; S[i * 3 + 2] = z;
      }
      let tx = 0; let ty = 0; let tz = 1; // tangent
      let nx = 0; let ny = 0; let nz = 0; let framed = false; // normal
      let k = 0;
      for (let i = 0; i <= n; i++) {
        const a = Math.max(0, i - 1) * 3; const b = Math.min(n, i + 1) * 3;
        const dx = S[b] - S[a]; const dy = S[b + 1] - S[a + 1]; const dz = S[b + 2] - S[a + 2];
        const len = Math.hypot(dx, dy, dz);
        if (len > 1e-9) { tx = dx / len; ty = dy / len; tz = dz / len; }
        // carry the normal along, keeping it square to the tangent
        const d = nx * tx + ny * ty + nz * tz;
        nx -= d * tx; ny -= d * ty; nz -= d * tz;
        let nl = Math.hypot(nx, ny, nz);
        if (!framed || nl < 1e-6) {
          // start (or restart) from the axis the tangent leans on least
          const ax = Math.abs(tx); const ay = Math.abs(ty); const az = Math.abs(tz);
          const ux = ax <= ay && ax <= az ? 1 : 0; const uy = !ux && ay <= az ? 1 : 0; const uz = !ux && !uy ? 1 : 0;
          const e = ux * tx + uy * ty + uz * tz;
          nx = ux - e * tx; ny = uy - e * ty; nz = uz - e * tz;
          nl = Math.hypot(nx, ny, nz); framed = true;
        }
        nx /= nl; ny /= nl; nz /= nl;
        const bx = ty * nz - tz * ny; const by = tz * nx - tx * nz; const bz = tx * ny - ty * nx;
        const r = taper[i] * width; const px = S[i * 3]; const py = S[i * 3 + 1]; const pz = S[i * 3 + 2];
        for (let j = 0; j <= m; j++) {
          const cx = cos[j] * nx + sin[j] * bx; const cy = cos[j] * ny + sin[j] * by; const cz = cos[j] * nz + sin[j] * bz;
          P[k] = px + r * cx; P[k + 1] = py + r * cy; P[k + 2] = pz + r * cz;
          N[k] = cx; N[k + 1] = cy; N[k + 2] = cz;
          k += 3;
        }
      }
      posAttr.needsUpdate = true;
      norAttr.needsUpdate = true;
    };
  });
}

export function installCursor(inst) {
  const { three, tubes } = inst;
  const baseLerp = tubes.options.lerp;

  const pointer = { x: 0, y: 0, on: false };
  let leftAt = performance.now(); // when the pointer left (or the page opened)
  const onMove = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; };
  const onLeave = () => { if (pointer.on) { pointer.on = false; leftAt = performance.now(); } };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);
  window.addEventListener('blur', onLeave);
  // on a touch screen there is no hovering: a finger lifting is the pointer leaving
  const onLift = (e) => { if (e.pointerType !== 'mouse') onLeave(); };
  window.addEventListener('pointerup', onLift, { passive: true });
  window.addEventListener('pointercancel', onLift, { passive: true });

  // Leave the interactive pad clear when the pointer leaves the hero.
  const hero = document.querySelector('.pad-stage, .sculpture, .signal-field');
  const magnetic = hero?.classList.contains('signal-field');
  let trailWidth = 0;
  fastTubes(tubes, () => inst.signal?.cover ?? null, () => trailWidth);

  const head = { x: 0, y: 0, z: 0 }; // world
  const from = { x: 0, y: 0, z: 0 };
  const path = { x: 0, y: 0, z: 0 };
  let was = true; // pointer on, last frame
  let chase = 0; // seconds spent running back to the pointer
  let angle = Math.PI / 2;
  let swimming = 0; // 0 = infinity, 1 = in the strands
  let loose = 0; // 0 = following the pointer, 1 = on its own

  three.onBeforeRender = (frame) => {
    const dt = Math.min(frame.delta || 0.016, 0.05);
    const { wWidth, wHeight, width, height } = three.size;
    if (!width || !height) { tubes.update(frame); return; }
    const signal = inst.signal;

    if (pointer.on) {
      const x = (pointer.x / width - 0.5) * wWidth;
      const y = -(pointer.y / height - 0.5) * wHeight;
      // Coming back, run to the pointer rather than jump: a soft start that
      // only gets quicker, so even a moving pointer is soon caught.
      const gap = Math.hypot(x - head.x, y - head.y, head.z);
      const running = loose > 0 && gap > 0.04;
      chase = running ? chase + dt : 0;
      const k = running ? 1 - Math.exp(-dt * (16 + 80 * chase)) : 1;
      head.x += (x - head.x) * k; head.y += (y - head.y) * k; head.z += (0 - head.z) * k;
      loose = running ? Math.max(0.001, loose - dt * 1.6) : 0;
      was = true;
    } else {
      if (was) { Object.assign(from, head); was = false; }
      loose += (1 - loose) * Math.min(1, dt * 2);
      angle += (dt * Math.PI * 2) / LOOP_SECONDS;
      const home = Boolean(signal?.visible);
      swimming += ((home ? 1 : 0) - swimming) * Math.min(1, dt * 3);

      // infinity (a lemniscate), in the middle of the window
      const size = Math.min(wWidth * 0.3, wHeight * 0.62);
      const d = 1 + Math.sin(angle) ** 2;
      path.x = (size * Math.cos(angle)) / d;
      path.y = (size * 1.05 * Math.sin(angle) * Math.cos(angle)) / d;
      path.z = 0;
      if (signal && swimming > 0.001) {
        const s = signal.swim(dt);
        path.x += (s.x - path.x) * swimming;
        path.y += (s.y - path.y) * swimming;
        path.z += (s.z - path.z) * swimming;
      }
      const e = easeInOut(Math.min(1, (performance.now() - leftAt) / (LEAVE_SECONDS * 1000)));
      head.x = from.x + (path.x - from.x) * e;
      head.y = from.y + (path.y - from.y) * e;
      head.z = from.z + (path.z - from.z) * e;
    }

    const idleWidth = hero?.isConnected && window.scrollY < height ? 0 : 1;
    const activeWidth = magnetic && window.scrollY < height ? 0 : 1;
    trailWidth = pointer.on ? activeWidth : trailWidth + (idleWidth - trailWidth) * (1 - Math.exp(-dt * 10));

    // on its own the tail trails longer, long enough to draw the figure
    tubes.options.lerp = baseLerp + (0.5 - baseLerp) * loose;
    tubes.target.set(head.x, head.y, head.z);
    tubes.update(frame);
  };

  return () => {
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('mouseleave', onLeave);
    window.removeEventListener('blur', onLeave);
    window.removeEventListener('pointerup', onLift);
    window.removeEventListener('pointercancel', onLift);
  };
}
