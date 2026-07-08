import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Category } from '@/types';

const STORAGE_KEY = 'bujet.learnedCategoryRules.v1';

export type LearnedRules = Record<string, Category>;

/**
 * Load learned category rules from AsyncStorage.
 * Returns an empty record if none exist.
 */
export async function loadLearnedRules(): Promise<LearnedRules> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LearnedRules;
  } catch {
    return {};
  }
}

/**
 * Save a learned rule: map `keyword` → `category`.
 * Loads existing rules, merges, and persists.
 */
export async function saveLearnedRule(
  keyword: string,
  category: Category,
): Promise<void> {
  const existing = await loadLearnedRules();
  existing[keyword] = category;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

/**
 * Extract the keyword from an item string.
 * Uses the first normalized word (lowercased, trimmed).
 */
export function keywordFromItem(item: string): string {
  return item.trim().toLowerCase().split(/\s+/)[0] ?? '';
}
