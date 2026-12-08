import React from 'react';
import { motion } from 'framer-motion';
import MomentsStrip from './MomentsStrip/MomentsStrip';
import SplitReveal from './SplitReveal';
import './OutsideWork.css';

const sports = [
  { name: 'Table tennis', icon: '/assets/sports/table-tennis.svg' },
  { name: 'Badminton', icon: '/assets/sports/badminton.svg' },
  { name: 'Basketball', icon: '/assets/sports/basketball.svg' },
  { name: 'Gym', icon: '/assets/sports/weightlifting.svg' },
];

// A line about life off-screen, the sports, and a full-bleed strip of
// event photos. Short on purpose: it adds personality, not length.
export default function OutsideWork() {
  return (
    <section id="outside-work" className="section outside-work" aria-labelledby="outside-work-title">
      <header className="section-head">
        <SplitReveal id="outside-work-title" segments={[{ text: 'Beyond code' }]} />
      </header>

      <motion.div
        className="section-body outside-work-copy"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <p>
          Off-screen I play table tennis, badminton and basketball, train at the gym,
          and show up at hackathons and meetups to learn from other builders.
        </p>
        <ul className="outside-sports t-small" aria-label="Sports">
          {sports.map((sport) => (
            <li key={sport.name}>
              <img src={sport.icon} alt="" loading="lazy" width="20" height="20" />
              {sport.name}
            </li>
          ))}
        </ul>
      </motion.div>

      <div className="outside-work-strip">
        <MomentsStrip />
      </div>
    </section>
  );
}
