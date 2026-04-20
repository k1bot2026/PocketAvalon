import { useEffect, useRef, useState } from 'react';

export function useBeatTimer(durationMs: number, onDone: () => void, paused = false) {
  const [remaining, setRemaining] = useState(durationMs);
  const doneRef = useRef(onDone);

  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    if (paused) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting the timer when duration changes is the intended behavior
    setRemaining(durationMs);
    const start = Date.now();
    const h = setInterval(() => {
      const elapsed = Date.now() - start;
      const r = Math.max(0, durationMs - elapsed);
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
