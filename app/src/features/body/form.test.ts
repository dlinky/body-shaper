import { describe, expect, it } from '@jest/globals';

import type { BodyRecord } from '@/api/body';

import {
  checkNumber,
  countEmpty,
  emptyForm,
  fromRecord,
  isDirty,
  serverFieldError,
  toInput,
  validate,
} from './form';

const record: BodyRecord = {
  reg_dt: '2026-12-22',
  wakeup: '07:10',
  weight: 86.4,
  fat: 20.9,
  muscle: 37.8,
  belly: null,
  chest: null,
  shoulder: null,
  vfl: 8.4,
  protein: null,
  aerobic: null,
  snack: false,
  sleep: null,
};

describe('fromRecord', () => {
  it('기록이 없으면 빈 폼', () => {
    expect(fromRecord(null)).toEqual(emptyForm());
  });

  it('숫자는 문자열로, null은 빈 칸으로', () => {
    const form = fromRecord(record);
    expect(form.weight).toBe('86.4');
    expect(form.belly).toBe('');
    expect(form.wakeup).toBe('07:10');
    expect(form.snack).toBe(false);
    expect(form.aerobic).toBeNull();
  });

  it('서버의 70.30은 70.3으로 보인다', () => {
    expect(fromRecord({ ...record, weight: 70.3 }).weight).toBe('70.3');
  });
});

describe('toInput', () => {
  it('빈 칸은 null, 숫자는 number로 (0은 0 그대로)', () => {
    const form = { ...emptyForm(), weight: '86.4', protein: '0', aerobic: true };
    const input = toInput(form);
    expect(input.weight).toBe(86.4);
    expect(input.protein).toBe(0);
    expect(input.fat).toBeNull();
    expect(input.aerobic).toBe(true);
    expect(input.snack).toBeNull();
    expect(input).not.toHaveProperty('reg_dt');
  });

  it('불러온 기록을 그대로 다시 보내면 같은 값', () => {
    const { reg_dt, ...rest } = record;
    expect(reg_dt).toBe('2026-12-22');
    expect(toInput(fromRecord(record))).toEqual(rest);
  });
});

describe('checkNumber', () => {
  it('빈 칸은 통과', () => {
    expect(checkNumber('weight', '')).toBeNull();
    expect(checkNumber('weight', '  ')).toBeNull();
  });

  it('범위', () => {
    expect(checkNumber('weight', '30')).toBeNull();
    expect(checkNumber('weight', '29.99')).toBe('30 이상이어야 합니다');
    expect(checkNumber('weight', '199.99')).toBeNull();
    expect(checkNumber('weight', '200')).toBe('200 미만이어야 합니다');
    expect(checkNumber('weight', '864')).toBe('200 미만이어야 합니다');
    expect(checkNumber('fat', '0')).toBeNull();
    expect(checkNumber('fat', '300')).toBe('200 미만이어야 합니다');
    expect(checkNumber('belly', '300')).toBeNull();
    expect(checkNumber('vfl', '101')).toBe('100 이하여야 합니다');
    expect(checkNumber('protein', '1000')).toBeNull();
  });

  it('소수 자리', () => {
    expect(checkNumber('weight', '86.45')).toBeNull();
    expect(checkNumber('weight', '86.456')).toBe('소수 둘째 자리까지 입력하세요');
    expect(checkNumber('belly', '97.55')).toBe('소수 첫째 자리까지 입력하세요');
    expect(checkNumber('protein', '120.5')).toBe('정수로 입력하세요');
  });

  it('숫자가 아니면 에러', () => {
    expect(checkNumber('weight', 'abc')).toBe('숫자만 입력하세요');
    expect(checkNumber('weight', '-1')).toBe('숫자만 입력하세요');
    expect(checkNumber('weight', '86,4')).toBe('숫자만 입력하세요');
    expect(checkNumber('weight', '86.')).toBeNull();
  });
});

describe('validate', () => {
  it('틀린 칸만 에러', () => {
    const errors = validate({ ...emptyForm(), weight: '864', fat: '20.9' });
    expect(errors).toEqual({ weight: '200 미만이어야 합니다' });
  });

  it('체지방량·골격근량은 체중보다 작아야 한다', () => {
    expect(validate({ ...emptyForm(), weight: '97', fat: '20.9', muscle: '37.8' })).toEqual({});
    expect(validate({ ...emptyForm(), weight: '97', fat: '97', muscle: '120' })).toEqual({
      fat: '체중보다 작아야 합니다',
      muscle: '체중보다 작아야 합니다',
    });
    // 체지방량 자체 범위가 틀리면 그 문구를 보여준다
    expect(validate({ ...emptyForm(), weight: '97', fat: '300' })).toEqual({ fat: '200 미만이어야 합니다' });
  });

  it('체중이 비었거나 틀렸으면 체중과 비교하지 않는다', () => {
    expect(validate({ ...emptyForm(), fat: '150' })).toEqual({});
    expect(validate({ ...emptyForm(), weight: '20', fat: '25' })).toEqual({ weight: '30 이상이어야 합니다' });
  });
});

describe('isDirty', () => {
  it('같은 값이면 false, 숫자는 값으로 비교', () => {
    const base = fromRecord(record);
    expect(isDirty(base, { ...base })).toBe(false);
    expect(isDirty(base, { ...base, weight: '86.40' })).toBe(false);
  });

  it('값이 바뀌거나 지우면 true', () => {
    const base = fromRecord(record);
    expect(isDirty(base, { ...base, weight: '86.5' })).toBe(true);
    expect(isDirty(base, { ...base, weight: '' })).toBe(true);
    expect(isDirty(base, { ...base, snack: null })).toBe(true);
    expect(isDirty(base, { ...base, sleep: '23:30' })).toBe(true);
  });
});

describe('countEmpty', () => {
  it('빈 칸 수 (false는 입력한 값)', () => {
    expect(countEmpty(emptyForm())).toBe(12);
    expect(countEmpty(fromRecord(record))).toBe(6);
  });
});

describe('serverFieldError', () => {
  it('서버 검증 메시지를 칸 에러로', () => {
    expect(serverFieldError('weight: 200 미만이어야 합니다')).toEqual({
      field: 'weight',
      message: '200 미만이어야 합니다',
    });
    expect(serverFieldError('fat: 체중보다 작아야 합니다')).toEqual({
      field: 'fat',
      message: '체중보다 작아야 합니다',
    });
  });

  it('칸을 알 수 없으면 null', () => {
    expect(serverFieldError('요청 본문을 읽을 수 없습니다')).toBeNull();
    expect(serverFieldError('unknown: 잘못됨')).toBeNull();
  });
});
