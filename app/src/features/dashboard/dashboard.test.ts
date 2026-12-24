import { describe, expect, it } from '@jest/globals';

import type { BodyRecord } from '@/api/body';
import type { Goal } from '@/api/goal';

import { goalLines, pointsOf, scaleX, scaleY, spreadLabels, xRange, yRange } from './chart';
import { formatDiff, latestPoint, progressOf } from './progress';
import { filledCount, workoutToday } from './today';

const empty: Omit<BodyRecord, 'reg_dt'> = {
  wakeup: null,
  weight: null,
  fat: null,
  muscle: null,
  belly: null,
  chest: null,
  shoulder: null,
  vfl: null,
  protein: null,
  aerobic: null,
  snack: null,
  sleep: null,
};
const rec = (date: string, over: Partial<BodyRecord> = {}): BodyRecord => ({ ...empty, reg_dt: date, ...over });

/** 시드 목표치 (docs/data-spec.md) */
const goals: Goal[] = [
  { type: 'init', weight: 87.4, fat: 21.3, muscle: 37.7, belly: 98, chest: 97, shoulder: 118, vfl: 8.6 },
  { type: 'min', weight: 85.5, fat: 19.7, muscle: 37.7, belly: 95, chest: 97, shoulder: 118, vfl: 8.6 },
  { type: 'goal', weight: 84.5, fat: 18.2, muscle: 38.0, belly: 93, chest: 97, shoulder: 119, vfl: 8.0 },
  { type: 'challenge', weight: 83.5, fat: 17.1, muscle: 38.5, belly: 91, chest: 97, shoulder: 120, vfl: 7.0 },
];

describe('오늘 할 일', () => {
  it('아침/저녁 카드 항목 중 채운 수를 센다', () => {
    const r = rec('2026-12-24', { wakeup: '07:00', weight: 86, aerobic: false });
    expect(filledCount(r, '아침')).toEqual({ filled: 2, total: 8, complete: false });
    // false도 입력한 값이다
    expect(filledCount(r, '저녁')).toEqual({ filled: 1, total: 4, complete: false });
    expect(filledCount(null, '아침')).toEqual({ filled: 0, total: 8, complete: false });
  });

  it('다 채우면 complete', () => {
    const r = rec('2026-12-24', { protein: 120, aerobic: true, snack: false, sleep: '23:30' });
    expect(filledCount(r, '저녁').complete).toBe(true);
  });

  it('운동: 오늘 마침 / 진행 중 / N일 전 / 기록 없음', () => {
    expect(workoutToday({ reg_dt: '2026-12-24', finished_at: '2026-12-24T21:00:00' }, '2026-12-24')).toEqual({
      text: '마침',
      done: true,
    });
    expect(workoutToday({ reg_dt: '2026-12-24', finished_at: null }, '2026-12-24').text).toBe('진행 중');
    expect(workoutToday({ reg_dt: '2026-12-22', finished_at: null }, '2026-12-24').text).toBe('마지막 운동 2일 전');
    expect(workoutToday({ reg_dt: '2026-11-30', finished_at: 'x' }, '2026-12-01').text).toBe('마지막 운동 1일 전');
    expect(workoutToday(null, '2026-12-24').text).toBe('기록 없음');
  });
});

