import React, { useEffect, useRef, useState } from 'react';

const isLightTheme = () => document.documentElement.classList.contains('light-theme')
  || document.documentElement.dataset.theme === 'light';

/*
 * Particle fire for the Experience timeline (2D canvas, no dependencies).
 *
 * - The tip of the drawn line carries a flame: hot particles are shed at the
 *   tip and rise, so while it travels down they stream up behind it like a
 *   burning fuse.
 * - When the tip reaches a dot, the dot catches: a few bright flames lick up
 *   for about a second, then die down and leave the dot glowing (CSS).
 * - Fine smoke particles drift up from the flame and from each spent dot.
 *
 * `progress` is the line's scroll progress (a framer-motion value, 0..1).
 * `lineRef` is the line element; `dotRefs` holds the dot elements.
 */
const WIDTH = 180; // css px of canvas around the line
const PAD = 140; // css px of headroom above the line for flames and smoke

// Ember colours, hottest first. On ink they add light ('lighter'); on paper
// they are painted normally, so the light set runs deeper and redder.
const FIRE_DARK = ['#ffffff', '#fff4d6', '#ffd88a', '#ffb347', '#ff8a3d', '#ff6b3d', '#d9402a'];
const FIRE_LIGHT = ['#ffe9a8', '#ffc24a', '#ff9a2e', '#ff6a1f', '#e8481a', '#c23a14', '#8f2a10'];

function makeSprite(color, size = 64) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  const out = g.getImageData(0, 0, size, size);
  for (let i = 3; i < out.data.length; i += 4) {
    const p = (i - 3) / 4;
    const x = (p % size) - size / 2;
    const y = Math.floor(p / size) - size / 2;
    const d = Math.min(1, Math.hypot(x, y) / (size / 2));
    out.data[i] = Math.round(255 * Math.pow(1 - d, 1.6));
  }
  g.putImageData(out, 0, 0);
  return c;
}

export default function TimelineFire({ progress, lineRef, dotRefs }) {
  const canvasRef = useRef(null);
  const [light, setLight] = useState(isLightTheme);

  useEffect(() => {
    const mo = new MutationObserver(() => setLight(isLightTheme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const line = lineRef.current;
    if (!canvas || !line) return undefined;
    const ctx = canvas.getContext('2d');
    const palette = light ? FIRE_LIGHT : FIRE_DARK;
    const sprites = palette.map((c) => makeSprite(c));
    const smokeSprite = makeSprite(light ? 'rgba(96,82,72,1)' : 'rgba(214,208,200,1)', 32);

    let dpr = 1;
    let cssH = 0;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssH = line.offsetHeight + PAD * 2;
      canvas.width = Math.round(WIDTH * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.height = `${cssH}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(line);

    const flames = [];
    const smoke = [];
    const ignited = [];
    const cx = WIDTH / 2;
    let raf = 0;
    let visible = false;
    let last = performance.now();

    const spawnFlame = (x, y, power) => {
      flames.push({
        x: x + (Math.random() - 0.5) * 4 * power,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -(0.55 + Math.random() * 0.95) * power,
        life: 0,
        max: 12 + Math.random() * 14 * power,
        size: (4 + Math.random() * 5) * power,
        wob: Math.random() * Math.PI * 2,
      });
    };
    const spawnSmoke = (x, y, spread = 4) => {
      smoke.push({
        x: x + (Math.random() - 0.5) * spread,
        y,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.35 + Math.random() * 0.55),
        life: 0,
        max: 70 + Math.random() * 70,
        size: 1.2 + Math.random() * 2.4,
        wob: Math.random() * Math.PI * 2,
      });
    };

    const frame = (now) => {
      const dt = Math.min(2.5, (now - last) / 16.67);
      last = now;
      const v = Math.min(Math.max(progress.get(), 0), 1);
      const lineH = line.offsetHeight;
      const tip = v * lineH;
      const lineTop = line.getBoundingClientRect().top;

      // head flame (hidden at the very start and end of the line)
      const headOn = v > 0.015 && v < 0.985;
      if (headOn) {
        for (let i = 0; i < 3.5 * dt; i += 1) spawnFlame(cx, tip + PAD, 1);
        if (Math.random() < 0.35 * dt) spawnSmoke(cx, tip + PAD - 16, 4);
      }

      // dots catch fire as the tip passes, then burn out
      dotRefs.current.forEach((dot, i) => {
        if (!dot) return;
        const r = dot.getBoundingClientRect();
        const y = r.top + r.height / 2 - lineTop;
        if (y <= tip + 1) {
          if (!ignited[i]) ignited[i] = now;
          const age = (now - ignited[i]) / 1000;
          if (age < 1.1) {
            const power = 0.75 * (1 - age / 1.1) + 0.25;
            for (let k = 0; k < 2 * dt; k += 1) spawnFlame(cx, y + PAD, power);
          }
          if (age > 0.3 && age < 2.6 && Math.random() < 0.45 * dt) spawnSmoke(cx, y + PAD - 10, 5);
        } else {
          ignited[i] = 0;
        }
      });

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, WIDTH, cssH);

      // smoke first (under the fire)
      ctx.globalCompositeOperation = 'source-over';
      for (let i = smoke.length - 1; i >= 0; i -= 1) {
        const p = smoke[i];
        p.life += dt;
        if (p.life > p.max) { smoke.splice(i, 1); continue; }
        p.wob += 0.05 * dt;
        p.x += (p.vx + Math.sin(p.wob) * 0.25) * dt;
        p.y += p.vy * dt;
        const t = p.life / p.max;
        const a = (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) * (light ? 0.35 : 0.5);
        const s = p.size * (1 + t * 2.2);
        ctx.globalAlpha = a;
        ctx.drawImage(smokeSprite, p.x - s, p.y - s, s * 2, s * 2);
      }

      // fire: additive on dark, normal on light
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      for (let i = flames.length - 1; i >= 0; i -= 1) {
        const p = flames[i];
        p.life += dt;
        if (p.life > p.max) { flames.splice(i, 1); continue; }
        p.wob += 0.3 * dt;
        p.x += (p.vx + Math.sin(p.wob) * 0.35) * dt;
        p.y += p.vy * dt;
        p.vy *= 0.985;
        const t = p.life / p.max;
        const idx = Math.min(sprites.length - 1, Math.floor(t * sprites.length));
        const s = p.size * (1 - t * 0.75);
        ctx.globalAlpha = (1 - t) * (light ? 0.55 : 0.85);
        // stretched vertically so particles read as tongues of flame
        ctx.drawImage(sprites[idx], p.x - s * 0.7, p.y - s * 1.35, s * 1.4, s * 2.7);
      }

      // white-hot core at the tip
      if (headOn) {
        ctx.globalAlpha = 1;
        const flick = 4.5 + Math.random() * 1.5;
        ctx.drawImage(sprites[0], cx - flick, tip + PAD - flick, flick * 2, flick * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (visible || flames.length || smoke.length) raf = requestAnimationFrame(frame);
      else raf = 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }, { rootMargin: '200px 0px' });
    io.observe(line);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [progress, lineRef, dotRefs, light]);

  return (
    <canvas
      ref={canvasRef}
      className="timeline-fire"
      aria-hidden="true"
      style={{ width: `${WIDTH}px`, top: `${-PAD}px` }}
    />
  );
}
