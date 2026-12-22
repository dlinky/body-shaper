import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * 서버 주소. 기본값은 .env의 EXPO_PUBLIC_API_URL(없으면 에뮬레이터에서 본 개발 PC)이고,
 * 설정 화면에서 바꾼 값은 기기에 저장한다.
 */
export const DEFAULT_SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8080';

const STORAGE_KEY = 'serverUrl';

type ServerUrlContext = {
  url: string;
  setUrl: (url: string) => Promise<void>;
};

const Context = createContext<ServerUrlContext | null>(null);

/** 앞뒤 공백과 끝의 / 를 없앤다 */
export function normalizeUrl(url: string) {
  return url.trim().replace(/\/+$/, '');
}

export function isValidUrl(url: string) {
  return /^https?:\/\/[^\s/]+/.test(url);
}

export function ServerUrlProvider({ children }: { children: ReactNode }) {
  const [url, setUrlState] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => setUrlState(saved ?? DEFAULT_SERVER_URL))
      .catch(() => setUrlState(DEFAULT_SERVER_URL));
  }, []);

  async function setUrl(next: string) {
    const value = normalizeUrl(next);
    await AsyncStorage.setItem(STORAGE_KEY, value);
    setUrlState(value);
  }

  // 저장된 주소를 읽기 전에는 요청을 보내지 않는다
  if (url === null) return null;

  return <Context.Provider value={{ url, setUrl }}>{children}</Context.Provider>;
}

export function useServerUrl() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('ServerUrlProvider 안에서만 쓸 수 있다');
  return ctx;
}
