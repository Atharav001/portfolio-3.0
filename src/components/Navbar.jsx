import React, { useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun, X, ArrowUpRight, FileText } from 'lucide-react';
import LiveLocationClock from './LiveLocationClock';
import LiquidGlassFilter from './LiquidGlass';
import './Navbar.css';
import { useModalFocus } from '../hooks/useModalFocus';

const paintShape = (x, y, radius, phase = 0) => `polygon(${Array.from({ length: 64 }, (_, index) => {
  const angle = (index / 64) * Math.PI * 2;
  const edge = 1 + .1 * Math.sin(angle * 5 + phase) + .04 * Math.cos(angle * 9 - phase * 1.3)
    + .02 * Math.sin(angle * 15 + phase * .6);
  return `${x + Math.cos(angle) * radius * edge}px ${y + Math.sin(angle) * radius * edge}px`;
}).join(',')})`;

// Navigation items in page order. "Home" is the logo on desktop and a list
// item in the mobile menu. Work points at #projects so old links still work.
const NAV_ITEMS = [
  { label: 'Home', id: 'home', desktop: false },
  { label: 'Work', id: 'projects', desktop: true },
  { label: 'About', id: 'about', desktop: true },
  { label: 'Experience', id: 'experience', desktop: true },
  { label: 'Contact', id: 'contact', desktop: true },
];

