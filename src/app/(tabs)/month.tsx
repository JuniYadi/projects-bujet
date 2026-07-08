import { StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { CategoryRow } from '@/components/category-row';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { CATEGORY_LABELS } from '@/lib/categories';
import type { Category } from '@/types';

type CategoryTotal = { category: Category; total: number; percentage: number };

export default function MonthScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);

  const { monthTotal, categories, weekly, topCategory, topThree } = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const monthExpenses = expenses.filter((e) => {
      const d = new Date(e.createdDay);
      return d >= monthStart && d <= monthEnd;
    });

    const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

    const catMap = new Map<Category, number>();
    for (const e of monthExpenses) {
      catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amount);
    }
    const categories: CategoryTotal[] = Array.from(catMap.entries())
      .map(([category, total]) => ({
        category,
        total,
        percentage: monthTotal > 0 ? Math.round((total / monthTotal) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const topCategory = categories[0] ?? null;
    const topThree = categories.slice(0, 3);

    // Weekly breakdown
    function startOfIsoWeek(date: Date): Date {
      const d = new Date(date);
      const day = d.getDay();
      const diff = (day === 0 ? 6 : day - 1);
      d.setDate(d.getDate() - diff);
      d.setHours(0, 0, 0, 0);
      return d;
    }

    const weekMap = new Map<string, number>();
    for (const e of monthExpenses) {
      const wk = getDayKey(startOfIsoWeek(new Date(e.createdDay)));
      weekMap.set(wk, (weekMap.get(wk) ?? 0) + e.amount);
    }
    const weekly = Array.from(weekMap.entries())
      .map(([weekStart, total]) => ({ weekStart, total }))
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

    return { monthTotal, categories, weekly, topCategory, topThree };
  }, [expenses]);

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Bulan ini</Text>
      </View>

      <TotalCard label="Total Bulan Ini" total={monthTotal} />

      {topCategory && (
        <Text style={[styles.topSentence, { color: theme.text }]}>
          {CATEGORY_LABELS[topCategory.category]}: {topCategory.percentage}% bulan ini
        </Text>
      )}

      {topThree.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Uang lari kemana?</Text>
          {topThree.map((c) => (
            <CategoryRow key={c.category} category={c.category} total={c.total} percentage={c.percentage} />
          ))}
        </>
      )}

      {categories.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Semua Kategori</Text>
          {categories.map((c) => (
            <CategoryRow key={c.category} category={c.category} total={c.total} percentage={c.percentage} />
          ))}
        </>
      )}

      {weekly.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Per Minggu</Text>
          {weekly.map((w) => (
            <View key={w.weekStart} style={styles.weekRow}>
              <Text style={[styles.weekLabel, { color: theme.textSecondary }]}>
                Mulai {w.weekStart}
              </Text>
              <Text style={[styles.weekTotal, { color: theme.text }]}>
                Rp {w.total.toLocaleString('id-ID')}
              </Text>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

function getDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: Spacing.three,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  topSentence: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.three,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.two,
    marginTop: Spacing.three,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  weekLabel: {
    fontSize: 14,
  },
  weekTotal: {
    fontSize: 14,
    fontWeight: '700',
  },
});
