import type { GameState, PlayerId } from './types';

export function shouldEnterRecruitment(s: GameState): boolean {
  return s.players.some(p => p.role === 'untrustworthy-servant' && !p.disconnected);
}

export function resolveRecruitment(s: GameState, actorId: PlayerId, guessId: PlayerId): GameState {
  if (s.phase !== 'RECRUITMENT') throw new Error(`resolveRecruitment in phase ${s.phase}`);
  const actor = s.players.find(p => p.id === actorId);
  if (!actor || actor.role !== 'assassin') throw new Error('only the Assassin can guess');
  const target = s.players.find(p => p.id === guessId);
  if (!target) throw new Error('unknown target');

  const isCorrect = target.role === 'untrustworthy-servant';
  if (isCorrect) {
    const players = s.players.map(p =>
      p.id === guessId
        ? { ...p, allegiance: 'evil' as const, recruitedAt: s.currentRound }
        : p,
    );
    return { ...s, phase: 'ASSASSINATION', players, assassinationShooterId: guessId };
  }
  return { ...s, phase: 'ASSASSINATION' };
}
