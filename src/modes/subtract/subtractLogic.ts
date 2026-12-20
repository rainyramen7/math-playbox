import { TODDLER_PALETTE, type ColorSwatch } from '../../palette';

export interface BalloonItem {
  id: number;
  isTarget: boolean;
  counted: boolean;
  countOrder: number | null;
  popped: boolean;
  color: ColorSwatch;
}

export interface SubtractChoice {
  value: number;
  color: ColorSwatch;
}

export interface SubtractRound {
  roundIndex: number;
  total: number;
  take: number;
  answer: number;
  balloons: BalloonItem[];
  countedCount: number;
  poppedCount: number;
  phase: 'count' | 'pop' | 'pick' | 'complete';
  choices: SubtractChoice[];
  misses: number;
}

export interface CountBalloonResult {
  round: SubtractRound;
  outcome: 'counted' | 'ignored';
  countOrder: number;
  allCounted: boolean;
}

export interface PopBalloonResult {
  round: SubtractRound;
  outcome: 'popped' | 'ignored';
  poppedCount: number;
}

export interface PickDiffResult {
  round: SubtractRound;
  outcome: 'correct' | 'wrong' | 'ignored';
  shouldHint: boolean;
}

// Gentle progression from 2-1 up to 10-4
const CURATED_SUB_PAIRS: readonly [number, number][] = [
  [2, 1],
  [3, 1],
  [4, 1],
  [3, 2],
  [4, 2],
  [5, 1],
  [5, 2],
  [6, 2],
  [6, 3],
  [7, 2],
  [7, 3],
  [8, 3],
  [8, 4],
  [9, 3],
  [10, 4],
];

const BALLOON_COLOR_INDICES = [5, 4, 7, 1, 3, 8, 6]; // sky, emerald, purple, tangerine, lime, magenta, royal
const CHOICE_COLOR_INDICES = [0, 4, 1]; // coral, emerald, tangerine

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

function buildChoices(answer: number, total: number, rng: () => number): SubtractChoice[] {
  const offsets = [-1, 1, -2, 2, 3];
  const distractors: number[] = [];
  for (const offset of offsets) {
    if (distractors.length >= 2) break;
    const candidate = answer + offset;
    if (
      candidate >= 1 &&
      candidate <= Math.max(total, answer + 2) &&
      candidate !== answer &&
      !distractors.includes(candidate)
    ) {
      distractors.push(candidate);
    }
  }
  for (let v = 1; v <= 10 && distractors.length < 2; v++) {
    if (v !== answer && !distractors.includes(v)) distractors.push(v);
  }
  return shuffleWithRng([answer, ...distractors], rng).map((value, i) => ({
    value,
    color: TODDLER_PALETTE[CHOICE_COLOR_INDICES[i % CHOICE_COLOR_INDICES.length]],
  }));
}

export function createSubtractRound(
  roundIndex: number,
  rng: () => number = Math.random,
): SubtractRound {
  const normalizedIdx = Math.max(0, Math.floor(roundIndex));
  const [total, take] = CURATED_SUB_PAIRS[normalizedIdx % CURATED_SUB_PAIRS.length];
  const answer = total - take;
  const targetColor = TODDLER_PALETTE[0]; // Coral Red for clear take-away contrast

  const balloons: BalloonItem[] = Array.from({ length: total }, (_, id) => {
    const isTarget = id >= answer;
    return {
      id,
      isTarget,
      counted: false,
      countOrder: null,
      popped: false,
      color: isTarget
        ? targetColor
        : TODDLER_PALETTE[BALLOON_COLOR_INDICES[id % BALLOON_COLOR_INDICES.length]],
    };
  });

  return {
    roundIndex: normalizedIdx,
    total,
    take,
    answer,
    balloons,
    countedCount: 0,
    poppedCount: 0,
    phase: 'count',
    choices: buildChoices(answer, total, rng),
    misses: 0,
  };
}

export function countBalloon(round: SubtractRound, balloonId: number): CountBalloonResult {
  if (round.phase !== 'count') {
    return { round, outcome: 'ignored', countOrder: round.countedCount, allCounted: round.countedCount >= round.total };
  }
  const target = round.balloons.find((b) => b.id === balloonId && !b.counted);
  if (!target) {
    return { round, outcome: 'ignored', countOrder: round.countedCount, allCounted: round.countedCount >= round.total };
  }
  const nextCounted = round.countedCount + 1;
  const nextBalloons = round.balloons.map((b) =>
    b.id === balloonId ? { ...b, counted: true, countOrder: nextCounted } : b,
  );
  return {
    round: {
      ...round,
      balloons: nextBalloons,
      countedCount: nextCounted,
    },
    outcome: 'counted',
    countOrder: nextCounted,
    allCounted: nextCounted >= round.total,
  };
}

export function advanceToPopPhase(round: SubtractRound): SubtractRound {
  if (round.phase !== 'count' || round.countedCount < round.total) {
    return round;
  }
  return {
    ...round,
    phase: 'pop',
  };
}

export function popTargetBalloon(round: SubtractRound, balloonId: number): PopBalloonResult {
  if (round.phase !== 'pop') {
    return { round, outcome: 'ignored', poppedCount: round.poppedCount };
  }
  const target = round.balloons.find((b) => b.id === balloonId && b.isTarget && !b.popped);
  if (!target) {
    return { round, outcome: 'ignored', poppedCount: round.poppedCount };
  }
  const nextPoppedCount = round.poppedCount + 1;
  const nextBalloons = round.balloons.map((b) =>
    b.id === balloonId ? { ...b, popped: true } : b,
  );
  const nextPhase = nextPoppedCount >= round.take ? 'pick' : 'pop';
  return {
    round: {
      ...round,
      balloons: nextBalloons,
      poppedCount: nextPoppedCount,
      phase: nextPhase,
    },
    outcome: 'popped',
    poppedCount: nextPoppedCount,
  };
}

export function tryPickDifference(round: SubtractRound, value: number): PickDiffResult {
  if (round.phase !== 'pick') {
    return { round, outcome: 'ignored', shouldHint: false };
  }
  if (value === round.answer) {
    return {
      round: { ...round, phase: 'complete' },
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
