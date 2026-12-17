import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../audio/soundEngine';
import { StonesMode } from '../modes/StonesMode';

describe('StonesMode UI', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    soundEngine.setEnabled(false);
  });

  it('renders 5 bridge stones, frog, range pills (1-10..31-50), and 3 stone choices', () => {
    render(<StonesMode />);

    expect(screen.getByRole('button', { name: '1-10' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '11-20' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '21-30' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '31-50' })).toBeInTheDocument();

    expect(screen.getAllByTestId(/^bridge-stone-/)).toHaveLength(5);
    expect(screen.getByTestId('stones-frog')).toBeInTheDocument();
    expect(screen.getByTestId('active-gap-stone')).toHaveTextContent('?');
    expect(screen.getAllByTestId(/^stone-choice-/)).toHaveLength(3);
  });

  it('tapping correct stone fills gap, advances frog, and celebrates on round completion', () => {
    render(<StonesMode />);

    const activeGap = screen.getByTestId('active-gap-stone');
    const targetVal = activeGap.getAttribute('data-target-value')!;
    const correctChoice = screen
      .getAllByTestId(/^stone-choice-/)
      .find((btn) => btn.getAttribute('data-value') === targetVal)!;

    fireEvent.click(correctChoice);

    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('stones-frog')).toHaveAttribute('data-stone-index', '4');
    expect(screen.getByRole('button', { name: 'Next round' }).className).toContain(
      'nav-arrow-btn--pulse',
    );
  });

  it('tapping wrong stone wiggles it without failing, pulses cue stones, and hints correct stone after 2 misses', () => {
    render(<StonesMode />);

    const activeGap = screen.getByTestId('active-gap-stone');
    const targetVal = activeGap.getAttribute('data-target-value')!;
    const choices = screen.getAllByTestId(/^stone-choice-/);
    const wrongChoice = choices.find((btn) => btn.getAttribute('data-value') !== targetVal)!;
    const correctChoice = choices.find((btn) => btn.getAttribute('data-value') === targetVal)!;

    fireEvent.click(wrongChoice);
    expect(screen.queryByTestId('celebration-overlay')).not.toBeInTheDocument();
    expect(wrongChoice.className).toContain('stone-choice--wiggle');
    expect(correctChoice.className).not.toContain('stone-choice--hint');

    fireEvent.click(wrongChoice);
    expect(correctChoice.className).toContain('stone-choice--hint');
    expect(screen.getByTestId('active-gap-stone')).toBeInTheDocument();
  });

  it('switching range pill to 31-50 loads a 31-50 sequence and cancels pending celebration auto-advance timer', () => {
    vi.useFakeTimers();
    render(<StonesMode />);

    const activeGap = screen.getByTestId('active-gap-stone');
    const targetVal = activeGap.getAttribute('data-target-value')!;
    const correctChoice = screen
      .getAllByTestId(/^stone-choice-/)
      .find((btn) => btn.getAttribute('data-value') === targetVal)!;

    fireEvent.click(correctChoice);
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '31-50' }));
    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-range', '31-50');
    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-round', '0');

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-range', '31-50');
    expect(screen.getByTestId('stones-stage')).toHaveAttribute('data-round', '0');
    expect(Number(screen.getByTestId('bridge-stone-0').textContent)).toBeGreaterThanOrEqual(31);
  });

  it('tapping an already-placed stone speaks its number when audio is enabled', () => {
    soundEngine.setEnabled(true);
    const speakSpy = vi.spyOn(soundEngine, 'speak').mockImplementation(() => {});
    render(<StonesMode />);

    const stone0 = screen.getByTestId('bridge-stone-0');
    const expectedText = stone0.textContent!.trim();
    fireEvent.click(stone0);

    expect(speakSpy).toHaveBeenCalledWith(expectedText);
    speakSpy.mockRestore();
  });

  it('dropping a dragged stone far away in open pond space cancels cleanly without triggering a miss', () => {
    render(<StonesMode />);

    const activeGap = screen.getByTestId('active-gap-stone');
    const targetVal = activeGap.getAttribute('data-target-value')!;
    const wrongChoice = screen
      .getAllByTestId(/^stone-choice-/)
      .find((btn) => btn.getAttribute('data-value') !== targetVal)!;

    vi.spyOn(activeGap, 'getBoundingClientRect').mockReturnValue({
      left: 400,
      top: 150,
      width: 100,
      height: 100,
      right: 500,
      bottom: 250,
      x: 400,
      y: 150,
      toJSON: () => {},
    });
    vi.spyOn(wrongChoice, 'getBoundingClientRect').mockReturnValue({
      left: 40,
      top: 520,
      width: 100,
      height: 100,
      right: 140,
      bottom: 620,
      x: 40,
      y: 520,
      toJSON: () => {},
    });

    fireEvent.pointerDown(wrongChoice, { pointerId: 1, clientX: 90, clientY: 570 });
    fireEvent.pointerMove(wrongChoice, { pointerId: 1, clientX: 130, clientY: 540 });
    fireEvent.pointerUp(wrongChoice, { pointerId: 1, clientX: 130, clientY: 540 });

    expect(wrongChoice.className).not.toContain('stone-choice--wiggle');
  });
});
