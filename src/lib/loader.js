import { introShown, markIntroDone, sceneKind } from './intro';
import { REST, RING, TILT } from './signal';
import './loader.css';

/*
 * Loading screen. The markup is plain HTML in index.html, so it is visible
 * from the first paint; this runs it.
 *
 * It ends by becoming the hero's ring. With WebGL, the 3D ring is waiting
 * underneath, facing out and the same size: the drawn ring gives way to it,
 * and it swings into place (heroSignal.js). Without, the drawn ring glides to
 * where the hero's is.
 *
 * Run the gauge while the scene warms. A slow GPU can finish after reveal.
 */
const MIN_MS = 520;
const MAX_MS = 1100;
const GLIDE = { duration: 460, easing: 'cubic-bezier(.32,0,.2,1)', fill: 'forwards' };

// Keep the dial between the incoming headline and actions, even when
// the middle of a short screen falls above the middle of the hero stage.
function gaugeTarget() {
  const stage = document.querySelector('.hero-stage');
  if (!stage || window.scrollY > window.innerHeight * 0.4) return null;
  const { top, height } = stage.getBoundingClientRect();
  return {
    x: document.documentElement.clientWidth * REST,
    y: top + height / 2,
    height,
    side: (height * RING) / 0.8,
  };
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
  const to = gaugeTarget();
  const kind = sceneKind();
  const gauge = el.querySelector('.loader-gauge');
  const bounds = to && gauge.getBoundingClientRect();
  el.classList.add('is-full', 'is-leaving');
  if (to && kind === 'webgl') {
    el.classList.add('is-morph');
  } else if (to && kind === 'static' && Element.prototype.animate) {
    const dx = to.x - (gauge.offsetLeft + gauge.offsetWidth / 2);
    const dy = to.y - (gauge.offsetTop + gauge.offsetHeight / 2);
    const end = `translate(${dx}px, ${dy}px) scale(${to.side / gauge.offsetWidth}) rotateY(${TILT}rad)`;
    gauge.animate({ transform: [gauge.style.transform || 'none', end] }, GLIDE);
    el.classList.add('is-gliding');
  }
  // Start the type and unlock scrolling as the gauge dissolves.
  markIntroDone(kind === 'webgl' ? bounds : null);
  setTimeout(() => el.remove(), GLIDE.duration + 40);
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
      if (target) fit = fitGauge(gauge, target);
    }
    if (fit && (fit.dy || fit.scale !== 1)) {
      const scale = 1 + (fit.scale - 1) * progress;
      gauge.style.transform = `translateY(${fit.dy * progress}px) scale(${scale})`;
    }
    draw(progress * (sceneKind() ? 100 : 94));
    raf = requestAnimationFrame(tick);
  };
  const deadline = setTimeout(finish, Math.max(0, MAX_MS - (performance.now() - start)));
  raf = requestAnimationFrame(tick);
}
