/**
 * 세트 사이 휴식 타이머 (R6 3절).
 * - 끝나는 시각(endAt)을 저장하고 남은 시간은 그때마다 계산한다. 백그라운드나 화면 꺼짐에도 맞다.
 * - 시작할 때 끝나는 시각에 로컬 알림을 예약한다(alarmClock: 배터리 절약으로 늦어지지 않음).
 * - 앱을 껐다 켜도 진행 중인 휴식이 이어지도록 기기에 저장한다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Vibration } from 'react-native';

import type { DateKey } from '@/lib/date';

import { clampRest, REST_DEFAULT } from './logic';
import { loadRestSeconds, saveRestSeconds } from './rest-settings';

const STORE_KEY = 'restTimer';
const CHANNEL_ID = 'rest-timer';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type RestTimer = {
  endAt: number;
  /** 알림과 타이머에 보일 다음 할 일 (예: "원암 덤벨 로우 3세트") */
  nextLabel: string;
  /** 종목의 마지막 세트 뒤 휴식이면 true. 끝나면 다음 종목으로 넘긴다 */
  afterLastSet: boolean;
  date: DateKey;
  exerciseId: number;
  notificationId: string | null;
};

/** 휴식이 끝났거나 건너뜀. 화면이 받아서 다음 종목으로 넘길지 정한다 */
export type RestEnded = Pick<RestTimer, 'afterLastSet' | 'date' | 'exerciseId'>;
type EndListener = (ended: RestEnded) => void;

type StartInput = Pick<RestTimer, 'nextLabel' | 'afterLastSet' | 'date' | 'exerciseId'>;

type RestTimerValue = {
  timer: RestTimer | null;
  /** 휴식이 끝나거나 건너뛸 때 불린다. 해제 함수를 돌려준다 */
  onEnd: (listener: EndListener) => () => void;
  defaultSeconds: number;
  setDefaultSeconds: (seconds: number) => Promise<void>;
  /** 알림 권한. 확인 전이면 null */
  notificationsAllowed: boolean | null;
  requestNotifications: () => Promise<void>;
  start: (input: StartInput) => Promise<void>;
  /** 이번 휴식만 늘리거나 줄인다 (초) */
  adjust: (deltaSeconds: number) => Promise<void>;
  /** 건너뛰기 */
  skip: () => Promise<void>;
  /** 끝 알림 없이 조용히 없앤다 (휴식을 시작한 세트를 지웠을 때) */
  clear: () => Promise<void>;
  /** 남은 시간은 그대로 두고 다음 할 일만 바꾼다 (휴식 중에 종목을 끝냈을 때) */
  retarget: (nextLabel: string) => Promise<void>;
};

const RestTimerContext = createContext<RestTimerValue | null>(null);

async function schedule(endAt: number, nextLabel: string): Promise<string | null> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: '휴식 끝', body: nextLabel ? `다음: ${nextLabel}` : '다음 세트를 시작하세요', sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endAt,
        channelId: CHANNEL_ID,
        delivery: 'alarmClock',
      },
    });
  } catch {
    return null; // 권한이 없으면 예약하지 못한다. 앱 안 진동만 된다
  }
}

