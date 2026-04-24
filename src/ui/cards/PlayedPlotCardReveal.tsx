import { useEffect, useRef, useState } from 'react';
import './PlayedPlotCardReveal.css';

export type PlotCardId = string;

export interface PlayedPlotCardRevealProps {
  cardId: PlotCardId;
  playerName: string;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 1500;

export function PlayedPlotCardReveal({ cardId, playerName, onDismiss }: PlayedPlotCardRevealProps) {
  const dismissed = useRef(false);
  const [exiting, setExiting] = useState(false);

  const dismiss = () => {
    if (dismissed.current) return;
    dismissed.current = true;
    setExiting(true);
    onDismiss();
  };

  useEffect(() => {
    const h = setTimeout(dismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(h);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pa-plot-reveal-overlay" data-exiting={exiting} aria-modal="true" role="dialog">
      <div className="pa-plot-reveal-card">
        <div className="pa-plot-reveal-player">{playerName} played</div>
        <div className="pa-plot-reveal-card-id">{cardId}</div>
      </div>
      <button
        className="pa-plot-reveal-skip"
        onClick={dismiss}
        aria-label="Tap to skip"
      >
        Tap to skip
      </button>
    </div>
  );
}
