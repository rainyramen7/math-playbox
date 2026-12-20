import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { NavArrowButton } from '../components/NavArrowButton';
import { CritterSvg, GoalSvg } from './stones/critterSvgs';
import { createStonesRound, tryPlaceStone, type StonesRound } from './stones/stonesLogic';

const STONE_ARC_Y = [16, -8, -12, 12] as const;

export function StonesMode() {
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<StonesRound>(() => createStonesRound(0));
  const [hopStoneIdx, setHopStoneIdx] = useState(() => createStonesRound(0).critterIndex);
  const [hopKey, setHopKey] = useState(0);
  const [wigglingVal, setWigglingVal] = useState<number | null>(null);
  const [bouncingIdx, setBouncingIdx] = useState<number | null>(null);
  const [cueStoneIdx, setCueStoneIdx] = useState<number | null>(null);
  const [goalGrabbed, setGoalGrabbed] = useState(false);

  const roundIdxRef = useRef(roundIndex);
  roundIdxRef.current = roundIndex;
  const roundRef = useRef(round);
  roundRef.current = round;

  const nextTimerRef = useRef<number | null>(null);
  const wiggleTimerRef = useRef<number | null>(null);
  const bounceTimerRef = useRef<number | null>(null);
  const hopTimersRef = useRef<number[]>([]);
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
    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current);
      bounceTimerRef.current = null;
    }
    for (const id of hopTimersRef.current) window.clearTimeout(id);
    hopTimersRef.current = [];
    for (const id of cueTimersRef.current) window.clearTimeout(id);
    cueTimersRef.current = [];
  }, []);

  const loadRound = useCallback(
    (nextIdx: number) => {
      clearAllTimers();
      soundEngine.stopSpeech();
      const safeIdx = Math.max(0, nextIdx);
      const fresh = createStonesRound(safeIdx);
      roundIdxRef.current = safeIdx;
      roundRef.current = fresh;
      setRoundIndex(safeIdx);
      setRound(fresh);
      setHopStoneIdx(fresh.critterIndex);
      setHopKey((k) => k + 1);
      setWigglingVal(null);
      setBouncingIdx(null);
      setCueStoneIdx(null);
      setGoalGrabbed(false);
    },
    [clearAllTimers],
  );

  const scheduleAutoAdvance = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
    }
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

  const runCueRipple = useCallback((upToIndex: number) => {
    for (const id of cueTimersRef.current) window.clearTimeout(id);
    cueTimersRef.current = [];
    for (let i = 0; i < upToIndex; i++) {
      cueTimersRef.current.push(window.setTimeout(() => setCueStoneIdx(i), i * 240));
    }
    cueTimersRef.current.push(
      window.setTimeout(() => setCueStoneIdx(null), upToIndex * 240 + 300),
    );
  }, []);

  const handleChoiceClick = (value: number) => {
    const current = roundRef.current;
    const result = tryPlaceStone(current, value);
    if (result.outcome === 'ignored') return;

    roundRef.current = result.round;
    setRound(result.round);

    if (result.outcome === 'correct') {
      setWigglingVal(null);
      setCueStoneIdx(null);
      soundEngine.speak(String(result.placedValue));

      // Hop-hop-hop stone by stone across the rest of the bridge to grab the star/berry!
      const startHop = current.critterIndex + 1;
      for (const id of hopTimersRef.current) window.clearTimeout(id);
      hopTimersRef.current = [];

      let stepDelay = 0;
      for (let idx = startHop; idx <= 3; idx++) {
        const delay = stepDelay;
        hopTimersRef.current.push(
          window.setTimeout(() => {
            setHopStoneIdx(idx);
            setHopKey((k) => k + 1);
            if (idx < 3) {
              soundEngine.playStepNote(idx);
            } else {
              setGoalGrabbed(true);
              soundEngine.playCelebrate();
            }
          }, delay),
        );
        stepDelay += 250;
      }

      scheduleAutoAdvance();
      return;
    }

    setWigglingVal(value);
    if (wiggleTimerRef.current !== null) window.clearTimeout(wiggleTimerRef.current);
    wiggleTimerRef.current = window.setTimeout(() => setWigglingVal(null), 440);

    soundEngine.playWiggle();
    runCueRipple(current.gapIndex);
    if (result.cueValues && result.cueValues.length > 0) {
      soundEngine.speak(result.cueValues.join(', '));
    }
  };

  const handlePlacedStoneTap = (index: number, value: number) => {
    setBouncingIdx(index);
    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setBouncingIdx(null), 340);
    soundEngine.playStepNote(index);
    soundEngine.speak(String(value));
  };

  const targetValue = round.stones[round.gapIndex].value;
  const critterArcY = STONE_ARC_Y[hopStoneIdx] ?? 0;

  return (
    <section
      className="mode-shell"
      aria-label="Rainbow Stepping Stones"
      data-testid="stones-stage"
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

      <div className="stones-pond-card">
        <svg
          className="stones-pond-ripples"
          viewBox="0 0 900 360"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse cx="450" cy="200" rx="420" ry="132" fill="#CBF5F0" opacity="0.72" />
          <path d="M90 282 Q190 264 290 282" stroke="#8CE4DA" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M600 288 Q705 270 810 288" stroke="#8CE4DA" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M350 110 Q450 94 550 110" stroke="#8CE4DA" strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>

        <div className="stones-bridge-area">
          <div className="stones-actor-lane">
            <div
              className={`stones-critter-anchor${goalGrabbed ? ' stones-critter-anchor--celebrate' : ''}`}
              data-testid="stones-critter"
              data-critter={round.critter}
              data-stone-index={hopStoneIdx}
              style={{
                transform: `translate3d(${hopStoneIdx * 100}%, ${critterArcY}px, 0)`,
              }}
            >
              <div key={hopKey} className="stones-critter-hop">
                <CritterSvg kind={round.critter} celebrating={goalGrabbed} className="stones-critter-svg" />
              </div>
            </div>

            {!goalGrabbed && (
              <div
                className="stones-goal-anchor"
                data-testid="stones-goal"
                style={{ transform: `translate3d(0, ${STONE_ARC_Y[3]}px, 0)` }}
              >
                <div className="stones-goal-spin">
                  <GoalSvg kind={round.goal} size={62} />
                </div>
              </div>
            )}
          </div>

          <div className="stones-row-4">
            {round.stones.map((stone) => {
              const isGap = stone.isGap && !stone.filled;
              const isCue = cueStoneIdx === stone.index || bouncingIdx === stone.index;
              const arcY = STONE_ARC_Y[stone.index] ?? 0;

              return (
                <div
                  key={stone.index}
                  className="bridge-stone-slot"
                  style={{ transform: `translate3d(0, ${arcY}px, 0)` }}
                >
                  {isGap ? (
                    <div
                      data-testid="active-gap-stone"
                      data-target-value={stone.value}
                      className="bridge-stone bridge-stone--active-gap"
                      aria-label="Missing stone"
                    >
                      <span data-testid={`bridge-stone-${stone.index}`} className="bridge-gap-mark">
                        ?
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={`bridge-stone-${stone.index}`}
                      className={`bridge-stone bridge-stone--filled${
                        isCue ? ' bridge-stone--cue' : ''
                      }${stone.isGap && stone.filled ? ' bridge-stone--snapped' : ''}`}
                      style={{ backgroundColor: stone.color.hex }}
                      aria-label={`Stone ${stone.value}`}
                      onClick={() => handlePlacedStoneTap(stone.index, stone.value)}
                    >
                      <span className="bridge-stone-num">{stone.value}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="stones-choices-tray" aria-label="Stone choices">
          {round.choices.map((choice) => {
            const isCorrect = choice.value === targetValue;
            const isWiggling = wigglingVal === choice.value;
            const isHinted = !round.complete && round.misses >= 2 && isCorrect;
            const isSolvedDim = round.complete && !isCorrect;
            const isSolvedPick = round.complete && isCorrect;

            return (
              <button
                key={choice.value}
                type="button"
                disabled={round.complete}
                data-testid={`stone-choice-${choice.value}`}
                data-value={choice.value}
                aria-label={`Choose ${choice.value}`}
                className={`stone-choice-btn${isWiggling ? ' stone-choice--wiggle' : ''}${
                  isHinted ? ' stone-choice--hint' : ''
                }${isSolvedDim ? ' stone-choice--used' : ''}${
                  isSolvedPick ? ' stone-choice--solved' : ''
                }`}
                style={{ backgroundColor: choice.color.hex }}
                onClick={() => handleChoiceClick(choice.value)}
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
