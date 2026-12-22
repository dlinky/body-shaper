/**
 * 운동기록 화면 계산. 화면 컴포넌트와 분리해서 테스트한다.
 * 규칙: docs/재개발/R6-운동기록-화면.md
 */
import type { ExerciseStatus, WorkoutExercise } from '@/api/workout';

export function isClosed(status: ExerciseStatus): boolean {
  return status === 'DONE' || status === 'SKIPPED';
}

/** 저장한 세트 횟수의 색: 목표 이상 / 목표 미만 / 최소 미만 */
export type SetTone = 'good' | 'short' | 'under';

export function setTone(count: number, ex: Pick<WorkoutExercise, 'min_count' | 'target_count'>): SetTone {
  if (count < ex.min_count) return 'under';
  if (count < ex.target_count) return 'short';
  return 'good';
}

/** 다음에 저장할 세트 번호. 세트를 다 했으면 null */
export function nextSetNo(ex: Pick<WorkoutExercise, 'sets' | 'set_count'>): number | null {
  const next = ex.sets.length + 1;
  return next > ex.set_count ? null : next;
}

/** from 다음부터 순서대로(끝나면 처음부터) 보아서 아직 안 끝난 종목의 위치. 없으면 null */
export function nextOpenIndex(exercises: Pick<WorkoutExercise, 'status'>[], from: number): number | null {
  const n = exercises.length;
  for (let i = 1; i <= n; i++) {
    const idx = (from + i) % n;
    if (!isClosed(exercises[idx].status)) return idx;
  }
  return null;
}

/** 처음 열 페이지: 진행 중인 종목, 없으면 순서상 첫 미완료 종목, 다 끝났으면 0 */
export function initialIndex(exercises: Pick<WorkoutExercise, 'status'>[]): number {
  const inProgress = exercises.findIndex((e) => e.status === 'IN_PROGRESS');
  if (inProgress >= 0) return inProgress;
  const open = exercises.findIndex((e) => !isClosed(e.status));
  return open >= 0 ? open : 0;
}

/** 아직 안 끝난 종목 이름 */
export function openNames(exercises: Pick<WorkoutExercise, 'status' | 'name'>[]): string[] {
  return exercises.filter((e) => !isClosed(e.status)).map((e) => e.name);
}

/** 받침이 있으면 true (한글 음절만 본다) */
function hasBatchim(word: string): boolean {
  const last = word.trim().charCodeAt(word.trim().length - 1);
  if (last < 0xac00 || last > 0xd7a3) return false;
  return (last - 0xac00) % 28 !== 0;
}

/** 이/가 */
export function subjectParticle(word: string): string {
  return hasBatchim(word) ? '이' : '가';
}

/** 남은 종목이 있을 때 '운동 마치기' 확인 문구 */
export function finishConfirmMessage(names: string[]): string {
  const list = names.join(', ');
  return `${list}${subjectParticle(list)} 남았습니다. 넘어가고 운동을 마칠까요?`;
}

/** 세트가 있는데 '건너뛰기'를 눌렀을 때 */
export function skipWithSetsMessage(setCount: number): string {
  return `저장한 세트가 ${setCount}개 있습니다. 여기까지 하고 넘어갈까요?`;
}

export const DONE_WITHOUT_SETS_MESSAGE = '저장한 세트가 없습니다. 이 종목을 건너뛸까요?';

/** "8.5kg · 1단계 · 목표 12회 · 3세트" */
export function exerciseSummary(
  ex: Pick<WorkoutExercise, 'weight' | 'stage' | 'target_count' | 'set_count'>,
): string {
  return `${formatWeight(ex.weight)}kg · ${ex.stage}단계 · 목표 ${ex.target_count}회 · ${ex.set_count}세트`;
}

/** 8.5 → "8.5", 7 → "7" */
export function formatWeight(weight: number): string {
  return String(Number(weight));
}

// ---- 휴식 시간 ----

export const REST_DEFAULT = 90;
export const REST_MIN = 30;
export const REST_MAX = 300;
export const REST_STEP = 15;

/** 기본 휴식 시간을 범위와 15초 단위에 맞춘다 */
export function clampRest(seconds: number): number {
  if (!Number.isFinite(seconds)) return REST_DEFAULT;
  const stepped = Math.round(seconds / REST_STEP) * REST_STEP;
  return Math.min(REST_MAX, Math.max(REST_MIN, stepped));
}

/** 남은 초 (올림, 0 이상) */
export function remainingSeconds(endAt: number, now: number): number {
  return Math.max(0, Math.ceil((endAt - now) / 1000));
}

/** 72 → "1:12" */
export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
