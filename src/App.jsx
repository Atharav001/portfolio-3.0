import React, { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import './index.css';

// Components
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Experience from './components/Experience';
import Projects, { MoreProjects } from './components/Projects';
import OutsideWork from './components/OutsideWork';
import Contact from './components/Contact';
import CosmicBackground from './components/CosmicBackground';
import GrainOverlay from './components/GrainOverlay';
import RotatingWindmill from './components/RotatingWindmill';
import usePointerGlow from './hooks/usePointerGlow';
import CursorGrid from './components/CursorGrid';

// Reusable cinematic animated section divider with rotating windmill badge
const SectionDivider = () => (
  <div
    style={{
      maxWidth: 'var(--max-width)',
      margin: '0 auto',
      padding: '0 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      zIndex: 'var(--z-base)',
    }}
  >
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true, margin: '-40px' }}
      style={{
        flex: 1,
        originX: 1,
        height: '1px',
        background: 'linear-gradient(90deg, transparent 0%, var(--border-light) 100%)',
      }}
    />
    <div style={{ padding: '0 1rem' }}>
      <RotatingWindmill size={28} />
    </div>
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true, margin: '-40px' }}
      style={{
        flex: 1,
        originX: 0,
        height: '1px',
        background: 'linear-gradient(90deg, var(--border-light) 0%, transparent 100%)',
      }}
    />
  </div>
);

function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.dataset.theme || 'dark';
    }
    return 'dark';
  });

  const shouldReduceMotion = useReducedMotion();
  usePointerGlow();

  useEffect(() => {
    if (shouldReduceMotion) {
      document.documentElement.style.scrollBehavior = 'auto';
      return;
    }

    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      direction: 'vertical',
      gestureDirection: 'vertical',
      smooth: true,
      smoothTouch: false,
      touchMultiplier: 1.8,
      anchors: true,
    });

    window.__lenis = lenis;

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        rafId = requestAnimationFrame(raf);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      window.__lenis = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [shouldReduceMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      
      {/* Reading progress now lives inside the navbar capsule (Navbar.jsx) */}

      {/* Cosmic Procedural Rays & Aurora Background */}
      <CosmicBackground theme={theme} />
      <CursorGrid />
      <GrainOverlay />
      <Navbar activeTheme={theme} onThemeChange={setTheme} />

      <main id="main-content">
        {/* Order follows visitor attention: proof first, then the person,
            then supporting detail, then the ask. */}
        <Hero />
        <SectionDivider />
        <Projects />
        <About />
        <Experience />
        <MoreProjects />
        <OutsideWork />
        <Contact />
      </main>

      <Analytics />
    </MotionConfig>
  );
}

export default App;
