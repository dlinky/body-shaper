/**
 * 체형기록 항목 정의. 범위와 소수 자리는 서버 검증(BodyRecordDto)과 DB 컬럼에 맞춘다.
 * 데이터 명세: docs/data-spec.md (body_record)
 */

export type NumberKey = 'weight' | 'fat' | 'muscle' | 'vfl' | 'belly' | 'chest' | 'shoulder' | 'protein';
export type TimeKey = 'wakeup' | 'sleep';
export type BoolKey = 'aerobic' | 'snack';
export type FieldKey = NumberKey | TimeKey | BoolKey;

export type NumberSpec = {
  unit?: string;
  /** 허용 소수 자리 (0이면 정수) */
  decimals: number;
  max: number;
};

export const numberSpecs: Record<NumberKey, NumberSpec> = {
  weight: { unit: 'kg', decimals: 2, max: 300 },
  fat: { unit: 'kg', decimals: 2, max: 300 },
  muscle: { unit: 'kg', decimals: 2, max: 300 },
  vfl: { decimals: 1, max: 100 },
  belly: { unit: 'cm', decimals: 1, max: 300 },
  chest: { unit: 'cm', decimals: 1, max: 300 },
  shoulder: { unit: 'cm', decimals: 1, max: 300 },
  protein: { unit: 'g', decimals: 0, max: 1000 },
};

export const labels: Record<FieldKey, string> = {
  wakeup: '기상시각',
  weight: '체중',
  fat: '체지방량',
  muscle: '골격근량',
  vfl: '내장지방',
  belly: '배둘레',
  chest: '가슴둘레',
  shoulder: '어깨둘레',
  protein: '단백질',
  aerobic: '유산소',
  snack: '야식·음주',
  sleep: '취침시각',
};

export function isNumberKey(key: FieldKey): key is NumberKey {
  return key in numberSpecs;
}

export function isTimeKey(key: FieldKey): key is TimeKey {
  return key === 'wakeup' || key === 'sleep';
}

/** 화면의 카드 묶음 (입력하는 때 기준) */
export const sections: { title: string; fields: FieldKey[] }[] = [
  {
    title: '아침',
    fields: ['wakeup', 'weight', 'fat', 'muscle', 'vfl', 'belly', 'chest', 'shoulder'],
  },
  {
    title: '저녁',
    fields: ['protein', 'aerobic', 'snack', 'sleep'],
  },
];
