import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ExerciseInfo, WorkoutExercise } from '@/api/workout';
import { exerciseSummary, isClosed, nextSetNo, setTone } from '@/features/workout/logic';
import { minTouch, spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { SetRow } from './SetRow';

type Props = {
  ex: WorkoutExercise;
  info: ExerciseInfo | undefined;
  position: string;
  busy: boolean;
  /** 화면 아래에서 다음 세트를 입력하는 중 (다음 세트 줄을 표시) */
  inputOpen: boolean;
  onEditSet: (setNo: number) => void;
  onDone: () => void;
  onSkip: () => void;
  /** 끝낸 종목에 세트를 더 할 때 */
  onResume: () => void;
};

/**
 * 종목 한 페이지: 기준값, 세트 목록, 완료/건너뛰기, 동작 요령.
 * 다음 세트 입력과 저장 버튼은 화면 크기와 상관없이 늘 보이도록 화면 아래 고정 영역에 둔다.
 */
export function ExercisePage({ ex, info, position, busy, inputOpen, onEditSet, onDone, onSkip, onResume }: Props) {
  const colors = useColors();
  const [howtoOpen, setHowtoOpen] = useState(false);

  const closed = isClosed(ex.status);
  const next = nextSetNo(ex);

  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.titleRow}>
          <AppText variant="title" style={styles.flex}>
            {ex.name}
          </AppText>
          <AppText variant="caption" color="textTertiary" tabular>
            {position}
          </AppText>
        </View>
        <AppText color="textSecondary" tabular>
          {exerciseSummary(ex)}
        </AppText>
        {ex.unilateral && (
          <AppText variant="caption" color="accent">
            한쪽씩 · 횟수는 한쪽 기준
          </AppText>
        )}
        {ex.status === 'SKIPPED' && (
          <AppText variant="caption" color="textTertiary">
            건너뛴 종목입니다
          </AppText>
        )}
        {ex.status === 'DONE' && (
          <AppText variant="caption" color="success">
            완료한 종목입니다
          </AppText>
        )}

        <View style={styles.sets}>
          {Array.from({ length: ex.set_count }, (_, i) => {
            const setNo = i + 1;
            const saved = ex.sets.find((s) => s.set_no === setNo);
            return (
              <SetRow
                key={setNo}
                setNo={setNo}
                count={saved?.count ?? null}
                tone={saved ? setTone(saved.count, ex) : undefined}
                next={inputOpen && setNo === next}
                onPress={saved && !busy ? () => onEditSet(setNo) : undefined}
              />
            );
          })}
        </View>

        {!closed ? (
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button label="종목 완료" variant="secondary" disabled={busy} onPress={onDone} />
            </View>
            <View style={styles.flex}>
              <Button label="건너뛰기" variant="secondary" disabled={busy} onPress={onSkip} />
            </View>
          </View>
        ) : (
          next != null &&
          !inputOpen && <Button label={`${next}세트 이어서 하기`} variant="secondary" onPress={onResume} />
        )}
      </Card>

      {info && (info.setup || info.howto.length > 0) && (
        <Card>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: howtoOpen }}
            onPress={() => setHowtoOpen((v) => !v)}
            style={styles.howtoHeader}>
            <AppText variant="label">동작 요령</AppText>
            <Ionicons name={howtoOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
          </Pressable>
          {howtoOpen && (
            <View style={styles.howto}>
              <AppText variant="caption" color="textTertiary">
                {info.target}
              </AppText>
              {info.setup && <AppText color="textSecondary">{info.setup}</AppText>}
              {info.howto.map((line, i) => (
                <AppText key={i}>
                  {i + 1}. {line}
                </AppText>
              ))}
            </View>
          )}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  sets: { gap: spacing.xs, marginVertical: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  howtoHeader: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  howto: { gap: spacing.sm },
});
