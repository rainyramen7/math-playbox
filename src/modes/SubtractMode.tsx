import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { NavArrowButton } from '../components/NavArrowButton';
import {
  advanceToPopPhase,
  countBalloon,
  createSubtractRound,
  popTargetBalloon,
  tryPickDifference,
  type SubtractRound,
} from './subtract/subtractLogic';

const RECOUNT_STEP_MS = 650;
const RECOUNT_END_HOLD_MS = 900;
const COUNT_TO_POP_DELAY_MS = 1800;

function BalloonSvg({
  hex,
  glowing,
  compact,
  counted,
}: {
  hex: string;
  glowing: boolean;
  compact: boolean;
  counted: boolean;
}) {
  const width = compact ? 70 : 88;
  const height = compact ? 106 : 132;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 84 128"
      fill="none"
      className={
        glowing
          ? 'balloon-svg balloon-svg--glow'
          : counted
            ? 'balloon-svg balloon-svg--counted'
            : 'balloon-svg balloon-svg--float'
      }
      aria-hidden="true"
    >
      <path d="M42 84 Q37 106 46 124" stroke="#2D2A32" strokeWidth="4.2" strokeLinecap="round" />
      {glowing && (
        <ellipse
          cx="42"
          cy="46"
          rx="37"
          ry="42"
          fill="none"
          stroke="#FF9F1C"
          strokeWidth="6"
          strokeDasharray="10 7"
        />
      )}
      {counted && !glowing && (
        <ellipse
          cx="42"
          cy="46"
          rx="36"
          ry="41"
          fill="none"
          stroke="#8AC926"
          strokeWidth="5"
        />
      )}
      <ellipse cx="42" cy="46" rx="31" ry="37" fill={hex} stroke="#2D2A32" strokeWidth="5" />
      <ellipse
        cx="30"
        cy="30"
        rx="7"
        ry="12"
        fill="rgba(255,255,255,0.48)"
        transform="rotate(18 30 30)"
      />
      <polygon
        points="36,81 48,81 42,89"
        fill={hex}
        stroke="#2D2A32"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {glowing && (
        <path d="M29 46 H55" stroke="#FFFFFF" strokeWidth="7.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function SubtractMode() {
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<SubtractRound>(() => createSubtractRound(0));
  const [activeCountId, setActiveCountId] = useState<number | null>(null);
  const [wigglingVal, setWigglingVal] = useState<number | null>(null);

  const roundIdxRef = useRef(roundIndex);
  roundIdxRef.current = roundIndex;
  const roundRef = useRef(round);
  roundRef.current = round;

  const nextTimerRef = useRef<number | null>(null);
  const startPopTimerRef = useRef<number | null>(null);
  const wiggleTimerRef = useRef<number | null>(null);
  const countTimersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (startPopTimerRef.current !== null) {
      window.clearTimeout(startPopTimerRef.current);
      startPopTimerRef.current = null;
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
      const fresh = createSubtractRound(safeIdx);
      roundIdxRef.current = safeIdx;
      roundRef.current = fresh;
      setRoundIndex(safeIdx);
      setRound(fresh);
      setActiveCountId(null);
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

  const runRecountWave = useCallback((remainingCount: number) => {
    for (const id of countTimersRef.current) window.clearTimeout(id);
    countTimersRef.current = [];
    if (remainingCount <= 0) return;
    setActiveCountId(0);
    for (let i = 1; i < remainingCount; i++) {
      countTimersRef.current.push(
        window.setTimeout(() => {
          setActiveCountId(i);
          soundEngine.playStepNote(i);
        }, i * RECOUNT_STEP_MS),
      );
    }
    countTimersRef.current.push(
      window.setTimeout(
        () => setActiveCountId(null),
        Math.max(0, remainingCount - 1) * RECOUNT_STEP_MS + RECOUNT_END_HOLD_MS,
      ),
    );
  }, []);

  const handleBalloonClick = (balloonId: number, isTarget: boolean) => {
    const current = roundRef.current;

    // Beat 1: Count every balloon first!
    if (current.phase === 'count') {
      const result = countBalloon(current, balloonId);
      if (result.outcome === 'ignored') return;
      roundRef.current = result.round;
      setRound(result.round);
      soundEngine.playStepNote(result.countOrder - 1);

      if (result.allCounted) {
        soundEngine.speak(`${result.round.total}! Now pop ${result.round.take}!`);
        if (startPopTimerRef.current !== null) {
          window.clearTimeout(startPopTimerRef.current);
        }
        startPopTimerRef.current = window.setTimeout(() => {
          const nextRound = advanceToPopPhase(roundRef.current);
          roundRef.current = nextRound;
          setRound(nextRound);
        }, COUNT_TO_POP_DELAY_MS);
      } else {
        soundEngine.speak(String(result.countOrder));
      }
      return;
    }

    // Beat 2: Pop the glowing coral balloon(s)!
    if (current.phase === 'pop' && isTarget) {
      const result = popTargetBalloon(current, balloonId);
      if (result.outcome === 'ignored') return;
      roundRef.current = result.round;
      setRound(result.round);
      soundEngine.playStepNote(result.poppedCount - 1);
      soundEngine.speak(result.round.phase === 'pick' ? 'How many left?' : 'Pop!');
      return;
    }

    // Non-target remaining balloon: bounce to touch-count!
    for (const id of countTimersRef.current) window.clearTimeout(id);
    countTimersRef.current = [];
    setActiveCountId(balloonId);
    countTimersRef.current.push(window.setTimeout(() => setActiveCountId(null), 900));
    soundEngine.playStepNote(balloonId);
    soundEngine.speak(String(balloonId + 1));
  };

  const handlePickChoice = (value: number) => {
    const current = roundRef.current;
    const result = tryPickDifference(current, value);
    if (result.outcome === 'ignored') return;

    roundRef.current = result.round;
    setRound(result.round);

    if (result.outcome === 'correct') {
      setWigglingVal(null);
      setActiveCountId(null);
      soundEngine.playCelebrate();
      soundEngine.speak(`${current.total} minus ${current.take} equals ${current.answer}`);
      scheduleAutoAdvance();
      return;
    }

    setWigglingVal(value);
    if (wiggleTimerRef.current !== null) window.clearTimeout(wiggleTimerRef.current);
    wiggleTimerRef.current = window.setTimeout(() => setWigglingVal(null), 520);
    soundEngine.playWiggle();
    runRecountWave(current.answer);
  };

  const isCompact = round.total >= 7;
  const isCountingPhase = round.phase === 'count';
  const remainingToPop = round.take - round.poppedCount;
  const isComplete = round.phase === 'complete';
  const allCountedPendingPop = isCountingPhase && round.countedCount >= round.total;

  return (
    <section
      className="mode-shell"
      aria-label="Pop and Take Away"
      data-testid="subtract-stage"
      data-phase={round.phase}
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
          pulse={isComplete}
          onClick={() => loadRound(roundIndex + 1)}
        />
      </header>

      <div className="simple-card simple-card--sub">
        <div
          className={`equation-pill${isComplete ? ' equation-pill--solved' : ' equation-pill--sub'}`}
          data-testid="subtract-equation"
        >
          <span style={{ color: isCountingPhase ? '#2EC4B6' : '#38B6FF' }}>
            {isCountingPhase ? (round.countedCount > 0 ? round.countedCount : '?') : round.total}
          </span>
          {!isCountingPhase && (
            <>
              <span> − </span>
              <span style={{ color: '#FF4D6D' }}>{round.take}</span>
              <span> = </span>
              <span style={{ color: isComplete ? '#2EC4B6' : '#FF4D6D' }}>
                {isComplete ? round.answer : '?'}
              </span>
            </>
          )}
        </div>

        <div className={`balloons-stage${isCompact ? ' balloons-stage--compact' : ''}`}>
          {round.balloons.map((b) => {
            if (b.popped) {
              return (
                <div
                  key={b.id}
                  data-testid={`balloon-popped-${b.id}`}
                  className={`balloon-popped-slot${isCompact ? ' balloon-popped-slot--compact' : ''}`}
                  aria-hidden="true"
                >
                  <span className="balloon-popped-burst">✕</span>
                </div>
              );
            }

            const showTargetGlow = round.phase === 'pop' && b.isTarget;
            const showCountPhaseBadge = isCountingPhase && b.counted && b.countOrder !== null;
            const isRecounting = !isCountingPhase && activeCountId === b.id;

            return (
              <button
                key={b.id}
                type="button"
                data-testid={`balloon-${b.id}`}
                data-target={String(b.isTarget)}
                data-counted={String(b.counted)}
                aria-label={
                  isCountingPhase
                    ? b.counted
                      ? `Counted ${b.countOrder}`
                      : 'Count balloon'
                    : showTargetGlow
                      ? 'Pop balloon'
                      : `Balloon ${b.id + 1}`
                }
                className={`balloon-btn${isRecounting || showCountPhaseBadge ? ' balloon-btn--count' : ''}`}
                onClick={() => handleBalloonClick(b.id, b.isTarget)}
              >
                <BalloonSvg
                  hex={b.color.hex}
                  glowing={showTargetGlow}
                  counted={isCountingPhase && b.counted}
                  compact={isCompact}
                />
                {showCountPhaseBadge && (
                  <span
                    className="balloon-fixed-badge"
                    data-testid={`balloon-counted-badge-${b.id}`}
                  >
                    {b.countOrder}
                  </span>
                )}
                {isRecounting && (
                  <span className="treat-count-bubble" data-testid="balloon-count-bubble">
                    {b.id + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="choices-row" aria-label="Round action">
          {isCountingPhase && (
            <div
              className={`count-prompt-pill${allCountedPendingPop ? ' count-prompt-pill--done' : ''}`}
              data-testid="count-prompt"
            >
              <span>{allCountedPendingPop ? `${round.total}!` : 'Count!'}</span>
              <span className="count-prompt-dots" aria-hidden="true">
                {Array.from({ length: round.total }, (_, i) => (
                  <span
                    key={i}
                    className={`count-prompt-dot${
                      i < round.countedCount ? ' count-prompt-dot--filled' : ''
                    }`}
                  />
                ))}
              </span>
            </div>
          )}

          {round.phase === 'pop' && (
            <div className="pop-prompt-pill" data-testid="pop-prompt">
              Pop {remainingToPop}!
            </div>
          )}

          {(round.phase === 'pick' || round.phase === 'complete') &&
            round.choices.map((choice) => {
              const isCorrect = choice.value === round.answer;
              const isWiggling = wigglingVal === choice.value;
              const showHint = round.phase === 'pick' && round.misses >= 2 && isCorrect;
              const isSolvedDim = isComplete && !isCorrect;
              const isSolvedPick = isComplete && isCorrect;

              return (
                <button
                  key={choice.value}
                  type="button"
                  disabled={isComplete}
                  data-testid={`subtract-choice-${choice.value}`}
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
                    <span className="choice-tile-dots" data-testid="subtract-choice-hint-dots">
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
