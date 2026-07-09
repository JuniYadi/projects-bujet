import { StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { signOut } from '@/lib/auth';
import { clearSignedInState } from '@/lib/app-bootstrap';

export default function SettingsScreen() {
  const theme = useTheme();
  const currentUser = useAppStore((s) => s.currentUser);

  async function handleSignOut() {
    try {
      await signOut();
      clearSignedInState();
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
        onPress={() => {}}
      >
        <Text style={[styles.linkText, { color: theme.text }]}>Family settings</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.link, { borderColor: theme.border }]}
        onPress={() => Alert.alert('Coming after MVP validation.')}
      >
        <Text style={[styles.linkText, { color: theme.text }]}>Pro plan</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.link, { borderColor: theme.border }]}
        onPress={() => {}}
      >
        <Text style={[styles.linkText, { color: theme.text }]}>Weekly summary</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.link, { borderColor: theme.border }]}
        onPress={() => router.push('/(onboarding)/privacy')}
      >
        <Text style={[styles.linkText, { color: theme.text }]}>Privacy</Text>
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
    marginBottom: Spacing.two,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 14,
    marginTop: Spacing.half,
  },
  link: {
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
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
    marginTop: Spacing.four,
  },
  signOutText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
