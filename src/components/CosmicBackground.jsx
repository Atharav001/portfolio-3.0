import React, { useEffect, useRef, useState, useCallback } from 'react';
import { installCursor } from '../lib/cursor';
import { installHeroSignal, preloadRing } from '../lib/heroSignal';
import { markScene } from '../lib/intro';
import { palette } from '../lib/palettes';
import { fitResolution } from '../lib/quality';
import './CosmicBackground.css';

// Per-theme rendering: softly lit ribbons on ink, satin ribbons on paper.
// Dark is kept dim on purpose: bloom adds light on top of the metal's own
// highlights, so a strong bloom or strong lights burn the knot to white.
const LOOK = {
  dark: { metalness: 0.85, roughness: 0.45, intensity: 65, bloom: true },
  light: { metalness: 0.3, roughness: 0.35, intensity: 380, bloom: false },
};

// Bloom (dark theme only): a faint halo, not a flare (library default 1.5).
const BLOOM = { strength: 0.14, radius: 0.22, threshold: 0.36 };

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
    // Static backdrop only for reduced motion, Data Saver and low-memory
    // devices. Phones and tablets get the 3D scene too: the WebGL chunk is
    // ~190 KB gzipped plus GPU work, which modern phones handle fine.
    const conn = navigator.connection;
    const lowEnd = Boolean(conn?.saveData) || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2);
    const useStaticBackground = lowEnd || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (useStaticBackground) { markScene('static'); return; }

    let isCancelled = false;

    const initTubesEffect = async () => {
      if (!canvasRef.current) return;
      let hasSignal = false;

      try {
        // Touch screens draw with WebGL2. WebGPU is still patchy on phones (on
        // some it runs but shows nothing), and the engine falls back to WebGL2
        // by itself when it can't find WebGPU.
        if (window.matchMedia('(pointer: coarse)').matches && 'gpu' in navigator) {
          try { Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }); } catch { /* keep WebGPU */ }
        }
        preloadRing().catch(() => {}); // the scene handles missing designs
        const module = await import('../vendor/tubes/tubes1.js');
        const initTubes = module.default || module.initTubes;

        if (typeof initTubes === 'function' && canvasRef.current && !isCancelled) {
          const activePalette = palette(colorIndexRef.current, themeRef.current);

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
          // WebGPU desktops need four samples. Touch devices use WebGL2.
          inst.three.renderer.samples = window.matchMedia('(pointer: coarse)').matches ? 2 : 4;
          inst.stopCursor = installCursor(inst);
          hasSignal = attachSignal(inst, themeRef.current, activePalette.tubes);
          // the screen's own resolution, lowered if the device can't keep up
          const pace = fitResolution(inst.three);
          const draw = inst.three.onBeforeRender;
          inst.three.onBeforeRender = (frame) => { draw(frame); pace(frame.delta); };
          applyLook(inst, themeRef.current);
          setIsWebGLReady(true);
          if (hasSignal) inst.signal.ready.then(() => { if (!isCancelled) markScene('webgl'); });
          else markScene('static');
        }
      } catch (err) {
        if (isCancelled) return;
        console.warn('CosmicBackground WebGL fallback active:', err);
        setIsWebGLReady(false);
        markScene('static');
      }
    };

    initTubesEffect();

    return () => {
      isCancelled = true;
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

    const activePalette = palette(colorIndexRef.current, theme);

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
    colorIndexRef.current += 1;
    const nextPalette = palette(colorIndexRef.current, themeRef.current);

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
