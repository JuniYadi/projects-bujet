import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  signInWithApple,
  signInWithGoogle,
  signInWithOtp,
  verifyOtp,
  AuthProviderUnavailableError,
} from '@/lib/auth';
import { hydrateSignedInState } from '@/lib/app-bootstrap';

export default function OnboardingScreen() {
  const theme = useTheme();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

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

  async function handleSendOtp() {
    if (!email.trim()) {
      Alert.alert('Info', 'Masukkan alamat email.');
      return;
    }
    setSending(true);
    try {
      await signInWithOtp(email.trim());
      setStep('otp');
    } catch (e) {
      Alert.alert('Error', 'Gagal mengirim kode. Coba lagi.');
    } finally {
      setSending(false);
    }
  }

  async function handleVerifyOtp() {
    if (!otp.trim()) {
      Alert.alert('Info', 'Masukkan kode yang dikirim ke email.');
      return;
    }
    setVerifying(true);
    try {
      const user = await verifyOtp(email.trim(), otp.trim());
      await hydrateSignedInState(user);
      router.replace((next ?? '/(onboarding)/privacy') as any);
    } catch (e) {
      Alert.alert('Error', 'Kode tidak valid. Coba lagi.');
    } finally {
      setVerifying(false);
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

        <View style={styles.divider}>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          <Text style={[styles.dividerText, { color: theme.textSecondary }]}>atau</Text>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        </View>

        {step === 'email' ? (
          <View style={styles.emailSection}>
            <TextInput
              style={[styles.emailInput, { color: theme.text, borderColor: theme.border }]}
              placeholder="Email"
              placeholderTextColor={theme.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!sending}
            />
            <TouchableOpacity
              style={[styles.otpButton, { backgroundColor: theme.primary }]}
              activeOpacity={0.8}
              onPress={handleSendOtp}
              disabled={sending}
            >
              <Text style={styles.otpButtonText}>{sending ? 'Mengirim...' : 'Kirim Kode'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emailSection}>
            <Text style={[styles.otpSentText, { color: theme.textSecondary }]}>
              Kode dikirim ke {email}
            </Text>
            <TextInput
              style={[styles.emailInput, { color: theme.text, borderColor: theme.border }]}
              placeholder="Kode 6 digit"
              placeholderTextColor={theme.textSecondary}
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
              editable={!verifying}
            />
            <TouchableOpacity
              style={[styles.otpButton, { backgroundColor: theme.primary }]}
              activeOpacity={0.8}
              onPress={handleVerifyOtp}
              disabled={verifying}
            >
              <Text style={styles.otpButtonText}>{verifying ? 'Memverifikasi...' : 'Verifikasi'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setStep('email'); setOtp(''); }}>
              <Text style={[styles.backLink, { color: theme.primary }]}>Ganti email</Text>
            </TouchableOpacity>
          </View>
        )}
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
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.two,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: Spacing.two,
    fontSize: 14,
  },
  emailSection: {
    gap: Spacing.two,
  },
  emailInput: {
    borderWidth: 1,
    borderRadius: Radius.button,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    fontSize: 17,
    minHeight: Spacing.touchTarget,
  },
  otpButton: {
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  otpButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  otpSentText: {
    fontSize: 14,
    textAlign: 'center',
  },
  backLink: {
    fontSize: 14,
    textAlign: 'center',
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
