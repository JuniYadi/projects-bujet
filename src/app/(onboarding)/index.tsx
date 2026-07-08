import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';

export default function OnboardingScreen() {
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
          onPress={() => {
            // Will be wired in Phase 2
          }}
        >
          <Text style={[styles.appleButtonText]}>
            Masuk dengan Apple
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.authButton, styles.googleButton]}
          activeOpacity={0.8}
          onPress={() => {
            // Will be wired in Phase 2
          }}
        >
          <Text style={[styles.googleButtonText]}>
            Masuk dengan Google
          </Text>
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
