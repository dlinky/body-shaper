import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';

export default function BodyScreen() {
  return (
    <Screen title="체중기록">
      <Card>
        <AppText color="textSecondary">체중기록 입력 화면은 R4에서 만든다.</AppText>
      </Card>
    </Screen>
  );
}
