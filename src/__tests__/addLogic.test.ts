import { describe, expect, it } from 'vitest';
import { createAddRound, tryPickSum } from '../modes/add/addLogic';

describe('Simplified Rainbow Add logic', () => {
  it('starts small (1+1, 1+2) and ramps smoothly up to 5+5=10', () => {
    const r0 = createAddRound(0, () => 0.5);
    expect([r0.leftCount, r0.rightCount, r0.sum]).toEqual([1, 1, 2]);

    const r1 = createAddRound(1, () => 0.5);
    expect([r1.leftCount, r1.rightCount, r1.sum]).toEqual([1, 2, 3]);

    const r15 = createAddRound(15, () => 0.5);
    expect([r15.leftCount, r15.rightCount, r15.sum]).toEqual([5, 5, 10]);
  });

  it('always produces 3 unique choices in [1, 10] containing exact sum and distinct treats/colors', () => {
    for (let i = 0; i < 20; i++) {
      const round = createAddRound(i, () => 0.42);
      expect(round.leftColor.id).not.toBe(round.rightColor.id);
      expect(round.leftTreat).not.toBe(round.rightTreat);
      const values = round.choices.map((c) => c.value);
      expect(values).toHaveLength(3);
      expect(new Set(values).size).toBe(3);
      expect(values).toContain(round.sum);
      for (const v of values) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(10);
      }
    }
  });

  it('handles misses with hint after 2 wrongs and completes on exact sum', () => {
    const round = createAddRound(1, () => 0.5); // 1 + 2 = 3
    const wrong = round.choices.find((c) => c.value !== 3)!.value;

    const m1 = tryPickSum(round, wrong);
    expect(m1.outcome).toBe('wrong');
    expect(m1.shouldHint).toBe(false);

    const m2 = tryPickSum(m1.round, wrong);
    expect(m2.outcome).toBe('wrong');
    expect(m2.shouldHint).toBe(true);

    const win = tryPickSum(m2.round, 3);
    expect(win.outcome).toBe('correct');
    expect(win.round.complete).toBe(true);
  });
});
