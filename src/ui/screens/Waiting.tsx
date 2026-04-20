import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from '@/ui/primitives/Button';
import { useToast } from '@/hooks/useToast';
import type { Player } from '@/engine/types';
import './Waiting.css';

export interface WaitingProps {
  roomCode: string;
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  targetCount: number;
  isHost: boolean;
  onStart?: () => void;
  onLeave?: () => void;
  onAddBot?: () => void;
  onFillBots?: () => void;
  joinUrl?: string;
  /** Shown on client side when no host-state has arrived yet. */
  connecting?: boolean;
}

export function Waiting({
  roomCode, players, targetCount, isHost, onStart, onLeave, onAddBot, onFillBots, joinUrl, connecting,
}: WaitingProps) {
  const [qr, setQr] = useState<string>('');
  const { show } = useToast();

  useEffect(() => {
    const url = joinUrl ?? `${window.location.origin}?room=${roomCode}`;
    QRCode.toDataURL(url, { width: 256, margin: 1 })
      .then(setQr)
      .catch(() => setQr(''));
  }, [roomCode, joinUrl]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      show('Room code copied', 'success');
    } catch {
      show('Copy failed — select the code manually', 'warn');
    }
  };

  const ready = players.length >= targetCount;
  const remaining = Math.max(0, targetCount - players.length);

  return (
    <div className="pa-waiting">
      <header className="pa-waiting-top">
        {onLeave && (
          <button className="pa-backlink" onClick={onLeave} aria-label="Leave room">← Leave</button>
        )}
        <h1>Waiting Room</h1>
      </header>

      <section className="pa-code-card">
        <div className="pa-code-label">Room code</div>
        <button
          className="pa-code"
          onClick={copyCode}
          aria-label={`Copy room code ${roomCode}`}
          title="Tap to copy"
        >
          {roomCode}
        </button>
        {qr && <img src={qr} alt="Join QR code" className="pa-qr" />}
        <div className="pa-code-hint">Others scan the QR or type the code on the Join screen.</div>
      </section>

      <section className="pa-players-card">
        <h2>
          Players
          <span className="pa-count" data-full={ready}>{players.length}/{targetCount}</span>
        </h2>
        <ul className="pa-players-list">
          {players.map(p => (
            <li key={p.id} className="pa-player-row">
              <span className="pa-player-dot" style={{ background: p.avatarColor }} />
              <span className="pa-player-name">{p.name}</span>
            </li>
          ))}
          {connecting && players.length === 0 && (
            <li className="pa-player-connecting">
              <span className="pa-spinner" aria-hidden />
              Connecting to room…
            </li>
          )}
          {!connecting && remaining > 0 && Array.from({ length: remaining }).map((_, i) => (
            <li key={`ghost-${i}`} className="pa-player-ghost">
              <span className="pa-player-dot-ghost" />
              <span>Empty seat</span>
            </li>
          ))}
        </ul>
      </section>

      {isHost && (onAddBot || onFillBots) && remaining > 0 && (
        <section className="pa-dev-card" aria-label="Solo testing">
          <div className="pa-dev-label">Solo testing</div>
          <div className="pa-dev-actions">
            {onAddBot && (
              <Button variant="ghost" size="md" onClick={onAddBot}>+ Add bot</Button>
            )}
            {onFillBots && (
              <Button variant="ghost" size="md" onClick={onFillBots}>Fill seats ({remaining})</Button>
            )}
          </div>
        </section>
      )}

      {isHost && (
        <div className="pa-actions">
          <Button disabled={!ready} onClick={onStart}>
            {ready ? 'Start Game' : `Waiting for ${remaining} more…`}
          </Button>
        </div>
      )}
      {!isHost && !connecting && (
        <div className="pa-waiting-footer">
          <span className="pa-spinner" aria-hidden /> Waiting for the host to start…
        </div>
      )}
    </div>
  );
}
