import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View, type TextInputInstance } from 'react-native';

import { useBodyRecord, useSaveBodyRecord, type BodyRecord } from '@/api/body';
import { ApiError, errorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateBar } from '@/components/DateBar';
import { NumberField } from '@/components/NumberField';
import { Screen } from '@/components/Screen';
import { TimeField } from '@/components/TimeField';
import { TriStateField } from '@/components/TriStateField';
import {
  isNumberKey,
  isTimeKey,
  labels,
  numberSpecs,
  sections,
  type FieldKey,
  type NumberKey,
} from '@/features/body/fields';
import {
  countEmpty,
  fromRecord,
  isDirty,
  serverFieldError,
  toInput,
  validate,
  type FormErrors,
  type FormValues,
} from '@/features/body/form';
import { todayKey, type DateKey } from '@/lib/date';
import { spacing } from '@/theme';

const TITLE = '체중기록';

export default function BodyScreen() {
  const [date, setDate] = useState<DateKey>(todayKey());
  const query = useBodyRecord(date);

  if (query.isSuccess) {
    // 날짜가 바뀌면 폼을 새로 만든다 (key)
    return <BodyForm key={date} date={date} record={query.data} onDateChange={setDate} />;
  }

  return (
    <Screen title={TITLE} header={<DateBar date={date} onChange={setDate} />}>
      {query.isPending ? (
        <Card style={styles.center}>
          <ActivityIndicator />
          <AppText color="textSecondary">불러오는 중</AppText>
        </Card>
      ) : (
        // 불러오기 실패: 빈 폼으로 덮어쓰지 않도록 폼과 저장 버튼을 보여주지 않는다
        <Card>
          <AppText variant="title">불러오기 실패</AppText>
          <AppText color="textSecondary">{errorMessage(query.error)}</AppText>
          <AppText variant="caption" color="textTertiary">
            다시 불러오기 전에는 저장할 수 없습니다.
          </AppText>
          <Button label="다시 시도" loading={query.isFetching} onPress={() => query.refetch()} />
        </Card>
      )}
    </Screen>
  );
}

/** 다음 칸 이동 순서 (숫자 칸만) */
const NUMBER_ORDER = sections.map((s) => s.fields.filter(isNumberKey));

function nextNumberKey(key: NumberKey): NumberKey | null {
  for (const keys of NUMBER_ORDER) {
    const i = keys.indexOf(key);
    if (i >= 0) return keys[i + 1] ?? null;
  }
  return null;
}

type FormProps = {
  date: DateKey;
  record: BodyRecord | null;
  onDateChange: (date: DateKey) => void;
};

function BodyForm({ date, record, onDateChange }: FormProps) {
  const save = useSaveBodyRecord(date);
  const [base, setBase] = useState<FormValues>(() => fromRecord(record));
  const [form, setForm] = useState<FormValues>(base);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const inputs = useRef<Partial<Record<NumberKey, TextInputInstance | null>>>({});

  const dirty = isDirty(base, form);
  const saving = save.isPending;

  function setField<K extends FieldKey>(key: K, value: FormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    // 체중을 고치면 체중과 비교한 체지방량·골격근량 에러도 다시 봐야 하므로 같이 지운다
    const cleared: FieldKey[] = key === 'weight' ? ['weight', 'fat', 'muscle'] : [key];
    setErrors((e) =>
      cleared.some((k) => e[k]) ? { ...e, ...Object.fromEntries(cleared.map((k) => [k, undefined])) } : e,
    );
    setJustSaved(false);
  }

  function submit(after?: () => void) {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSaveError('빨간 칸을 확인하세요');
      return;
    }
    setSaveError(null);
    save.mutate(toInput(form), {
      onSuccess: (saved) => {
        const next = fromRecord(saved);
        setBase(next);
        setForm(next);
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 2500);
        after?.();
      },
      onError: (e) => {
        const field = e instanceof ApiError && e.status === 400 ? serverFieldError(e.message) : null;
        if (field) {
          setErrors({ [field.field]: field.message });
          setSaveError('빨간 칸을 확인하세요');
        } else {
          setSaveError(`저장 실패: ${errorMessage(e)}`);
        }
      },
    });
  }

  function changeDate(next: DateKey) {
    if (next === date) return;
    if (!dirty) {
      onDateChange(next);
      return;
    }
    Alert.alert('저장하지 않은 변경이 있습니다', '날짜를 바꾸기 전에 저장할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '버리기', style: 'destructive', onPress: () => onDateChange(next) },
      { text: '저장', onPress: () => submit(() => onDateChange(next)) },
    ]);
  }

  const empty = countEmpty(form);
  const status = saveError
    ? { text: saveError, color: 'danger' as const }
    : justSaved
      ? { text: '저장했습니다', color: 'success' as const }
      : dirty
        ? { text: '저장하지 않은 변경이 있습니다', color: 'warning' as const }
        : { text: empty > 0 ? `빈 칸 ${empty}개` : '모두 입력했습니다', color: 'textSecondary' as const };

  return (
    <Screen
      title={TITLE}
      header={<DateBar date={date} onChange={changeDate} />}
      footer={
        <View style={styles.footer}>
          <AppText variant="caption" color={status.color} style={styles.status}>
            {status.text}
          </AppText>
          <View style={styles.saveButton}>
            <Button label="저장" disabled={!dirty} loading={saving} onPress={() => submit()} />
          </View>
        </View>
      }>
      {record == null && !dirty ? (
        <AppText variant="caption" color="textSecondary" style={styles.notice}>
          이 날의 기록이 없습니다
        </AppText>
      ) : null}
      {sections.map((section) => (
        <Card key={section.title} style={styles.card}>
          <AppText variant="title">{section.title}</AppText>
          {section.fields.map((key) => {
            if (isNumberKey(key)) {
              const next = nextNumberKey(key);
              return (
                <NumberField
                  key={key}
                  label={labels[key]}
                  unit={numberSpecs[key].unit}
                  integer={numberSpecs[key].decimals === 0}
                  value={form[key]}
                  onChangeText={(t) => setField(key, t)}
                  error={errors[key]}
                  editable={!saving}
                  inputRef={(el) => {
                    inputs.current[key] = el;
                  }}
                  returnKeyType={next ? 'next' : 'done'}
                  onSubmitEditing={() => (next ? inputs.current[next]?.focus() : inputs.current[key]?.blur())}
                />
              );
            }
            if (isTimeKey(key)) {
              return (
                <TimeField
                  key={key}
                  label={labels[key]}
                  value={form[key]}
                  onChange={(v) => setField(key, v)}
                  defaultTime={key === 'wakeup' ? '07:00' : '23:30'}
                  disabled={saving}
                />
              );
            }
            return (
              <TriStateField
                key={key}
                label={labels[key]}
                value={form[key]}
                onChange={(v) => setField(key, v)}
                disabled={saving}
              />
            );
          })}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', paddingVertical: spacing.xl },
  card: { gap: spacing.md },
  notice: { textAlign: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  status: { flex: 1 },
  saveButton: { width: 140 },
});
