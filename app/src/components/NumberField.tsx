import { useState, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { fontFamily, minTouch, radius, spacing, typography, useColors } from '@/theme';

import { AppText } from './AppText';
import { FieldRow } from './FieldRow';

type Props = Pick<TextInputProps, 'returnKeyType' | 'onSubmitEditing' | 'editable'> & {
  label: string;
  unit?: string;
  value: string;
  onChangeText: (text: string) => void;
  /** 정수만 받으면 소수점 없는 키패드 */
  integer?: boolean;
  error?: string;
  inputRef?: Ref<TextInputInstance>;
};

/** 숫자 칸. 빈 칸은 연한 빨강, 에러는 빨간 테두리 */
export function NumberField({ label, unit, value, onChangeText, integer, error, inputRef, ...rest }: Props) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const empty = value.trim() === '';
  const borderColor = error ? colors.danger : focused ? colors.accent : colors.border;

  return (
    <FieldRow label={label} error={error}>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        keyboardType={integer ? 'number-pad' : 'decimal-pad'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        submitBehavior="submit"
        selectTextOnFocus
        accessibilityLabel={label}
        style={[
          typography.title,
          styles.input,
          {
            fontFamily,
            color: colors.text,
            borderColor,
            borderWidth: focused || error ? 2 : 1,
            backgroundColor: empty && !focused ? colors.empty : colors.surface,
          },
        ]}
        {...rest}
      />
      <View style={styles.unit}>
        <AppText color="textSecondary">{unit ?? ''}</AppText>
      </View>
    </FieldRow>
  );
}

const styles = StyleSheet.create({
  input: {
    width: 128,
    minHeight: minTouch,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    borderRadius: radius.md,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  unit: { width: 28 },
});
