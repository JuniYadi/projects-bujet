import { StyleSheet, Text, View } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function formatRupiah(n: number): string {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

type TotalCardProps = {
  label: string;
  total: number;
  subtitle?: string;
};

export function TotalCard({ label, total, subtitle }: TotalCardProps) {
  const theme = useTheme();

  return (
    <ThemedView type="surface" style={styles.card}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.total, { color: theme.text }]}>{formatRupiah(total)}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.four,
    borderRadius: Radius.card,
    marginBottom: Spacing.three,
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.one,
  },
  total: {
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: Spacing.half,
  },
});
