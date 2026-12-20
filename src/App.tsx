import { useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AudioToggleButton } from './components/AudioToggleButton';
import { HomeButton } from './components/HomeButton';
import { AddMode } from './modes/AddMode';
import { CritterSvg, GoalSvg } from './modes/stones/critterSvgs';
import { StonesMode } from './modes/StonesMode';
import { SubtractMode } from './modes/SubtractMode';

export type AppMode = 'home' | 'stones' | 'add' | 'subtract';

export function App() {
  const [mode, setMode] = useState<AppMode>('home');
  const [audioEnabled, setAudioEnabled] = useState(false);

  const handleToggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  };

  const handleGoHome = () => {
    soundEngine.stopSpeech();
    setMode('home');
  };

  return (
    <div className="playbox-root">
      {mode !== 'home' && <HomeButton onHome={handleGoHome} />}
      <AudioToggleButton enabled={audioEnabled} onToggle={handleToggleAudio} />

      {mode === 'home' && (
        <main className="home-screen" aria-label="Math Playbox Home">
          <div className="home-tiles home-tiles--three">
            <button
              type="button"
              className="home-tile home-tile--stones"
              aria-label="Rainbow Stepping Stones"
              onClick={() => setMode('stones')}
            >
              <div className="home-tile-hero">
                <CritterSvg kind="frog" className="home-tile-critter" />
                <GoalSvg kind="star" size={44} />
              </div>
              <div className="home-tile-pills" aria-hidden="true">
                <span className="home-pill" style={{ backgroundColor: '#38B6FF', color: '#FFFFFF' }}>
                  1
                </span>
                <span className="home-pill home-pill--gap">?</span>
                <span className="home-pill" style={{ backgroundColor: '#9B5DE5', color: '#FFFFFF' }}>
                  3
                </span>
              </div>
            </button>

            <button
              type="button"
              className="home-tile home-tile--add"
              aria-label="Rainbow Add"
              onClick={() => setMode('add')}
            >
              <svg className="home-tile-svg" viewBox="0 0 220 130" fill="none" aria-hidden="true">
                <g transform="translate(18 22)">
                  <path
                    d="M36 16 C16 16 8 34 18 56 C25 70 33 74 36 74 C39 74 47 70 54 56 C64 34 56 16 36 16 Z"
                    fill="#FF4D6D"
                    stroke="#2D2A32"
                    strokeWidth="5.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M21 18 L30 24 L36 15 L42 24 L51 18 L43 9 L36 12 L29 9 Z"
                    fill="#8AC926"
                    stroke="#2D2A32"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  <circle cx="28" cy="39" r="2.8" fill="#FFF2C2" />
                  <circle cx="44" cy="39" r="2.8" fill="#FFF2C2" />
                  <circle cx="36" cy="54" r="2.8" fill="#FFF2C2" />
                </g>

                <circle cx="112" cy="64" r="22" fill="#FFCA3A" stroke="#2D2A32" strokeWidth="5" />
                <path d="M112 52 V76 M100 64 H124" stroke="#2D2A32" strokeWidth="5.8" strokeLinecap="round" />

                <g transform="translate(136 22)">
                  <circle cx="36" cy="46" r="29" fill="#38B6FF" stroke="#2D2A32" strokeWidth="5.5" />
                  <circle cx="25" cy="35" r="7" fill="rgba(255,255,255,0.48)" />
                  <path d="M25 18 L32 25 L36 15 L40 25 L47 18" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </svg>
              <div className="home-tile-badge" style={{ backgroundColor: '#8AC926' }} aria-hidden="true">
                = 2
              </div>
            </button>

            <button
              type="button"
              className="home-tile home-tile--subtract"
              aria-label="Pop and Take Away"
              onClick={() => setMode('subtract')}
            >
              <svg className="home-tile-svg" viewBox="0 0 220 130" fill="none" aria-hidden="true">
                <g transform="translate(36 4)">
                  <path d="M36 80 Q32 104 40 120" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" />
                  <ellipse cx="36" cy="44" rx="30" ry="36" fill="#38B6FF" stroke="#2D2A32" strokeWidth="5.5" />
                  <ellipse cx="25" cy="29" rx="6.5" ry="11" fill="rgba(255,255,255,0.48)" transform="rotate(18 25 29)" />
                  <polygon points="30,78 42,78 36,86" fill="#38B6FF" stroke="#2D2A32" strokeWidth="4" strokeLinejoin="round" />
                </g>
                <g transform="translate(114 6)">
                  <path d="M36 80 Q32 104 40 120" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" />
                  <ellipse cx="36" cy="44" rx="35" ry="41" fill="none" stroke="#FF9F1C" strokeWidth="5.5" strokeDasharray="9 7" />
                  <ellipse cx="36" cy="44" rx="29" ry="35" fill="#FF4D6D" stroke="#2D2A32" strokeWidth="5.5" />
                  <path d="M24 44 H48" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
                  <polygon points="30,77 42,77 36,85" fill="#FF4D6D" stroke="#2D2A32" strokeWidth="4" strokeLinejoin="round" />
                </g>
              </svg>
              <div className="home-tile-badge" style={{ backgroundColor: '#F15BB5' }} aria-hidden="true">
                − 1
              </div>
            </button>
          </div>
        </main>
      )}

      {mode === 'stones' && <StonesMode />}
      {mode === 'add' && <AddMode />}
      {mode === 'subtract' && <SubtractMode />}
    </div>
  );
}

export default App;
