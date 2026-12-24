import { useQuery } from '@tanstack/react-query';

import { request } from './client';
import { useServerUrl } from './server-url';

export type GoalType = 'init' | 'min' | 'goal' | 'challenge';
export type GoalKey = 'weight' | 'fat' | 'muscle' | 'belly' | 'chest' | 'shoulder' | 'vfl';

/** 목표치 한 줄 (시작/최소/목표/도전). 정하지 않은 항목은 null */
export type Goal = { type: GoalType } & Record<GoalKey, number | null>;

/** 목표치는 앱에서 바꾸지 않는다(SQL로 고침) */
export function useGoals() {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: ['goals', url],
    queryFn: () => request<Goal[]>(url, '/api/goals'),
    staleTime: Infinity,
  });
}
