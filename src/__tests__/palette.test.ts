import { describe, expect, it } from 'vitest';
import { pickContrastingPair, pickNextBrightColor, TODDLER_PALETTE } from '../palette';

describe('TODDLER_PALETTE', () => {
  it('exposes 10 distinct bright swatches', () => {
    expect(TODDLER_PALETTE).toHaveLength(10);
    const ids = new Set(TODDLER_PALETTE.map((c) => c.id));
    const hexes = new Set(TODDLER_PALETTE.map((c) => c.hex.toLowerCase()));
    expect(ids.size).toBe(10);
    expect(hexes.size).toBe(10);
  });

  it('pickNextBrightColor never repeats previousHex', () => {
    for (const swatch of TODDLER_PALETTE) {
      for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
        const next = pickNextBrightColor(swatch.hex, () => roll);
        expect(next.hex.toLowerCase()).not.toBe(swatch.hex.toLowerCase());
      }
    }
  });

  it('pickContrastingPair returns two distinct, non-adjacent swatches for every seed 0..20', () => {
    for (let seed = 0; seed <= 20; seed++) {
      const [first, second] = pickContrastingPair(seed);
      const i1 = TODDLER_PALETTE.findIndex((c) => c.id === first.id);
      const i2 = TODDLER_PALETTE.findIndex((c) => c.id === second.id);
      expect(first.id).not.toBe(second.id);
      const circularDiff = Math.min(
        Math.abs(i1 - i2),
        TODDLER_PALETTE.length - Math.abs(i1 - i2),
      );
      expect(circularDiff).toBeGreaterThanOrEqual(2);
    }
  });
});
