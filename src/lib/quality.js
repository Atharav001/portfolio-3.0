/*
 * Resolution for the 3D scene, and a guard for slow devices.
 *
 * The tubes bundle always draws at twice the screen's pixel density, even on
 * a plain 1x monitor, where that is four times the pixels anyone can see. The
 * scene now draws at the screen's own density, up to 2x.
 *
 * If a device still can't keep up (most frames slower than ~35 fps for a
 * couple of seconds), the resolution steps down, a little at a time, never
 * below 1x, and never back up, so it can't flicker between the two.
 */
const STEPS = [2, 1.5, 1.25, 1];
const SLOW = 1 / 35; // seconds per frame
const WINDOW = 45; // frames per verdict
const SETTLE = 0.9; // seconds to wait at the start and after each change

export function fitResolution(three) {
  const screen = window.devicePixelRatio || 1;
  // Bound the initial full-screen passes on high-density laptop displays.
  const budget = Math.sqrt(2_600_000 / (window.innerWidth * window.innerHeight));
  let ratio = Math.max(1, Math.min(2, screen, budget));
  const apply = () => {
    three.minPixelRatio = ratio;
    three.maxPixelRatio = ratio;
    three.resize?.();
  };
  apply();

  let wait = SETTLE;
  const frames = [];
  // call once a frame with the frame's duration in seconds
  return (delta) => {
    if (ratio <= 1 || !(delta > 0) || document.visibilityState !== 'visible') return;
    if (!document.documentElement.classList.contains('intro-done')) return; // the build and the first draws are slow on purpose
    if (wait > 0) { wait -= Math.min(delta, 0.1); return; }
    frames.push(delta);
    if (frames.length < WINDOW) return;
    frames.sort((a, b) => a - b);
    const typical = frames[frames.length >> 1];
    frames.length = 0;
    if (typical <= SLOW) return;
    const next = STEPS.find((s) => s < ratio - 0.01);
    if (!next) return;
    ratio = next;
    apply();
    wait = SETTLE;
  };
}
