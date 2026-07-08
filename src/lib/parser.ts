import type { Category } from '@/types';
import { CATEGORY_KEYWORDS } from '@/lib/categories';

export type ParsedExpense = {
  item: string;
  amount: number;
  category: Category;
  confidence: number;
  rawInput: string;
};

/**
 * Parse an expense input string to extract item, amount, and category.
 *
 * Amount parsing rule: match the last amount-like token.
 * Supports plain digits, dot thousands (50.000), k, rb, ribu (×1000).
 * If no amount, returns amount: 0 and item as trimmed input.
 * The matched amount token is removed from the item.
 */
export function parseExpense(
  input: string,
  learnedRules?: Record<string, Category>,
): ParsedExpense {
  const trimmed = input.trim();
  if (!trimmed) {
    return { item: '', amount: 0, category: 'other', confidence: 1, rawInput: input };
  }

  let amount = 0;
  let item = trimmed;

  // Match last amount-like expression: digits (with optional dot-thousands)
  // optionally followed by k/rb/ribu multiplier.
  // The `$` anchor ensures we pick the last occurrence.
  const amountRegex = /(\d+(?:\.\d{3})*)\s*([kK]|rb|ribu)?$/;
  const match = trimmed.match(amountRegex);

  if (match && match.index !== undefined) {
    const numStr = match[1].replace(/\./g, '');
    let baseAmount = parseInt(numStr, 10);

    if (match[2]) {
      baseAmount *= 1000;
    }

    amount = baseAmount;

    // Remove the matched amount text precisely at its index
    const before = trimmed.slice(0, match.index);
    const after = trimmed.slice(match.index + match[0].length);
    item = (before + after).trim();

    // If removing the amount left nothing use the full input minus amount
    if (!item) {
      item = trimmed.replace(match[0], '').trim();
    }
  }

  const category = detectCategory(item || trimmed, learnedRules);

  return {
    item: item || trimmed,
    amount,
    category,
    confidence: category === 'other' ? 0.5 : 1,
    rawInput: input,
  };
}

/**
 * Detect the best-matching expense category from item text.
 * Checks learned rules first (by first word), then keyword matching.
 * Falls back to 'other'.
 */
export function detectCategory(
  item: string,
  learnedRules?: Record<string, Category>,
): Category {
  const lower = item.toLowerCase().trim();
  if (!lower) return 'other';

  // Learned rules take priority (first word as key)
  if (learnedRules) {
    const firstWord = lower.split(/\s+/)[0];
    if (firstWord && learnedRules[firstWord]) {
      return learnedRules[firstWord];
    }
  }

  // Static keyword matching
  const entries = Object.entries(CATEGORY_KEYWORDS) as [Category, string[]][];
  for (const [category, keywords] of entries) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return category;
      }
    }
  }

  return 'other';
}

/**
 * Format a number as Rupiah string.
 * Example: 75000 → "Rp 75.000"
 */
export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}
