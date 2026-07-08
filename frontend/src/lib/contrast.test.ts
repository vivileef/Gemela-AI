import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  meetsWcagAaLargeText,
  meetsWcagAaNormalText,
  relativeLuminance,
} from '@/lib/contrast';

describe('contrast', () => {
  it('calculates relative luminance for black and white', () => {
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
  });

  it('meets WCAG AA for high-contrast light palette', () => {
    expect(meetsWcagAaNormalText('#0f172a', '#ffffff')).toBe(true);
    expect(meetsWcagAaLargeText('#5b21b6', '#ffffff')).toBe(true);
  });

  it('meets WCAG AA for high-contrast dark palette', () => {
    expect(meetsWcagAaNormalText('#ffffff', '#000000')).toBe(true);
    expect(contrastRatio('#ffffff', '#000000')).toBeGreaterThan(7);
  });
});
