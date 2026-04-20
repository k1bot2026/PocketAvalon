import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import type { GameConfig } from '@/engine/types';

const players = [
  { id: 'p1', name: 'Alice', avatarColor: '#a00' },
  { id: 'p2', name: 'Bob',   avatarColor: '#0a0' },
  { id: 'p3', name: 'Cara',  avatarColor: '#00a' },
  { id: 'p4', name: 'Dan',   avatarColor: '#aa0' },
  { id: 'p5', name: 'Eva',   avatarColor: '#0aa' },
];

const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('startGame', () => {
  it('deals every player exactly one role', () => {
    const s = startGame(players, cfg, 42);
    expect(s.players).toHaveLength(5);
    for (const p of s.players) expect(p.role).toBeDefined();
  });

  it('results in the canonical good/evil split', () => {
    const s = startGame(players, cfg, 42);
    const good = s.players.filter(p => p.allegiance === 'good').length;
    const evil = s.players.filter(p => p.allegiance === 'evil').length;
    expect({ good, evil }).toEqual({ good: 3, evil: 2 });
  });

  it('is deterministic for a given seed', () => {
    const a = startGame(players, cfg, 999);
    const b = startGame(players, cfg, 999);
    expect(a.players.map(p => p.role)).toEqual(b.players.map(p => p.role));
  });

  it('sets phase to ROLE_ASSIGNMENT and computes nightBeats', () => {
    const s = startGame(players, cfg, 42);
    expect(s.phase).toBe('ROLE_ASSIGNMENT');
    expect(s.nightBeats[0]).toBe('NIGHT_ALL_CLOSE');
    expect(s.nightBeats.at(-1)).toBe('NIGHT_ALL_WAKE');
  });
});
