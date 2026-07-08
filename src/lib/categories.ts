import type { Category } from '@/types';

export const CATEGORY_LABELS: Record<Category, string> = {
  food: 'Makanan',
  groceries: 'Belanja Dapur',
  transport: 'Transport',
  bills: 'Tagihan',
  shopping: 'Belanja',
  other: 'Lainnya',
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  food: '\u{1F35A}',
  groceries: '\u{1F6D2}',
  transport: '\u{1F697}',
  bills: '\u{1F3E0}',
  shopping: '\u{1F381}',
  other: '\u2728',
};

export const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  food: ['makan', 'nasi', 'goreng', 'ayam', 'mie', 'kopi', 'teh', 'snack', 'lunch', 'dinner'],
  groceries: ['gula', 'beras', 'minyak', 'telur', 'susu', 'sayur', 'buah', 'sugar'],
  transport: ['bus', 'grab', 'gojek', 'ojek', 'bensin', 'tol', 'parkir'],
  bills: ['listrik', 'air', 'internet', 'wifi', 'pulsa', 'token'],
  shopping: ['baju', 'sepatu', 'tas'],
  other: [],
};
