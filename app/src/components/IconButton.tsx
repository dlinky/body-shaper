import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { minTouch, radius, useColors } from '@/theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  icon: ComponentProps<typeof Ionicons>['name'];
  /** 화면 읽기 기능용 이름 */
  label: string;
};

export function IconButton({ icon, label, ...rest }: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => ({
        width: minTouch,
        height: minTouch,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
      })}
      {...rest}>
      <Ionicons name={icon} size={24} color={colors.textSecondary} />
    </Pressable>
  );
}
