import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { NavArrowButton } from '../components/NavArrowButton';
import {
  createStonesRound,
  evaluateStoneDrop,
  STONE_RANGES,
  tryPlaceStone,
  type StoneChoice,
  type StoneRange,
  type StonesRound,
} from './stones/stonesLogic';

const RANGE_PILL_COLORS: Record<StoneRange, string> = {
  '1-10': '#2EC4B6',
  '11-20': '#38B6FF',
  '21-30': '#9B5DE5',
  '31-50': '#FF4D6D',
};

const STONE_ARC_OFFSETS = [20, 4, -12, 4, 20] as const;

interface ActiveDrag {
  choiceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

function FrogSvg({ celebrating }: { celebrating: boolean }) {
  return (
    <svg
      className={`stones-frog-svg${celebrating ? ' stones-frog-svg--celebrate' : ''}`}
      viewBox="0 0 110 92"
      fill="none"
      aria-hidden="true"
    >
      {/* Back legs */}
      <ellipse cx="22" cy="70" rx="15" ry="11" fill="#6FB31A" stroke="#2D2A32" strokeWidth="4.5" />
      <ellipse cx="88" cy="70" rx="15" ry="11" fill="#6FB31A" stroke="#2D2A32" strokeWidth="4.5" />
      {/* Body */}
      <ellipse cx="55" cy="56" rx="36" ry="27" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
      {/* Cream belly */}
      <ellipse cx="55" cy="64" rx="22" ry="14" fill="#E2F5C4" />
      {/* Eyes */}
      <circle cx="36" cy="28" r="15" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
      <circle cx="74" cy="28" r="15" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
      <circle cx="36" cy="27" r="8" fill="#FFFFFF" />
      <circle cx="74" cy="27" r="8" fill="#FFFFFF" />
      <circle cx="38" cy="27" r="4.2" fill="#2D2A32" />
      <circle cx="76" cy="27" r="4.2" fill="#2D2A32" />
      <circle cx="39.5" cy="25" r="1.6" fill="#FFFFFF" />
      <circle cx="77.5" cy="25" r="1.6" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <circle cx="29" cy="52" r="5.5" fill="#FF8FA3" opacity="0.72" />
      <circle cx="81" cy="52" r="5.5" fill="#FF8FA3" opacity="0.72" />
      {/* Happy smile */}
      <path
        d={celebrating ? 'M39 51 Q55 68 71 51' : 'M41 53 Q55 64 69 53'}
        stroke="#2D2A32"
        strokeWidth="4.8"
        strokeLinecap="round"
        fill={celebrating ? '#FF4D6D' : 'none'}
      />
    </svg>
  );
}

export function StonesMode() {
  const [range, setRange] = useState<StoneRange>('1-10');
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<StonesRound>(() => createStonesRound('1-10', 0));
  const [wigglingChoiceId, setWigglingChoiceId] = useState<string | null>(null);
  const [pulsingStoneIdx, setPulsingStoneIdx] = useState<number | null>(null);
  const [cueStoneIndex, setCueStoneIndex] = useState<number | null>(null);
  const [frogHopKey, setFrogHopKey] = useState(0);
  const [draggingChoiceId, setDraggingChoiceId] = useState<string | null>(null);
  const [, setDragTick] = useState(0);

  const rangeRef = useRef<StoneRange>(range);
  rangeRef.current = range;
  const roundIdxRef = useRef(roundIndex);
  roundIdxRef.current = roundIndex;
  const roundRef = useRef(round);
  roundRef.current = round;

  const activeDragRef = useRef<ActiveDrag | null>(null);
  const suppressClickIdRef = useRef<string | null>(null);
  const activeGapElRef = useRef<HTMLDivElement | null>(null);
  const choiceElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const nextTimerRef = useRef<number | null>(null);
  const wiggleTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const cueTimersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (wiggleTimerRef.current !== null) {
      window.clearTimeout(wiggleTimerRef.current);
      wiggleTimerRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    for (const id of cueTimersRef.current) {
      window.clearTimeout(id);
    }
    cueTimersRef.current = [];
  }, []);

