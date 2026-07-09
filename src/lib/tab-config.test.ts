import { describe, it, expect } from 'bun:test';
import { TAB_CONFIG } from '@/lib/tab-config';

describe('TAB_CONFIG', () => {
  it('has exactly five tabs', () => {
    expect(Object.keys(TAB_CONFIG)).toHaveLength(5);
  });

  it('each tab has a non-empty label, iOS symbol, Android symbol, and web symbol', () => {
    for (const [key, tab] of Object.entries(TAB_CONFIG)) {
      expect(key).toBeTruthy();
      expect(tab.label).toBeTruthy();
      expect(typeof tab.label).toBe('string');
      expect(tab.ios).toBeTruthy();
      expect(typeof tab.ios).toBe('string');
      expect(tab.android).toBeTruthy();
      expect(typeof tab.android).toBe('string');
      expect(tab.web).toBeTruthy();
      expect(typeof tab.web).toBe('string');
    }
  });

  it('includes today, week, month, family, and pro tabs', () => {
    expect(TAB_CONFIG).toHaveProperty('today');
    expect(TAB_CONFIG).toHaveProperty('week');
    expect(TAB_CONFIG).toHaveProperty('month');
    expect(TAB_CONFIG).toHaveProperty('family');
    expect(TAB_CONFIG).toHaveProperty('pro');
  });

  it('uses mock-aligned English labels', () => {
    expect(TAB_CONFIG.today.label).toBe('Today');
    expect(TAB_CONFIG.week.label).toBe('Week');
    expect(TAB_CONFIG.month.label).toBe('Month');
    expect(TAB_CONFIG.family.label).toBe('Family');
    expect(TAB_CONFIG.pro.label).toBe('Pro');
  });
});
