import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QuestResultCard } from '@/ui/cards/QuestResultCard';

describe('QuestResultCard', () => {
  it('shows success result', () => {
    render(<QuestResultCard result="success" failCount={0} />);
    expect(screen.getByTestId('quest-result-label')).toHaveTextContent(/succeeded/i);
  });

  it('shows fail result', () => {
    render(<QuestResultCard result="fail" failCount={2} />);
    expect(screen.getByTestId('quest-result-label')).toHaveTextContent(/failed/i);
  });

  it('shows fail count when fails > 0', () => {
    render(<QuestResultCard result="fail" failCount={2} />);
    expect(screen.getByTestId('quest-result-fail-count')).toHaveTextContent('2');
  });

  it('does not show fail count widget when failCount is 0', () => {
    render(<QuestResultCard result="success" failCount={0} />);
    expect(screen.queryByTestId('quest-result-fail-count')).not.toBeInTheDocument();
  });

  it('has correct data-result attribute for styling', () => {
    const { container } = render(<QuestResultCard result="fail" failCount={1} />);
    expect(container.querySelector('[data-result="fail"]')).toBeInTheDocument();
  });
});
