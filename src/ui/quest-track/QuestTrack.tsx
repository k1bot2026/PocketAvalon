import type { GameState, Player } from '@/engine/types';
import './QuestTrack.css';

export interface QuestTrackProps {
  state: Pick<GameState, 'questResults' | 'rejectsThisRound' | 'leaderIndex' | 'players' | 'ladyHolderId' | 'currentRound' | 'config'>;
}

export function QuestTrack({ state }: QuestTrackProps) {
  const leader: Player | undefined = state.players[state.leaderIndex];
  const ladyHolder = state.config.modules.ladyOfTheLake && state.ladyHolderId
    ? state.players.find(p => p.id === state.ladyHolderId)
    : null;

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

      <div className="pa-quest-meta">
        {leader && (
          <div className="pa-leader-badge">
            <span className="pa-leader-halo" style={{ background: leader.avatarColor }} />
            <span className="pa-leader-name">{leader.name}</span>
          </div>
        )}

        <div
          className="pa-reject-track"
          aria-label={`Rejects this round: ${state.rejectsThisRound} of 5`}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="pa-reject-dot"
              data-filled={i < state.rejectsThisRound}
              data-danger={i === 4}
            />
          ))}
        </div>

        {ladyHolder && (
          <div className="pa-lady-marker" title={`Lady of the Lake: ${ladyHolder.name}`}>
            ⚱ {ladyHolder.name}
          </div>
        )}
      </div>
    </div>
  );
}
