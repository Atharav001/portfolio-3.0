import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun, ArrowUpRight } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import { useIntroDone } from '../lib/intro';
import LiquidGlassFilter from './LiquidGlass';
import './Navbar.css';

/*
 * Site header: one full-width glass bar. The name sits on the left, the
 * sections and the theme switch on the right. Over the hero it is a thin,
 * almost invisible sheet of wet glass (light blur, a little refraction at
 * its lower edge); once the page scrolls it frosts over with a hairline; it tucks away while
 * scrolling down and returns on any scroll up. On small screens the links
 * move into a full-screen menu.
 */
const NAV_ITEMS = [
  { label: 'Work', id: 'projects' },
  { label: 'About', id: 'about' },
  { label: 'Experience', id: 'experience' },
  { label: 'Contact', id: 'contact' },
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

const SOCIAL = [
  { label: 'Resume', href: '/Atharav Narang.pdf' },
  { label: 'GitHub', href: 'https://github.com/Atharav001' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/atharav-narang-132b74273/' },
];

const EASE = [0.16, 1, 0.3, 1];

const scrollToId = (id) => {
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(id === 'home' ? 0 : `#${id}`, { offset: id === 'home' ? 0 : -20 });
  else {
    const el = document.getElementById(id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 20, behavior: 'smooth' });
  }
};

const Navbar = ({ onThemeChange }) => {
  const ready = useIntroDone();
  const [active, setActive] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' ? document.documentElement.dataset.theme || 'dark' : 'dark'));
  const menuRef = useRef(null);
  const headerRef = useRef(null);
  const switchingRef = useRef(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 32, restDelta: 0.001 });
  useModalFocus(menuRef, menuOpen, () => setMenuOpen(false));

  // Follow the OS theme until the visitor picks one.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = (e) => {
      if (localStorage.getItem('theme')) return;
      const next = e.matches ? 'light' : 'dark';
      document.documentElement.classList.toggle('light-theme', next === 'light');
      document.documentElement.dataset.theme = next;
      setTheme(next);
      onThemeChange?.(next);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [onThemeChange]);

  const toggleTheme = (event) => {
    if (switchingRef.current) return;
    const next = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.classList.toggle('light-theme', next === 'light');
      document.documentElement.dataset.theme = next;
      localStorage.setItem('theme', next);
      const meta = document.getElementById('theme-color-meta');
      if (meta) meta.content = next === 'light' ? '#efeae0' : '#0d0e12';
      flushSync(() => { setTheme(next); onThemeChange?.(next); });
    };
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    // The new theme opens as a circle from the switch.
    switchingRef.current = true;
    const r = event.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.style.setProperty('--theme-origin-x', `${x}px`);
    root.style.setProperty('--theme-origin-y', `${y}px`);
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      ).finished)
      .catch(() => {})
      .finally(() => {
        root.style.removeProperty('--theme-origin-x');
        root.style.removeProperty('--theme-origin-y');
        switchingRef.current = false;
      });
  };

  // Scroll state: frosted after the top, hide on scroll down, scroll-spy.
  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const delta = y - lastY;
      if (y < 200) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -4) setHidden(false);
      lastY = y;
      const doc = document.documentElement;
      if (innerHeight + y >= doc.scrollHeight - 4) { setActive('Contact'); return; }
      const line = innerHeight * 0.35;
      let current = null;
      for (const { id, label } of SPY_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = label;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Lock the page while the menu is open.
  useEffect(() => {
    const lenis = window.__lenis;
    if (menuOpen) { lenis?.stop(); document.body.style.overflow = 'hidden'; }
    else { lenis?.start(); document.body.style.overflow = ''; }
    return () => { lenis?.start(); document.body.style.overflow = ''; };
  }, [menuOpen]);

  const go = (e, id) => {
    e.preventDefault();
    setMenuOpen(false);
    // let the menu close before scrolling
    if (menuOpen) setTimeout(() => scrollToId(id), 350);
    else scrollToId(id);
  };

  const headerClass = [
    'site-header',
    scrolled || menuOpen ? 'is-scrolled' : '',
    hidden && !menuOpen ? 'is-hidden' : '',
    menuOpen ? 'is-menu-open' : '',
  ].filter(Boolean).join(' ');

  return (
    <header ref={headerRef} className={headerClass} onFocusCapture={() => setHidden(false)}>
      {/* Refraction for the glass bar (Chromium only; others get plain blur) */}
      <LiquidGlassFilter targetRef={headerRef} id="header-liquid-glass" />
      <motion.div
        className="site-header-inner"
        initial={{ opacity: 0, y: -12 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.5 }}
      >
        <a href="#home" className="site-brand" onClick={(e) => go(e, 'home')} aria-label="Atharav Narang — back to top">
          Atharav Narang
        </a>

        <nav className="site-nav" aria-label="Primary">
          {NAV_ITEMS.map(({ label, id }) => (
            <a
              key={label}
              href={`#${id}`}
              className={`site-nav-link${active === label ? ' is-active' : ''}`}
              aria-current={active === label ? 'true' : undefined}
              onClick={(e) => go(e, id)}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="site-actions">
          <button
            type="button"
            className="theme-switch"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'light'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                className="theme-switch-glyph"
                initial={{ rotate: -60, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 60, opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </motion.span>
            </AnimatePresence>
          </button>

          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
          >
            <span className="menu-toggle-label">{menuOpen ? 'Close' : 'Menu'}</span>
            <span className={`menu-toggle-icon${menuOpen ? ' is-open' : ''}`} aria-hidden="true"><i /><i /></span>
          </button>
        </div>

        <motion.span className="site-progress" style={{ scaleX: progress }} aria-hidden="true" />
      </motion.div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="site-menu"
            ref={menuRef}
            className="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            tabIndex={-1}
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav className="site-menu-links" aria-label="Sections">
              {[{ label: 'Home', id: 'home' }, ...NAV_ITEMS].map(({ label, id }, i) => (
                <span className="site-menu-mask" key={label}>
                  <motion.a
                    href={`#${id}`}
                    className={`site-menu-link t-title${active === label ? ' is-active' : ''}`}
                    onClick={(e) => go(e, id)}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '105%', transition: { duration: 0.3, ease: [0.7, 0, 0.84, 0] } }}
                    transition={{ duration: 0.7, ease: EASE, delay: 0.18 + i * 0.05 }}
                  >
                    <span>{label}</span>
                    <span className="site-menu-index t-small" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  </motion.a>
                </span>
              ))}
            </nav>
            <motion.div
              className="site-menu-foot t-small"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.45, duration: 0.5 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              <p className="site-menu-status"><i aria-hidden="true" /> Open to SWE and AI internships · Bengaluru</p>
              {SOCIAL.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
