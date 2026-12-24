import { StyleSheet, View } from 'react-native';

import { radius, useColors } from '@/theme';

type Props = {
  /** 채울 비율 (0~1) */
  fill: number;
  /** 눈금 위치 (0~1) */
  ticks: number[];
  /** 목표를 넘으면 성공 색 */
  reached?: boolean;
};

const HEIGHT = 8;
const TICK = 14;

/** 진행 막대 + 눈금(최소, 목표) */
export function ProgressBar({ fill, ticks, reached }: Props) {
  const colors = useColors();
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  return (
    <View style={styles.wrap}>
      <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
        <View
          style={[
            styles.fill,
            { width: `${clamp(fill) * 100}%`, backgroundColor: reached ? colors.success : colors.accent },
          ]}
        />
      </View>
      {ticks.map((t, i) => (
        <View key={i} style={[styles.tick, { left: `${clamp(t) * 100}%`, backgroundColor: colors.textTertiary }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: TICK, justifyContent: 'center' },
  track: { height: HEIGHT, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: HEIGHT, borderRadius: radius.pill },
  tick: { position: 'absolute', top: 0, width: 2, height: TICK, marginLeft: -1 },
});
