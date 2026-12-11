import React, { useEffect, useRef, useState, useCallback } from 'react';
import { installCursor } from '../lib/cursor';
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
          inst.stopCursor = installCursor(inst);
          hasSignal = attachSignal(inst, themeRef.current, activePalette.tubes);
          applyLook(inst, themeRef.current);
          setIsWebGLReady(true);
          if (hasSignal) inst.signal.ready.then(() => markScene('webgl'));
          else markScene('static');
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
          tubesInstance.current.stopCursor?.();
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
