import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../audio/soundEngine';
import { AddMode } from '../modes/AddMode';

describe('Simplified AddMode UI', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    soundEngine.setEnabled(false);
  });

  it('renders both color-coded groups, equation, and 3 answer cards on one screen immediately', () => {
    render(<AddMode />);

    expect(screen.getByTestId('add-equation')).toHaveTextContent('1 + 1 = ?');
    expect(screen.getByTestId('add-group-left')).toBeInTheDocument();
    expect(screen.getByTestId('add-group-right')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^add-treat-/)).toHaveLength(2);
    expect(screen.getAllByTestId(/^add-choice-/)).toHaveLength(3);
  });

  it('tapping treats displays count bubble and speaks number when audio is enabled', () => {
    soundEngine.setEnabled(true);
    const spy = vi.spyOn(soundEngine, 'speak').mockImplementation(() => {});
    render(<AddMode />);

    fireEvent.click(screen.getByTestId('add-treat-1'));
    expect(screen.getByTestId('add-count-bubble')).toHaveTextContent('2');
    expect(spy).toHaveBeenCalledWith('2');
    spy.mockRestore();
  });

  it('wrong answer wiggles without failing and hints right answer after 2 misses', () => {
    render(<AddMode />);

    const wrong = screen.getAllByTestId(/^add-choice-/).find((c) => c.getAttribute('data-value') !== '2')!;
    fireEvent.click(wrong);
    expect(wrong.className).toContain('choice-tile--wiggle');
    expect(screen.queryByTestId('add-choice-hint-dots')).not.toBeInTheDocument();

    fireEvent.click(wrong);
    expect(screen.getByTestId('add-choice-2').className).toContain('choice-tile--hint');
    expect(screen.getByTestId('add-choice-hint-dots')).toBeInTheDocument();
  });

  it('picking the exact sum solves the equation, celebrates, and cancels auto-advance on Next', () => {
    vi.useFakeTimers();
    render(<AddMode />);

    fireEvent.click(screen.getByTestId('add-choice-2'));
    expect(screen.getByTestId('add-equation')).toHaveTextContent('1 + 1 = 2');
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByTestId('add-equation')).toHaveTextContent('1 + 2 = ?');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-round', '1');
  });
});
