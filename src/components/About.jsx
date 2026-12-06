import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import './About.css';

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
};
const ease = [0.16, 1, 0.3, 1];

// Facts only: each line is something a recruiter would otherwise have to ask.
const STATUS = [
  { label: 'Based in', value: 'Bengaluru, India · from Delhi' },
  { label: 'Studying', value: 'B.Tech CSE · Manipal Institute of Technology · 2025–2029' },
  { label: 'Open to', value: 'SWE / AI internships, research and project work — now, part-time alongside university', live: true },
  { label: 'Location', value: 'Remote · Bengaluru · Delhi · relocation in India or abroad' },
  {
    label: 'Latest build',
    value: 'Ghost Data Deletion Audit Agent · HackerRank Orchestrate, Oct 2026',
    href: 'https://github.com/Atharav001/hackerrank-orchestrate-ghost-data-deletion',
  },
];

const About = () => (
  <section id="about" className="about-section" aria-labelledby="about-title">
    <div className="about-wrapper">
      <div className="section-heading-label">
        <span className="section-number-inline">02</span>
        <span className="about-label-text">About</span>
      </div>

      <div className="about-grid">
        <div className="about-content-layout">
          <motion.h2
            id="about-title"
            className="about-statement"
            {...reveal}
            transition={{ duration: 0.6, ease }}
          >
            I ship a baseline, measure it, and{' '}
            <span className="about-statement-accent">write down where it fails.</span>
          </motion.h2>

          <motion.div className="about-body" {...reveal} transition={{ duration: 0.6, delay: 0.1, ease }}>
            <p>
              I&apos;m a Computer Science undergrad at <strong>Manipal Institute of Technology, Bengaluru</strong>.
              Most of my work is in <strong>retrieval systems</strong> and <strong>multimodal evaluation</strong>,
              plus Android and web apps that solve problems I actually have.
            </p>
            <p>
              Every project on this page states its result <em>and</em> its limits — a 65% accuracy that
              needs human review is more useful to know about than a demo that only works once.
            </p>
          </motion.div>
        </div>

        <motion.dl
          className="about-status"
          aria-label="Quick facts"
          {...reveal}
          transition={{ duration: 0.6, delay: 0.15, ease }}
        >
          {STATUS.map((item) => (
            <div className="about-status-row" key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                {item.live && <span className="about-live-dot" aria-hidden="true" />}
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer">
                    {item.value} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  item.value
                )}
              </dd>
            </div>
          ))}
        </motion.dl>
      </div>
    </div>
  </section>
);

export default About;
