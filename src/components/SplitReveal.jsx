import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/*
 * Heading that reveals word by word: each word rises out of its own mask
 * (overflow: hidden) with a small stagger. Timing follows common practice
 * for masked text reveals (~0.8s per word, ~0.035s stagger).
 *
 * `segments` lets parts of the heading keep their own class (e.g. the
 * accent gradient):  [{ text: 'I ship ' }, { text: 'fast.', className: 'accent' }]
 * Screen readers get the whole heading via aria-label; the animated word
 * spans are aria-hidden.
 */

const container = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.035 } },
};

const word = {
  hidden: { y: '108%' },
  shown: { y: '0%', transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

export default function SplitReveal({ as = 'h2', segments, className, id, amount = 0.5 }) {
  const reduceMotion = useReducedMotion();
  const Tag = motion[as];
  const label = segments.map((s) => s.text).join('');

  // Split every segment into words, keeping the segment's class on each word.
  const words = [];
  segments.forEach((seg, segIndex) => {
    seg.text.split(/(\s+)/).forEach((part, i) => {
      if (!part) return;
      if (/^\s+$/.test(part)) words.push({ space: true, key: `s${segIndex}-${i}` });
      else words.push({ text: part, className: seg.className, key: `w${segIndex}-${i}` });
    });
  });

  return (
    <Tag
      id={id}
      className={className}
      aria-label={label}
      variants={container}
      initial={reduceMotion ? false : 'hidden'}
      whileInView="shown"
      viewport={{ once: true, amount }}
    >
      {words.map((w) =>
        w.space ? (
          ' '
        ) : (
          <span key={w.key} className="split-word" aria-hidden="true">
            <motion.span className={`split-word-inner${w.className ? ` ${w.className}` : ''}`} variants={word}>
              {w.text}
            </motion.span>
          </span>
        )
      )}
    </Tag>
  );
}
