import type { GameState, PlayerId } from './types';

export function assassinate(s: GameState, actorId: PlayerId, targetId: PlayerId): GameState {
  if (s.phase !== 'ASSASSINATION') throw new Error(`assassinate in phase ${s.phase}`);
  const shooterId = s.assassinationShooterId ?? actorId;
  const actor = s.players.find(p => p.id === shooterId);
  if (!actor || (actor.role !== 'assassin' && actor.role !== 'untrustworthy-servant')) {
    throw new Error('only the Assassin or recruited Untrustworthy Servant can act here');
  }
  // When a shooterId override exists, the caller must be the original assassin
  if (s.assassinationShooterId && actorId !== s.players.find(p => p.role === 'assassin')?.id) {
    throw new Error('only the Assassin triggers the final shot');
  }
  const target = s.players.find(p => p.id === targetId);
  if (!target) throw new Error('unknown target');
  const winner = target.role === 'merlin' ? 'evil' : 'good';
  return { ...s, phase: 'GAME_OVER', winner };
}
