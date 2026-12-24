import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { spacing, useColors } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Stepper } from './Stepper';

type Props = {
  title: string;
  initial: number;
  busy?: boolean;
  /** 지우기 버튼을 보여줄지 (마지막 세트, 마치기 전) */
  canDelete?: boolean;
  onSave: (count: number) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** 저장한 세트의 횟수 고치기. 열 때마다 새로 만든다(조건부 렌더링) */
export function CountDialog({ title, initial, busy, canDelete, onSave, onDelete, onClose }: Props) {
  const colors = useColors();
  const [count, setCount] = useState(initial);
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: 'rgba(0,0,0,0.4)' }]} onPress={onClose}>
        <Pressable onPress={() => undefined} style={styles.box}>
          <Card style={{ backgroundColor: colors.surface, gap: spacing.lg }}>
            <AppText variant="title">{title}</AppText>
            <Stepper label={title} value={count} onChange={setCount} min={0} max={100} size="large" />
            <View style={styles.buttons}>
              <Button label="저장" loading={busy} onPress={() => onSave(count)} />
              {canDelete && onDelete && (
                <Button label="이 세트 지우기" variant="secondary" disabled={busy} onPress={onDelete} />
              )}
              <Button label="취소" variant="secondary" disabled={busy} onPress={onClose} />
            </View>
          </Card>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  box: { width: '100%' },
  buttons: { gap: spacing.sm },
});
