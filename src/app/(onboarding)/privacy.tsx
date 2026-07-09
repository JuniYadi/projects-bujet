import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';

export default function PrivacyScreen() {
  return (
    <Screen style={styles.screen}>
      <Text style={styles.title}>Privasi</Text>
      <Text style={styles.body}>
        Bujet dirancang untuk menjaga privasi kamu.
      </Text>

      <View style={styles.cards}>
        <ThemedView type="surface" style={styles.card}>
          <Text style={styles.cardTitle}>Encrypted on device</Text>
          <Text style={styles.cardBody}>
            Data kamu dienkripsi sebelum dikirim ke server. Kami tidak bisa membaca catatan kamu.
          </Text>
        </ThemedView>

        <ThemedView type="surface" style={styles.card}>
          <Text style={styles.cardTitle}>Reports still work</Text>
          <Text style={styles.cardBody}>
            Total dan kategori tetap bisa dihitung tanpa membaca detail belanjaan kamu.
          </Text>
        </ThemedView>

        <ThemedView type="surface" style={styles.card}>
          <Text style={styles.cardTitle}>Safer family invites</Text>
          <Text style={styles.cardBody}>
            Undangan keluarga tidak membocorkan kunci enkripsi. Hanya anggota yang disetujui bisa mengakses.
          </Text>
        </ThemedView>
      </View>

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
    marginBottom: Spacing.two,
    textAlign: 'center',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.five,
  },
  cards: {
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: Spacing.half,
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.textSecondary,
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
