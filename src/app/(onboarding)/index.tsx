import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { signInWithApple, signInWithGoogle, AuthProviderUnavailableError } from '@/lib/auth';
import { getOrCreateDeviceKey } from '@/lib/device-keys';
import { useAppStore } from '@/stores/app-store';

export default function OnboardingScreen() {
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  async function handleAppleSignIn() {
    try {
      const user = await signInWithApple();
      setCurrentUser({ id: user.id, name: user.user_metadata?.full_name ?? user.email ?? 'Pengguna', email: user.email });
      await getOrCreateDeviceKey(user.id);
      router.replace('/(onboarding)/privacy');
    } catch (e) {
      if (e instanceof AuthProviderUnavailableError) {
        Alert.alert('Info', e.message);
      } else {
        Alert.alert('Error', 'Gagal masuk dengan Apple.');
      }
    }
  }

  async function handleGoogleSignIn() {
    try {
      const user = await signInWithGoogle();
      setCurrentUser({ id: user.id, name: user.user_metadata?.full_name ?? user.email ?? 'Pengguna', email: user.email });
      await getOrCreateDeviceKey(user.id);
      router.replace('/(onboarding)/privacy');
    } catch (e) {
      if (e instanceof AuthProviderUnavailableError) {
        Alert.alert('Info', e.message);
      } else {
        Alert.alert('Error', 'Gagal masuk dengan Google.');
      }
    }
  }

  return (
    <Screen style={styles.screen}>
      <View style={styles.hero}>
        <Text style={styles.title}>Bujet</Text>
        <Text style={styles.subtitle}>Catat pengeluaran secepat chat.</Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={[styles.authButton, styles.appleButton]}
          activeOpacity={0.8}
          onPress={handleAppleSignIn}
        >
          <Text style={styles.appleButtonText}>Masuk dengan Apple</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.authButton, styles.googleButton]}
          activeOpacity={0.8}
          onPress={handleGoogleSignIn}
        >
          <Text style={styles.googleButtonText}>Masuk dengan Google</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.six * 2,
  },
  title: {
    fontSize: 48,
    fontWeight: '700',
    color: Colors.light.primary,
    marginBottom: Spacing.two,
  },
  subtitle: {
    fontSize: 18,
    color: Colors.light.textSecondary,
    textAlign: 'center',
  },
  buttons: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  authButton: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.button,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  appleButton: {
    backgroundColor: '#000',
  },
  appleButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  googleButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  googleButtonText: {
    color: '#333',
    fontSize: 17,
    fontWeight: '600',
  },
});
