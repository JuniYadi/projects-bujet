import { AppState, type AppStateStatus } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';

import { supabase } from '@/lib/supabase';
import {
  encryptExpenseDetails,
  decryptWithAES256GCM,
  generateFamilyKey,
} from '@/lib/crypto';
import { useAppStore } from '@/stores/app-store';
import { useSessionStore } from '@/stores/session-store';
import { enqueueExpense, loadQueue, removeQueuedExpense } from './expense-queue';
import { loadFamilyKey } from '@/modules/family/family-service';
import type { Expense, Category } from '@/types';
import type { QueuedExpense } from './expense-queue';

function getDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function generateClientId(): string {
  return crypto.randomUUID();
}

/**
 * Save an expense offline-first.
 *  1. Build local Expense with syncStatus: 'pending' + UUID clientId.
 *  2. Add to Zustand immediately.
 *  3. Persist to AsyncStorage queue.
 *  4. Trigger sync in background without blocking UI.
 */
export async function saveExpense(input: {
  item: string;
  rawInput: string;
  note: string | null;
  amount: number;
  category: Category;
  createdAt?: Date;
}): Promise<Expense> {
  const { currentUser, family, addExpense } = useAppStore.getState();
  if (!currentUser) {
    throw new Error('Not authenticated');
  }
  const now = input.createdAt ?? new Date();

  const expense: Expense = {
    id: generateClientId(),
    familyId: family?.id ?? null,
    userId: currentUser?.id ?? '',
    memberName: currentUser?.name ?? '',
    item: input.item,
    rawInput: input.rawInput,
    note: input.note,
    amount: input.amount,
    category: input.category,
    createdDay: getDayKey(now),
    createdAt: now.toISOString(),
    syncStatus: 'pending',
  };

  // 1. Update Zustand immediately
  addExpense(expense);

  // 2. Enqueue for background sync
  const queued: QueuedExpense = {
    clientId: expense.id,
    familyId: expense.familyId,
    userId: expense.userId,
    item: expense.item,
    rawInput: expense.rawInput,
    note: expense.note,
    amount: expense.amount,
    category: expense.category,
    createdDay: expense.createdDay,
    createdAt: expense.createdAt,
    attempts: 0,
  };
  await enqueueExpense(queued);

  // 3. Trigger background sync (fire-and-forget)
  syncPendingExpenses().catch(() => {
    // Silent — queue retains failed items
  });

  return expense;
}

/**
 * Resolve encryption key for a given userId/family.
 * Returns family key if available and expense belongs to a family,
 * otherwise a per-user solo key stored in SecureStore.
 */
async function resolveEncryptionKey(
  familyId: string | null,
  userId: string,
): Promise<Uint8Array> {
  if (familyId) {
    const { familyKey } = useSessionStore.getState();
    if (familyKey) return familyKey;

    // Try to load family key
    const loadedKey = await loadFamilyKey(familyId);
    if (loadedKey) {
      useSessionStore.getState().setFamilyKey(loadedKey);
      return loadedKey;
    }

    throw new Error('Kunci keluarga belum tersedia di perangkat ini.');
  }

  // Solo key
  const soloKeyStr = await SecureStore.getItemAsync(`bujet.soloKey.${userId}`);
  if (soloKeyStr) {
    return Uint8Array.from(atob(soloKeyStr), (c) => c.charCodeAt(0));
  }

  const key = generateFamilyKey();
  await SecureStore.setItemAsync(
    `bujet.soloKey.${userId}`,
    btoa(String.fromCharCode(...key)),
  );
  return key;
}

/**
 * Process queued expenses sequentially in insertion order.
 * Encrypts item details before inserting into Supabase.
 */
export async function syncPendingExpenses(): Promise<void> {
  const queue = await loadQueue();
  if (queue.length === 0) return;

  const { currentUser } = useAppStore.getState();
  if (!currentUser) return;

  const userId = currentUser.id;

  for (const queued of queue) {
    try {
      const key = await resolveEncryptionKey(queued.familyId, userId);

      const encrypted = encryptExpenseDetails(
        { item: queued.item, rawInput: queued.rawInput, note: queued.note },
        key,
      );

      const { error } = await supabase.from('expenses').insert({
        client_id: queued.clientId,
        family_id: queued.familyId,
        user_id: queued.userId,
        amount: queued.amount,
        category: queued.category,
        created_day: queued.createdDay,
        encrypted_item_data: encrypted,
        created_at: queued.createdAt,
      });

      if (error) {
        queued.attempts += 1;
        continue;
      }

      // Success — update store & remove from queue
      useAppStore.getState().updateExpense(queued.clientId, { syncStatus: 'synced' });
      await removeQueuedExpense(queued.clientId);
    } catch {
      queued.attempts += 1;
    }
  }
}

