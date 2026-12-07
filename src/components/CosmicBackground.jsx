import React, { useEffect, useRef, useState, useCallback } from 'react';
import './CosmicBackground.css';

// Palettes for the tubes (cycled by clicking empty space)
const DARK_PALETTES = [
  // 0: Emerald & lime (default)
  {
    tubes: ['#10b981', '#065f46', '#34d399'],
    lights: ['#c5ff41', '#10b981', '#f46c38', '#065f46'],
  },
  // 1: Cosmic Violet & Electric Cyan
  {
    tubes: ['#6366f1', '#4338ca', '#818cf8'],
    lights: ['#06b6d4', '#a855f7', '#3b82f6', '#4338ca'],
  },
  // 2: Cyber Sunset (Coral + Amber + Rose)
  {
    tubes: ['#f46c38', '#c2410c', '#fb923c'],
    lights: ['#f43f5e', '#fbbf24', '#f97316', '#991b1b'],
  },
  // 3: Neon Toxic Lime & Emerald
  {
    tubes: ['#c5ff41', '#84cc16', '#10b981'],
    lights: ['#06b6d4', '#c5ff41', '#10b981', '#3b82f6'],
  },
  // 4: Royal Purple & Magenta
  {
    tubes: ['#ec4899', '#9333ea', '#3b82f6'],
    lights: ['#a855f7', '#ec4899', '#3b82f6', '#06b6d4'],
  },
];

const LIGHT_PALETTES = [
  // 0: Vibrant Electric Violet & Sapphire
  {
    tubes: ['#7c3aed', '#2563eb', '#06b6d4'],
    lights: ['#9333ea', '#3b82f6', '#0284c7', '#6366f1'],
  },
  // 1: Emerald & Cyan Glow
  {
    tubes: ['#059669', '#0d9488', '#10b981'],
    lights: ['#10b981', '#047857', '#06b6d4', '#0f766e'],
  },
  // 2: Radiant Sunset & Warm Crimson
  {
    tubes: ['#ea580c', '#dc2626', '#f97316'],
    lights: ['#f97316', '#ef4444', '#f59e0b', '#b91c1c'],
  },
  // 3: Deep Royal Indigo
  {
    tubes: ['#2563eb', '#4f46e5', '#7c3aed'],
    lights: ['#3b82f6', '#6366f1', '#a855f7', '#1d4ed8'],
  },
];

// Away mode tuning
const KNOT_RADIUS = 0.42; // rough knot radius in world units (before SCALE)
const SCALE = 1.4; // tubes look this much bigger while away
const NOISE = 0.13; // wobble amplitude in world units while away
const SPEED = 1.9; // wobble runs this much faster while away

