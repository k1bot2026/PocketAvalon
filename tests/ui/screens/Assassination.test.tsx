import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Assassination } from '@/ui/screens/Assassination';

const goodCandidates = [
  { id: 'p1', name: 'Alice', avatarColor: '#a00' },
  { id: 'p2', name: 'Bob', avatarColor: '#0a0' },
];

describe('Assassination', () => {
  it('renders only the candidates passed in (server pre-filters non-good)', () => {
    render(<Assassination
      isAssassin={true}
      assassinName="Mallory"
      candidates={goodCandidates}
      onAssassinate={vi.fn()}
    />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Mallory')).not.toBeInTheDocument();
  });

  it('requires confirmation before dispatch', async () => {
    const onAssassinate = vi.fn();
    render(<Assassination
      isAssassin={true}
      assassinName="Mallory"
      candidates={goodCandidates}
      onAssassinate={onAssassinate}
    />);
    await userEvent.click(screen.getByText('Alice'));
    await userEvent.click(screen.getByRole('button', { name: /mark for execution/i }));
    expect(onAssassinate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /^kill$/i }));
    expect(onAssassinate).toHaveBeenCalledWith('p1');
  });
});