// Page sections in order → the nav item that should be active.
const SPY_SECTIONS = [
  { id: 'projects', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'more-projects', label: 'Work' },
  { id: 'outside-work', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

const Navbar = ({ onThemeChange }) => {
  const [activeTab, setActiveTab] = useState('Home');
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const [hoveredLink, setHoveredLink] = useState(null);
  // Reading progress shown as a hairline inside the capsule
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  const [theme, setTheme] = useState(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.dataset.theme || 'dark';
    }
    return 'dark';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const capsuleRef = useRef(null);
  const [menuOrigin, setMenuOrigin] = useState({ x: 0, y: 0, r: 2000, reduce: false });
  const themeSwitchingRef = useRef(false);
  useModalFocus(mobileMenuRef, isMobileMenuOpen, () => setIsMobileMenuOpen(false));

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = (e) => {
      if (!localStorage.getItem('theme')) {
        const next = e.matches ? 'light' : 'dark';
        document.documentElement.classList.toggle('light-theme', next === 'light');
        document.documentElement.dataset.theme = next;
        setTheme(next);
        if (onThemeChange) onThemeChange(next);
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [onThemeChange]);

  const toggleTheme = (event) => {
    if (themeSwitchingRef.current) return;
    const toggleButton = event.currentTarget;
    const next = theme === 'dark' ? 'light' : 'dark';
    const applyTheme = () => {
      document.documentElement.classList.toggle('light-theme', next === 'light');
      document.documentElement.dataset.theme = next;
      localStorage.setItem('theme', next);
      flushSync(() => {
        setTheme(next);
        onThemeChange?.(next);
      });
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      applyTheme();
      return;
    }

    themeSwitchingRef.current = true;
    const button = toggleButton.getBoundingClientRect();
    const x = button.left + button.width / 2;
    const y = button.top + button.height / 2;
    const endRadius = 1.5 * Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    toggleButton.classList.add('theme-toggle-spinning');
    const finish = () => {
      toggleButton.classList.remove('theme-toggle-spinning');
      document.documentElement.style.removeProperty('--theme-origin-x');
      document.documentElement.style.removeProperty('--theme-origin-y');
      themeSwitchingRef.current = false;
    };

    const runTransition = async () => {
      if (!document.startViewTransition) {
        applyTheme();
        finish();
        return;
      }

      document.documentElement.style.setProperty('--theme-origin-x', `${x}px`);
      document.documentElement.style.setProperty('--theme-origin-y', `${y}px`);
      try {
        const transition = document.startViewTransition(applyTheme);
        await transition.ready;
        await document.documentElement.animate(
          [
            { clipPath: paintShape(x, y, 1), offset: 0 },
            { clipPath: paintShape(x, y, endRadius * .18, .5), offset: .18 },
            { clipPath: paintShape(x, y, endRadius * .58, 1.1), offset: .58 },
            { clipPath: paintShape(x, y, endRadius, 1.7), offset: 1 },
          ],
          { duration: 900, easing: 'cubic-bezier(.25,.05,.25,1)', fill: 'both', pseudoElement: '::view-transition-new(root)' }
        ).finished;
        await transition.finished;
      } catch {
        if (document.documentElement.dataset.theme !== next) applyTheme();
      } finally {
        finish();
      }
    };
    runTransition();
  };

  useEffect(() => {
    // Reading-line scroll-spy: the active item is the last tracked section
    // whose top has passed 35% of the viewport. Sections without a nav item
    // (more-projects, outside-work) map to the item they belong under.
    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 25);
      // Hide on scroll down, reveal on any scroll up. Small thresholds stop
      // tiny trackpad movements from toggling it; always shown near the top.
      const delta = y - lastY;
      if (y < 160) setNavHidden(false);
      else if (delta > 6) setNavHidden(true);
      else if (delta < -4) setNavHidden(false);
      lastY = y;
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        setActiveTab('Contact');
        return;
      }
      const line = window.innerHeight * 0.35;
      let current = 'Home';
      for (const { id, label } of SPY_SECTIONS) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = label;
      }
      setActiveTab(current);
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();

    const lenis = window.__lenis;
    if (lenis) {
      lenis.on('scroll', handleScroll);
    } else {
      window.addEventListener('scroll', handleScroll);
    }

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (lenis) {
        lenis.off('scroll', handleScroll);
      } else {
        window.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  // Lock scroll when mobile menu is open
  useEffect(() => {
    const lenis = window.__lenis;
    if (isMobileMenuOpen) {
      if (lenis) lenis.stop();
      document.body.style.overflow = 'hidden';
    } else {
      if (lenis) lenis.start();
      document.body.style.overflow = '';
    }
    return () => {
      if (lenis) lenis.start();
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const scrollToSection = (e, link) => {
    e.preventDefault();
    setActiveTab(link);
    setIsMobileMenuOpen(false);
    const targetId = NAV_ITEMS.find((item) => item.label === link)?.id || 'home';
    const element = document.getElementById(targetId);
    if (element) {
      const lenis = window.__lenis;
      if (lenis) {
        lenis.scrollTo(`#${targetId}`, { offset: -40 });
      } else {
        window.scrollTo({
          top: element.getBoundingClientRect().top + window.scrollY - 70,
          behavior: 'smooth',
        });
      }
    }
  };

  const handleResumeClick = () => {
    setIsMobileMenuOpen(false);
  };

  // Menu opens as a circle growing out of the hamburger button and closes
  // back into it (clip-path, GPU-friendly). Links stagger in after it.
  const drawerVariants = {
    closed: (o) => ({
      clipPath: `circle(0px at ${o.x}px ${o.y}px)`,
      transition: { duration: o.reduce ? 0 : 0.45, ease: [0.65, 0, 0.35, 1] },
    }),
    open: (o) => ({
      clipPath: `circle(${o.r}px at ${o.x}px ${o.y}px)`,
      transition: {
        duration: o.reduce ? 0 : 0.65,
        ease: [0.16, 1, 0.3, 1],
        staggerChildren: o.reduce ? 0 : 0.05,
        delayChildren: o.reduce ? 0 : 0.18,
      },
    }),
  };

  const linkItemVariants = {
    closed: {
      opacity: 0,
      x: -20,
      filter: 'blur(4px)',
      transition: { duration: 0.2 },
    },
    open: {
      opacity: 1,
      x: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        stiffness: 350,
        damping: 25,
      },
    },
  };

  return (
    <header
      className={`navbar-container${navHidden && !isMobileMenuOpen ? ' is-hidden' : ''}`}
      onFocusCapture={() => setNavHidden(false)}
    >
      
      <motion.div
        className="navbar-animator"
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <LiquidGlassFilter targetRef={capsuleRef} id="nav-liquid-glass" />
        <div ref={capsuleRef} className={`navbar-capsule ${scrolled ? 'scrolled' : ''}`}>
          <motion.span className="navbar-progress" style={{ scaleX: progress }} aria-hidden="true" />
          {/* Logo / Brand */}
          <div className="navbar-brand-section">
            <a href="#home" className="navbar-logo interactive-tag" onClick={(e) => scrollToSection(e, 'Home')}>
              <span className="logo-full">Atharav Narang</span>
              <span className="logo-short">Atharav</span>
            </a>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            className="navbar-links-section"
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredLink(null)}
          >
            {NAV_ITEMS.filter((item) => item.desktop).map(({ label: link, id }) => (
              <a
                key={link}
                href={`#${id}`}
                className={`nav-link interactive-tag ${activeTab === link ? 'active' : ''}`}
                onClick={(e) => scrollToSection(e, link)}
                onMouseEnter={() => setHoveredLink(link)}
              >
                {link}
                {/* Hover pill glides between links (shared layoutId) */}
                {hoveredLink === link && (
                  <motion.span
                    className="nav-hover-pill"
                    layoutId="navHoverPill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                {activeTab === link && (
                  <motion.div
                    className="nav-active-pill"
                    layoutId="activeNavIndicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </a>
            ))}
          </nav>

          {/* Actions: Live Clock, Theme Toggle & Mobile Menu Button */}
          <div className="navbar-actions-section">
            <div className="clock-wrapper-desktop">
              <LiveLocationClock locationLabel="BLR, IN" />
            </div>

            {/* Target for custom cursor docking on leave */}
            <div id="cursor-dock" className="cursor-dock" aria-hidden="true" />

            <button
              className="theme-toggle-btn interactive-tag"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'light'}
            >
              <span className="theme-toggle-icon" aria-hidden="true">
                {/* Sun and moon swap with a rotate + scale morph */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    className="theme-toggle-glyph"
                    initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            {/* Mobile Hamburger Button */}
            <button
              className="mobile-menu-btn interactive-tag"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const x = r.left + r.width / 2;
                const y = r.top + r.height / 2;
                // radius that reaches the farthest corner of the screen
                const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
                const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                setMenuOrigin({ x, y, r: Math.ceil(radius) + 8, reduce });
                setIsMobileMenuOpen(!isMobileMenuOpen);
              }}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu-nav"
            >
              <div className={`burger-icon ${isMobileMenuOpen ? 'open' : ''}`}>
                <span />
                <span />
                <span />
              </div>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Overhauled Mobile Drawer Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-menu-nav"
            className="mobile-menu-overlay"
            ref={mobileMenuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            variants={drawerVariants}
            custom={menuOrigin}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsMobileMenuOpen(false);
              }
            }}
          >
            <div className="mobile-menu-container">
              {/* Top Header Row with Brand & Dedicated Animated Close Button */}
              <div className="mobile-menu-header">
                <div className="mobile-brand">
                  <span className="mobile-brand-title">ATHARAV NARANG</span>
                </div>
                <button
                  className="mobile-close-btn interactive-tag"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Live Location / Status Clock Row */}
              <div className="mobile-clock-row">
                <LiveLocationClock locationLabel="MANIPAL / BLR, IN" />
              </div>

              {/* Numbered Staggered Navigation Links */}
              <nav className="mobile-nav-links" aria-label="Mobile Navigation">
                {NAV_ITEMS.map(({ label: link, id }, index) => {
                  const isActive = activeTab === link;
                  return (
                    <motion.a
                      key={link}
                      href={`#${id}`}
                      className={`mobile-nav-link ${isActive ? 'active' : ''}`}
                      onClick={(e) => scrollToSection(e, link)}
                      variants={linkItemVariants}
                    >
                      <div className="mobile-nav-link-left">
                        <span className="mobile-nav-num">0{index + 1}</span>
                        <span className="mobile-nav-text">{link}</span>
                      </div>
                      <div className="mobile-nav-link-right">
                        {isActive && <span className="mobile-active-dot" />}
                        <ArrowUpRight size={18} className="mobile-nav-arrow" />
                      </div>
                    </motion.a>
                  );
                })}
              </nav>

              {/* Quick Action Footer */}
              <motion.div className="mobile-drawer-footer" variants={linkItemVariants}>
                <div className="mobile-footer-title">QUICK ACTIONS</div>
                <div className="mobile-quick-actions">
                  <a
                    href="/Atharav Narang.pdf"
                    className="mobile-quick-btn mobile-resume-btn"
                    onClick={handleResumeClick}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={15} />
                    <span>Resume</span>
                  </a>
                  <a
                    href="https://github.com/Atharav001"
                    target="_blank"
                    rel="noreferrer"
                    className="mobile-quick-btn"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    <span>GitHub</span>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/atharav-narang-132b74273/"
                    target="_blank"
                    rel="noreferrer"
                    className="mobile-quick-btn"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                    </svg>
                    <span>LinkedIn</span>
                  </a>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
