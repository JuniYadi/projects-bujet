import { StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { CategoryRow } from '@/components/category-row';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import type { Category, Category as CategoryType } from '@/types';

function startOfIsoWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? 6 : day - 1);
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

type CategoryTotal = { category: Category; total: number; percentage: number };

export default function WeekScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);

  const { weekTotal, categories, daily } = useMemo(() => {
    const now = new Date();
    const weekStart = startOfIsoWeek(now);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weekExpenses = expenses.filter((e) => {
      const d = new Date(e.createdDay);
      return d >= weekStart && d < weekEnd;
    });

    const weekTotal = weekExpenses.reduce((sum, e) => sum + e.amount, 0);

    const catMap = new Map<CategoryType, number>();
    for (const e of weekExpenses) {
      catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amount);
    }
    const categories: CategoryTotal[] = Array.from(catMap.entries())
      .map(([category, total]) => ({
        category,
        total,
        percentage: weekTotal > 0 ? Math.round((total / weekTotal) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const daily: { day: string; total: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const key = getDayKey(d);
      const dayTotal = weekExpenses
        .filter((e) => e.createdDay === key)
        .reduce((sum, e) => sum + e.amount, 0);
      daily.push({ day: key, total: dayTotal });
    }

    return { weekTotal, categories, daily };
  }, [expenses]);

  const dayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Minggu ini</Text>
      </View>

      <TotalCard label="Total Minggu Ini" total={weekTotal} />

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Per Hari</Text>
      <View style={styles.dailyRow}>
        {daily.map((d, i) => (
          <View key={d.day} style={styles.dayCol}>
            <View
              style={[
                styles.dayBar,
                {
                  height: weekTotal > 0 ? Math.max(4, (d.total / weekTotal) * 80) : 4,
                  backgroundColor: theme.primary,
                },
              ]}
            />
            <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>
              {dayLabels[i]}
            </Text>
          </View>
        ))}
      </View>

      {categories.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Kategori</Text>
          {categories.map((c) => (
            <CategoryRow key={c.category} category={c.category} total={c.total} percentage={c.percentage} />
          ))}
        </>
      )}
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.two,
    marginTop: Spacing.three,
  },
  dailyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 100,
    marginBottom: Spacing.three,
  },
  dayCol: {
    alignItems: 'center',
    flex: 1,
  },
  dayBar: {
    width: 24,
    borderRadius: 12,
    marginBottom: Spacing.one,
  },
  dayLabel: {
    fontSize: 12,
  },
});
