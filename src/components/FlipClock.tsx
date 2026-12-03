import { useEffect, useRef, useState } from 'react';
import './flip-clock.css';

function FlipPlate({ value, label, reducedMotion }: { value: string; label: string; reducedMotion: boolean }) {
  const previous = useRef(value);
  const [flip, setFlip] = useState<{ from: string; to: string; id: number } | null>(null);
  useEffect(() => {
    if (value === previous.current) return;
    const old = previous.current;
    previous.current = value;
    if (reducedMotion) { setFlip(null); return; }
    setFlip({ from: old, to: value, id: Date.now() });
    const id = setTimeout(() => setFlip(null), 620);
    return () => clearTimeout(id);
  }, [value, reducedMotion]);
  return (
    <div className="flip-column">
      <div className="flip-plate" data-testid={`flip-${label.toLowerCase()}`}>
        <div className="flip-half flip-top"><span>{value}</span></div>
        <div className="flip-half flip-bottom"><span>{flip ? flip.from : value}</span></div>
        {flip && <div key={flip.id} className="flip-animation">
          <div className="flip-half flip-top flip-old"><span>{flip.from}</span></div>
          <div className="flip-half flip-bottom flip-new"><span>{flip.to}</span></div>
        </div>}
        <div className="flip-seam" /><i className="flip-pin flip-pin-left" /><i className="flip-pin flip-pin-right" />
      </div>
      <div className="flip-unit">{label}</div>
    </div>
  );
}

export default function FlipClock({ ms, reducedMotion = false, countingUp = false }: { ms: number; reducedMotion?: boolean; countingUp?: boolean }) {
  // Countdown uses ceil so it starts at the chosen time rather than one second early.
  const secs = Math.max(0, countingUp ? Math.floor(ms / 1000) : Math.ceil(ms / 1000));
  const hh = String(Math.floor(secs / 3600)).padStart(2, '0');
  const mm = String(Math.floor(secs / 60) % 60).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <div className="flip-clock" role="timer" aria-live="off" aria-label={`${hh} hours ${mm} minutes ${ss} seconds ${countingUp ? 'elapsed' : 'remaining'}`} data-testid="flip-clock">
      <FlipPlate value={hh} label="Hours" reducedMotion={reducedMotion} />
      <span className="flip-colon" aria-hidden="true">:</span>
      <FlipPlate value={mm} label="Minutes" reducedMotion={reducedMotion} />
      <span className="flip-colon" aria-hidden="true">:</span>
      <FlipPlate value={ss} label="Seconds" reducedMotion={reducedMotion} />
    </div>
  );
}
