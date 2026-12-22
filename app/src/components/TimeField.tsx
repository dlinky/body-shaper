import Ionicons from '@expo/vector-icons/Ionicons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, View } from 'react-native';

import { fromTimeString, toTimeString } from '@/lib/date';
import { minTouch, radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { FieldRow } from './FieldRow';

type Props = {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  /** 비어 있을 때 시계 선택창의 처음 시각 */
  defaultTime?: string;
  disabled?: boolean;
};

/** 시각 칸. 누르면 시계 선택창(24시간), 값이 있으면 지우기 버튼 */
export function TimeField({ label, value, onChange, defaultTime, disabled }: Props) {
  const colors = useColors();
  const empty = value == null;

  function open() {
    DateTimePickerAndroid.open({
      value: fromTimeString(value, defaultTime),
      mode: 'time',
      is24Hour: true,
      onValueChange: (_e, picked) => onChange(toTimeString(picked)),
    });
  }

  return (
    <FieldRow label={label}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} 선택`}
        disabled={disabled}
        onPress={open}
        style={({ pressed }) => [
          styles.box,
          {
            borderColor: colors.border,
            backgroundColor: pressed ? colors.surfaceAlt : empty ? colors.empty : colors.surface,
          },
        ]}>
        <AppText variant="title" tabular color={empty ? 'textTertiary' : 'text'}>
          {value ?? '--:--'}
        </AppText>
      </Pressable>
      <View style={styles.side}>
        {!empty && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label} 지우기`}
            hitSlop={12}
            onPress={() => onChange(null)}>
            <Ionicons name="close-circle" size={24} color={colors.textTertiary} />
          </Pressable>
        ) : null}
      </View>
    </FieldRow>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 128,
    minHeight: minTouch,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  // NumberField의 단위 자리(28)와 폭을 맞춘다. 터치 영역은 hitSlop으로 48 이상
  side: { width: 28, alignItems: 'center' },
});
