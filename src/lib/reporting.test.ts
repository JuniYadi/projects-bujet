import { describe, it, expect, mock } from 'bun:test';

mock.module('react-native', () => ({}));
mock.module('react-native-get-random-values', () => ({
  randomBytes: () => new Uint8Array(32),
  getRandomValues: (arr: Uint8Array) => arr,
}));

import { startOfIsoWeek, getDayKey, summarizeToday, summarizeWeek, summarizeMonth } from '@/lib/reporting';
import type { Expense } from '@/types';

function makeExpense(overrides: Partial<Expense>): Expense {
  return {
    id: 'test',
    familyId: null,
    userId: 'user-1',
    memberName: 'Test',
    item: 'test',
    rawInput: 'test',
    note: null,
    amount: 0,
    category: 'other',
    createdDay: '2026-07-09',
    createdAt: '2026-07-09T00:00:00Z',
    syncStatus: 'synced',
    ...overrides,
  };
}

describe('reporting', () => {
  it('ISO week starts on Monday', () => {
    const monday = new Date('2026-07-06T00:00:00');
    const weekStart = startOfIsoWeek(monday);
    expect(weekStart.getDay()).toBe(1);
    expect(getDayKey(weekStart)).toBe('2026-07-06');

    const saturday = new Date('2026-07-11T00:00:00');
    const ws2 = startOfIsoWeek(saturday);
    expect(ws2.getDay()).toBe(1);
    expect(getDayKey(ws2)).toBe('2026-07-06');
  });

  it('summarizeToday filters exact day', () => {
    const today = '2026-07-09';
    const expenses = [
      makeExpense({ createdDay: today, amount: 10000 }),
      makeExpense({ createdDay: '2026-07-08', amount: 20000 }),
      makeExpense({ createdDay: today, amount: 15000 }),
    ];

    const result = summarizeToday(expenses, today);
    expect(result.total).toBe(25000);
    expect(result.expenses).toHaveLength(2);
  });

  it('summarizeWeek has seven daily entries', () => {
    const date = new Date('2026-07-09');
    const expenses = [
      makeExpense({ createdDay: '2026-07-06', amount: 10000 }),
      makeExpense({ createdDay: '2026-07-09', amount: 20000 }),
    ];

    const result = summarizeWeek(expenses, date);
    expect(result.daily).toHaveLength(7);
    expect(result.total).toBe(30000);
  });

  it('summarizeMonth top category percentage rounds to integer', () => {
    const date = new Date('2026-07-09');
    const expenses = [
      makeExpense({ category: 'food', amount: 30000, createdDay: '2026-07-01' }),
      makeExpense({ category: 'food', amount: 20000, createdDay: '2026-07-05' }),
      makeExpense({ category: 'transport', amount: 50000, createdDay: '2026-07-10' }),
    ];

    const result = summarizeMonth(expenses, date);
    expect(result.topCategory).not.toBeNull();
    if (result.topCategory) {
      expect(result.topCategory.percentage).toBe(50);
    }
    expect(result.categories.length).toBeGreaterThanOrEqual(2);
    expect(result.weekly.length).toBeGreaterThanOrEqual(1);
  });
});
