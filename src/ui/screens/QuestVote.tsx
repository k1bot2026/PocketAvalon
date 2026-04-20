import { useState } from 'react';
import './QuestVote.css';

export interface QuestVoteProps {
  canFail: boolean;
  teamSize: number;
  votesCastCount: number;
  failCount?: number; // revealed after tally
  onVote: (vote: 'success' | 'fail') => void;
}

export function QuestVote({ canFail, teamSize, votesCastCount, failCount, onVote }: QuestVoteProps) {
  const [myVote, setMyVote] = useState<'success' | 'fail' | null>(null);

  const cast = (v: 'success' | 'fail') => {
    if (myVote) return;
    setMyVote(v);
    onVote(v);
  };

  if (failCount != null) {
    return (
      <div className="pa-quest-vote">
        <h1>Quest Outcome</h1>
        <div className="pa-quest-reveal">
          <div className="pa-quest-reveal-fails" data-failed={failCount > 0}>
            {failCount === 0 ? 'No fail votes' : `${failCount} fail vote${failCount > 1 ? 's' : ''}`}
          </div>
          <div className="pa-quest-reveal-identity">(identities remain hidden)</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-quest-vote">
      <h1>Your Quest Vote</h1>
      <p className="pa-quest-vote-sub">Cast your secret vote. {canFail ? 'You may choose either.' : 'As an agent of good, you cannot fail the quest.'}</p>

      {!myVote ? (
        <div className="pa-quest-vote-buttons">
          <button className="pa-quest-vote-success" onClick={() => cast('success')} aria-label="success">
            <span className="pa-quest-vote-label">Success</span>
          </button>
          <button
            className="pa-quest-vote-fail"
            onClick={() => cast('fail')}
            disabled={!canFail}
            aria-label="fail"
          >
            <span className="pa-quest-vote-label">Fail</span>
          </button>
        </div>
      ) : (
        <div className="pa-quest-vote-waiting">
          <div className="pa-quest-vote-mine" data-vote={myVote}>Your vote is locked.</div>
          <div className="pa-quest-vote-progress">{votesCastCount}/{teamSize} votes in</div>
        </div>
      )}
    </div>
  );
}
