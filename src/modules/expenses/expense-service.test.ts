import { describe, it, expect, mock, beforeEach } from 'bun:test';
import { webcrypto } from 'node:crypto';

// ----------------------------------------------------------------
// Mocks — all registered before any source imports
// ----------------------------------------------------------------

mock.module('react-native-get-random-values', () => ({
  randomBytes: (length: number) => {
    const buf = new Uint8Array(length);
    webcrypto.getRandomValues(buf);
    return buf;
  },
  getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
}));

const mockStorage: Record<string, string> = {};
const mockSecureStore: Record<string, string> = {};

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => mockStorage[key] ?? null,
    setItem: async (key: string, value: string) => { mockStorage[key] = value; },
    removeItem: async (key: string) => { delete mockStorage[key]; },
  },
  getItem: async (key: string) => mockStorage[key] ?? null,
  setItem: async (key: string, value: string) => { mockStorage[key] = value; },
  removeItem: async (key: string) => { delete mockStorage[key]; },
}));

mock.module('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockSecureStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockSecureStore[key] = value; },
  deleteItemAsync: async (key: string) => { delete mockSecureStore[key]; },
}));

mock.module('@react-native-community/netinfo', () => ({
  default: { addEventListener: () => () => {} },
  addEventListener: () => () => {},
}));

mock.module('react-native', () => ({
  AppState: {
    addEventListener: () => ({ remove: () => {} }),
    currentState: 'active',
  },
  Platform: { OS: 'ios', Version: 0, select: (obj: Record<string, unknown>) => obj.ios },
  NativeModules: {},
  TurboModuleRegistry: { getEnforcing: () => null },
  NativeEventEmitter: class {},
  DeviceEventEmitter: { addListener: () => ({ remove: () => {} }) },
  StyleSheet: { create: (s: Record<string, unknown>) => s },
}));

// Insert results — mutable so tests can override
let supabaseInsertResult: { error: Error | null } = { error: null };
let supabaseSelectResult: { data: Record<string, unknown>[] | null; error: Error | null } = {
  data: [],
  error: null,
};

// Build a thenable query builder — every method returns the same wrapper,
// and the wrapper itself has .then() so `await query` resolves to supabaseSelectResult.
function makeThenableQuery() {
  const thenable = {
    eq: mock(() => thenable),
    is: mock(() => thenable),
    order: mock(() => thenable),
    gte: mock(() => thenable),
    lte: mock(() => thenable),
    select: mock((_sel: string) => thenable),
    insert: mock((_values: unknown) => ({
      select: mock(async () => supabaseInsertResult),
    })),
    maybeSingle: mock(async () => ({ data: null, error: null })),
    single: mock(async () => ({ data: null, error: null })),
    then: (resolve: (v: typeof supabaseSelectResult) => void) => {
      resolve(supabaseSelectResult);
    },
  };
  return thenable;
}

const queryBuilder = makeThenableQuery();

// Create a shared mock supabase client so both @supabase/supabase-js and
// @/lib/supabase mocks return the same instance.
const mockSupabaseClient = {
  from: mock(() => queryBuilder),
  auth: { signInWithIdToken: mock(), signOut: mock(), startAutoRefresh: mock(), stopAutoRefresh: mock() },
};

// Expose as a module-level variable so the @/lib/supabase mock can reference it
// without calling require() (which bypasses Bun's mock system).
;(globalThis as Record<string, unknown>).__mockSupabaseClient = mockSupabaseClient;

// Also make the supabase module setter reference the same client
const mockSupabaseModule = {
  supabase: mockSupabaseClient,
};

// The @supabase/supabase-js module mock — createClient returns our shared mock client.
// NOTE: do NOT use require() or import() inside this factory — Bun's mock.module
// may resolve the real module instead of the mock.
mock.module('@supabase/supabase-js', () => ({
  createClient: mock(() => mockSupabaseClient),
}));

// The @/lib/supabase module mock — returns the shared mock client, not a real Supabase client.
mock.module('@/lib/supabase', () => mockSupabaseModule);

mock.module('@/lib/crypto', () => ({
  encryptExpenseDetails: mock(
    (payload: { item: string; rawInput: string; note: string | null }, _key: Uint8Array) => ({
      v: 1,
      alg: 'AES-256-GCM',
      nonce: 'dGVzdC1ub25jZQ==',
      ciphertext: btoa(JSON.stringify(payload)),
      tag: 'dGVzdC10YWc=',
    }),
  ),
  decryptWithAES256GCM: mock(
    (encrypted: { ciphertext: string }, _key: Uint8Array) => atob(encrypted.ciphertext),
  ),
  generateFamilyKey: mock(() => new Uint8Array(32).fill(42)),
  generateDeviceKeypair: mock(() => ({ publicKey: 'pub', privateKey: 'priv' })),
  deriveSharedSecret: mock(() => new Uint8Array(32)),
  encryptWithAES256GCM: mock(
    (plaintext: string, _key: Uint8Array) => ({
      nonce: 'dGVzdC1ub25jZQ==',
      ciphertext: btoa(plaintext),
      tag: 'dGVzdC10YWc=',
    }),
  ),
}));

