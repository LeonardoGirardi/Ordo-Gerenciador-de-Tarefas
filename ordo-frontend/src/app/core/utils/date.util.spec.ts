import { formatIsoDate, fromIsoDate, isSameDay, toIsoDate } from './date.util';

describe('date utils', () => {
  it('formats a local date without shifting the day', () => {
    // 23:30 local time: toISOString() would roll this over to the next day in
    // any timezone east of UTC, and back a day west of it.
    expect(toIsoDate(new Date(2026, 2, 15, 23, 30))).toBe('2026-03-15');
    expect(toIsoDate(new Date(2026, 0, 1, 0, 10))).toBe('2026-01-01');
  });

  it('parses an ISO date as local midnight', () => {
    const parsed = fromIsoDate('2026-03-15');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(2);
    expect(parsed.getDate()).toBe(15);
  });

  it('round-trips through both helpers', () => {
    expect(toIsoDate(fromIsoDate('2026-12-31'))).toBe('2026-12-31');
  });

  it('formats for a Brazilian locale', () => {
    expect(formatIsoDate('2026-03-15', { day: '2-digit', month: '2-digit', year: 'numeric' })).toBe(
      '15/03/2026',
    );
  });

  it('compares calendar days, ignoring the time', () => {
    expect(isSameDay(new Date(2026, 2, 15, 1), new Date(2026, 2, 15, 23))).toBeTrue();
    expect(isSameDay(new Date(2026, 2, 15), new Date(2026, 2, 16))).toBeFalse();
  });
});
