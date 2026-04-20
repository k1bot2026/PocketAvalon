import { useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import { Sheet } from '@/ui/primitives/Sheet';
import type { Allegiance, Player, PlayerId } from '@/engine/types';
import './Lady.css';

export interface LadyProps {
  holderName: string;
  isHolder: boolean;
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  excluded: PlayerId[]; // previous holders + holder themself
  revealedAllegiance?: Allegiance | null;
  onPick: (targetId: PlayerId) => void;
  onDismiss: () => void;
}

export function Lady({
  holderName, isHolder, players, excluded, revealedAllegiance, onPick, onDismiss,
}: LadyProps) {
  const [target, setTarget] = useState<PlayerId | null>(null);
  const excludedSet = new Set(excluded);
  const candidates = players.filter(p => !excludedSet.has(p.id));

  if (!isHolder) {
    return (
      <div className="pa-lady">
        <h1>Lady of the Lake</h1>
        <p className="pa-lady-status"><strong>{holderName}</strong> is inspecting someone's allegiance.</p>
      </div>
    );
  }

  return (
    <div className="pa-lady">
      <h1>Lady of the Lake</h1>
      <p className="pa-lady-status">Choose a player. You will learn whether they are good or evil.</p>

      <div className="pa-lady-grid">
        {candidates.map(p => (
          <button
            key={p.id}
            className="pa-lady-candidate"
            data-selected={target === p.id}
            onClick={() => setTarget(p.id)}
            aria-pressed={target === p.id}
          >
            <span className="pa-lady-dot" style={{ background: p.avatarColor }} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      <div className="pa-lady-actions">
        <Button disabled={!target || revealedAllegiance != null} onClick={() => target && onPick(target)}>
          Inspect
        </Button>
      </div>

      <Sheet open={revealedAllegiance != null} onClose={onDismiss} title="Revelation" dismissible={false}>
        <div className="pa-lady-reveal" data-allegiance={revealedAllegiance ?? 'good'}>
          {revealedAllegiance === 'evil' ? 'They serve the darkness.' : 'They serve the light.'}
        </div>
        <Button variant="secondary" onClick={onDismiss}>Dismiss</Button>
      </Sheet>
    </div>
  );
}
