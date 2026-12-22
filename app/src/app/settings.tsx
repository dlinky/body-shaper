import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DEFAULT_SERVER_URL, isValidUrl, normalizeUrl, useServerUrl } from '@/api/server-url';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Stepper } from '@/components/Stepper';
import { TextField } from '@/components/TextField';
import { formatSeconds, REST_MAX, REST_MIN, REST_STEP } from '@/features/workout/logic';
import { useRestTimer } from '@/features/workout/rest-timer';
import { spacing } from '@/theme';

export default function SettingsScreen() {
  const { url, setUrl } = useServerUrl();
  const { defaultSeconds, setDefaultSeconds } = useRestTimer();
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
      <Card>
        <AppText variant="label">기본 휴식 시간</AppText>
        <Stepper
          label="기본 휴식 시간"
          value={defaultSeconds}
          onChange={setDefaultSeconds}
          min={REST_MIN}
          max={REST_MAX}
          step={REST_STEP}
          format={formatSeconds}
        />
        <AppText variant="caption" color="textSecondary">
          세트를 저장하면 이 시간만큼 휴식 타이머가 돈다. 바꾸면 바로 저장되고 다음 휴식부터 적용된다.
        </AppText>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
