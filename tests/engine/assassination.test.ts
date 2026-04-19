import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { assassinate } from '@/engine/assassination';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('assassination', () => {
  it('correct Merlin pick → evil wins', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    s = assassinate(s, assassin, merlin);
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });

  it('incorrect pick → good wins', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const notMerlin = s.players.find(p => p.role !== 'merlin' && p.allegiance === 'good')!.id;
    s = assassinate(s, assassin, notMerlin);
    expect(s.winner).toBe('good');
  });

  it('rejects non-assassin callers', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const loyal = s.players.find(p => p.role === 'loyal-servant')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    expect(() => assassinate(s, loyal, merlin)).toThrow();
  });
});
