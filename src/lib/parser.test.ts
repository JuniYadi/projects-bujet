import { describe, it, expect, mock } from 'bun:test';
import { webcrypto } from 'node:crypto';

// Mock native modules for test environment
mock.module('react-native-get-random-values', () => ({
  randomBytes: (length: number) => {
    const buf = new Uint8Array(length);
    webcrypto.getRandomValues(buf);
    return buf;
  },
  getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
}));

mock.module('react-native', () => ({}));

const { parseExpense, detectCategory, formatRupiah } = await import('@/lib/parser');

describe('parseExpense', () => {
  it('parses plain amount: gula 50000', () => {
    const result = parseExpense('gula 50000');
    expect(result.item).toBe('gula');
    expect(result.amount).toBe(50000);
    expect(result.category).toBe('groceries');
    expect(result.rawInput).toBe('gula 50000');
  });

  it('parses multi-word item: nasi goreng 25000', () => {
    const result = parseExpense('nasi goreng 25000');
    expect(result.item).toBe('nasi goreng');
    expect(result.amount).toBe(25000);
    expect(result.category).toBe('food');
  });

  it('parses k suffix: gula 12k', () => {
    const result = parseExpense('gula 12k');
    expect(result.item).toBe('gula');
    expect(result.amount).toBe(12000);
    expect(result.category).toBe('groceries');
  });

  it('parses rb suffix: bensin 50rb', () => {
    const result = parseExpense('bensin 50rb');
    expect(result.item).toBe('bensin');
    expect(result.amount).toBe(50000);
    expect(result.category).toBe('transport');
  });

  it('parses ribu suffix: listrik 150 ribu', () => {
    const result = parseExpense('listrik 150 ribu');
    expect(result.item).toBe('listrik');
    expect(result.amount).toBe(150000);
    expect(result.category).toBe('bills');
  });

  it('detects transport category: grab 15000', () => {
    const result = parseExpense('grab 15000');
    expect(result.amount).toBe(15000);
    expect(result.category).toBe('transport');
    expect(result.item).toBe('grab');
  });

  it('handles no amount: sugar', () => {
    const result = parseExpense('sugar');
    expect(result.amount).toBe(0);
    expect(result.category).toBe('groceries');
    expect(result.item).toBe('sugar');
  });

  it('unknown item with amount falls to other category', () => {
    const result = parseExpense('xyzzy 50000');
    expect(result.amount).toBe(50000);
    expect(result.category).toBe('other');
    expect(result.item).toBe('xyzzy');
  });

  it('uses learned rules for category detection', () => {
    const rules = { xyzzy: 'food' as const };
    const result = parseExpense('xyzzy 25000', rules);
    expect(result.amount).toBe(25000);
    expect(result.category).toBe('food');
    expect(result.item).toBe('xyzzy');
  });

  it('returns amount 0 for empty input', () => {
    const result = parseExpense('');
    expect(result.amount).toBe(0);
    expect(result.category).toBe('other');
    expect(result.item).toBe('');
  });

  it('handles dot thousands: 50.000', () => {
    const result = parseExpense('kopi 50.000');
    expect(result.amount).toBe(50000);
    expect(result.item).toBe('kopi');
    expect(result.category).toBe('food');
  });

  it('handles k uppercase suffix', () => {
    const result = parseExpense('nasi 10K');
    expect(result.amount).toBe(10000);
    expect(result.item).toBe('nasi');
  });
});

describe('detectCategory', () => {
  it('detects food category', () => {
    expect(detectCategory('nasi goreng')).toBe('food');
    expect(detectCategory('ayam')).toBe('food');
    expect(detectCategory('kopi')).toBe('food');
  });

  it('detects groceries category', () => {
    expect(detectCategory('gula')).toBe('groceries');
    expect(detectCategory('sugar')).toBe('groceries');
    expect(detectCategory('susu')).toBe('groceries');
  });

  it('detects transport category', () => {
    expect(detectCategory('grab')).toBe('transport');
    expect(detectCategory('gojek')).toBe('transport');
    expect(detectCategory('bensin')).toBe('transport');
  });

  it('detects bills category', () => {
    expect(detectCategory('listrik')).toBe('bills');
    expect(detectCategory('internet')).toBe('bills');
    expect(detectCategory('wifi')).toBe('bills');
  });

  it('detects shopping category', () => {
    expect(detectCategory('baju')).toBe('shopping');
    expect(detectCategory('sepatu')).toBe('shopping');
  });

  it('returns other for unknown items', () => {
    expect(detectCategory('sembarang')).toBe('other');
    expect(detectCategory('')).toBe('other');
  });

  it('uses learned rules', () => {
    const rules = { sembarang: 'food' as const };
    expect(detectCategory('sembarang', rules)).toBe('food');
  });
});

describe('formatRupiah', () => {
  it('formats 75000', () => {
    expect(formatRupiah(75000)).toBe('Rp 75.000');
  });

  it('formats 0', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('formats 150000', () => {
    expect(formatRupiah(150000)).toBe('Rp 150.000');
  });

  it('formats 2500', () => {
    expect(formatRupiah(2500)).toBe('Rp 2.500');
  });
});
