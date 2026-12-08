import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import SplitReveal from './SplitReveal';
import './About.css';

const EASE = [0.16, 1, 0.3, 1];
const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.8, delay, ease: EASE },
});

// Facts only: each one is something a recruiter would otherwise have to ask.
const FACTS = [
  { label: 'Based in', value: 'Bengaluru, India. From Delhi.' },
  { label: 'Studying', value: 'B.Tech Computer Science, Manipal Institute of Technology, 2025–2029' },
  { label: 'Open to', value: 'SWE and AI internships, research and project work, part-time alongside university' },
  { label: 'Works from', value: 'Remote, Bengaluru or Delhi. Open to relocating in India or abroad.' },
  {
    label: 'Latest build',
    value: 'Ghost Data Deletion Audit Agent, HackerRank Orchestrate, Oct 2026',
    href: 'https://github.com/Atharav001/hackerrank-orchestrate-ghost-data-deletion',
  },
];

const About = () => (
  <section id="about" className="section about" aria-labelledby="about-title">
    <SplitReveal
      id="about-title"
      className="about-statement t-title"
      segments={[
        { text: 'I ship a baseline, measure it, and ' },
        { text: 'write down where it fails.', className: 'accent-word' },
      ]}
    />

    <motion.div className="about-body" {...reveal(0.1)}>
      <p>
        I&apos;m a computer science undergraduate at Manipal Institute of Technology, Bengaluru.
        Most of my work is in retrieval systems and multimodal evaluation, plus Android and web
        apps that solve problems I actually have.
      </p>
      <p>
        Every project here states its result and its limits. A 65% accuracy that still needs
        human review is more useful to know about than a demo that only works once.
      </p>
    </motion.div>

    <motion.dl className="about-facts t-small" aria-label="Quick facts" {...reveal(0.15)}>
      {FACTS.map((item) => (
        <div className="about-fact" key={item.label}>
          <dt>{item.label}</dt>
          <dd>
            {item.href ? (
              <a className="link" href={item.href} target="_blank" rel="noopener noreferrer">
                {item.value}<ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ) : item.value}
          </dd>
        </div>
      ))}
    </motion.dl>
  </section>
);

export default About;
