import { pickContrastingPair, TODDLER_PALETTE, type ColorSwatch } from '../../palette';

export type TreatKind =
  | 'strawberry'
  | 'blueberry'
  | 'star'
  | 'grape'
  | 'apple'
  | 'orange'
  | 'heart'
  | 'gem';

export interface AddChoice {
  value: number;
  color: ColorSwatch;
}

export interface AddRound {
  roundIndex: number;
  leftCount: number;
  rightCount: number;
  sum: number;
  leftColor: ColorSwatch;
  rightColor: ColorSwatch;
  leftTreat: TreatKind;
  rightTreat: TreatKind;
  choices: AddChoice[];
  misses: number;
  complete: boolean;
}

export interface PickSumResult {
  round: AddRound;
  outcome: 'correct' | 'wrong' | 'ignored';
  shouldHint: boolean;
}

// Gentle progression from tiny sums (1+1, 1+2) up to 10 (5+5)
const CURATED_PAIRS: readonly [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
  [3, 1],
  [2, 3],
  [3, 2],
  [4, 1],
  [3, 3],
  [4, 2],
  [4, 3],
  [5, 2],
  [4, 4],
  [5, 3],
  [5, 4],
  [5, 5],
];

interface TreatPairSpec {
  leftTreat: TreatKind;
  rightTreat: TreatKind;
  leftColorId: string;
  rightColorId: string;
}

const TREAT_PAIRS: readonly TreatPairSpec[] = [
  { leftTreat: 'strawberry', rightTreat: 'blueberry', leftColorId: 'coral', rightColorId: 'sky' },
  { leftTreat: 'star', rightTreat: 'grape', leftColorId: 'marigold', rightColorId: 'purple' },
  { leftTreat: 'apple', rightTreat: 'orange', leftColorId: 'lime', rightColorId: 'tangerine' },
  { leftTreat: 'heart', rightTreat: 'gem', leftColorId: 'magenta', rightColorId: 'emerald' },
  { leftTreat: 'orange', rightTreat: 'blueberry', leftColorId: 'peach', rightColorId: 'royal' },
  { leftTreat: 'strawberry', rightTreat: 'star', leftColorId: 'coral', rightColorId: 'marigold' },
];

const CHOICE_COLOR_INDICES = [5, 4, 7]; // sky, emerald, purple

function findSwatch(id: string, fallback: ColorSwatch): ColorSwatch {
  return TODDLER_PALETTE.find((c) => c.id === id) ?? fallback;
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

function buildChoices(sum: number, rng: () => number): AddChoice[] {
  const offsets = [-1, 1, -2, 2, -3, 3];
  const distractors: number[] = [];

  for (const offset of offsets) {
    if (distractors.length >= 2) break;
    const candidate = sum + offset;
    if (candidate >= 1 && candidate <= 10 && candidate !== sum && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
  }

  for (let v = 1; v <= 10 && distractors.length < 2; v++) {
    if (v !== sum && !distractors.includes(v)) {
      distractors.push(v);
    }
  }

  return shuffleWithRng([sum, ...distractors], rng).map((value, i) => ({
    value,
    color: TODDLER_PALETTE[CHOICE_COLOR_INDICES[i % CHOICE_COLOR_INDICES.length]],
  }));
}

export function createAddRound(
  roundIndex: number,
  rng: () => number = Math.random,
): AddRound {
  const normalizedIdx = Math.max(0, Math.floor(roundIndex));
  const [leftCount, rightCount] = CURATED_PAIRS[normalizedIdx % CURATED_PAIRS.length];
  const sum = leftCount + rightCount;

  const [fallbackLeft, fallbackRight] = pickContrastingPair(normalizedIdx);
  const spec = TREAT_PAIRS[normalizedIdx % TREAT_PAIRS.length];
  const leftColor = findSwatch(spec.leftColorId, fallbackLeft);
  const rightColor = findSwatch(spec.rightColorId, fallbackRight);

  return {
    roundIndex: normalizedIdx,
    leftCount,
    rightCount,
    sum,
    leftColor,
    rightColor,
    leftTreat: spec.leftTreat,
    rightTreat: spec.rightTreat,
    choices: buildChoices(sum, rng),
    misses: 0,
    complete: false,
  };
}

export function tryPickSum(round: AddRound, value: number): PickSumResult {
  if (round.complete) {
    return { round, outcome: 'ignored', shouldHint: false };
  }

  if (value === round.sum) {
    return {
      round: { ...round, complete: true },
      outcome: 'correct',
      shouldHint: false,
    };
  }

  const nextMisses = round.misses + 1;
  return {
    round: { ...round, misses: nextMisses },
    outcome: 'wrong',
    shouldHint: nextMisses >= 2,
  };
}
