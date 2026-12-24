import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MousePointer2, RotateCcw } from 'lucide-react';
import { mountField } from '../lib/field';
import './SignalField.css';

const results = [
  { value: '30/30', detail: 'correct actions on the labelled sample', title: 'WhatsApp Message Router', slug: 'hybrid-multimodal-whatsapp-router' },
  { value: '374', detail: 'research papers indexed locally', title: 'Agentic Deep Research', slug: 'deep-research' },
  { value: '65%', detail: 'claim-status accuracy on 20 labelled claims, up from 30%', title: 'Two-Step Claim Review', slug: 'debiased-multimodal-pipeline' },
];

export default function SignalField() {
  const canvas = useRef(null);
  const field = useRef(null);
  const [index, setIndex] = useState(-1);
  const result = results[index];
  const hold = useRef(null);
  const held = useRef(false);
  const advance = () => setIndex(current => (current + 1) % results.length);
  const cancelHold = () => clearTimeout(hold.current);
  useEffect(() => cancelHold, []);

  function startHold(event) {
    if (!event.isPrimary || event.button !== 0) return;
    held.current = false;
    cancelHold();
    hold.current = setTimeout(() => {
      held.current = true;
      advance();
    }, 520);
  }

  useEffect(() => {
    const scene = mountField(canvas.current);
    field.current = scene;
    return () => scene?.dispose();
  }, []);
  useEffect(() => field.current?.show(result?.value), [result]);

  return (
    <div className="signal-field">
      <button type="button" className="field-trigger" onPointerDown={startHold}
        onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
        onClick={event => { if (!held.current || !event.detail) advance(); }}>
        <canvas ref={canvas} aria-hidden="true" />
        <span className="field-prompt"><MousePointer2 size={15} />{result ? 'Next result' : 'Tap the waves to reveal my work'}</span>
      </button>
      <div className="field-readout" aria-live="polite">
        {result && <a key={index} href={`/projects/${result.slug}.html`}>
          <strong>{result.value}</strong>
          <span>{result.detail}</span>
          <b>{result.title} <ArrowUpRight size={15} /></b>
        </a>}
      </div>
      {result && <button className="field-reset" aria-label="Return to waves" onClick={() => setIndex(-1)}><RotateCcw size={17} /></button>}
    </div>
  );
}
