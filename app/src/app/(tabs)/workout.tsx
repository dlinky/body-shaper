import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';

export default function WorkoutScreen() {
  return (
    <Screen title="운동기록">
      <Card>
        <AppText color="textSecondary">운동기록 화면은 R6에서 만든다.</AppText>
      </Card>
    </Screen>
  );
}
