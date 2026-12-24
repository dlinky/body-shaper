import type { BodyRecord } from '@/api/body';
import type { Goal, GoalKey, GoalType } from '@/api/goal';
import { addDays, daysBetween, type DateKey } from '@/lib/date';

/** 차트와 진행도에 쓰는 항목 (목표치가 있는 항목, 화면 순서) */
export const chartKeys: GoalKey[] = ['weight', 'fat', 'muscle', 'belly', 'chest', 'shoulder', 'vfl'];

export type Period = '2w' | '1m' | '3m' | 'all';

export const periods: { key: Period; label: string; days: number | null }[] = [
  { key: '2w', label: '2주', days: 14 },
  { key: '1m', label: '1달', days: 30 },
  { key: '3m', label: '3달', days: 90 },
  { key: 'all', label: '전체', days: null },
];

export type Point = { date: DateKey; value: number };

/** 값이 있는 날만 날짜순으로. from이 있으면 그날부터 */
export function pointsOf(records: BodyRecord[], key: GoalKey, from: DateKey | null = null): Point[] {
  return records
    .filter((r) => r[key] !== null && (from === null || r.reg_dt >= from))
    .map((r) => ({ date: r.reg_dt, value: Number(r[key]) }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 가로축 범위. 기간이 정해져 있으면 오늘까지 그 일수, 전체면 첫 기록부터 오늘까지 */
export function xRange(period: Period, today: DateKey, all: Point[]): { start: DateKey; end: DateKey } {
  const days = periods.find((p) => p.key === period)?.days ?? null;
  if (days !== null) return { start: addDays(today, -(days - 1)), end: today };
  return { start: all[0]?.date ?? today, end: today };
}

export type GoalLine = { value: number; label: string };

const LINE_LABELS: [GoalType, string][] = [
  ['min', '최소'],
  ['goal', '목표'],
  ['challenge', '도전'],
];

/** 목표선 3개(최소/목표/도전). 값이 같은 선은 하나로 합치고 이름은 목표 > 최소 > 도전 순으로 하나만 쓴다 */
export function goalLines(goals: Goal[], key: GoalKey): GoalLine[] {
  const lines: (GoalLine & { rank: number })[] = [];
  const rank: Record<string, number> = { goal: 0, min: 1, challenge: 2 };
  for (const [type, label] of LINE_LABELS) {
    const v = goals.find((g) => g.type === type)?.[key];
    if (v === null || v === undefined) continue;
    const value = Number(v);
    const same = lines.find((l) => l.value === value);
    if (!same) lines.push({ value, label, rank: rank[type] });
    else if (rank[type] < same.rank) Object.assign(same, { label, rank: rank[type] });
  }
  return lines.map(({ value, label }) => ({ value, label }));
}

/** 세로축 범위: 값과 목표선이 모두 들어가는 정수 범위 */
export function yRange(values: number[]): { min: number; max: number } {
  if (values.length === 0) return { min: 0, max: 1 };
  let min = Math.floor(Math.min(...values));
  let max = Math.ceil(Math.max(...values));
  if (min === max) {
    min -= 1;
    max += 1;
  }
  return { min, max };
}

export type Box = { left: number; top: number; width: number; height: number };

/** 날짜를 x 좌표로. 시작과 끝이 같으면 가운데 */
export function scaleX(date: DateKey, start: DateKey, end: DateKey, box: Box): number {
  const span = daysBetween(start, end);
  if (span <= 0) return box.left + box.width / 2;
  return box.left + (daysBetween(start, date) / span) * box.width;
}

/** 값을 y 좌표로 (위가 큰 값) */
export function scaleY(value: number, range: { min: number; max: number }, box: Box): number {
  return box.top + ((range.max - value) / (range.max - range.min)) * box.height;
}

/**
 * 이름표가 겹치지 않게 y를 벌린다. 붙어 있는 이름표 묶음은 원래 위치들의 가운데에 오도록 함께 옮긴다.
 * 입력 순서대로 돌려준다.
 */
export function spreadLabels(ys: number[], gap: number): number[] {
  const order = ys.map((y, i) => ({ y, orig: y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) {
    if (order[k].y - order[k - 1].y < gap) order[k].y = order[k - 1].y + gap;
  }
  let first = 0;
  for (let k = 1; k <= order.length; k++) {
    if (k < order.length && order[k].y - order[k - 1].y <= gap) continue;
    const group = order.slice(first, k);
    const shift = group.reduce((sum, o) => sum + (o.y - o.orig), 0) / group.length;
    for (const o of group) o.y -= shift;
    first = k;
  }
  const out = [...ys];
  for (const { y, i } of order) out[i] = y;
  return out;
}
