import { TODDLER_PALETTE, type ColorSwatch } from '../../palette';

export type StoneRange = '1-10' | '11-20' | '21-30' | '31-50';

export const STONE_RANGES: readonly StoneRange[] = ['1-10', '11-20', '21-30', '31-50'] as const;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BridgeStone {
  index: number;
  value: number;
  isGap: boolean;
  filled: boolean;
  color: ColorSwatch;
}

export interface StoneChoice {
  id: string;
  value: number;
  color: ColorSwatch;
  used: boolean;
}

export interface StonesRound {
  range: StoneRange;
  roundIndex: number;
  stones: BridgeStone[];
  choices: StoneChoice[];
  activeGapIndex: number | null;
  frogIndex: number;
  missesOnCurrentGap: number;
  complete: boolean;
}

export interface PlaceStoneResult {
  round: StonesRound;
  outcome: 'correct' | 'wrong' | 'ignored';
  placedValue?: number;
  cueValues?: number[];
  shouldHint?: boolean;
}

interface CuratedRun {
  start: number;
  singleGapIndex: number;
  doubleGapIndices: [number, number];
}

const CURATED_RUNS: Record<StoneRange, readonly CuratedRun[]> = {
  '1-10': [
    { start: 1, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 4, singleGapIndex: 3, doubleGapIndices: [2, 4] },
    { start: 6, singleGapIndex: 2, doubleGapIndices: [1, 4] },
    { start: 2, singleGapIndex: 4, doubleGapIndices: [2, 3] },
    { start: 5, singleGapIndex: 1, doubleGapIndices: [1, 3] },
    { start: 8, singleGapIndex: 2, doubleGapIndices: [2, 4] },
  ],
  '11-20': [
    { start: 11, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 18, singleGapIndex: 2, doubleGapIndices: [2, 4] },
    { start: 14, singleGapIndex: 3, doubleGapIndices: [1, 4] },
    { start: 16, singleGapIndex: 4, doubleGapIndices: [2, 3] },
    { start: 12, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 17, singleGapIndex: 3, doubleGapIndices: [1, 3] },
  ],
  '21-30': [
    { start: 21, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 28, singleGapIndex: 2, doubleGapIndices: [2, 4] },
    { start: 24, singleGapIndex: 3, doubleGapIndices: [1, 4] },
    { start: 26, singleGapIndex: 4, doubleGapIndices: [2, 3] },
    { start: 22, singleGapIndex: 1, doubleGapIndices: [1, 3] },
    { start: 27, singleGapIndex: 3, doubleGapIndices: [2, 4] },
  ],
  '31-50': [
    { start: 31, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 38, singleGapIndex: 2, doubleGapIndices: [2, 4] },
    { start: 46, singleGapIndex: 4, doubleGapIndices: [2, 4] },
    { start: 34, singleGapIndex: 3, doubleGapIndices: [1, 4] },
    { start: 42, singleGapIndex: 2, doubleGapIndices: [1, 3] },
    { start: 39, singleGapIndex: 1, doubleGapIndices: [1, 3] },
    { start: 44, singleGapIndex: 3, doubleGapIndices: [2, 4] },
    { start: 36, singleGapIndex: 4, doubleGapIndices: [1, 4] },
  ],
};

function findNextGapIndex(stones: readonly BridgeStone[]): number | null {
  const next = stones.find((s) => s.isGap && !s.filled);
  return next ? next.index : null;
}

