import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HostSetup } from '@/ui/screens/HostSetup';
import type { GameConfig } from '@/engine/types';

describe('HostSetup — existing', () => {
  it('flipping Percival on without Merlin warns and disables Start', async () => {
    render(<HostSetup onStart={vi.fn()} />);
    const checks = screen.getAllByRole('checkbox');
    const [merlin, percival] = checks;
    await userEvent.click(merlin!);
    await userEvent.click(percival!);
    expect(screen.getByRole('alert').textContent).toMatch(/percival/i);
    expect(screen.getByRole('button', { name: /start game/i })).toBeDisabled();
  });
});

describe('HostSetup — companion mode toggle', () => {
  it('shows Full Game and Companion mode buttons', () => {
    render(<HostSetup onStart={vi.fn()} />);
    expect(screen.getByRole('button', { name: /full game/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /companion/i })).toBeInTheDocument();
  });

  it('Full Game is selected by default', () => {
    render(<HostSetup onStart={vi.fn()} />);
    expect(screen.getByRole('button', { name: /full game/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /companion/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking Companion selects it and shows explainer text', async () => {
    render(<HostSetup onStart={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /companion/i }));
    expect(screen.getByRole('button', { name: /companion/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /full game/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('companion-explainer')).toBeInTheDocument();
  });

  it('explainer is not visible in Full Game mode', () => {
    render(<HostSetup onStart={vi.fn()} />);
    expect(screen.queryByTestId('companion-explainer')).not.toBeInTheDocument();
  });

  it('passes mode: companion in config when Companion selected', async () => {
    const onStart = vi.fn();
    render(<HostSetup onStart={onStart} />);
    await userEvent.click(screen.getByRole('button', { name: /companion/i }));
    await userEvent.click(screen.getByRole('button', { name: /start game/i }));
    expect((onStart.mock.calls[0]![0] as GameConfig).mode).toBe('companion');
  });

  it('passes mode: full (or undefined) in config in Full Game mode', async () => {
    const onStart = vi.fn();
    render(<HostSetup onStart={onStart} />);
    await userEvent.click(screen.getByRole('button', { name: /start game/i }));
    const cfg = onStart.mock.calls[0]![0] as GameConfig;
    expect(cfg.mode === undefined || cfg.mode === 'full').toBe(true);
  });
});
