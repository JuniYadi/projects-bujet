import { StyleSheet, View, Text } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '@/lib/categories';
import type { Expense } from '@/types';
import { useTheme } from '@/hooks/use-theme';

function formatRupiah(n: number): string {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

type ExpenseCardProps = {
  expense: Expense;
};

export function ExpenseCard({ expense }: ExpenseCardProps) {
  const theme = useTheme();

  return (
    <ThemedView type="surface" style={styles.card}>
      <View style={styles.left}>
        <View style={[styles.emojiBox, { backgroundColor: theme.backgroundSelected }]}>
          <Text style={styles.emoji}>{CATEGORY_EMOJI[expense.category]}</Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.item, { color: theme.text }]} selectable>
            {expense.item}
          </Text>
          <Text style={[styles.category, { color: theme.textSecondary }]}>
            {CATEGORY_LABELS[expense.category]}
          </Text>
        </View>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: theme.text }]}>{formatRupiah(expense.amount)}</Text>
        <Text style={[styles.member, { color: theme.textSecondary }]}>{expense.memberName}</Text>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.two,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emojiBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
  emoji: {
    fontSize: 22,
  },
  info: {
    flex: 1,
  },
  item: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  category: {
    fontSize: 13,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  member: {
    fontSize: 12,
  },
});
