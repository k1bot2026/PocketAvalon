import { useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { Player, PlayerId } from '@/engine/types';
import './Assassination.css';

export interface AssassinationProps {
  isAssassin: boolean;
  assassinName: string;
  /** All good-allegiance candidates, as known to the Assassin from night visibility. */
  candidates: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  onAssassinate: (targetId: PlayerId) => void;
}

export function Assassination({ isAssassin, assassinName, candidates, onAssassinate }: AssassinationProps) {
  const [target, setTarget] = useState<PlayerId | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (!isAssassin) {
    return (
      <div className="pa-assassin">
        <h1>Assassination</h1>
        <p className="pa-assassin-status">Good has won three quests. <strong>{assassinName}</strong> is choosing…</p>
      </div>
    );
  }

  const commit = () => {
    if (!target) return;
    onAssassinate(target);
  };

  return (
    <div className="pa-assassin">
      <h1>The Final Shot</h1>
      <p className="pa-assassin-status">
        Good has won three quests. Kill Merlin now and evil still wins.
      </p>

      <div className="pa-assassin-grid">
        {candidates.map(p => (
          <button
            key={p.id}
            className="pa-assassin-target"
            data-selected={target === p.id}
            onClick={() => setTarget(p.id)}
            aria-pressed={target === p.id}
          >
            <span className="pa-assassin-dot" style={{ background: p.avatarColor }} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      <div className="pa-assassin-actions">
        {!confirming ? (
          <Button variant="danger" disabled={!target} onClick={() => setConfirming(true)}>
            Mark for Execution
          </Button>
        ) : (
          <>
            <div className="pa-assassin-confirm">Last chance. This is final.</div>
            <Button variant="danger" onClick={commit}>Kill</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Back</Button>
          </>
        )}
      </div>
    </div>
  );
}
