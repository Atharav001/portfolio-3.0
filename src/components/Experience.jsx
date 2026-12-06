import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ExternalLink, ArrowUpRight, X } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import './Experience.css';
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

// Timeline card reveal: a mask wipes out from the line side.
const CARD_REVEAL = {
  hidden: { opacity: 0, x: -18, clipPath: 'inset(0% 100% 0% 0% round 16px)' },
  shown: {
    opacity: 1,
    x: 0,
    clipPath: 'inset(0% 0% 0% 0% round 16px)',
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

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
  const headTop = useTransform(timelineScroll, (v) => `${Math.min(Math.max(v, 0), 1) * 100}%`);
  const headOpacity = useTransform(timelineScroll, [0, 0.03, 0.97, 1], [0, 1, 1, 0]);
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
    <section id="experience" className="experience-section" aria-labelledby="experience-title">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="section-heading">
          <div className="section-heading-label">
            <span className="section-number-inline">03</span>
            <span className="about-label-text">Experience</span>
          </div>
          <SplitReveal
            id="experience-title"
            className="experience-title"
            segments={[
              { text: 'Hackathons, programmes ' },
              { text: 'and study.', className: 'text-accent' },
            ]}
          />
          <p className="experience-intro">
            Where the projects came from, and the skills each one actually used.
          </p>
        </div>

        <div className="experience-grid">
          {/* Left column: timeline */}
          <div className="experience-column">
            <h3 className="column-title">Timeline</h3>
            <ol className="timeline" ref={timelineRef}>
              <div className="timeline-line-container" ref={lineRef} aria-hidden="true">
                <div className="timeline-line-track" />
                <motion.div className="timeline-line-progress" style={{ scaleY: timelineScroll }} />
                {!reduceMotion && (
                  <motion.span className="timeline-head" style={{ top: headTop, opacity: headOpacity }}>
                    <span className="timeline-head-flame" />
                    <span className="timeline-head-embers" />
                  </motion.span>
                )}
              </div>
              {TIMELINE.map((item, i) => (
                <motion.li
                  key={item.period + item.title}
                  className={`timeline-item${reduceMotion || i < litCount ? ' is-lit' : ''}`}
                  initial={reduceMotion ? false : 'hidden'}
                  whileInView="shown"
                  viewport={{ once: true, amount: 0.35 }}
                >
                  <div
                    className="timeline-dot-container"
                    ref={(el) => { dotRefs.current[i] = el; }}
                    aria-hidden="true"
                  >
                    <div className="timeline-dot-outer">
                      <div className="timeline-dot-inner" />
                    </div>
                    {/* ignition flash and rising smoke, played when the dot is lit */}
                    <span className="timeline-flash" />
                    <span className="timeline-smoke"><i /><i /><i /><i /></span>
                  </div>
                  {/* Card is revealed by a mask wiping out from the line */}
                  {/* The <li> is observed (a fully clipped element never counts as
                      in view), and the reveal is passed down as a variant. */}
                  <motion.div className="timeline-card" variants={CARD_REVEAL}>
                    <div className="timeline-meta">
                      <span className="timeline-period">{item.period}</span>
                      <span className="timeline-kind">{item.kind}</span>
                    </div>
                    <h4 className="timeline-role">{item.title}</h4>
                    <div className="timeline-company">{item.org}</div>
                    {item.result && <p className="timeline-result">{item.result}</p>}
                    {item.desc && <p className="timeline-desc">{item.desc}</p>}
                    {item.link && (
                      <a
                        className="timeline-link"
                        href={item.link.href}
                        {...(item.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {item.link.label} <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </motion.div>
                </motion.li>
              ))}
            </ol>
          </div>

          {/* Right column: evidence-linked skills + certificates */}
          <div className="experience-column">
            <h3 className="column-title">Skills, with proof</h3>
            <div className="skills-groups">
              {SKILL_GROUPS.map((group) => (
                <div key={group.label} className="skill-group">
                  <span className="skill-group-label">{group.label}</span>
                  <ul className="skills-container">
                    {group.skills.map((skill) => (
                      <li key={skill.name}>
                        <a
                          className="skill-pill interactive-tag"
                          href={skill.href}
                          aria-label={`${skill.name} — used in ${skill.usedIn}`}
                        >
                          {skill.name}
                          <span className="skill-tooltip" aria-hidden="true">Used in {skill.usedIn}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="certifications-section-sidebar">
              <span className="skill-group-label certifications-label">Certificates &amp; courses</span>
              <div className="certifications-list">
                <button
                  type="button"
                  className="cert-card ml-specialization interactive-tag"
                  onClick={() => setShowMlNotice(true)}
                >
                  <span className="cert-badge deeplearning">deeplearning.ai</span>
                  <span className="cert-info">
                    <span className="cert-name">Machine Learning Specialisation</span>
                    <span className="cert-action-hint">Coursework completed · details</span>
                  </span>
                </button>

                <button
                  type="button"
                  className="cert-card space-lab interactive-tag"
                  onClick={() => setShowSpaceLabCert(true)}
                >
                  <span className="cert-badge space-tech">Space Tech</span>
                  <span className="cert-info">
                    <span className="cert-name">India Space Lab summer programme</span>
                    <span className="cert-action-hint">View certificate</span>
                  </span>
                </button>

                <button
                  type="button"
                  className="cert-card ibm-java interactive-tag"
                  onClick={() => setShowJavaCert(true)}
                >
                  <span className="cert-badge">IBM</span>
                  <span className="cert-info">
                    <span className="cert-name">IBM SkillsBuild — Java</span>
                    <span className="cert-action-hint">View certificate</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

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
