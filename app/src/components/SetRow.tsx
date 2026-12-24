import { Pressable, StyleSheet } from 'react-native';

import { minTouch, radius, spacing, useColors, type ColorName } from '@/theme';

import { AppText } from './AppText';

export type SetRowTone = 'good' | 'short' | 'under';

const TONE_COLOR: Record<SetRowTone, ColorName> = { good: 'success', short: 'warning', under: 'danger' };

type Props = {
  setNo: number;
  /** 저장한 횟수. 아직 안 했으면 null */
  count: number | null;
  tone?: SetRowTone;
  /** 다음에 할 세트 */
  next?: boolean;
  onPress?: () => void;
};

/** "2세트   11회". 저장한 세트는 눌러서 횟수를 고친다 */
export function SetRow({ setNo, count, tone = 'good', next, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count == null ? `${setNo}세트 아직 안 함` : `${setNo}세트 ${count}회, 눌러서 고치기`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        next && { backgroundColor: colors.accentSoft },
        pressed && { backgroundColor: colors.surfaceAlt },
      ]}>
      <AppText color={next ? 'accent' : 'textSecondary'} variant="label">
        {setNo}세트
      </AppText>
      {count == null ? (
        <AppText color="textTertiary">{next ? '다음' : '─'}</AppText>
      ) : (
        <AppText variant="label" tabular color={TONE_COLOR[tone]}>
          {count}회
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
});
