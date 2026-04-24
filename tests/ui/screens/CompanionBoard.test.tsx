import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionBoard } from '@/ui/screens/CompanionBoard';
import type { GameState } from '@/engine/types';

function makeState(overrides: Partial<GameState> = {}): GameState {
  const players = [
    { id: 'p1', name: 'Alice', avatarColor: '#c00', role: 'merlin' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
    { id: 'p2', name: 'Bob', avatarColor: '#060', role: 'assassin' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
    { id: 'p3', name: 'Carol', avatarColor: '#006', role: 'loyal-servant' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
    { id: 'p4', name: 'Dave', avatarColor: '#660', role: 'percival' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
    { id: 'p5', name: 'Eve', avatarColor: '#606', role: 'morgana' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
  ];
  return {
    config: {
      playerCount: 5,
      roles: { merlin: true, percival: true, assassin: true, morgana: true, mordred: false, oberon: false },
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
      narration: { tts: false, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
      mode: 'companion',
    },
    players,
    leaderIndex: 0,
    phase: 'GAME_OVER' as GameState['phase'], // placeholder — will be COMPANION_GAME when engine lands
    nightBeatIndex: 0,
    nightBeats: [],
    currentRound: 1,
    currentProposal: [],
    rejectsThisRound: 0,
    questResults: [null, null, null, null, null],
    quests: [],
    ladyHistory: [],
    lancelotSwapped: false,
    lancelotDeck: [],
    ...overrides,
  };
}

const HOST_PROPS = {
  myPlayerId: 'p1',
  isHost: true,
  onTally: vi.fn(),
  onAssassinate: vi.fn(),
};

describe('CompanionBoard', () => {
  it('renders 5 quest slots', () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    const slots = screen.getAllByRole('button', { name: /quest \d/i });
    expect(slots).toHaveLength(5);
  });

  it('shows first slot as tappable and rest as pending', () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    expect(screen.getByRole('button', { name: /quest 1: tap to record/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /quest 2: pending/i })).toBeInTheDocument();
  });

  it('shows roster with all player names', () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText(/current leader/i)).toHaveTextContent('Alice');
    expect(screen.getByLabelText(/players/i)).toHaveTextContent('Bob');
    expect(screen.getByLabelText(/players/i)).toHaveTextContent('Carol');
  });

  it('shows leader name and "Next leader" button', () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    expect(screen.getByLabelText(/current leader/i)).toHaveTextContent('Alice');
    expect(screen.getByRole('button', { name: /next leader/i })).toBeInTheDocument();
  });

  it('cycles leader on "Next leader" tap', async () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    const leaderSection = screen.getByLabelText(/current leader/i);
    expect(leaderSection).toHaveTextContent('Alice');
    await userEvent.click(screen.getByRole('button', { name: /next leader/i }));
    expect(leaderSection).toHaveTextContent('Bob');
  });

  it('opens tally dialog when host taps first slot', async () => {
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} />);
    await userEvent.click(screen.getByRole('button', { name: /quest 1: tap to record/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /record success/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /record fail/i })).toBeInTheDocument();
  });

  it('calls onTally with "success" when success is tapped', async () => {
    const onTally = vi.fn();
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} onTally={onTally} />);
    await userEvent.click(screen.getByRole('button', { name: /quest 1: tap to record/i }));
    await userEvent.click(screen.getByRole('button', { name: /record success/i }));
    expect(onTally).toHaveBeenCalledWith('success');
  });

  it('calls onTally with "fail" when fail is tapped', async () => {
    const onTally = vi.fn();
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} onTally={onTally} />);
    await userEvent.click(screen.getByRole('button', { name: /quest 1: tap to record/i }));
    await userEvent.click(screen.getByRole('button', { name: /record fail/i }));
    expect(onTally).toHaveBeenCalledWith('fail');
  });

  it('Cancel in dialog closes it without calling onTally', async () => {
    const onTally = vi.fn();
    render(<CompanionBoard state={makeState()} {...HOST_PROPS} onTally={onTally} />);
    await userEvent.click(screen.getByRole('button', { name: /quest 1: tap to record/i }));
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onTally).not.toHaveBeenCalled();
  });

  it('shows completed slots as success or fail', () => {
    const state = makeState({ questResults: ['success', 'fail', null, null, null] });
    render(<CompanionBoard state={state} {...HOST_PROPS} />);
    expect(screen.getByRole('button', { name: /quest 1: success/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /quest 2: fail/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /quest 3: tap to record/i })).toBeInTheDocument();
  });

  it('does not open tally dialog when a slot is already filled', async () => {
    const state = makeState({ questResults: ['success', null, null, null, null] });
    render(<CompanionBoard state={state} {...HOST_PROPS} />);
    await userEvent.click(screen.getByRole('button', { name: /quest 1: success/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows score counters', () => {
    const state = makeState({ questResults: ['success', 'fail', null, null, null] });
    render(<CompanionBoard state={state} {...HOST_PROPS} />);
    expect(screen.getByText(/success: 1/i)).toBeInTheDocument();
    expect(screen.getByText(/fail: 1/i)).toBeInTheDocument();
  });

  it('shows Assassination button when 3 successes recorded', () => {
    const state = makeState({ questResults: ['success', 'success', 'success', null, null] });
    render(<CompanionBoard state={state} {...HOST_PROPS} />);
    expect(screen.getByRole('button', { name: /proceed to assassination/i })).toBeInTheDocument();
  });

  it('does not show Assassination button for non-host', () => {
    const state = makeState({ questResults: ['success', 'success', 'success', null, null] });
    render(<CompanionBoard state={state} myPlayerId="p2" isHost={false} onTally={vi.fn()} onAssassinate={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /proceed to assassination/i })).not.toBeInTheDocument();
  });

  it('non-host cannot open tally dialog', async () => {
    render(<CompanionBoard state={makeState()} myPlayerId="p2" isHost={false} onTally={vi.fn()} onAssassinate={vi.fn()} />);
    const slot = screen.getByRole('button', { name: /quest 1/i });
    expect(slot).toBeDisabled();
  });
});
