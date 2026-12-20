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

  it('renders a single unified visual equation with no duplicate top numbers', () => {
    render(<AddMode />);

    expect(screen.getByTestId('add-group-left')).toBeInTheDocument();
    expect(screen.getByTestId('add-group-right')).toBeInTheDocument();
    expect(screen.getByTestId('add-count-left')).toHaveTextContent('1');
    expect(screen.getByTestId('add-count-right')).toHaveTextContent('1');
    expect(screen.getByTestId('add-answer-slot')).toHaveTextContent('?');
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

  it('wrong answer plays a gentle, slow recount wave (~650ms per fruit) and hints after 2 misses', () => {
    vi.useFakeTimers();
    render(<AddMode />);

    const wrong = screen.getAllByTestId(/^add-choice-/).find((c) => c.getAttribute('data-value') !== '2')!;
    fireEvent.click(wrong);
    expect(wrong.className).toContain('choice-tile--wiggle');
    expect(screen.getByTestId('add-count-bubble')).toHaveTextContent('1');

    // Still showing 1 after 400ms (slow enough for a toddler to follow!)
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('add-count-bubble')).toHaveTextContent('1');

    // Advances to 2 around 650ms
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('add-count-bubble')).toHaveTextContent('2');

    // Second miss shows persistent mini-dot hint on the correct card
    fireEvent.click(wrong);
    expect(screen.getByTestId('add-choice-2').className).toContain('choice-tile--hint');
    expect(screen.getByTestId('add-choice-hint-dots')).toBeInTheDocument();
  });

  it('picking the exact sum solves the answer slot, celebrates, and cancels auto-advance on Next', () => {
    vi.useFakeTimers();
    render(<AddMode />);

    fireEvent.click(screen.getByTestId('add-choice-2'));
    expect(screen.getByTestId('add-answer-slot')).toHaveTextContent('2');
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByTestId('add-count-left')).toHaveTextContent('1');
    expect(screen.getByTestId('add-count-right')).toHaveTextContent('2');
    expect(screen.getByTestId('add-answer-slot')).toHaveTextContent('?');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-round', '1');
  });
});
