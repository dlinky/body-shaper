import { describe, expect, it } from '@jest/globals';

import type { WorkoutAction, WorkoutExercise } from '@/api/workout';

import { resultGroups, resultLabel, resultSubtitle } from './result';

const ex = (id: number, type: 'W' | 'L', counts: number[], over: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  exercise_id: id,
  name: `종목${id}`,
  weight_type: type,
  unilateral: false,
  status: 'DONE',
  weight: type === 'W' ? 8.5 : 2.5,
  stage: 1,
  min_count: 8,
  target_count: 12,
  set_count: 3,
  sets: counts.map((count, i) => ({ set_no: i + 1, count })),
  ...over,
});

const done = (over: Partial<WorkoutAction>): WorkoutAction => ({
  action: 'STAGE2_ENTER',
  weight_type: 'W',
  exercise_id: 1,
  detail: '1→2단계',
  available: false,
  reason: null,
  done: true,
  ...over,
});

describe('resultGroups', () => {
  it('그룹별로 나누고 건너뛴 종목은 뺀다', () => {
    const groups = resultGroups({
      exercises: [ex(1, 'W', [12]), ex(2, 'W', [], { status: 'SKIPPED' }), ex(4, 'L', [15])],
      actions: [],
    });
    expect(groups.map((g) => [g.weightType, g.weight, g.exercises.map((e) => e.exercise_id)])).toEqual([
      ['W', '8.5', [1]],
      ['L', '2.5', [4]],
    ]);
  });
  it('종목을 다 건너뛴 그룹은 없다', () => {
    expect(resultGroups({ exercises: [ex(4, 'L', [], { status: 'SKIPPED' })], actions: [] })).toEqual([]);
  });
  it('누른 무게 버튼의 결과', () => {
    const groups = resultGroups({
      exercises: [ex(1, 'W', [12]), ex(4, 'L', [10])],
      actions: [
        done({ action: 'WEIGHT_UP', exercise_id: null, detail: '8.5→9.5' }),
        done({ action: 'WEIGHT_DOWN', weight_type: 'L', exercise_id: null, detail: '2.5→2', done: false }),
      ],
    });
    expect(groups[0].change).toEqual({ to: '9.5', up: true });
    expect(groups[1].change).toBeNull();
  });
});

describe('resultSubtitle', () => {
  it('목표 × 세트 - 단계', () => {
    expect(resultSubtitle({ target_count: 12, set_count: 3, stage: 1 })).toBe('12회 × 3세트 - 1단계');
  });
});

describe('resultLabel', () => {
  const e = ex(1, 'W', [12, 12, 12]);
  it('누른 승급', () => {
    expect(resultLabel(e, [done({})])).toEqual({ text: '2단계 승급', tone: 'success' });
    expect(resultLabel(e, [done({ action: 'EXTRA_COUNT', detail: '목표 12→13' })])).toEqual({
      text: '횟수 증량',
      tone: 'success',
    });
  });
  it('누르지 않은 승급은 유지', () => {
    expect(resultLabel(e, [done({ done: false, available: true })])).toEqual({ text: '유지', tone: 'warning' });
  });
  it('최소횟수 미달', () => {
    expect(resultLabel(ex(1, 'W', [12, 7, 12]), [])).toEqual({ text: '최소횟수 미달', tone: 'danger' });
  });
});
