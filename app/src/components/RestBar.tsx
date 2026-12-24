import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatSeconds, remainingSeconds, REST_STEP } from '@/features/workout/logic';
import { useRestTimer, type RestTimer } from '@/features/workout/rest-timer';
import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

/** 휴식 중에만 화면 아래에 보인다 */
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
      <View style={styles.top}>
        <View>
          <AppText variant="caption" color="textSecondary">
            휴식
          </AppText>
          <AppText variant="headline" tabular accessibilityLiveRegion="polite">
            {formatSeconds(left)}
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary" style={styles.next} numberOfLines={2}>
          다음: {timer.nextLabel}
        </AppText>
      </View>
      <View style={styles.buttons}>
        <View style={styles.flex}>
          <Button label={`−${REST_STEP}초`} variant="secondary" onPress={() => adjust(-REST_STEP)} />
        </View>
        <View style={styles.flex}>
          <Button label={`+${REST_STEP}초`} variant="secondary" onPress={() => adjust(REST_STEP)} />
        </View>
        <View style={styles.flex}>
          <Button label="휴식 끝" variant="secondary" onPress={skip} />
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
  root: { gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  next: { flex: 1, textAlign: 'right' },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
