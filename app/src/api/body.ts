import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DateKey } from '@/lib/date';

import { ApiError, request } from './client';
import { useServerUrl } from './server-url';

/** 서버의 체형기록 (GET/PUT 응답). 측정하지 않은 값은 null */
export type BodyRecord = {
  reg_dt: DateKey;
  wakeup: string | null;
  weight: number | null;
  fat: number | null;
  muscle: number | null;
  belly: number | null;
  chest: number | null;
  shoulder: number | null;
  vfl: number | null;
  protein: number | null;
  aerobic: boolean | null;
  snack: boolean | null;
  sleep: string | null;
};

/** PUT 본문. 날짜는 경로로 보낸다 */
export type BodyRecordInput = Omit<BodyRecord, 'reg_dt'>;

const bodyKey = (url: string, date: DateKey) => ['body-record', url, date] as const;
const bodyListKey = (url: string) => ['body-records', url] as const;

/** 전체 기간의 체형기록(날짜순). 차트 기간과 진행도는 앱에서 계산한다(하루 한 건이라 작다) */
export function useBodyRecords() {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: bodyListKey(url),
    queryFn: () => request<BodyRecord[]>(url, '/api/body-records'),
  });
}

/**
 * 그날 체형기록. 기록이 없으면(404) null이다.
 * 입력 중인 폼을 덮어쓰지 않도록 저절로 다시 불러오지 않는다(날짜를 바꾸거나 저장할 때만).
 */
export function useBodyRecord(date: DateKey) {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: bodyKey(url, date),
    queryFn: async () => {
      try {
        return await request<BodyRecord>(url, `/api/body-records/${date}`);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useSaveBodyRecord(date: DateKey) {
  const { url } = useServerUrl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BodyRecordInput) =>
      request<BodyRecord>(url, `/api/body-records/${date}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(bodyKey(url, date), saved);
      queryClient.invalidateQueries({ queryKey: bodyListKey(url) });
    },
  });
}
