import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio/soundEngine';

describe('Math Playbox App shell', () => {
  beforeEach(() => {
    soundEngine.setEnabled(false);
  });

  it('renders 2 visual game tiles on Home screen and audio toggle starts muted', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: 'Rainbow Stepping Stones' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rainbow Bowl Add' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();

    const audioBtn = screen.getByRole('button', { name: /sound/i });
    expect(audioBtn).toHaveAttribute('aria-pressed', 'false');
    expect(soundEngine.isEnabled()).toBe(false);
  });

  it('toggling audio updates aria-pressed and syncs soundEngine', () => {
    render(<App />);

    const audioBtn = screen.getByRole('button', { name: /sound/i });
    fireEvent.click(audioBtn);
    expect(audioBtn).toHaveAttribute('aria-pressed', 'true');
    expect(soundEngine.isEnabled()).toBe(true);

    fireEvent.click(audioBtn);
    expect(audioBtn).toHaveAttribute('aria-pressed', 'false');
    expect(soundEngine.isEnabled()).toBe(false);
  });

  it('navigating into a game shows Home button and returning Home stops speech', () => {
    const stopSpy = vi.spyOn(soundEngine, 'stopSpeech');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Rainbow Stepping Stones' }));
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rainbow Stepping Stones' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(stopSpy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Rainbow Stepping Stones' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rainbow Bowl Add' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rainbow Bowl Add' }));
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('button', { name: 'Rainbow Bowl Add' })).toBeInTheDocument();
    stopSpy.mockRestore();
  });
});
