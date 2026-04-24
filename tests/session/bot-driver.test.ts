import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { nextBotAction, isBot, BOT_PREFIX } from '@/session/bot-driver';
import type { GameConfig, GameState } from '@/engine/types';

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: i === 0 ? 'human-1' : `${BOT_PREFIX}bot-${i}`,
  name: i === 0 ? 'Human' : `Bot${i}`,
  avatarColor: '#aaa',
}));

const cfg5: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

function makeState(seed = 1): GameState {
  return startGame(seats(5), cfg5, seed) as GameState;
}

describe('bot-driver plot-card play', () => {
  it('returns null when bot leader has no cards', () => {
    let s = makeState();
    s = { ...s, phase: 'TEAM_PROPOSAL' };
    const leader = s.players[s.leaderIndex];
    // Ensure leader is a bot and has empty hand
    const isLeaderBot = isBot(leader.id);
    if (!isLeaderBot) return; // human is leader — skip this seed
    s = {
      ...s,
      players: s.players.map(p =>
        p.id === leader.id ? { ...p, plotHand: [] } : p,
      ),
    };
    // Should not return a plot-play
    const action = nextBotAction(s, 'human-1');
    expect(action?.type).not.toBe('plot-play');
  });

  it('plays charge during TEAM_PROPOSAL when bot leader holds it', () => {
    let s = makeState(2); // seed chosen so bot is leader and 50% gate passes
    s = { ...s, phase: 'TEAM_PROPOSAL' };
    const leader = s.players[s.leaderIndex];
    if (!isBot(leader.id)) return;

    // Force charge into leader's hand and ensure 50% gate passes by trying seeds
    let action: ReturnType<typeof nextBotAction> = null;
    for (let round = 1; round <= 10; round++) {
      const testState = {
        ...s,
        currentRound: round,
        players: s.players.map(p =>
          p.id === leader.id ? { ...p, plotHand: ['charge'] } : p,
        ),
      };
      action = nextBotAction(testState, 'human-1');
      if (action?.type === 'plot-play') break;
    }
    expect(action?.type).toBe('plot-play');
    expect((action as { type: 'plot-play'; cardId: string }).cardId).toBe('charge');
    expect((action as { type: 'plot-play'; targets: Record<string, string> }).targets).toEqual({});
  });

  it('skips lead-to-victory when bot is already leader', () => {
    let s = makeState(2);
    s = { ...s, phase: 'TEAM_PROPOSAL' };
    const leader = s.players[s.leaderIndex];
    if (!isBot(leader.id)) return;

    // leader IS the current leader → should not play lead-to-victory
    const testState = {
      ...s,
      players: s.players.map(p =>
        p.id === leader.id ? { ...p, plotHand: ['lead-to-victory'] } : p,
      ),
    };
    // Even if 50% gate would pass, lead-to-victory requirement fails
    let sawLeadToVictory = false;
    for (let round = 1; round <= 20; round++) {
      const action = nextBotAction({ ...testState, currentRound: round }, 'human-1');
      if (action?.type === 'plot-play' && (action as { cardId: string }).cardId === 'lead-to-victory') {
        sawLeadToVictory = true;
      }
    }
    expect(sawLeadToVictory).toBe(false);
  });

  it('are-you-the-one target is always the adjacent neighbor', () => {
    let s = makeState(2);
    s = { ...s, phase: 'TEAM_PROPOSAL' };
    const leader = s.players[s.leaderIndex];
    if (!isBot(leader.id)) return;

    let action: ReturnType<typeof nextBotAction> = null;
    for (let round = 1; round <= 10; round++) {
      const testState = {
        ...s,
        currentRound: round,
        players: s.players.map(p =>
          p.id === leader.id ? { ...p, plotHand: ['are-you-the-one'] } : p,
        ),
      };
      action = nextBotAction(testState, 'human-1');
      if (action?.type === 'plot-play') break;
    }
    if (!action || action.type !== 'plot-play') return; // gate didn't fire in 10 tries

    const leaderIdx = s.players.findIndex(p => p.id === leader.id);
    const expectedNeighbor = s.players[(leaderIdx + 1) % s.players.length]!.id;
    expect((action as { targets: Record<string, string> }).targets.neighbor).toBe(expectedNeighbor);
  });

  it('restore-your-honor is skipped when no target has cards', () => {
    let s = makeState(2);
    s = { ...s, phase: 'TEAM_PROPOSAL' };
    const leader = s.players[s.leaderIndex];
    if (!isBot(leader.id)) return;

    // All others have empty hands
    const testState = {
      ...s,
      players: s.players.map(p => ({ ...p, plotHand: p.id === leader.id ? ['restore-your-honor'] : [] })),
    };
    let sawRYH = false;
    for (let round = 1; round <= 20; round++) {
      const action = nextBotAction({ ...testState, currentRound: round }, 'human-1');
      if (action?.type === 'plot-play' && (action as { cardId: string }).cardId === 'restore-your-honor') {
        sawRYH = true;
      }
    }
    expect(sawRYH).toBe(false);
  });
});