describe('차트', () => {
  const records = [
    rec('2026-12-20', { weight: 86.4 }),
    rec('2026-11-01', { weight: 87.4 }),
    rec('2026-12-21', { fat: 20 }),
    rec('2026-12-22', { weight: 86.1 }),
  ];

  it('값이 있는 날만 날짜순으로, 기간 시작부터', () => {
    expect(pointsOf(records, 'weight')).toEqual([
      { date: '2026-11-01', value: 87.4 },
      { date: '2026-12-20', value: 86.4 },
      { date: '2026-12-22', value: 86.1 },
    ]);
    expect(pointsOf(records, 'weight', '2026-12-21')).toEqual([{ date: '2026-12-22', value: 86.1 }]);
    expect(pointsOf(records, 'belly')).toEqual([]);
  });

  it('가로축: 2주는 오늘 포함 14일, 전체는 첫 기록부터', () => {
    const all = pointsOf(records, 'weight');
    expect(xRange('2w', '2026-12-24', all)).toEqual({ start: '2026-12-11', end: '2026-12-24' });
    expect(xRange('1m', '2026-12-24', all)).toEqual({ start: '2026-11-25', end: '2026-12-24' });
    expect(xRange('all', '2026-12-24', all)).toEqual({ start: '2026-11-01', end: '2026-12-24' });
    expect(xRange('all', '2026-12-24', [])).toEqual({ start: '2026-12-24', end: '2026-12-24' });
  });

  it('목표선 3개, 값이 같으면 하나로 합친다', () => {
    expect(goalLines(goals, 'weight')).toEqual([
      { value: 85.5, label: '최소' },
      { value: 84.5, label: '목표' },
      { value: 83.5, label: '도전' },
    ]);
    expect(goalLines(goals, 'chest')).toEqual([{ value: 97, label: '목표' }]);
    expect(goalLines(goals, 'shoulder')).toEqual([
      { value: 118, label: '최소' },
      { value: 119, label: '목표' },
      { value: 120, label: '도전' },
    ]);
  });

  it('세로축은 값과 목표선을 모두 담는 정수 범위', () => {
    expect(yRange([86.4, 86.1, 85.5, 84.5, 83.5])).toEqual({ min: 83, max: 87 });
    expect(yRange([97])).toEqual({ min: 96, max: 98 });
  });

  it('좌표 계산', () => {
    const box = { left: 10, top: 0, width: 100, height: 50 };
    expect(scaleX('2026-12-01', '2026-12-01', '2026-12-11', box)).toBe(10);
    expect(scaleX('2026-12-06', '2026-12-01', '2026-12-11', box)).toBe(60);
    expect(scaleX('2026-12-01', '2026-12-01', '2026-12-01', box)).toBe(60);
    expect(scaleY(87, { min: 83, max: 87 }, box)).toBe(0);
    expect(scaleY(83, { min: 83, max: 87 }, box)).toBe(50);
  });

  it('이름표는 겹치지 않게 벌리고, 묶음은 원래 위치의 가운데에 둔다', () => {
    // 10, 15, 20 → 10, 26, 42 로 벌린 뒤 평균 이동(11)만큼 올린다
    expect(spreadLabels([20, 10, 15], 16)).toEqual([31, -1, 15]);
    expect(spreadLabels([0, 100], 16)).toEqual([0, 100]);
    expect(spreadLabels([0, 5, 100], 16)).toEqual([-5.5, 10.5, 100]);
  });
});

describe('목표 진행', () => {
  it('최근 값은 마지막으로 잰 날의 값', () => {
    const records = [rec('2026-12-20', { weight: 86 }), rec('2026-12-22', { fat: 20 })];
    expect(latestPoint(records, 'weight')).toEqual({ date: '2026-12-20', value: 86 });
    expect(latestPoint(records, 'belly')).toBeNull();
  });

  it('줄어야 하는 항목: 시작 87.4 → 목표 84.5', () => {
    const p = progressOf(goals, 'weight', 85.95);
    expect(p?.kind).toBe('bar');
    if (p?.kind !== 'bar') return;
    expect(p.ratio).toBeCloseTo(0.5);
    expect(p.minAt).toBeCloseTo(1.9 / 2.9);
    expect(p.scaleMax).toBeCloseTo(3.9 / 2.9);
  });

  it('늘어야 하는 항목: 골격근량 37.7 → 38', () => {
    const p = progressOf(goals, 'muscle', 37.85);
    if (p?.kind !== 'bar') throw new Error('bar');
    expect(p.ratio).toBeCloseTo(0.5);
    expect(p.minAt).toBeCloseTo(0);
    expect(p.scaleMax).toBeCloseTo(8 / 3);
  });

  it('반대로 가면 0%, 목표를 넘으면 100% 넘게', () => {
    const worse = progressOf(goals, 'weight', 88);
    const over = progressOf(goals, 'weight', 84);
    if (worse?.kind !== 'bar' || over?.kind !== 'bar') throw new Error('bar');
    expect(worse.ratio).toBe(0);
    expect(over.ratio).toBeGreaterThan(1);
  });

  it('시작과 목표가 같으면 유지 목표', () => {
    expect(progressOf(goals, 'chest', 96.5)).toEqual({ kind: 'maintain', goal: 97, current: 96.5, diff: -0.5 });
    expect(progressOf(goals, 'chest', null)).toEqual({ kind: 'maintain', goal: 97, current: null, diff: null });
  });

  it('기록이 없으면 진행률 null, 목표치가 없으면 null', () => {
    const p = progressOf(goals, 'belly', null);
    expect(p?.kind === 'bar' && p.ratio).toBeNull();
    const noGoal = goals.map((g) => ({ ...g, vfl: null }));
    expect(progressOf(noGoal, 'vfl', 8)).toBeNull();
  });

  it('차이 표시', () => {
    expect(formatDiff(-0.5)).toBe('−0.5');
    expect(formatDiff(1.25)).toBe('+1.25');
    expect(formatDiff(0)).toBe('0');
  });
});
