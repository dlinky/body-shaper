import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';

export default function DashboardScreen() {
  return (
    <Screen title="대시보드">
      <Card>
        <AppText variant="title">오늘</AppText>
        <AppText color="textSecondary">대시보드는 R8에서 만든다.</AppText>
      </Card>
    </Screen>
  );
}
