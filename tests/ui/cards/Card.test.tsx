import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card } from '@/ui/cards/Card';

describe('Card', () => {
  it('shows back art when faceUp is false', () => {
    render(<Card backArt="back-label" frontArt="front-label" faceUp={false} />);
    const card = screen.getByTestId('card-inner');
    expect(card).toHaveClass('pa-card-inner--face-down');
  });

  it('shows front art when faceUp is true', () => {
    render(<Card backArt="back-label" frontArt="front-label" faceUp={true} />);
    const card = screen.getByTestId('card-inner');
    expect(card).toHaveClass('pa-card-inner--face-up');
  });

  it('applies flipping animation CSS class when faceUp changes', () => {
    const { rerender } = render(<Card backArt="back" frontArt="front" faceUp={false} />);
    const card = screen.getByTestId('card-inner');
    expect(card).toHaveClass('pa-card-inner--face-down');
    rerender(<Card backArt="back" frontArt="front" faceUp={true} />);
    expect(screen.getByTestId('card-inner')).toHaveClass('pa-card-inner--face-up');
  });

  it('is tappable when onTap is provided', () => {
    const { container } = render(<Card backArt="back" frontArt="front" faceUp={true} onTap={() => {}} />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.tagName).toBe('BUTTON');
  });

  it('renders as div when no onTap provided', () => {
    const { container } = render(<Card backArt="back" frontArt="front" faceUp={true} />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.tagName).toBe('DIV');
  });

  it('is disabled when disabled prop is set', () => {
    const { container } = render(<Card backArt="back" frontArt="front" faceUp={true} onTap={() => {}} disabled />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toBeDisabled();
  });
});
