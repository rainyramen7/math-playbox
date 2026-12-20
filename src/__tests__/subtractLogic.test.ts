import { describe, expect, it } from 'vitest';
import {
  createSubtractRound,
  popTargetBalloon,
  tryPickDifference,
} from '../modes/subtract/subtractLogic';

describe('Pop & Take Away subtraction logic', () => {
  it('starts small (2-1) and ramps cleanly up to 10-4 with valid balloon targets', () => {
    const r0 = createSubtractRound(0, () => 0.5);
    expect([r0.total, r0.take, r0.answer]).toEqual([2, 1, 1]);
    expect(r0.balloons.filter((b) => b.isTarget)).toHaveLength(1);
    expect(r0.phase).toBe('pop');

    for (let i = 0; i < 20; i++) {
      const round = createSubtractRound(i, () => 0.3);
      expect(round.answer).toBe(round.total - round.take);
      expect(round.answer).toBeGreaterThanOrEqual(1);
      expect(round.balloons.filter((b) => b.isTarget)).toHaveLength(round.take);
      const vals = round.choices.map((c) => c.value);
      expect(vals).toHaveLength(3);
      expect(new Set(vals).size).toBe(3);
      expect(vals).toContain(round.answer);
    }
  });

  it('ignores non-target pops and transitions to pick phase once all target balloons pop', () => {
    const r = createSubtractRound(1, () => 0.5); // 3 - 1 = 2
    const nonTarget = r.balloons.find((b) => !b.isTarget)!;
    const target = r.balloons.find((b) => b.isTarget)!;

    const ignored = popTargetBalloon(r, nonTarget.id);
    expect(ignored.outcome).toBe('ignored');
    expect(ignored.round.phase).toBe('pop');

    const popped = popTargetBalloon(r, target.id);
    expect(popped.outcome).toBe('popped');
    expect(popped.poppedCount).toBe(1);
    expect(popped.round.phase).toBe('pick');

    // Double pop ignored
    const dup = popTargetBalloon(popped.round, target.id);
    expect(dup.outcome).toBe('ignored');
  });

  it('hints after 2 wrong answers and completes on exact difference', () => {
    const r = createSubtractRound(2, () => 0.5); // 4 - 1 = 3
    const target = r.balloons.find((b) => b.isTarget)!;
    const pickPhase = popTargetBalloon(r, target.id).round;
    const wrong = pickPhase.choices.find((c) => c.value !== 3)!.value;

    const m1 = tryPickDifference(pickPhase, wrong);
    expect(m1.outcome).toBe('wrong');
    expect(m1.shouldHint).toBe(false);

    const m2 = tryPickDifference(m1.round, wrong);
    expect(m2.outcome).toBe('wrong');
    expect(m2.shouldHint).toBe(true);

    const win = tryPickDifference(m2.round, 3);
    expect(win.outcome).toBe('correct');
    expect(win.round.phase).toBe('complete');
  });
});
