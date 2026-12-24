import { useEffect, useRef, useState } from 'react';
import { makeStrands, strandPoint, smooth, REST, RING, TILT } from '../lib/signal';
import { isIntroDone, sceneKind, onScene } from '../lib/intro';
import { palette as colorsOf } from '../lib/palettes';

/*
 * The hero's signal on a 2D canvas, for where the WebGL scene is off (phones,
 * tablets, reduced motion, no WebGL). Elsewhere heroSignal.js draws it and
 * this renders nothing.
 */
const STRANDS = 16;
const STEP = 1000 / 30; // ms per frame

const hex = (css) => {
  const n = parseInt(css.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export default function HeroSignal() {
  const ref = useRef(null);
  const [on, setOn] = useState(() => sceneKind() === 'static');
  useEffect(() => onScene((kind) => setOn(kind === 'static')), []);

  useEffect(() => {
    const canvas = ref.current;
    if (!on || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const strands = makeStrands(STRANDS);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const p = [0, 0, 0];
    let w = 0; let h = 0; let raf = 0; let last = 0; let next = 0; let clock = 4; let drawn = still ? 1 : 0;
    let colors = []; let accent = '';

    const palette = () => {
      const css = getComputedStyle(document.documentElement);
      const stops = colorsOf(0, document.documentElement.dataset.theme).tubes.map(hex);
      accent = css.getPropertyValue('--accent').trim();
      colors = strands.map((s) => {
        const at = s.mix * 2; const i = Math.min(1, Math.floor(at)); const f = at - i;
        return `rgb(${stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f)).join(',')})`;
      });
    };

    const draw = () => {
      const half = h / 2;
      const gx = ((REST - 0.5) * w) / half + 0.22 * Math.sin(clock * 0.35);
      const left = -w / 2 / half - 0.3; const right = w / 2 / half + 0.3;
      const head = left + (right - left) * (1 - (1 - drawn) ** 2);
      const open = smooth(0.2, 0.75, drawn);
      const cx = w / 2 + gx * half;
      ctx.clearRect(0, 0, w, h);

      const halfRing = (from, to) => {
        ctx.globalAlpha = open;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, half, RING * half * Math.cos(TILT), RING * half, 0, from, to);
        ctx.stroke();
      };
      halfRing(Math.PI / 2, Math.PI * 1.5); // far side, behind the strands
      ctx.globalAlpha = 0.92;
      ctx.lineJoin = 'round';
      strands.forEach((s, n) => {
        ctx.strokeStyle = colors[n];
        ctx.lineWidth = 0.8 + 1.2 * s.weight;
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const x = left + ((right - left) * i) / 90;
          if (x > head) break;
          strandPoint(s, x, gx, clock, p);
          ctx.lineTo(w / 2 + p[0] * half, half - p[1] * half);
        }
        ctx.stroke();
      });
      halfRing(-Math.PI / 2, Math.PI / 2); // near side, in front
      ctx.globalAlpha = 1;
    };

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w && h) draw();
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = now - last;
      if (now < next) return;
      next = now + STEP - ((now - next) % STEP);
      last = now;
      const sec = Math.min(0.1, dt / 1000);
      clock += sec;
      if (isIntroDone()) drawn = Math.min(1, drawn + sec / 0.82);
      draw();
    };

    palette();
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const themed = new MutationObserver(() => { palette(); draw(); });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // only runs while it is on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) { last = performance.now(); next = last + STEP; raf = requestAnimationFrame(loop); }
    });
    io.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); themed.disconnect(); io.disconnect(); };
  }, [on]);

  return on ? <canvas ref={ref} className="hero-signal" /> : null;
}
