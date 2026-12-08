import { describe, it, expect } from 'vitest';
import { formatDate, yearOf, monthDay } from '../src/lib/dates';

describe('dates render in Asia/Ho_Chi_Minh regardless of the machine zone', () => {
  const earlyMorning = new Date('2025-01-01T03:00:00+07:00'); // 2024-12-31T20:00Z
  it('keeps the local calendar day and year', () => {
    expect(formatDate(earlyMorning)).toBe('2025-01-01');
    expect(yearOf(earlyMorning)).toBe(2025);
    expect(monthDay(earlyMorning)).toBe('01-01');
  });
  it('treats a date-only front matter value (UTC midnight) as the same day', () => {
    expect(formatDate(new Date('2026-11-10'))).toBe('2026-11-10');
  });
});
