import { describe, expect, it } from 'vitest';
import {
  ADD_RANGES,
  createAddRound,
  evaluateBowlDrop,
  moveItemToBowl,
  moveNextItemToBowl,
  tryPickSum,
} from '../modes/add/addLogic';

describe('Rainbow Bowl Add logic', () => {
  it('range 1-5 produces sums in [2, 5] and range 6-10 produces sums in [6, 10], with both addends >= 1 and contrasting treats/colors', () => {
    for (const range of ADD_RANGES) {
      for (let i = 0; i <= 15; i++) {
        const round = createAddRound(range, i, () => 0.45);
        expect(round.leftCount).toBeGreaterThanOrEqual(1);
        expect(round.rightCount).toBeGreaterThanOrEqual(1);
        expect(round.sum).toBe(round.leftCount + round.rightCount);
        expect(round.items).toHaveLength(round.sum);
        expect(round.leftColor.id).not.toBe(round.rightColor.id);
        expect(round.leftTreat).not.toBe(round.rightTreat);
        expect(round.phase).toBe('combine');

        if (range === '1-5') {
          expect(round.sum).toBeGreaterThanOrEqual(2);
          expect(round.sum).toBeLessThanOrEqual(5);
        } else {
          expect(round.sum).toBeGreaterThanOrEqual(6);
          expect(round.sum).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('choices always contain exact sum plus 2 unique nearby distractors in [2, 10]', () => {
    for (const range of ADD_RANGES) {
      for (let i = 0; i <= 15; i++) {
        const round = createAddRound(range, i, () => 0.31);
        expect(round.choices).toHaveLength(3);
        const vals = round.choices.map((c) => c.value);
        expect(new Set(vals).size).toBe(3);
        expect(vals).toContain(round.sum);
        for (const v of vals) {
          expect(v).toBeGreaterThanOrEqual(2);
          expect(v).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('moveItemToBowl is idempotent on duplicate taps and transitions to pick phase once all items are in bowl', () => {
    let round = createAddRound('1-5', 1, () => 0.5); // 2 + 1 = 3
    const firstId = round.items[0].id;

    const firstMove = moveItemToBowl(round, firstId);
    expect(firstMove.movedItem?.id).toBe(firstId);
    expect(firstMove.newCount).toBe(1);
    expect(firstMove.round.movedCount).toBe(1);
    expect(firstMove.round.phase).toBe('combine');

    // Duplicate tap on same item is safely ignored
    const dupMove = moveItemToBowl(firstMove.round, firstId);
    expect(dupMove.movedItem).toBeNull();
    expect(dupMove.newCount).toBe(1);
    expect(dupMove.round.movedCount).toBe(1);

    round = firstMove.round;
    for (const item of round.items.slice(1)) {
      const res = moveItemToBowl(round, item.id);
      round = res.round;
    }

    expect(round.movedCount).toBe(round.sum);
    expect(round.phase).toBe('pick');
    expect(round.items.every((it) => it.inBowl)).toBe(true);
  });

  it('moveNextItemToBowl moves left items then right items and safely no-ops once combine phase finishes', () => {
    let round = createAddRound('1-5', 1, () => 0.5); // leftCount=2, rightCount=1
    const movedSides: string[] = [];

    for (let step = 0; step < round.sum; step++) {
      const res = moveNextItemToBowl(round);
      expect(res.movedItem).not.toBeNull();
      movedSides.push(res.movedItem!.side);
      round = res.round;
    }

    expect(movedSides).toEqual(['left', 'left', 'right']);
    expect(round.phase).toBe('pick');

    // Extra mash on '+' safely no-ops
    const extra = moveNextItemToBowl(round);
    expect(extra.movedItem).toBeNull();
    expect(extra.newCount).toBe(round.sum);
    expect(extra.round.movedCount).toBe(round.sum);
  });

  it('tryPickSum ignores taps during combine phase, hints after 2 misses in pick phase, and completes on exact sum', () => {
    let round = createAddRound('6-10', 0, () => 0.5);
    const early = tryPickSum(round, round.sum);
    expect(early.outcome).toBe('ignored');
    expect(early.round.phase).toBe('combine');

    while (round.phase === 'combine') {
      round = moveNextItemToBowl(round).round;
    }

    const wrongVal = round.choices.find((c) => c.value !== round.sum)!.value;
    const miss1 = tryPickSum(round, wrongVal);
    expect(miss1.outcome).toBe('wrong');
    expect(miss1.shouldHint).toBe(false);
    expect(miss1.round.misses).toBe(1);

    const miss2 = tryPickSum(miss1.round, wrongVal);
    expect(miss2.outcome).toBe('wrong');
    expect(miss2.shouldHint).toBe(true);
    expect(miss2.round.misses).toBe(2);

    const win = tryPickSum(miss2.round, round.sum);
    expect(win.outcome).toBe('correct');
    expect(win.round.phase).toBe('complete');
  });

  it('evaluateBowlDrop accepts drops within 28px padded bowl bounds and rejects far drops', () => {
    const bowlRect = { left: 200, top: 300, width: 400, height: 180 };
    expect(
      evaluateBowlDrop({ left: 350, top: 276, width: 64, height: 64 }, bowlRect),
    ).toBe(true);
    expect(
      evaluateBowlDrop({ left: 20, top: 40, width: 64, height: 64 }, bowlRect),
    ).toBe(false);
  });
});
