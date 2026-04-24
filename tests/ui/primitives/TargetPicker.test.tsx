import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { TargetPicker } from '@/ui/primitives/TargetPicker';
import type { Player } from '@/engine/types';

const players: Player[] = [
  { id: 'p1', name: 'Alice', avatarColor: '#f00', role: 'merlin', allegiance: 'good', disconnected: false, sittingOut: false },
  { id: 'p2', name: 'Bob', avatarColor: '#0f0', role: 'assassin', allegiance: 'evil', disconnected: false, sittingOut: false },
  { id: 'p3', name: 'Carol', avatarColor: '#00f', role: 'percival', allegiance: 'good', disconnected: false, sittingOut: false },
  { id: 'p4', name: 'Dave', avatarColor: '#ff0', role: 'morgana', allegiance: 'evil', disconnected: false, sittingOut: false },
];

describe('TargetPicker — player mode', () => {
  it('renders N-1 player pills (excludes selfId)', () => {
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick a target" onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.getByText('Dave')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });

  it('Confirm button is disabled until a selection is made', () => {
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick a target" onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: /confirm/i })).toBeDisabled();
  });

  it('selects a player and calls onPick with their id', () => {
    const onPick = vi.fn();
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick a target" onPick={onPick} onCancel={vi.fn()} />,
    );
    fireEvent.click(screen.getByText('Bob'));
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onPick).toHaveBeenCalledWith('p2');
  });

  it('uses custom confirmLabel when provided', () => {
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick" confirmLabel="Choose Victim" onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: /choose victim/i })).toBeInTheDocument();
  });
});

describe('TargetPicker — neighbor mode', () => {
  it('renders exactly two neighbor pills', () => {
    render(
      <TargetPicker mode="neighbor" players={players} selfId="p1" title="Pick neighbor" leftRight={['p2', 'p3']} onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.queryByText('Dave')).not.toBeInTheDocument();
  });

  it('disables pill when neighbor slot is null', () => {
    render(
      <TargetPicker mode="neighbor" players={players} selfId="p1" title="Pick neighbor" leftRight={[null, 'p3']} onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    const disabledPill = screen.getByRole('button', { name: /left neighbor/i });
    expect(disabledPill).toBeDisabled();
  });

  it('calls onPick with selected neighbor id', () => {
    const onPick = vi.fn();
    render(
      <TargetPicker mode="neighbor" players={players} selfId="p1" title="Pick neighbor" leftRight={['p2', 'p3']} onPick={onPick} onCancel={vi.fn()} />,
    );
    fireEvent.click(screen.getByText('Bob'));
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onPick).toHaveBeenCalledWith('p2');
  });
});

describe('TargetPicker — plot-card mode', () => {
  const hand = ['ambush', 'show-your-true-nature', 'restore-your-honor'];

  it('renders one card button per hand entry', () => {
    render(
      <TargetPicker mode="plot-card" players={players} selfId="p1" title="Pick a card" hand={hand} onPick={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getAllByRole('button', { name: /card/i }).length).toBeGreaterThanOrEqual(hand.length);
  });

  it('calls onPick with string index when card confirmed', () => {
    const onPick = vi.fn();
    render(
      <TargetPicker mode="plot-card" players={players} selfId="p1" title="Pick a card" hand={hand} onPick={onPick} onCancel={vi.fn()} />,
    );
    const cardBtns = screen.getAllByTestId('target-picker-card');
    fireEvent.click(cardBtns[1]);
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onPick).toHaveBeenCalledWith('1');
  });
});

describe('TargetPicker — dismiss paths', () => {
  it('calls onCancel when Cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick" onPick={vi.fn()} onCancel={onCancel} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('calls onCancel when backdrop is clicked', () => {
    const onCancel = vi.fn();
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick" onPick={vi.fn()} onCancel={onCancel} />,
    );
    fireEvent.click(screen.getByTestId('target-picker-backdrop'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('calls onCancel on Escape key', () => {
    const onCancel = vi.fn();
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick" onPick={vi.fn()} onCancel={onCancel} />,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalled();
  });

  it('calls onPick on Enter key when selection made', () => {
    const onPick = vi.fn();
    render(
      <TargetPicker mode="player" players={players} selfId="p1" title="Pick" onPick={onPick} onCancel={vi.fn()} />,
    );
    fireEvent.click(screen.getByText('Bob'));
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith('p2');
  });
});
