import { describe, it, expect } from 'vitest';
import { visibleOnBeat } from '@/engine/visibility';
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
