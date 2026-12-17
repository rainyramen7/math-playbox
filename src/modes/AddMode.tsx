import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { NavArrowButton } from '../components/NavArrowButton';
import {
  ADD_RANGES,
  createAddRound,
  evaluateBowlDrop,
  moveItemToBowl,
  moveNextItemToBowl,
  tryPickSum,
  type AddItem,
  type AddRange,
  type AddRound,
} from './add/addLogic';
import { RainbowBowlSvg, TreatSvg } from './add/treatSvgs';

const RANGE_PILL_COLORS: Record<AddRange, string> = {
  '1-5': '#FF9F1C',
  '6-10': '#9B5DE5',
};

interface ActiveDrag {
  itemId: string;
  pointerId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

export function AddMode() {
  const [range, setRange] = useState<AddRange>('1-5');
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<AddRound>(() => createAddRound('1-5', 0));
  const [countBadge, setCountBadge] = useState<{ key: number; num: number; hex: string } | null>(
    null,
  );
  const [wigglingVal, setWigglingVal] = useState<number | null>(null);
  const [recountIdx, setRecountIdx] = useState<number | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [, setDragTick] = useState(0);

  const rangeRef = useRef<AddRange>(range);
  rangeRef.current = range;
  const roundIdxRef = useRef(roundIndex);
  roundIdxRef.current = roundIndex;
  const roundRef = useRef(round);
  roundRef.current = round;
  const badgeKeyRef = useRef(0);

  const activeDragRef = useRef<ActiveDrag | null>(null);
  const suppressClickIdRef = useRef<string | null>(null);
  const bowlElRef = useRef<HTMLDivElement | null>(null);
  const itemElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const nextTimerRef = useRef<number | null>(null);
  const badgeTimerRef = useRef<number | null>(null);
  const wiggleTimerRef = useRef<number | null>(null);
  const recountTimersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current);
      badgeTimerRef.current = null;
    }
    if (wiggleTimerRef.current !== null) {
      window.clearTimeout(wiggleTimerRef.current);
      wiggleTimerRef.current = null;
    }
    for (const id of recountTimersRef.current) {
      window.clearTimeout(id);
    }
    recountTimersRef.current = [];
  }, []);

  const loadRound = useCallback(
    (nextRange: AddRange, nextIdx: number) => {
      clearAllTimers();
      soundEngine.stopSpeech();
      activeDragRef.current = null;
      suppressClickIdRef.current = null;
      setDraggingItemId(null);
      setCountBadge(null);
      setWigglingVal(null);
      setRecountIdx(null);

      const safeIdx = Math.max(0, nextIdx);
      rangeRef.current = nextRange;
      roundIdxRef.current = safeIdx;
      const fresh = createAddRound(nextRange, safeIdx);
      roundRef.current = fresh;
      setRange(nextRange);
      setRoundIndex(safeIdx);
      setRound(fresh);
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
    if (round.phase === 'complete') {
      scheduleAutoAdvance();
    } else if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, [round.phase, scheduleAutoAdvance]);

  const flashCountBadge = useCallback((num: number, hex: string) => {
    badgeKeyRef.current += 1;
    setCountBadge({ key: badgeKeyRef.current, num, hex });
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current);
    }
    badgeTimerRef.current = window.setTimeout(() => {
      setCountBadge(null);
    }, 950);
  }, []);

  const runRecountWave = useCallback((total: number) => {
    for (const id of recountTimersRef.current) {
      window.clearTimeout(id);
    }
    recountTimersRef.current = [];
    for (let i = 0; i < total; i++) {
      const id = window.setTimeout(() => {
        setRecountIdx(i);
      }, i * 190);
      recountTimersRef.current.push(id);
    }
    const endId = window.setTimeout(() => {
      setRecountIdx(null);
    }, total * 190 + 280);
    recountTimersRef.current.push(endId);
  }, []);

  const applyMoveResult = useCallback(
    (result: ReturnType<typeof moveItemToBowl>) => {
      if (!result.movedItem) return;
      roundRef.current = result.round;
      setRound(result.round);
      flashCountBadge(result.newCount, result.movedItem.color.hex);
      soundEngine.playStepNote(result.newCount - 1);
      soundEngine.speak(String(result.newCount));
    },
    [flashCountBadge],
  );

  const handleMoveItem = useCallback(
    (itemId: string) => {
      applyMoveResult(moveItemToBowl(roundRef.current, itemId));
    },
    [applyMoveResult],
  );

  const handlePlusClick = useCallback(() => {
    applyMoveResult(moveNextItemToBowl(roundRef.current));
  }, [applyMoveResult]);

  const handleBowlTreatTap = (displayIndex: number, item: AddItem) => {
    const countNum = displayIndex + 1;
    setRecountIdx(displayIndex);
    if (recountTimersRef.current.length > 0) {
      for (const id of recountTimersRef.current) window.clearTimeout(id);
      recountTimersRef.current = [];
    }
    const clearId = window.setTimeout(() => setRecountIdx(null), 320);
    recountTimersRef.current.push(clearId);

    flashCountBadge(countNum, item.color.hex);
    soundEngine.playStepNote(displayIndex);
    soundEngine.speak(String(countNum));
  };

  const handlePickChoice = (value: number) => {
    const current = roundRef.current;
    const result = tryPickSum(current, value);
    if (result.outcome === 'ignored') return;

    roundRef.current = result.round;
    setRound(result.round);

    if (result.outcome === 'correct') {
      setWigglingVal(null);
      setRecountIdx(null);
      soundEngine.playCelebrate();
      soundEngine.speak(`${current.leftCount} plus ${current.rightCount} equals ${current.sum}`);
      return;
    }

    setWigglingVal(value);
    if (wiggleTimerRef.current !== null) {
      window.clearTimeout(wiggleTimerRef.current);
    }
    wiggleTimerRef.current = window.setTimeout(() => {
      setWigglingVal(null);
    }, 480);

    soundEngine.playWiggle();
    runRecountWave(current.sum);
  };

  const handleItemPointerDown = (item: AddItem, e: React.PointerEvent<HTMLButtonElement>) => {
    if (item.inBowl || roundRef.current.phase !== 'combine') return;
    if (activeDragRef.current !== null) return;

    activeDragRef.current = {
      itemId: item.id,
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
      // Ignore pointer capture in jsdom
    }
  };

  const handleItemPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= 12) {
      drag.moved = true;
      setDraggingItemId(drag.itemId);
    }
    if (drag.moved) {
      drag.dx = dx;
      drag.dy = dy;
      setDragTick((t) => t + 1);
    }
  };

  const handleItemPointerEnd = (item: AddItem, e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = activeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    activeDragRef.current = null;
    setDraggingItemId(null);

    if (!drag.moved) return;

    suppressClickIdRef.current = item.id;
    window.setTimeout(() => {
      if (suppressClickIdRef.current === item.id) {
        suppressClickIdRef.current = null;
      }
    }, 100);

    const bowlEl = bowlElRef.current;
    const itemEl = itemElsRef.current[item.id];
    if (!bowlEl || !itemEl) return;

    if (evaluateBowlDrop(itemEl.getBoundingClientRect(), bowlEl.getBoundingClientRect())) {
      handleMoveItem(item.id);
    }
  };

  const handleDishItemClick = (item: AddItem) => {
    if (suppressClickIdRef.current === item.id) {
      suppressClickIdRef.current = null;
      return;
    }
    handleMoveItem(item.id);
  };

  const leftDishItems = round.items.filter((it) => it.side === 'left');
  const rightDishItems = round.items.filter((it) => it.side === 'right');
  // Structured left-then-right display inside bowl so parts inside the whole stay visually clear
  const bowlItems = round.items.filter((it) => it.inBowl);
  const isComplete = round.phase === 'complete';

  const renderDish = (items: AddItem[], count: number, colorHex: string, lightHex: string, side: 'left' | 'right') => (
    <div
      className="add-dish"
      style={{ borderColor: colorHex, backgroundColor: lightHex }}
      data-testid={`add-dish-${side}`}
    >
      <div className="add-dish-treats">
        {items.map((item) => {
          const isDragging = draggingItemId === item.id;
          const drag = activeDragRef.current;
          const tx = isDragging && drag ? drag.dx : 0;
          const ty = isDragging && drag ? drag.dy : 0;

          return (
            <button
              key={item.id}
              ref={(el) => {
                itemElsRef.current[item.id] = el;
              }}
              type="button"
              disabled={item.inBowl}
              data-testid={`dish-treat-${item.id}`}
              aria-label={`Move ${item.treat} to bowl`}
              className={`add-treat-btn${item.inBowl ? ' add-treat-btn--moved' : ''}${
                isDragging ? ' add-treat-btn--dragging' : ''
              }`}
              style={{
                transform: isDragging ? `translate3d(${tx}px, ${ty}px, 0) scale(1.18)` : undefined,
                transition: isDragging ? 'none' : undefined,
                zIndex: isDragging ? 30 : 4,
              }}
              onPointerDown={(e) => handleItemPointerDown(item, e)}
              onPointerMove={handleItemPointerMove}
              onPointerUp={(e) => handleItemPointerEnd(item, e)}
              onPointerCancel={(e) => handleItemPointerEnd(item, e)}
              onClick={() => handleDishItemClick(item)}
            >
              <TreatSvg kind={item.treat} hex={item.color.hex} lightHex={item.color.lightHex} size={56} />
            </button>
          );
        })}
      </div>
      <div className="add-dish-num" style={{ backgroundColor: colorHex }}>
        {count}
      </div>
    </div>
  );

  return (
    <section
      className="mode-shell"
      aria-label="Rainbow Bowl Add"
      data-testid="add-stage"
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
          <div className="range-pills" role="group" aria-label="Addition range">
            {ADD_RANGES.map((r) => {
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
                  + {r.replace('-', '–')}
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
          pulse={isComplete}
          onClick={() => loadRound(range, roundIndex + 1)}
        />
      </header>

      <div className="add-card">
        {/* Equation strip */}
        <div
          className={`add-equation-bar${isComplete ? ' add-equation-bar--complete' : ''}`}
          data-testid="add-equation"
        >
          <span className="add-eq-num" style={{ color: round.leftColor.hex }}>
            {round.leftCount}
          </span>
          <span className="add-eq-op"> + </span>
          <span className="add-eq-num" style={{ color: round.rightColor.hex }}>
            {round.rightCount}
          </span>
          <span className="add-eq-op"> = </span>
          <span
            className={`add-eq-answer${isComplete ? ' add-eq-answer--solved' : ''}`}
          >
            {isComplete ? round.sum : '?'}
          </span>
        </div>

        {/* Upper dishes + central '+' button */}
        <div className="add-dishes-row">
          {renderDish(
            leftDishItems,
            round.leftCount,
            round.leftColor.hex,
            round.leftColor.lightHex,
            'left',
          )}

          <button
            type="button"
            className={`add-plus-btn${round.phase === 'combine' ? ' add-plus-btn--glow' : ' add-plus-btn--done'}`}
            aria-label="Add treat to bowl"
            disabled={round.phase !== 'combine'}
            onClick={handlePlusClick}
          >
            <svg width="40" height="40" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <path
                d="M22 9 V35 M9 22 H35"
                stroke="#2D2A32"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {renderDish(
            rightDishItems,
            round.rightCount,
            round.rightColor.hex,
            round.rightColor.lightHex,
            'right',
          )}
        </div>

        {/* Center Rainbow Bowl */}
        <div ref={bowlElRef} className="rainbow-bowl-zone" data-testid="rainbow-bowl">
          {countBadge && (
            <div
              key={countBadge.key}
              className="bowl-count-badge"
              data-testid="bowl-count-badge"
              style={{ backgroundColor: countBadge.hex }}
            >
              {countBadge.num}
            </div>
          )}

          <div
            className={`bowl-treats-grid${round.sum > 5 ? ' bowl-treats-grid--two-rows' : ''}`}
          >
            {bowlItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-testid={`bowl-treat-${item.id}`}
                aria-label={`Count ${idx + 1}`}
                className={`bowl-treat-slot${recountIdx === idx ? ' bowl-treat-slot--pulse' : ''}`}
                onClick={() => handleBowlTreatTap(idx, item)}
              >
                <TreatSvg
                  kind={item.treat}
                  hex={item.color.hex}
                  lightHex={item.color.lightHex}
                  size={round.sum > 5 ? 48 : 56}
                />
              </button>
            ))}
          </div>

          <RainbowBowlSvg celebrating={isComplete} />
        </div>

        {/* Bottom Answer Tray (Beat 2) */}
        <div className="add-choices-tray" aria-label="Total choices">
          {round.phase !== 'combine' &&
            round.choices.map((choice) => {
              const isCorrect = choice.value === round.sum;
              const isWiggling = wigglingVal === choice.value;
              const showHint = round.phase === 'pick' && round.misses >= 2 && isCorrect;
              const isSolvedMatch = isComplete && isCorrect;

              return (
                <button
                  key={choice.value}
                  type="button"
                  disabled={isComplete}
                  data-testid={`add-choice-${choice.value}`}
                  data-value={choice.value}
                  aria-label={`Answer ${choice.value}`}
                  className={`add-choice-btn${isWiggling ? ' add-choice--wiggle' : ''}${
                    showHint ? ' add-choice--hint' : ''
                  }${isSolvedMatch ? ' add-choice--solved' : ''}`}
                  style={{ backgroundColor: choice.color.hex }}
                  onClick={() => handlePickChoice(choice.value)}
                >
                  <span className="add-choice-num">{choice.value}</span>
                  {showHint && (
                    <span className="add-choice-dots" data-testid="add-choice-hint-dots">
                      {Array.from({ length: choice.value }, (_, d) => (
                        <span key={d} className="add-choice-dot" />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      <CelebrationOverlay
        active={isComplete}
        onParticlePop={() => {
          soundEngine.playStepNote(Math.floor(Math.random() * 6));
          if (roundRef.current.phase === 'complete') {
            scheduleAutoAdvance();
          }
        }}
      />
    </section>
  );
}
