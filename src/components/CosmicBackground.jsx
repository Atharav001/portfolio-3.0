import React, { useEffect, useRef, useState, useCallback } from 'react';
import { installCursor } from '../lib/cursor';
import { markScene } from '../lib/intro';
import { palette } from '../lib/palettes';
import { fitResolution } from '../lib/quality';
import './CosmicBackground.css';

// Per-theme rendering: softly lit ribbons on ink, satin ribbons on paper.
// Only the dark cursor receives bloom. The hero has its own renderer.
const LOOK = {
  dark: { metalness: 1, roughness: 0.25, intensity: 200, bloom: true, lerp: .5, noise: .05 },
  light: { metalness: 0.3, roughness: 0.35, intensity: 380, bloom: false, lerp: .66, noise: .04 },
};

// The reference uses the bundled bloom defaults. Light bypasses that pass.
function randomColors(count) {
  return Array.from({ length: count }, () =>
    '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'));
}

// Switch between the bloom pass (dark) and a direct, transparent render
// (light), and set the tube material to match.
function applyLook(inst, theme) {
  const look = LOOK[theme === 'light' ? 'light' : 'dark'];
  const three = inst?.three;
  if (!three) return;
  const render = look.bloom && inst.bloomRender
    ? inst.bloomRender
    : () => three.renderer.render(three.scene, three.camera);
  // Draw one clear frame when the trail disappears, then skip fullscreen bloom.
  let cleared = false;
  three.render = (...args) => {
    if (inst.trailHidden && cleared) return;
    render.apply(three, args);
    cleared = inst.trailHidden;
  };
  inst.cursorLook = look;
  inst.tubes.options.lerp = look.lerp;
  inst.tubes.options.noise = look.noise;
  inst.tubes?.tubes?.forEach((tube) => {
    if (!tube.material) return;
    tube.material.metalness = look.metalness;
    tube.material.roughness = look.roughness;
  });
  inst.tubes?.setLightsIntensity?.(look.intensity);
}

export default function CosmicBackground({ theme = 'dark' }) {
  const canvasRef = useRef(null);
  const tubesInstance = useRef(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const colors = useRef({ light: palette(0, 'light'), dark: palette(0, 'dark') });
  const lightIndex = useRef(0);
  const themeRef = useRef(theme);

  // Native highlights follow wrapped lines, sticky headings and font changes
  // without measuring text on every pointer move or scroll.
  useEffect(() => {
    if (!isWebGLReady || !window.CSS?.highlights) return;
    const ink = new Highlight();
    const blocks = document.querySelectorAll(
      '.section-head, .builds-head, .about, .experience-body, .outside-work-copy, .contact, .hero-meta'
    );
    for (const block of blocks) {
      const range = document.createRange();
      range.selectNodeContents(block);
      ink.add(range);
    }
    CSS.highlights.set('cursor-ink', ink);
    return () => { CSS.highlights.delete('cursor-ink'); };
  }, [isWebGLReady]);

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

      try {
        // Touch screens draw with WebGL2. WebGPU is still patchy on phones (on
        // some it runs but shows nothing), and the engine falls back to WebGL2
        // by itself when it can't find WebGPU.
        if (window.matchMedia('(pointer: coarse)').matches && 'gpu' in navigator) {
          try { Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }); } catch { /* keep WebGPU */ }
        }
        const module = await import('../vendor/tubes/tubes1.js');
        const initTubes = module.default || module.initTubes;

        if (typeof initTubes === 'function' && canvasRef.current && !isCancelled) {
          const activePalette = colors.current[themeRef.current];

          tubesInstance.current = initTubes(canvasRef.current, {
            tubes: {
              colors: activePalette.tubes,
              lights: {
                intensity: LOOK[themeRef.current === 'light' ? 'light' : 'dark'].intensity,
                colors: activePalette.lights,
              },
            },
          });
          const inst = tubesInstance.current;
          inst.bloomRender = inst.three.render;
          // WebGPU desktops need four samples. Touch devices use WebGL2.
          inst.three.renderer.samples = window.matchMedia('(pointer: coarse)').matches ? 2 : 4;
          inst.stopCursor = installCursor(inst);
          // the screen's own resolution, lowered if the device can't keep up
          const pace = fitResolution(inst.three);
          const draw = inst.three.onBeforeRender;
          inst.three.onBeforeRender = (frame) => { draw(frame); pace(frame.delta); };
          applyLook(inst, themeRef.current);
          setIsWebGLReady(true);
          markScene('static');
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

    const activePalette = colors.current[theme];

    if (typeof tubesInstance.current.tubes.setColors === 'function') {
      tubesInstance.current.tubes.setColors(activePalette.tubes);
    }
    if (typeof tubesInstance.current.tubes.setLightsColors === 'function') {
      tubesInstance.current.tubes.setLightsColors(activePalette.lights);
    }
    applyLook(tubesInstance.current, theme);
  }, [theme]);

  // Cycle palette function with in-place color update at current cursor position
  const cycleNextPalette = useCallback(() => {
    const theme = themeRef.current;
    const nextPalette = theme === 'light'
      ? palette(++lightIndex.current, 'light')
      : { tubes: randomColors(3), lights: randomColors(4) };
    colors.current[theme] = nextPalette;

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
    <div className="cosmic-background-wrapper" aria-hidden="true" />
    <div className="cursor-layer" aria-hidden="true">
      {/* Interactive WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`cosmic-canvas ${isWebGLReady ? 'ready' : 'hidden'}`}
      />
    </div>
    </>
  );
}
