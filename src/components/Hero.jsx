import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, MessageSquareText } from 'lucide-react';
import ChatWidget from './ChatWidget';
import { useIntroDone } from '../lib/intro';
import './Hero.css';

const RESUME_URL = '/Atharav Narang.pdf';
const EASE = [0.16, 1, 0.3, 1];

/*
 * Hero, in three clear bands:
 *   top     the name on one line, the statement under it
 *   middle  left open (the tubes cursor lives here)
 *   bottom  one ruled band: introduction, status, and every action together
 * Everything waits for the preloader, then rises out of line masks.
 */

const fade = (delay) => ({
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay } },
});

const NAME = 'Atharav Narang';

const Hero = () => {
  const ready = useIntroDone();
  const openAssistant = () => window.dispatchEvent(new Event('assistant:open'));

  return (
    <section className="hero" id="home" aria-label="Introduction">
      <motion.div className="hero-grid" initial="hidden" animate={ready ? 'shown' : 'hidden'}>
        <div className="hero-top">
          <h1 className="hero-name t-display" aria-label={NAME}>
            {[...NAME].map((ch, i) => (
              <span className="hero-name-mask" key={i} aria-hidden="true">
                <motion.span
                  className="hero-name-char"
                  variants={{
                    hidden: { y: '105%' },
                    shown: { y: '0%', transition: { duration: 1.2, ease: EASE, delay: 0.1 + i * 0.03 } },
                  }}
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              </span>
            ))}
          </h1>

          <span className="hero-line">
            <motion.p
              className="hero-statement t-title"
              variants={{ hidden: { y: '110%' }, shown: { y: '0%', transition: { duration: 1.1, ease: EASE, delay: 0.4 } } }}
            >
              I build AI systems and <span className="accent-word">measure</span> whether they actually work.
            </motion.p>
          </span>
        </div>

        <motion.div className="hero-band" variants={fade(0.7)}>
          <p className="hero-intro">
            Computer science undergraduate at Manipal Institute of Technology, Bengaluru,
            working on retrieval pipelines, multimodal evaluation, and Android and web apps.
          </p>

          <ul className="hero-meta t-small" aria-label="Status">
            <li><i className="hero-status" aria-hidden="true" /> Open to SWE and AI internships</li>
            <li>Bengaluru, India · remote or relocation</li>
          </ul>

          <div className="hero-actions">
            <a href="#projects" className="btn btn-primary">
              See my work <ArrowDown size={16} aria-hidden="true" />
            </a>
            <a href={RESUME_URL} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
              Resume <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <button type="button" className="btn btn-secondary" onClick={openAssistant}>
              <MessageSquareText size={16} aria-hidden="true" /> Ask AI
            </button>
          </div>
        </motion.div>
      </motion.div>
      <ChatWidget />
    </section>
  );
};

export default Hero;
