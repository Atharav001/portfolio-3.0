import { smooth } from './signal';

// The trail rests below the hero until the action row reaches the header.
// A short magnetic approach ends in direct pointer tracking.
const CAMERA_Z = 5; // the bundle puts the camera at z = 5
const LEAVE_SECONDS = .72;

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

  const pointer = { x: 0, y: 0, on: false };
  const onMove = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; };
  const onLeave = () => { pointer.on = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);
  window.addEventListener('blur', onLeave);
  // on a touch screen there is no hovering: a finger lifting is the pointer leaving
  const onLift = (e) => { if (e.pointerType !== 'mouse') onLeave(); };
  window.addEventListener('pointerup', onLift, { passive: true });
  window.addEventListener('pointercancel', onLift, { passive: true });

  let trailWidth = 0;
  fastTubes(tubes, () => inst.signal?.cover ?? null, () => trailWidth);

  const head = { x: 0, y: 0, z: 0 }; // world
  const from = { x: 0, y: 0, z: 0 };
  let returning = LEAVE_SECONDS;
  let following = false;
  let normalX = 0, normalY = 1, spread = 0;
  let chase = 0; // seconds spent running back to the pointer
  let dockTop = 110;
  const hero = document.getElementById('home');
  const actions = hero?.querySelector('.hero-actions');
  const header = document.querySelector('.site-header');
  let heroEnd = 0, release = 0;
  function measure() {
    if (!actions) return;
    heroEnd = hero.getBoundingClientRect().bottom + window.scrollY;
    dockTop = (header?.offsetHeight || 64) + 46;
    release = actions.getBoundingClientRect().top + window.scrollY - dockTop + 28;
  }
  const layout = new ResizeObserver(measure);
  for (const el of [hero, actions, header]) if (el) layout.observe(el);
  measure();
  let loose = 1; // 0 = following the pointer, 1 = on its own

  three.onBeforeRender = (frame) => {
    const dt = Math.min(frame.delta || 0.016, 0.05);
    const { wWidth, wHeight, width, height } = three.size;
    if (!width || !height) { tubes.update(frame); return; }
    const scroll = window.scrollY;
    const docked = scroll < release;
    const previousX = head.x, previousY = head.y;
    if (docked || !pointer.on) {
      // The anchor stays still relative to the page until it reaches the header.
      // Only the tubes' own noise moves around this stationary target.
      const inset = Math.min(88, width * .09);
      const x = (.5 - inset / width) * wWidth;
      const y = (.5 - Math.max(dockTop, heroEnd - scroll + 46) / height) * wHeight;
      if (following) {
        Object.assign(from, head);
        returning = 0;
        following = false;
      }
      returning = Math.min(LEAVE_SECONDS, returning + dt);
      const e = easeInOut(returning / LEAVE_SECONDS);
      const nextX = from.x + (x - from.x) * e;
      const nextY = from.y + (y - from.y) * e;
      // Move the entire history together. A scroll or return should never
      // register as a stroke, even when jumping several sections at once.
      const dx = nextX - head.x, dy = nextY - head.y;
      // Fold any long stroke back in during the return, preserving local noise.
      const contraction = returning < LEAVE_SECONDS ? 1 - Math.exp(-dt * 12) : 0;
      if (dx || dy || contraction) {
        for (const tube of tubes.tubes) {
          for (const point of tube.points) {
            point.x += dx;
            point.y += dy;
            if (contraction) {
              const offset = Math.hypot(point.x - nextX, point.y - nextY);
              const pull = contraction * smooth(.12, .35, offset);
              point.x += (nextX - point.x) * pull;
              point.y += (nextY - point.y) * pull;
            }
          }
        }
      }
      head.x = nextX;
      head.y = nextY;
      loose = 1;
      chase = 0;
    } else {
      following = true;
      const x = (pointer.x / width - 0.5) * wWidth;
      const y = -(pointer.y / height - 0.5) * wHeight;
      // Coming back, run to the pointer rather than jump: a soft start that
      // only gets quicker, so even a moving pointer is soon caught.
      const gap = Math.hypot(x - head.x, y - head.y, head.z);
      const running = loose > 0 && gap > 0.04;
      chase = running ? chase + dt : 0;
      const k = running ? 1 - Math.exp(-dt * (31 + 140 * chase)) : 1;
      head.x += (x - head.x) * k; head.y += (y - head.y) * k; head.z += (0 - head.z) * k;
      loose = running ? Math.max(0.001, loose - dt * 1.6) : 0;
    }

    const revealed = Math.min(scroll, scroll + height - heroEnd);
    trailWidth = hero ? smooth(0, 74, revealed) : 1;

    inst.trailHidden = trailWidth < .001;

    tubes.target.set(head.x, head.y, head.z);
    if (!inst.splitTrail) {
      spread = 0;
      tubes.update(frame);
      return;
    }

    // Separate the two bundles across the stroke. Keep the same side on
    // reversals so the strands don't swap places when the pointer doubles back.
    const dx = head.x - previousX, dy = head.y - previousY;
    const distance = Math.hypot(dx, dy);
    if (following && distance > .0001) {
      const sign = dx * normalY - dy * normalX < 0 ? -1 : 1;
      const turn = 1 - Math.exp(-dt * 45);
      normalX += (-sign * dy / distance - normalX) * turn;
      normalY += (sign * dx / distance - normalY) * turn;
      const length = Math.hypot(normalX, normalY);
      normalX /= length;
      normalY /= length;
    }
    const moving = following ? smooth(0, 90, distance * width / wWidth / dt) : 0;
    spread = Math.max(moving, spread * Math.exp(-dt * 9));
    const offset = spread * Math.min(19 * wWidth / width, .17);
    const { lerp, noise } = tubes.options;
    for (let i = 0; i < tubes.tubes.length; i++) {
      const side = i % 2 ? offset : -offset;
      tubes.target.set(head.x + side * normalX, head.y + side * normalY, head.z);
      tubes.tubes[i].lerpTo(tubes.target, lerp, noise, frame.elapsed);
    }
    tubes.target.set(head.x, head.y, head.z);
  };

  return () => {
    layout.disconnect();
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('mouseleave', onLeave);
    window.removeEventListener('blur', onLeave);
    window.removeEventListener('pointerup', onLift);
    window.removeEventListener('pointercancel', onLift);
  };
}
