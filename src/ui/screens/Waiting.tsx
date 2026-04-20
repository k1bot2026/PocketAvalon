import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from '@/ui/primitives/Button';
import type { Player } from '@/engine/types';
import './Waiting.css';

export interface WaitingProps {
  roomCode: string;
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  targetCount: number;
  isHost: boolean;
  onStart?: () => void;
  joinUrl?: string;
}

export function Waiting({ roomCode, players, targetCount, isHost, onStart, joinUrl }: WaitingProps) {
  const [qr, setQr] = useState<string>('');

  useEffect(() => {
    const url = joinUrl ?? `${window.location.origin}?room=${roomCode}`;
    QRCode.toDataURL(url, { width: 256, margin: 1 })
      .then(setQr)
      .catch(() => setQr(''));
  }, [roomCode, joinUrl]);

  const ready = players.length >= targetCount;

  return (
    <div className="pa-waiting">
      <h1>Waiting Room</h1>

      <section className="pa-code-card">
        <div className="pa-code-label">Room code</div>
        <div className="pa-code">{roomCode}</div>
        {qr && <img src={qr} alt="Join QR code" className="pa-qr" />}
      </section>

      <section className="pa-players-card">
        <h2>Players <span className="pa-count">{players.length}/{targetCount}</span></h2>
        <ul className="pa-players-list">
          {players.map(p => (
            <li key={p.id} className="pa-player-row">
              <span className="pa-player-dot" style={{ background: p.avatarColor }} />
              <span className="pa-player-name">{p.name}</span>
            </li>
          ))}
        </ul>
      </section>

      {isHost && (
        <div className="pa-actions">
          <Button disabled={!ready} onClick={onStart}>
            {ready ? 'Start Game' : `Waiting for ${targetCount - players.length} more…`}
          </Button>
        </div>
      )}
    </div>
  );
}
