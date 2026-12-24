import { useEffect, useRef } from 'react';
import { mountSculpture } from '../lib/sculpture';

export default function Sculpture() {
  const canvas = useRef(null);
  useEffect(() => mountSculpture(canvas.current), []);
  return (
    <div className="sculpture">
      <button type="button" aria-label="Change sculpture shape. Use arrow keys to rotate.">
        <canvas ref={canvas} />
      </button>
    </div>
  );
}
