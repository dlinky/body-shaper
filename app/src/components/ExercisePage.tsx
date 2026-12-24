import { Pressable, StyleSheet, View } from 'react-native';

import type { ExerciseInfo, WorkoutExercise } from '@/api/workout';
import { isClosed, nextSetNo, setTone, type SetTone } from '@/features/workout/logic';
import { minTouch, radius, spacing, useColors, type ColorName } from '@/theme';

import { AppText } from './AppText';
import { Card } from './Card';

type Props = {
  ex: WorkoutExercise;
  info: ExerciseInfo | undefined;
  position: string;
  busy: boolean;
  onEditSet: (setNo: number) => void;
};

const TONE_COLOR: Record<SetTone, ColorName> = { good: 'success', short: 'warning', under: 'danger' };

/**
 * 종목 한 페이지. 운동하는 동안 필요한 것만 보인다: 어떤 운동의 몇 세트째인지, 동작 설명.
 * 다음 세트 입력과 저장 버튼은 화면 아래 고정 영역에 있다.
 */
export function ExercisePage({ ex, info, position, busy, onEditSet }: Props) {
  const colors = useColors();
  const closed = isClosed(ex.status);
  const next = nextSetNo(ex);

  // 오른쪽 위 서브타이틀: 다음에 할 세트 / 전체 세트
  const progress =
    ex.status === 'SKIPPED' ? '건너뜀' : closed || next == null ? '완료' : `${next}/${ex.set_count} SET`;

  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.titleRow}>
          <AppText variant="title">{ex.name}</AppText>
          <AppText variant="caption" color="textTertiary" tabular style={styles.flex}>
            {position}
          </AppText>
          <AppText variant="label" tabular color={closed ? 'success' : 'accent'}>
            {progress}
          </AppText>
        </View>

        {/* 저장한 세트: 눌러서 횟수를 고친다 */}
        {ex.sets.length > 0 && (
          <View style={styles.sets}>
            {ex.sets.map((saved) => (
              <Pressable
                key={saved.set_no}
                accessibilityRole="button"
                accessibilityLabel={`${saved.set_no}세트 ${saved.count}회, 눌러서 고치기`}
                disabled={busy}
                onPress={() => onEditSet(saved.set_no)}
                style={({ pressed }) => [
                  styles.set,
                  { borderColor: colors.border, backgroundColor: pressed ? colors.surfaceAlt : colors.surface },
                ]}>
                <AppText variant="label" tabular color={TONE_COLOR[setTone(saved.count, ex)]}>
                  {saved.count}회
                </AppText>
              </Pressable>
            ))}
            {/* 칸 너비를 세트 수에 맞춘다 */}
            {Array.from({ length: ex.set_count - ex.sets.length }, (_, k) => (
              <View key={`empty-${k}`} style={styles.setSpace} />
            ))}
          </View>
        )}

        {ex.unilateral && (
          <AppText variant="caption" color="accent">
            한쪽씩 · 횟수는 한쪽 기준
          </AppText>
        )}
      </Card>

      {info && (info.setup || info.howto.length > 0) && (
        <Card>
          <AppText variant="label">동작 설명</AppText>
          <AppText variant="caption" color="textTertiary">
            {info.target}
          </AppText>
          {info.setup && <AppText color="textSecondary">{info.setup}</AppText>}
          {info.howto.map((line, i) => (
            <AppText key={i}>
              {i + 1}. {line}
            </AppText>
          ))}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  sets: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  setSpace: { flex: 1 },
  set: {
    flex: 1,
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
