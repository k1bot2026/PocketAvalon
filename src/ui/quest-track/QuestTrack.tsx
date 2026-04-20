import type { GameState, Player } from '@/engine/types';
import './QuestTrack.css';

export interface QuestTrackProps {
  state: Pick<GameState, 'questResults' | 'rejectsThisRound' | 'leaderIndex' | 'players' | 'ladyHolderId' | 'currentRound' | 'config'>;
}

export function QuestTrack({ state }: QuestTrackProps) {
  const leader: Player | undefined = state.players[state.leaderIndex];

  return (
    <div className="pa-quest-track">
      <div className="pa-quest-circles">
        {state.questResults.map((r, i) => {
          const n = i + 1;
          const isCurrent = n === state.currentRound;
          return (
            <div
              key={i}
              className="pa-quest-circle"
              data-result={r ?? 'pending'}
              data-current={isCurrent}
              aria-label={`Quest ${n} ${r ?? 'pending'}`}
            >
              {n}
            </div>
          );
        })}
      </div>

      <div className="pa-reject-track">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="pa-reject-dot"
            data-filled={i < state.rejectsThisRound}
            data-danger={i === 4}
            aria-label={i === 4 ? 'final reject (evil wins)' : `reject ${i + 1}`}
          />
        ))}
      </div>

      {leader && (
        <div className="pa-leader-badge">
          <span className="pa-leader-halo" style={{ background: leader.avatarColor }} />
          <span>Leader: {leader.name}</span>
        </div>
      )}

      {state.config.modules.ladyOfTheLake && state.ladyHolderId && (
        <div className="pa-lady-marker">Lady: {state.players.find(p => p.id === state.ladyHolderId)?.name ?? '—'}</div>
      )}
    </div>
  );
}
