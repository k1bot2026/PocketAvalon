import type { GameConfig, GameState, Player, PlayerId } from './types';
import { buildRoleDeck, allegianceOf } from './roles';
import { buildNightBeats } from './night';
import { validateConfig } from './config';
import { makeRng, shuffle } from './rng';
import { buildPlotDeck } from './plot-cards';

export interface SeatInfo { id: PlayerId; name: string; avatarColor: string; }

export function startGame(seats: SeatInfo[], config: GameConfig, seed: number): GameState {
  const v = validateConfig(config);
  if (!v.ok) throw new Error(`invalid config: ${v.reasons.join(', ')}`);
  if (seats.length !== config.playerCount) throw new Error('seat count mismatch');

  const rng = makeRng(seed);
  const deck = shuffle(buildRoleDeck(config), rng);

  const players: Player[] = seats.map((s, i) => {
    const role = deck[i];
    if (!role) throw new Error(`missing role at index ${i}`);
    return {
      id: s.id,
      name: s.name,
      avatarColor: s.avatarColor,
      role,
      allegiance: allegianceOf(role, false),
      disconnected: false,
      sittingOut: false,
      plotHand: [],
    };
  });

  const last = players[players.length - 1];

  return {
    config,
    players,
    leaderIndex: Math.floor(rng() * players.length),
    phase: 'ROLE_ASSIGNMENT',
    nightBeatIndex: 0,
    nightBeats: buildNightBeats(config),
    currentRound: 1,
    currentProposal: [],
    rejectsThisRound: 0,
    questResults: [null, null, null, null, null],
    quests: [],
    ladyHolderId: config.modules.ladyOfTheLake && last ? last.id : undefined,
    ladyHistory: [],
    lancelotSwapped: false,
    lancelotDeck: config.modules.lancelot ? buildLancelotDeck(rng) : [],
    plotDeck: config.mode === 'companion' ? [] : buildPlotDeck(config.playerCount, seed),
    plotDiscard: [],
  };
}

function buildLancelotDeck(rng: () => number) {
  const base: Array<{ kind: 'swap' | 'no-swap' }> = [
    { kind: 'swap' }, { kind: 'swap' },
    { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' },
  ];
  return shuffle(base, rng);
}
