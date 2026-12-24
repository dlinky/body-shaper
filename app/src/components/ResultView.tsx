import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { WorkoutDay } from '@/api/workout';
import { setTone, type SetTone } from '@/features/workout/logic';
import { resultGroups, resultLabel, resultSubtitle } from '@/features/workout/result';
import { minTouch, spacing, type ColorName } from '@/theme';

import { AppText } from './AppText';
import { Card } from './Card';

const TONE_COLOR: Record<SetTone, ColorName> = { good: 'success', short: 'warning', under: 'danger' };

type Props = {
  day: WorkoutDay;
  busy: boolean;
  onEditSet: (exerciseId: number, setNo: number) => void;
};

/**
 * 마친 날 화면: 무게 그룹(W/L)마다 그룹 무게, 그 아래 종목 카드.
 * 카드에는 목표·세트·단계, 세트 횟수(눌러서 수정), 다음 운동에 대한 결과만 보인다. 건너뛴 종목은 없다.
 */
export function ResultView({ day, busy, onEditSet }: Props) {
  return (
    <>
      {resultGroups(day).map((g) => (
        <View key={g.weightType} style={styles.group}>
          <View style={styles.groupTitle}>
            <AppText variant="title">{g.weightType} 그룹</AppText>
            <AppText variant="headline" tabular color="textSecondary">
              {g.weight}kg
            </AppText>
            {g.change && (
              <AppText variant="headline" tabular color={g.change.up ? 'success' : 'danger'}>
                → {g.change.to}kg
              </AppText>
            )}
          </View>
          {g.exercises.map((ex) => {
            const label = resultLabel(ex, day.actions);
            return (
              <Card key={ex.exercise_id}>
                <View style={styles.row}>
                  <AppText variant="label" style={styles.flex}>
                    {ex.name}
                  </AppText>
                  <AppText variant="caption" color="textSecondary" tabular>
                    {resultSubtitle(ex)}
                  </AppText>
                </View>
                <View style={styles.row}>
                  <View style={[styles.counts, styles.flex]}>
                    {ex.sets.map((s, i) => (
                      <Fragment key={s.set_no}>
                        {i > 0 && (
                          <AppText variant="headline" color="textTertiary">
                            /
                          </AppText>
                        )}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${s.set_no}세트 ${s.count}회, 눌러서 고치기`}
                          disabled={busy}
                          hitSlop={{ top: 8, bottom: 8 }}
                          onPress={() => onEditSet(ex.exercise_id, s.set_no)}
                          style={styles.count}>
                          <AppText variant="headline" tabular color={TONE_COLOR[setTone(s.count, ex)]}>
                            {s.count}
                          </AppText>
                        </Pressable>
                      </Fragment>
                    ))}
                  </View>
                  <AppText variant="label" color={label.tone}>
                    {label.text}
                  </AppText>
                </View>
              </Card>
            );
          })}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  groupTitle: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  counts: { flexDirection: 'row', alignItems: 'center' },
  count: { minWidth: minTouch, minHeight: minTouch - 16, alignItems: 'center', justifyContent: 'center' },
});
