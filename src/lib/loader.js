import { introShown, markIntroDone, sceneKind } from './intro';
import { REST, RING, TILT } from './signal';
import './loader.css';

/*
 * Loading screen. The markup is plain HTML in index.html, so it is visible
 * from the first paint; this runs it.
 *
 * It is built from the hero's own parts (the ring, the name), so it ends by
 * becoming the hero: the ring glides onto the hero's ring, turning side-on as
 * the hero's is, the name stays where it is, and the backdrop dissolves.
 *
 * Progress runs for at least MIN_MS, waits near the end for the fonts and the
 * WebGL scene, and never goes past MAX_MS.
 */
const MIN_MS = 1700;
const MAX_MS = 3400;
const HOLD_AT = 92; // where it waits if something is still loading

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const after = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const GLIDE = { duration: 1000, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', fill: 'forwards' };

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

async function leave(el) {
  const gauge = el.querySelector('.loader-gauge');
  const name = el.querySelector('.loader-name');
  el.classList.add('is-full');
  await after(220);

  const to = gaugeTarget();
  let glide;
  const g = gauge.getBoundingClientRect();
  if (to) {
    const dx = to.x - (g.left + g.width / 2);
    const dy = to.y - (g.top + g.height / 2);
    glide = gauge.animate({ transform: ['translate(0px, 0px) scale(1) rotateY(0rad)', `translate(${dx}px, ${dy}px) scale(${to.side / g.width}) rotateY(${TILT}rad)`] }, GLIDE);

    const a = name.querySelector('.hero-name-mask').getBoundingClientRect();
    const b = document.querySelector('.hero .hero-name-mask').getBoundingClientRect();
    name.animate({ transform: ['none', `translate(${b.left - a.left}px, ${b.top - a.top}px)`] }, GLIDE);
  } else {
    // reloaded further down the page: nothing to land on, so just fade
    glide = gauge.animate({ opacity: [1, 0] }, { ...GLIDE, duration: 500 });
    name.animate({ opacity: [1, 0] }, { ...GLIDE, duration: 500 });
  }

  el.classList.add('is-leaving');
  await after(480);
  markIntroDone(); // the hero's own entrance overlaps the dissolve
  // remove it once the glide has really landed (slow devices start it late)
  await Promise.race([Promise.all([glide.finished, after(1050)]), after(3000)]);
  el.remove();
}

export function startLoader() {
  const el = document.getElementById('loader');
  if (!el || !introShown) {
    el?.remove();
    markIntroDone();
    return;
  }

  const num = el.querySelector('.loader-num');
  const start = performance.now();
  let fontsReady = !document.fonts;
  document.fonts?.ready.then(() => { fontsReady = true; });
  // the name appears in its own typeface rather than swapping mid-way
  const showName = () => el.classList.add('has-font');
  document.fonts?.load('560 80px "Geist Variable"').then(showName, showName);
  setTimeout(showName, 700);

  let shown = 0;
  let last = start;
  let raf = 0;
  let finished = false;

  const draw = (value) => {
    el.style.setProperty('--p', (value / 100).toFixed(4));
    num.textContent = String(Math.round(value));
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    showName();
    draw(100);
    leave(el);
  };
  const tick = (now) => {
    const t = now - start;
    const dt = Math.max(0, now - last);
    last = now;
    const run = easeInOut(Math.min(1, Math.max(0, t) / MIN_MS)) * 100;
    const goal = fontsReady && sceneKind() ? run : Math.min(run, HOLD_AT);
    // eased by elapsed time, not per frame, so slow devices finish on time too
    shown += (Math.max(goal, shown) - shown) * (1 - Math.exp(-dt / 90));
    if (goal >= 100 && shown > 99.4) { finish(); return; }
    draw(shown);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  // Hard stop: the page is never held back longer than this.
  setTimeout(finish, MAX_MS);
}
