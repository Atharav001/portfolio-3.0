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

export default function CosmicBackground({ theme = 'dark' }) {
  const canvasRef = useRef(null);
  const tubesInstance = useRef(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const colorIndexRef = useRef(0);
  const themeRef = useRef(theme);

  // ---------------------------------------------------------------------------
  // Away mode. While the pointer is on the page the tubes follow it exactly as
  // before (original behaviour). When the pointer leaves the window, the tubes
  // glide to the screen corner nearest to where it left and keep "idling"
  // there: the same loose drift they have under a still cursor, only bigger,
  // brighter and slowly breathing. The page dims a little and a soft light
  // pool follows the tubes (the .away-veil layer). Everything returns to
  // normal the moment the pointer comes back.
  // ---------------------------------------------------------------------------
  const pointerRef = useRef({ x: 0, y: 0, seen: false });
  const awayRef = useRef({ active: false, x: 0, y: 0, since: 0 });
  const veilRef = useRef(null);

  const installAwayMode = (inst) => {
    const three = inst?.three;
    const tubes = inst?.tubes;
    if (!three || !tubes) return;
    const follow = three.onBeforeRender;
    const baseIntensity = () => (themeRef.current === 'dark' ? 240 : 235);
    const palette = () => {
      const list = themeRef.current === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
      return list[colorIndexRef.current % list.length];
    };
    const baseLerp = tubes.options?.lerp;
    let wasActive = false;

    three.onBeforeRender = (frame) => {
      const away = awayRef.current;
      const veil = veilRef.current;
      if (!away.active) {
        if (wasActive) {
          tubes.setLightsIntensity?.(baseIntensity());
          tubes.setLightsColors?.(palette().lights);
          if (baseLerp !== undefined) tubes.options.lerp = baseLerp;
          wasActive = false;
        }
        follow(frame);
        return;
      }
      const { wWidth, wHeight, width, height } = three.size;
      if (!width || !height) { follow(frame); return; }
      if (!wasActive) {
        // colour shift: the lights take the brighter tube colours
        tubes.setLightsColors?.([...palette().tubes, palette().lights[0]]);
        wasActive = true;
      }
      // a slower follow makes the trip to the corner a glide, not a jump
      if (baseLerp !== undefined) tubes.options.lerp = 0.12;
      const t = frame.elapsed;
      // exaggerated idle drift: two slow, out-of-phase waves per axis
      const A = Math.min(width, height) * 0.075;
      const px = away.x + A * (Math.sin(t * 0.7) + 0.55 * Math.sin(t * 1.9 + 1.3));
      const py = away.y + A * (0.8 * Math.cos(t * 0.9) + 0.45 * Math.sin(t * 2.3));
      tubes.target.x = (px / width - 0.5) * wWidth;
      tubes.target.y = -(py / height - 0.5) * wHeight;
      // breathing light, brighter than normal
      tubes.setLightsIntensity?.(baseIntensity() * (1.45 + 0.35 * Math.sin(t * 2.2)));
      if (veil) {
        veil.style.setProperty('--gx', `${px}px`);
        veil.style.setProperty('--gy', `${py}px`);
      }
      tubes.update(frame);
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
      const w = window.innerWidth;
      const h = window.innerHeight;
      // rest near the corner closest to where the pointer left
      awayRef.current = {
        active: true,
        x: p.x < w / 2 ? w * 0.13 : w * 0.87,
        y: p.y < h / 2 ? h * 0.2 : h * 0.8,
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
