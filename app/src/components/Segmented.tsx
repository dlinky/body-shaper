import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';

type Props<K extends string> = {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  /** 칸이 많으면 가로로 스크롤한다 */
  scroll?: boolean;
};

/** 하나만 고르는 칩 줄 (차트 항목, 기간) */
export function Segmented<K extends string>({ options, value, onChange, scroll }: Props<K>) {
  const colors = useColors();
  const chips = options.map((o) => {
    const selected = o.key === value;
    return (
      <Pressable
        key={o.key}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        hitSlop={{ top: 4, bottom: 4 }}
        onPress={() => onChange(o.key)}
        style={({ pressed }) => [
          styles.chip,
          { backgroundColor: selected ? colors.accent : colors.surfaceAlt },
          pressed && { opacity: 0.8 },
        ]}>
        <AppText variant="label" color={selected ? 'onAccent' : 'text'}>
          {o.label}
        </AppText>
      </Pressable>
    );
  });

  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>
    );
  }
  return <View style={styles.row}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  // 보이는 높이 40 + hitSlop 위아래 4 = 터치 48
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
