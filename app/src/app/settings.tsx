import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DEFAULT_SERVER_URL, isValidUrl, normalizeUrl, useServerUrl } from '@/api/server-url';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme';

export default function SettingsScreen() {
  const { url, setUrl } = useServerUrl();
  const [draft, setDraft] = useState(url);
  const [saving, setSaving] = useState(false);

  const valid = isValidUrl(normalizeUrl(draft));

  async function save(next: string) {
    setSaving(true);
    try {
      await setUrl(next);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <AppText variant="label">서버 주소</AppText>
        <TextField
          value={draft}
          onChangeText={setDraft}
          placeholder="http://100.x.y.z:8080"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        {!valid && (
          <AppText variant="caption" color="danger">
            http:// 또는 https://로 시작해야 합니다
          </AppText>
        )}
        <AppText variant="caption" color="textSecondary">
          휴대폰: 서버 PC의 Tailscale 주소{'\n'}에뮬레이터: http://10.0.2.2:8080
        </AppText>
        <View style={styles.buttons}>
          <Button label="저장" disabled={!valid} loading={saving} onPress={() => save(draft)} />
          <Button
            label="기본값으로"
            variant="secondary"
            disabled={saving}
            onPress={() => setDraft(DEFAULT_SERVER_URL)}
          />
        </View>
        <AppText variant="caption" color="textTertiary">
          기본값: {DEFAULT_SERVER_URL}
        </AppText>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
