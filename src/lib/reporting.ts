import type { Expense, Category } from '@/types';

export type CategoryTotal = {
  category: Category;
  total: number;
  percentage: number;
};

export function startOfIsoWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? 6 : day - 1);
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function summarizeToday(
  expenses: Expense[],
  day: string,
): { total: number; expenses: Expense[] } {
  const todays = expenses.filter((e) => e.createdDay === day);
  return {
    total: todays.reduce((sum, e) => sum + e.amount, 0),
    expenses: todays,
  };
}

export function summarizeWeek(
  expenses: Expense[],
  date: Date,
): {
  total: number;
  daily: { day: string; total: number }[];
  categories: CategoryTotal[];
} {
  const weekStart = startOfIsoWeek(date);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const weekExpenses = expenses.filter((e) => {
    const d = new Date(e.createdDay);
    return d >= weekStart && d < weekEnd;
  });

  const total = weekExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Daily breakdown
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

  // Category breakdown
  const catTotals: Record<Category, number> = {
    food: 0,
    groceries: 0,
    transport: 0,
    bills: 0,
    shopping: 0,
    other: 0,
  };
  for (const e of weekExpenses) {
    catTotals[e.category] += e.amount;
  }
  const categories: CategoryTotal[] = Object.entries(catTotals)
    .filter(([, t]) => t > 0)
    .map(([category, t]) => ({
      category: category as Category,
      total: t,
      percentage: total > 0 ? Math.round((t / total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return { total, daily, categories };
}

export function summarizeMonth(
  expenses: Expense[],
  date: Date,
): {
  total: number;
  topCategory: CategoryTotal | null;
  categories: CategoryTotal[];
  weekly: { weekStart: string; total: number }[];
} {
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);

  const monthExpenses = expenses.filter((e) => {
    const d = new Date(e.createdDay);
    return d >= monthStart && d <= monthEnd;
  });

  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Category totals
  const catTotals: Record<Category, number> = {
    food: 0,
    groceries: 0,
    transport: 0,
    bills: 0,
    shopping: 0,
    other: 0,
  };
  for (const e of monthExpenses) {
    catTotals[e.category] += e.amount;
  }
  const categories: CategoryTotal[] = Object.entries(catTotals)
    .filter(([, t]) => t > 0)
    .map(([category, t]) => ({
      category: category as Category,
      total: t,
      percentage: total > 0 ? Math.round((t / total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const topCategory = categories[0] ?? null;

  // Weekly breakdown
  const weekMap: Record<string, number> = {};
  for (const e of monthExpenses) {
    const wk = getDayKey(startOfIsoWeek(new Date(e.createdDay)));
    weekMap[wk] = (weekMap[wk] ?? 0) + e.amount;
  }
  const weekly = Object.entries(weekMap)
    .map(([weekStart, wTotal]) => ({ weekStart, total: wTotal }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

  return { total, topCategory, categories, weekly };
}
