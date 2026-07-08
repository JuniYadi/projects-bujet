import { FlatList, StyleSheet, Text } from 'react-native';

import { ExpenseCard } from '@/components/expense-card';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Expense } from '@/types';

type ExpenseListProps = {
  expenses: Expense[];
  emptyText?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function ExpenseList({
  expenses,
  emptyText = 'Belum ada pengeluaran',
  refreshing,
  onRefresh,
}: ExpenseListProps) {
  const theme = useTheme();

  if (expenses.length === 0) {
    return (
      <Text style={[styles.empty, { color: theme.textSecondary }]}>{emptyText}</Text>
    );
  }

  return (
    <FlatList
      data={expenses}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ExpenseCard expense={item} />}
      contentContainerStyle={styles.list}
      refreshing={refreshing}
      onRefresh={onRefresh}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: Spacing.six,
  },
  empty: {
    textAlign: 'center',
    fontSize: 16,
    marginTop: Spacing.six,
  },
});
