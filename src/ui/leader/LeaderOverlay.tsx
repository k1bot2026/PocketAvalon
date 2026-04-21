import { useState } from 'react';
import { Sheet } from '@/ui/primitives/Sheet';
import { Button } from '@/ui/primitives/Button';
import type { Phase, Player } from '@/engine/types';
import './LeaderOverlay.css';

export interface LeaderOverlayProps {
  isLeader: boolean;
  phase: Phase;
  paused: boolean;
  onAdvanceBeat?: () => void;
  onSkipNarration?: () => void;
  onPauseToggle?: () => void;
  onKick?: () => void;
  kickables?: Player[];
  onKickPlayer?: (targetId: string) => void;
}

export function LeaderOverlay({
  isLeader, phase, paused,
  onAdvanceBeat, onSkipNarration, onPauseToggle, onKick,
  kickables = [], onKickPlayer,
}: LeaderOverlayProps) {
  const [open, setOpen] = useState(false);
  if (!isLeader) return null;

  const isNight = phase === 'NIGHT_PHASE';
  const showKickSection = !!onKickPlayer && kickables.length > 0;

  return (
    <>
      <button
        className="pa-leader-crown"
        onClick={() => setOpen(true)}
        aria-label="Leader actions"
      >
        ♛
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Leader actions">
        {isNight && (
          <Button variant="secondary" onClick={() => { setOpen(false); onAdvanceBeat?.(); }}>
            Advance beat
          </Button>
        )}
        {isNight && (
          <Button variant="ghost" onClick={() => { setOpen(false); onSkipNarration?.(); }}>
            Skip narration line
          </Button>
        )}
        <Button variant="ghost" onClick={() => { setOpen(false); onPauseToggle?.(); }}>
          {paused ? 'Resume' : 'Pause'}
        </Button>
        {onKick && (
          <Button variant="danger" onClick={() => { setOpen(false); onKick(); }}>
            Kick a player
          </Button>
        )}
        {showKickSection && (
          <div className="leader-overlay__kick">
            <p>Verlaten spelers uit spel halen:</p>
            {kickables.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setOpen(false); onKickPlayer?.(p.id); }}
              >
                Kick {p.name}
              </button>
            ))}
          </div>
        )}
      </Sheet>
    </>
  );
}
