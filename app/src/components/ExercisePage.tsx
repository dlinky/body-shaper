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

  const progress =
    ex.status === 'SKIPPED'
      ? '건너뜀'
      : closed || next == null
        ? '완료'
        : `${next}세트째 / ${ex.set_count}세트`;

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
        <AppText variant="headline" tabular color={closed ? 'success' : 'accent'}>
          {progress}
        </AppText>

        {/* 세트: 저장한 횟수는 눌러서 고친다 */}
        <View style={styles.sets}>
          {Array.from({ length: ex.set_count }, (_, i) => {
            const setNo = i + 1;
            const saved = ex.sets.find((s) => s.set_no === setNo);
            const isNext = !closed && setNo === next;
            return (
              <Pressable
                key={setNo}
                accessibilityRole="button"
                accessibilityLabel={saved ? `${setNo}세트 ${saved.count}회, 눌러서 고치기` : `${setNo}세트 아직 안 함`}
                disabled={!saved || busy}
                onPress={() => onEditSet(setNo)}
                style={({ pressed }) => [
                  styles.set,
                  {
                    borderColor: isNext ? colors.accent : colors.border,
                    backgroundColor: pressed ? colors.surfaceAlt : isNext ? colors.accentSoft : colors.surface,
                  },
                ]}>
                <AppText
                  variant="label"
                  tabular
                  color={saved ? TONE_COLOR[setTone(saved.count, ex)] : isNext ? 'accent' : 'textTertiary'}>
                  {saved ? `${saved.count}회` : isNext ? '지금' : '─'}
                </AppText>
              </Pressable>
            );
          })}
        </View>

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
  set: {
    flex: 1,
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
