export type Allegiance = 'good' | 'evil';

export type Role =
  | 'merlin'
  | 'percival'
  | 'loyal-servant'
  | 'assassin'
  | 'morgana'
  | 'mordred'
  | 'oberon'
  | 'minion'
  | 'sorcerer'
  | 'lancelot-good'
  | 'lancelot-evil'
  // Expansion roles (Milestone 4)
  | 'cleric'
  | 'lunatic'
  | 'brute'
  | 'revealer'
  | 'trickster'
  | 'troublemaker'
  | 'untrustworthy-servant';

export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
  avatarColor: string;
  role: Role;
  allegiance: Allegiance;
  disconnected: boolean;
  sittingOut: boolean;
  revealed?: boolean;
  recruitedAt?: number;
  plotHand?: string[];
  publicVote?: boolean;
  nextQuestCardFaceUp?: boolean;
}

export interface GameConfig {
  playerCount: 5 | 6 | 7 | 8 | 9 | 10;
  roles: {
    merlin: boolean;
    percival: boolean;
    assassin: boolean;
    morgana: boolean;
    mordred: boolean;
    oberon: boolean;
    // Expansion roles (Milestone 4) — optional, default false for backwards compatibility
    cleric?: boolean;
    lunatic?: boolean;
    brute?: boolean;
    revealer?: boolean;
    trickster?: boolean;
    troublemaker?: boolean;
    'untrustworthy-servant'?: boolean;
  };
  modules: {
    ladyOfTheLake: boolean;
    excalibur: boolean;
    sorcerer: boolean;
    lancelot: boolean;
  };
  narration: {
    tts: boolean;
    language: 'en';
    beatTimerSeconds: number;
    revealTimerSeconds: number;
    hapticsOnly: boolean;
  };
  /** 'companion' = roles+night only; physical cards handle the rest. Developer extends in M7 engine PR. */
  mode?: 'full' | 'companion';
}

export type NightBeat =
  | 'NIGHT_ALL_CLOSE'
  | 'NIGHT_EVIL_WAKE'
  | 'NIGHT_EVIL_IDENTIFY'
  | 'NIGHT_EVIL_SLEEP'
  | 'NIGHT_THUMBS_UP'
  | 'NIGHT_MERLIN_WAKE'
  | 'NIGHT_THUMBS_DOWN'
  | 'NIGHT_MERLIN_SLEEP'
  | 'NIGHT_PERCIVAL_CANDIDATES'
  | 'NIGHT_PERCIVAL_WAKE'
  | 'NIGHT_PERCIVAL_SLEEP'
  | 'NIGHT_SORCERER_WAKE'
  | 'NIGHT_SORCERER_SLEEP'
  | 'NIGHT_LANCELOT_WAKE'
  | 'NIGHT_LANCELOT_SLEEP'
  | 'NIGHT_CLERIC_THUMB_CHECK'
  | 'NIGHT_ALL_WAKE';

export type Phase =
  | 'WAITING'
  | 'ROLE_ASSIGNMENT'
  | 'NIGHT_PHASE'
  | 'TEAM_PROPOSAL'
  | 'TEAM_VOTE'
  | 'QUEST'
  | 'QUEST_RESOLVED'
  | 'LADY_OF_THE_LAKE'
  | 'RECRUITMENT'
  | 'COMPANION_GAME'
  | 'ASSASSINATION'
  | 'GAME_OVER';

export type QuestResult = 'success' | 'fail';

export interface QuestRecord {
  leaderId: PlayerId;
  proposedTeam: PlayerId[];
  teamVotes: Record<PlayerId, 'approve' | 'reject'>;
  approved: boolean;
  questVotedBy: PlayerId[];
  questVotes?: QuestResult[];
  result?: QuestResult;
  failCount?: number;
  excaliburHolderId?: PlayerId;
}

export interface LancelotDeckCard {
  kind: 'swap' | 'no-swap';
}

export interface GameState {
  config: GameConfig;
  players: Player[];
  leaderIndex: number;
  phase: Phase;
  nightBeatIndex: number;
  nightBeats: NightBeat[];
  currentRound: number;
  currentProposal: PlayerId[];
  rejectsThisRound: number;
  questResults: Array<'success' | 'fail' | null>;
  quests: QuestRecord[];
  ladyHolderId?: PlayerId;
  ladyHistory: PlayerId[];
  lancelotSwapped: boolean;
  lancelotDeck: LancelotDeckCard[];
  winner?: Allegiance;
  pausedAt?: number;
  magicTokenUsed?: boolean;
  plotDeck?: string[];
  plotDiscard?: string[];
  assassinationShooterId?: PlayerId;
}
