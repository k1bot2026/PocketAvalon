import { useEffect, useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { Player, PlayerId } from '@/engine/types';
import './TeamVote.css';

export interface TeamVoteProps {
  proposedTeam: PlayerId[];
  players: Array<Pick<Player, 'id' | 'name' | 'avatarColor'>>;
  totalVoters: number;
  votesCastCount: number;
  reveal?: Record<PlayerId, 'approve' | 'reject'>;
  onVote: (vote: 'approve' | 'reject') => void;
  onContinue?: () => void;
}

const AUTO_CONTINUE_MS = 4500;

export function TeamVote({
  proposedTeam, players, totalVoters, votesCastCount, reveal, onVote, onContinue,
}: TeamVoteProps) {
  const [myVote, setMyVote] = useState<'approve' | 'reject' | null>(null);
  const [autoCountdown, setAutoCountdown] = useState(Math.ceil(AUTO_CONTINUE_MS / 1000));

  useEffect(() => {
    if (!reveal || !onContinue) return;
    let remaining = AUTO_CONTINUE_MS;
    const tick = 250;
    const h = setInterval(() => {
      remaining -= tick;
      setAutoCountdown(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining <= 0) {
        clearInterval(h);
        onContinue();
      }
    }, tick);
    return () => clearInterval(h);
  }, [reveal, onContinue]);

  const cast = (v: 'approve' | 'reject') => {
    if (myVote) return;
    setMyVote(v);
    onVote(v);
  };

  const teamPlayers = players.filter(p => proposedTeam.includes(p.id));

  if (reveal) {
    const approvals = Object.values(reveal).filter(v => v === 'approve').length;
    const approved = approvals > Object.values(reveal).length / 2;
    return (
      <div className="pa-team-vote">
        <h1>{approved ? 'Team approved' : 'Team rejected'}</h1>
        <div className="pa-team-vote-reveal-summary" data-approved={approved}>
          {approvals} approve · {Object.values(reveal).length - approvals} reject
        </div>
        <div className="pa-team-vote-reveal">
          {players.map(p => (
            <div key={p.id} className="pa-team-vote-card" data-vote={reveal[p.id] ?? 'pending'}>
              <span className="pa-team-vote-dot" style={{ background: p.avatarColor }} />
              <span className="pa-team-vote-player">{p.name}</span>
              <span className="pa-team-vote-badge">{reveal[p.id] ?? '—'}</span>
            </div>
          ))}
        </div>
        {onContinue && (
          <div className="pa-team-vote-continue">
            <Button onClick={onContinue}>Continue</Button>
            <div className="pa-team-vote-progress">auto-advance in {autoCountdown}s</div>
          </div>
        )}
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
