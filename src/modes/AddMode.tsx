import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { NavArrowButton } from '../components/NavArrowButton';
import { createAddRound, tryPickSum, type AddRound } from './add/addLogic';
import { TreatSvg } from './add/treatSvgs';

const RECOUNT_STEP_MS = 650;
const RECOUNT_END_HOLD_MS = 900;

export function AddMode() {
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<AddRound>(() => createAddRound(0));
  const [activeCountIdx, setActiveCountIdx] = useState<number | null>(null);
  const [wigglingVal, setWigglingVal] = useState<number | null>(null);

  const roundIdxRef = useRef(roundIndex);
  roundIdxRef.current = roundIndex;
  const roundRef = useRef(round);
  roundRef.current = round;

  const nextTimerRef = useRef<number | null>(null);
  const wiggleTimerRef = useRef<number | null>(null);
  const countTimersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (wiggleTimerRef.current !== null) {
      window.clearTimeout(wiggleTimerRef.current);
      wiggleTimerRef.current = null;
    }
    for (const id of countTimersRef.current) window.clearTimeout(id);
    countTimersRef.current = [];
  }, []);

  const loadRound = useCallback(
    (nextIdx: number) => {
      clearAllTimers();
      soundEngine.stopSpeech();
      const safeIdx = Math.max(0, nextIdx);
      const fresh = createAddRound(safeIdx);
      roundIdxRef.current = safeIdx;
      roundRef.current = fresh;
      setRoundIndex(safeIdx);
      setRound(fresh);
      setActiveCountIdx(null);
      setWigglingVal(null);
    },
    [clearAllTimers],
  );

  const scheduleAutoAdvance = useCallback(() => {
    if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    nextTimerRef.current = window.setTimeout(() => {
      loadRound(roundIdxRef.current + 1);
    }, 3200);
  }, [loadRound]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundEngine.stopSpeech();
    };
  }, [clearAllTimers]);

  const handleTreatTap = (globalIdx: number) => {
    for (const id of countTimersRef.current) window.clearTimeout(id);
    countTimersRef.current = [];
    setActiveCountIdx(globalIdx);
    countTimersRef.current.push(
      window.setTimeout(() => setActiveCountIdx(null), 900),
    );
    soundEngine.playStepNote(globalIdx);
    soundEngine.speak(String(globalIdx + 1));
  };

  const runRecountWave = useCallback((total: number) => {
    for (const id of countTimersRef.current) window.clearTimeout(id);
    countTimersRef.current = [];
    if (total <= 0) return;
    setActiveCountIdx(0);
    for (let i = 1; i < total; i++) {
      countTimersRef.current.push(
        window.setTimeout(() => {
          setActiveCountIdx(i);
          soundEngine.playStepNote(i);
        }, i * RECOUNT_STEP_MS),
      );
    }
    countTimersRef.current.push(
      window.setTimeout(
        () => setActiveCountIdx(null),
        Math.max(0, total - 1) * RECOUNT_STEP_MS + RECOUNT_END_HOLD_MS,
      ),
    );
  }, []);

  const handlePickChoice = (value: number) => {
    const current = roundRef.current;
    const result = tryPickSum(current, value);
    if (result.outcome === 'ignored') return;

    roundRef.current = result.round;
    setRound(result.round);

    if (result.outcome === 'correct') {
      setWigglingVal(null);
      setActiveCountIdx(null);
      soundEngine.playCelebrate();
      soundEngine.speak(`${current.leftCount} plus ${current.rightCount} equals ${current.sum}`);
      scheduleAutoAdvance();
      return;
    }

    setWigglingVal(value);
    if (wiggleTimerRef.current !== null) window.clearTimeout(wiggleTimerRef.current);
    wiggleTimerRef.current = window.setTimeout(() => setWigglingVal(null), 520);
    soundEngine.playWiggle();
    runRecountWave(current.sum);
  };

  const renderGroup = (
    count: number,
    treat: AddRound['leftTreat'],
    hex: string,
    lightHex: string,
    startIdx: number,
    side: 'left' | 'right',
  ) => (
    <div
      className="simple-add-group"
      style={{ borderColor: hex, backgroundColor: lightHex }}
      data-testid={`add-group-${side}`}
    >
      <div className="simple-add-treats">
        {Array.from({ length: count }, (_, i) => {
          const gIdx = startIdx + i;
          const isCounting = activeCountIdx === gIdx;
          return (
            <button
              key={gIdx}
              type="button"
              data-testid={`add-treat-${gIdx}`}
              aria-label={`Count ${gIdx + 1}`}
              className={`simple-add-treat-btn${isCounting ? ' simple-add-treat-btn--active' : ''}`}
              onClick={() => handleTreatTap(gIdx)}
            >
              <TreatSvg kind={treat} hex={hex} lightHex={lightHex} size={count >= 4 ? 54 : 68} />
              {isCounting && (
                <span className="treat-count-bubble" data-testid="add-count-bubble">
                  {gIdx + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <span className="simple-add-num-badge" style={{ backgroundColor: hex }} data-testid={`add-count-${side}`}>
        {count}
      </span>
    </div>
  );

  return (
    <section
      className="mode-shell"
      aria-label="Rainbow Add"
      data-testid="add-stage"
      data-round={roundIndex}
    >
      <header className="mode-topbar">
        <NavArrowButton
          direction="prev"
          ariaLabel="Previous round"
          onClick={() => loadRound(Math.max(0, roundIndex - 1))}
        />
        <div className="topbar-spacer" aria-hidden="true" />
        <NavArrowButton
          direction="next"
          ariaLabel="Next round"
          pulse={round.complete}
          onClick={() => loadRound(roundIndex + 1)}
        />
      </header>

      <div className="simple-card simple-card--add">
        {/* Single unified visual equation — no duplicate top equation strip */}
        <div className="unified-add-equation" data-testid="add-equation">
          {renderGroup(
            round.leftCount,
            round.leftTreat,
            round.leftColor.hex,
            round.leftColor.lightHex,
            0,
            'left',
          )}
          <div className="simple-plus-badge" aria-hidden="true">
            +
          </div>
          {renderGroup(
            round.rightCount,
            round.rightTreat,
            round.rightColor.hex,
            round.rightColor.lightHex,
            round.leftCount,
            'right',
          )}
          <div className="simple-equals-row">
            <div className="simple-eq-badge" aria-hidden="true">
              =
            </div>
            <div
              className={`simple-answer-slot${round.complete ? ' simple-answer-slot--solved' : ''}`}
              data-testid="add-answer-slot"
            >
              {round.complete ? round.sum : '?'}
            </div>
          </div>
        </div>

        <div className="choices-row" aria-label="Total choices">
          {round.choices.map((choice) => {
            const isCorrect = choice.value === round.sum;
            const isWiggling = wigglingVal === choice.value;
            const showHint = !round.complete && round.misses >= 2 && isCorrect;
            const isSolvedDim = round.complete && !isCorrect;
            const isSolvedPick = round.complete && isCorrect;

            return (
              <button
                key={choice.value}
                type="button"
                disabled={round.complete}
                data-testid={`add-choice-${choice.value}`}
                data-value={choice.value}
                aria-label={`Answer ${choice.value}`}
                className={`choice-tile${isWiggling ? ' choice-tile--wiggle' : ''}${
                  showHint ? ' choice-tile--hint' : ''
                }${isSolvedDim ? ' choice-tile--dim' : ''}${
                  isSolvedPick ? ' choice-tile--solved' : ''
                }`}
                style={{ backgroundColor: choice.color.hex }}
                onClick={() => handlePickChoice(choice.value)}
              >
                <span className="choice-tile-num">{choice.value}</span>
                {showHint && (
                  <span className="choice-tile-dots" data-testid="add-choice-hint-dots">
                    {Array.from({ length: choice.value }, (_, d) => (
                      <span key={d} className="choice-tile-dot" />
                    ))}
                  </span>
                )}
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
