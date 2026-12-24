import { useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();

  /** 서버 확인과 함께, 실패한 채 화면에 떠 있는 요청(대시보드 카드 등)도 다시 불러온다 */
  const retry = () => {
    health.refetch();
    queryClient.refetchQueries({ type: 'active', predicate: (q) => q.state.status === 'error' });
  };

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
        <Button label="다시 시도" loading={checking} onPress={retry} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: radius.pill },
});
