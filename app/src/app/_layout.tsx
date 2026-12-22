import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { fontFamily, palettes } from '@/theme';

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
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
