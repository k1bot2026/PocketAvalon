import { useState } from 'react';
import { Sheet } from '@/ui/primitives/Sheet';
import { Button } from '@/ui/primitives/Button';
import type { Phase } from '@/engine/types';
import './LeaderOverlay.css';

export interface LeaderOverlayProps {
  isLeader: boolean;
  phase: Phase;
  paused: boolean;
  onAdvanceBeat?: () => void;
  onSkipNarration?: () => void;
  onPauseToggle?: () => void;
  onKick?: () => void;
}

export function LeaderOverlay({
  isLeader, phase, paused,
  onAdvanceBeat, onSkipNarration, onPauseToggle, onKick,
}: LeaderOverlayProps) {
  const [open, setOpen] = useState(false);
  if (!isLeader) return null;

  const isNight = phase === 'NIGHT_PHASE';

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
      </Sheet>
    </>
  );
}
