import { StyleSheet, Text, View, TouchableOpacity, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signInWithApple, signInWithGoogle, AuthProviderUnavailableError } from '@/lib/auth';
import { hydrateSignedInState } from '@/lib/app-bootstrap';

export default function OnboardingScreen() {
  const theme = useTheme();
  const { next } = useLocalSearchParams<{ next?: string }>();

  async function handleAppleSignIn() {
    try {
      const user = await signInWithApple();
      await hydrateSignedInState(user);
      router.replace((next ?? '/(onboarding)/privacy') as any);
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
      await hydrateSignedInState(user);
      router.replace((next ?? '/(onboarding)/privacy') as any);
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
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logoImage}
          contentFit="contain"
          accessibilityLabel="Bujet logo"
        />
        <Text style={styles.tagline}>Family money, minus the drama.</Text>
      </View>

      <Text style={styles.title}>Catat pengeluaran secepat chat.</Text>
      <Text style={styles.description}>
        Ketik apa yang kamu beli dan nominalnya. Bujet akan merapikannya.
      </Text>

      {/* Feature cards */}
      <View style={styles.features}>
        <ThemedView type="surface" style={styles.featureCard}>
          <Text style={[styles.featureTitle, { color: theme.text }]}>3-second input</Text>
          <Text style={[styles.featureBody, { color: theme.textSecondary }]}>Ketik & kirim.</Text>
        </ThemedView>
        <ThemedView type="surface" style={styles.featureCard}>
          <Text style={[styles.featureTitle, { color: theme.text }]}>Shared log</Text>
          <Text style={[styles.featureBody, { color: theme.textSecondary }]}>Semua lihat.</Text>
        </ThemedView>
        <ThemedView type="surface" style={styles.featureCard}>
          <Text style={[styles.featureTitle, { color: theme.text }]}>Private details</Text>
          <Text style={[styles.featureBody, { color: theme.textSecondary }]}>Catatan terenkripsi.</Text>
        </ThemedView>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={[styles.authButton, styles.appleButton]}
          activeOpacity={0.8}
          onPress={handleAppleSignIn}
        >
          <Text style={styles.appleButtonText}>Continue with Apple</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.authButton, styles.googleButton]}
          activeOpacity={0.8}
          onPress={handleGoogleSignIn}
        >
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.startFreeButton, { backgroundColor: theme.primary }]}
        activeOpacity={0.8}
        onPress={Platform.OS === 'ios' ? handleAppleSignIn : handleGoogleSignIn}
      >
        <Text style={styles.startFreeText}>Start free</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.five,
  },
  logoImage: {
    width: 112,
    height: 112,
    marginBottom: Spacing.two,
  },
  tagline: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginTop: Spacing.half,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  description: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    lineHeight: 24,
    marginBottom: Spacing.four,
  },
  features: {
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  featureCard: {
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.half,
  },
  featureBody: {
    fontSize: 14,
  },
  buttons: {
    gap: Spacing.two,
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
  startFreeButton: {
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
    marginTop: Spacing.three,
  },
  startFreeText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
