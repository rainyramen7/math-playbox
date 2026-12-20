import { TODDLER_PALETTE, type ColorSwatch } from '../../palette';
import type { CritterKind, GoalKind } from './critterSvgs';

export interface BridgeStone {
  index: number;
  value: number;
  isGap: boolean;
  filled: boolean;
  color: ColorSwatch;
}

export interface StoneChoice {
  value: number;
  color: ColorSwatch;
}

export interface StonesRound {
  roundIndex: number;
  stones: BridgeStone[];
  gapIndex: number;
  choices: StoneChoice[];
  critter: CritterKind;
  goal: GoalKind;
  critterIndex: number;
  misses: number;
  complete: boolean;
}

export interface PlaceStoneResult {
  round: StonesRound;
  outcome: 'correct' | 'wrong' | 'ignored';
  placedValue?: number;
  cueValues?: number[];
  shouldHint?: boolean;
}

interface CuratedStep {
  start: number;
  gapIndex: 1 | 2 | 3;
}

// Gentle progression from 1..4 all the way up to 47..50, hitting decade transitions along the way.
const CURATED_STEPS: readonly CuratedStep[] = [
  { start: 1, gapIndex: 2 }, // 1, 2, ?, 4
  { start: 2, gapIndex: 3 }, // 2, 3, 4, ?
  { start: 4, gapIndex: 1 }, // 4, ?, 6, 7
  { start: 6, gapIndex: 1 }, // 6, ?, 8, 9
  { start: 7, gapIndex: 3 }, // 7, 8, 9, ?
  { start: 8, gapIndex: 2 }, // 8, 9, ?, 11
  { start: 11, gapIndex: 2 }, // 11, 12, ?, 14
  { start: 14, gapIndex: 3 }, // 14, 15, 16, ?
  { start: 17, gapIndex: 2 }, // 17, 18, ?, 20
  { start: 18, gapIndex: 2 }, // 18, 19, ?, 21
  { start: 21, gapIndex: 1 }, // 21, ?, 23, 24
  { start: 24, gapIndex: 3 }, // 24, 25, 26, ?
  { start: 28, gapIndex: 2 }, // 28, 29, ?, 31
  { start: 31, gapIndex: 2 }, // 31, 32, ?, 34
  { start: 35, gapIndex: 1 }, // 35, ?, 37, 38
  { start: 38, gapIndex: 2 }, // 38, 39, ?, 41
  { start: 43, gapIndex: 3 }, // 43, 44, 45, ?
  { start: 47, gapIndex: 2 }, // 47, 48, ?, 50
];

const CRITTERS: readonly CritterKind[] = ['frog', 'bunny', 'duck', 'dino'];
const GOALS: readonly GoalKind[] = ['star', 'berry'];
const CHOICE_COLORS = [1, 8, 6]; // tangerine, magenta, royal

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

function pickDistractors(target: number, visibleValues: Set<number>, rng: () => number): number[] {
  const offsets = [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5];
  const pool: number[] = [];
  for (const offset of offsets) {
    const v = target + offset;
    if (v >= 1 && v <= 50 && v !== target && !visibleValues.has(v) && !pool.includes(v)) {
      pool.push(v);
    }
  }
  const near = shuffleWithRng(pool.slice(0, Math.min(5, pool.length)), rng);
  const picked: number[] = [];
  for (const v of near) {
    if (picked.length >= 2) break;
    picked.push(v);
  }
  for (const v of pool) {
    if (picked.length >= 2) break;
    if (!picked.includes(v)) picked.push(v);
  }
  for (let v = 1; v <= 50 && picked.length < 2; v++) {
    if (v !== target && !visibleValues.has(v) && !picked.includes(v)) {
      picked.push(v);
    }
  }
  return picked;
}

export function createStonesRound(
  roundIndex: number,
  rng: () => number = Math.random,
): StonesRound {
  const normalizedIdx = Math.max(0, Math.floor(roundIndex));
  const step = CURATED_STEPS[normalizedIdx % CURATED_STEPS.length];
  const start = Math.max(1, Math.min(47, step.start));
  const gapIndex = step.gapIndex;

  const stoneColors = [5, 4, 7, 0]; // sky, emerald, purple, coral
  const stones: BridgeStone[] = Array.from({ length: 4 }, (_, index) => {
    const isGap = index === gapIndex;
    return {
      index,
      value: start + index,
      isGap,
      filled: !isGap,
      color: TODDLER_PALETTE[(stoneColors[index] + (normalizedIdx % 3 === 0 ? 0 : normalizedIdx)) % TODDLER_PALETTE.length],
    };
  });

  const target = stones[gapIndex].value;
  const visibleValues = new Set(stones.filter((s) => !s.isGap).map((s) => s.value));
  const distractors = pickDistractors(target, visibleValues, rng);
  const sortedChoiceVals = shuffleWithRng([target, ...distractors], rng);

  const choices: StoneChoice[] = sortedChoiceVals.map((value, i) => ({
    value,
    color: TODDLER_PALETTE[CHOICE_COLORS[i % CHOICE_COLORS.length]],
  }));

  return {
    roundIndex: normalizedIdx,
    stones,
    gapIndex,
    choices,
    critter: CRITTERS[normalizedIdx % CRITTERS.length],
    goal: GOALS[normalizedIdx % GOALS.length],
    critterIndex: Math.max(0, gapIndex - 1),
    misses: 0,
    complete: false,
  };
}

export function tryPlaceStone(round: StonesRound, chosenValue: number): PlaceStoneResult {
  if (round.complete) {
    return { round, outcome: 'ignored' };
  }

  const target = round.stones[round.gapIndex].value;
  if (chosenValue === target) {
    const choiceColor = round.choices.find((c) => c.value === chosenValue)?.color;
    const nextStones = round.stones.map((s) =>
      s.index === round.gapIndex
        ? { ...s, filled: true, color: choiceColor ?? s.color }
        : s,
    );
    return {
      round: {
        ...round,
        stones: nextStones,
        critterIndex: nextStones.length - 1,
        complete: true,
      },
      outcome: 'correct',
      placedValue: target,
    };
  }

  const nextMisses = round.misses + 1;
  return {
    round: {
      ...round,
      misses: nextMisses,
    },
    outcome: 'wrong',
    cueValues: round.stones.slice(0, round.gapIndex).map((s) => s.value),
    shouldHint: nextMisses >= 2,
  };
}
