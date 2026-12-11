import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, MessageSquareText } from 'lucide-react';
import ChatWidget from './ChatWidget';
import { introShown, useIntroDone } from '../lib/intro';
import './Hero.css';

const RESUME_URL = '/Atharav Narang.pdf';
const EASE = [0.16, 1, 0.3, 1];
const NAME = 'Atharav Narang';

/*
 * Hero. The edges carry the words, the middle carries one object:
 *   top           the statement; its full stop lands last and keeps pinging,
 *                 a small "measurement" pulse
 *   middle        the liquid core inside two faint measurement rings
 *   bottom-left   the name, on one line
 *   bottom-middle availability and location
 *   bottom-right  the three actions
 * Everything waits for the loading screen, then rises out of line masks.
 */
const fade = (delay) => ({
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay } },
});

const Hero = () => {
  const ready = useIntroDone();
  const openAssistant = () => window.dispatchEvent(new Event('assistant:open'));

  return (
    <section className={`hero${ready ? ' is-ready' : ''}`} id="home" aria-label="Introduction">
      <motion.div className="hero-inner" initial="hidden" animate={ready ? 'shown' : 'hidden'}>
        <div className="hero-top">
          <span className="hero-line">
            <motion.p
              className="hero-statement t-title"
              variants={{ hidden: { y: '110%' }, shown: { y: '0%', transition: { duration: 1.1, ease: EASE, delay: 0.35 } } }}
            >
              I build AI systems and <span className="accent-word">measure</span> whether they actually work
              <motion.span
                className="hero-stop"
                aria-hidden="true"
                variants={{
                  hidden: { y: '-1.1em', opacity: 0 },
                  shown: { y: '0em', opacity: 1, transition: { type: 'spring', stiffness: 520, damping: 17, mass: 0.7, delay: 1.25 } },
                }}
              />
              <span className="visually-hidden">.</span>
            </motion.p>
          </span>
        </div>

        {/* Middle: the liquid core is drawn here by the background's WebGL
            scene (see lib/heroCore.js); the rings and the CSS blob are the
            parts that live in the page. */}
        <motion.div className="hero-stage" aria-hidden="true" variants={fade(introShown ? 0.1 : 0.9)}>
          <svg className="hero-rings" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid meet">
            <circle r="80" className="hero-ring" />
            <g className="hero-ticks"><circle r="95" /></g>
          </svg>
          <div className="hero-blob" />
        </motion.div>

        <div className="hero-bottom">
          <h1 className="hero-name t-display" aria-label={NAME}>
            {[...NAME].map((ch, i) => (
              <span className="hero-name-mask" key={i} aria-hidden="true">
                <motion.span
                  className="hero-name-char"
                  variants={{
                    // after the loading screen the name is already in place
                    hidden: { y: introShown ? '0%' : '105%' },
                    shown: { y: '0%', transition: { duration: 1.2, ease: EASE, delay: 0.1 + i * 0.03 } },
                  }}
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.ul className="hero-meta t-small" aria-label="Status" variants={fade(0.6)}>
            <li className="hero-tag"><i className="hero-status" aria-hidden="true" /> Open to SWE and AI internships</li>
            <li className="hero-where">Bengaluru · remote or relocation</li>
          </motion.ul>

          <motion.div className="hero-actions" variants={fade(0.72)}>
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
