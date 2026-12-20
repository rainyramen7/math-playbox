import { describe, expect, it } from 'vitest';
import {
  advanceToPopPhase,
  countBalloon,
  createSubtractRound,
  popTargetBalloon,
  tryPickDifference,
} from '../modes/subtract/subtractLogic';

describe('Pop & Take Away subtraction logic', () => {
  it('starts in count phase and ramps cleanly from 2-1 up to 10-4', () => {
    const r0 = createSubtractRound(0, () => 0.5);
    expect([r0.total, r0.take, r0.answer]).toEqual([2, 1, 1]);
    expect(r0.phase).toBe('count');
    expect(r0.countedCount).toBe(0);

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

  it('counts balloons idempotently in any order before advancing to pop phase', () => {
    const r = createSubtractRound(1, () => 0.5); // 3 - 1 = 2
    // Trying to pop before counting is ignored
    expect(popTargetBalloon(r, 2).outcome).toBe('ignored');

    const c1 = countBalloon(r, 2);
    expect(c1.outcome).toBe('counted');
    expect(c1.countOrder).toBe(1);
    expect(c1.allCounted).toBe(false);

    // Duplicate tap ignored
    const dup = countBalloon(c1.round, 2);
    expect(dup.outcome).toBe('ignored');
    expect(dup.round.countedCount).toBe(1);

    const c2 = countBalloon(c1.round, 0);
    expect(c2.countOrder).toBe(2);
    expect(c2.allCounted).toBe(false);
    // Cannot advance early
    expect(advanceToPopPhase(c2.round).phase).toBe('count');

    const c3 = countBalloon(c2.round, 1);
    expect(c3.countOrder).toBe(3);
    expect(c3.allCounted).toBe(true);

    const popRound = advanceToPopPhase(c3.round);
    expect(popRound.phase).toBe('pop');
  });

  it('ignores non-target pops and transitions to pick phase once all target balloons pop', () => {
    let r = createSubtractRound(1, () => 0.5); // 3 - 1 = 2
    for (const b of r.balloons) {
      r = countBalloon(r, b.id).round;
    }
    r = advanceToPopPhase(r);

    const nonTarget = r.balloons.find((b) => !b.isTarget)!;
    const target = r.balloons.find((b) => b.isTarget)!;

    const ignored = popTargetBalloon(r, nonTarget.id);
    expect(ignored.outcome).toBe('ignored');
    expect(ignored.round.phase).toBe('pop');

    const popped = popTargetBalloon(r, target.id);
    expect(popped.outcome).toBe('popped');
    expect(popped.poppedCount).toBe(1);
    expect(popped.round.phase).toBe('pick');

    const dup = popTargetBalloon(popped.round, target.id);
    expect(dup.outcome).toBe('ignored');
  });

  it('hints after 2 wrong answers and completes on exact difference', () => {
    let r = createSubtractRound(2, () => 0.5); // 4 - 1 = 3
    for (const b of r.balloons) {
      r = countBalloon(r, b.id).round;
    }
    r = advanceToPopPhase(r);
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
