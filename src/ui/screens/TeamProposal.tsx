import { useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { Player, PlayerId } from '@/engine/types';
import './TeamProposal.css';

export interface TeamProposalProps {
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  requiredSize: number;
  isLeader: boolean;
  leaderName: string;
  onPropose?: (team: PlayerId[]) => void;
  onConfirm?: (team: PlayerId[]) => void;
}

export function TeamProposal({
  players, requiredSize, isLeader, leaderName, onPropose, onConfirm,
}: TeamProposalProps) {
  const [team, setTeam] = useState<PlayerId[]>([]);

  const toggle = (id: PlayerId) => {
    if (!isLeader) return;
    setTeam(prev => {
      const idx = prev.indexOf(id);
      let next: PlayerId[];
      if (idx >= 0) {
        next = prev.filter(x => x !== id);
      } else if (prev.length < requiredSize) {
        next = [...prev, id];
      } else {
        next = [...prev.slice(1), id];
      }
      onPropose?.(next);
      return next;
    });
  };

  const ready = team.length === requiredSize;

  return (
    <div className="pa-team-proposal">
      <header className="pa-team-proposal-header">
        <h1>Team Proposal</h1>
        <p>
          {!isLeader
            ? <>Waiting for <strong>{leaderName}</strong> to pick {requiredSize}.</>
            : <>Select {requiredSize} {requiredSize === 1 ? 'player' : 'players'} for the quest.</>}
        </p>
        <div className="pa-team-counter">{team.length}/{requiredSize}</div>
      </header>

      <div className="pa-team-grid" data-count={players.length}>
        {players.map(p => {
          const selected = team.includes(p.id);
          const order = team.indexOf(p.id);
          return (
            <button
              key={p.id}
              className="pa-team-avatar"
              data-selected={selected}
              disabled={!isLeader}
              onClick={() => toggle(p.id)}
              aria-pressed={selected}
              aria-label={`${p.name} ${selected ? 'selected' : 'not selected'}`}
            >
              <span className="pa-team-dot" style={{ background: p.avatarColor }} />
              <span className="pa-team-name">{p.name}</span>
              {selected && <span className="pa-team-order">{order + 1}</span>}
            </button>
          );
        })}
      </div>

      {isLeader && (
        <div className="pa-team-actions">
          <Button disabled={!ready} onClick={() => onConfirm?.(team)}>
            {ready ? 'Confirm Team' : `Pick ${requiredSize - team.length} more…`}
          </Button>
        </div>
      )}
    </div>
  );
}
