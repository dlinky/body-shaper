import { useQuery } from '@tanstack/react-query';

import { NetworkError, request } from './client';
import { useServerUrl } from './server-url';

/**
 * 서버 연결 확인 (GET /api/health). 서버 주소가 바뀌면 다시 확인한다.
 * 다른 서버(예: Metro)는 아무 경로에나 200을 줄 수 있으므로 응답 내용까지 확인한다.
 */
export function useHealth() {
  const { url } = useServerUrl();
  return useQuery({
    queryKey: ['health', url],
    queryFn: async () => {
      const body = await request<{ status?: string }>(url, '/api/health').catch((e) => {
        if (e instanceof SyntaxError) throw new NetworkError('BodyShaper 서버가 아닙니다');
        throw e;
      });
      if (body?.status !== 'ok') throw new NetworkError('BodyShaper 서버가 아닙니다');
      return body;
    },
    retry: false,
  });
}
