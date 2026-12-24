import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { minTouch, radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  /** large: 운동 중 자주 누르는 버튼 (64dp), small: 좁은 자리에 여러 개 놓는 버튼 (좌우 여백 작음) */
  size?: 'normal' | 'large' | 'small';
};

const LARGE = 64;

export function Button({ label, variant = 'primary', size = 'normal', loading, disabled, ...rest }: Props) {
  const colors = useColors();
  const primary = variant === 'primary';
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        size === 'large' && { minHeight: LARGE, paddingHorizontal: spacing.md },
        size === 'small' && { paddingHorizontal: spacing.md },
        { backgroundColor: primary ? colors.accent : colors.surfaceAlt },
        pressed && { opacity: 0.8 },
        inactive && { opacity: 0.5 },
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={primary ? colors.onAccent : colors.text} />
      ) : (
        <AppText variant="label" color={primary ? 'onAccent' : 'text'}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouch,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
