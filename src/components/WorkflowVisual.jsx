import React, { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import CourtVisual from './CourtVisual';
import './WorkflowVisual.css';

/*
 * Animated pipeline diagrams. A shared 5s "run" loop (CSS, see
 * WorkflowVisual.css) scans the input rows, sends a data packet along each
 * arrow, lights the stages in order and writes the output rows. The loop
 * only runs while the diagram is on screen (.is-live), and footer numbers
 * count up once on first view. Layout is untouched: every effect is a
 * colour/shadow/transform animation on existing elements or a pseudo-element.
 */

const Arrow = ({ step }) => <span className={`workflow-connector workflow-connector-${step}`} aria-hidden="true">→</span>;

// Counts the numeric part of a value ("30/30", "65%", "374") up from 0 once.
function CountUp({ value }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const match = /^(\d+)(.*)$/.exec(value);
    const el = ref.current;
    if (!match || !el || reduceMotion) return undefined;
    const target = Number(match[1]);
    const suffix = match[2];
    let controls;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      controls = animate(0, target, {
        duration: 1.4,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (v) => setDisplay(`${Math.round(v)}${suffix}`),
      });
    }, { threshold: 0.6 });
    setDisplay(`0${suffix}`);
    io.observe(el);
    return () => { io.disconnect(); controls?.stop(); };
  }, [value, reduceMotion]);
  return <b ref={ref} aria-label={value}>{display}</b>;
}

// Adds .is-live while the diagram is visible so the CSS loop only runs then.
function useLive() {
  const ref = useRef(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, live];
}

const CsvSheet = ({ label, columns, rows, tone = '' }) => (
  <div className={`workflow-sheet ${tone}`}>
    <div className="workflow-sheet-head"><span className="workflow-file-icon">CSV</span><strong>{label}</strong><span>· · ·</span></div>
    <div className="workflow-sheet-table">
      <div className="workflow-sheet-columns">{columns.map((column) => <span key={column}>{column}</span>)}</div>
      {rows.map((row, index) => <div className="workflow-sheet-row" key={index}>{row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}</div>)}
    </div>
  </div>
);

export default function WorkflowVisual({ slug, sport }) {
  const [ref, live] = useLive();
  const liveClass = live ? ' is-live' : '';

  if (sport) {
    const tennis = sport === 'tennis';
    return (
      <div ref={ref} className={`workflow-art workflow-sports${liveClass}`}>
        <div className="workflow-art-header"><span>{tennis ? 'Rally tracking' : 'Possession tracking'}</span><span>Illustrative</span></div>
        <div className="workflow-art-main">
          <CourtVisual tennis={tennis} />
          <Arrow step={1} />
          <div className="workflow-stages">
            {(tennis ? [['Detect', 'Player and ball boxes'], ['Project', 'Mini court positions'], ['Review', 'Candidate hits']]
              : [['Track', 'YOLO + ByteTrack'], ['Assign', 'Jersey and holder'], ['Classify', 'Pass or interception']]).map(([title, text], index) => (
              <div key={title}><span>0{index+1}</span><strong>{title}</strong><small>{text}</small></div>
            ))}
          </div>
        </div>
        <div className="workflow-art-footer">
          {tennis ? <><span><CountUp value="96/214" /> frames observed</span><span><CountUp value="118" /> estimated</span><span>5 candidate hits</span></>
            : <><span><CountUp value="3" /> YOLO models</span><span><CountUp value="11" /> frames to confirm</span><span>4+ landmark pairs</span></>}
        </div>
      </div>
    );
  }

  if (slug === 'debiased-multimodal-pipeline') {
    return (
      <div ref={ref} className={`workflow-art workflow-claims${liveClass}`}>
        <div className="workflow-art-header"><span>Claim review pipeline</span><span>Illustrative</span></div>
        <div className="workflow-art-main">
          <CsvSheet label="claims.csv" columns={['claim_id', 'image_paths', 'claim_text']} rows={[["C-042", "4 photos", "Damage reported"], ["C-043", "2 photos", "Review needed"]]} />
          <Arrow step={1} />
          <div className="workflow-stages">
            <div><span>01</span><strong>Blind perception</strong><small>Images → visual facts</small></div>
            <div><span>02</span><strong>Adjudication</strong><small>Facts + claim → verdict</small></div>
          </div>
          <Arrow step={2} />
          <CsvSheet label="verdicts.csv" tone="workflow-output" columns={['claim_id', 'status', 'review']} rows={[["C-042", "flagged", "human"], ["C-043", "uncertain", "human"]]} />
        </div>
        <div className="workflow-art-footer"><span><CountUp value="65%" /> claim-status accuracy</span><span><CountUp value="20%" /> severity accuracy</span><span>Published evaluation · human review essential</span></div>
      </div>
    );
  }

  if (slug === 'hybrid-multimodal-whatsapp-router') {
    return (
      <div ref={ref} className={`workflow-art workflow-router${liveClass}`}>
        <div className="workflow-art-header"><span>Message routing pipeline</span><span>Illustrative</span></div>
        <div className="workflow-art-main">
          <div className="workflow-input-stack"><CsvSheet label="messages.csv" columns={['type', 'sender', 'content']} rows={[["text", "team", "Project update"], ["image", "business", "Weekly offer"], ["voice", "unknown", "Suspicious link"]]} /><span className="workflow-media-tags"><i>TEXT</i><i>OCR</i><i>ASR</i></span></div>
          <Arrow step={1} />
          <div className="workflow-stages workflow-router-stages">
            <div><span>01</span><strong>Rules + context</strong></div>
            <div><span>02</span><strong>Model decision</strong></div>
            <div><span>03</span><strong>Safety gate</strong></div>
          </div>
          <Arrow step={2} />
          <CsvSheet label="predictions.csv" tone="workflow-output" columns={['message', 'action', 'reason']} rows={[["update", "notify", "trusted"], ["offer", "digest", "promo"], ["link", "mute", "safety"]]} />
        </div>
        <div className="workflow-art-footer"><span><CountUp value="30/30" /> correct actions · labeled sample</span><span><CountUp value="49" /> safety overrides · 110 rows</span><span><CountUp value="0" /> violations in that batch</span></div>
      </div>
    );
  }

  return (
    <div ref={ref} className={`workflow-art workflow-research${liveClass}`}>
      <div className="workflow-art-header"><span>Agentic deep research</span><span>Illustrative</span></div>
      <div className="workflow-art-main">
        <div className="workflow-paper-stack"><span className="workflow-paper-back" /><span className="workflow-paper-mid" /><div className="workflow-paper-front"><span>RESEARCH CORPUS</span><strong>374 papers</strong><i /><i /><i /><small>Collected from online sources</small></div></div>
        <Arrow step={1} />
        <div className="workflow-stages workflow-research-stages"><div><span>01</span><strong>Embeddings</strong><small>Index the paper corpus</small></div><div><span>02</span><strong>Hybrid retrieval</strong><small>Find relevant evidence</small></div><div><span>03</span><strong>Parallel evaluation</strong><small>Check grounded answers</small></div></div>
        <Arrow step={2} />
        <div className="workflow-answer"><span>CITED ANSWER</span><strong>Findings linked to their sources</strong><p>Retrieved papers support the synthesis and make each conclusion traceable.</p><div className="workflow-cites"><span>[1]</span> &nbsp; <span>[2]</span> &nbsp; <span>[3]</span></div></div>
      </div>
      <div className="workflow-art-footer"><span><CountUp value="374" /> papers indexed</span><span><b>Hybrid</b> retrieval</span><span><b>Citations</b> verified in output</span></div>
    </div>
  );
}
