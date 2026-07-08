import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Category } from '@/types';

const QUEUE_KEY = 'bujet.expenseQueue.v1';

export type QueuedExpense = {
  clientId: string;
  familyId: string | null;
  userId: string;
  item: string;
  rawInput: string;
  note: string | null;
  amount: number;
  category: Category;
  createdDay: string;
  createdAt: string;
  attempts: number;
};

/**
 * Load the expense queue from AsyncStorage.
 * Tolerates malformed JSON: returns [] and preserves the bad value
 * under 'bujet.expenseQueue.corrupt.<timestamp>'.
 */
export async function loadQueue(): Promise<QueuedExpense[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      // Not an array — preserve and return empty
      await preserveCorrupt(raw);
      return [];
    }

    return parsed as QueuedExpense[];
  } catch {
    // Malformed JSON — preserve and return empty
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (raw) await preserveCorrupt(raw);
    return [];
  }
}

/**
 * Append an expense to the queue (newest at the end).
 */
export async function enqueueExpense(
  expense: QueuedExpense,
): Promise<void> {
  const queue = await loadQueue();
  queue.push(expense);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

/**
 * Remove a queued expense by clientId after successful sync.
 */
export async function removeQueuedExpense(
  clientId: string,
): Promise<void> {
  const queue = await loadQueue();
  const filtered = queue.filter((e) => e.clientId !== clientId);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(filtered));
}

async function preserveCorrupt(badValue: string): Promise<void> {
  const timestamp = Date.now();
  const corruptKey = `bujet.expenseQueue.corrupt.${timestamp}`;
  await AsyncStorage.setItem(corruptKey, badValue);
  await AsyncStorage.removeItem(QUEUE_KEY);
}
