import type { BodyRecord } from '@/api/body';
import type { Goal, GoalKey } from '@/api/goal';

import { pointsOf, type Point } from './chart';

/** 그 항목을 마지막으로 잰 날의 값 */
export function latestPoint(records: BodyRecord[], key: GoalKey): Point | null {
  const points = pointsOf(records, key);
  return points[points.length - 1] ?? null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Progress =
  /** 시작과 목표가 같음: 막대 대신 유지 목표와 차이 */
  | { kind: 'maintain'; goal: number; current: number | null; diff: number | null }
  | {
      kind: 'bar';
      init: number;
      goal: number;
      current: number | null;
      /** (시작 − 최근) ÷ (시작 − 목표). 0 미만은 0. 목표를 넘으면 1보다 크다 */
      ratio: number | null;
      /** 막대의 끝(도전) 비율. 1 이상 */
      scaleMax: number;
      /** 최소 눈금 비율 (최소가 없으면 null) */
      minAt: number | null;
    };

/** 목표 대비 진행. 시작이나 목표가 없으면 null(보여주지 않음) */
export function progressOf(goals: Goal[], key: GoalKey, current: number | null): Progress | null {
  const get = (type: Goal['type']) => {
    const v = goals.find((g) => g.type === type)?.[key];
    return v === null || v === undefined ? null : Number(v);
  };
  const init = get('init');
  const goal = get('goal');
  if (init === null || goal === null) return null;
  if (init === goal) {
    return { kind: 'maintain', goal, current, diff: current === null ? null : round2(current - goal) };
  }
  // 줄어야 하는 항목이든 늘어야 하는 항목이든 시작→목표 방향으로 같은 식이 된다
  const at = (v: number) => (init - v) / (init - goal);
  const min = get('min');
  const challenge = get('challenge');
  return {
    kind: 'bar',
    init,
    goal,
    current,
    ratio: current === null ? null : Math.max(0, at(current)),
    scaleMax: Math.max(1, challenge === null ? 1 : at(challenge)),
    minAt: min === null ? null : at(min),
  };
}

/** 표시용 숫자: 불필요한 0을 빼고 소수 둘째 자리까지 */
export function formatValue(n: number): string {
  return String(round2(n));
}

/** "+0.5", "−0.5", "0" */
export function formatDiff(n: number): string {
  if (n === 0) return '0';
  return n > 0 ? `+${formatValue(n)}` : `−${formatValue(-n)}`;
}
