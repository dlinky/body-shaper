import { StyleSheet, View } from 'react-native';

import type { WorkoutAction } from '@/api/workout';
import { actionKey, actionLine } from '@/features/workout/actions';
import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  actions: WorkoutAction[];
  busy: boolean;
  onPress: (action: WorkoutAction) => void;
};

/** 종목 카드의 승급/감량 줄: 누를 수 있는 버튼, 이미 누른 결과, 단계표 끝 안내 */
export function ActionRow({ actions, busy, onPress }: Props) {
  if (actions.length === 0) return null;
  return (
    <View style={styles.root}>
      {actions.map((a) => {
        const line = actionLine(a);
        if (line.kind === 'button') {
          return (
            <Button
              key={actionKey(a)}
              label={line.text}
              size="small"
              variant="secondary"
              disabled={busy}
              onPress={() => onPress(a)}
            />
          );
        }
        return (
          <AppText key={actionKey(a)} variant="label" color={line.kind === 'done' ? 'success' : 'textTertiary'}>
            {line.kind === 'done' ? '✓ ' : ''}
            {line.text}
          </AppText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm, marginTop: spacing.xs },
});
