import React, { useEffect, useRef, useState, useCallback } from 'react';
import './CosmicBackground.css';

// Palettes for the hero tubes (cycled by clicking empty space). All stay in
// the site's green/lime family so the effect never pulls the page off-brand.
const DARK_PALETTES = [
  // 0: Emerald & lime (default)
  {
    tubes: ['#10b981', '#065f46', '#34d399'],
    lights: ['#c5ff41', '#10b981', '#34d399', '#065f46'],
  },
  // 1: Neon lime
  {
    tubes: ['#c5ff41', '#84cc16', '#10b981'],
    lights: ['#c5ff41', '#a3e635', '#10b981', '#3f6212'],
  },
  // 2: Teal & aqua
  {
    tubes: ['#14b8a6', '#0f766e', '#5eead4'],
    lights: ['#c5ff41', '#2dd4bf', '#22d3ee', '#115e59'],
  },
];

// Light theme renders the canvas inverted (see CosmicBackground.css), which
// keeps hue and flips lightness: these greens come out as deep greens on white.
const LIGHT_PALETTES = [
  {
    tubes: ['#10b981', '#065f46', '#34d399'],
    lights: ['#c5ff41', '#10b981', '#34d399', '#065f46'],
  },
  {
    tubes: ['#84cc16', '#4d7c0f', '#10b981'],
    lights: ['#a3e635', '#10b981', '#65a30d', '#14532d'],
  },
];

// Idle motion: when the pointer hasn't moved for this long (or is outside
// the hero), the tubes drift in a slow figure-eight on the hero's right
// side, away from the text, instead of freezing into a blob.
const IDLE_AFTER_MS = 1500;

export default function CosmicBackground({ theme = 'dark' }) {
  const canvasRef = useRef(null);
  const tubesInstance = useRef(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const colorIndexRef = useRef(0);
  const themeRef = useRef(theme);
  const lastMoveRef = useRef(-Infinity);
  const pointerInHeroRef = useRef(false);
  const [awayFromHero, setAwayFromHero] = useState(false);
  const [parked, setParked] = useState(false);

  // Replace the library's per-frame target logic: follow the pointer while it
  // is active inside the hero, otherwise run the idle figure-eight.
  const installIdleMotion = (inst) => {
    const three = inst?.three;
    const tubes = inst?.tubes;
    if (!three || !tubes) return;
    const followPointer = three.onBeforeRender;
    three.onBeforeRender = (frame) => {
      const idle = !pointerInHeroRef.current || performance.now() - lastMoveRef.current > IDLE_AFTER_MS;
      if (!idle) {
        followPointer(frame);
        return;
      }
      const { wWidth, wHeight, width } = three.size;
      const perPx = width ? wWidth / width : 0;
      const t = frame.elapsed;
      tubes.target.x = wWidth * 0.2 + 330 * perPx * Math.cos(t * 0.45);
      tubes.target.y = wHeight * 0.03 + 170 * perPx * Math.sin(t * 0.9);
      tubes.update(frame);
    };
  };

  // Track pointer activity (and whether it is over the hero)
  useEffect(() => {
    const hero = document.getElementById('home');
    const onMove = (e) => {
      lastMoveRef.current = performance.now();
      const r = hero?.getBoundingClientRect();
      pointerInHeroRef.current = Boolean(r && e.clientY >= r.top && e.clientY <= r.bottom);
    };
    const onLeave = () => { pointerInHeroRef.current = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // Keep the tubes in the hero: fade out once the hero is mostly scrolled
  // away, then park the canvas off-screen so the library's own
  // IntersectionObserver pauses rendering (no GPU work behind other
  // sections). Reverse on the way back.
  useEffect(() => {
    const hero = document.getElementById('home');
    if (!hero) return undefined;
    let parkTimer = 0;
    const io = new IntersectionObserver(([entry]) => {
      const away = entry.intersectionRatio < 0.18;
      clearTimeout(parkTimer);
      if (away) {
        setAwayFromHero(true);
        parkTimer = setTimeout(() => setParked(true), 700);
      } else {
        setParked(false);
        requestAnimationFrame(() => setAwayFromHero(false));
      }
    }, { threshold: [0, 0.18, 0.4] });
    io.observe(hero);
    return () => { io.disconnect(); clearTimeout(parkTimer); };
  }, []);

  // Initialize tubes effect once on mount
  useEffect(() => {
    const useStaticBackground = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 768px), (pointer: coarse)').matches;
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
          installIdleMotion(tubesInstance.current);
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
    <div className="cosmic-background-wrapper" aria-hidden="true">
      {/* Dynamic Aurora Ambient Mesh */}
      <div className={`aurora-mesh ${theme === 'light' ? 'light-mode' : ''}`} />

      {/* Interactive WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`cosmic-canvas ${isWebGLReady ? 'ready' : 'hidden'}${awayFromHero ? ' is-away' : ''}${parked ? ' is-parked' : ''}`}
      />
    </div>
  );
}
