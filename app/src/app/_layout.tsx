import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { ServerUrlProvider } from '@/api/server-url';
import { RestTimerProvider } from '@/features/workout/rest-timer';
import { fontFamily, palettes } from '@/theme';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

/** 앱이 다시 화면에 나오면 오래된 데이터를 새로 불러온다 */
function useRefetchOnAppActive() {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => sub.remove();
  }, []);
}

/** 기기 설정에 맞춰 내비게이션(헤더, 배경) 색과 글꼴을 토큰으로 맞춘다 */
function useNavigationTheme() {
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const colors = dark ? palettes.dark : palettes.light;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
    fonts: {
      regular: { fontFamily, fontWeight: '400' as const },
      medium: { fontFamily, fontWeight: '500' as const },
      bold: { fontFamily, fontWeight: '600' as const },
      heavy: { fontFamily, fontWeight: '700' as const },
    },
  };
}

export default function RootLayout() {
  const theme = useNavigationTheme();
  useRefetchOnAppActive();
  return (
    <QueryClientProvider client={queryClient}>
      <ServerUrlProvider>
        <RestTimerProvider>
          <ThemeProvider value={theme}>
            <StatusBar style="auto" />
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="settings" options={{ title: '설정' }} />
            </Stack>
          </ThemeProvider>
        </RestTimerProvider>
      </ServerUrlProvider>
    </QueryClientProvider>
  );
}
