import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { markIntroDone } from '../lib/intro';
import './Preloader.css';

/*
 * A short preloader: the name rises in, a counter and a hairline run to 100
 * while fonts load (at least 0.9 s, at most ~2.2 s), then the panel lifts
 * away and the hero plays its entrance underneath. Shown once per session;
 * skipped entirely with reduced motion.
 */
const NAME = 'Atharav Narang';
const MIN_MS = 900;
const MAX_MS = 2200;
const EASE = [0.16, 1, 0.3, 1];

const shouldShow = () => {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return !sessionStorage.getItem('intro-seen');
  } catch {
    return true;
  }
};

export default function Preloader() {
  const [show] = useState(shouldShow);
  const [phase, setPhase] = useState('count'); // count → exit → gone
  const countRef = useRef(null);
  const lineRef = useRef(null);

  useEffect(() => {
    if (!show) { markIntroDone(); return undefined; }
    document.documentElement.classList.add('is-loading');
    try { sessionStorage.setItem('intro-seen', '1'); } catch { /* storage blocked */ }

    const start = performance.now();
    let fontsReady = false;
    document.fonts?.ready.then(() => { fontsReady = true; });
    let raf = 0;
    let shown = 0;
    let last = start;
    const tick = (now) => {
      const t = now - start;
      const dt = Math.max(0, now - last);
      last = now;
      // run toward 100 over MIN_MS; hold at 90 until fonts are in (or MAX_MS)
      const goal = (fontsReady || t > MAX_MS) ? 100 : Math.min(90, (t / MIN_MS) * 90);
      // eased by elapsed time, not per frame, so slow devices finish on time too
      shown += (Math.max(goal, shown) - shown) * (1 - Math.exp(-dt / 110));
      if (goal === 100 && 100 - shown < 0.6) shown = 100;
      if (countRef.current) countRef.current.textContent = String(Math.round(shown)).padStart(3, '0');
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${shown / 100})`;
      if (shown >= 100 && t >= MIN_MS) { setPhase('exit'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // Hard stop: the page is never held back longer than this, however few
    // frames the device manages to draw.
    const cap = setTimeout(() => {
      cancelAnimationFrame(raf);
      setPhase((p) => (p === 'count' ? 'exit' : p));
    }, MAX_MS);
    return () => { cancelAnimationFrame(raf); clearTimeout(cap); };
  }, [show]);

  useEffect(() => {
    if (phase !== 'exit') return undefined;
    // the hero starts as the panel begins to lift, so they overlap
    const t = setTimeout(markIntroDone, 380);
    return () => clearTimeout(t);
  }, [phase]);

  if (!show || phase === 'gone') return null;

  return (
    <motion.div
      className="preloader"
      aria-hidden="true"
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      animate={phase === 'exit' ? { clipPath: 'inset(0% 0% 100% 0%)' } : { clipPath: 'inset(0% 0% 0% 0%)' }}
      transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1], delay: phase === 'exit' ? 0.25 : 0 }}
      onAnimationComplete={() => { if (phase === 'exit') setPhase('gone'); }}
    >
      <div className="preloader-inner">
        <p className="preloader-name t-title">
          {NAME.split(' ').map((word, w) => (
            <span className="preloader-word" key={word}>
              {[...word].map((ch, i) => (
                <span className="preloader-mask" key={i}>
                  <motion.span
                    className="preloader-char"
                    initial={{ y: '110%' }}
                    animate={{ y: phase === 'exit' ? '-110%' : '0%' }}
                    transition={phase === 'exit'
                      ? { duration: 0.5, ease: [0.7, 0, 0.84, 0], delay: (w * 7 + i) * 0.012 }
                      : { duration: 0.9, ease: EASE, delay: 0.08 + (w * 7 + i) * 0.03 }}
                  >
                    {ch}
                  </motion.span>
                </span>
              ))}
            </span>
          ))}
        </p>
        <div className="preloader-foot t-small">
          <span>Portfolio · 2026</span>
          <span className="preloader-count" ref={countRef}>000</span>
        </div>
        <span className="preloader-line" aria-hidden="true"><i ref={lineRef} /></span>
      </div>
    </motion.div>
  );
}
