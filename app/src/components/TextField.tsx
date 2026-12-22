import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { fontFamily, minTouch, radius, spacing, typography, useColors } from '@/theme';

export function TextField({ style, onFocus, onBlur, ...rest }: TextInputProps) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.textTertiary}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        typography.body,
        {
          fontFamily,
          color: colors.text,
          minHeight: minTouch,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderWidth: focused ? 2 : 1,
          borderColor: focused ? colors.accent : colors.border,
          backgroundColor: colors.surface,
        },
        style,
      ]}
      {...rest}
    />
  );
}
