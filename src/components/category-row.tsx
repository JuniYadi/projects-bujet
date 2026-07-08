import { StyleSheet, Text, View } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '@/lib/categories';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from '@/types';

function formatRupiah(n: number): string {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

type CategoryRowProps = {
  category: Category;
  total: number;
  percentage: number;
  onPress?: () => void;
};

export function CategoryRow({ category, total, percentage }: CategoryRowProps) {
  const theme = useTheme();

  return (
    <ThemedView type="surface" style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.emoji}>{CATEGORY_EMOJI[category]}</Text>
        <View>
          <Text style={[styles.name, { color: theme.text }]}>{CATEGORY_LABELS[category]}</Text>
          <Text style={[styles.percent, { color: theme.textSecondary }]}>
            {percentage}%
          </Text>
        </View>
      </View>
      <View style={[styles.barBg, { backgroundColor: theme.backgroundSelected }]}>
        <View
          style={[
            styles.barFill,
            {
              width: `${Math.min(percentage, 100)}%`,
              backgroundColor: theme.primary,
            },
          ]}
        />
      </View>
      <Text style={[styles.amount, { color: theme.text }]}>{formatRupiah(total)}</Text>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.two,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 140,
  },
  emoji: {
    fontSize: 22,
    marginRight: Spacing.two,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  percent: {
    fontSize: 12,
  },
  barBg: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    marginHorizontal: Spacing.two,
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    borderRadius: 4,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    width: 100,
    textAlign: 'right',
  },
});
