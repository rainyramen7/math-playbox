export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
  lightHex: string;
}

export const TODDLER_PALETTE: readonly ColorSwatch[] = [
  { id: 'coral', name: 'Coral Red', hex: '#FF4D6D', lightHex: '#FFD6DF' },
  { id: 'tangerine', name: 'Tangerine', hex: '#FF9F1C', lightHex: '#FFE5BF' },
  { id: 'marigold', name: 'Marigold', hex: '#FFCA3A', lightHex: '#FFF2C2' },
  { id: 'lime', name: 'Lime Green', hex: '#8AC926', lightHex: '#E2F5C4' },
  { id: 'emerald', name: 'Emerald', hex: '#2EC4B6', lightHex: '#CBF5F0' },
  { id: 'sky', name: 'Sky Blue', hex: '#38B6FF', lightHex: '#CEEEFF' },
  { id: 'royal', name: 'Royal Blue', hex: '#3A86FF', lightHex: '#CFE2FF' },
  { id: 'purple', name: 'Purple', hex: '#9B5DE5', lightHex: '#E8D8FA' },
  { id: 'magenta', name: 'Magenta', hex: '#F15BB5', lightHex: '#FCD6ED' },
  { id: 'peach', name: 'Bright Coral', hex: '#FF6B35', lightHex: '#FFDACC' },
] as const;

export function pickNextBrightColor(
  previousHex?: string,
  rng: () => number = Math.random,
): ColorSwatch {
  const candidates = previousHex
    ? TODDLER_PALETTE.filter((c) => c.hex.toLowerCase() !== previousHex.toLowerCase())
    : TODDLER_PALETTE;
  const pool = candidates.length > 0 ? candidates : TODDLER_PALETTE;
  const raw = Math.floor(rng() * pool.length);
  const index = Math.max(0, Math.min(pool.length - 1, raw));
  return pool[index];
}

export function pickContrastingPair(seed: number): [ColorSwatch, ColorSwatch] {
  const len = TODDLER_PALETTE.length;
  const normalized = ((Math.floor(seed) % len) + len) % len;
  const secondIndex = (normalized + 4) % len;
  return [TODDLER_PALETTE[normalized], TODDLER_PALETTE[secondIndex]];
}
