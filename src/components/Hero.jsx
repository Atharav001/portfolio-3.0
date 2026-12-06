import React, { useCallback, useRef, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, FileText } from 'lucide-react';
import { useTextScramble } from '../hooks/useTextScramble';
import ChatWidget from './ChatWidget';
import Magnetic from './Magnetic';
import RollText from './RollText';
import './Hero.css';

const RESUME_URL = '/Atharav Narang.pdf';

const Hero = () => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const idleTimeoutRef = useRef(null);

  const springX = useSpring(mouseX, { stiffness: 50, damping: 18, restDelta: 0.001 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 18, restDelta: 0.001 });

  // Only the status pill drifts with the pointer. Text the visitor is
  // reading (name, role line, description) stays still.
  const badgeX = useTransform(springX, [-0.5, 0.5], [-6, 6]);
  const badgeY = useTransform(springY, [-0.5, 0.5], [-3, 3]);

  const handleMouseMove = useCallback(
    (e) => {
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
      idleTimeoutRef.current = setTimeout(() => {
        mouseX.set(0);
        mouseY.set(0);
      }, 1000);
    },
    [mouseX, mouseY]
  );

  useEffect(() => () => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
  }, []);

  // Name letters lift toward the cursor: each letter's lift falls off with
  // its distance from the pointer. Letter centres are measured when the
  // pointer enters the name area (letters are at rest then), so the effect
  // never feeds back on itself. Desktop fine pointer only; off with reduced
  // motion. The gradient on the surname is sliced per letter (--lx/--lw) so
  // it stays continuous across the word.
  const titleRef = useRef(null);
  const centresRef = useRef([]);
  const proximityFrame = useRef(0);
  const measureLetters = useCallback(() => {
    const title = titleRef.current;
    if (!title) return;
    const letters = [...title.querySelectorAll('.hero-letter')];
    letters.forEach((l) => l.style.setProperty('--p', '0'));
    centresRef.current = letters.map((l) => {
      const r = l.getBoundingClientRect();
      return { el: l, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    title.querySelectorAll('.hero-role-title').forEach((line) => {
      const lw = line.getBoundingClientRect().width;
      line.querySelectorAll('.hero-letter').forEach((l) => {
        l.style.setProperty('--lw', `${lw}px`);
        l.style.setProperty('--lx', `${l.offsetLeft}px`);
      });
    });
  }, []);
  const canProximity = useCallback(() => (
    typeof window !== 'undefined'
    && window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ), []);
  const onTitleEnter = useCallback(() => { if (canProximity()) measureLetters(); }, [canProximity, measureLetters]);
  const onTitleMove = useCallback((e) => {
    if (!canProximity()) return;
    const { clientX, clientY } = e;
    if (proximityFrame.current) return;
    proximityFrame.current = requestAnimationFrame(() => {
      proximityFrame.current = 0;
      centresRef.current.forEach(({ el, x, y }) => {
        const d = Math.hypot(clientX - x, clientY - y);
        const p = Math.max(0, 1 - d / 190);
        el.style.setProperty('--p', (p * p).toFixed(3));
      });
    });
  }, [canProximity]);
  const onTitleLeave = useCallback(() => {
    centresRef.current.forEach(({ el }) => el.style.setProperty('--p', '0'));
  }, []);
  useEffect(() => {
    const onResize = () => measureLetters();
    // Measure once the scramble has resolved and fonts are ready, so the
    // surname gradient is continuous from the start (not only after hover).
    const settle = setTimeout(measureLetters, 1800);
    document.fonts?.ready.then(() => setTimeout(measureLetters, 50));
    window.addEventListener('resize', onResize);
    return () => { clearTimeout(settle); window.removeEventListener('resize', onResize); cancelAnimationFrame(proximityFrame.current); };
  }, [measureLetters]);

  const scramble1 = useTextScramble('ATHARAV', { delay: 350, speed: 35, framesPerChar: 8 });
  const scramble2 = useTextScramble('NARANG', { delay: 650, speed: 35, framesPerChar: 8 });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
  };

  const itemVariants = {
    hidden: { y: 24, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
  };

  return (
    <section className="hero-section" id="home" onMouseMove={handleMouseMove}>
      <div className="hero-3d-scene">
        <motion.div className="hero-grid" variants={containerVariants} initial="hidden" animate="visible">
          <div className="hero-content">
            <motion.div variants={itemVariants} style={{ x: badgeX, y: badgeY }} className="hero-badge">
              <span className="status-dot" aria-hidden="true"></span>
              <span className="hero-badge-full">Open to work · SWE / AI internships · remote or relocate</span>
              <span className="hero-badge-short">Open to work · remote or relocate</span>
            </motion.div>

            <motion.h1
              ref={titleRef}
              variants={itemVariants}
              className="hero-title"
              aria-label="Atharav Narang"
              onPointerEnter={onTitleEnter}
              onPointerMove={onTitleMove}
              onPointerLeave={onTitleLeave}
            >
              <span className="hero-title-line" aria-hidden="true">
                {[...scramble1].map((c, i) => <span key={i} className="hero-letter">{c}</span>)}
              </span>
              <span className="hero-title-line hero-role-title" aria-hidden="true">
                {[...scramble2].map((c, i) => <span key={i} className="hero-letter">{c}</span>)}
              </span>
            </motion.h1>

            <motion.p variants={itemVariants} className="hero-role-line">
              I build AI systems — and measure whether they actually work.
            </motion.p>

            <div className="hero-lower">
              <motion.div variants={itemVariants} className="hero-description-container">
                <p className="hero-description">
                  CS undergrad at Manipal Institute of Technology, Bengaluru. Retrieval pipelines,
                  multimodal evaluation, Android and web apps — each shipped with its results and its limits.
                </p>
              </motion.div>

              <motion.div variants={itemVariants} className="hero-actions">
                <Magnetic>
                  <a href="#projects" className="btn btn-primary">
                    <RollText>See my work</RollText> <ArrowDown size={18} style={{ marginLeft: '8px' }} aria-hidden="true" />
                  </a>
                </Magnetic>
                <Magnetic>
                  <a href={RESUME_URL} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
                    <FileText size={17} style={{ marginRight: '8px' }} aria-hidden="true" />
                    <RollText>Resume (PDF)</RollText>
                  </a>
                </Magnetic>
              </motion.div>
            </div>

          </div>
        </motion.div>
      </div>
      <ChatWidget />
    </section>
  );
};

export default Hero;
