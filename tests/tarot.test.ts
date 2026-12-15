import { describe, expect, it } from 'vitest';
import { ARCANA_COUNT, clampTarotIndex } from '../src/lib/tarot';

describe('tarot card index', () => {
  it('keeps the arcana index inside the 22 Pp2001 cards', () => {
    expect(ARCANA_COUNT).toBe(22);
    expect(clampTarotIndex(0)).toBe(0);
    expect(clampTarotIndex(21)).toBe(21);
    expect(clampTarotIndex(22)).toBe(21);
    expect(clampTarotIndex(-1)).toBe(0);
    expect(clampTarotIndex(2.9)).toBe(2);
  });

  it('maps anything unusable to the first card', () => {
    expect(clampTarotIndex('x')).toBe(0);
    expect(clampTarotIndex(Number.NaN)).toBe(0);
    expect(clampTarotIndex(undefined)).toBe(0);
  });
});
