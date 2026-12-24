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

// Where the gauge has to go to land on the hero's ring (null: hero off screen)
function gaugeTarget() {
  const hero = document.querySelector('.hero');
  const stage = document.querySelector('.hero-stage');
  if (!hero || !stage || window.scrollY > window.innerHeight * 0.4) return null;
  // offsets, not the stage's own rect, which still carries its entrance shift
  const top = hero.getBoundingClientRect().top + stage.offsetTop;
  return {
    x: document.documentElement.clientWidth * REST,
    y: top + stage.offsetHeight / 2,
    side: (stage.offsetHeight * RING) / 0.8, // the ring is 0.8 of the gauge
  };
}

function leave(el) {
  const to = gaugeTarget();
  const kind = sceneKind();
  el.classList.add('is-full', 'is-leaving');
  if (to && kind === 'webgl') {
    el.classList.add('is-morph');
  } else if (to && kind === 'static' && Element.prototype.animate) {
    const gauge = el.querySelector('.loader-gauge');
    const g = gauge.getBoundingClientRect();
    const dx = to.x - (g.left + g.width / 2);
    const dy = to.y - (g.top + g.height / 2);
    gauge.animate({ transform: ['none', `translate(${dx}px, ${dy}px) scale(${to.side / g.width}) rotateY(${TILT}rad)`] }, GLIDE);
    el.classList.add('is-gliding');
  }
  // Start the type and unlock scrolling as the gauge dissolves.
  markIntroDone();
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
    draw(progress * (sceneKind() ? 100 : 94));
    raf = requestAnimationFrame(tick);
  };
  const deadline = setTimeout(finish, Math.max(0, MAX_MS - (performance.now() - start)));
  raf = requestAnimationFrame(tick);
}
