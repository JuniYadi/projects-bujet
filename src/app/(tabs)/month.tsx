import { StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { TotalCard } from '@/components/total-card';
import { CategoryRow } from '@/components/category-row';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { summarizeMonth } from '@/lib/reporting';
import { CATEGORY_LABELS } from '@/lib/categories';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export default function MonthScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);

  const { monthTotal, categories, weekly, topCategory, topThree } = useMemo(
    () => summarizeMonth(expenses, new Date()),
    [expenses],
  );

  const now = new Date();
  const monthName = MONTH_NAMES[now.getMonth()];
  const topCatLabel = topCategory ? CATEGORY_LABELS[topCategory.category] : null;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>This month</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Kemana uang kita bulan ini?
        </Text>
      </View>

      <TotalCard label={`Total ${monthName}`} total={monthTotal} />

      {/* Top category card */}
      {topCategory && (
        <View style={styles.topSentence}>
          <Text style={[styles.topCatText, { color: theme.text }]}>
            Paling banyak untuk{' '}
            <Text style={{ fontWeight: '700' }}>{topCatLabel}</Text>
          </Text>
          <Text style={[styles.topCatSub, { color: theme.textSecondary }]}>
            {topCategory.percentage.toFixed(0)}% pengeluaran
          </Text>
        </View>
      )}

      {/* Weekly breakdown */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Per Minggu
      </Text>
      {weekly.map((w) => (
        <View key={w.weekStart} style={styles.weekRow}>
          <Text style={[styles.weekLabel, { color: theme.text }]}>
            Minggu {new Date(w.weekStart + 'T00:00:00').getDate()}
          </Text>
          <Text style={[styles.weekTotal, { color: theme.primary }]}>
            Rp {w.total.toLocaleString('id-ID')}
          </Text>
        </View>
      ))}

      {/* Category mix card */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Campuran Kategori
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
  topSentence: {
    marginTop: Spacing.two,
    marginBottom: Spacing.three,
  },
  topCatText: {
    fontSize: 20,
    lineHeight: 28,
  },
  topCatSub: {
    fontSize: 15,
    marginTop: Spacing.half,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
  weekLabel: {
    fontSize: 15,
  },
  weekTotal: {
    fontSize: 15,
    fontWeight: '600',
  },
});
