import { StyleSheet, Text, TouchableOpacity, Alert, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function ProScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Bujet Pro</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Fitur tambahan untuk keluarga.
        </Text>
      </View>

      <ThemedView type="surface" style={styles.card}>
        <Text style={[styles.featureTitle, { color: theme.text }]}>Laporan Lebih Lengkap</Text>
        <Text style={[styles.featureBody, { color: theme.textSecondary }]}>
          Grafik pengeluaran per kategori, ekspor data, dan riwayat tak terbatas.
        </Text>
      </ThemedView>

      <ThemedView type="surface" style={styles.card}>
        <Text style={[styles.featureTitle, { color: theme.text }]}>Anggaran Bulanan</Text>
        <Text style={[styles.featureBody, { color: theme.textSecondary }]}>
          Tetapkan batas pengeluaran per kategori dan dapatkan notifikasi.
        </Text>
      </ThemedView>

      <ThemedView type="surface" style={styles.card}>
        <Text style={[styles.featureTitle, { color: theme.text }]}>Prioritas Dukungan</Text>
        <Text style={[styles.featureBody, { color: theme.textSecondary }]}>
          Bantuan prioritas dan fitur request langsung ke tim.
        </Text>
      </ThemedView>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        activeOpacity={0.8}
        onPress={() => Alert.alert('Coming after MVP validation.')}
      >
        <Text style={styles.buttonText}>Start free trial</Text>
      </TouchableOpacity>

      <Text style={[styles.footer, { color: theme.textSecondary }]}>
        Gratis selama masa MVP. Tidak ada kewajiban.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: Spacing.three,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    marginTop: Spacing.half,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.two,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.half,
  },
  featureBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
    marginTop: Spacing.four,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  footer: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
