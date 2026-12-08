import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import SplitReveal from './SplitReveal';
import LiquidGlassFilter from './LiquidGlass';
import './Contact.css';

const EMAIL = 'atharavnarang05@gmail.com';

const LINKS = [
  { label: 'Resume', note: 'PDF', href: '/Atharav Narang.pdf' },
  { label: 'LinkedIn', note: 'Profile', href: 'https://www.linkedin.com/in/atharav-narang-132b74273/' },
  { label: 'GitHub', note: 'Code', href: 'https://github.com/Atharav001' },
  { label: 'X', note: 'Posts', href: 'https://x.com/Atharav3602' },
];

const EASE = [0.16, 1, 0.3, 1];
const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.8, delay, ease: EASE },
});

const Contact = () => {
  const [copied, setCopied] = useState(false);
  const resetRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => () => clearTimeout(resetRef.current), []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      clearTimeout(resetRef.current);
      resetRef.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked (e.g. insecure context): fall back to the mail app.
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const backToTop = (e) => {
    e.preventDefault();
    if (window.__lenis) window.__lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <motion.p className="contact-lead t-title" {...reveal(0)}>
        Hiring for a SWE or AI role?
      </motion.p>
      <SplitReveal
        id="contact-title"
        className="contact-title t-display"
        segments={[{ text: 'Let’s ' }, { text: 'talk.', className: 'accent-word' }]}
      />

      <motion.div className="contact-email-wrap" {...reveal(0.1)}>
        {/* The whole glass panel copies the address on click. */}
        <button
          ref={cardRef}
          type="button"
          className={`contact-email-card${copied ? ' is-copied' : ''}`}
          onClick={copyEmail}
          aria-label={copied ? `Copied ${EMAIL}` : `Copy email address ${EMAIL}`}
        >
          <span className="contact-email-label t-small">{copied ? 'Copied to clipboard' : 'Email · click to copy'}</span>
          <span className="contact-email-text">{EMAIL.replace(/@.*/, '')}<wbr />{EMAIL.replace(/^[^@]*/, '')}</span>
          <span className="contact-copy-icon" aria-hidden="true">
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </span>
        </button>
        <LiquidGlassFilter targetRef={cardRef} id="contact-liquid-glass" />
        <span className="visually-hidden" aria-live="polite">{copied ? 'Email address copied to clipboard' : ''}</span>
      </motion.div>

      <motion.ul className="contact-links" {...reveal(0.18)}>
        {LINKS.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              <span className="contact-link-label">{link.label}</span>
              <span className="contact-link-note t-small">{link.note}</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </li>
        ))}
      </motion.ul>

      <footer className="site-footer t-small">
        <span>© {new Date().getFullYear()} Atharav Narang · Bengaluru, India</span>
        <a href="#home" className="footer-top-link" onClick={backToTop}>
          Back to top <ArrowUp size={14} aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
};

export default Contact;
