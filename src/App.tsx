import { useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AudioToggleButton } from './components/AudioToggleButton';
import { HomeButton } from './components/HomeButton';
import { AddMode } from './modes/AddMode';
import { StonesMode } from './modes/StonesMode';

export type AppMode = 'home' | 'stones' | 'add';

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
          <div className="home-tiles">
            <button
              type="button"
              className="home-tile home-tile--stones"
              aria-label="Rainbow Stepping Stones"
              onClick={() => setMode('stones')}
            >
              <svg className="home-tile-art" viewBox="0 0 280 220" fill="none" aria-hidden="true">
                {/* Pond water oval */}
                <ellipse cx="140" cy="146" rx="126" ry="58" fill="#CBF5F0" stroke="#2EC4B6" strokeWidth="5" />
                <path d="M52 178 Q92 170 132 178" stroke="#8CE4DA" strokeWidth="4" strokeLinecap="round" />
                <path d="M168 182 Q204 175 234 182" stroke="#8CE4DA" strokeWidth="4" strokeLinecap="round" />

                {/* Stepping Stone 18 */}
                <ellipse cx="64" cy="144" rx="38" ry="28" fill="#38B6FF" stroke="#2D2A32" strokeWidth="6" />
                <text x="64" y="154" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="900">18</text>

                {/* Missing Stone ? */}
                <ellipse
                  cx="144"
                  cy="128"
                  rx="38"
                  ry="28"
                  fill="#FFF2C2"
                  stroke="#FF9F1C"
                  strokeWidth="6"
                  strokeDasharray="10 7"
                />
                <text x="144" y="139" textAnchor="middle" fill="#FF9F1C" fontSize="34" fontWeight="900">?</text>

                {/* Stepping Stone 20 */}
                <ellipse cx="220" cy="146" rx="38" ry="28" fill="#9B5DE5" stroke="#2D2A32" strokeWidth="6" />
                <text x="220" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="900">20</text>

                {/* Cute hopping frog on stone 18 */}
                <g transform="translate(26 36)">
                  <ellipse cx="42" cy="64" rx="30" ry="24" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
                  <circle cx="28" cy="40" r="12" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
                  <circle cx="56" cy="40" r="12" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
                  <circle cx="28" cy="39" r="6" fill="#FFFFFF" />
                  <circle cx="56" cy="39" r="6" fill="#FFFFFF" />
                  <circle cx="29" cy="39" r="3.2" fill="#2D2A32" />
                  <circle cx="57" cy="39" r="3.2" fill="#2D2A32" />
                  <circle cx="22" cy="62" r="5" fill="#FF9F9F" opacity="0.7" />
                  <circle cx="62" cy="62" r="5" fill="#FF9F9F" opacity="0.7" />
                  <path d="M30 66 Q42 77 54 66" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" />
                </g>

                {/* Hop trail arc & sparkles */}
                <path
                  d="M96 68 Q128 32 152 82"
                  stroke="#FFCA3A"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="8 9"
                />
                <polygon
                  points="212,34 217,46 230,47 220,56 223,68 212,61 201,68 204,56 194,47 207,46"
                  fill="#FFCA3A"
                  stroke="#2D2A32"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              className="home-tile home-tile--add"
              aria-label="Rainbow Bowl Add"
              onClick={() => setMode('add')}
            >
              <svg className="home-tile-art" viewBox="0 0 280 220" fill="none" aria-hidden="true">
                {/* Two red strawberries on left */}
                <g transform="translate(36 28)">
                  <path
                    d="M24 14 C10 14 4 28 12 44 C17 54 24 58 24 58 C24 58 31 54 36 44 C44 28 38 14 24 14 Z"
                    fill="#FF4D6D"
                    stroke="#2D2A32"
                    strokeWidth="4.5"
                  />
                  <path d="M14 14 L24 20 L34 14 L24 8 Z" fill="#8AC926" stroke="#2D2A32" strokeWidth="3.5" strokeLinejoin="round" />
                  <circle cx="20" cy="30" r="2.2" fill="#FFF2C2" />
                  <circle cx="29" cy="34" r="2.2" fill="#FFF2C2" />
                  <circle cx="23" cy="44" r="2.2" fill="#FFF2C2" />
                </g>
                <g transform="translate(80 34)">
                  <path
                    d="M22 14 C10 14 4 26 11 41 C16 50 22 54 22 54 C22 54 28 50 33 41 C40 26 34 14 22 14 Z"
                    fill="#FF4D6D"
                    stroke="#2D2A32"
                    strokeWidth="4.5"
                  />
                  <path d="M13 14 L22 19 L31 14 L22 9 Z" fill="#8AC926" stroke="#2D2A32" strokeWidth="3.5" strokeLinejoin="round" />
                  <circle cx="19" cy="30" r="2" fill="#FFF2C2" />
                  <circle cx="27" cy="36" r="2" fill="#FFF2C2" />
                </g>

                {/* Glowing + badge */}
                <circle cx="152" cy="64" r="22" fill="#FFCA3A" stroke="#2D2A32" strokeWidth="5" />
                <path d="M152 53 V75 M141 64 H163" stroke="#2D2A32" strokeWidth="5.5" strokeLinecap="round" />

                {/* One sky blueberry on right */}
                <g transform="translate(194 34)">
                  <circle cx="26" cy="32" r="24" fill="#38B6FF" stroke="#2D2A32" strokeWidth="5" />
                  <circle cx="18" cy="24" r="6" fill="rgba(255,255,255,0.5)" />
                  <path d="M18 10 L26 16 L34 10" stroke="#2D2A32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </g>

                {/* Smiling Rainbow Bowl */}
                <path
                  d="M44 126 H236 C234 176 196 202 140 202 C84 202 46 176 44 126 Z"
                  fill="#FF9F1C"
                  stroke="#2D2A32"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
                <path
                  d="M54 146 H226 C220 170 186 188 140 188 C94 188 60 170 54 146 Z"
                  fill="#FFCA3A"
                />
                <path
                  d="M72 168 H208 C196 184 170 194 140 194 C110 194 84 184 72 168 Z"
                  fill="#2EC4B6"
                />
                <rect x="34" y="114" width="212" height="22" rx="11" fill="#F15BB5" stroke="#2D2A32" strokeWidth="6" />
                <circle cx="114" cy="158" r="6" fill="#2D2A32" />
                <circle cx="166" cy="158" r="6" fill="#2D2A32" />
                <path d="M122 172 Q140 186 158 172" stroke="#2D2A32" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </main>
      )}

      {mode === 'stones' && <StonesMode />}
      {mode === 'add' && <AddMode />}
    </div>
  );
}

export default App;
