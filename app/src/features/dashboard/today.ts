import type { BodyRecord } from '@/api/body';
import type { LatestWorkout } from '@/api/workout';
import { sections, type FieldKey } from '@/features/body/fields';
import { daysBetween, type DateKey } from '@/lib/date';

export type Filled = { filled: number; total: number; complete: boolean };

/** 체형기록 카드(아침/저녁) 항목 중 채운 수. 기록이 없으면 0 */
export function filledCount(record: BodyRecord | null, section: '아침' | '저녁'): Filled {
  const fields: FieldKey[] = sections.find((s) => s.title === section)?.fields ?? [];
  const filled = record ? fields.filter((f) => record[f] !== null).length : 0;
  return { filled, total: fields.length, complete: filled === fields.length };
}

export type WorkoutToday = { text: string; done: boolean };

/** 오늘 운동 줄: 마침 / 진행 중 / 마지막 운동 N일 전 / 기록 없음 */
export function workoutToday(latest: LatestWorkout | null, today: DateKey): WorkoutToday {
  if (!latest) return { text: '기록 없음', done: false };
  if (latest.reg_dt === today) {
    return latest.finished_at ? { text: '마침', done: true } : { text: '진행 중', done: false };
  }
  return { text: `마지막 운동 ${daysBetween(latest.reg_dt, today)}일 전`, done: false };
}