export default function CosmicBackground({ theme = 'dark' }) {
  const canvasRef = useRef(null);
  const tubesInstance = useRef(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const colorIndexRef = useRef(0);
  const themeRef = useRef(theme);

  // ---------------------------------------------------------------------------
  // Away mode. While the pointer is on the page the tubes follow it exactly as
  // before (original behaviour). When the pointer leaves the window, the tubes
  // glide to the nearest screen corner (inset so the whole knot stays in
  // view) and keep doing what they do under a still cursor (the library's
  // own noise wobble), only amplified: the tubes grow, the wobble
  // gets wider and faster, and the light breathes brighter. The page dims a
  // little around them (.away-veil). Everything eases back on return.
  // ---------------------------------------------------------------------------
  const pointerRef = useRef({ x: 0, y: 0, seen: false });
  // fx/fy: where the pointer left; left/top: which corner it glides to
  const awayRef = useRef({ active: false, fx: 0, fy: 0, left: true, top: true, topEdge: 0, t0: 0 });
  const veilRef = useRef(null);

  const installAwayMode = (inst) => {
    const three = inst?.three;
    const tubes = inst?.tubes;
    if (!three || !tubes) return;
    const follow = three.onBeforeRender;
    const baseIntensity = () => (themeRef.current === 'dark' ? 240 : 235);
    const baseNoise = tubes.options.noise;
    let k = 0; // 0 = normal, 1 = fully away (eased)
    let clock = 0; // own clock so the wobble can speed up without jumping

    three.onBeforeRender = (frame) => {
      const away = awayRef.current;
      const dt = Math.min(frame.delta || 0.016, 0.05);
      k += ((away.active ? 1 : 0) - k) * Math.min(1, dt * (away.active ? 1.6 : 4));
      clock += dt * (1 + (SPEED - 1) * k);

      if (k < 0.002 && !away.active) {
        k = 0;
        tubes.scale.setScalar(1);
        tubes.options.noise = baseNoise;
        clock = frame.elapsed;
        follow(frame);
        return;
      }

      const { wWidth, wHeight, width, height } = three.size;
      if (!width || !height) { follow(frame); return; }
      let p = pointerRef.current;
      const pxPerWorld = width / wWidth;
      if (away.active) {
        // Corner: tucked in by the knot's reach plus a small gap, so it sits
        // in the corner without leaving the screen. Top corners start below
        // the (opaque) navbar. The reach starts as an estimate and is
        // measured once after the knot has settled (see below).
        const GAP = 10;
        if (!away.reach) {
          const est = KNOT_RADIUS * SCALE * pxPerWorld;
          away.reach = { x: est, y: est };
        }
        const tx = away.left ? away.reach.x + GAP : width - away.reach.x - GAP;
        const ty = away.top ? away.topEdge + away.reach.y + GAP : height - away.reach.y - GAP;
        const u = Math.min(1, (performance.now() - away.t0) / 1400);
        if (u < 1) {
          // ease from the exit point to the corner over ~1.4 s
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          away.pos = { x: away.fx + (tx - away.fx) * e, y: away.fy + (ty - away.fy) * e };
        } else {
          // settle onto the (possibly re-measured) corner smoothly
          away.pos.x += (tx - away.pos.x) * Math.min(1, dt * 3);
          away.pos.y += (ty - away.pos.y) * Math.min(1, dt * 3);
        }
        p = away.pos;
        const veil = veilRef.current;
        if (veil) { veil.style.setProperty('--gx', `${p.x}px`); veil.style.setProperty('--gy', `${p.y}px`); }
      }
      const s =1 + (SCALE - 1) * k;
      tubes.scale.setScalar(s);
      tubes.options.noise = (baseNoise + (NOISE - baseNoise) * k) / s;
      // divide by the group scale so the head stays exactly at the point
      tubes.target.set(((p.x / width) - 0.5) * wWidth / s, -((p.y / height) - 0.5) * wHeight / s, 0);
      tubes.setLightsIntensity?.(baseIntensity() * (1 + k * (0.3 + 0.25 * Math.sin(clock * 3.1))));
      tubes.update({ ...frame, elapsed: clock });

      // Measure the knot once, after it has sat still in the corner long
      // enough for the tails to coil in. Measuring continuously would chase
      // itself (moving the anchor stretches the tails, which reads as a
      // bigger knot), so the result is clamped and then frozen.
      if (away.active && !away.measured && performance.now() - away.t0 > 2600) {
        const t = tubes.target;
        const xs = [];
        const ys = [];
        for (const tube of tubes.tubes) {
          for (const pt of tube.points) {
            xs.push(Math.abs(pt.x - t.x));
            ys.push(Math.abs(pt.y - t.y));
          }
        }
        // 98th percentile ignores a stray tail tip; + tube thickness and glow
        const pct = (arr) => arr.sort((m, n) => m - n)[Math.floor(arr.length * 0.98)] || 0;
        const est = KNOT_RADIUS * SCALE * pxPerWorld;
        const clamp = (v) => Math.min(est * 1.6, Math.max(est * 0.5, v));
        away.reach = {
          x: clamp(pct(xs) * s * pxPerWorld + 16),
          y: clamp(pct(ys) * s * pxPerWorld + 16),
        };
        away.measured = true;
      }
    };
  };

  useEffect(() => {
    const setAway = (on) => veilRef.current?.classList.toggle('is-on', on);
    const onMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, seen: true };
      if (awayRef.current.active) { awayRef.current.active = false; setAway(false); }
    };
    const onLeave = () => {
      const p = pointerRef.current;
      if (!p.seen || !tubesInstance.current) return;
      // nearest of the four corners to where the pointer left
      const nav = document.querySelector('.navbar-capsule');
      const navRect = nav?.getBoundingClientRect();
      const topEdge = navRect && navRect.bottom > 0 ? navRect.bottom : 0;
      awayRef.current = {
        active: true,
        fx: p.x,
        fy: p.y,
        left: p.x < window.innerWidth / 2,
        top: p.y < window.innerHeight / 2,
        topEdge,
        t0: performance.now(),
      };
      veilRef.current?.style.setProperty('--gx', `${p.x}px`);
      veilRef.current?.style.setProperty('--gy', `${p.y}px`);
      setAway(true);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  // Initialize tubes effect once on mount
  useEffect(() => {
    // Static backdrop for reduced motion, touch/small screens, Data Saver, and
    // low-memory devices (the WebGL chunk is ~190 KB gzipped plus GPU work).
    const conn = navigator.connection;
    const lowEnd = Boolean(conn?.saveData) || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2);
    const useStaticBackground = lowEnd || window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 768px), (pointer: coarse)').matches;
    if (useStaticBackground) return;

    let isCancelled = false;

    const initTubesEffect = async () => {
      if (!canvasRef.current) return;

      try {
        const module = await import('../vendor/tubes/tubes1.js');
        const initTubes = module.default || module.initTubes;

        if (typeof initTubes === 'function' && canvasRef.current && !isCancelled) {
          const currentPalettes = themeRef.current === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
          const activePalette = currentPalettes[colorIndexRef.current % currentPalettes.length];

          tubesInstance.current = initTubes(canvasRef.current, {
            tubes: {
              colors: activePalette.tubes,
              lights: {
                intensity: themeRef.current === 'dark' ? 240 : 235,
                colors: activePalette.lights,
              },
            },
          });
          installAwayMode(tubesInstance.current);
          setIsWebGLReady(true);
        }
      } catch (err) {
        console.warn('CosmicBackground WebGL fallback active:', err);
        setIsWebGLReady(false);
      }
    };

    const timer = setTimeout(initTubesEffect, 150);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
      if (tubesInstance.current && typeof tubesInstance.current.dispose === 'function') {
        try {
          tubesInstance.current.dispose();
        } catch {
          // ignore
        }
        tubesInstance.current = null;
      }
    };
  }, []);

  // In-place update when theme changes without resetting the tubes/trail
  useEffect(() => {
    themeRef.current = theme;
    if (!tubesInstance.current?.tubes) return;

    const currentPalettes = theme === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
    const activePalette = currentPalettes[colorIndexRef.current % currentPalettes.length];

    if (typeof tubesInstance.current.tubes.setColors === 'function') {
      tubesInstance.current.tubes.setColors(activePalette.tubes);
    }
    if (typeof tubesInstance.current.tubes.setLightsColors === 'function') {
      tubesInstance.current.tubes.setLightsColors(activePalette.lights);
    }
    if (typeof tubesInstance.current.tubes.setLightsIntensity === 'function') {
      tubesInstance.current.tubes.setLightsIntensity(theme === 'dark' ? 240 : 235);
    }
  }, [theme]);

  // Cycle palette function with in-place color update at current cursor position
  const cycleNextPalette = useCallback(() => {
    const currentPalettes = themeRef.current === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
    colorIndexRef.current = (colorIndexRef.current + 1) % currentPalettes.length;
    const nextPalette = currentPalettes[colorIndexRef.current];

    if (tubesInstance.current && tubesInstance.current.tubes) {
      if (typeof tubesInstance.current.tubes.setColors === 'function') {
        tubesInstance.current.tubes.setColors(nextPalette.tubes);
      }
      if (typeof tubesInstance.current.tubes.setLightsColors === 'function') {
        tubesInstance.current.tubes.setLightsColors(nextPalette.lights);
      }
    }
  }, []);

  // Global click handler: clicking empty space cycles the tube palette
  useEffect(() => {
    const handleGlobalClick = (e) => {
      // Exclude touch devices / mobile screen widths to prevent accidental palette swaps during tap/scroll
      const isTouchOrMobile = window.matchMedia('(pointer: coarse), (max-width: 768px)').matches;
      if (isTouchOrMobile) return;

      // Don't trigger color cycle if clicking interactive UI elements
      const target = e.target;
      if (!target) return;

      const interactive = target.closest(
        'button, a, input, textarea, select, .chat-card, .cert-modal-content, .fullscreen-modal, .timeline-item, .project-card, .interactive-tag, .mobile-menu-overlay, .skip-link'
      );
      if (interactive) return;

      cycleNextPalette();
    };

    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [cycleNextPalette]);

  return (
    <>
    <div ref={veilRef} className="away-veil" aria-hidden="true" />
    <div className="cosmic-background-wrapper" aria-hidden="true">
      {/* Dynamic Aurora Ambient Mesh */}
      <div className={`aurora-mesh ${theme === 'light' ? 'light-mode' : ''}`} />

      {/* Interactive WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`cosmic-canvas ${isWebGLReady ? 'ready' : 'hidden'}`}
      />
    </div>
    </>
  );
}
