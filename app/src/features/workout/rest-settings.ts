import AsyncStorage from '@react-native-async-storage/async-storage';

import { clampRest, REST_DEFAULT } from './logic';

const KEY = 'restSeconds';

/** 기본 휴식 시간(초). 저장한 적 없으면 90초 */
export async function loadRestSeconds(): Promise<number> {
  const saved = await AsyncStorage.getItem(KEY);
  return saved == null ? REST_DEFAULT : clampRest(Number(saved));
}

export async function saveRestSeconds(seconds: number): Promise<number> {
  const value = clampRest(seconds);
  await AsyncStorage.setItem(KEY, String(value));
  return value;
}
