import { useEffect } from 'react';

/*
 * One shared pointer listener for cursor-following light effects.
 *
 * Any element with a `data-glow` attribute receives, while the pointer is
 * over it:
 *   --mx, --my   pointer position relative to the element (px)
 *   --glow       1 while hovered, 0 otherwise (CSS fades it)
 * CSS does the drawing (see .glow-surface in index.css), so effects are
 * paint-only and never move layout. Only runs on devices with a fine,
 * hovering pointer.
 */
export default function usePointerGlow() {
  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!canHover.matches) return undefined;

    let frame = 0;
    let pending = null;
    let active = null;

    const apply = () => {
      frame = 0;
      if (!pending) return;
      const { target, x, y } = pending;
      const el = target instanceof Element ? target.closest('[data-glow]') : null;
      if (active && active !== el) active.style.setProperty('--glow', '0');
      active = el;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${x - rect.left}px`);
      el.style.setProperty('--my', `${y - rect.top}px`);
      el.style.setProperty('--glow', '1');
    };

    const onMove = (e) => {
      pending = { target: e.target, x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (active) active.style.setProperty('--glow', '0');
      active = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);
}
