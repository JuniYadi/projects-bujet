import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, Pressable, Alert, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { AppleLogo, GoogleLogo } from '@/components/icons';
import { useTheme } from '@/hooks/use-theme';
import {
  signInWithApple,
  signInWithGoogle,
  signInWithOtp,
  verifyOtp,
  AuthProviderUnavailableError,
} from '@/lib/auth';
import { hydrateSignedInState } from '@/lib/app-bootstrap';

function OtpBoxInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
  const inputRef = useRef<TextInput>(null);
  const boxes = Array.from({ length: 6 });

  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpBoxRow}>
      {/* Hidden real input — positioned absolutely, off-screen */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        caretHidden
        style={styles.otpHiddenInput}
        editable={!disabled}
        autoFocus
      />
      {boxes.map((_, i) => {
        const char = value[i] ?? '';
        const isFocused = value.length === i;
        return (
          <View
            key={i}
            style={[
              styles.otpBox,
              isFocused && styles.otpBoxFocused,
              char ? styles.otpBoxFilled : null,
            ]}
          >
            <Text style={styles.otpBoxChar}>{char}</Text>
          </View>
        );
      })}
    </Pressable>
  );
}

export default function OnboardingScreen() {
  const theme = useTheme();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Auto-submit when 6 digits entered
  useEffect(() => {
    if (otp.length === 6 && step === 'otp' && !verifying) {
      handleVerifyOtp();
    }
  }, [otp]);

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
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.logoBackdrop}>
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.logoImage}
                contentFit="contain"
                accessibilityLabel="Bujet logo"
              />
            </View>
            <Text style={styles.appName}>Bujet</Text>
            <Text style={styles.tagline}>Family money, minus the drama.</Text>
          </View>

          <Text style={styles.title}>Catat pengeluaran secepat chat.</Text>
          <Text style={styles.description}>
            Ketik apa yang kamu beli dan nominalnya. Bujet akan merapikannya.
          </Text>

          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>⚡ 3-detik</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>👨‍👩‍👧 Shared</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>🔒 Privat</Text>
            </View>
          </View>

          <View style={styles.buttons}>
            {/* Magic link — primary action, top */}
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
                <OtpBoxInput value={otp} onChange={setOtp} disabled={verifying} />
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

            {/* Divider */}
            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
              <Text style={[styles.dividerText, { color: theme.textSecondary }]}>atau</Text>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
            </View>

            {/* Icon-only social buttons — bottom */}
            <View style={styles.socialRow}>
              <TouchableOpacity
                style={[styles.iconButton, styles.appleIconButton]}
                activeOpacity={0.8}
                onPress={handleAppleSignIn}
                accessibilityLabel="Masuk dengan Apple"
              >
                <AppleLogo size={24} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.iconButton, styles.googleIconButton]}
                activeOpacity={0.8}
                onPress={handleGoogleSignIn}
                accessibilityLabel="Masuk dengan Google"
              >
                <GoogleLogo size={24} />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: Spacing.four,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.four,
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  logoBackdrop: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.light.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  logoImage: {
    width: 80,
    height: 80,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.light.text,
    letterSpacing: -0.5,
    marginBottom: Spacing.half,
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
    marginBottom: Spacing.two,
  },
  pillRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  pill: {
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: Radius.button,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  pillText: {
    fontSize: 13,
    color: Colors.light.text,
    fontWeight: '600',
  },
  buttons: {
    gap: Spacing.two,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  iconButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleIconButton: {
    backgroundColor: '#000',
  },
  googleIconButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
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
    backgroundColor: '#FFFFFF',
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
    marginTop: Spacing.three,
  },
  backLink: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600',
  },
  otpBoxRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  otpHiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  otpBox: {
    width: 46,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  otpBoxFocused: {
    borderColor: Colors.light.primary,
  },
  otpBoxFilled: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundSelected,
  },
  otpBoxChar: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
});
