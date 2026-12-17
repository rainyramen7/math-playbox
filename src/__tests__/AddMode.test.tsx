import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../audio/soundEngine';
import { AddMode } from '../modes/AddMode';

describe('AddMode UI', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    soundEngine.setEnabled(false);
  });

  it('renders equation strip, two color-coded dishes, glowing + button, and rainbow bowl in combine phase', () => {
    render(<AddMode />);

    expect(screen.getByRole('button', { name: '1-5' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '6-10' })).toBeInTheDocument();
    expect(screen.getByTestId('add-equation')).toHaveTextContent('1 + 1 = ?');
    expect(screen.getByRole('button', { name: 'Add treat to bowl' })).toBeInTheDocument();
    expect(screen.getByTestId('rainbow-bowl')).toBeInTheDocument();
    expect(screen.queryAllByTestId(/^add-choice-/)).toHaveLength(0);
  });

  it('combining all treats via item taps or + button reveals 3 number answer cards and allows picking total', () => {
    render(<AddMode />);

    // Round 0 in 1-5 is 1 + 1 = 2: tap first treat, then tap '+' for second
    const dishTreats = screen.getAllByTestId(/^dish-treat-/);
    expect(dishTreats).toHaveLength(2);

    fireEvent.click(dishTreats[0]);
    expect(screen.getAllByTestId(/^bowl-treat-/)).toHaveLength(1);
    expect(screen.queryAllByTestId(/^add-choice-/)).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Add treat to bowl' }));
    expect(screen.getAllByTestId(/^bowl-treat-/)).toHaveLength(2);

    const choices = screen.getAllByTestId(/^add-choice-/);
    expect(choices).toHaveLength(3);

    fireEvent.click(screen.getByTestId('add-choice-2'));
    expect(screen.getByTestId('add-equation')).toHaveTextContent('1 + 1 = 2');
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();
  });

  it('tapping treats inside the bowl recounts them and speaks count when audio is on', () => {
    render(<AddMode />);

    const plusBtn = screen.getByRole('button', { name: 'Add treat to bowl' });
    fireEvent.click(plusBtn);
    fireEvent.click(plusBtn);

    soundEngine.setEnabled(true);
    const speakSpy = vi.spyOn(soundEngine, 'speak').mockImplementation(() => {});

    const bowlTreats = screen.getAllByTestId(/^bowl-treat-/);
    fireEvent.click(bowlTreats[1]);

    expect(screen.getByTestId('bowl-count-badge')).toHaveTextContent('2');
    expect(speakSpy).toHaveBeenCalledWith('2');
    speakSpy.mockRestore();
  });

  it('wrong answer wiggles card without failing and shows mini-dot hint after 2 misses', () => {
    render(<AddMode />);

    const plusBtn = screen.getByRole('button', { name: 'Add treat to bowl' });
    fireEvent.click(plusBtn);
    fireEvent.click(plusBtn);

    const choices = screen.getAllByTestId(/^add-choice-/);
    const wrongChoice = choices.find((c) => c.getAttribute('data-value') !== '2')!;
    const correctChoice = screen.getByTestId('add-choice-2');

    fireEvent.click(wrongChoice);
    expect(wrongChoice.className).toContain('add-choice--wiggle');
    expect(screen.queryByTestId('add-choice-hint-dots')).not.toBeInTheDocument();

    fireEvent.click(wrongChoice);
    expect(correctChoice.className).toContain('add-choice--hint');
    expect(screen.getByTestId('add-choice-hint-dots')).toBeInTheDocument();
  });

  it('switching range to 6-10 loads a 6-10 sum round and cancels any pending celebration timer', () => {
    vi.useFakeTimers();
    render(<AddMode />);

    const plusBtn = screen.getByRole('button', { name: 'Add treat to bowl' });
    fireEvent.click(plusBtn);
    fireEvent.click(plusBtn);
    fireEvent.click(screen.getByTestId('add-choice-2'));
    expect(screen.getByTestId('celebration-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '6-10' }));
    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-range', '6-10');
    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-round', '0');

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-range', '6-10');
    expect(screen.getByTestId('add-stage')).toHaveAttribute('data-round', '0');
    expect(screen.getByTestId('add-equation')).toHaveTextContent('3 + 3 = ?');
  });
});
