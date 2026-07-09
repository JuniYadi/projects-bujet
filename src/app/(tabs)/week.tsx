import { StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { CategoryRow } from '@/components/category-row';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { summarizeWeek, getDayKey } from '@/lib/reporting';

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function WeekScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);

  const { weekTotal, daily, categories } = useMemo(
    () => summarizeWeek(expenses, new Date()),
    [expenses],
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>This week</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          A quick look, no spreadsheet energy.
        </Text>
      </View>

      <TotalCard label="Total Minggu Ini" total={weekTotal} />

      {/* Daily bar chart */}
      <View style={styles.dailyRow}>
        {daily.map((d) => {
          const dayDate = new Date(d.day + 'T00:00:00');
          const label = dayLabels[dayDate.getDay()];
          const maxTotal = Math.max(...daily.map((x) => x.total), 1);
          const barHeight = Math.max((d.total / maxTotal) * 80, 4);
          return (
            <View key={d.day} style={styles.dayCol}>
              <View
                style={[
                  styles.dayBar,
                  {
                    height: barHeight,
                    backgroundColor: theme.primary,
                  },
                ]}
              />
              <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Category breakdown */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Kategori
      </Text>
      {categories.map((cat) => (
        <CategoryRow
          key={cat.category}
          category={cat.category}
          total={cat.total}
          percentage={cat.percentage}
        />
      ))}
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  dailyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 100,
    marginTop: Spacing.two,
    paddingBottom: Spacing.one,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  dayBar: {
    width: 20,
    borderRadius: 10,
    minHeight: 4,
  },
  dayLabel: {
    fontSize: 12,
    marginTop: Spacing.half,
  },
});
