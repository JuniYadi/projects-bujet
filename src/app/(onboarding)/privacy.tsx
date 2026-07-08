import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';

export default function PrivacyScreen() {
  return (
    <Screen style={styles.screen}>
      <Text style={styles.title}>Privasi</Text>
      <Text style={styles.body}>
        Bujet mengenkripsi apa yang kamu beli dan catatan kamu. Kami hanya menyimpan data
        minimal yang diperlukan untuk menghitung total dan laporan.
      </Text>
      <TouchableOpacity
        style={styles.button}
        activeOpacity={0.8}
        onPress={() => router.replace('/(tabs)/today')}
      >
        <Text style={styles.buttonText}>Lanjut</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.primary,
    marginBottom: Spacing.four,
    textAlign: 'center',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.six,
  },
  button: {
    backgroundColor: Colors.light.primary,
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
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
