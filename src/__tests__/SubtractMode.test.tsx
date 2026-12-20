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

  it('starts in pop phase with Pop 1! prompt and hides answer tiles until glowing balloon is popped', () => {
    render(<SubtractMode />);

    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('2 − 1 = ?');
    expect(screen.getByTestId('pop-prompt')).toHaveTextContent('Pop 1!');
    expect(screen.queryAllByTestId(/^subtract-choice-/)).toHaveLength(0);

    fireEvent.click(screen.getByTestId('balloon-1'));
    expect(screen.getByTestId('balloon-popped-1')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^subtract-choice-/)).toHaveLength(3);
  });

  it('tapping a remaining balloon bounces it and speaks its count when audio is on', () => {
    soundEngine.setEnabled(true);
    const spy = vi.spyOn(soundEngine, 'speak').mockImplementation(() => {});
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-0'));
    expect(screen.getByTestId('balloon-count-bubble')).toHaveTextContent('1');
    expect(spy).toHaveBeenCalledWith('1');
    spy.mockRestore();
  });

  it('solves equation, celebrates, and cancels stale auto-advance timer on Next', () => {
    vi.useFakeTimers();
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-1'));
    fireEvent.click(screen.getByTestId('subtract-choice-1'));

    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('2 − 1 = 1');
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByTestId('subtract-equation')).toHaveTextContent('3 − 1 = ?');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('subtract-stage')).toHaveAttribute('data-round', '1');
  });

  it('wiggles wrong choice and hints right answer after 2 misses', () => {
    render(<SubtractMode />);

    fireEvent.click(screen.getByTestId('balloon-1'));
    const wrong = screen.getAllByTestId(/^subtract-choice-/).find((c) => c.getAttribute('data-value') !== '1')!;
    fireEvent.click(wrong);
    expect(wrong.className).toContain('choice-tile--wiggle');

    fireEvent.click(wrong);
    expect(screen.getByTestId('subtract-choice-1').className).toContain('choice-tile--hint');
    expect(screen.getByTestId('subtract-choice-hint-dots')).toBeInTheDocument();
  });
});
