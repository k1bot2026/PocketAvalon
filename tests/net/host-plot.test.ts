import { describe, it, expect, vi } from 'vitest';
import { createHost } from '@/net/host';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import type { GameConfig } from '@/engine/types';
import type { ClientMessageT } from '@/net/protocol';

const CONFIG: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 3, revealTimerSeconds: 3, hapticsOnly: false },
};

const SEATS = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Player ${i + 1}`,
  avatarColor: '#fff',
}));

function makeHostWith(overrideState = beginProposal(startGame(SEATS, CONFIG, 42)), seed = 42) {
  const sendClient = vi.fn();
  const sendPrivate = vi.fn();
  const sendSnapshot = vi.fn();
  const sendRejectTo = vi.fn();
  const host = createHost({
    seats: SEATS, config: CONFIG, seed,
    sendClient, sendPrivate, sendSnapshot, sendRejectTo,
    initialState: overrideState,
  });
  return { host, sendClient, sendRejectTo };
}

describe('plot-play host handler (Task 5.5)', () => {
  it('rejects plot-play when phase is ROLE_ASSIGNMENT (blocked phase)', () => {
    const initialState = startGame(SEATS, CONFIG, 42);
    const { host, sendRejectTo } = makeHostWith(initialState);

    const msg: ClientMessageT = {
      type: 'action',
      action: { type: 'plot-play', playerId: 'p1', cardId: 'charge', targets: {} },
    };
    host.applyClientAction(msg);
    expect(sendRejectTo).toHaveBeenCalledWith('p1', expect.stringContaining('phase'));
  });

  it('rejects plot-play if card is not in player hand', () => {
    const initState = beginProposal(startGame(SEATS, CONFIG, 42));
    const { host, sendRejectTo } = makeHostWith(initState);
    const leader = initState.players[initState.leaderIndex]!;
    const nonLeaderId = initState.players.find(p => p.id !== leader.id)!.id;

    const msg: ClientMessageT = {
      type: 'action',
      action: { type: 'plot-play', playerId: nonLeaderId, cardId: 'charge', targets: {} },
    };
    host.applyClientAction(msg);
    expect(sendRejectTo).toHaveBeenCalledWith(nonLeaderId, expect.stringContaining('hand'));
  });

  it('removes card from hand and pushes to plotDiscard (card effect may throw, state still mutated)', () => {
    const initState = beginProposal(startGame(SEATS, CONFIG, 42));
    const leaderIndex = initState.leaderIndex;
    const leaderId = initState.players[leaderIndex]!.id;

    // Inject 'charge' (empty targetShape) so validation passes before effect stub throws
    const injectedState = {
      ...initState,
      players: initState.players.map((p, i) =>
        i === leaderIndex ? { ...p, plotHand: ['charge'] } : p,
      ),
    };
    const { host } = makeHostWith(injectedState);

    const msg: ClientMessageT = {
      type: 'action',
      action: { type: 'plot-play', playerId: leaderId, cardId: 'charge', targets: {} },
    };
    host.applyClientAction(msg);

    const newState = host.getState();
    const newLeader = newState.players[leaderIndex]!;
    expect(newLeader.plotHand ?? []).toHaveLength(0);
    expect(newState.plotDiscard ?? []).toContain('charge');
  });

  it('rejects plot-play with missing required target keys', () => {
    const initState = beginProposal(startGame(SEATS, CONFIG, 42));
    const leaderIndex = initState.leaderIndex;
    const leaderId = initState.players[leaderIndex]!.id;

    // restore-your-honor requires { victim }
    const injectedState = {
      ...initState,
      players: initState.players.map((p, i) =>
        i === leaderIndex ? { ...p, plotHand: ['restore-your-honor'] } : p,
      ),
    };
    const { host, sendRejectTo } = makeHostWith(injectedState);

    const msg: ClientMessageT = {
      type: 'action',
      action: { type: 'plot-play', playerId: leaderId, cardId: 'restore-your-honor', targets: {} },
    };
    host.applyClientAction(msg);
    expect(sendRejectTo).toHaveBeenCalledWith(leaderId, expect.stringContaining('target'));
  });
});
