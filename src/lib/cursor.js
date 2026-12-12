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

// Keeps the tubes behind the ring. Their points are the library's own state,
// so each is moved only while the tube's surface is built, then put back.
function passBehind(tubes, cover) {
  tubes.tubes.forEach((tube) => {
    const { geometry, points } = tube;
    const build = geometry.update.bind(geometry);
    const saved = new Float32Array(points.length * 3);
    geometry.update = () => {
      const c = cover();
      if (!c) { build(); return; }
      const gs = tubes.scale.x || 1;
      points.forEach((p, i) => {
        saved[i * 3] = p.x; saved[i * 3 + 1] = p.y; saved[i * 3 + 2] = p.z;
        // 1 over the ring's outline, 0 well clear of it
        const q = Math.hypot((p.x * gs - c.x) / c.a, (p.y * gs - c.y) / c.b);
        const under = 1 - smooth(1.04, 1.75, q);
        if (under <= 0) return;
        const z = p.z * gs - under * c.depth;
        const keep = (CAMERA_Z - z) / (CAMERA_Z - p.z * gs); // same place on screen
        p.set(p.x * keep, p.y * keep, z / gs);
      });
      build();
      points.forEach((p, i) => p.set(saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2]));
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

  passBehind(tubes, () => inst.signal?.cover ?? null);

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
      const k = running ? Math.min(1, dt * (3 + 26 * chase)) : 1;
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
