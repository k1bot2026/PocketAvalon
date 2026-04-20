import type { GameState, PlayerId } from './types';

export function assassinate(s: GameState, actorId: PlayerId, targetId: PlayerId): GameState {
  if (s.phase !== 'ASSASSINATION') throw new Error(`assassinate in phase ${s.phase}`);
  const actor = s.players.find(p => p.id === actorId);
  if (!actor || actor.role !== 'assassin') throw new Error('only the Assassin can act here');
  const target = s.players.find(p => p.id === targetId);
  if (!target) throw new Error('unknown target');
  const winner = target.role === 'merlin' ? 'evil' : 'good';
  return { ...s, phase: 'GAME_OVER', winner };
}
