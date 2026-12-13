import { describe, expect, it } from 'vitest';
import { formatDateISO, getFutureDates, isToday } from './dates';

describe('formatDateISO', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(formatDateISO(new Date(2026, 6, 13))).toBe('2026-07-13');
  });

  it('pads months and days with a leading zero', () => {
    expect(formatDateISO(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('getFutureDates', () => {
  it('returns the requested number of consecutive days starting today', () => {
    const dates = getFutureDates(4);
    const today = new Date();

    expect(dates).toHaveLength(4);
    expect(formatDateISO(dates[0])).toBe(formatDateISO(today));

    for (let i = 1; i < dates.length; i += 1) {
      const previous = dates[i - 1];
      const expected = new Date(previous);
      expected.setDate(previous.getDate() + 1);
      expect(formatDateISO(dates[i])).toBe(formatDateISO(expected));
    }
  });

  it('returns an empty list for zero days', () => {
    expect(getFutureDates(0)).toEqual([]);
  });
});

describe('isToday', () => {
  it('accepts the current date and time', () => {
    expect(isToday(new Date())).toBe(true);
  });

  it('rejects another day', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isToday(yesterday)).toBe(false);
  });
});
