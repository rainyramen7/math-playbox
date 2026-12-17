import { pickContrastingPair, TODDLER_PALETTE, type ColorSwatch } from '../../palette';

export type AddRange = '1-5' | '6-10';

export const ADD_RANGES: readonly AddRange[] = ['1-5', '6-10'] as const;

export type TreatKind =
  | 'strawberry'
  | 'blueberry'
  | 'star'
  | 'grape'
  | 'apple'
  | 'orange'
  | 'heart'
  | 'gem';

export interface AddItem {
  id: string;
  side: 'left' | 'right';
  indexInGroup: number;
  treat: TreatKind;
  color: ColorSwatch;
  inBowl: boolean;
  bowlOrder: number | null;
}

export interface AddChoice {
  value: number;
  color: ColorSwatch;
}

export interface AddRound {
  range: AddRange;
  roundIndex: number;
  leftCount: number;
  rightCount: number;
  sum: number;
  leftColor: ColorSwatch;
  rightColor: ColorSwatch;
  leftTreat: TreatKind;
  rightTreat: TreatKind;
  items: AddItem[];
  movedCount: number;
  phase: 'combine' | 'pick' | 'complete';
  choices: AddChoice[];
  misses: number;
}

export interface MoveItemResult {
  round: AddRound;
  movedItem: AddItem | null;
  newCount: number;
}

export interface PickSumResult {
  round: AddRound;
  outcome: 'correct' | 'wrong' | 'ignored';
  shouldHint: boolean;
}

const PAIRS_BY_RANGE: Record<AddRange, readonly [number, number][]> = {
  '1-5': [
    [1, 1],
    [2, 1],
    [1, 2],
    [2, 2],
    [3, 1],
    [1, 3],
    [3, 2],
    [2, 3],
    [4, 1],
    [1, 4],
  ],
  '6-10': [
    [3, 3],
    [4, 2],
    [5, 1],
    [4, 3],
    [5, 2],
    [4, 4],
    [5, 3],
    [6, 2],
    [5, 4],
    [6, 3],
    [5, 5],
    [7, 3],
    [6, 4],
  ],
};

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

function buildSumChoices(sum: number, seed: number, rng: () => number): AddChoice[] {
  const offsets = [-1, 1, -2, 2, -3, 3];
  const distractors: number[] = [];

  for (const offset of offsets) {
    if (distractors.length >= 2) break;
    const candidate = sum + offset;
    if (candidate >= 2 && candidate <= 10 && candidate !== sum && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
  }

  for (let v = 2; v <= 10 && distractors.length < 2; v++) {
    if (v !== sum && !distractors.includes(v)) {
      distractors.push(v);
    }
  }

  const values = shuffleWithRng([sum, ...distractors], rng);
  return values.map((value, i) => ({
    value,
    color: TODDLER_PALETTE[(seed * 2 + i * 3) % TODDLER_PALETTE.length],
  }));
}

export function createAddRound(
  range: AddRange,
  roundIndex: number,
  rng: () => number = Math.random,
): AddRound {
  const normalizedIdx = Math.max(0, Math.floor(roundIndex));
  const pairs = PAIRS_BY_RANGE[range];
  const [leftCount, rightCount] = pairs[normalizedIdx % pairs.length];
  const sum = leftCount + rightCount;

  const pairSeed = normalizedIdx + (range === '6-10' ? 3 : 0);
  const [fallbackLeft, fallbackRight] = pickContrastingPair(pairSeed);
  const treatSpec = TREAT_PAIRS[pairSeed % TREAT_PAIRS.length];
  const leftColor = findSwatch(treatSpec.leftColorId, fallbackLeft);
  const rightColor = findSwatch(treatSpec.rightColorId, fallbackRight);

  const leftItems: AddItem[] = Array.from({ length: leftCount }, (_, i) => ({
    id: `add-${normalizedIdx}-L-${i}`,
    side: 'left',
    indexInGroup: i,
    treat: treatSpec.leftTreat,
    color: leftColor,
    inBowl: false,
    bowlOrder: null,
  }));

  const rightItems: AddItem[] = Array.from({ length: rightCount }, (_, i) => ({
    id: `add-${normalizedIdx}-R-${i}`,
    side: 'right',
    indexInGroup: i,
    treat: treatSpec.rightTreat,
    color: rightColor,
    inBowl: false,
    bowlOrder: null,
  }));

  return {
    range,
    roundIndex: normalizedIdx,
    leftCount,
    rightCount,
    sum,
    leftColor,
    rightColor,
    leftTreat: treatSpec.leftTreat,
    rightTreat: treatSpec.rightTreat,
    items: [...leftItems, ...rightItems],
    movedCount: 0,
    phase: 'combine',
    choices: buildSumChoices(sum, pairSeed, rng),
    misses: 0,
  };
}

export function moveItemToBowl(round: AddRound, itemId: string): MoveItemResult {
  if (round.phase !== 'combine') {
    return { round, movedItem: null, newCount: round.movedCount };
  }

  const target = round.items.find((it) => it.id === itemId && !it.inBowl);
  if (!target) {
    return { round, movedItem: null, newCount: round.movedCount };
  }

  const newCount = round.movedCount + 1;
  const movedItem: AddItem = { ...target, inBowl: true, bowlOrder: newCount };
  const nextItems = round.items.map((it) => (it.id === itemId ? movedItem : it));
  const nextPhase = newCount >= round.sum ? 'pick' : 'combine';

  return {
    round: {
      ...round,
      items: nextItems,
      movedCount: newCount,
      phase: nextPhase,
    },
    movedItem,
    newCount,
  };
}

export function moveNextItemToBowl(round: AddRound): MoveItemResult {
  if (round.phase !== 'combine') {
    return { round, movedItem: null, newCount: round.movedCount };
  }
  const nextUnmoved = round.items.find((it) => !it.inBowl);
  if (!nextUnmoved) {
    return { round, movedItem: null, newCount: round.movedCount };
  }
  return moveItemToBowl(round, nextUnmoved.id);
}

export function tryPickSum(round: AddRound, value: number): PickSumResult {
  if (round.phase !== 'pick') {
    return { round, outcome: 'ignored', shouldHint: false };
  }

  if (value === round.sum) {
    return {
      round: {
        ...round,
        phase: 'complete',
      },
      outcome: 'correct',
      shouldHint: false,
    };
  }

  const nextMisses = round.misses + 1;
  return {
    round: {
      ...round,
      misses: nextMisses,
    },
    outcome: 'wrong',
    shouldHint: nextMisses >= 2,
  };
}

export function evaluateBowlDrop(
  itemRect: { left: number; top: number; width: number; height: number },
  bowlRect: { left: number; top: number; width: number; height: number },
): boolean {
  const pad = 28;
  return (
    itemRect.left <= bowlRect.left + bowlRect.width + pad &&
    itemRect.left + itemRect.width >= bowlRect.left - pad &&
    itemRect.top <= bowlRect.top + bowlRect.height + pad &&
    itemRect.top + itemRect.height >= bowlRect.top - pad
  );
}
