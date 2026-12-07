import React from 'react';

/*
 * Letter-roll label: on hover/focus of the surrounding link or button, each
 * letter rolls up and is replaced by an identical copy from below, with a
 * small per-letter stagger. Pure CSS (see .roll-text in index.css).
 * Screen readers read the plain text; the animated letters are aria-hidden.
 */
export default function RollText({ children }) {
  const text = String(children);
  const chars = [...text].map((c) => (c === ' ' ? ' ' : c));
  // The rolling-in copy of each letter is a CSS ::after (content: attr),
  // so the text isn't duplicated in the DOM.
  return (
    <span className="roll-text">
      <span className="sr-only">{text}</span>
      <span className="roll-row" aria-hidden="true">
        {chars.map((c, i) => (
          <span key={i} className="roll-char" data-c={c} style={{ '--i': i }}>{c}</span>
        ))}
      </span>
    </span>
  );
}
