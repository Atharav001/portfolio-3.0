import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Check, Copy, FileText, Mail, MapPin } from 'lucide-react';
import './Contact.css';
import SplitReveal from './SplitReveal';
import Magnetic from './Magnetic';
import RollText from './RollText';

const EMAIL = 'atharavnarang05@gmail.com';
const RESUME_URL = '/Atharav Narang.pdf';

const LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/atharav-narang-132b74273/' },
  { label: 'GitHub', href: 'https://github.com/Atharav001' },
  { label: 'X', href: 'https://x.com/Atharav3602' },
];

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
};
const ease = [0.16, 1, 0.3, 1];

const Contact = () => {
  const [copied, setCopied] = useState(false);
  const resetRef = useRef(null);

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
    <section id="contact" className="contact-section" aria-labelledby="contact-title">
      <div className="contact-container">
        <div className="section-heading-label">
          <span className="section-number-inline">06</span>
          <span className="about-label-text">Contact</span>
        </div>

        <SplitReveal
          id="contact-title"
          className="contact-huge-title"
          segments={[
            { text: 'Hiring for a SWE or AI role? ' },
            { text: "Let's talk.", className: 'contact-title-accent' },
          ]}
        />

        <div className="contact-layout">
          <motion.div className="contact-email-card" {...reveal} transition={{ duration: 0.6, ease }}>
            <a href={`mailto:${EMAIL}`} className="contact-email-cta">
              <span className="email-cta-icon-wrapper" aria-hidden="true"><Mail size={22} /></span>
              <span className="email-cta-text-wrapper">
                <span className="email-cta-label">Email me</span>
                <span className="contact-email-text"><RollText>{EMAIL}</RollText></span>
              </span>
            </a>
            <button
              type="button"
              className={`contact-copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={copyEmail}
              aria-label={copied ? 'Email address copied' : 'Copy email address'}
            >
              {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <span className="visually-hidden" aria-live="polite">{copied ? 'Email address copied to clipboard' : ''}</span>
          </motion.div>

          <motion.div className="contact-meta" {...reveal} transition={{ duration: 0.6, delay: 0.08, ease }}>
            <p className="contact-desc">
              <span className="contact-live-dot" aria-hidden="true" />
              Available now · part-time alongside university · remote, Bengaluru, Delhi, or relocating
              within India or abroad.
            </p>

            <div className="contact-buttons">
              <Magnetic>
                <a href={RESUME_URL} target="_blank" rel="noopener noreferrer" className="contact-btn contact-btn-primary">
                  <FileText size={16} aria-hidden="true" /> <RollText>Resume (PDF)</RollText>
                </a>
              </Magnetic>
              {LINKS.map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="contact-btn">
                  <RollText>{link.label}</RollText> <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
          </motion.div>
        </div>

        <footer className="footer-copyright">
          <div className="footer-left">
            <span>© {new Date().getFullYear()} Atharav Narang</span>
            <span className="footer-dot" aria-hidden="true">·</span>
            <span className="footer-location"><MapPin size={13} className="footer-pin" aria-hidden="true" /> Bengaluru, India</span>
          </div>
          <a href="#home" className="footer-top-link" onClick={backToTop}>
            Back to top <ArrowUp size={14} aria-hidden="true" />
          </a>
        </footer>
      </div>
    </section>
  );
};

export default Contact;
