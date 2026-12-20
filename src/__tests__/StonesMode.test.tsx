import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../audio/soundEngine';
import { StonesMode } from '../modes/StonesMode';

describe('Simplified StonesMode UI', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    soundEngine.setEnabled(false);
  });

  it('renders 4 big stones, rotating critter, goal item, and 3 choices with no range pills', () => {
    render(<StonesMode />);

    expect(screen.queryByRole('button', { name: '1-10' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '31-50' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId(/^bridge-stone-/)).toHaveLength(4);
    expect(screen.getByTestId('stones-critter')).toHaveAttribute('data-critter', 'frog');
    expect(screen.getByTestId('stones-goal')).toBeInTheDocument();
    expect(screen.getByTestId('active-gap-stone')).toHaveTextContent('?');
    expect(screen.getAllByTestId(/^stone-choice-/)).toHaveLength(3);
  });

  it('tapping the right stone fills the gap, hops critter to the goal, and celebrates', () => {
    vi.useFakeTimers();
    render(<StonesMode />);

    const target = screen.getByTestId('active-gap-stone').getAttribute('data-target-value')!;
    fireEvent.click(screen.getByTestId(`stone-choice-${target}`));

    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByTestId('stones-critter')).toHaveAttribute('data-stone-index', '3');
    expect(screen.queryByTestId('stones-goal')).not.toBeInTheDocument();
  });

  it('wiggles wrong choice and hints right choice after 2 misses', () => {
    render(<StonesMode />);

    const target = screen.getByTestId('active-gap-stone').getAttribute('data-target-value')!;
    const choices = screen.getAllByTestId(/^stone-choice-/);
    const wrong = choices.find((c) => c.getAttribute('data-value') !== target)!;
    const right = screen.getByTestId(`stone-choice-${target}`);

    fireEvent.click(wrong);
    expect(wrong.className).toContain('stone-choice--wiggle');
    expect(right.className).not.toContain('stone-choice--hint');

    fireEvent.click(wrong);
    expect(right.className).toContain('stone-choice--hint');
  });

  it('tapping Next cancels pending celebration auto-advance and loads next critter/round', () => {
    vi.useFakeTimers();
    render(<StonesMode />);

    const target = screen.getByTestId('active-gap-stone').getAttribute('data-target-value')!;
    fireEvent.click(screen.getByTestId(`stone-choice-${target}`));
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));

    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-round', '1');
    expect(screen.getByTestId('stones-critter')).toHaveAttribute('data-critter', 'bunny');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-round', '1');
  });

  it('tapping a visible stone speaks its number when audio is on', () => {
    soundEngine.setEnabled(true);
    const spy = vi.spyOn(soundEngine, 'speak').mockImplementation(() => {});
    render(<StonesMode />);

    fireEvent.click(screen.getByTestId('bridge-stone-0'));
    expect(spy).toHaveBeenCalledWith('1');
    spy.mockRestore();
  });
});
