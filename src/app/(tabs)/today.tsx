import { useState, useMemo, useCallback } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { ExpenseList } from '@/components/expense-list';
import { ExpenseInput } from '@/components/expense-input';
import { ExpenseReviewSheet } from '@/components/expense-review-sheet';
import { ThemedView } from '@/components/themed-view';
import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { saveExpense, fetchExpenses } from '@/modules/expenses/expense-service';
import { track } from '@/lib/analytics';
import type { ParsedExpense } from '@/lib/parser';
import type { Category } from '@/types';

export default function TodayScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);
  const family = useAppStore((s) => s.family);
  const members = useAppStore((s) => s.members);

  const [parsed, setParsed] = useState<ParsedExpense | null>(null);
  const [reviewVisible, setReviewVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayExpenses = useMemo(
    () => expenses.filter((e) => e.createdDay === todayStr),
    [expenses, todayStr],
  );
  const todayTotal = useMemo(
    () => todayExpenses.reduce((sum, e) => sum + e.amount, 0),
    [todayExpenses],
  );

  const handleInputSave = useCallback((parsedExpense: ParsedExpense) => {
    setParsed(parsedExpense);
    setReviewVisible(true);
  }, []);

  const handleReviewSave = useCallback(
    async (edited: {
      item: string;
      amountText: string;
      category: Category;
    }) => {
      if (!parsed) return;

      try {
        await saveExpense({
          item: edited.item,
          rawInput: parsed.rawInput,
          note: null,
          amount: parseInt(edited.amountText.replace(/[^0-9]/g, ''), 10) || 0,
          category: edited.category,
        });
      } catch {
        // saveExpense already updates Zustand optimistically
      }

      if (edited.category !== parsed.category) {
        track('category_corrected');
      }
      track('expense_saved');

      setReviewVisible(false);
      setParsed(null);

      // Fetch latest expenses in background
      setRefreshing(true);
      try {
        await fetchExpenses();
      } finally {
        setRefreshing(false);
      }
    },
    [parsed],
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: theme.text }]}>Hari ini</Text>
      </View>

      <TotalCard label="Total Hari Ini" total={todayTotal} />

      <View style={styles.inputArea}>
        <ExpenseInput onSave={handleInputSave} />
      </View>

      {refreshing && (
        <ActivityIndicator size="small" color={theme.primary} style={styles.spinner} />
      )}

      <ExpenseList
        expenses={todayExpenses}
        emptyText="Belum ada pengeluaran hari ini"
      />

      {/* Family activity card when member exists */}
      {family && members.length > 1 && (
        <ThemedView type="surface" style={styles.activityCard}>
          <Text style={[styles.activityTitle, { color: theme.text }]}>
            Aktivitas Keluarga
          </Text>
          <Text style={[styles.activityBody, { color: theme.textSecondary }]}>
            {members.length} anggota terhubung
          </Text>
        </ThemedView>
      )}

      <ExpenseReviewSheet
        visible={reviewVisible}
        parsed={parsed}
        onSave={handleReviewSave}
        onClose={() => {
          setReviewVisible(false);
          setParsed(null);
        }}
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
  spinner: {
    marginBottom: Spacing.two,
  },
  activityCard: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginTop: Spacing.three,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.half,
  },
  activityBody: {
    fontSize: 14,
  },
});
