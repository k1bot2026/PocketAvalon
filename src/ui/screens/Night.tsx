import { useEffect } from 'react';
import type { NightBeat, Player, PlayerId } from '@/engine/types';
import { useTTS } from '@/hooks/useTTS';
import { useBeatTimer } from '@/hooks/useBeatTimer';
import { haptic } from '@/hooks/useHaptic';
import { NIGHT_SCRIPT } from './night-script';
import './Night.css';

export interface NightProps {
  beat: NightBeat;
  beatTimerSeconds: number;
  revealTimerSeconds: number;
  ttsEnabled: boolean;
  hapticsOnly: boolean;
  visiblePlayerIds: PlayerId[];
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  isHost: boolean;
  onAdvance: () => void;
}

const REVEAL_BEATS = new Set<NightBeat>([
  'NIGHT_EVIL_IDENTIFY',
  'NIGHT_MERLIN_WAKE',
  'NIGHT_PERCIVAL_WAKE',
  'NIGHT_SORCERER_WAKE',
  'NIGHT_LANCELOT_WAKE',
]);

export function Night({
  beat, beatTimerSeconds, revealTimerSeconds,
  ttsEnabled, hapticsOnly,
  visiblePlayerIds, players,
  isHost, onAdvance,
}: NightProps) {
  const { speak, cancel } = useTTS(ttsEnabled && !hapticsOnly);
  const durationSeconds = REVEAL_BEATS.has(beat) ? revealTimerSeconds : beatTimerSeconds;
  const { remaining } = useBeatTimer(durationSeconds * 1000, onAdvance);

  useEffect(() => {
    const text = NIGHT_SCRIPT[beat];
    if (hapticsOnly) {
      haptic('warn');
    } else {
      speak(text);
    }
    return () => cancel();
  }, [beat, hapticsOnly, speak, cancel]);

  const visibleSet = new Set(visiblePlayerIds);

  return (
    <div className="pa-night">
      <div className="pa-night-beat">{beat.replace(/_/g, ' ')}</div>
      <div className="pa-night-script">{NIGHT_SCRIPT[beat]}</div>

      {visiblePlayerIds.length > 0 && (
        <div className="pa-night-visible">
          <div className="pa-night-visible-label">You see</div>
          <div className="pa-night-visible-list">
            {players.filter(p => visibleSet.has(p.id)).map(p => (
              <div key={p.id} className="pa-night-visible-player">
                <span className="pa-night-dot" style={{ background: p.avatarColor }} />
                <span>{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pa-night-timer">
        <div className="pa-night-timer-bar" style={{ width: `${(remaining / (durationSeconds * 1000)) * 100}%` }} />
        <div className="pa-night-timer-seconds">{Math.ceil(remaining / 1000)}s</div>
      </div>

      {isHost && (
        <button className="pa-night-skip" onClick={onAdvance}>Advance beat</button>
      )}
    </div>
  );
}
