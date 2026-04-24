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
  'NIGHT_CLERIC_THUMB_CHECK',
]);

const BEAT_GLYPH: Record<NightBeat, string> = {
  NIGHT_ALL_CLOSE: '☾',
  NIGHT_EVIL_WAKE: '☠',
  NIGHT_EVIL_IDENTIFY: '☠',
  NIGHT_EVIL_SLEEP: '☠',
  NIGHT_THUMBS_UP: '☝',
  NIGHT_MERLIN_WAKE: '✧',
  NIGHT_THUMBS_DOWN: '☟',
  NIGHT_MERLIN_SLEEP: '✧',
  NIGHT_PERCIVAL_CANDIDATES: '☆',
  NIGHT_PERCIVAL_WAKE: '☆',
  NIGHT_PERCIVAL_SLEEP: '☆',
  NIGHT_SORCERER_WAKE: '✶',
  NIGHT_SORCERER_SLEEP: '✶',
  NIGHT_LANCELOT_WAKE: '⚔',
  NIGHT_LANCELOT_SLEEP: '⚔',
  NIGHT_CLERIC_THUMB_CHECK: '✙',
  NIGHT_ALL_WAKE: '☀',
};

const BEAT_TITLE: Record<NightBeat, string> = {
  NIGHT_ALL_CLOSE: 'Eyes close',
  NIGHT_EVIL_WAKE: 'Evil wakes',
  NIGHT_EVIL_IDENTIFY: 'Evil regards itself',
  NIGHT_EVIL_SLEEP: 'Evil sleeps',
  NIGHT_THUMBS_UP: 'Minions raise a thumb',
  NIGHT_MERLIN_WAKE: 'Merlin wakes',
  NIGHT_THUMBS_DOWN: 'Minions lower their thumbs',
  NIGHT_MERLIN_SLEEP: 'Merlin sleeps',
  NIGHT_PERCIVAL_CANDIDATES: 'Merlin and Morgana reveal themselves',
  NIGHT_PERCIVAL_WAKE: 'Percival wakes',
  NIGHT_PERCIVAL_SLEEP: 'Percival sleeps',
  NIGHT_SORCERER_WAKE: 'The Sorcerer wakes',
  NIGHT_SORCERER_SLEEP: 'The Sorcerer sleeps',
  NIGHT_LANCELOT_WAKE: 'The Lancelots acknowledge',
  NIGHT_LANCELOT_SLEEP: 'The Lancelots sleep',
  NIGHT_CLERIC_THUMB_CHECK: 'The Cleric observes',
  NIGHT_ALL_WAKE: 'Dawn breaks',
};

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
  const isReveal = REVEAL_BEATS.has(beat);
  const progress = remaining / (durationSeconds * 1000);

  return (
    <div className="pa-night" data-reveal={isReveal}>
      <div className="pa-night-embers" aria-hidden>
        <div className="pa-night-ember" style={{ '--delay': '0s' } as React.CSSProperties} />
        <div className="pa-night-ember" style={{ '--delay': '2s' } as React.CSSProperties} />
        <div className="pa-night-ember" style={{ '--delay': '4s' } as React.CSSProperties} />
        <div className="pa-night-ember" style={{ '--delay': '6s' } as React.CSSProperties} />
        <div className="pa-night-ember" style={{ '--delay': '8s' } as React.CSSProperties} />
      </div>

      <div className="pa-night-glyph" aria-hidden>{BEAT_GLYPH[beat]}</div>
      <div className="pa-night-beat">{BEAT_TITLE[beat]}</div>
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

      <div className="pa-night-timer" aria-label={`${Math.ceil(remaining / 1000)} seconds remaining`}>
        <div className="pa-night-timer-bar" style={{ width: `${progress * 100}%` }} />
        <div className="pa-night-timer-seconds">{Math.ceil(remaining / 1000)}s</div>
      </div>

      {isHost && (
        <button className="pa-night-skip" onClick={onAdvance}>Advance beat</button>
      )}
    </div>
  );
}