  const loadRound = useCallback(
    (nextRange: StoneRange, nextIdx: number) => {
      clearAllTimers();
      soundEngine.stopSpeech();
      activeDragRef.current = null;
      suppressClickIdRef.current = null;
      setDraggingChoiceId(null);
      setWigglingChoiceId(null);
      setPulsingStoneIdx(null);
      setCueStoneIndex(null);

      const safeIdx = Math.max(0, nextIdx);
      rangeRef.current = nextRange;
      roundIdxRef.current = safeIdx;
      const fresh = createStonesRound(nextRange, safeIdx);
      roundRef.current = fresh;
      setRange(nextRange);
      setRoundIndex(safeIdx);
      setRound(fresh);
      setFrogHopKey((k) => k + 1);
    },
    [clearAllTimers],
  );

  const scheduleAutoAdvance = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
    }
    nextTimerRef.current = window.setTimeout(() => {
      loadRound(rangeRef.current, roundIdxRef.current + 1);
    }, 3200);
  }, [loadRound]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundEngine.stopSpeech();
    };
  }, [clearAllTimers]);

  useEffect(() => {
    if (round.complete) {
      scheduleAutoAdvance();
    } else if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, [round.complete, scheduleAutoAdvance]);

  const runCueRipple = useCallback((upToIndex: number) => {
    for (const id of cueTimersRef.current) {
      window.clearTimeout(id);
    }
    cueTimersRef.current = [];
    for (let i = 0; i < upToIndex; i++) {
      const startId = window.setTimeout(() => {
        setCueStoneIndex(i);
      }, i * 260);
      cueTimersRef.current.push(startId);
    }
    const endId = window.setTimeout(() => {
      setCueStoneIndex(null);
    }, upToIndex * 260 + 320);
    cueTimersRef.current.push(endId);
  }, []);

  const handleChoiceAttempt = useCallback(
    (choiceId: string) => {
      const current = roundRef.current;
      const result = tryPlaceStone(current, choiceId);
      if (result.outcome === 'ignored') return;

      roundRef.current = result.round;
      setRound(result.round);

      if (result.outcome === 'correct') {
        setWigglingChoiceId(null);
        setCueStoneIndex(null);
        setFrogHopKey((k) => k + 1);

        if (result.round.complete) {
          soundEngine.playCelebrate();
          soundEngine.speak(String(result.placedValue ?? result.round.stones[4].value));
        } else {
          soundEngine.playStepNote(result.round.frogIndex);
          if (result.placedValue !== undefined) {
            soundEngine.speak(String(result.placedValue));
          }
        }
        return;
      }

      // Gentle miss feedback (never a red X)
      setWigglingChoiceId(choiceId);
      if (wiggleTimerRef.current !== null) {
        window.clearTimeout(wiggleTimerRef.current);
      }
      wiggleTimerRef.current = window.setTimeout(() => {
        setWigglingChoiceId(null);
      }, 480);

      soundEngine.playWiggle();
      if (current.activeGapIndex !== null) {
        runCueRipple(current.activeGapIndex);
      }
      if (result.cueValues && result.cueValues.length > 0) {
        soundEngine.speak(result.cueValues.join(', '));
      }
    },
    [runCueRipple],
  );

  const handlePlacedStoneTap = (index: number, value: number) => {
    setPulsingStoneIdx(index);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setPulsingStoneIdx(null);
    }, 360);
    soundEngine.playStepNote(index);
    soundEngine.speak(String(value));
  };

  const handleChoicePointerDown = (
    choice: StoneChoice,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (choice.used || roundRef.current.complete) return;
    if (activeDragRef.current !== null) return;

    activeDragRef.current = {
      choiceId: choice.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture limitations in jsdom
    }
  };

  const handleChoicePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= 12) {
      drag.moved = true;
      setDraggingChoiceId(drag.choiceId);
    }
    if (drag.moved) {
      drag.dx = dx;
      drag.dy = dy;
      setDragTick((t) => t + 1);
    }
  };

  const handleChoicePointerEnd = (
    choice: StoneChoice,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    activeDragRef.current = null;
    setDraggingChoiceId(null);

    if (!drag.moved) {
      return;
    }

    // Suppress the synthetic click that follows a drag gesture
    suppressClickIdRef.current = choice.id;
    window.setTimeout(() => {
      if (suppressClickIdRef.current === choice.id) {
        suppressClickIdRef.current = null;
      }
    }, 100);

    const gapEl = activeGapElRef.current;
    const choiceEl = choiceElsRef.current[choice.id];
    if (!gapEl || !choiceEl) return;

    const decision = evaluateStoneDrop(
      choiceEl.getBoundingClientRect(),
      gapEl.getBoundingClientRect(),
    );
    if (decision === 'snap') {
      handleChoiceAttempt(choice.id);
    }
  };

  const handleChoiceClick = (choice: StoneChoice) => {
    if (suppressClickIdRef.current === choice.id) {
      suppressClickIdRef.current = null;
      return;
    }
    handleChoiceAttempt(choice.id);
  };

  const activeTargetValue =
    round.activeGapIndex !== null ? round.stones[round.activeGapIndex]?.value : null;
  const frogOffsetY = STONE_ARC_OFFSETS[round.frogIndex] ?? 0;

  return (
    <section
      className="mode-shell"
      aria-label="Rainbow Stepping Stones"
      data-testid="stones-stage"
      data-range={range}
      data-round={roundIndex}
    >
      <header className="mode-topbar">
        <NavArrowButton
          direction="prev"
          ariaLabel="Previous round"
          onClick={() => loadRound(range, Math.max(0, roundIndex - 1))}
        />

        <div className="topbar-center">
          <div className="range-pills" role="group" aria-label="Number range">
            {STONE_RANGES.map((r) => {
              const active = r === range;
              return (
                <button
                  key={r}
                  type="button"
                  className={`range-pill${active ? ' range-pill--active' : ''}`}
                  style={active ? { backgroundColor: RANGE_PILL_COLORS[r] } : undefined}
                  aria-label={r}
                  aria-pressed={active}
                  onClick={() => loadRound(r, 0)}
                >
                  {r.replace('-', '–')}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="replay-btn"
            aria-label="Replay round"
            onClick={() => loadRound(range, roundIndex)}
          >
            <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path
                d="M27 14 A10 10 0 1 0 28 21"
                stroke="#2D2A32"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <polygon points="28,7 31,17 21,15" fill="#2D2A32" />
            </svg>
          </button>
        </div>

        <NavArrowButton
          direction="next"
          ariaLabel="Next round"
          pulse={round.complete}
          onClick={() => loadRound(range, roundIndex + 1)}
        />
      </header>

      <div className="stones-pond-card">
        <svg
          className="stones-pond-ripples"
          viewBox="0 0 900 340"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse cx="450" cy="195" rx="415" ry="125" fill="#CBF5F0" opacity="0.72" />
          <path d="M120 278 Q210 264 300 278" stroke="#8CE4DA" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M590 286 Q690 270 790 286" stroke="#8CE4DA" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M360 112 Q450 98 540 112" stroke="#8CE4DA" strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>

        <div className="stones-bridge-area">
          <div
            className={`stones-frog-anchor${round.complete ? ' stones-frog-anchor--celebrate' : ''}`}
            data-testid="stones-frog"
            data-stone-index={round.frogIndex}
            style={{
              transform: `translate3d(${round.frogIndex * 100}%, ${frogOffsetY - 82}px, 0)`,
            }}
          >
            <div key={frogHopKey}>
              <FrogSvg celebrating={round.complete} />
            </div>
          </div>

          <div className="stones-row">
            {round.stones.map((stone) => {
              const isActiveGap = stone.index === round.activeGapIndex;
              const isCueing = cueStoneIndex === stone.index;
              const isPulsing = pulsingStoneIdx === stone.index;
              const arcY = STONE_ARC_OFFSETS[stone.index] ?? 0;

              if (stone.isGap && !stone.filled) {
                return (
                  <div
                    key={stone.index}
                    className="bridge-stone-slot"
                    style={{ transform: `translate3d(0, ${arcY}px, 0)` }}
                  >
                    <div
                      ref={isActiveGap ? activeGapElRef : undefined}
                      data-testid={isActiveGap ? 'active-gap-stone' : `bridge-stone-${stone.index}`}
                      data-target-value={stone.value}
                      className={`bridge-stone bridge-stone--gap${
                        isActiveGap ? ' bridge-stone--active-gap' : ''
                      }`}
                      aria-label={isActiveGap ? 'Missing stone' : 'Upcoming missing stone'}
                    >
                      {isActiveGap ? (
                        <span data-testid={`bridge-stone-${stone.index}`} className="bridge-gap-mark">
                          ?
                        </span>
                      ) : (
                        <span className="bridge-gap-mark">?</span>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={stone.index}
                  className="bridge-stone-slot"
                  style={{ transform: `translate3d(0, ${arcY}px, 0)` }}
                >
                  <button
                    type="button"
                    data-testid={`bridge-stone-${stone.index}`}
                    className={`bridge-stone bridge-stone--filled${
                      isCueing || isPulsing ? ' bridge-stone--cue' : ''
                    }${stone.isGap && stone.filled ? ' bridge-stone--snapped' : ''}`}
                    style={{ backgroundColor: stone.color.hex }}
                    aria-label={`Stone ${stone.value}`}
                    onClick={() => handlePlacedStoneTap(stone.index, stone.value)}
                  >
                    <span className="bridge-stone-num">{stone.value}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="stones-choices-tray" aria-label="Stone choices">
          {round.choices.map((choice) => {
            const isDragging = draggingChoiceId === choice.id;
            const isWiggling = wigglingChoiceId === choice.id;
            const isHinted =
              !choice.used &&
              round.missesOnCurrentGap >= 2 &&
              activeTargetValue !== null &&
              choice.value === activeTargetValue;
            const drag = activeDragRef.current;
            const tx = isDragging && drag ? drag.dx : 0;
            const ty = isDragging && drag ? drag.dy : 0;

            return (
              <button
                key={choice.id}
                ref={(el) => {
                  choiceElsRef.current[choice.id] = el;
                }}
                type="button"
                disabled={choice.used}
                data-testid={`stone-choice-${choice.value}`}
                data-value={choice.value}
                aria-label={`Choose ${choice.value}`}
                className={`stone-choice-btn${choice.used ? ' stone-choice--used' : ''}${
                  isWiggling ? ' stone-choice--wiggle' : ''
                }${isHinted ? ' stone-choice--hint' : ''}${
                  isDragging ? ' stone-choice--dragging' : ''
                }`}
                style={{
                  backgroundColor: choice.color.hex,
                  transform: isDragging
                    ? `translate3d(${tx}px, ${ty}px, 0) scale(1.14)`
                    : undefined,
                  transition: isDragging ? 'none' : undefined,
                  zIndex: isDragging ? 30 : 5,
                }}
                onPointerDown={(e) => handleChoicePointerDown(choice, e)}
                onPointerMove={handleChoicePointerMove}
                onPointerUp={(e) => handleChoicePointerEnd(choice, e)}
                onPointerCancel={(e) => handleChoicePointerEnd(choice, e)}
                onClick={() => handleChoiceClick(choice)}
              >
                <span className="stone-choice-num">{choice.value}</span>
              </button>
            );
          })}
        </div>
      </div>

      <CelebrationOverlay
        active={round.complete}
        onParticlePop={() => {
          soundEngine.playStepNote(Math.floor(Math.random() * 6));
          if (roundRef.current.complete) {
            scheduleAutoAdvance();
          }
        }}
      />
    </section>
  );
}
