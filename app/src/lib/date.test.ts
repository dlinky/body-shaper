import { describe, expect, it } from '@jest/globals';

import { addDays, formatDateLabel, formatMonthDay, fromDateKey, toDateKey, todayKey } from './date';

describe('date', () => {
  it('기기 시간대 기준 yyyy-MM-dd (새벽에도 UTC로 밀리지 않음)', () => {
    expect(toDateKey(new Date(2026, 11, 22, 0, 30))).toBe('2026-12-22');
    expect(todayKey(new Date(2026, 0, 5, 3, 0))).toBe('2026-01-05');
  });

  it('fromDateKey와 toDateKey는 서로 되돌린다', () => {
    expect(toDateKey(fromDateKey('2026-02-28'))).toBe('2026-02-28');
  });

  it('하루씩 이동 (월, 연도 경계)', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('날짜 표시', () => {
    const now = new Date(2026, 11, 22);
    expect(formatDateLabel('2026-12-22', now)).toBe('12월 22일 (화)');
    expect(formatDateLabel('2025-12-22', now)).toBe('2025년 12월 22일 (월)');
    expect(formatMonthDay('2026-01-05')).toBe('1월 5일');
  });
});
