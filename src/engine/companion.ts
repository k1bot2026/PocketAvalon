import type { GameState, QuestResult } from './types';
import { shouldEnterRecruitment } from './recruitment';

export function tallyCompanionQuest(s: GameState, result: QuestResult): GameState {
  if (s.phase !== 'COMPANION_GAME') throw new Error(`tallyCompanionQuest in phase ${s.phase}`);

  const nextResults = [...s.questResults];
  const slot = nextResults.findIndex(r => r === null);
  if (slot === -1) throw new Error('all quest slots already filled');
  nextResults[slot] = result;

  const successes = nextResults.filter(r => r === 'success').length;
  const fails = nextResults.filter(r => r === 'fail').length;

  const next: GameState = { ...s, questResults: nextResults };

  if (fails >= 3) return { ...next, phase: 'GAME_OVER', winner: 'evil' };

  if (successes >= 3) {
    const hasAssassin = s.players.some(p => p.role === 'assassin' && !p.disconnected);
    if (!hasAssassin) return { ...next, phase: 'GAME_OVER', winner: 'good' };
    if (shouldEnterRecruitment(next)) return { ...next, phase: 'RECRUITMENT' };
    return { ...next, phase: 'ASSASSINATION' };
  }

  return next; // still COMPANION_GAME
}
