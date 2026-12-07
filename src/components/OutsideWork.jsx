import React from 'react';
import { motion } from 'framer-motion';
import MomentsStrip from './MomentsStrip/MomentsStrip';
import './OutsideWork.css';
import SplitReveal from './SplitReveal';

const sports = [
  { name: 'Table tennis', icon: '/assets/sports/table-tennis.svg' },
  { name: 'Badminton', icon: '/assets/sports/badminton.svg' },
  { name: 'Basketball', icon: '/assets/sports/basketball.svg' },
  { name: 'Gym', icon: '/assets/sports/weightlifting.svg' },
];

// One compact band: a line about life off-screen, the sports, and a rail of
// event photos. Kept short on purpose — it adds personality, not length.
export default function OutsideWork() {
  return (
    <section id="outside-work" className="outside-work-section" aria-labelledby="outside-work-title">
      <header className="outside-work-heading">
        <span className="outside-work-eyebrow">05 / BEYOND CODE</span>
        <div className="outside-work-heading-row">
          <SplitReveal id="outside-work-title" segments={[{ text: 'Beyond code' }]} />
          <motion.div
            className="outside-work-line"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.5 }}
          >
            <p>
              Off-screen I play table tennis, badminton and basketball, train at the gym,
              and show up at hackathons and meetups to learn from other builders.
            </p>
            <ul className="outside-sports-inline" aria-label="Sports">
              {sports.map((sport) => (
                <li key={sport.name} title={sport.name}>
                  <img src={sport.icon} alt={sport.name} loading="lazy" width="28" height="28" />
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </header>

      <MomentsStrip />
    </section>
  );
}
