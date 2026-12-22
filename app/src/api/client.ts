/**
 * 서버 요청 공통 처리.
 * - 요청마다 시간 제한을 둔다.
 * - 서버에 닿지 못하면 NetworkError, 서버가 4xx/5xx로 거절하면 ApiError를 던진다.
 *   (R4: 404는 "기록 없음", 그 외 실패는 "불러오기 실패"로 구분한다)
 */

const TIMEOUT_MS = 10_000;

/** 서버가 거절함. 서버 에러 형식 {status, error, message}를 담는다. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly error: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** 서버에 연결하지 못함 (주소 틀림, 서버 꺼짐, Tailscale 꺼짐, 시간 초과) */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(baseUrl + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError(
      controller.signal.aborted ? '응답 시간이 초과되었습니다' : '서버에 연결할 수 없습니다',
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error ?? res.statusText,
      body?.message ?? `서버 오류 (${res.status})`,
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** 화면에 보여줄 에러 문구 */
export function errorMessage(e: unknown): string {
  if (e instanceof NetworkError) return e.message;
  if (e instanceof ApiError) return `${e.message} (${e.status})`;
  return '알 수 없는 오류가 발생했습니다';
}
