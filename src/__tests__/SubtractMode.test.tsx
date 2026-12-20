import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../audio/soundEngine';
import { SubtractMode } from '../modes/SubtractMode';

describe('SubtractMode UI', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    soundEngine.setEnabled(false);
  });

  it('starts in count phase, counts all balloons first, then moves into pop phase and pick phase', () => {
    vi.useFakeTimers();
    render(<SubtractMode />);

    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'count');
    expect(screen.getByTestId('count-prompt')).toHaveTextContent('Count!');
    expect(screen.queryByTestId('pop-prompt')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId(/^subtract-choice-/)).toHaveLength(0);

    // Count balloons in any order
    fireEvent.click(screen.getByTestId('balloon-1'));
    expect(screen.getByTestId('balloon-counted-badge-1')).toHaveTextContent('1');
    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('1');

    fireEvent.click(screen.getByTestId('balloon-0'));
    expect(screen.getByTestId('balloon-counted-badge-0')).toHaveTextContent('2');

    // Holds the completed count long enough for a toddler to register it (still in count phase at 1000ms)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'count');
    expect(screen.getByTestId('count-prompt')).toHaveTextContent('2!');

    // Transitions smoothly to Pop phase after ~1800ms
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'pop');
    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('2 − 1 = ?');
    expect(screen.getByTestId('pop-prompt')).toHaveTextContent('Pop 1!');

    // Pop glowing target balloon -> reveals answer choices
    fireEvent.click(screen.getByTestId('balloon-1'));
    expect(screen.getByTestId('balloon-popped-1')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^subtract-choice-/)).toHaveLength(3);
  });

  it('cancels count-to-pop timer cleanly when Next is tapped', () => {
    vi.useFakeTimers();
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-0'));
    fireEvent.click(screen.getByTestId('balloon-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));

    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-round', '1');
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'count');

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'count');
  });

  it('wrong answer runs slow recount wave and hints right answer after 2 misses', () => {
    vi.useFakeTimers();
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-0'));
    fireEvent.click(screen.getByTestId('balloon-1'));
    act(() => {
      vi.advanceTimersByTime(1900);
    });
    fireEvent.click(screen.getByTestId('balloon-1'));

    const wrong = screen.getAllByTestId(/^subtract-choice-/).find((c) => c.getAttribute('data-value') !== '1')!;
    fireEvent.click(wrong);
    expect(wrong.className).toContain('choice-tile--wiggle');
    expect(screen.getByTestId('balloon-count-bubble')).toHaveTextContent('1');

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('balloon-count-bubble')).toHaveTextContent('1');

    fireEvent.click(wrong);
    expect(screen.getByTestId('subtract-choice-1').className).toContain('choice-tile--hint');
    expect(screen.getByTestId('subtract-choice-hint-dots')).toBeInTheDocument();
  });

  it('solves equation, celebrates, and cancels stale auto-advance timer on Next', () => {
    vi.useFakeTimers();
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-0'));
    fireEvent.click(screen.getByTestId('balloon-1'));
    act(() => {
      vi.advanceTimersByTime(1900);
    });
    fireEvent.click(screen.getByTestId('balloon-1'));
    fireEvent.click(screen.getByTestId('subtract-choice-1'));

    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('2 − 1 = 1');
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-round', '1');
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-phase', 'count');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-round', '1');
  });
});
