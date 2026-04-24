import { useEffect, useRef, useState } from 'react';
import './DisconnectBanner.css';

const GRACE_S = 30;

export interface DisconnectBannerProps {
  disconnectedNames: string[];
}

export function DisconnectBanner({ disconnectedNames }: DisconnectBannerProps) {
  const [secondsLeft, setSecondsLeft] = useState(GRACE_S);
  const prevCountRef = useRef(disconnectedNames.length);

  // Reset countdown whenever the set of disconnected players grows
  useEffect(() => {
    if (disconnectedNames.length > prevCountRef.current) {
      setSecondsLeft(GRACE_S);
    }
    prevCountRef.current = disconnectedNames.length;
  }, [disconnectedNames.length]);

  // Tick every second while anyone is disconnected
  useEffect(() => {
    if (disconnectedNames.length === 0) return;
    setSecondsLeft(GRACE_S);
    const id = setInterval(() => {
      setSecondsLeft(s => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disconnectedNames.length]);

  if (disconnectedNames.length === 0) return null;

  const label = disconnectedNames.length === 1
    ? `${disconnectedNames[0]} disconnected`
    : `${disconnectedNames.length} players disconnected`;

  return (
    <div className="pa-dc-banner" role="status">
      <span className="pa-dc-banner-dot" aria-hidden />
      <span className="pa-dc-banner-text">
        {label} — reconnecting… <span className="pa-dc-banner-countdown">{secondsLeft}s</span>
      </span>
    </div>
  );
}
