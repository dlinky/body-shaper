import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';

import type { WorkoutExercise } from '@/api/workout';
import { minTouch, radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = {
  exercises: Pick<WorkoutExercise, 'exercise_id' | 'name' | 'status'>[];
  index: number;
  onSelect: (index: number) => void;
};

/** 종목 칩: 상태(완료 ✓, 건너뜀 −, 진행 중 ●)를 보여주고 누르면 그 종목 페이지로 */
export function ExerciseChips({ exercises, index, onSelect }: Props) {
  const colors = useColors();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const chipX = useRef<number[]>([]);

  // 고른 칩이 화면 밖이면 보이게 넘긴다
  useEffect(() => {
    const x = chipX.current[index];
    if (x != null) scrollRef.current?.scrollTo({ x: Math.max(0, x - spacing.xl), animated: true });
  }, [index]);

  return (
    <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {exercises.map((ex, i) => {
        const selected = i === index;
        const icon =
          ex.status === 'DONE'
            ? { name: 'checkmark' as const, color: colors.success }
            : ex.status === 'SKIPPED'
              ? { name: 'remove' as const, color: colors.textTertiary }
              : ex.status === 'IN_PROGRESS'
                ? { name: 'ellipse' as const, color: colors.accent }
                : null;
        return (
          <Pressable
            key={ex.exercise_id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onSelect(i)}
            onLayout={(e) => {
              chipX.current[i] = e.nativeEvent.layout.x;
            }}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? colors.accentSoft : colors.surface,
                borderColor: selected ? colors.accent : colors.border,
              },
            ]}>
            {icon && <Ionicons name={icon.name} size={icon.name === 'ellipse' ? 8 : 16} color={icon.color} />}
            <AppText
              variant="caption"
              color={selected ? 'accent' : ex.status === 'SKIPPED' ? 'textTertiary' : 'text'}>
              {ex.name}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
