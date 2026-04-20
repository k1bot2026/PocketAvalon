import { describe, it, expect, vi } from 'vitest';
import { createHost } from '@/net/host';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('createHost', () => {
  it('broadcasts public state on each action', () => {
    const sendClient = vi.fn();
    const sendPrivate = vi.fn();
    const sendSnapshot = vi.fn();
    const host = createHost({ seats, config: cfg, seed: 7, sendClient, sendPrivate, sendSnapshot });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: 'p1' } });
    expect(sendClient).toHaveBeenCalled();
  });

  it('rejects an action with a structured reason', () => {
    const rejects: string[] = [];
    const host = createHost({
      seats, config: cfg, seed: 7,
      sendClient: () => {},
      sendPrivate: () => {},
      sendSnapshot: () => {},
      sendRejectTo: (_id, reason) => rejects.push(reason),
    });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-team', playerId: 'not-leader' } });
    expect(rejects[0]).toMatch(/leader|phase/i);
  });
});
