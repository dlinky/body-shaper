import type { WeightType, WorkoutAction, WorkoutDay, WorkoutExercise } from '@/api/workout';

import { formatWeight } from './logic';

/** 마친 날 화면의 무게 그룹: 그룹 무게(그날 기록), 누른 무게 버튼의 결과, 건너뛰지 않은 종목 */
export type ResultGroup = {
  weightType: WeightType;
  weight: string;
  /** 무게 증량/감량을 눌렀으면 바뀐 무게 */
  change: { to: string; up: boolean } | null;
  exercises: WorkoutExercise[];
};

export function resultGroups(day: Pick<WorkoutDay, 'exercises' | 'actions'>): ResultGroup[] {
  const groups: ResultGroup[] = [];
  for (const ex of day.exercises) {
    if (ex.status === 'SKIPPED') continue;
    let group = groups.find((g) => g.weightType === ex.weight_type);
    if (!group) {
      const pressed = day.actions.find(
        (a) => a.done && a.weight_type === ex.weight_type && (a.action === 'WEIGHT_UP' || a.action === 'WEIGHT_DOWN'),
      );
      const to = pressed?.detail.split('→')[1];
      group = {
        weightType: ex.weight_type,
        weight: formatWeight(ex.weight),
        change: pressed && to ? { to, up: pressed.action === 'WEIGHT_UP' } : null,
        exercises: [],
      };
      groups.push(group);
    }
    group.exercises.push(ex);
  }
  return groups;
}

/** "12회 × 3세트 - 1단계" */
export function resultSubtitle(ex: Pick<WorkoutExercise, 'target_count' | 'set_count' | 'stage'>): string {
  return `${ex.target_count}회 × ${ex.set_count}세트 - ${ex.stage}단계`;
}

export type ResultLabel = { text: string; tone: 'success' | 'warning' | 'danger' };

/** 다음 운동에 대한 종목 결과. 누르지 않은 승급은 "유지"다 */
export function resultLabel(
  ex: Pick<WorkoutExercise, 'exercise_id' | 'min_count' | 'sets'>,
  actions: WorkoutAction[],
): ResultLabel {
  const pressed = (action: WorkoutAction['action']) =>
    actions.some((a) => a.done && a.action === action && a.exercise_id === ex.exercise_id);
  if (pressed('STAGE2_ENTER')) return { text: '2단계 승급', tone: 'success' };
  if (pressed('EXTRA_COUNT')) return { text: '횟수 증량', tone: 'success' };
  if (ex.sets.some((s) => s.count < ex.min_count)) return { text: '최소횟수 미달', tone: 'danger' };
  return { text: '유지', tone: 'warning' };
}
