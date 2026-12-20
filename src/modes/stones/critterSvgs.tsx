export type CritterKind = 'frog' | 'bunny' | 'duck' | 'dino';
export type GoalKind = 'star' | 'berry';

export function CritterSvg({
  kind,
  celebrating = false,
  className = '',
}: {
  kind: CritterKind;
  celebrating?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 110 100"
      fill="none"
      aria-hidden="true"
    >
      {kind === 'bunny' && (
        <>
          <ellipse cx="38" cy="24" rx="11" ry="22" fill="#FFFFFF" stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="72" cy="24" rx="11" ry="22" fill="#FFFFFF" stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="38" cy="25" rx="5.5" ry="13" fill="#FFD6DF" />
          <ellipse cx="72" cy="25" rx="5.5" ry="13" fill="#FFD6DF" />
          <circle cx="55" cy="63" r="30" fill="#FFFFFF" stroke="#2D2A32" strokeWidth="5" />
          <circle cx="43" cy="59" r="4.5" fill="#2D2A32" />
          <circle cx="67" cy="59" r="4.5" fill="#2D2A32" />
          <circle cx="44.5" cy="57.5" r="1.5" fill="#FFFFFF" />
          <circle cx="68.5" cy="57.5" r="1.5" fill="#FFFFFF" />
          <circle cx="33" cy="68" r="5.5" fill="#FF9EB5" opacity="0.68" />
          <circle cx="77" cy="68" r="5.5" fill="#FF9EB5" opacity="0.68" />
          <path d="M51 67 L55 71 L59 67" fill="#F15BB5" stroke="#2D2A32" strokeWidth="3" strokeLinejoin="round" />
          <path
            d={celebrating ? 'M43 75 Q55 88 67 75' : 'M45 75 Q55 83 65 75'}
            stroke="#2D2A32"
            strokeWidth="4.2"
            strokeLinecap="round"
            fill={celebrating ? '#FF4D6D' : 'none'}
          />
        </>
      )}

      {kind === 'duck' && (
        <>
          <path d="M51 24 Q58 8 66 22" stroke="#FFCA3A" strokeWidth="9" strokeLinecap="round" />
          <ellipse cx="55" cy="62" rx="35" ry="29" fill="#FFCA3A" stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="26" cy="64" rx="10" ry="16" fill="#FFD96B" stroke="#2D2A32" strokeWidth="4" transform="rotate(-18 26 64)" />
          <ellipse cx="84" cy="64" rx="10" ry="16" fill="#FFD96B" stroke="#2D2A32" strokeWidth="4" transform="rotate(18 84 64)" />
          <circle cx="42" cy="52" r="4.8" fill="#2D2A32" />
          <circle cx="68" cy="52" r="4.8" fill="#2D2A32" />
          <circle cx="43.5" cy="50.5" r="1.6" fill="#FFFFFF" />
          <circle cx="69.5" cy="50.5" r="1.6" fill="#FFFFFF" />
          <ellipse cx="55" cy="65" rx="14" ry="8.5" fill="#FF9F1C" stroke="#2D2A32" strokeWidth="4.2" />
          <circle cx="32" cy="63" r="5.5" fill="#FF6B35" opacity="0.45" />
          <circle cx="78" cy="63" r="5.5" fill="#FF6B35" opacity="0.45" />
        </>
      )}

      {kind === 'dino' && (
        <>
          <polygon points="39,20 48,35 32,37" fill="#FF9F1C" stroke="#2D2A32" strokeWidth="4" strokeLinejoin="round" />
          <polygon points="56,14 64,31 48,31" fill="#FF9F1C" stroke="#2D2A32" strokeWidth="4" strokeLinejoin="round" />
          <polygon points="73,20 77,37 62,35" fill="#FF9F1C" stroke="#2D2A32" strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="55" cy="60" rx="34" ry="29" fill="#2EC4B6" stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="55" cy="71" rx="21" ry="12" fill="#CBF5F0" />
          <circle cx="42" cy="52" r="4.8" fill="#2D2A32" />
          <circle cx="68" cy="52" r="4.8" fill="#2D2A32" />
          <circle cx="43.5" cy="50.5" r="1.6" fill="#FFFFFF" />
          <circle cx="69.5" cy="50.5" r="1.6" fill="#FFFFFF" />
          <circle cx="31" cy="61" r="5" fill="#FF9F9F" opacity="0.6" />
          <circle cx="79" cy="61" r="5" fill="#FF9F9F" opacity="0.6" />
          <path
            d={celebrating ? 'M41 64 Q55 79 69 64' : 'M43 66 Q55 75 67 66'}
            stroke="#2D2A32"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill={celebrating ? '#FF4D6D' : 'none'}
          />
        </>
      )}

      {kind === 'frog' && (
        <>
          <ellipse cx="22" cy="78" rx="14" ry="10" fill="#6FB31A" stroke="#2D2A32" strokeWidth="4.5" />
          <ellipse cx="88" cy="78" rx="14" ry="10" fill="#6FB31A" stroke="#2D2A32" strokeWidth="4.5" />
          <ellipse cx="55" cy="62" rx="36" ry="27" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="55" cy="70" rx="22" ry="13" fill="#E2F5C4" />
          <circle cx="36" cy="34" r="15" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
          <circle cx="74" cy="34" r="15" fill="#8AC926" stroke="#2D2A32" strokeWidth="5" />
          <circle cx="36" cy="33" r="8" fill="#FFFFFF" />
          <circle cx="74" cy="33" r="8" fill="#FFFFFF" />
          <circle cx="38" cy="33" r="4.2" fill="#2D2A32" />
          <circle cx="76" cy="33" r="4.2" fill="#2D2A32" />
          <circle cx="39.5" cy="31" r="1.6" fill="#FFFFFF" />
          <circle cx="77.5" cy="31" r="1.6" fill="#FFFFFF" />
          <circle cx="29" cy="58" r="5.5" fill="#FF8FA3" opacity="0.72" />
          <circle cx="81" cy="58" r="5.5" fill="#FF8FA3" opacity="0.72" />
          <path
            d={celebrating ? 'M39 57 Q55 74 71 57' : 'M41 59 Q55 70 69 59'}
            stroke="#2D2A32"
            strokeWidth="4.8"
            strokeLinecap="round"
            fill={celebrating ? '#FF4D6D' : 'none'}
          />
        </>
      )}
    </svg>
  );
}

export function GoalSvg({ kind, size = 56 }: { kind: GoalKind; size?: number }) {
  if (kind === 'berry') {
    return (
      <svg width={size} height={size} viewBox="0 0 70 70" fill="none" aria-hidden="true">
        <path
          d="M35 18 C17 18 11 33 19 50 C25 61 32 65 35 65 C38 65 45 61 51 50 C59 33 53 18 35 18 Z"
          fill="#FF4D6D"
          stroke="#2D2A32"
          strokeWidth="4.8"
          strokeLinejoin="round"
        />
        <path
          d="M22 19 L30 25 L35 17 L40 25 L48 19 L41 11 L35 14 L29 11 Z"
          fill="#8AC926"
          stroke="#2D2A32"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <circle cx="28" cy="36" r="2.6" fill="#FFF2C2" />
        <circle cx="42" cy="36" r="2.6" fill="#FFF2C2" />
        <circle cx="35" cy="48" r="2.6" fill="#FFF2C2" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 70 70" fill="none" aria-hidden="true">
      <polygon
        points="35,5 43,25 65,27 48,41 53,63 35,51 17,63 22,41 5,27 27,25"
        fill="#FFCA3A"
        stroke="#2D2A32"
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
