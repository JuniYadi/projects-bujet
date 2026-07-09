import { Tabs } from 'expo-router/tabs';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Colors } from '@/constants/theme';
import { TAB_CONFIG } from '@/lib/tab-config';

export default function TabLayout() {
  const scheme = useColorScheme();
  const colorScheme = scheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FF6B81',
        tabBarInactiveTintColor: '#7D858C',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: 'rgba(255,255,255,0.7)',
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: TAB_CONFIG.today.label,
          tabBarLabel: TAB_CONFIG.today.label,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: TAB_CONFIG.today.ios, android: TAB_CONFIG.today.android, web: TAB_CONFIG.today.web }}
              tintColor={color}
              size={size ?? 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="week"
        options={{
          title: TAB_CONFIG.week.label,
          tabBarLabel: TAB_CONFIG.week.label,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: TAB_CONFIG.week.ios, android: TAB_CONFIG.week.android, web: TAB_CONFIG.week.web }}
              tintColor={color}
              size={size ?? 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="month"
        options={{
          title: TAB_CONFIG.month.label,
          tabBarLabel: TAB_CONFIG.month.label,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: TAB_CONFIG.month.ios, android: TAB_CONFIG.month.android, web: TAB_CONFIG.month.web }}
              tintColor={color}
              size={size ?? 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="family"
        options={{
          title: TAB_CONFIG.family.label,
          tabBarLabel: TAB_CONFIG.family.label,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: TAB_CONFIG.family.ios, android: TAB_CONFIG.family.android, web: TAB_CONFIG.family.web }}
              tintColor={color}
              size={size ?? 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="pro"
        options={{
          title: TAB_CONFIG.pro.label,
          tabBarLabel: TAB_CONFIG.pro.label,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: TAB_CONFIG.pro.ios, android: TAB_CONFIG.pro.android, web: TAB_CONFIG.pro.web }}
              tintColor={color}
              size={size ?? 24}
            />
          ),
        }}
      />
    </Tabs>
  );
}
