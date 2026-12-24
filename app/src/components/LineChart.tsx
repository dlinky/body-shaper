import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { scaleX, scaleY, spreadLabels, yRange, type Box, type GoalLine, type Point } from '@/features/dashboard/chart';
import { formatValue } from '@/features/dashboard/progress';
import { formatShortDate, type DateKey } from '@/lib/date';
import { spacing, typography, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = {
  points: Point[];
  start: DateKey;
  end: DateKey;
  lines: GoalLine[];
};

const HEIGHT = 180;
/** 세로축 숫자 자리 */
const LEFT = 36;
/** 목표선 이름표 자리 */
const RIGHT = 40;
/** 점이 위아래 끝에서 잘리지 않게 */
const PAD_Y = 8;
const LABEL_H = typography.caption.lineHeight;

/** 꺾은선 + 목표선(점선). 빈 날은 건너뛰고 값이 있는 날끼리 잇는다 */
export function LineChart({ points, start, end, lines }: Props) {
  const colors = useColors();
  const [width, setWidth] = useState(0);

  const range = yRange([...points.map((p) => p.value), ...lines.map((l) => l.value)]);
  const box: Box = { left: LEFT, top: PAD_Y, width: Math.max(0, width - LEFT - RIGHT), height: HEIGHT - PAD_Y * 2 };
  const xy = points.map((p) => ({ x: scaleX(p.date, start, end, box), y: scaleY(p.value, range, box) }));
  const lineYs = lines.map((l) => scaleY(l.value, range, box));
  const labelYs = spreadLabels(
    lineYs.map((y) => y - LABEL_H / 2),
    LABEL_H,
  );

  return (
    <View>
      <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Svg width={width} height={HEIGHT}>
              <Line x1={LEFT} y1={PAD_Y} x2={LEFT} y2={HEIGHT - PAD_Y} stroke={colors.border} strokeWidth={1} />
              <Line
                x1={LEFT}
                y1={HEIGHT - PAD_Y}
                x2={LEFT + box.width}
                y2={HEIGHT - PAD_Y}
                stroke={colors.border}
                strokeWidth={1}
              />
              {lineYs.map((y, i) => (
                <Line
                  key={lines[i].label}
                  x1={LEFT}
                  y1={y}
                  x2={LEFT + box.width}
                  y2={y}
                  stroke={colors.textTertiary}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              ))}
              {xy.length > 1 && (
                <Polyline
                  points={xy.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              )}
              {xy.map((p, i) => (
                <Circle key={points[i].date} cx={p.x} cy={p.y} r={3.5} fill={colors.accent} />
              ))}
            </Svg>
            <AppText variant="caption" color="textSecondary" tabular style={[styles.yLabel, { top: 0 }]}>
              {range.max}
            </AppText>
            <AppText
              variant="caption"
              color="textSecondary"
              tabular
              style={[styles.yLabel, { top: HEIGHT - LABEL_H }]}>
              {range.min}
            </AppText>
            {lines.map((l, i) => (
              <AppText
                key={l.label}
                variant="caption"
                color="textSecondary"
                accessibilityLabel={`${l.label} ${formatValue(l.value)}`}
                style={[styles.lineLabel, { top: labelYs[i], left: LEFT + box.width + spacing.xs }]}>
                {l.label}
              </AppText>
            ))}
          </>
        )}
      </View>
      <View style={[styles.xAxis, { paddingLeft: LEFT, paddingRight: RIGHT }]}>
        <AppText variant="caption" color="textSecondary" tabular>
          {formatShortDate(start)}
        </AppText>
        <AppText variant="caption" color="textSecondary" tabular>
          {formatShortDate(end)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  yLabel: { position: 'absolute', left: 0, width: LEFT - spacing.xs, textAlign: 'right' },
  lineLabel: { position: 'absolute' },
  xAxis: { flexDirection: 'row', justifyContent: 'space-between' },
});
