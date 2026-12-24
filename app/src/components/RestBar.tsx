import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatSeconds, remainingSeconds, REST_STEP } from '@/features/workout/logic';
import { useRestTimer, type RestTimer } from '@/features/workout/rest-timer';
import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

/** 휴식 중에만 화면 아래에 보인다. 세트 입력 자리를 덜 차지하도록 두 줄로 줄였다 */
export function RestBar() {
  const { timer } = useRestTimer();
  return timer ? <Countdown timer={timer} /> : null;
}

function Countdown({ timer }: { timer: RestTimer }) {
  const { adjust, skip, notificationsAllowed } = useRestTimer();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const left = remainingSeconds(timer.endAt, now);
  return (
    <View style={styles.root}>
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
        휴식 · 다음: {timer.nextLabel}
      </AppText>
      <View style={styles.row}>
        <AppText variant="headline" tabular style={styles.time} accessibilityLiveRegion="polite">
          {formatSeconds(left)}
        </AppText>
        <View style={styles.flex}>
          <Button label={`−${REST_STEP}초`} size="small" variant="secondary" onPress={() => adjust(-REST_STEP)} />
        </View>
        <View style={styles.flex}>
          <Button label={`+${REST_STEP}초`} size="small" variant="secondary" onPress={() => adjust(REST_STEP)} />
        </View>
        <View style={styles.flex}>
          <Button label="휴식 끝" size="small" variant="secondary" onPress={skip} />
        </View>
      </View>
      {notificationsAllowed === false && (
        <AppText variant="caption" color="danger">
          알림이 꺼져 있어 화면이 꺼지면 휴식 끝을 알 수 없습니다
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  time: { minWidth: 76 },
  flex: { flex: 1 },
});
