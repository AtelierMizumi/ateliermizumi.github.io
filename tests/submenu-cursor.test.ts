import { describe, expect, it } from 'vitest';
import { moveCursor, windowStart } from '../src/lib/submenu-cursor';

describe('submenu cursor', () => {
  it('moves and wraps in both directions', () => {
    expect(moveCursor(0, 1, 9)).toBe(1);
    expect(moveCursor(8, 1, 9)).toBe(0);
    expect(moveCursor(0, -1, 9)).toBe(8);
    expect(moveCursor(3, 0, 9)).toBe(3);
  });

  it('is safe on an empty list', () => {
    expect(moveCursor(0, 1, 0)).toBe(-1);
  });

  it('starts from the first row when nothing is selected yet', () => {
    expect(moveCursor(-1, 1, 9)).toBe(0);
    expect(moveCursor(-1, -1, 9)).toBe(8);
  });

  it('keeps the cursor inside the visible window', () => {
    expect(windowStart(0, 0, 7, 9)).toBe(0);
    expect(windowStart(6, 0, 7, 9)).toBe(0);
    expect(windowStart(7, 0, 7, 9)).toBe(1);
    expect(windowStart(8, 1, 7, 9)).toBe(2);
    expect(windowStart(0, 2, 7, 9)).toBe(0);
  });

  it('never scrolls when everything fits', () => {
    expect(windowStart(4, 0, 7, 5)).toBe(0);
  });
});
