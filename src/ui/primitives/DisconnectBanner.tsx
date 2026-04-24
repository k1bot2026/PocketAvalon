import { useEffect, useRef, useState } from 'react';
import type { Player, PlayerId } from '@/engine/types';
import './DisconnectBanner.css';

const GRACE_S = 30;
const FLASH_MS = 2000;

export interface DisconnectBannerProps {
  disconnectedNames: string[];
  kickablePlayers?: Player[];
  onKick?: (playerId: PlayerId) => void;
}

export function DisconnectBanner({ disconnectedNames, kickablePlayers, onKick }: DisconnectBannerProps) {
  const [secondsLeft, setSecondsLeft] = useState(GRACE_S);
  const [reconnectedName, setReconnectedName] = useState<string | null>(null);
  const prevNamesRef = useRef<string[]>(disconnectedNames);
  const prevCountRef = useRef(disconnectedNames.length);

  // Detect reconnects: names that dropped off the list
  useEffect(() => {
    const prev = prevNamesRef.current;
    const reconnected = prev.find(name => !disconnectedNames.includes(name));
    if (reconnected) {
      setReconnectedName(reconnected);
      const t = setTimeout(() => setReconnectedName(null), FLASH_MS);
      return () => clearTimeout(t);
    }
    prevNamesRef.current = disconnectedNames;
  }, [disconnectedNames]);

  // Reset countdown whenever the set grows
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

  // Reconnect flash takes priority when no one is currently disconnected
  if (disconnectedNames.length === 0) {
    if (!reconnectedName) return null;
    return (
      <div className="pa-dc-banner pa-dc-banner--reconnected" role="status">
        <span className="pa-dc-banner-dot pa-dc-banner-dot--ok" aria-hidden />
        <span className="pa-dc-banner-text">{reconnectedName} reconnected</span>
      </div>
    );
  }

  const label = disconnectedNames.length === 1
    ? `${disconnectedNames[0]} disconnected`
    : `${disconnectedNames.length} players disconnected`;

  return (
    <div className="pa-dc-banner" role="status">
      <span className="pa-dc-banner-dot" aria-hidden />
      <span className="pa-dc-banner-text">
        {label} — reconnecting… <span className="pa-dc-banner-countdown">{secondsLeft}s</span>
      </span>
      {kickablePlayers && onKick && kickablePlayers.map(p => (
        <button
          key={p.id}
          className="pa-dc-banner-kick"
          aria-label={`Kick ${p.name}`}
          onClick={() => onKick(p.id)}
        >
          Kick {p.name}
        </button>
      ))}
    </div>
  );
}
