import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DisconnectBanner } from '@/ui/primitives/DisconnectBanner';

describe('DisconnectBanner', () => {
  it('renders nothing when no one is disconnected', () => {
    const { container } = render(<DisconnectBanner disconnectedNames={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows single name when one player disconnected', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    expect(screen.getByText(/Alice verloor verbinding/i)).toBeInTheDocument();
  });

  it('shows count when multiple players disconnected', () => {
    render(<DisconnectBanner disconnectedNames={['Alice', 'Bob']} />);
    expect(screen.getByText(/2 spelers verloren verbinding/i)).toBeInTheDocument();
  });
});
