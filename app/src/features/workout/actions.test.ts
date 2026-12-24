import { describe, expect, it } from '@jest/globals';

import type { WorkoutAction, WorkoutExercise } from '@/api/workout';

import { actionLine, actionPrompt, actionsFor, newActions } from './actions';

const act = (over: Partial<WorkoutAction>): WorkoutAction => ({
  action: 'STAGE2_ENTER',
  weight_type: 'W',
  exercise_id: 1,
  detail: '1→2단계',
  available: true,
  reason: null,
  done: false,
  ...over,
});

const ex = (id: number, name: string, type: 'W' | 'L', counts: number[], min = 8): WorkoutExercise => ({
  exercise_id: id,
  name,
  weight_type: type,
  unilateral: false,
  status: 'DONE',
  weight: 8.5,
  stage: 1,
  min_count: min,
  target_count: 12,
  set_count: 3,
  sets: counts.map((count, i) => ({ set_no: i + 1, count })),
});

const day = {
  exercises: [
    ex(1, '인클라인 프레스', 'W', [12, 12, 12]),
    ex(2, '원암 덤벨 로우', 'W', [12, 9, 12], 10),
    ex(3, '덤벨 슈러그', 'W', [15, 15], 15),
    ex(4, '레터럴 레이즈', 'L', [15, 15, 15], 12),
  ],
};

const up = act({ action: 'WEIGHT_UP', exercise_id: null, detail: '8.5→9.5' });
const down = act({ action: 'WEIGHT_DOWN', exercise_id: null, detail: '8.5→7' });

describe('newActions', () => {
  it('이전에 없던 실행 가능한 버튼만', () => {
    const stage2 = act({});
    const extra = act({ action: 'EXTRA_COUNT', exercise_id: 2, detail: '목표 12→13' });
    expect(newActions([stage2], [stage2, extra])).toEqual([extra]);
  });
  it('누른 버튼, 실행할 수 없는 버튼은 묻지 않는다', () => {
    expect(newActions([], [act({ done: true }), act({ action: 'WEIGHT_UP', available: false })])).toEqual([]);
  });
  it('이전 화면을 모르면 실행 가능한 버튼을 모두', () => {
    expect(newActions(undefined, [up])).toEqual([up]);
  });
  it('같은 종목이라도 다른 버튼은 새 버튼', () => {
    const stage2 = act({});
    const extra = act({ action: 'EXTRA_COUNT', detail: '목표 12→13' });
    expect(newActions([stage2], [extra])).toEqual([extra]);
  });
});

describe('actionsFor', () => {
  it('종목 버튼은 그 종목에만, 무게 버튼은 그룹 전 종목에', () => {
    const list = [act({}), up];
    expect(actionsFor({ exercise_id: 1, weight_type: 'W' }, list)).toEqual(list);
    expect(actionsFor({ exercise_id: 2, weight_type: 'W' }, list)).toEqual([up]);
    expect(actionsFor({ exercise_id: 4, weight_type: 'L' }, list)).toEqual([]);
  });
});

describe('actionPrompt', () => {
  it('2단계 진입', () => {
    expect(actionPrompt(act({}), day).message).toBe(
      '인클라인 프레스 목표를 모두 채웠습니다. 다음 운동부터 2단계로 올릴까요?',
    );
  });
  it('횟수 증량', () => {
    expect(actionPrompt(act({ action: 'EXTRA_COUNT', detail: '목표 12→13' }), day).message).toBe(
      '인클라인 프레스 2단계 목표를 채웠습니다. 다음 운동부터 목표를 12→13회로 늘릴까요?',
    );
  });
  it('W 무게 증량', () => {
    expect(actionPrompt(up, day).message).toBe(
      '인클라인 프레스, 원암 덤벨 로우, 덤벨 슈러그 모두 2단계 목표를 채웠습니다. 다음 운동부터 무게를 8.5→9.5kg으로 올릴까요? 3종목 모두 1단계로 돌아갑니다.',
    );
  });
  it('L 무게 증량 (종목 하나)', () => {
    const l = act({ action: 'WEIGHT_UP', weight_type: 'L', exercise_id: null, detail: '2.5→4' });
    expect(actionPrompt(l, day).message).toBe(
      '레터럴 레이즈 2단계 목표를 채웠습니다. 다음 운동부터 무게를 2.5→4kg으로 올릴까요? 1단계로 돌아갑니다.',
    );
  });
  it('무게 감량은 min 미달 종목을 알려준다', () => {
    expect(actionPrompt(down, day).message).toBe(
      '원암 덤벨 로우가 최소 횟수를 못 채웠습니다. 다음 운동부터 W 그룹(인클라인 프레스, 원암 덤벨 로우, 덤벨 슈러그) 무게를 8.5→7kg으로 내릴까요? 3종목 모두 1단계로 돌아갑니다.',
    );
  });
});

describe('actionLine', () => {
  it('누를 수 있는 버튼', () => {
    expect(actionLine(act({}))).toEqual({ kind: 'button', text: '2단계로 올리기' });
    expect(actionLine(up)).toEqual({ kind: 'button', text: '무게 9.5kg으로 올리기' });
  });
  it('누른 버튼', () => {
    expect(actionLine(act({ action: 'EXTRA_COUNT', detail: '목표 12→13', done: true }))).toEqual({
      kind: 'done',
      text: '다음 운동부터 목표 13회',
    });
    expect(actionLine({ ...down, done: true, available: false })).toEqual({ kind: 'done', text: '다음 운동부터 7kg' });
  });
  it('단계표 끝', () => {
    expect(actionLine({ ...up, detail: '13.5kg', available: false, reason: '최대 무게' })).toEqual({
      kind: 'blocked',
      text: '최대 무게라 올릴 수 없습니다',
    });
  });
});
