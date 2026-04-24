import type { PlayerId } from './types';
import { makeRng, shuffle } from './rng';

export type PlotCardId =
  | 'restore-your-honor'
  | 'ambush'
  | 'charge'
  | 'lead-to-victory'
  | 'show-your-true-nature'
  | 'show-your-strength'
  | 'the-king-returns'
  | 'we-found-you'
  | 'are-you-the-one';

export const PLOT_CARD_IDS: readonly PlotCardId[] = [
  'restore-your-honor',
  'ambush',
  'charge',
  'lead-to-victory',
  'show-your-true-nature',
  'show-your-strength',
  'the-king-returns',
  'we-found-you',
  'are-you-the-one',
];

export type TargetShape =
  | Record<string, never>
  | { victim: PlayerId }
  | { questVoterIndex: number }
  | { audience: PlayerId }
  | { recipient: PlayerId; audience: PlayerId }
  | { neighbor: PlayerId };

export interface PlotCardDef {
  id: PlotCardId;
  minPlayers: 5 | 7;
  title: string;
  rules: string;
  targetShape: Partial<Record<string, unknown>>;
}

export const PLOT_CARD_CATALOG: Record<PlotCardId, PlotCardDef> = {
  'restore-your-honor': {
    id: 'restore-your-honor',
    minPlayers: 5,
    title: 'Restore Your Honor',
    rules: 'Transfer one plot card from the target player to yourself. Rejected if target has no cards.',
    targetShape: { victim: '' as PlayerId },
  },
  'ambush': {
    id: 'ambush',
    minPlayers: 5,
    title: 'Ambush',
    rules: 'Play during QUEST_RESOLVED. Peek at one quest card played this round. Private result sent only to you.',
    targetShape: { questVoterIndex: 0 },
  },
  'charge': {
    id: 'charge',
    minPlayers: 5,
    title: 'Charge!',
    rules: 'Your team votes are now broadcast to everyone before others vote. Permanent for the rest of the game.',
    targetShape: {},
  },
  'lead-to-victory': {
    id: 'lead-to-victory',
    minPlayers: 5,
    title: 'Lead to Victory',
    rules: 'Play before confirming the team. You become the leader for this round; the proposal resets.',
    targetShape: {},
  },
  'show-your-true-nature': {
    id: 'show-your-true-nature',
    minPlayers: 7,
    title: 'Show Your True Nature',
    rules: 'Give this card to a recipient. They must then reveal their loyalty to a chosen audience.',
    targetShape: { recipient: '' as PlayerId, audience: '' as PlayerId },
  },
  'show-your-strength': {
    id: 'show-your-strength',
    minPlayers: 7,
    title: 'Show Your Strength',
    rules: 'Reveal your own loyalty to the chosen audience. Trickster may lie; Troublemaker must lie.',
    targetShape: { audience: '' as PlayerId },
  },
  'the-king-returns': {
    id: 'the-king-returns',
    minPlayers: 7,
    title: 'The King Returns',
    rules: 'Play after a team vote is approved but before the quest. Flip the vote to rejected; leader rotates.',
    targetShape: {},
  },
  'we-found-you': {
    id: 'we-found-you',
    minPlayers: 7,
    title: 'We Found You',
    rules: 'Force a player to play their next quest card face-up.',
    targetShape: { victim: '' as PlayerId },
  },
  'are-you-the-one': {
    id: 'are-you-the-one',
    minPlayers: 7,
    title: 'Are You The One?',
    rules: 'Pick an adjacent neighbor. They reveal their loyalty privately to you. Trickster may lie; Troublemaker must lie.',
    targetShape: { neighbor: '' as PlayerId },
  },
};

export function buildPlotDeck(playerCount: number, seed: number): PlotCardId[] {
  const eligible = PLOT_CARD_IDS.filter(
    id => PLOT_CARD_CATALOG[id].minPlayers <= (playerCount >= 7 ? 7 : 5),
  );
  const base: PlotCardId[] = [...eligible, ...eligible];
  return shuffle(base, makeRng(seed));
}
