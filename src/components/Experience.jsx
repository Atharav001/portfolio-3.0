import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useScroll, useMotionValueEvent, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ExternalLink, ArrowUpRight, X } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import './Experience.css';
import TimelineFire from './TimelineFire';
import SplitReveal from './SplitReveal';

// Reverse-chronological. Results and ranks come from the project data and
// the certificates in /assets/moments; nothing here is estimated.
const TIMELINE = [
  {
    period: 'Oct 2026',
    kind: 'Hackathon',
    title: 'Ghost Data Deletion Audit Agent',
    org: 'HackerRank Orchestrate',
    link: { href: 'https://github.com/Atharav001/hackerrank-orchestrate-ghost-data-deletion', label: 'Code on GitHub', external: true },
  },
  {
    period: 'Aug 2026',
    kind: 'Hackathon',
    title: 'WhatsApp Message Router',
    org: 'HackerRank Orchestrate',
    result: 'Ranked #323 of 1,983 · 30/30 correct actions on the labelled sample',
    link: { href: '/projects/hybrid-multimodal-whatsapp-router.html', label: 'Case study' },
  },
  {
    period: 'Summer 2026',
    kind: 'Programme',
    title: 'Space science & systems summer programme',
    org: 'India Space Lab',
    desc: 'Hands-on training in drones, CanSat and CubeSat programmes, rocketry, and remote sensing & GIS.',
  },
  {
    period: 'Jun 2026',
    kind: 'Hackathon',
    title: 'Two-Step Claim Review',
    org: 'HackerRank Orchestrate',
    result: '65% claim-status accuracy vs a 30% baseline · 20% severity accuracy',
    link: { href: '/projects/debiased-multimodal-pipeline.html', label: 'Case study' },
  },
  {
    period: 'May 2026',
    kind: 'Hackathon',
    title: 'AI Support Triage Agent',
    org: 'HackerRank Orchestrate',
    result: 'Certificate of Excellence',
    link: { href: '/projects/ai-support-triage.html', label: 'Case study' },
  },
  {
    period: '2025 — 2029',
    kind: 'Education',
    title: 'B.Tech, Computer Science',
    org: 'Manipal Institute of Technology (MAHE), Bengaluru',
    desc: 'Data structures & algorithms, object-oriented programming, machine learning.',
  },
];

// Each skill links to the project that shows it in use.
const SKILL_GROUPS = [
  {
    label: 'Languages',
    skills: [
      { name: 'Python', usedIn: 'Router, Deep Research, Claim Review, Triage', href: '/projects/hybrid-multimodal-whatsapp-router.html' },
      { name: 'TypeScript', usedIn: 'TabVault, PreciCast', href: '/projects/tabvault.html' },
      { name: 'Kotlin', usedIn: "Scroller's Dashboard", href: '/projects/scrollers-dashboard.html' },
      { name: 'Java', usedIn: 'coursework, IBM SkillsBuild', href: '#experience' },
    ],
  },
  {
    label: 'AI & retrieval',
    skills: [
      { name: 'Hybrid retrieval (BM25 + FAISS)', usedIn: 'Deep Research', href: '/projects/deep-research.html' },
      { name: 'Local LLMs (Ollama)', usedIn: 'Deep Research, Support Triage', href: '/projects/deep-research.html' },
      { name: 'Vision-language model evaluation', usedIn: 'Claim Review', href: '/projects/debiased-multimodal-pipeline.html' },
      { name: 'OCR + speech-to-text', usedIn: 'WhatsApp Router', href: '/projects/hybrid-multimodal-whatsapp-router.html' },
    ],
  },
  {
    label: 'Build & ship',
    skills: [
      { name: 'React', usedIn: 'TabVault, PreciCast, this site', href: '/projects/tabvault.html' },
      { name: 'Next.js', usedIn: 'PreciCast', href: '/projects/precicast.html' },
      { name: 'Android + Room', usedIn: "Scroller's Dashboard", href: '/projects/scrollers-dashboard.html' },
      { name: 'Chrome extensions (MV3)', usedIn: 'TabVault', href: '/projects/tabvault.html' },
    ],
  },
];