function computeFrogIndex(stones: readonly BridgeStone[], activeGapIndex: number | null): number {
  if (activeGapIndex === null) {
    return stones.length - 1;
  }
  return Math.max(0, activeGapIndex - 1);
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickDistractorValues(
  neededValues: readonly number[],
  forbiddenValues: Set<number>,
  count: number,
  rng: () => number,
): number[] {
  const anchor = neededValues[0] ?? 5;
  const nearOffsets = [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6];
  const candidates: number[] = [];

  for (const offset of nearOffsets) {
    const v = anchor + offset;
    if (v >= 1 && v <= 50 && !forbiddenValues.has(v) && !candidates.includes(v)) {
      candidates.push(v);
    }
  }

  const picked: number[] = [];
  const shuffledNear = shuffleWithRng(candidates.slice(0, Math.min(6, candidates.length)), rng);
  for (const v of shuffledNear) {
    if (picked.length >= count) break;
    picked.push(v);
    forbiddenValues.add(v);
  }

  for (const v of candidates) {
    if (picked.length >= count) break;
    if (!forbiddenValues.has(v)) {
      picked.push(v);
      forbiddenValues.add(v);
    }
  }

  // Absolute fallback scan within [1, 50]
  for (let v = 1; v <= 50 && picked.length < count; v++) {
    if (!forbiddenValues.has(v)) {
      picked.push(v);
      forbiddenValues.add(v);
    }
  }

  return picked;
}

export function createStonesRound(
  range: StoneRange,
  roundIndex: number,
  rng: () => number = Math.random,
): StonesRound {
  const normalizedIdx = Math.max(0, Math.floor(roundIndex));
  const runs = CURATED_RUNS[range];
  const run = runs[normalizedIdx % runs.length];
  const start = Math.max(1, Math.min(46, run.start));

  const useTwoGaps = normalizedIdx >= 2 && normalizedIdx % 2 === 0;
  const gapSet = new Set<number>(
    useTwoGaps ? run.doubleGapIndices : [run.singleGapIndex],
  );
  // Guarantee index 0 is never a gap
  gapSet.delete(0);

  const colorOffset = (STONE_RANGES.indexOf(range) * 3 + normalizedIdx * 2) % TODDLER_PALETTE.length;

  const stones: BridgeStone[] = Array.from({ length: 5 }, (_, index) => {
    const isGap = gapSet.has(index);
    return {
      index,
      value: start + index,
      isGap,
      filled: !isGap,
      color: TODDLER_PALETTE[(colorOffset + index * 2) % TODDLER_PALETTE.length],
    };
  });

  const missingValues = stones.filter((s) => s.isGap).map((s) => s.value);
  const forbidden = new Set<number>(stones.map((s) => s.value));
  const distractorsNeeded = Math.max(0, 3 - missingValues.length);
  const distractors = pickDistractorValues(missingValues, forbidden, distractorsNeeded, rng);

  const rawValues = shuffleWithRng([...missingValues, ...distractors], rng);
  const choices: StoneChoice[] = rawValues.map((value, i) => ({
    id: `stone-choice-${normalizedIdx}-${value}`,
    value,
    color: TODDLER_PALETTE[(colorOffset + 1 + i * 3) % TODDLER_PALETTE.length],
    used: false,
  }));

  const activeGapIndex = findNextGapIndex(stones);
  return {
    range,
    roundIndex: normalizedIdx,
    stones,
    choices,
    activeGapIndex,
    frogIndex: computeFrogIndex(stones, activeGapIndex),
    missesOnCurrentGap: 0,
    complete: activeGapIndex === null,
  };
}

export function tryPlaceStone(round: StonesRound, choiceId: string): PlaceStoneResult {
  if (round.complete || round.activeGapIndex === null) {
    return { round, outcome: 'ignored' };
  }

  const choice = round.choices.find((c) => c.id === choiceId && !c.used);
  if (!choice) {
    return { round, outcome: 'ignored' };
  }

  const gapIdx = round.activeGapIndex;
  const gapStone = round.stones[gapIdx];

  if (choice.value === gapStone.value) {
    const nextStones = round.stones.map((s) =>
      s.index === gapIdx ? { ...s, filled: true, color: choice.color } : s,
    );
    const nextChoices = round.choices.map((c) =>
      c.id === choice.id ? { ...c, used: true } : c,
    );
    const nextGapIdx = findNextGapIndex(nextStones);
    const nextRound: StonesRound = {
      ...round,
      stones: nextStones,
      choices: nextChoices,
      activeGapIndex: nextGapIdx,
      frogIndex: computeFrogIndex(nextStones, nextGapIdx),
      missesOnCurrentGap: 0,
      complete: nextGapIdx === null,
    };
    return {
      round: nextRound,
      outcome: 'correct',
      placedValue: choice.value,
    };
  }

  const nextMisses = round.missesOnCurrentGap + 1;
  const cueValues = round.stones.slice(0, gapIdx).map((s) => s.value);
  return {
    round: {
      ...round,
      missesOnCurrentGap: nextMisses,
    },
    outcome: 'wrong',
    cueValues,
    shouldHint: nextMisses >= 2,
  };
}

export function evaluateStoneDrop(choiceRect: Rect, gapRect: Rect): 'snap' | 'cancel' {
  const cx1 = choiceRect.left + choiceRect.width / 2;
  const cy1 = choiceRect.top + choiceRect.height / 2;
  const cx2 = gapRect.left + gapRect.width / 2;
  const cy2 = gapRect.top + gapRect.height / 2;
  const dist = Math.hypot(cx1 - cx2, cy1 - cy2);

  if (dist <= 96) {
    return 'snap';
  }

  const pad = 24;
  const overlaps =
    choiceRect.left <= gapRect.left + gapRect.width + pad &&
    choiceRect.left + choiceRect.width >= gapRect.left - pad &&
    choiceRect.top <= gapRect.top + gapRect.height + pad &&
    choiceRect.top + choiceRect.height >= gapRect.top - pad;

  return overlaps ? 'snap' : 'cancel';
}
