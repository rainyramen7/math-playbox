import { describe, expect, it } from 'vitest';
import {
  createStonesRound,
  evaluateStoneDrop,
  STONE_RANGES,
  tryPlaceStone,
  type StoneRange,
} from '../modes/stones/stonesLogic';

describe('Rainbow Stepping Stones logic', () => {
  it('every range generates 5 consecutive stones clamped strictly within [1, 50] and never gaps index 0', () => {
    for (const range of STONE_RANGES) {
      for (let roundIdx = 0; roundIdx <= 15; roundIdx++) {
        const round = createStonesRound(range, roundIdx, () => 0.37);
        expect(round.stones).toHaveLength(5);
        expect(round.stones[0].isGap).toBe(false);
        expect(round.stones[0].filled).toBe(true);

        for (let i = 0; i < 5; i++) {
          expect(round.stones[i].value).toBeGreaterThanOrEqual(1);
          expect(round.stones[i].value).toBeLessThanOrEqual(50);
          if (i > 0) {
            expect(round.stones[i].value).toBe(round.stones[i - 1].value + 1);
          }
        }
      }
    }
  });

  it('curated rounds include decade bridges 18-22, 28-32, 38-42, and 46-50', () => {
    const collectStarts = (range: StoneRange) =>
      Array.from({ length: 10 }, (_, i) => createStonesRound(range, i, () => 0.5).stones[0].value);

    expect(collectStarts('11-20')).toContain(18);
    expect(collectStarts('21-30')).toContain(28);
    expect(collectStarts('31-50')).toContain(38);
    expect(collectStarts('31-50')).toContain(46);
  });

  it('rounds 0-1 have 1 gap and later rounds alternate 1 and 2 gaps, always with 3 unique choices in [1, 50]', () => {
    for (const range of STONE_RANGES) {
      for (let roundIdx = 0; roundIdx < 8; roundIdx++) {
        const round = createStonesRound(range, roundIdx, () => 0.42);
        const gaps = round.stones.filter((s) => s.isGap);

        if (roundIdx <= 1) {
          expect(gaps).toHaveLength(1);
        } else {
          const expectedGapCount = roundIdx % 2 === 0 ? 2 : 1;
          expect(gaps).toHaveLength(expectedGapCount);
        }

        expect(round.choices).toHaveLength(3);
        const choiceValues = round.choices.map((c) => c.value);
        expect(new Set(choiceValues).size).toBe(3);

        const visibleValues = new Set(round.stones.filter((s) => !s.isGap).map((s) => s.value));
        for (const v of choiceValues) {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(50);
          expect(visibleValues.has(v)).toBe(false);
        }

        for (const gap of gaps) {
          expect(choiceValues).toContain(gap.value);
        }
      }
    }
  });

  it('tryPlaceStone fills active gap left-to-right, advances frog across filled stones, and completes round', () => {
    // 1-gap round
    const r1 = createStonesRound('11-20', 0, () => 0.5);
    const firstGapIdx = r1.activeGapIndex!;
    expect(r1.frogIndex).toBe(firstGapIdx - 1);

    const correct1 = r1.choices.find((c) => c.value === r1.stones[firstGapIdx].value)!;
    const res1 = tryPlaceStone(r1, correct1.id);
    expect(res1.outcome).toBe('correct');
    expect(res1.placedValue).toBe(r1.stones[firstGapIdx].value);
    expect(res1.round.complete).toBe(true);
    expect(res1.round.activeGapIndex).toBeNull();
    expect(res1.round.frogIndex).toBe(4);

    // 2-gap round (roundIndex = 2)
    const r2 = createStonesRound('21-30', 2, () => 0.5);
    const gapIndices = r2.stones.filter((s) => s.isGap).map((s) => s.index);
    expect(gapIndices).toHaveLength(2);
    expect(r2.activeGapIndex).toBe(gapIndices[0]);
    expect(r2.frogIndex).toBe(gapIndices[0] - 1);

    // Trying second gap's stone first should be treated as wrong for the active left-most gap
    const secondGapChoice = r2.choices.find((c) => c.value === r2.stones[gapIndices[1]].value)!;
    const wrongOrder = tryPlaceStone(r2, secondGapChoice.id);
    expect(wrongOrder.outcome).toBe('wrong');
    expect(wrongOrder.round.activeGapIndex).toBe(gapIndices[0]);

    // Fill first gap
    const firstGapChoice = r2.choices.find((c) => c.value === r2.stones[gapIndices[0]].value)!;
    const mid = tryPlaceStone(r2, firstGapChoice.id);
    expect(mid.outcome).toBe('correct');
    expect(mid.round.complete).toBe(false);
    expect(mid.round.activeGapIndex).toBe(gapIndices[1]);
    expect(mid.round.frogIndex).toBe(gapIndices[1] - 1);
    expect(mid.round.missesOnCurrentGap).toBe(0);

    // Fill second gap
    const done = tryPlaceStone(mid.round, secondGapChoice.id);
    expect(done.outcome).toBe('correct');
    expect(done.round.complete).toBe(true);
    expect(done.round.frogIndex).toBe(4);
  });

  it('wrong choice returns cueValues of preceding stones and sets shouldHint after 2 misses without altering gaps', () => {
    const round = createStonesRound('1-10', 0, () => 0.25);
    const gapIdx = round.activeGapIndex!;
    const targetVal = round.stones[gapIdx].value;
    const wrongChoice = round.choices.find((c) => c.value !== targetVal)!;

    const miss1 = tryPlaceStone(round, wrongChoice.id);
    expect(miss1.outcome).toBe('wrong');
    expect(miss1.shouldHint).toBe(false);
    expect(miss1.cueValues).toEqual(round.stones.slice(0, gapIdx).map((s) => s.value));
    expect(miss1.round.stones[gapIdx].filled).toBe(false);

    const miss2 = tryPlaceStone(miss1.round, wrongChoice.id);
    expect(miss2.outcome).toBe('wrong');
    expect(miss2.shouldHint).toBe(true);
    expect(miss2.round.missesOnCurrentGap).toBe(2);
    expect(miss2.round.stones[gapIdx].filled).toBe(false);
  });

  it('evaluateStoneDrop snaps within 96px center distance or 24px padded overlap, and cancels cleanly in open pond space', () => {
    const gapRect = { left: 300, top: 200, width: 100, height: 100 };

    // Close center distance (~50px)
    expect(
      evaluateStoneDrop({ left: 350, top: 200, width: 96, height: 96 }, gapRect),
    ).toBe('snap');

    // Barely overlapping with 24px padding
    expect(
      evaluateStoneDrop({ left: 418, top: 200, width: 96, height: 96 }, gapRect),
    ).toBe('snap');

    // Far away in open pond space
    expect(
      evaluateStoneDrop({ left: 40, top: 450, width: 96, height: 96 }, gapRect),
    ).toBe('cancel');
  });
});
