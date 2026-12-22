import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';

type Props = {
  label: string;
  error?: string;
  children: ReactNode;
};

/** 왼쪽 이름, 오른쪽 입력. 에러가 있으면 아래에 문구 */
export function FieldRow({ label, error, children }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <AppText style={styles.label}>{label}</AppText>
        <View style={styles.control}>{children}</View>
      </View>
      {error ? (
        <AppText variant="caption" color="danger" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { width: 84 },
  control: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm },
  error: { textAlign: 'right' },
});
