import 'react-native-get-random-values';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { PostHogProvider } from 'posthog-react-native';

import { Colors } from '@/constants/theme';
import { getPostHogClient } from '@/lib/analytics';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colorScheme = scheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];
  const client = getPostHogClient();

  return (
    <PostHogProvider client={client ?? undefined} autocapture={false}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="invite/[inviteId]" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </PostHogProvider>
  );
}
