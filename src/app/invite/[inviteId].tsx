import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { createJoinRequest } from '@/modules/family/family-service';

export default function InviteScreen() {
  const { inviteId } = useLocalSearchParams<{ inviteId: string }>();
  const theme = useTheme();
  const currentUser = useAppStore((s) => s.currentUser);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    if (!inviteId) return;

    if (!currentUser) {
      router.push(`/(onboarding)?next=/invite/${inviteId}`);
      return;
    }

    setLoading(true);
    try {
      await createJoinRequest(inviteId);
      setSent(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Terjadi kesalahan.';
      Alert.alert('Gagal', message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen style={styles.screen}>
      <Text style={[styles.title, { color: theme.text }]}>Undangan Keluarga</Text>
      {sent ? (
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Request sent. Owner needs to approve this device.
        </Text>
      ) : (
        <>
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            Kamu diundang untuk bergabung ke keluarga.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.primary }]}
            activeOpacity={0.8}
            onPress={handleJoin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {currentUser ? 'Minta Bergabung' : 'Masuk untuk minta bergabung'}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: Spacing.two,
    textAlign: 'center',
  },
  body: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.six,
    lineHeight: 24,
  },
  button: {
    paddingVertical: Spacing.three,
    borderRadius: 999,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
