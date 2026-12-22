import { Pressable, StyleSheet, View } from 'react-native';

import { minTouch, radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { FieldRow } from './FieldRow';

type Props = {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
  disabled?: boolean;
};

const OPTIONS: { label: string; value: boolean | null }[] = [
  { label: '미입력', value: null },
  { label: '예', value: true },
  { label: '아니오', value: false },
];

/** 미입력 / 예 / 아니오 (boolean도 null 허용) */
export function TriStateField({ label, value, onChange, disabled }: Props) {
  const colors = useColors();
  return (
    <FieldRow label={label}>
      <View
        style={[
          styles.group,
          { borderColor: colors.border, backgroundColor: value == null ? colors.empty : colors.surfaceAlt },
        ]}>
        {OPTIONS.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={opt.label}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(opt.value)}
              style={[styles.option, selected && { backgroundColor: colors.surface, borderColor: colors.accent }]}>
              <AppText
                variant={selected ? 'label' : 'body'}
                color={selected ? (opt.value == null ? 'textSecondary' : 'accent') : 'textSecondary'}>
                {opt.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </FieldRow>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  option: {
    minHeight: minTouch - 8,
    minWidth: 60,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
