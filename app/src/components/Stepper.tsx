import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { fontFamily, minTouch, radius, spacing, typography, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** large: 운동 중 세트 입력 (버튼 56dp, 큰 숫자). 숫자를 누르면 키보드로 입력 */
  size?: 'large' | 'normal';
  /** 숫자 표시 형식 (normal에서만, 예: 90 → "1:30") */
  format?: (value: number) => string;
  disabled?: boolean;
  label?: string;
};

const LARGE_BUTTON = 56;

/** −/+ 버튼으로 숫자를 조절한다 */
export function Stepper({ value, onChange, min, max, step = 1, size = 'normal', format, disabled, label }: Props) {
  const colors = useColors();
  const large = size === 'large';
  const button = large ? LARGE_BUTTON : minTouch;
  const [editing, setEditing] = useState<string | null>(null);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  function commit(text: string) {
    setEditing(null);
    const n = Number(text);
    if (text.trim() !== '' && Number.isInteger(n)) onChange(clamp(n));
  }

  const round = (icon: 'remove' | 'add', next: number, can: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label ?? ''} ${icon === 'add' ? '늘리기' : '줄이기'}`}
      disabled={disabled || !can}
      onPress={() => onChange(clamp(next))}
      style={({ pressed }) => [
        styles.button,
        { width: button, height: button, backgroundColor: pressed ? colors.border : colors.surfaceAlt },
        (disabled || !can) && { opacity: 0.4 },
      ]}>
      <Ionicons name={icon} size={large ? 32 : 22} color={colors.text} />
    </Pressable>
  );

  return (
    <View style={[styles.row, large && styles.largeRow]}>
      {round('remove', value - step, value > min)}
      {large ? (
        <TextInput
          accessibilityLabel={label}
          value={editing ?? String(value)}
          onFocus={() => setEditing(String(value))}
          onChangeText={setEditing}
          onBlur={() => commit(editing ?? '')}
          onSubmitEditing={(e) => commit(e.nativeEvent.text)}
          keyboardType="number-pad"
          selectTextOnFocus
          editable={!disabled}
          maxLength={3}
          style={[
            styles.largeValue,
            typography.display,
            { fontFamily, color: colors.text, fontVariant: ['tabular-nums'] },
          ]}
        />
      ) : (
        <AppText variant="title" tabular style={styles.value}>
          {format ? format(value) : value}
        </AppText>
      )}
      {round('add', value + step, value < max)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  button: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 72, textAlign: 'center' },
  largeRow: { gap: spacing.sm },
  largeValue: { minWidth: 72, textAlign: 'center', paddingVertical: 0 },
});
