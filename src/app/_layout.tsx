import 'react-native-get-random-values';
import { useEffect } from 'react';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { PostHogProvider } from 'posthog-react-native';
import * as Linking from 'expo-linking';

import { Colors } from '@/constants/theme';
import { getPostHogClient } from '@/lib/analytics';
import { useAppStore } from '@/stores/app-store';
import { startExpenseSync } from '@/modules/expenses/expense-service';
import { createSessionFromUrl } from '@/lib/auth';
export default function RootLayout() {
  const scheme = useColorScheme();
  const currentUser = useAppStore((s) => s.currentUser);

  // Handle deep link from magic link email
  useEffect(() => {
    const handleDeepLink = (url: string) => {
      createSessionFromUrl(url).catch(console.error);
    };

    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));

    // Also handle URL that opened the app (cold start)
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (currentUser) {
      const cleanup = startExpenseSync();
      return cleanup;
    }
  }, [currentUser?.id]);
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
