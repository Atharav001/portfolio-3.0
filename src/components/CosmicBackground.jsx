import React, { useEffect, useRef, useState, useCallback } from 'react';
import { installHeroSignal } from '../lib/heroSignal';
import { markScene } from '../lib/intro';
import './CosmicBackground.css';

// Palettes for the tubes (cycled by clicking empty space). Dark palettes are
// drawn with bloom on ink, so they glow; light palettes are drawn without
// bloom on paper as satin ribbons, so they need deeper, saturated colours.
const DARK_PALETTES = [
  { tubes: ['#ff6b3d', '#5b6cff', '#f4b74e'], lights: ['#ff6b3d', '#7c8cff', '#ffb347', '#ff3d81'] }, // ember & indigo
  { tubes: ['#4fd1c0', '#3d7bff', '#8d9bff'], lights: ['#4fd1c0', '#3d7bff', '#a78bfa', '#22d3ee'] }, // ocean
  { tubes: ['#ff7ba6', '#ff6b3d', '#f4b74e'], lights: ['#ff3d81', '#ff8a3d', '#ffd166', '#c026d3'] }, // sunset
  { tubes: ['#8d9bff', '#ff7ba6', '#4fd1c0'], lights: ['#7c8cff', '#ff7ba6', '#4fd1c0', '#f4b74e'] }, // aurora
];

const LIGHT_PALETTES = [
  { tubes: ['#ff5a1f', '#3d4fd6', '#f2a516'], lights: ['#ff6b3d', '#5b6cff', '#ffb020', '#ff3d81'] },
  { tubes: ['#0fb5a2', '#2f6bff', '#7a5cff'], lights: ['#14b8a6', '#3b82f6', '#8b5cf6', '#06b6d4'] },
  { tubes: ['#ff3d81', '#ff6a1f', '#f5a700'], lights: ['#ff3d81', '#ff7a1f', '#ffc21a', '#d946ef'] },
  { tubes: ['#5b6cff', '#ff5c8a', '#12b5a0'], lights: ['#6366f1', '#f43f5e', '#14b8a6', '#f59e0b'] },
];

// Per-theme rendering: softly lit ribbons on ink, satin ribbons on paper.
// Dark is kept dim on purpose: bloom adds light on top of the metal's own
// highlights, so a strong bloom or strong lights burn the knot to white.
const LOOK = {
  dark: { metalness: 0.85, roughness: 0.45, intensity: 65, bloom: true },
  light: { metalness: 0.3, roughness: 0.35, intensity: 380, bloom: false },
};

// Bloom (dark theme only): a faint halo, not a flare (library default 1.5).
const BLOOM = { strength: 0.25, radius: 0.5, threshold: 0.05 };

// Follow tuning: the head lerps this far toward the pointer each frame
// (library default 0.5). Higher = tighter to the cursor, less trailing lag.
const FOLLOW_LERP = 0.66;
const FOLLOW_NOISE = 0.04;

// Away mode tuning
const KNOT_RADIUS = 0.42; // rough knot radius in world units (before SCALE)
const SCALE = 1.4; // tubes look this much bigger while away
const NOISE = 0.13; // wobble amplitude in world units while away
const SPEED = 1.9; // wobble runs this much faster while away

// Switch between the bloom pass (dark) and a direct, transparent render
// (light), and set the tube material to match.
function applyLook(inst, theme) {
  const look = LOOK[theme === 'light' ? 'light' : 'dark'];
  const three = inst?.three;
  if (!three) return;
  three.render = look.bloom && inst.bloomRender
    ? inst.bloomRender
    : () => three.renderer.render(three.scene, three.camera);
  inst.tubes?.tubes?.forEach((tube) => {
    if (!tube.material) return;
    tube.material.metalness = look.metalness;
    tube.material.roughness = look.roughness;
  });
  inst.tubes?.setLightsIntensity?.(look.intensity);
  inst.signal?.setTheme(theme);
}

// The hero's signal lives in the same scene; it updates after the tubes.
function attachSignal(inst, theme, colors) {
  const signal = installHeroSignal(inst, theme, colors);
  if (!signal) return false;
  inst.signal = signal;
  const tubesStep = inst.three.onBeforeRender;
  inst.three.onBeforeRender = (frame) => {
    tubesStep(frame);
    signal.update(frame);
  };
  return true;
}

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
    const baseIntensity = () => LOOK[themeRef.current === 'light' ? 'light' : 'dark'].intensity;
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
      const nav = document.querySelector('.site-header');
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
    if (useStaticBackground) { markScene('static'); return; }

    let isCancelled = false;

    const initTubesEffect = async () => {
      if (!canvasRef.current) return;
      let hasSignal = false;

      try {
        const module = await import('../vendor/tubes/tubes1.js');
        const initTubes = module.default || module.initTubes;

        if (typeof initTubes === 'function' && canvasRef.current && !isCancelled) {
          const currentPalettes = themeRef.current === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
          const activePalette = currentPalettes[colorIndexRef.current % currentPalettes.length];

          tubesInstance.current = initTubes(canvasRef.current, {
            bloom: BLOOM,
            tubes: {
              colors: activePalette.tubes,
              lerp: FOLLOW_LERP,
              noise: FOLLOW_NOISE,
              lights: {
                intensity: LOOK[themeRef.current === 'light' ? 'light' : 'dark'].intensity,
                colors: activePalette.lights,
              },
            },
          });
          const inst = tubesInstance.current;
          inst.bloomRender = inst.three.render;
          // Smooth edges: the bundle turns antialiasing off, which is fine for
          // blurred tubes but leaves the ring's fine detail jagged.
          inst.three.renderer.samples = 4;
          installAwayMode(inst);
          hasSignal = attachSignal(inst, themeRef.current, activePalette.tubes);
          applyLook(inst, themeRef.current);
          setIsWebGLReady(true);
          markScene(hasSignal ? 'webgl' : 'static');
        }
      } catch (err) {
        console.warn('CosmicBackground WebGL fallback active:', err);
        setIsWebGLReady(false);
        markScene('static');
      }
    };

    const timer = setTimeout(initTubesEffect, 150);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
      if (tubesInstance.current && typeof tubesInstance.current.dispose === 'function') {
        try {
          tubesInstance.current.signal?.dispose();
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
      tubesInstance.current.signal?.setColors(activePalette.tubes);
    }
    if (typeof tubesInstance.current.tubes.setLightsColors === 'function') {
      tubesInstance.current.tubes.setLightsColors(activePalette.lights);
    }
    applyLook(tubesInstance.current, theme);
  }, [theme]);

  // Cycle palette function with in-place color update at current cursor position
  const cycleNextPalette = useCallback(() => {
    const currentPalettes = themeRef.current === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
    colorIndexRef.current = (colorIndexRef.current + 1) % currentPalettes.length;
    const nextPalette = currentPalettes[colorIndexRef.current];

    if (tubesInstance.current && tubesInstance.current.tubes) {
      if (typeof tubesInstance.current.tubes.setColors === 'function') {
        tubesInstance.current.tubes.setColors(nextPalette.tubes);
        tubesInstance.current.signal?.setColors(nextPalette.tubes);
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
      {/* Interactive WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`cosmic-canvas ${isWebGLReady ? 'ready' : 'hidden'}`}
      />
    </div>
    </>
  );
}
