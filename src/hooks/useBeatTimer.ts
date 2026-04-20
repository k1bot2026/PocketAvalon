import { useEffect, useRef, useState } from 'react';

export function useBeatTimer(durationMs: number, onDone: () => void, paused = false) {
  const [remaining, setRemaining] = useState(durationMs);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setRemaining(durationMs);
  }, [durationMs]);

  useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const base = durationMs;
    const h = setInterval(() => {
      const elapsed = Date.now() - start;
      const r = Math.max(0, base - elapsed);
      setRemaining(r);
      if (r === 0) {
        clearInterval(h);
        doneRef.current();
      }
    }, 100);
    return () => clearInterval(h);
  }, [durationMs, paused]);

  return { remaining };
}
