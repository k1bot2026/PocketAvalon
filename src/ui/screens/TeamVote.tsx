import { useState } from 'react';
import type { Player, PlayerId } from '@/engine/types';
import './TeamVote.css';

export interface TeamVoteProps {
  proposedTeam: PlayerId[];
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  totalVoters: number;
  votesCastCount: number;
  reveal?: Record<PlayerId, 'approve' | 'reject'>;
  onVote: (vote: 'approve' | 'reject') => void;
}

export function TeamVote({
  proposedTeam, players, totalVoters, votesCastCount, reveal, onVote,
}: TeamVoteProps) {
  const [myVote, setMyVote] = useState<'approve' | 'reject' | null>(null);

  const cast = (v: 'approve' | 'reject') => {
    if (myVote) return;
    setMyVote(v);
    onVote(v);
  };

  const teamPlayers = players.filter(p => proposedTeam.includes(p.id));

  if (reveal) {
    return (
      <div className="pa-team-vote">
        <h1>Votes</h1>
        <div className="pa-team-vote-reveal">
          {players.map(p => (
            <div key={p.id} className="pa-team-vote-card" data-vote={reveal[p.id] ?? 'pending'}>
              <span className="pa-team-vote-dot" style={{ background: p.avatarColor }} />
              <span className="pa-team-vote-player">{p.name}</span>
              <span className="pa-team-vote-badge">{reveal[p.id] ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pa-team-vote">
      <h1>Approve the Team?</h1>
      <div className="pa-team-vote-team">
        {teamPlayers.map(p => (
          <div key={p.id} className="pa-team-vote-member">
            <span className="pa-team-vote-dot" style={{ background: p.avatarColor }} />
            <span>{p.name}</span>
          </div>
        ))}
      </div>

      {!myVote ? (
        <div className="pa-team-vote-buttons">
          <button className="pa-team-vote-approve" onClick={() => cast('approve')} aria-label="approve">
            <span className="pa-team-vote-label">Approve</span>
          </button>
          <button className="pa-team-vote-reject" onClick={() => cast('reject')} aria-label="reject">
            <span className="pa-team-vote-label">Reject</span>
          </button>
        </div>
      ) : (
        <div className="pa-team-vote-waiting">
          <div className="pa-team-vote-mine" data-vote={myVote}>You voted: {myVote}</div>
          <div className="pa-team-vote-progress">{votesCastCount}/{totalVoters} votes in</div>
        </div>
      )}
    </div>
  );
}
