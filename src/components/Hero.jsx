import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import ChatWidget from './ChatWidget';
import { useIntroDone } from '../lib/intro';
import './Hero.css';

const RESUME_URL = '/Atharav Narang.pdf';
const EASE = [0.16, 1, 0.3, 1];

/*
 * Hero. The statement sits top-left, a short introduction and the two
 * actions to its right, and the name runs large across the bottom — its
 * second line starts on the content column used by every section below.
 * Everything waits for the preloader, then rises out of line masks.
 */

// A line that rises out of its own mask
const Line = ({ children, delay }) => (
  <span className="hero-line">
    <motion.span
      className="hero-line-inner"
      variants={{ hidden: { y: '110%' }, shown: { y: '0%', transition: { duration: 1.1, ease: EASE, delay } } }}
    >
      {children}
    </motion.span>
  </span>
);

const fade = (delay) => ({
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay } },
});

const NameLine = ({ word, start, className }) => (
  <span className={`hero-name-line ${className}`} aria-hidden="true">
    {[...word].map((ch, i) => (
      <span className="hero-name-mask" key={i}>
        <motion.span
          className="hero-name-char"
          variants={{
            hidden: { y: '105%' },
            shown: { y: '0%', transition: { duration: 1.2, ease: EASE, delay: start + i * 0.04 } },
          }}
        >
          {ch}
        </motion.span>
      </span>
    ))}
  </span>
);

const Hero = () => {
  const ready = useIntroDone();
  const state = ready ? 'shown' : 'hidden';

  return (
    <section className="hero" id="home" aria-label="Introduction">
      <motion.div className="hero-grid" initial="hidden" animate={state}>
        <p className="hero-statement t-title">
          <Line delay={0.05}>I build AI systems</Line>
          <Line delay={0.13}>and <span className="accent-word">measure</span> whether</Line>
          <Line delay={0.21}>they actually work.</Line>
        </p>

        <div className="hero-aside">
          <motion.p className="hero-intro" variants={fade(0.45)}>
            Computer science undergraduate at Manipal Institute of Technology, Bengaluru.
            I work on retrieval pipelines, multimodal evaluation, and Android and web apps,
            and I publish each one with its results and its limits.
          </motion.p>
          <motion.div className="hero-actions" variants={fade(0.55)}>
            <a href="#projects" className="btn btn-primary">
              See my work <ArrowDown size={16} aria-hidden="true" />
            </a>
            <a href={RESUME_URL} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
              Resume <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        <h1 className="hero-name t-display" aria-label="Atharav Narang">
          <NameLine word="Atharav" start={0.15} className="is-first" />
          <NameLine word="Narang" start={0.3} className="is-second" />
        </h1>

        <motion.div className="hero-meta t-small" variants={fade(0.75)}>
          <span className="hero-meta-item">
            <i className="hero-status" aria-hidden="true" />
            Open to SWE and AI internships
          </span>
          <span className="hero-meta-item">Bengaluru, India · remote or relocation</span>
          <a href="#projects" className="hero-meta-item hero-scroll">
            Scroll <ArrowDown size={14} aria-hidden="true" />
          </a>
        </motion.div>
      </motion.div>
      <ChatWidget />
    </section>
  );
};

export default Hero;
