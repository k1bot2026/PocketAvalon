import { useEffect, useRef } from 'react';
import './PlayedPlotToast.css';

export interface PlayedPlotToastProps {
  playerName: string;
  cardTitle: string;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 3000;

export function PlayedPlotToast({ playerName, cardTitle, onDismiss }: PlayedPlotToastProps) {
  const dismissed = useRef(false);

  useEffect(() => {
    const h = setTimeout(() => {
      if (dismissed.current) return;
      dismissed.current = true;
      onDismiss();
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(h);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pa-plot-toast" role="status" aria-live="polite">
      <span className="pa-plot-toast-name">{playerName}</span>
      {' played '}
      <span className="pa-plot-toast-card">{cardTitle}</span>
    </div>
  );
}
