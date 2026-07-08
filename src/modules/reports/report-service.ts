import { supabase } from '@/lib/supabase';
import { getDevicePrivateKey } from '@/lib/device-keys';
import { decryptWithAES256GCM, deriveSharedSecret } from '@/lib/crypto';
import { useSessionStore } from '@/stores/session-store';
import type { Category, Expense } from '@/types';

export type CategoryTotal = {
  category: Category;
  total: number;
  percentage: number;
};

export async function fetchCategoryTotals(
  familyId: string,
  startDay: string,
  endDay: string,
): Promise<CategoryTotal[]> {
  const { data, error } = await supabase
    .rpc('get_category_totals', {
      p_family_id: familyId,
      p_start_day: startDay,
      p_end_day: endDay,
    });

  if (error) throw error;

  const rows = (data ?? []) as { category: string; total: number }[];
  const grandTotal = rows.reduce((sum, r) => sum + Number(r.total), 0);

  return rows
    .filter((r): r is { category: Category; total: number } =>
      ['food', 'groceries', 'transport', 'bills', 'shopping', 'other'].includes(r.category),
    )
    .map((r) => ({
      category: r.category,
      total: Number(r.total),
      percentage: grandTotal > 0 ? Math.round((Number(r.total) / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export async function fetchCategoryExpenses(
  category: Category,
  startDay: string,
  endDay: string,
): Promise<Expense[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: raw, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('category', category)
    .gte('created_day', startDay)
    .lte('created_day', endDay)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!raw) return [];

  const familyKey = useSessionStore.getState().familyKey;
  const privateKey = await getDevicePrivateKey(user.id);

  const expenses: Expense[] = [];
  for (const row of raw) {
    try {
      let item: string;
      let rawInput: string;
      let note: string | null = null;

      const encrypted = row.encrypted_item_data as {
        nonce: string;
        ciphertext: string;
        tag: string;
      };

      if (familyKey) {
        const decrypted = decryptWithAES256GCM(encrypted, familyKey);
        const parsed = JSON.parse(decrypted);
        item = parsed.item ?? '(Tidak bisa dibuka)';
        rawInput = parsed.rawInput ?? '';
        note = parsed.note ?? null;
      } else if (privateKey) {
        const { data: deviceKeyRow } = await supabase
          .from('device_keys')
          .select('public_key')
          .eq('user_id', user.id)
          .maybeSingle();

        if (deviceKeyRow) {
          const sharedSecret = deriveSharedSecret(privateKey, deviceKeyRow.public_key);
          const decrypted = decryptWithAES256GCM(encrypted, sharedSecret);
          const parsed = JSON.parse(decrypted);
          item = parsed.item ?? '(Tidak bisa dibuka)';
          rawInput = parsed.rawInput ?? '';
          note = parsed.note ?? null;
        } else {
          item = '(Tidak bisa dibuka)';
          rawInput = '';
        }
      } else {
        item = '(Tidak bisa dibuka)';
        rawInput = '';
      }

      expenses.push({
        id: row.id,
        familyId: row.family_id,
        userId: row.user_id,
        memberName: '',
        item,
        rawInput,
        note,
        amount: Number(row.amount),
        category: row.category as Category,
        createdDay: row.created_day,
        createdAt: row.created_at,
        syncStatus: 'synced',
      });
    } catch {
      expenses.push({
        id: row.id,
        familyId: row.family_id,
        userId: row.user_id,
        memberName: '',
        item: '(Tidak bisa dibuka)',
        rawInput: '',
        note: null,
        amount: Number(row.amount),
        category: row.category as Category,
        createdDay: row.created_day,
        createdAt: row.created_at,
        syncStatus: 'synced',
      });
    }
  }

  return expenses;
}