/**
 * Fetch expenses from Supabase for current family or solo user.
 * Decrypts encrypted_item_data locally.
 * On decrypt failure, sets item to fallback.
 * Caches decrypted rows in Zustand.
 */
export async function fetchExpenses(
  range?: { startDay: string; endDay: string },
): Promise<Expense[]> {
  const { currentUser, family, setExpenses } = useAppStore.getState();
  if (!currentUser) return [];

  const { familyKey } = useSessionStore.getState();
  const userId = currentUser.id;
  const displayName = currentUser.name;

  let query = supabase
    .from('expenses')
    .select(
      'id, client_id, family_id, user_id, amount, category, created_day, created_at, encrypted_item_data',
    )
    .order('created_at', { ascending: false });

  if (family?.id) {
    // Family mode: show all family members' expenses, no user_id filter
    query = query.eq('family_id', family.id);
  } else {
    // Solo mode: only this user's expenses
    query = query.is('family_id', null).eq('user_id', userId);
  }

  if (range?.startDay && range?.endDay) {
    query = query
      .gte('created_day', range.startDay)
      .lte('created_day', range.endDay);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  // Resolve decryption key
  let decryptKey: Uint8Array | null = null;
  if (family?.id && familyKey) {
    decryptKey = familyKey;
  } else {
    try {
      const soloKeyStr = await SecureStore.getItemAsync(
        `bujet.soloKey.${userId}`,
      );
      if (soloKeyStr) {
        decryptKey = Uint8Array.from(
          atob(soloKeyStr),
          (c) => c.charCodeAt(0),
        );
      }
    } catch {
      decryptKey = null;
    }
  }

  const expenses: Expense[] = data.map(
    (row: Record<string, unknown>) => {
      let item: string;
      let rawInput = '';
      let note: string | null = null;

      if (decryptKey && row.encrypted_item_data) {
        try {
          const envelope = row.encrypted_item_data as {
            nonce: string;
            ciphertext: string;
            tag: string;
          };
          const decrypted = JSON.parse(
            decryptWithAES256GCM(envelope, decryptKey),
          );
          item = decrypted.item ?? '(Tidak bisa dibuka)';
          rawInput = decrypted.rawInput ?? '';
          note = decrypted.note ?? null;
        } catch {
          item = '(Tidak bisa dibuka)';
        }
      } else {
        item = '(Tidak bisa dibuka)';
      }

      const rowUserId = row.user_id as string;
      return {
        id: (row.client_id as string) ?? (row.id as string),
        familyId: (row.family_id as string | null) ?? null,
        userId: rowUserId,
        memberName: rowUserId === userId ? displayName : 'Anggota',
        item,
        rawInput,
        note,
        amount: Number(row.amount),
        category: (row.category as Category) ?? 'other',
        createdDay: row.created_day as string,
        createdAt: row.created_at as string,
        syncStatus: 'synced' as const,
      };
    },
  );

  setExpenses(expenses);
  return expenses;
}

let syncIntervalId: ReturnType<typeof setInterval> | null = null;
let removeAppStateListener: (() => void) | null = null;
let removeNetInfoListener: (() => void) | null = null;

/**
 * Start periodic expense sync:
 *  - 30-second interval while app is foreground
 *  - On AppState → active
 *  - On NetInfo → online
 * Returns a cleanup function.
 */
export function startExpenseSync(): () => void {
  stopExpenseSync();

  syncIntervalId = setInterval(() => {
    syncPendingExpenses().catch(() => {});
  }, 30000);

  const appStateSub = AppState.addEventListener(
    'change',
    (state: AppStateStatus) => {
      if (state === 'active') {
        syncPendingExpenses().catch(() => {});
      }
    },
  );
  removeAppStateListener = () => appStateSub.remove();

  const netInfoUnsub = NetInfo.addEventListener((netState) => {
    if (netState.isConnected) {
      syncPendingExpenses().catch(() => {});
    }
  });
  removeNetInfoListener = () => {
    if (typeof netInfoUnsub === 'function') netInfoUnsub();
  };

  return () => {
    stopExpenseSync();
  };
}

function stopExpenseSync(): void {
  if (syncIntervalId !== null) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }
  if (removeAppStateListener) {
    removeAppStateListener();
    removeAppStateListener = null;
  }
  if (removeNetInfoListener) {
    removeNetInfoListener();
    removeNetInfoListener = null;
  }
}
