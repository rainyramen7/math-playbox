import { memo } from 'react';
import type { TreatKind } from './addLogic';

export const TreatSvg = memo(function TreatSvg({
  kind,
  hex,
  lightHex,
  size = 56,
}: {
  kind: TreatKind;
  hex: string;
  lightHex: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {kind === 'strawberry' && (
        <>
          <path
            d="M40 20 C21 20 13 36 22 56 C29 69 37 73 40 73 C43 73 51 69 58 56 C67 36 59 20 40 20 Z"
            fill={hex}
            stroke="#2D2A32"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M25 22 L34 28 L40 20 L46 28 L55 22 L47 13 L40 16 L33 13 Z"
            fill="#8AC926"
            stroke="#2D2A32"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="31" cy="39" r="2.6" fill="#FFF2C2" />
          <circle cx="48" cy="39" r="2.6" fill="#FFF2C2" />
          <circle cx="40" cy="49" r="2.6" fill="#FFF2C2" />
          <circle cx="33" cy="57" r="2.4" fill="#FFF2C2" />
          <circle cx="47" cy="57" r="2.4" fill="#FFF2C2" />
        </>
      )}

      {kind === 'blueberry' && (
        <>
          <circle cx="40" cy="44" r="26" fill={hex} stroke="#2D2A32" strokeWidth="5" />
          <circle cx="30" cy="34" r="7" fill="rgba(255,255,255,0.48)" />
          <path
            d="M30 18 L36 24 L40 16 L44 24 L50 18"
            stroke="#2D2A32"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {kind === 'star' && (
        <polygon
          points="40,8 49,29 72,31 54,46 60,69 40,56 20,69 26,46 8,31 31,29"
          fill={hex}
          stroke="#2D2A32"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      )}

      {kind === 'grape' && (
        <>
          <path d="M40 10 Q46 14 44 22" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="49" cy="16" rx="9" ry="5" fill="#8AC926" stroke="#2D2A32" strokeWidth="3.5" transform="rotate(-18 49 16)" />
          <circle cx="31" cy="31" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
          <circle cx="49" cy="31" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
          <circle cx="25" cy="46" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
          <circle cx="40" cy="46" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
          <circle cx="55" cy="46" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
          <circle cx="40" cy="61" r="12" fill={hex} stroke="#2D2A32" strokeWidth="4.5" />
        </>
      )}

      {kind === 'apple' && (
        <>
          <path d="M40 12 Q42 18 40 24" stroke="#2D2A32" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="50" cy="17" rx="9" ry="5" fill="#2EC4B6" stroke="#2D2A32" strokeWidth="3.5" transform="rotate(-22 50 17)" />
          <path
            d="M40 26 C30 18 15 24 15 42 C15 61 28 72 36 70 C39 69 41 69 44 70 C52 72 65 61 65 42 C65 24 50 18 40 26 Z"
            fill={hex}
            stroke="#2D2A32"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <ellipse cx="27" cy="39" rx="5" ry="9" fill="rgba(255,255,255,0.42)" transform="rotate(14 27 39)" />
        </>
      )}

      {kind === 'orange' && (
        <>
          <circle cx="40" cy="44" r="26" fill={hex} stroke="#2D2A32" strokeWidth="5" />
          <ellipse cx="48" cy="17" rx="10" ry="5" fill="#8AC926" stroke="#2D2A32" strokeWidth="3.8" transform="rotate(-20 48 17)" />
          <circle cx="30" cy="34" r="6" fill={lightHex} opacity="0.7" />
          <circle cx="50" cy="52" r="2.2" fill="#2D2A32" opacity="0.25" />
          <circle cx="42" cy="58" r="2.2" fill="#2D2A32" opacity="0.25" />
        </>
      )}

      {kind === 'heart' && (
        <path
          d="M40 69 C40 69 11 50 11 29 C11 18 19.5 11 29 11 C34.5 11 38 14 40 18 C42 14 45.5 11 51 11 C60.5 11 69 18 69 29 C69 50 40 69 40 69 Z"
          fill={hex}
          stroke="#2D2A32"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      )}

      {kind === 'gem' && (
        <>
          <polygon
            points="22,16 58,16 71,36 40,70 9,36"
            fill={hex}
            stroke="#2D2A32"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon points="22,16 58,16 50,36 30,36" fill={lightHex} opacity="0.72" />
          <path d="M9 36 H71 M30 36 L40 70 L50 36" stroke="#2D2A32" strokeWidth="3.5" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
});
