import { useEffect, useRef } from 'react';
import { MoveHorizontal, Sparkles } from 'lucide-react';
import { mountSculpture } from '../lib/sculpture';

export default function Sculpture({ combined }) {
  const canvas = useRef(null);
  useEffect(() => mountSculpture(canvas.current, combined), [combined]);
  return (
    <div className={combined ? 'sculpture fusion' : 'sculpture'}>
      {!combined && <span className="hint"><MoveHorizontal size={17} /> Drag to rotate</span>}
      <button type="button" aria-label="Change sculpture shape. Use arrow keys to rotate.">
        <canvas ref={canvas} />
      </button>
      {!combined && <span className="hint"><Sparkles size={16} /> Tap to reshape</span>}
    </div>
  );
}
