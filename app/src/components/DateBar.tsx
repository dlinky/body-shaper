import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, View } from 'react-native';

import { addDays, formatDateLabel, fromDateKey, toDateKey, todayKey, type DateKey } from '@/lib/date';
import { minTouch, radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

type Props = {
  date: DateKey;
  onChange: (date: DateKey) => void;
};

/** ‹ 날짜 › : 화살표로 하루씩, 날짜를 누르면 달력. 오늘 이후로는 못 간다. */
export function DateBar({ date, onChange }: Props) {
  const colors = useColors();
  const today = todayKey();
  const isToday = date === today;

  function openCalendar() {
    DateTimePickerAndroid.open({
      value: fromDateKey(date),
      mode: 'date',
      maximumDate: new Date(),
      onValueChange: (_e, picked) => onChange(toDateKey(picked)),
    });
  }

  return (
    <View style={styles.row}>
      <IconButton icon="chevron-back" label="전날" onPress={() => onChange(addDays(date, -1))} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="날짜 선택"
        onPress={openCalendar}
        style={({ pressed }) => [styles.center, pressed && { backgroundColor: colors.surfaceAlt }]}>
        <AppText variant="label">{formatDateLabel(date)}</AppText>
        {isToday ? (
          <AppText variant="caption" color="accent">
            오늘
          </AppText>
        ) : (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onChange(today)}>
            <AppText variant="caption" color="accent">
              오늘로
            </AppText>
          </Pressable>
        )}
      </Pressable>
      <View style={isToday && styles.hidden} pointerEvents={isToday ? 'none' : 'auto'}>
        <IconButton icon="chevron-forward" label="다음날" onPress={() => onChange(addDays(date, 1))} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: {
    flex: 1,
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
  },
  hidden: { opacity: 0 },
});
