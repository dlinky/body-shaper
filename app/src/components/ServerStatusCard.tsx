import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { useHealth } from '@/api/health';
import { useServerUrl } from '@/api/server-url';
import { radius, spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

/** 서버 연결 상태: 확인 중 / 연결됨 / 연결 실패(다시 시도) */
export function ServerStatusCard() {
  const colors = useColors();
  const { url } = useServerUrl();
  const health = useHealth();

  const ok = health.isSuccess;
  const checking = health.isFetching;

  return (
    <Card>
      <View style={styles.row}>
        {health.isPending ? (
          <ActivityIndicator color={colors.textSecondary} />
        ) : (
          <View style={[styles.dot, { backgroundColor: ok ? colors.success : colors.danger }]} />
        )}
        <AppText variant="title">
          {health.isPending ? '서버 확인 중' : ok ? '서버 연결됨' : '연결 실패'}
        </AppText>
      </View>
      {health.isError && <AppText color="textSecondary">{errorMessage(health.error)}</AppText>}
      <AppText variant="caption" color="textTertiary">
        {url}
      </AppText>
      {health.isError && (
        <Button label="다시 시도" loading={checking} onPress={() => health.refetch()} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: radius.pill },
});