async function cancel(id: string | null) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<RestTimer | null>(null);
  const [defaultSeconds, setDefault] = useState(REST_DEFAULT);
  const [notificationsAllowed, setAllowed] = useState<boolean | null>(null);
  const timerRef = useRef<RestTimer | null>(null);
  const notificationsAllowedRef = useRef<boolean | null>(null);
  const listenersRef = useRef(new Set<EndListener>());

  useEffect(() => {
    notificationsAllowedRef.current = notificationsAllowed;
  }, [notificationsAllowed]);

  const update = useCallback((next: RestTimer | null) => {
    timerRef.current = next;
    setTimer(next);
    if (next) AsyncStorage.setItem(STORE_KEY, JSON.stringify(next)).catch(() => undefined);
    else AsyncStorage.removeItem(STORE_KEY).catch(() => undefined);
  }, []);

  // 처음: 알림 채널, 기본 휴식 시간, 저장된 타이머, 권한 상태
  useEffect(() => {
    Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: '휴식 타이머',
      importance: AndroidImportance.HIGH, // sound를 비우면 기본 알림음 (값은 내장 사운드 파일 이름만 받음)
      vibrationPattern: [0, 400, 200, 400],
    }).catch(() => undefined);
    loadRestSeconds().then(setDefault).catch(() => undefined);
    Notifications.getPermissionsAsync()
      .then((p) => setAllowed(p.granted))
      .catch(() => setAllowed(false));
    AsyncStorage.getItem(STORE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as RestTimer;
        if (saved.endAt > Date.now()) update(saved);
        else update(null); // 앱이 꺼져 있는 동안 끝남 (알림은 이미 울렸다)
      })
      .catch(() => undefined);
  }, [update]);

  const finish = useCallback(
    (byUser: boolean) => {
      const current = timerRef.current;
      if (!current) return;
      if (byUser) cancel(current.notificationId);
      else if (!notificationsAllowedRef.current) Vibration.vibrate([0, 400, 200, 400]);
      update(null);
      const ended = { afterLastSet: current.afterLastSet, date: current.date, exerciseId: current.exerciseId };
      listenersRef.current.forEach((listener) => listener(ended));
    },
    [update],
  );

  // 진행 중이면 끝나는 시각을 확인한다 (앱이 다시 화면에 나올 때도)
  useEffect(() => {
    if (!timer) return;
    const check = () => {
      if (timerRef.current && Date.now() >= timerRef.current.endAt) finish(false);
    };
    const id = setInterval(check, 250);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [timer, finish]);

  const start = useCallback(
    async (input: StartInput) => {
      await cancel(timerRef.current?.notificationId ?? null);
      const endAt = Date.now() + defaultSeconds * 1000;
      const notificationId = await schedule(endAt, input.nextLabel);
      update({ ...input, endAt, notificationId });
    },
    [defaultSeconds, update],
  );

  const adjust = useCallback(
    async (deltaSeconds: number) => {
      const current = timerRef.current;
      if (!current) return;
      const endAt = current.endAt + deltaSeconds * 1000;
      await cancel(current.notificationId);
      if (endAt <= Date.now()) {
        update({ ...current, notificationId: null });
        finish(false);
        return;
      }
      const notificationId = await schedule(endAt, current.nextLabel);
      update({ ...current, endAt, notificationId });
    },
    [finish, update],
  );

  const skip = useCallback(async () => finish(true), [finish]);

  const retarget = useCallback(
    async (nextLabel: string) => {
      const current = timerRef.current;
      if (!current) return;
      await cancel(current.notificationId);
      const notificationId = await schedule(current.endAt, nextLabel);
      // 이미 다음 종목으로 넘겼으므로 끝날 때 다시 넘기지 않는다
      update({ ...current, nextLabel, afterLastSet: false, notificationId });
    },
    [update],
  );

  const clear = useCallback(async () => {
    await cancel(timerRef.current?.notificationId ?? null);
    update(null);
  }, [update]);

  const onEnd = useCallback((listener: EndListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const setDefaultSeconds = useCallback(async (seconds: number) => {
    setDefault(clampRest(seconds));
    setDefault(await saveRestSeconds(seconds));
  }, []);

  const requestNotifications = useCallback(async () => {
    const p = await Notifications.requestPermissionsAsync().catch(() => null);
    setAllowed(p?.granted ?? false);
  }, []);

  return (
    <RestTimerContext
      value={{
        timer,
        onEnd,
        defaultSeconds,
        setDefaultSeconds,
        notificationsAllowed,
        requestNotifications,
        start,
        adjust,
        skip,
        retarget,
        clear,
      }}>
      {children}
    </RestTimerContext>
  );
}

export function useRestTimer(): RestTimerValue {
  const value = use(RestTimerContext);
  if (!value) throw new Error('RestTimerProvider 안에서 써야 합니다');
  return value;
}
