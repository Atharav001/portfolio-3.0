import React, { useEffect, useRef } from 'react';

/*
 * Cursor spotlight on a faint dot grid (a common "luminous grid" pattern):
 * a fixed layer behind all content shows a dot grid only inside a soft
 * circle around the pointer. When the pointer rests for a moment the circle
 * slowly "breathes"; it fades out when the pointer leaves the window.
 * Desktop with a fine pointer only. Position is written to this element's
 * own CSS variables once per frame, so the rest of the page isn't restyled.
 */
const REST_AFTER_MS = 1200;

export default function CursorGrid() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;

    let frame = 0;
    let restTimer = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      el.style.setProperty('--cx', `${x}px`);
      el.style.setProperty('--cy', `${y}px`);
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      el.classList.add('is-active');
      el.classList.remove('is-resting');
      clearTimeout(restTimer);
      restTimer = setTimeout(() => el.classList.add('is-resting'), REST_AFTER_MS);
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      clearTimeout(restTimer);
      el.classList.remove('is-active', 'is-resting');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(restTimer);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <div ref={ref} className="cursor-grid" aria-hidden="true" />;
}
