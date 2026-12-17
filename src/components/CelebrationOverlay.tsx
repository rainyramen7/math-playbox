import { memo, useMemo, useState } from 'react';
import { TODDLER_PALETTE } from '../palette';

interface ParticleSpec {
  id: number;
  leftPct: number;
  delaySec: number;
  durationSec: number;
  driftMidPx: number;
  driftEndPx: number;
  size: number;
  color: string;
  shape: 'star' | 'circle' | 'heart';
}

function buildParticles(seed: number): ParticleSpec[] {
  const shapes: ParticleSpec['shape'][] = ['star', 'circle', 'heart'];
  return Array.from({ length: 24 }, (_, i) => {
    const k = i + seed * 7;
    return {
      id: i,
      leftPct: 5 + ((i * 39 + seed * 13) % 90),
      delaySec: (i % 8) * 0.12,
      durationSec: 2.6 + (i % 5) * 0.35,
      driftMidPx: ((k % 5) - 2) * 26,
      driftEndPx: ((k % 7) - 3) * 32,
      size: 30 + (i % 4) * 8,
      color: TODDLER_PALETTE[k % TODDLER_PALETTE.length].hex,
      shape: shapes[i % shapes.length],
    };
  });
}

const CelebrationParticle = memo(function CelebrationParticle({
  particle: p,
  onPop,
}: {
  particle: ParticleSpec;
  onPop?: () => void;
}) {
  const [popped, setPopped] = useState(false);

  const handlePop = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (popped) return;
    setPopped(true);
    onPop?.();
  };

  return (
    <button
      type="button"
      aria-label="Pop celebration star"
      className={`celebration-particle${popped ? ' celebration-particle--popped' : ''}`}
      style={{
        left: `${p.leftPct}%`,
        animationDelay: `${p.delaySec}s`,
        ['--dur' as string]: `${p.durationSec}s`,
        ['--drift-mid' as string]: `${p.driftMidPx}px`,
        ['--drift-end' as string]: `${p.driftEndPx}px`,
      }}
      onPointerDown={handlePop}
    >
      <span
        className={`celebration-particle-inner${
          popped ? ' celebration-particle-inner--popped' : ''
        }`}
      >
        {p.shape === 'star' && (
          <svg width={p.size} height={p.size} viewBox="0 0 40 40" aria-hidden="true">
            <polygon
              points="20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14"
              fill={p.color}
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {p.shape === 'circle' && (
          <svg width={p.size} height={p.size} viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="15" fill={p.color} stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="14" cy="14" r="4" fill="rgba(255,255,255,0.65)" />
          </svg>
        )}
        {p.shape === 'heart' && (
          <svg width={p.size} height={p.size} viewBox="0 0 40 40" aria-hidden="true">
            <path
              d="M20 35 C20 35 5 25 5 14 C5 8.5 9.5 5 14.5 5 C17.5 5 19.3 6.7 20 8.5 C20.7 6.7 22.5 5 25.5 5 C30.5 5 35 8.5 35 14 C35 25 20 35 20 35 Z"
              fill={p.color}
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </button>
  );
});

export function CelebrationOverlay({
  active,
  onParticlePop,
}: {
  active: boolean;
  onParticlePop?: () => void;
}) {
  const [prevActive, setPrevActive] = useState(active);
  const [burstSeed, setBurstSeed] = useState(1);

  if (active !== prevActive) {
    setPrevActive(active);
    if (active) {
      setBurstSeed((s) => s + 1);
    }
  }

  const particles = useMemo(() => buildParticles(burstSeed), [burstSeed]);

  if (!active) return null;

  return (
    <div className="celebration-overlay" data-testid="celebration-overlay">
      {particles.map((p) => (
        <CelebrationParticle key={`${burstSeed}-${p.id}`} particle={p} onPop={onParticlePop} />
      ))}
    </div>
  );
}
