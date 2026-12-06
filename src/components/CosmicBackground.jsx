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
  // Energy ball. While the pointer is on the page the tubes follow it exactly
  // as before (original behaviour). When the pointer leaves the window, the
  // tubes rush to a point just inside where it left and race around it in
  // tight, precessing orbits with pulsing light, forming an energy ball.
  // They follow the pointer again the moment it comes back.
  // ---------------------------------------------------------------------------
  const pointerRef = useRef({ x: 0, y: 0, seen: false });
  const ballRef = useRef({ active: false, x: 0, y: 0 });

  const installEnergyBall = (inst) => {
    const three = inst?.three;
    const tubes = inst?.tubes;
    if (!three || !tubes) return;
    const follow = three.onBeforeRender;
    const baseIntensity = () => (themeRef.current === 'dark' ? 240 : 235);
    const baseLerp = tubes.options?.lerp;
    let wasActive = false;

    three.onBeforeRender = (frame) => {
      const ball = ballRef.current;
      if (!ball.active) {
        if (wasActive) {
          tubes.setLightsIntensity?.(baseIntensity());
          if (baseLerp !== undefined) tubes.options.lerp = baseLerp;
          wasActive = false;
        }
        follow(frame);
        return;
      }
      wasActive = true;
      // tubes follow tighter while orbiting, so the circles stay crisp
      if (baseLerp !== undefined) tubes.options.lerp = Math.max(baseLerp, 0.78);
      const { wWidth, wHeight, width, height } = three.size;
      if (!width || !height) { follow(frame); return; }
      const perPx = wWidth / width;
      const t = frame.elapsed;
      // ball centre in world units
      const cx = (ball.x / width - 0.5) * wWidth;
      const cy = -(ball.y / height - 0.5) * wHeight;
      // fast orbit on an ellipse whose axis keeps rotating, so the trails
      // cross each other and read as a sphere of racing light
      const radius = 88 * perPx * (1 + 0.16 * Math.sin(t * 3.3));
      const angle = t * 11 + Math.sin(t * 2.1) * 1.4;
      const tilt = t * 1.6;
      const ex = Math.cos(angle) * radius;
      const ey = Math.sin(angle) * radius * 0.5;
      tubes.target.x = cx + ex * Math.cos(tilt) - ey * Math.sin(tilt);
      tubes.target.y = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
      // pulsing glow
      tubes.setLightsIntensity?.(baseIntensity() * (1.35 + 0.45 * Math.sin(t * 6.5)));
      tubes.update(frame);
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, seen: true };
      ballRef.current.active = false;
    };
    const onLeave = () => {
      const p = pointerRef.current;
      if (!p.seen) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      // rest just inside where the pointer left, fully on screen
      ballRef.current = {
        active: true,
        x: Math.min(Math.max(p.x, w * 0.12), w * 0.88),
        y: Math.min(Math.max(p.y, h * 0.16), h * 0.84),
      };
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
          installEnergyBall(tubesInstance.current);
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
        className={`cosmic-canvas ${isWebGLReady ? 'ready' : 'hidden'}`}
      />
    </div>
  );
}
