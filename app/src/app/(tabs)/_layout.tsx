import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { fontFamily, useColors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName, outline: IconName) {
  // 탭 색은 토큰 문자열만 넘기므로 string으로 본다
  return function TabIcon({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) {
    return <Ionicons name={focused ? name : outline} color={color as string} size={size} />;
  };
}

export default function TabLayout() {
  const colors = useColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64 },
        tabBarLabelStyle: { fontFamily, fontSize: 12, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: '대시보드', tabBarIcon: tabIcon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="body"
        options={{ title: '체중기록', tabBarIcon: tabIcon('body', 'body-outline') }}
      />
      <Tabs.Screen
        name="workout"
        options={{ title: '운동기록', tabBarIcon: tabIcon('barbell', 'barbell-outline') }}
      />
    </Tabs>
  );
}
