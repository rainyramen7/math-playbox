import { describe, expect, it } from 'vitest';
import { createStonesRound, tryPlaceStone } from '../modes/stones/stonesLogic';

describe('Simplified Rainbow Stepping Stones logic', () => {
  it('starts at 1, 2, ?, 4 and ramps gently up through 47, 48, ?, 50', () => {
    const first = createStonesRound(0, () => 0.4);
    expect(first.stones.map((s) => s.value)).toEqual([1, 2, 3, 4]);
    expect(first.gapIndex).toBe(2);
    expect(first.critter).toBe('frog');
    expect(first.goal).toBe('star');

    const starts = Array.from({ length: 18 }, (_, i) => createStonesRound(i, () => 0.5).stones[0].value);
    expect(starts[0]).toBe(1);
    expect(starts[starts.length - 1]).toBe(47);
    expect(starts.some((s) => s === 28)).toBe(true); // decade crossing 28..31
    expect(starts.some((s) => s === 18)).toBe(true); // decade crossing 18..21
  });

  it('always produces 4 consecutive stones in [1, 50], exactly 1 gap (never index 0), and 3 unique choices', () => {
    const critters = new Set<string>();
    for (let i = 0; i < 24; i++) {
      const round = createStonesRound(i, () => 0.35);
      critters.add(round.critter);
      expect(round.stones).toHaveLength(4);
      expect(round.stones[0].isGap).toBe(false);
      expect(round.stones.filter((s) => s.isGap)).toHaveLength(1);
      expect(round.gapIndex).toBeGreaterThanOrEqual(1);
      expect(round.gapIndex).toBeLessThanOrEqual(3);

      for (let s = 0; s < 4; s++) {
        expect(round.stones[s].value).toBeGreaterThanOrEqual(1);
        expect(round.stones[s].value).toBeLessThanOrEqual(50);
        if (s > 0) {
          expect(round.stones[s].value).toBe(round.stones[s - 1].value + 1);
        }
      }

      const values = round.choices.map((c) => c.value);
      expect(values).toHaveLength(3);
      expect(new Set(values).size).toBe(3);
      expect(values).toContain(round.stones[round.gapIndex].value);

      const visible = new Set(round.stones.filter((s) => !s.isGap).map((s) => s.value));
      for (const v of values) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(50);
        expect(visible.has(v)).toBe(false);
      }
    }
    expect(critters.size).toBe(4);
  });

  it('handles correct placement and gentle miss hints cleanly', () => {
    const round = createStonesRound(0, () => 0.5);
    const target = round.stones[round.gapIndex].value;
    const wrong = round.choices.find((c) => c.value !== target)!;

    const miss1 = tryPlaceStone(round, wrong.value);
    expect(miss1.outcome).toBe('wrong');
    expect(miss1.shouldHint).toBe(false);
    expect(miss1.cueValues).toEqual([1, 2]);
    expect(miss1.round.complete).toBe(false);

    const miss2 = tryPlaceStone(miss1.round, wrong.value);
    expect(miss2.outcome).toBe('wrong');
    expect(miss2.shouldHint).toBe(true);

    const win = tryPlaceStone(miss2.round, target);
    expect(win.outcome).toBe('correct');
    expect(win.placedValue).toBe(target);
    expect(win.round.complete).toBe(true);
    expect(win.round.stones[round.gapIndex].filled).toBe(true);
    expect(win.round.critterIndex).toBe(3);
  });
});
