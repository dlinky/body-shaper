import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DateKey } from '@/lib/date';

import { ApiError, request } from './client';
import { useServerUrl } from './server-url';

/** 그날 종목 상태. NOT_STARTED는 아직 기록이 없는 종목 */
export type ExerciseStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE' | 'SKIPPED';
export type ProgressAction = 'STAGE2_ENTER' | 'EXTRA_COUNT' | 'WEIGHT_UP' | 'WEIGHT_DOWN';
export type WeightType = 'W' | 'L';

export type SetCount = { set_no: number; count: number };

/** 그날 종목 하나. 시작 안 한 종목의 무게/단계/목표는 현재 상태 미리보기 */
export type WorkoutExercise = {
  exercise_id: number;
  name: string;
  weight_type: WeightType;
  unilateral: boolean;
  status: ExerciseStatus;
  weight: number;
  stage: number;
  min_count: number;
  target_count: number;
  set_count: number;
  sets: SetCount[];
};

/** 결과 화면 버튼 (R7) */
export type WorkoutAction = {
  action: ProgressAction;
  weight_type: WeightType | null;
  exercise_id: number | null;
  detail: string;
  available: boolean;
  reason: string | null;
  done: boolean;
};

/** 그날 운동 화면 (GET /api/workouts/{date}와 모든 변경 요청의 응답) */
export type WorkoutDay = {
  reg_dt: DateKey;
  started: boolean;
  finished_at: string | null;
  can_start: boolean;
  start_blocked_reason: string | null;
  unfinished_date: DateKey | null;
  can_finish: boolean;
  exercises: WorkoutExercise[];
  actions: WorkoutAction[];
};

/** GET /api/exercises: 운동 정보와 현재 상태 */
export type ExerciseInfo = {
  id: number;
  name: string;
  target: string;
  setup: string | null;
  howto: string[];
  weight_type: WeightType;
  unilateral: boolean;
  min_count: number;
  max_count: number;
  set_count: number;
  sort_order: number;
  stage: number;
  extra_count: number;
  target_count: number;
};

export type Exercises = {
  groups: { weight_type: WeightType; weight: number; ladder: number[] }[];
  exercises: ExerciseInfo[];
};

/** GET /api/workouts/latest: 가장 최근 운동 날. finished_at이 null이면 진행 중 */
export type LatestWorkout = { reg_dt: DateKey; finished_at: string | null };

const dayKey = (url: string, date: DateKey) => ['workout-day', url, date] as const;
const exercisesKey = (url: string) => ['exercises', url] as const;
const latestKey = (url: string) => ['workout-latest', url] as const;

/** 가장 최근 운동 날. 운동 기록이 없으면(404) null */
export function useLatestWorkout() {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: latestKey(url),
    queryFn: async () => {
      try {
        return await request<LatestWorkout>(url, '/api/workouts/latest');
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useExercises() {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: exercisesKey(url),
    queryFn: () => request<Exercises>(url, '/api/exercises'),
    staleTime: Infinity,
  });
}

/** 그날 운동. 기록이 없는 날도 200(시작 안 한 화면)이다. 이 앱에서만 바뀌므로 저절로 다시 불러오지 않는다. */
export function useWorkoutDay(date: DateKey) {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: dayKey(url, date),
    queryFn: () => request<WorkoutDay>(url, `/api/workouts/${date}`),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** 운동 기록을 바꾸는 요청. date는 요청 대상 날짜(전날 마치기처럼 화면 날짜와 다를 수 있다) */
export type WorkoutCommand =
  | { type: 'saveSet'; date: DateKey; exerciseId: number; setNo: number; count: number }
  | { type: 'deleteSet'; date: DateKey; exerciseId: number; setNo: number }
  | { type: 'done'; date: DateKey; exerciseId: number }
  | { type: 'skip'; date: DateKey; exerciseId: number }
  | { type: 'finish'; date: DateKey; closeOpen?: boolean }
  | {
      type: 'action';
      date: DateKey;
      action: ProgressAction;
      weightType?: WeightType;
      exerciseId?: number;
    };

function commandRequest(cmd: WorkoutCommand): { path: string; init: RequestInit } {
  const base = `/api/workouts/${cmd.date}`;
  switch (cmd.type) {
    case 'saveSet':
      return {
        path: `${base}/exercises/${cmd.exerciseId}/sets/${cmd.setNo}`,
        init: { method: 'PUT', body: JSON.stringify({ count: cmd.count }) },
      };
    case 'deleteSet':
      return { path: `${base}/exercises/${cmd.exerciseId}/sets/${cmd.setNo}`, init: { method: 'DELETE' } };
    case 'done':
      return { path: `${base}/exercises/${cmd.exerciseId}/done`, init: { method: 'POST' } };
    case 'skip':
      return { path: `${base}/exercises/${cmd.exerciseId}/skip`, init: { method: 'POST' } };
    case 'finish':
      return { path: `${base}/finish${cmd.closeOpen ? '?close_open=true' : ''}`, init: { method: 'POST' } };
    case 'action':
      return {
        path: `${base}/actions`,
        init: {
          method: 'POST',
          body: JSON.stringify({
            action: cmd.action,
            weight_type: cmd.weightType ?? null,
            exercise_id: cmd.exerciseId ?? null,
          }),
        },
      };
  }
}

/**
 * 응답(그날 화면 전체)으로 그날 캐시를 바꾼다.
 * 한 날의 변화가 다른 날의 시작 가능 여부를 바꾸므로 다른 날 캐시는 다시 불러오게 한다.
 * 마치기와 버튼 실행은 현재 상태(무게/단계)를 바꿀 수 있어서 운동 정보도 다시 불러온다.
 * 최근 운동 날(대시보드)은 요청마다 다시 불러온다.
 */
export function useWorkoutCommand() {
  const { url } = useServerUrl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cmd: WorkoutCommand) => {
      const { path, init } = commandRequest(cmd);
      return request<WorkoutDay>(url, path, init);
    },
    onSuccess: (day, cmd) => {
      queryClient.setQueryData(dayKey(url, day.reg_dt), day);
      queryClient.invalidateQueries({
        queryKey: ['workout-day', url],
        predicate: (q) => q.queryKey[2] !== day.reg_dt,
      });
      queryClient.invalidateQueries({ queryKey: latestKey(url) });
      if (cmd.type === 'finish' || cmd.type === 'action') {
        queryClient.invalidateQueries({ queryKey: exercisesKey(url) });
      }
    },
  });
}
