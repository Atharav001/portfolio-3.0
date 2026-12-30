import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun, Snowflake, ArrowUpRight } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import { useIntroDone } from '../lib/intro';
import './Navbar.css';

/*
 * The header frosts over after scrolling, hides on scroll down and
 * returns on scroll up. On small screens the links open in a full-screen menu.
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
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 20, behavior: 'auto' });
  }
};

const snowPreview = typeof window !== 'undefined' && window.location.pathname.startsWith('/weather/snow');
const rainPreview = typeof window !== 'undefined' && window.location.pathname.startsWith('/weather/rain');

function initialSnow() {
  if (typeof window === 'undefined' || rainPreview) return false;
  if (snowPreview) return true;
  try { return localStorage.getItem('portfolio.snow') === 'on'; }
  catch { return false; }
}

const Navbar = ({ onThemeChange }) => {
  const ready = useIntroDone();
  const [active, setActive] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' ? document.documentElement.dataset.theme || 'dark' : 'dark'));
  const [snow, setSnow] = useState(initialSnow);
  useEffect(() => {
    let cancelled = false;
    const root = document.documentElement;
    root.toggleAttribute('data-snow', snow);
    window.dispatchEvent(new Event('portfolio-snow'));
    if (snow) {
      import('../../weather/snow/snow.js').catch((error) => {
        if (!cancelled) {
          console.error('Snowfall could not load', error);
          setSnow(false);
        }
      });
    }
    return () => { cancelled = true; };
  }, [snow]);

  function toggleSnow() {
    if (!snowPreview) {
      try { localStorage.setItem('portfolio.snow', snow ? 'off' : 'on'); }
      catch { /* The control works even without browser storage. */ }
    }
    setSnow(!snow);
  }

  const menuRef = useRef(null);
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
        { duration: 420, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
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
    if (menuOpen) setTimeout(() => scrollToId(id), 175);
    else scrollToId(id);
  };

  const headerClass = [
    'site-header',
    scrolled || menuOpen ? 'is-scrolled' : '',
    hidden && !menuOpen ? 'is-hidden' : '',
    menuOpen ? 'is-menu-open' : '',
  ].filter(Boolean).join(' ');

  return (
    <header className={headerClass} onFocusCapture={() => setHidden(false)}>
      <motion.div
        className="site-header-inner"
        initial={ready ? false : { opacity: 0, y: -12 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.36, ease: EASE }}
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
          {!rainPreview && (
            <button type="button" className="theme-switch snow-switch"
              aria-label="Snowfall" aria-pressed={snow} onClick={toggleSnow}
              title={snow ? 'Turn off snowfall' : 'Turn on snowfall'}>
              <Snowflake size={17} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="theme-switch"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'light'}
          >
            <AnimatePresence initial={false}>
              <motion.span
                key={theme}
                className="theme-switch-glyph"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 60, opacity: 0 }}
                transition={{ duration: 0.26, ease: EASE }}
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
            transition={{ duration: 0.34, ease: [0.5, 0, 0.24, 1] }}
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
                    exit={{ y: '105%', transition: { duration: 0.18, ease: [0.7, 0, 0.84, 0] } }}
                    transition={{ duration: 0.34, ease: EASE, delay: 0.08 + i * 0.025 }}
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
              animate={{ opacity: 1, transition: { delay: 0.2, duration: 0.25 } }}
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
