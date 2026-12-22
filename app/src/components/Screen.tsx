import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = {
  title: string;
  /** 제목 오른쪽 버튼 자리 (예: 설정) */
  right?: ReactNode;
  children?: ReactNode;
};

/** 탭 화면 공통 틀: 큰 제목과 스크롤 영역 */
export function Screen({ title, right, children }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <AppText variant="headline">{title}</AppText>
        {right}
      </View>
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
