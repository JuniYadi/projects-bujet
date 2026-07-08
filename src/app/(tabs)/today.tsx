import { StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { ExpenseList } from '@/components/expense-list';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';

export default function TodayScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayExpenses = useMemo(
    () => expenses.filter((e) => e.createdDay === todayStr),
    [expenses, todayStr],
  );
  const todayTotal = useMemo(
    () => todayExpenses.reduce((sum, e) => sum + e.amount, 0),
    [todayExpenses],
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: theme.text }]}>Hari ini</Text>
      </View>

      <TotalCard label="Total Hari Ini" total={todayTotal} />

      <View style={styles.inputArea}>
        <View style={[styles.inputBox, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <Text style={[styles.inputPlaceholder, { color: theme.textSecondary }]}>
            Nasi goreng 25000
          </Text>
        </View>
      </View>

      <ExpenseList
        expenses={todayExpenses}
        emptyText="Belum ada pengeluaran hari ini"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: Spacing.three,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
  },
  inputArea: {
    marginBottom: Spacing.three,
  },
  inputBox: {
    padding: Spacing.three,
    borderRadius: 20,
    borderWidth: 1,
  },
  inputPlaceholder: {
    fontSize: 16,
  },
});
