import React, { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig, useReducedMotion } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import './index.css';

import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Experience from './components/Experience';
import Projects, { MoreProjects } from './components/Projects';
import OutsideWork from './components/OutsideWork';
import Contact from './components/Contact';
import CosmicBackground from './components/CosmicBackground';
import { onIntroDone, isIntroDone } from './lib/intro';

function App() {
  const [theme, setTheme] = useState(() => (
    typeof document !== 'undefined' ? document.documentElement.dataset.theme || 'dark' : 'dark'
  ));
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      document.documentElement.style.scrollBehavior = 'auto';
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
      anchors: true,
    });
    window.__lenis = lenis;
    // hold the page still under the preloader
    if (!isIntroDone()) lenis.stop();
    const offIntro = onIntroDone(() => lenis.start());

    let rafId = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    });
    const onVisibilityChange = () => {
      cancelAnimationFrame(rafId);
      if (!document.hidden) {
        rafId = requestAnimationFrame(function raf(time) {
          lenis.raf(time);
          rafId = requestAnimationFrame(raf);
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      offIntro();
      cancelAnimationFrame(rafId);
      lenis.destroy();
      window.__lenis = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [shouldReduceMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Preloader />
      <CosmicBackground theme={theme} />
      <Navbar onThemeChange={setTheme} />

      <main id="main-content">
        {/* Proof first, then the person, then supporting detail, then the ask. */}
        <Hero />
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
