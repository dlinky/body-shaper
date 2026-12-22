import { describe, expect, it } from '@jest/globals';

import type { ExerciseStatus } from '@/api/workout';

import {
  clampRest,
  exerciseSummary,
  finishConfirmMessage,
  formatSeconds,
  initialIndex,
  nextOpenIndex,
  nextSetNo,
  openNames,
  remainingSeconds,
  setTone,
  skipWithSetsMessage,
  subjectParticle,
} from './logic';

const st = (...statuses: ExerciseStatus[]) => statuses.map((status, i) => ({ status, name: `종목${i}` }));

describe('setTone', () => {
  const ex = { min_count: 8, target_count: 12 };
  it('목표 이상 / 목표 미만 / 최소 미만', () => {
    expect(setTone(12, ex)).toBe('good');
    expect(setTone(13, ex)).toBe('good');
    expect(setTone(11, ex)).toBe('short');
    expect(setTone(8, ex)).toBe('short');
    expect(setTone(7, ex)).toBe('under');
  });
});

describe('nextSetNo', () => {
  it('다음 번호, 다 했으면 null', () => {
    expect(nextSetNo({ sets: [], set_count: 3 })).toBe(1);
    expect(nextSetNo({ sets: [{ set_no: 1, count: 12 }], set_count: 3 })).toBe(2);
    expect(nextSetNo({ sets: [{ set_no: 1, count: 15 }, { set_no: 2, count: 15 }], set_count: 2 })).toBeNull();
  });
});

describe('nextOpenIndex', () => {
  it('뒤로 가며 찾고, 끝나면 처음부터', () => {
    expect(nextOpenIndex(st('DONE', 'NOT_STARTED', 'NOT_STARTED', 'NOT_STARTED'), 0)).toBe(1);
    expect(nextOpenIndex(st('NOT_STARTED', 'DONE', 'SKIPPED', 'DONE'), 3)).toBe(0);
    expect(nextOpenIndex(st('DONE', 'IN_PROGRESS', 'SKIPPED', 'DONE'), 3)).toBe(1);
  });

  it('다 끝났으면 null', () => {
    expect(nextOpenIndex(st('DONE', 'SKIPPED', 'DONE', 'DONE'), 0)).toBeNull();
  });
});

describe('initialIndex', () => {
  it('진행 중 → 첫 미완료 → 0', () => {
    expect(initialIndex(st('DONE', 'NOT_STARTED', 'IN_PROGRESS', 'NOT_STARTED'))).toBe(2);
    expect(initialIndex(st('DONE', 'SKIPPED', 'NOT_STARTED', 'NOT_STARTED'))).toBe(2);
    expect(initialIndex(st('DONE', 'DONE', 'DONE', 'DONE'))).toBe(0);
  });
});

describe('확인 문구', () => {
  it('받침에 따라 이/가', () => {
    expect(subjectParticle('레터럴 레이즈')).toBe('가');
    expect(subjectParticle('인클라인 프레스')).toBe('가');
    expect(subjectParticle('덤벨 컬')).toBe('이');
  });

  it('남은 종목으로 마치기 확인', () => {
    const names = openNames([
      { status: 'DONE', name: '인클라인 프레스' },
      { status: 'NOT_STARTED', name: '덤벨 슈러그' },
      { status: 'IN_PROGRESS', name: '레터럴 레이즈' },
    ]);
    expect(finishConfirmMessage(names)).toBe('덤벨 슈러그, 레터럴 레이즈가 남았습니다. 넘어가고 운동을 마칠까요?');
  });

  it('세트가 있는데 건너뛰기', () => {
    expect(skipWithSetsMessage(2)).toBe('저장한 세트가 2개 있습니다. 여기까지 하고 넘어갈까요?');
  });
});

describe('exerciseSummary', () => {
  it('무게는 끝자리 0을 빼고 보여준다', () => {
    expect(exerciseSummary({ weight: 8.5, stage: 1, target_count: 12, set_count: 3 })).toBe(
      '8.5kg · 1단계 · 목표 12회 · 3세트',
    );
    expect(exerciseSummary({ weight: 7.0, stage: 2, target_count: 13, set_count: 3 })).toBe(
      '7kg · 2단계 · 목표 13회 · 3세트',
    );
  });
});

describe('휴식 시간', () => {
  it('기본 휴식 시간은 30초~5분, 15초 단위', () => {
    expect(clampRest(90)).toBe(90);
    expect(clampRest(10)).toBe(30);
    expect(clampRest(400)).toBe(300);
    expect(clampRest(100)).toBe(105);
    expect(clampRest(NaN)).toBe(90);
  });

  it('남은 시간은 올림, 0 아래로 내려가지 않음', () => {
    expect(remainingSeconds(10_000, 0)).toBe(10);
    expect(remainingSeconds(10_000, 9_001)).toBe(1);
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });

  it('분:초', () => {
    expect(formatSeconds(90)).toBe('1:30');
    expect(formatSeconds(72)).toBe('1:12');
    expect(formatSeconds(5)).toBe('0:05');
  });
});
