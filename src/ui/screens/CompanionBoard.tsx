import { useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { GameState, PlayerId } from '@/engine/types';
import './CompanionBoard.css';

export interface CompanionBoardProps {
  state: GameState;
  myPlayerId: PlayerId;
  isHost: boolean;
  onTally: (result: 'success' | 'fail') => void;
  onAssassinate: () => void;
}

export function CompanionBoard({ state, isHost, onTally, onAssassinate }: CompanionBoardProps) {
  const [leaderIndex, setLeaderIndex] = useState(state.leaderIndex);
  const [pendingSlot, setPendingSlot] = useState<number | null>(null);

  const successes = state.questResults.filter(r => r === 'success').length;
  const fails = state.questResults.filter(r => r === 'fail').length;
  const leaderPlayer = state.players[leaderIndex % state.players.length];

  function advanceLeader() {
    setLeaderIndex(i => (i + 1) % state.players.length);
  }

  function handleSlotTap(slot: number) {
    if (!isHost) return;
    const alreadyFilled = state.questResults[slot] != null;
    if (alreadyFilled) return;
    setPendingSlot(slot);
  }

  function confirmTally(result: 'success' | 'fail') {
    onTally(result);
    setPendingSlot(null);
  }

  return (
    <div className="pa-companion-board">
      <header className="pa-companion-header">
        <h1 className="pa-companion-title">Companion Mode</h1>
        <p className="pa-companion-subtitle">Tap a quest slot to record the outcome</p>
      </header>

      <section className="pa-companion-track" aria-label="Quest track">
        {Array.from({ length: 5 }, (_, i) => {
          const result = state.questResults[i];
          const isCurrent = result == null && state.questResults.slice(0, i).every(r => r != null);
          return (
            <button
              key={i}
              className="pa-companion-slot"
              data-result={result ?? 'empty'}
              data-current={isCurrent}
              aria-label={
                result === 'success' ? `Quest ${i + 1}: success`
                : result === 'fail' ? `Quest ${i + 1}: fail`
                : isCurrent ? `Quest ${i + 1}: tap to record`
                : `Quest ${i + 1}: pending`
              }
              onClick={() => handleSlotTap(i)}
              disabled={!isHost || result != null || !isCurrent}
            >
              <span className="pa-companion-slot-num">{i + 1}</span>
              {result === 'success' && <span className="pa-companion-slot-icon" aria-hidden>✦</span>}
              {result === 'fail' && <span className="pa-companion-slot-icon" aria-hidden>✗</span>}
            </button>
          );
        })}
      </section>

      <div className="pa-companion-score" aria-live="polite">
        <span className="pa-companion-score-good">Success: {successes}</span>
        <span className="pa-companion-score-sep">·</span>
        <span className="pa-companion-score-evil">Fail: {fails}</span>
      </div>

      <section className="pa-companion-leader" aria-label="Current leader">
        <div className="pa-companion-leader-label">Leader</div>
        <div className="pa-companion-leader-name">{leaderPlayer?.name ?? '—'}</div>
        <button className="pa-companion-leader-next" onClick={advanceLeader} aria-label="Next leader">
          Next leader →
        </button>
      </section>

      <section className="pa-companion-roster" aria-label="Players">
        {state.players.map((p, i) => (
          <div
            key={p.id}
            className="pa-companion-player"
            data-leader={i === leaderIndex % state.players.length}
            data-disconnected={p.disconnected}
            aria-label={`${p.name}${i === leaderIndex % state.players.length ? ' (leader)' : ''}${p.disconnected ? ' (disconnected)' : ''}`}
          >
            <div className="pa-companion-player-avatar" style={{ background: p.avatarColor }} aria-hidden>
              {p.name.charAt(0).toUpperCase()}
            </div>
            <div className="pa-companion-player-name">{p.name}</div>
            {i === leaderIndex % state.players.length && (
              <div className="pa-companion-player-crown" aria-hidden>♚</div>
            )}
          </div>
        ))}
      </section>

      {isHost && successes >= 3 && (
        <div className="pa-companion-actions">
          <Button variant="danger" onClick={onAssassinate}>
            Proceed to Assassination
          </Button>
        </div>
      )}

      {pendingSlot !== null && (
        <div className="pa-companion-tally-overlay" role="dialog" aria-label="Record quest result">
          <div className="pa-companion-tally-card">
            <h2>Quest {pendingSlot + 1} result?</h2>
            <div className="pa-companion-tally-buttons">
              <button
                className="pa-companion-tally-btn pa-companion-tally-success"
                onClick={() => confirmTally('success')}
                aria-label="Record success"
              >
                ✦ Success
              </button>
              <button
                className="pa-companion-tally-btn pa-companion-tally-fail"
                onClick={() => confirmTally('fail')}
                aria-label="Record fail"
              >
                ✗ Fail
              </button>
            </div>
            <button className="pa-companion-tally-cancel" onClick={() => setPendingSlot(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
