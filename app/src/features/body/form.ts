import type { BodyRecord, BodyRecordInput } from '@/api/body';

import { labels, numberSpecs, type BoolKey, type FieldKey, type NumberKey, type TimeKey } from './fields';

/** 폼 값. 숫자는 입력 중인 문자열 그대로, 빈 칸은 '' / null */
export type FormValues = Record<NumberKey, string> & Record<TimeKey, string | null> & Record<BoolKey, boolean | null>;

export type FormErrors = Partial<Record<FieldKey, string>>;

const NUMBER_KEYS = Object.keys(numberSpecs) as NumberKey[];

export function emptyForm(): FormValues {
  return {
    wakeup: null,
    weight: '',
    fat: '',
    muscle: '',
    vfl: '',
    belly: '',
    chest: '',
    shoulder: '',
    protein: '',
    aerobic: null,
    snack: null,
    sleep: null,
  };
}

/** 서버 기록 → 폼. 기록이 없으면(null) 빈 폼. 70.30은 "70.3"으로 보인다. */
export function fromRecord(record: BodyRecord | null): FormValues {
  const form = emptyForm();
  if (!record) return form;
  for (const key of NUMBER_KEYS) {
    const v = record[key];
    form[key] = v == null ? '' : String(Number(v));
  }
  form.wakeup = record.wakeup ?? null;
  form.sleep = record.sleep ?? null;
  form.aerobic = record.aerobic ?? null;
  form.snack = record.snack ?? null;
  return form;
}

/** 숫자 칸 하나를 검사한다. 문제없으면 null */
export function checkNumber(key: NumberKey, raw: string): string | null {
  const text = raw.trim();
  if (text === '') return null;
  const spec = numberSpecs[key];
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(text)) return '숫자만 입력하세요';
  const fraction = text.split('.')[1] ?? '';
  if (fraction.length > spec.decimals) {
    return spec.decimals === 0 ? '정수로 입력하세요' : `소수 ${spec.decimals === 1 ? '첫째' : '둘째'} 자리까지 입력하세요`;
  }
  const value = Number(text);
  const min = spec.min ?? 0;
  if (value < min) return `${min} 이상이어야 합니다`;
  if (spec.maxExclusive ? value >= spec.max : value > spec.max) {
    return `${spec.max} ${spec.maxExclusive ? '미만이어야' : '이하여야'} 합니다`;
  }
  return null;
}

/** 체중과 비교하는 칸. 체중이 비었거나 틀렸으면 비교하지 않는다(서버 @BelowWeight와 같음). */
const BELOW_WEIGHT: NumberKey[] = ['fat', 'muscle'];

export function validate(form: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const key of NUMBER_KEYS) {
    const msg = checkNumber(key, form[key]);
    if (msg) errors[key] = msg;
  }
  const weight = form.weight.trim();
  if (weight !== '' && !errors.weight) {
    for (const key of BELOW_WEIGHT) {
      const text = form[key].trim();
      if (text !== '' && !errors[key] && Number(text) >= Number(weight)) {
        errors[key] = '체중보다 작아야 합니다';
      }
    }
  }
  return errors;
}

/** 폼 → 서버로 보낼 값. validate를 통과한 폼에만 쓴다. 빈 칸은 null */
export function toInput(form: FormValues): BodyRecordInput {
  const num = (key: NumberKey) => {
    const text = form[key].trim();
    return text === '' ? null : Number(text);
  };
  return {
    wakeup: form.wakeup,
    weight: num('weight'),
    fat: num('fat'),
    muscle: num('muscle'),
    vfl: num('vfl'),
    belly: num('belly'),
    chest: num('chest'),
    shoulder: num('shoulder'),
    protein: num('protein'),
    aerobic: form.aerobic,
    snack: form.snack,
    sleep: form.sleep,
  };
}

/** 불러온 값(base)과 달라졌는지. 숫자는 값으로 비교한다("86.40"과 "86.4"는 같다). */
export function isDirty(base: FormValues, form: FormValues): boolean {
  return (Object.keys(base) as FieldKey[]).some((key) => {
    const a = base[key];
    const b = form[key];
    if (typeof a === 'string' && typeof b === 'string') {
      const ta = a.trim();
      const tb = b.trim();
      if (ta === tb) return false;
      if (ta === '' || tb === '') return true;
      return Number(ta) !== Number(tb);
    }
    return a !== b;
  });
}

/** 비어 있는 칸 수 (화면 안내용) */
export function countEmpty(form: FormValues): number {
  return (Object.keys(form) as FieldKey[]).filter((key) => form[key] === '' || form[key] == null).length;
}

/**
 * 서버 400 메시지("weight: 200 미만이어야 합니다")를 칸 에러로 바꾼다.
 * 칸을 알 수 없으면 null.
 */
export function serverFieldError(message: string): { field: FieldKey; message: string } | null {
  const m = /^(\w+): (.+)$/.exec(message);
  if (!m || !(m[1] in labels)) return null;
  return { field: m[1] as FieldKey, message: m[2] };
}
