import { Text, type TextProps } from 'react-native';

import { fontFamily, typography, useColors, type ColorName, type TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
  /** 숫자 자리 폭 고정. 값이 바뀌어도 글자가 흔들리지 않는다. */
  tabular?: boolean;
};

export function AppText({ variant = 'body', color = 'text', tabular, style, ...rest }: Props) {
  const colors = useColors();
  return (
    <Text
      style={[
        { fontFamily, color: colors[color] },
        typography[variant],
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
}
