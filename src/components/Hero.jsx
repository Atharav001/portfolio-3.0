import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, MessageSquareText } from 'lucide-react';
import ChatWidget from './ChatWidget';
import HeroSignal from './HeroSignal';
import { useIntroDone } from '../lib/intro';
import './Hero.css';

const RESUME_URL = '/Atharav Narang.pdf';
const EASE = [0.16, 1, 0.3, 1];
const NAME = 'Atharav Narang';

/*
 * Hero. The edges carry the words, the middle carries one object:
 *   top           the statement; its full stop lands last and keeps pinging,
 *                 a small "measurement" pulse
 *   middle        the signal: tangled strands pass through a ring and come
 *                 out in order, which is the statement, drawn (lib/signal.js)
 *   bottom-left   the name, on one line
 *   bottom-middle availability and location
 *   bottom-right  the three actions
 * Everything waits for the loading screen, then rises out of line masks.
 */
const fade = (delay) => ({
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay } },
});

const Hero = () => {
  const ready = useIntroDone();
  const openAssistant = () => window.dispatchEvent(new Event('assistant:open'));

  return (
    <section className={`hero${ready ? ' is-ready' : ''}`} id="home" aria-label="Introduction">
      <motion.div className="hero-inner" initial={ready ? false : 'hidden'} animate={ready ? 'shown' : 'hidden'}>
        <div className="hero-top">
          <span className="hero-line">
            <motion.p
              className="hero-statement t-title"
              variants={{ hidden: { y: '120%' }, shown: { y: '0%', transition: { duration: 0.54, ease: EASE, delay: 0.03 } } }}
            >
              I build AI systems and <span className="accent-word">measure</span> whether they actually work
              <motion.span
                className="hero-stop"
                aria-hidden="true"
                variants={{
                  hidden: { y: '-1.1em', opacity: 0 },
                  shown: { y: '0em', opacity: 1, transition: { type: 'spring', stiffness: 520, damping: 22, mass: 0.65, delay: 0.38 } },
                }}
              />
              <span className="visually-hidden">.</span>
            </motion.p>
          </span>
        </div>

        {/* Middle: the signal. The background's WebGL scene draws it over this
            box (lib/heroSignal.js); without WebGL, the canvas does. */}
        <div className="hero-stage" aria-hidden="true"><HeroSignal /></div>

        <div className="hero-bottom">
          <h1 className="hero-name t-display" aria-label={NAME}>
            {[...NAME].map((ch, i) => (
              <span className="hero-name-mask" key={i} aria-hidden="true">
                <motion.span
                  className="hero-name-char"
                  variants={{
                    hidden: { y: '105%' },
                    shown: { y: '0%', transition: { duration: 0.48, ease: EASE, delay: 0.04 + i * 0.012 } },
                  }}
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.ul className="hero-meta t-small" aria-label="Status" variants={fade(0.11)}>
            <li className="hero-tag"><i className="hero-status" aria-hidden="true" /> Open to SWE and AI internships</li>
            <li className="hero-where">Bengaluru · remote or relocation</li>
          </motion.ul>

          <motion.div className="hero-actions" variants={fade(0.15)}>
            <a href="#projects" className="btn btn-primary">
              See my work <ArrowDown size={16} aria-hidden="true" />
            </a>
            <a href={RESUME_URL} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
              Resume <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <button type="button" className="btn btn-secondary" onClick={openAssistant}>
              <MessageSquareText size={16} aria-hidden="true" /> Ask AI
            </button>
          </motion.div>
        </div>
      </motion.div>
      <ChatWidget />
    </section>
  );
};

export default Hero;
