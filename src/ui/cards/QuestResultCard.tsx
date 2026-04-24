import type { QuestResult } from '@/engine/types';
import './QuestResultCard.css';

interface QuestResultCardProps {
  result: QuestResult;
  failCount: number;
}

export function QuestResultCard({ result, failCount }: QuestResultCardProps) {
  const isSuccess = result === 'success';

  return (
    <div className="pa-quest-result-card" data-result={result}>
      <img
        className="pa-quest-result-art"
        src={`/cards/quest/${result}.svg`}
        alt={isSuccess ? 'Quest succeeded' : 'Quest failed'}
      />
      <div className="pa-quest-result-label" data-testid="quest-result-label">
        {isSuccess ? 'Quest Succeeded' : 'Quest Failed'}
      </div>
      {failCount > 0 && (
        <div className="pa-quest-result-fail-count" data-testid="quest-result-fail-count">
          {failCount}
        </div>
      )}
    </div>
  );
}
