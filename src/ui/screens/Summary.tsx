import { Button } from '@/ui/primitives/Button';
import type { Allegiance, GameState, Role } from '@/engine/types';
import './Summary.css';

export interface SummaryProps {
  state: Pick<GameState, 'winner' | 'players' | 'questResults' | 'rejectsThisRound' | 'quests'>;
  /** Machine-readable reason for the outcome */
  reason: 'three-quests' | 'three-fails' | 'assassination' | 'five-rejects';
  onPlayAgain?: () => void;
}

const ROLE_NAMES: Record<Role, string> = {
  merlin: 'Merlin', percival: 'Percival', 'loyal-servant': 'Loyal Servant',
  assassin: 'Assassin', morgana: 'Morgana', mordred: 'Mordred', oberon: 'Oberon',
  minion: 'Minion', sorcerer: 'Sorcerer',
  'lancelot-good': 'Loyal Lancelot', 'lancelot-evil': 'Evil Lancelot',
  'cleric': 'Cleric', 'lunatic': 'Lunatic', 'brute': 'Brute',
  'revealer': 'Revealer', 'trickster': 'Trickster', 'troublemaker': 'Troublemaker',
  'untrustworthy-servant': 'Untrustworthy Servant',
};

function reasonText(reason: SummaryProps['reason'], winner: Allegiance | undefined): string {
  switch (reason) {
    case 'three-quests':    return 'Three quests succeeded.';
    case 'three-fails':     return 'Three quests failed.';
    case 'assassination':   return winner === 'evil' ? 'Merlin was assassinated.' : 'The Assassin struck the wrong target.';
    case 'five-rejects':    return 'Five consecutive teams were rejected — evil wins.';
  }
}

export function Summary({ state, reason, onPlayAgain }: SummaryProps) {
  const winner = state.winner ?? 'good';
  return (
    <div className="pa-summary" data-winner={winner}>
      <header className="pa-summary-banner">
        <div className="pa-summary-winner">{winner === 'good' ? 'Good prevails' : 'Evil triumphs'}</div>
        <div className="pa-summary-reason">{reasonText(reason, state.winner)}</div>
      </header>

      <div className="pa-summary-body">
        <section className="pa-summary-section">
          <h2>Roles</h2>
          <ul className="pa-summary-roles">
            {state.players.map(p => (
              <li key={p.id} className="pa-summary-role" data-allegiance={p.allegiance}>
                <span className="pa-summary-dot" style={{ background: p.avatarColor }} />
                <span className="pa-summary-player-name">{p.name}</span>
                <span className="pa-summary-role-name">{ROLE_NAMES[p.role]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="pa-summary-section">
          <h2>Quests</h2>
          <ol className="pa-summary-quests">
            {state.questResults.map((r, i) => (
              <li key={i} data-result={r ?? 'pending'}>
                Quest {i + 1} — {r === 'success' ? 'Success' : r === 'fail' ? 'Fail' : '—'}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {onPlayAgain && (
        <div className="pa-summary-actions">
          <Button onClick={onPlayAgain}>Play again with same roster</Button>
        </div>
      )}
    </div>
  );
}
