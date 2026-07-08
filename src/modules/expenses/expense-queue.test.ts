import { describe, it, expect, mock, beforeEach } from 'bun:test';

const mockStorage: Record<string, string> = {};

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => mockStorage[key] ?? null,
    setItem: async (key: string, value: string) => {
      mockStorage[key] = value;
    },
    removeItem: async (key: string) => {
      delete mockStorage[key];
    },
  },
  getItem: async (key: string) => mockStorage[key] ?? null,
  setItem: async (key: string, value: string) => {
    mockStorage[key] = value;
  },
  removeItem: async (key: string) => {
    delete mockStorage[key];
  },
}));

mock.module('react-native', () => ({}));

const {
  enqueueExpense,
  loadQueue,
  removeQueuedExpense,
} = await import('@/modules/expenses/expense-queue');
import type { QueuedExpense } from '@/modules/expenses/expense-queue';

function makeQueued(overrides: Partial<QueuedExpense> = {}): QueuedExpense {
  return {
    clientId: 'client-1',
    familyId: null,
    userId: 'user-1',
    item: 'nasi goreng',
    rawInput: 'nasi goreng 25000',
    note: null,
    amount: 25000,
    category: 'food',
    createdDay: '2026-07-09',
    createdAt: '2026-07-09T10:00:00.000Z',
    attempts: 0,
    ...overrides,
  };
}

describe('expense-queue', () => {
  beforeEach(() => {
    // Clear mock storage before each test
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  });

  it('loads empty queue when no data exists', async () => {
    const queue = await loadQueue();
    expect(queue).toEqual([]);
  });

  it('enqueue persists items in order', async () => {
    const first = makeQueued({ clientId: 'c1', item: 'kopi' });
    const second = makeQueued({ clientId: 'c2', item: 'nasi' });

    await enqueueExpense(first);
    await enqueueExpense(second);

    const queue = await loadQueue();
    expect(queue).toHaveLength(2);
    expect(queue[0].clientId).toBe('c1');
    expect(queue[1].clientId).toBe('c2');
  });

  it('removeQueuedExpense removes item by clientId', async () => {
    await enqueueExpense(makeQueued({ clientId: 'c1' }));
    await enqueueExpense(makeQueued({ clientId: 'c2' }));
    await enqueueExpense(makeQueued({ clientId: 'c3' }));

    await removeQueuedExpense('c2');

    const queue = await loadQueue();
    expect(queue).toHaveLength(2);
    expect(queue.find((e) => e.clientId === 'c2')).toBeUndefined();
  });

  it('successful sync removes item from queue', async () => {
    await enqueueExpense(makeQueued({ clientId: 'sync-me' }));
    await enqueueExpense(makeQueued({ clientId: 'keep-me' }));

    await removeQueuedExpense('sync-me');

    const queue = await loadQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].clientId).toBe('keep-me');
  });

  it('failed sync retains item in queue', async () => {
    await enqueueExpense(makeQueued({ clientId: 'fail-me' }));
    await enqueueExpense(makeQueued({ clientId: 'keep-me' }));

    // Simulate failure by not calling removeQueuedExpense
    // Queue still has both items
    const queue = await loadQueue();
    expect(queue).toHaveLength(2);
  });

  it('corrupt queue does not crash and returns empty', async () => {
    mockStorage['bujet.expenseQueue.v1'] = 'this is not valid json';

    const queue = await loadQueue();
    expect(queue).toEqual([]);

    // Bad value should be preserved under corrupt key
    const corruptKeys = Object.keys(mockStorage).filter((k) =>
      k.startsWith('bujet.expenseQueue.corrupt.'),
    );
    expect(corruptKeys.length).toBe(1);
    expect(mockStorage[corruptKeys[0]]).toBe('this is not valid json');

    // Original queue key should be cleaned
    expect(mockStorage['bujet.expenseQueue.v1']).toBeUndefined();
  });

  it('handles non-array JSON gracefully', async () => {
    mockStorage['bujet.expenseQueue.v1'] = JSON.stringify({ not: 'array' });

    const queue = await loadQueue();
    expect(queue).toEqual([]);
  });

  it('preserves all fields in queued expense', async () => {
    await enqueueExpense(
      makeQueued({
        clientId: 'full',
        familyId: 'fam-1',
        userId: 'user-1',
        item: 'full item',
        rawInput: 'full input',
        note: 'a note',
        amount: 99999,
        category: 'transport',
        createdDay: '2026-07-01',
        createdAt: '2026-07-01T00:00:00.000Z',
        attempts: 0,
      }),
    );

    const queue = await loadQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toEqual({
      clientId: 'full',
      familyId: 'fam-1',
      userId: 'user-1',
      item: 'full item',
      rawInput: 'full input',
      note: 'a note',
      amount: 99999,
      category: 'transport',
      createdDay: '2026-07-01',
      createdAt: '2026-07-01T00:00:00.000Z',
      attempts: 0,
    });
  });
});
