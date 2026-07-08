import { StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { signOut } from '@/lib/auth';

export default function SettingsScreen() {
  const theme = useTheme();
  const currentUser = useAppStore((s) => s.currentUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  async function handleSignOut() {
    try {
      await signOut();
      setCurrentUser(null);
      router.replace('/(onboarding)');
    } catch {
      Alert.alert('Error', 'Gagal keluar.');
    }
  }

  return (
    <Screen>
      <Text style={[styles.title, { color: theme.text }]}>Pengaturan</Text>

      {currentUser && (
        <ThemedView type="surface" style={styles.card}>
          <Text style={[styles.userName, { color: theme.text }]} selectable>
            {currentUser.name}
          </Text>
          {currentUser.email && (
            <Text style={[styles.userEmail, { color: theme.textSecondary }]} selectable>
              {currentUser.email}
            </Text>
          )}
        </ThemedView>
      )}

      <TouchableOpacity
        style={[styles.link, { borderColor: theme.border }]}
        onPress={() => router.push('/(onboarding)/privacy')}
      >
        <Text style={[styles.linkText, { color: theme.text }]}>Kebijakan Privasi</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.signOutButton, { backgroundColor: theme.danger }]}
        activeOpacity={0.8}
        onPress={handleSignOut}
      >
        <Text style={styles.signOutText}>Keluar</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.three,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 14,
    marginTop: 2,
  },
  link: {
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    marginBottom: Spacing.three,
  },
  linkText: {
    fontSize: 16,
  },
  signOutButton: {
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  signOutText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
