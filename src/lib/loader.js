import { introShown, markIntroDone, sceneKind, trackGauge } from './intro';
import './loader.css';

// The gauge and the first 3D frame share the same bounds. The rest of the
// transformation runs after the page unlocks, even on a slow GPU.
const MIN_MS = 520;
const MAX_MS = 1100;
function gaugeTarget() {
  const stage = document.querySelector('.sculpture canvas');
  if (!stage || window.scrollY > window.innerHeight * 0.4) return null;
  const { top, height } = stage.getBoundingClientRect();
  return { y: top + height / 2, height };
}

function fitGauge(gauge, target) {
  const side = gauge.offsetWidth;
  const scale = Math.min(1, target.height / side);
  const room = (target.height - side * scale) / 2;
  const center = gauge.offsetTop + side / 2;
  const y = Math.min(target.y + room, Math.max(target.y - room, center));
  return { dy: y - center, scale };
}

function leave(el) {
  const bounds = gaugeTarget() && el.querySelector('.loader-gauge').getBoundingClientRect();
  el.classList.add('is-full', 'is-leaving');
  if (bounds) el.classList.add('is-morph');
  markIntroDone(bounds);
  setTimeout(() => el.remove(), 500);
}

export function startLoader() {
  const el = document.getElementById('loader');
  if (!el || !introShown) {
    el?.remove();
    markIntroDone();
    return;
  }

  const num = el.querySelector('.loader-num');
  const gauge = el.querySelector('.loader-gauge');
  let fit = null;
  let bounds;
  // Count time already spent looking at the gauge during the JS download.
  const start = performance.getEntriesByName('first-paint')[0]?.startTime ?? performance.now();
  let raf = 0;
  let finished = false;

  const draw = (value) => {
    el.style.setProperty('--p', (value / 100).toFixed(4));
    num.textContent = String(Math.round(value));
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(deadline);
    cancelAnimationFrame(raf);
    draw(100);
    leave(el);
  };
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, now - start) / MIN_MS);
    if (t >= 1 && sceneKind()) { finish(); return; }
    const progress = 1 - (1 - t) ** 2;
    // Measure once after React mounts, and settle into the available
    // space during the existing fill. The dial never moves at the cut.
    if (!fit) {
      const target = gaugeTarget();
      if (target) {
        fit = fitGauge(gauge, target);
        gauge.style.transform = `translateY(${fit.dy}px) scale(${fit.scale})`;
        bounds = gauge.getBoundingClientRect();
      }
    }
    const fill = progress * (sceneKind() ? 1 : .94);
    if (bounds) trackGauge(bounds, fill);
    draw(fill * 100);
    raf = requestAnimationFrame(tick);
  };
  const deadline = setTimeout(finish, Math.max(0, MAX_MS - (performance.now() - start)));
  raf = requestAnimationFrame(tick);
}
