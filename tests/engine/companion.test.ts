import { describe, it, expect } from 'vitest';
import { tallyCompanionQuest } from '@/engine/companion';
import { startGame } from '@/engine/startGame';
import type { GameConfig, GameState } from '@/engine/types';

const SEATS_5 = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Player ${i + 1}`,
  avatarColor: '#fff',
}));

const baseCfg = (overrides: Partial<GameConfig['roles']> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, ...overrides },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 3, revealTimerSeconds: 3, hapticsOnly: false },
  mode: 'companion',
});

function companionState(cfg = baseCfg()): GameState {
  const s = startGame(SEATS_5, cfg, 1) as GameState;
  return { ...s, phase: 'COMPANION_GAME' };
}

describe('tallyCompanionQuest', () => {
  it('3 successes with assassin → ASSASSINATION', () => {
    let s = companionState();
    s = tallyCompanionQuest(s, 'success');
    s = tallyCompanionQuest(s, 'success');
    s = tallyCompanionQuest(s, 'success');
    expect(s.phase).toBe('ASSASSINATION');
  });

  it('3 successes with untrustworthy-servant → RECRUITMENT', () => {
    let s = companionState(baseCfg({ 'untrustworthy-servant': true }));
    // Force US into players list
    s = {
      ...s,
      players: s.players.map((p, i) =>
        i === 0 ? { ...p, role: 'untrustworthy-servant' as const, allegiance: 'good' as const } : p,
      ),
    };
    s = tallyCompanionQuest(s, 'success');
    s = tallyCompanionQuest(s, 'success');
    s = tallyCompanionQuest(s, 'success');
    expect(s.phase).toBe('RECRUITMENT');
  });

  it('3 fails → GAME_OVER evil', () => {
    let s = companionState();
    s = tallyCompanionQuest(s, 'fail');
    s = tallyCompanionQuest(s, 'fail');
    s = tallyCompanionQuest(s, 'fail');
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });

  it('2 successes + 1 fail → still COMPANION_GAME', () => {
    let s = companionState();
    s = tallyCompanionQuest(s, 'success');
    s = tallyCompanionQuest(s, 'fail');
    s = tallyCompanionQuest(s, 'success');
    expect(s.phase).toBe('COMPANION_GAME');
  });

  it('throws when called outside COMPANION_GAME phase', () => {
    const s = { ...companionState(), phase: 'TEAM_PROPOSAL' as const };
    expect(() => tallyCompanionQuest(s, 'success')).toThrow();
  });
});
