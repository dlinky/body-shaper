import type { WorkoutAction, WorkoutDay, WorkoutExercise } from '@/api/workout';

import { subjectParticle } from './logic';

/** 무게 버튼은 그룹 전체, 나머지는 종목 하나에 대한 버튼이다 */
export function isGroupAction(a: Pick<WorkoutAction, 'action'>): boolean {
  return a.action === 'WEIGHT_UP' || a.action === 'WEIGHT_DOWN';
}

/** 같은 대상의 같은 버튼인지 비교하는 키 ("WEIGHT_UP:W", "STAGE2_ENTER:1") */
export function actionKey(a: WorkoutAction): string {
  return `${a.action}:${isGroupAction(a) ? a.weight_type : a.exercise_id}`;
}

function pending(a: WorkoutAction): boolean {
  return a.available && !a.done;
}

/**
 * 새로 생긴 실행 가능한 버튼. 이전 화면에서 이미 실행 가능했던 버튼은 한 번 물었으므로 다시 묻지 않는다.
 * 이전 화면을 모르면(다른 날짜를 마친 경우) 실행 가능한 버튼을 모두 묻는다.
 */
export function newActions(prev: WorkoutAction[] | undefined, next: WorkoutAction[]): WorkoutAction[] {
  const asked = new Set((prev ?? []).filter(pending).map(actionKey));
  return next.filter((a) => pending(a) && !asked.has(actionKey(a)));
}

/** 이 종목 페이지에 보일 버튼: 그 종목의 단계/횟수 버튼과 그 그룹의 무게 버튼 */
export function actionsFor(ex: Pick<WorkoutExercise, 'exercise_id' | 'weight_type'>, actions: WorkoutAction[]) {
  return actions.filter((a) => (isGroupAction(a) ? a.weight_type === ex.weight_type : a.exercise_id === ex.exercise_id));
}

/** "8.5→9.5" → ["8.5", "9.5"], "목표 12→13" → ["12", "13"], "1→2단계" → ["1", "2"] */
function fromTo(detail: string): [string, string] {
  const [from, to] = detail.split('→');
  return [from.replace(/[^0-9.]/g, ''), (to ?? '').replace(/[^0-9.]/g, '')];
}

type DayLike = Pick<WorkoutDay, 'exercises'>;

function nameOf(day: DayLike, exerciseId: number | null): string {
  return day.exercises.find((e) => e.exercise_id === exerciseId)?.name ?? '';
}

function groupOf(day: DayLike, a: WorkoutAction): WorkoutExercise[] {
  return day.exercises.filter((e) => e.weight_type === a.weight_type);
}

const TITLE: Record<WorkoutAction['action'], string> = {
  STAGE2_ENTER: '2단계 진입',
  EXTRA_COUNT: '횟수 증량',
  WEIGHT_UP: '무게 증량',
  WEIGHT_DOWN: '무게 감량',
};

/** 확인창 제목(짧게), 본문, "예" 버튼 이름. 안드로이드는 제목을 두 줄에서 자르므로 긴 문구는 본문에 둔다 */
export function actionPrompt(a: WorkoutAction, day: DayLike): { title: string; message: string; yes: string } {
  return { title: TITLE[a.action], ...promptBody(a, day) };
}

function promptBody(a: WorkoutAction, day: DayLike): { message: string; yes: string } {
  const [from, to] = fromTo(a.detail);
  const name = nameOf(day, a.exercise_id);
  const group = groupOf(day, a);
  const names = group.map((e) => e.name).join(', ');
  const reset = group.length > 1 ? `${group.length}종목 모두 1단계로 돌아갑니다.` : '1단계로 돌아갑니다.';
  switch (a.action) {
    case 'STAGE2_ENTER':
      return { message: `${name} 목표를 모두 채웠습니다. 다음 운동부터 2단계로 올릴까요?`, yes: '2단계로' };
    case 'EXTRA_COUNT':
      return {
        message: `${name} 2단계 목표를 채웠습니다. 다음 운동부터 목표를 ${from}→${to}회로 늘릴까요?`,
        yes: '늘리기',
      };
    case 'WEIGHT_UP': {
      const who = group.length > 1 ? `${names} 모두` : names;
      return {
        message: `${who} 2단계 목표를 채웠습니다. 다음 운동부터 무게를 ${from}→${to}kg으로 올릴까요? ${reset}`,
        yes: '올리기',
      };
    }
    case 'WEIGHT_DOWN': {
      const under = group
        .filter((e) => e.status === 'DONE' && e.sets.some((s) => s.count < e.min_count))
        .map((e) => e.name)
        .join(', ');
      const subject = under ? `${under}${subjectParticle(under)} 최소 횟수를 못 채웠습니다. ` : '';
      const target = group.length > 1 ? `${a.weight_type} 그룹(${names})` : names;
      return {
        message: `${subject}다음 운동부터 ${target} 무게를 ${from}→${to}kg으로 내릴까요? ${reset}`,
        yes: '내리기',
      };
    }
  }
}

/** 종목 페이지의 버튼 줄: 누를 수 있는 버튼, 이미 누름, 단계표 끝 */
export type ActionLine = { kind: 'button' | 'done' | 'blocked'; text: string };

export function actionLine(a: WorkoutAction): ActionLine {
  const [, to] = fromTo(a.detail);
  if (a.done) {
    const text =
      a.action === 'STAGE2_ENTER'
        ? '다음 운동부터 2단계'
        : a.action === 'EXTRA_COUNT'
          ? `다음 운동부터 목표 ${to}회`
          : `다음 운동부터 ${to}kg`;
    return { kind: 'done', text };
  }
  if (!a.available) {
    const text =
      a.action === 'WEIGHT_UP'
        ? '최대 무게라 올릴 수 없습니다'
        : a.action === 'WEIGHT_DOWN'
          ? '최소 무게라 내릴 수 없습니다'
          : (a.reason ?? '실행할 수 없습니다');
    return { kind: 'blocked', text };
  }
  const text =
    a.action === 'STAGE2_ENTER'
      ? '2단계로 올리기'
      : a.action === 'EXTRA_COUNT'
        ? `목표 ${to}회로 늘리기`
        : a.action === 'WEIGHT_UP'
          ? `무게 ${to}kg으로 올리기`
          : `무게 ${to}kg으로 내리기`;
  return { kind: 'button', text };
}
