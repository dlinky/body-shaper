import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { ServerStatusCard } from '@/components/ServerStatusCard';

export default function DashboardScreen() {
  return (
    <Screen
      title="대시보드"
      right={<IconButton icon="settings-outline" label="설정" onPress={() => router.push('/settings')} />}>
      <ServerStatusCard />
      <Card>
        <AppText variant="title">오늘</AppText>
        <AppText color="textSecondary">대시보드는 R8에서 만든다.</AppText>
      </Card>
    </Screen>
  );
}
