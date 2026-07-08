import { Tabs } from 'expo-router/tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function TabLayout() {
  const scheme = useColorScheme();
  const colorScheme = scheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: 'Hari ini',
          tabBarLabel: 'Hari ini',
        }}
      />
      <Tabs.Screen
        name="week"
        options={{
          title: 'Minggu',
          tabBarLabel: 'Minggu',
        }}
      />
      <Tabs.Screen
        name="month"
        options={{
          title: 'Bulan',
          tabBarLabel: 'Bulan',
        }}
      />
      <Tabs.Screen
        name="family"
        options={{
          title: 'Keluarga',
          tabBarLabel: 'Keluarga',
        }}
      />
    </Tabs>
  );
}