// Mock device-keys since family-service imports it
mock.module('@/lib/device-keys', () => ({
  getOrCreateDeviceKey: mock(() => Promise.resolve({ id: 'device-1', userId: 'user-1', publicKey: 'dGVzdA==', deviceName: 'Test' })),
  getDevicePrivateKey: mock(() => Promise.resolve('dGVzdC1wcml2YXRlLWtleQ==')),
}));
// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('expense-service', () => {
  let svc: typeof import('@/modules/expenses/expense-service');
  let store: typeof import('@/stores/app-store');
  let crypto: typeof import('@/lib/crypto');

  beforeEach(async () => {
    // Reset in-memory storage
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    Object.keys(mockSecureStore).forEach((k) => delete mockSecureStore[k]);
    supabaseInsertResult = { error: null };
    supabaseSelectResult = { data: [], error: null };

    // Reset Zustand store to initial state
    store = await import('@/stores/app-store');
    store.useAppStore.getState().setCurrentUser({
      id: 'user-1',
      name: 'Alex',
      email: 'alex@example.com',
    });
    store.useAppStore.getState().setExpenses([]);
    store.useAppStore.getState().setFamily(null);
    store.useAppStore.getState().setMembers([]);

    // Import crypto module to access mock
    crypto = await import('@/lib/crypto');

    svc = await import('@/modules/expenses/expense-service');
  });

  describe('saveExpense', () => {
    it('updates store before Supabase promise resolves', async () => {
      const expense = await svc.saveExpense({
        item: 'nasi goreng',
        rawInput: 'nasi goreng 25000',
        note: null,
        amount: 25000,
        category: 'food' as Category,
      });

      const state = store.useAppStore.getState();
      expect(state.expenses).toHaveLength(1);
      expect(state.expenses[0].id).toBe(expense.id);
      expect(state.expenses[0].item).toBe('nasi goreng');
      expect(state.expenses[0].amount).toBe(25000);
      expect(state.expenses[0].syncStatus).toBe('pending');
    });

    it('enqueues expense for background sync', async () => {
      await svc.saveExpense({
        item: 'kopi',
        rawInput: 'kopi 5000',
        note: null,
        amount: 5000,
        category: 'food' as Category,
      });

      const queueRaw = mockStorage['bujet.expenseQueue.v1'];
      expect(queueRaw).toBeTruthy();
      const queue = JSON.parse(queueRaw);
      expect(queue).toHaveLength(1);
      expect(queue[0].item).toBe('kopi');
      expect(queue[0].attempts).toBe(0);
    });

    it('Supabase failure does not throw UI error', async () => {
      supabaseInsertResult = { error: new Error('Network error') };

      const expense = await svc.saveExpense({
        item: 'gula',
        rawInput: 'gula 50000',
        note: null,
        amount: 50000,
        category: 'groceries' as Category,
      });

      // Expense still in store
      const state = store.useAppStore.getState();
      expect(state.expenses).toHaveLength(1);
      expect(state.expenses[0].id).toBe(expense.id);

      // Queue still contains the item
      const queueRaw = mockStorage['bujet.expenseQueue.v1'];
      const queue = JSON.parse(queueRaw);
      expect(queue).toHaveLength(1);
    });

    it('encryption is called before insert', async () => {
      await svc.saveExpense({
        item: 'rahasia',
        rawInput: 'rahasia 10000',
        note: 'secret note',
        amount: 10000,
        category: 'other' as Category,
      });

      expect(crypto.encryptExpenseDetails).toHaveBeenCalled();
    });
  });

  describe('fetchExpenses', () => {
    it('decrypt failure maps item to fallback', async () => {
      supabaseSelectResult = {
        data: [
          {
            id: 'row-1',
            client_id: 'client-1',
            family_id: null,
            user_id: 'user-1',
            amount: 15000,
            category: 'food',
            created_day: '2026-07-09',
            created_at: '2026-07-09T10:00:00.000Z',
            encrypted_item_data: {
              nonce: 'bad',
              ciphertext: 'bad',
              tag: 'bad',
            },
          },
        ],
        error: null,
      };

      // Set solo key so decrypt is attempted
      mockSecureStore['bujet.soloKey.user-1'] = btoa(String.fromCharCode(...new Uint8Array(32).fill(1)));

      // Make decrypt throw
      (crypto.decryptWithAES256GCM as ReturnType<typeof mock>).mockImplementation(
        () => { throw new Error('decrypt failed'); },
      );

      const result = await svc.fetchExpenses();

      expect(result).toHaveLength(1);
      expect(result[0].item).toBe('(Tidak bisa dibuka)');
      expect(result[0].amount).toBe(15000);
      expect(result[0].category).toBe('food');
    });
  });
});