const Experience = () => {
  const timelineRef = useRef(null);
  const lineRef = useRef(null);
  const dotRefs = useRef([]);
  const reduceMotion = useReducedMotion();
  const [litCount, setLitCount] = useState(0);
  const { scrollYProgress: timelineScroll } = useScroll({
    target: timelineRef,
    offset: ['start center', 'end center'],
  });

  // A fireball rides the tip of the drawn line; each dot catches fire as it
  // passes, flares, and smoulders with smoke drifting up.
  useMotionValueEvent(timelineScroll, 'change', (v) => {
    const line = lineRef.current;
    if (!line) return;
    const rect = line.getBoundingClientRect();
    const tip = rect.top + rect.height * v;
    let lit = 0;
    dotRefs.current.forEach((dot) => {
      if (!dot) return;
      const r = dot.getBoundingClientRect();
      if (r.top + r.height / 2 <= tip + 1) lit += 1;
    });
    setLitCount(lit);
  });

  const [showJavaCert, setShowJavaCert] = useState(false);
  const [showSpaceLabCert, setShowSpaceLabCert] = useState(false);
  const [showMlNotice, setShowMlNotice] = useState(false);
  const certDialogRef = useRef(null);
  useModalFocus(certDialogRef, showJavaCert || showSpaceLabCert || showMlNotice, () => {
    setShowJavaCert(false);
    setShowSpaceLabCert(false);
    setShowMlNotice(false);
  });

  return (
    <section id="experience" className="section experience" aria-labelledby="experience-title">
      <header className="section-head">
        <SplitReveal id="experience-title" segments={[{ text: 'Experience' }]} />
        <p>Hackathons, a summer programme and university, each linked to the work it produced.</p>
      </header>

      <div className="section-body experience-body">
        <ol className="timeline" ref={timelineRef}>
          <div className="timeline-line-container" ref={lineRef} aria-hidden="true">
            <div className="timeline-line-track" />
            <motion.div className="timeline-line-progress" style={{ scaleY: timelineScroll }} />
            {!reduceMotion && (
              <TimelineFire progress={timelineScroll} lineRef={lineRef} dotRefs={dotRefs} />
            )}
          </div>
          {TIMELINE.map((item, i) => (
            <motion.li
              key={item.period + item.title}
              className={`timeline-item${reduceMotion || i < litCount ? ' is-lit' : ''}`}
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <div
                className="timeline-dot-container"
                ref={(el) => { dotRefs.current[i] = el; }}
                aria-hidden="true"
              >
                <div className="timeline-dot-outer"><div className="timeline-dot-inner" /></div>
              </div>
              <span className="timeline-period t-small">{item.period}</span>
              <div className="timeline-content">
                <h3 className="timeline-title">{item.title}</h3>
                <p className="timeline-org t-small">{item.org} · {item.kind}</p>
                {item.result && <p className="timeline-result t-small">{item.result}</p>}
                {item.desc && <p className="timeline-desc t-small">{item.desc}</p>}
                {item.link && (
                  <a
                    className="timeline-link t-small"
                    href={item.link.href}
                    {...(item.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {item.link.label} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </motion.li>
          ))}
        </ol>

        <div className="experience-skills">
          <h3 className="experience-subtitle">Skills, with proof</h3>
          <div className="skills-grid">
            {SKILL_GROUPS.map((group) => (
              <div key={group.label} className="skill-group">
                <h4 className="skill-group-label t-small">{group.label}</h4>
                <ul>
                  {group.skills.map((skill) => (
                    <li key={skill.name}>
                      <a className="skill-row" href={skill.href}>
                        <span className="skill-name">{skill.name}</span>
                        <span className="skill-used t-small">{skill.usedIn}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="experience-certs">
          <h3 className="experience-subtitle">Certificates and courses</h3>
          <ul className="cert-list">
            <li>
              <button type="button" className="cert-row" onClick={() => setShowMlNotice(true)}>
                <span className="cert-name">Machine Learning Specialisation</span>
                <span className="cert-issuer t-small">DeepLearning.AI · coursework completed</span>
                <span className="cert-action t-small">Details <ArrowUpRight size={14} aria-hidden="true" /></span>
              </button>
            </li>
            <li>
              <button type="button" className="cert-row" onClick={() => setShowSpaceLabCert(true)}>
                <span className="cert-name">Space science summer programme</span>
                <span className="cert-issuer t-small">India Space Lab · 2026</span>
                <span className="cert-action t-small">Certificate <ArrowUpRight size={14} aria-hidden="true" /></span>
              </button>
            </li>
            <li>
              <button type="button" className="cert-row" onClick={() => setShowJavaCert(true)}>
                <span className="cert-name">Java</span>
                <span className="cert-issuer t-small">IBM SkillsBuild</span>
                <span className="cert-action t-small">Certificate <ArrowUpRight size={14} aria-hidden="true" /></span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Modal Dialogs */}
      {createPortal(<AnimatePresence>
        {showSpaceLabCert && (
          <motion.div
            className="cert-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSpaceLabCert(false)}
          >
            <motion.div
              className="cert-modal-content"
              ref={certDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="India Space Lab certificate"
              tabIndex={-1}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="cert-modal-close" onClick={() => setShowSpaceLabCert(false)} aria-label="Close certificate">
                <X size={20} />
              </button>
              <picture>
                <source
                  srcSet="/assets/optimized/india_space_lab_certificate-mobile.webp 800w, /assets/optimized/india_space_lab_certificate.webp 1600w"
                  sizes="(max-width: 768px) 90vw, 45vw"
                  type="image/webp"
                />
                <img
                  src="/assets/optimized/india_space_lab_certificate.jpg"
                  alt="India Space Lab Internship Certificate"
                  className="cert-modal-image"
                  loading="lazy"
                />
              </picture>
              <div className="cert-modal-footer">
                <div className="cert-modal-footer-header">
                  <h3>India Space Lab Summer Internship</h3>
                  <a
                    href="/assets/india_space_lab_certificate.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="view-pdf-btn"
                  >
                    View Original PDF <ExternalLink size={14} />
                  </a>
                </div>
                <p>Summer Internship & Technical Training Program 2026. Specialised in Advanced Drone Technology, CanSat & CubeSat Satellite Programs, Rocketry Science, and Remote Sensing & GIS.</p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showJavaCert && (
          <motion.div
            className="cert-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowJavaCert(false)}
          >
            <motion.div
              className="cert-modal-content"
              ref={certDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="IBM Java certificate"
              tabIndex={-1}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="cert-modal-close" onClick={() => setShowJavaCert(false)} aria-label="Close certificate">
                <X size={20} />
              </button>
              <picture>
                <source
                  srcSet="/assets/optimized/ibm_java_certificate-mobile.webp 800w, /assets/optimized/ibm_java_certificate.webp 1600w"
                  sizes="(max-width: 768px) 90vw, 45vw"
                  type="image/webp"
                />
                <img
                  src="/assets/optimized/ibm_java_certificate.jpg"
                  alt="IBM SkillsBuild JAVA Certificate"
                  className="cert-modal-image"
                  loading="lazy"
                />
              </picture>
              <div className="cert-modal-footer">
                <h3>IBM SkillsBuild JAVA Certificate</h3>
                <p>Successfully completed Java programming certification powered by IBM SkillsBuild.</p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showMlNotice && (
          <motion.div
            className="cert-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMlNotice(false)}
          >
            <motion.div
              className="cert-modal-content cert-notice-modal"
              ref={certDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Machine Learning specialisation details"
              tabIndex={-1}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="cert-modal-close" onClick={() => setShowMlNotice(false)} aria-label="Close details">
                <X size={20} />
              </button>
              <div className="cert-modal-footer cert-notice-body">
                <h3>Machine Learning Specialisation</h3>
                <p>
                  Coursework completed across all three modules in Andrew Ng's Machine Learning Specialisation on Coursera / deeplearning.ai.
                </p>
                <p className="cert-notice-message">
                  Individual course certificates may not be available here because Coursera's subscription or membership plan is required to unlock graded assignments and official certificate downloads after completion.
                </p>
                <a
                  href="https://www.coursera.org/specializations/machine-learning-introduction"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="view-pdf-btn"
                >
                  View specialisation on Coursera <ExternalLink size={14} />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </section>
  );
};

export default Experience;
