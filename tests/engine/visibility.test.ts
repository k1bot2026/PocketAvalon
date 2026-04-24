import { describe, it, expect } from 'vitest';
import { visibleOnBeat, clericObservation, untrustworthyServantKnowsAssassin } from '@/engine/visibility';
import type { Player } from '@/engine/types';

const P = (id: string, role: Player['role']): Player => ({
  id, name: id, avatarColor: '#aaa', role,
  allegiance: role === 'merlin' || role === 'percival' || role === 'loyal-servant' || role === 'lancelot-good' ? 'good' : 'evil',
  disconnected: false, sittingOut: false,
});

describe('visibleOnBeat', () => {
  const players = [
    P('p1', 'merlin'),
    P('p2', 'percival'),
    P('p3', 'loyal-servant'),
    P('p4', 'assassin'),
    P('p5', 'morgana'),
    P('p6', 'mordred'),
    P('p7', 'oberon'),
  ];

  it('evil sees each other except Oberon', () => {
    const v = visibleOnBeat('NIGHT_EVIL_IDENTIFY', 'p4', players, false);
    expect(v).toContain('p5');
    expect(v).toContain('p6');
    expect(v).not.toContain('p7');
  });

  it('Merlin sees all evil except Mordred; Oberon is visible to Merlin', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'p1', players, false);
    expect(v).toEqual(expect.arrayContaining(['p4', 'p5', 'p7']));
    expect(v).not.toContain('p6');
  });

  it('Percival sees Merlin and Morgana', () => {
    const v = visibleOnBeat('NIGHT_PERCIVAL_WAKE', 'p2', players, false);
    expect(v.sort()).toEqual(['p1', 'p5']);
  });

  it('non-participants see nothing on private beats', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'p3', players, false);
    expect(v).toEqual([]);
  });
});

describe('clericObservation (Task 4.5)', () => {
  const goodLeaderPlayers: Player[] = [
    { id: 'cleric', name: 'Cleric', avatarColor: '#aaa', role: 'cleric', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'evil', name: 'Evil', avatarColor: '#aaa', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
    { id: 'leader', name: 'Leader', avatarColor: '#aaa', role: 'merlin', allegiance: 'good', disconnected: false, sittingOut: false },
  ];

  const evilLeaderPlayers: Player[] = [
    { id: 'cleric', name: 'Cleric', avatarColor: '#aaa', role: 'cleric', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'good2', name: 'Good2', avatarColor: '#aaa', role: 'loyal-servant', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'leader', name: 'Leader', avatarColor: '#aaa', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
  ];

  it('Cleric sees good allegiance when first leader is good', () => {
    expect(clericObservation('cleric', goodLeaderPlayers, 'leader', false)).toBe('good');
  });

  it('Cleric sees evil allegiance when first leader is evil', () => {
    expect(clericObservation('cleric', evilLeaderPlayers, 'leader', false)).toBe('evil');
  });

  it('non-Cleric player gets null observation', () => {
    expect(clericObservation('evil', goodLeaderPlayers, 'leader', false)).toBeNull();
  });

  it('returns null when cleric is not present in player list', () => {
    const nonClericPlayers = goodLeaderPlayers.map(p => p.id === 'cleric' ? { ...p, role: 'loyal-servant' as const, id: 'servant' } : p);
    expect(clericObservation('servant', nonClericPlayers, 'leader', false)).toBeNull();
  });
});

describe('Untrustworthy Servant visibility (Task 4.8)', () => {
  const playersWithUS: Player[] = [
    { id: 'merlin', name: 'Merlin', avatarColor: '#aaa', role: 'merlin', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'us', name: 'US', avatarColor: '#aaa', role: 'untrustworthy-servant', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'servant', name: 'Servant', avatarColor: '#aaa', role: 'loyal-servant', allegiance: 'good', disconnected: false, sittingOut: false },
    { id: 'assassin', name: 'Assassin', avatarColor: '#aaa', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
    { id: 'minion', name: 'Minion', avatarColor: '#aaa', role: 'minion', allegiance: 'evil', disconnected: false, sittingOut: false },
  ];

  it('Merlin sees Untrustworthy Servant as evil', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'merlin', playersWithUS, false);
    expect(v).toContain('us');
  });

  it('Merlin still sees actual evil players', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'merlin', playersWithUS, false);
    expect(v).toContain('assassin');
    expect(v).toContain('minion');
  });

  it('Untrustworthy Servant does not see evil players on NIGHT_EVIL_IDENTIFY', () => {
    const v = visibleOnBeat('NIGHT_EVIL_IDENTIFY', 'us', playersWithUS, false);
    expect(v).toEqual([]);
  });
});

describe('untrustworthyServantKnowsAssassin (Task 4.8-follow)', () => {
  it('returns null for non-Untrustworthy-Servant players', () => {
    const players: Player[] = [
      { id: 'merlin', name: 'Merlin', avatarColor: '#aaa', role: 'merlin', allegiance: 'good', disconnected: false, sittingOut: false },
      { id: 'assassin', name: 'Assassin', avatarColor: '#aaa', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
    ];
    expect(untrustworthyServantKnowsAssassin('merlin', players)).toBeNull();
  });

  it('returns the Assassin playerId for the Untrustworthy Servant', () => {
    const players: Player[] = [
      { id: 'us', name: 'US', avatarColor: '#aaa', role: 'untrustworthy-servant', allegiance: 'good', disconnected: false, sittingOut: false },
      { id: 'loyal', name: 'Loyal', avatarColor: '#aaa', role: 'loyal-servant', allegiance: 'good', disconnected: false, sittingOut: false },
      { id: 'killer', name: 'Killer', avatarColor: '#aaa', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
    ];
    expect(untrustworthyServantKnowsAssassin('us', players)).toBe('killer');
  });

  it('returns null when no Assassin is in the player list', () => {
    const players: Player[] = [
      { id: 'us', name: 'US', avatarColor: '#aaa', role: 'untrustworthy-servant', allegiance: 'good', disconnected: false, sittingOut: false },
      { id: 'minion', name: 'Minion', avatarColor: '#aaa', role: 'minion', allegiance: 'evil', disconnected: false, sittingOut: false },
    ];
    expect(untrustworthyServantKnowsAssassin('us', players)).toBeNull();
  });
});
