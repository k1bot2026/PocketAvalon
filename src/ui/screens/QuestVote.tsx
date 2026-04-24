import { useEffect, useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import { VoteCard } from '@/ui/cards/VoteCard';
import type { QuestResult } from '@/engine/types';
import './QuestVote.css';

export interface QuestVoteProps {
  canFail: boolean;
  /** False for Lunatic — they must vote Fail, cannot vote Success. */
  canSuccess?: boolean;
  /** Overrides the default "cannot fail" subtitle (e.g. for Brute on quest 4+). */
  canFailHint?: string;
  teamSize: number;
  votesCastCount: number;
  /** If set, we are in the resolved-reveal view (read-only). */
  failCount?: number;
  result?: QuestResult;
  questNumber?: number;
  canUseMagicToken?: boolean;
  onVote: (vote: 'success' | 'fail') => void;
  onContinue?: () => void;
  onUseMagicToken?: () => void;
}

const AUTO_CONTINUE_MS = 5000;

export function QuestVote({
  canFail, canSuccess = true, canFailHint, teamSize, votesCastCount,
  failCount, result, questNumber,
  canUseMagicToken,
  onVote, onContinue, onUseMagicToken,
}: QuestVoteProps) {
  const [myVote, setMyVote] = useState<'success' | 'fail' | null>(null);
  const [autoCountdown, setAutoCountdown] = useState(Math.ceil(AUTO_CONTINUE_MS / 1000));

  useEffect(() => {
    if (failCount == null || !onContinue) return;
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
  }, [failCount, onContinue]);

  const cast = (v: 'success' | 'fail') => {
    if (myVote) return;
    setMyVote(v);
    onVote(v);
  };

  function subtitle(): string {
    if (!canSuccess) return 'As the Lunatic, you must vote to fail the quest.';
    if (!canFail) return canFailHint ?? 'As an agent of good, you cannot fail the quest.';
    return 'Cast your secret vote.';
  }

  if (failCount != null) {
    const succeeded = result === 'success';
    return (
      <div className="pa-quest-vote">
        <h1>{questNumber ? `Quest ${questNumber} — ` : ''}{succeeded ? 'Succeeded' : 'Failed'}</h1>
        <div className="pa-quest-reveal" data-result={result ?? 'success'}>
          <div className="pa-quest-reveal-glyph" aria-hidden>
            {succeeded ? '✦' : '☠'}
          </div>
          <div className="pa-quest-reveal-fails" data-failed={failCount > 0}>
            {failCount === 0
              ? 'No fail votes were cast.'
              : `${failCount} fail vote${failCount > 1 ? 's' : ''} cast.`}
          </div>
          <div className="pa-quest-reveal-identity">Identities remain hidden.</div>
          {canUseMagicToken && onUseMagicToken && (
            <div className="pa-quest-magic-token">
              <div className="pa-quest-magic-label">✶ You hold the Sorcerer's magic token</div>
              <Button variant="danger" onClick={onUseMagicToken}>Reverse this quest</Button>
            </div>
          )}
          {onContinue && (
            <div className="pa-quest-reveal-continue">
              <Button onClick={onContinue}>Continue</Button>
              <div className="pa-quest-vote-progress">auto-advance in {autoCountdown}s</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pa-quest-vote">
      <h1>Your Quest Vote</h1>
      <p className="pa-quest-vote-sub">{subtitle()}</p>

      {!myVote ? (
        <div className="pa-quest-vote-buttons">
          <VoteCard variant="success" disabled={!canSuccess} onSelect={() => cast('success')} />
          <VoteCard variant="fail" disabled={!canFail} onSelect={() => cast('fail')} />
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
