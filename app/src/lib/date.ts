/**
 * 날짜는 기기 시간대 기준 "yyyy-MM-dd" 문자열(DateKey)로 다룬다.
 * toISOString()은 UTC라서 한국 시간 새벽 9시 전에는 날짜가 하루 밀리므로 쓰지 않는다.
 */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(now = new Date()): DateKey {
  return toDateKey(now);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** "12월 22일" (확인 문구용) */
export function formatMonthDay(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일`;
}

/** "12/22" (차트 축, 최근 값 날짜) */
export function formatShortDate(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
}

/** to − from (일). 같은 날이면 0 */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** "12월 22일 (화)". 올해가 아니면 앞에 연도를 붙인다. */
export function formatDateLabel(key: DateKey, now = new Date()): string {
  const d = fromDateKey(key);
  const base = `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
  return d.getFullYear() === now.getFullYear() ? base : `${d.getFullYear()}년 ${base}`;
}

export function toTimeString(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "HH:mm"을 오늘 날짜의 Date로 (시계 선택창 초기값용) */
export function fromTimeString(time: string | null, fallback = '07:00'): Date {
  const [h, m] = (time ?? fallback).split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}
