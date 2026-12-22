import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useColors } from '@/theme';

import { AppText } from './AppText';

type Props = {
  title: string;
  /** 제목 오른쪽 버튼 자리 (예: 설정) */
  right?: ReactNode;
  /** 제목 아래, 스크롤되지 않는 영역 (예: 날짜 바) */
  header?: ReactNode;
  /** 화면 아래 고정 영역 (예: 저장 버튼). 키보드가 뜨면 키보드 위로 올라간다 */
  footer?: ReactNode;
  children?: ReactNode;
};

/** 탭 화면 공통 틀: 큰 제목, 스크롤 영역, 선택적으로 아래 고정 영역 */
export function Screen({ title, right, header, footer, children }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <View style={styles.title}>
          <AppText variant="headline">{title}</AppText>
          {right}
        </View>
        {header ? <View style={styles.header}>{header}</View> : null}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  header: { paddingHorizontal: spacing.sm },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
