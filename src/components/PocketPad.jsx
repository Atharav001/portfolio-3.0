import { createElement, useRef, useState } from 'react';
import { Heart, Zap, Moon, AudioLines, Smile, Shuffle } from 'lucide-react';
import './PocketPad.css';

const colors = ['#ff6934', '#47efcd', '#96a2ff', '#ff6baa', '#ffce50'];
const faces = [
  { icon: Smile, label: 'Smile', eye: [6,6,6,6,0], mouth: [129,66,60] },
  { icon: Heart, label: 'Love', eye: [10,15,15,6,0], mouth: [0,66,60] },
  { icon: Zap, label: 'Surprise', eye: [6,15,15,6,0], mouth: [24,36,24] },
  { icon: Moon, label: 'Sleep', eye: [0,0,0,15,0], mouth: [0,24,24] },
  { icon: AudioLines, label: 'Dance', eye: [0,6,9,0,0], mouth: [126,60,24] },
];

function Display({ face }) {
  const { eye, mouth } = faces[face];
  return (
    <div className="pad-display" aria-hidden="true">
      <svg key={face} viewBox="0 0 29 13">
        {Array.from({ length: 29 * 13 }, (_, i) => {
          const x = i % 29;
          const y = Math.floor(i / 29);
          const column = x < 14 ? x - 6 : x - 19;
          const lit = y < 7
            ? column >= 0 && column < 4 && (eye[y - 2] & (1 << column))
            : x >= 10 && x < 18 && (mouth[y - 8] & (1 << (x - 10)));
          return <circle key={i} cx={x + .5} cy={y + .5} r={lit ? .45 : .28} fill={lit ? 'currentColor' : '#262834'} />;
        })}
      </svg>
    </div>
  );
}

export default function PocketPad() {
  const [face, setFace] = useState(0);
  const [turn, setTurn] = useState(0);
  const dial = useRef(null);
  const dragged = useRef(false);

  function tilt(event) {
    if (event.pointerType === 'touch') return;
    const box = event.currentTarget.getBoundingClientRect();
    const style = event.currentTarget.style;
    style.setProperty('--pitch', (0.5 - (event.clientY - box.top) / box.height) * 18 + 'deg');
    style.setProperty('--yaw', ((event.clientX - box.left) / box.width - .5) * 22 + 'deg');
  }

  function press(index) {
    if (index === faces.length) {
      setTurn(t => t + 1);
      index = (face + 1 + Math.floor(crypto.getRandomValues(new Uint8Array(1))[0] / 256 * (faces.length - 1))) % faces.length;
    }
    setFace(index);
  }

  return (
    <div className="pad-stage" role="group" aria-label="Interactive expression pad"
      onPointerMove={tilt} onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty('--pitch');
        currentTarget.style.removeProperty('--yaw');
      }}>
      <div className="pad-body" style={{ '--led': colors[((turn % colors.length) + colors.length) % colors.length] }}>
        <div className="pad-case" />
        <Display face={face} />
        <button className="pad-knob" aria-label="Change display color"
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId);
            dragged.current = false;
            dial.current = event.clientX;
          }}
          onPointerMove={event => {
            if (dial.current === null) return;
            const dx = event.clientX - dial.current;
            if (Math.abs(dx) >= 22) {
              dragged.current = true;
              setTurn(t => t + Math.sign(dx));
              dial.current = event.clientX;
            }
          }}
          onLostPointerCapture={() => { dial.current = null; }}
          onClick={event => { if (!dragged.current || !event.detail) setTurn(t => t + 1); }}>
          <span style={{ rotate: turn * 72 + 'deg' }} />
        </button>
        {[...faces, { icon: Shuffle, label: 'Shuffle' }].map(({icon: Icon, label}, i) => (
          <button className="pad-key" key={label} aria-label={label}
            aria-pressed={i < faces.length ? face === i : undefined}
            onClick={() => press(i)}>
            <span>{createElement(Icon, { strokeWidth: 2.1 })}</span>
          </button>
        ))}
      </div>
      <p>Press the keys · Turn the dial</p>
    </div>
  );
}
