import { useEffect, useRef, useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import { RulesHelp } from './RulesHelp';
import './Lobby.css';

const COLORS = ['#B8922E', '#7A1C1E', '#5AA068', '#4B6E9E', '#9A5AB0', '#C8944B', '#468E8E', '#D45E5E'];

const STORAGE_NAME = 'pa.lobby.name';
const STORAGE_COLOR = 'pa.lobby.color';

function readStored(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  try {
    return localStorage?.getItem?.(key) ?? fallback;
  } catch { return fallback; }
}

export interface LobbyProps {
  onHost: (me: { id: string; name: string; avatarColor: string }) => void;
  onJoin: (roomCode: string, me: { id: string; name: string; avatarColor: string }) => void;
  initialRoomCode?: string | null;
}

export function Lobby({ onHost, onJoin, initialRoomCode }: LobbyProps) {
  const [name, setName] = useState(() => readStored(STORAGE_NAME, ''));
  const [color, setColor] = useState(() => readStored(STORAGE_COLOR, COLORS[0]!));
  const [roomCode, setRoomCode] = useState(() => (initialRoomCode ?? '').toUpperCase());
  const [joining, setJoining] = useState(() => !!initialRoomCode);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      nameInputRef.current?.focus();
    }
  }, [initialRoomCode]);

  // Deep-link auto-join: if a QR scan brought us here with a room code AND
  // we already have a stored name, skip the Lobby tap entirely and go
  // straight into the client session. First-timers (no stored name) still
  // see the name input and tap Join manually.
  useEffect(() => {
    if (!initialRoomCode) return;
    const stored = readStored(STORAGE_NAME, '');
    if (stored.trim().length === 0) return;
    const code = initialRoomCode.toUpperCase();
    if (code.length !== 6) return;
    onJoin(code, {
      id: crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now()}`,
      name: stored.trim(),
      avatarColor: readStored(STORAGE_COLOR, COLORS[0]!),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once on mount when deep-linked
  }, []);

  const persist = (nextName: string, nextColor: string) => {
    try {
      localStorage?.setItem?.(STORAGE_NAME, nextName);
      localStorage?.setItem?.(STORAGE_COLOR, nextColor);
    } catch { /* no storage available */ }
  };

  const me = () => ({
    id: crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now()}`,
    name: name.trim(),
    avatarColor: color,
  });

  const canProceed = name.trim().length > 0;

  return (
    <div className="pa-lobby">
      <RulesHelp />
      <header className="pa-lobby-header">
        <div className="pa-lobby-sigil" aria-hidden>✦</div>
        <h1>PocketAvalon</h1>
        <p>The shadowy courts of King Arthur, in your pocket.</p>
      </header>

      <label className="pa-lobby-field">
        <span>Your name</span>
        <input
          ref={nameInputRef}
          type="text"
          value={name}
          maxLength={16}
          placeholder="Enter your name"
          onChange={(e) => { setName(e.target.value); persist(e.target.value, color); }}
          aria-label="Your name"
          autoFocus={!name}
        />
      </label>

      <div className="pa-lobby-field">
        <span>Avatar colour</span>
        <div className="pa-lobby-colors" role="radiogroup" aria-label="Avatar colour">
          {COLORS.map((c) => (
            <button
              key={c}
              className="pa-lobby-color"
              style={{ background: c }}
              data-selected={c === color}
              aria-label={c}
              aria-checked={c === color}
              role="radio"
              onClick={() => { setColor(c); persist(name, c); }}
            />
          ))}
        </div>
      </div>

      {!joining ? (
        <div className="pa-lobby-actions">
          <Button disabled={!canProceed} onClick={() => onHost(me())}>Host a Game</Button>
          <Button variant="secondary" disabled={!canProceed} onClick={() => setJoining(true)}>Join a Game</Button>
        </div>
      ) : (
        <div className="pa-lobby-join">
          <label className="pa-lobby-field">
            <span>Room code</span>
            <input
              type="text"
              value={roomCode}
              maxLength={6}
              placeholder="ABCDEF"
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              aria-label="Room code"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
            />
          </label>
          <div className="pa-lobby-actions">
            <Button
              disabled={!canProceed || roomCode.length !== 6}
              onClick={() => onJoin(roomCode, me())}
            >Join</Button>
            <Button variant="ghost" onClick={() => setJoining(false)}>Back</Button>
          </div>
        </div>
      )}
    </div>
  );
}
