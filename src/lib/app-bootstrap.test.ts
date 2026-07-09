import { describe, it, expect, mock, beforeEach } from 'bun:test';

// ----------------------------------------------------------------
// Mocks
// ----------------------------------------------------------------

mock.module('react-native', () => ({
  Platform: { OS: 'web' },
  NativeModules: {},
  TurboModuleRegistry: { getEnforcing: () => null },
}));

// Mock device-keys
const mockGetOrCreateDeviceKey = mock(() =>
  Promise.resolve({ id: 'dev-1', userId: 'u1', publicKey: 'pub-key', deviceName: 'TestPhone' }),
);
mock.module('@/lib/device-keys', () => ({
  getOrCreateDeviceKey: mockGetOrCreateDeviceKey,
}));

// Mock family service — loadCurrentFamily returns null family by default
const mockLoadCurrentFamily = mock(() =>
  Promise.resolve({ family: null, members: [], familyKey: null }),
);
mock.module('@/modules/family/family-service', () => ({
  loadCurrentFamily: mockLoadCurrentFamily,
}));

// Mock expense service
const mockFetchExpenses = mock(() => Promise.resolve([]));
mock.module('@/modules/expenses/expense-service', () => ({
  fetchExpenses: mockFetchExpenses,
}));

// Mock supabase (needed by the modules above via their own mocks)
mock.module('@/lib/supabase', () => ({
  supabase: {
    auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
  },
}));

// ----------------------------------------------------------------
// State tracking
// ----------------------------------------------------------------

import { useAppStore } from '@/stores/app-store';
import { useSessionStore } from '@/stores/session-store';

// ----------------------------------------------------------------
// Module under test — dynamically imported in beforeEach
// ----------------------------------------------------------------

describe('app-bootstrap', () => {
  let bootstrap: typeof import('@/lib/app-bootstrap');

  beforeEach(async () => {
    // Reset stores to known state
    useAppStore.getState().reset();
    useSessionStore.getState().setFamilyKey(null);

    mockGetOrCreateDeviceKey.mockClear();
    mockLoadCurrentFamily.mockClear();
    mockFetchExpenses.mockClear();

    bootstrap = await import('@/lib/app-bootstrap');
  });

  describe('userDisplayName', () => {
    it('returns full_name from user_metadata when available', () => {
      const name = bootstrap.userDisplayName({
        id: 'u1',
        user_metadata: { full_name: 'Alex' },
      } as any);
      expect(name).toBe('Alex');
    });

    it('falls back to name when full_name is absent', () => {
      const name = bootstrap.userDisplayName({
        id: 'u1',
        user_metadata: { name: 'Bob' },
      } as any);
      expect(name).toBe('Bob');
    });

    it('falls back to email when no display name', () => {
      const name = bootstrap.userDisplayName({
        id: 'u1',
        email: 'bob@test.com',
        user_metadata: {},
      } as any);
      expect(name).toBe('bob@test.com');
    });

    it('falls back to "Pengguna" when nothing available', () => {
      const name = bootstrap.userDisplayName({
        id: 'u1',
        user_metadata: {},
      } as any);
      expect(name).toBe('Pengguna');
    });
  });

  describe('clearSignedInState', () => {
    it('clears user, family, members, expenses, and familyKey', () => {
      // Set some state
      useAppStore.getState().setCurrentUser({ id: 'u1', name: 'Test' });
      useAppStore.getState().setFamily({ id: 'f1', name: 'Fam', ownerId: 'u1', createdAt: '2024-01-01' });
      useAppStore.getState().setMembers([{ userId: 'u1', name: 'Test', role: 'owner' }]);
      useAppStore.getState().setExpenses([{ id: 'e1', familyId: null, userId: 'u1', memberName: 'Test', item: 'test', rawInput: 'test', note: null, amount: 100, category: 'food', createdDay: '2024-01-01', createdAt: '2024-01-01', syncStatus: 'synced' }]);
      useSessionStore.getState().setFamilyKey(new Uint8Array([1, 2, 3]));

      bootstrap.clearSignedInState();

      expect(useAppStore.getState().currentUser).toBeNull();
      expect(useAppStore.getState().family).toBeNull();
      expect(useAppStore.getState().members).toEqual([]);
      expect(useAppStore.getState().expenses).toEqual([]);
      expect(useSessionStore.getState().familyKey).toBeNull();
    });
  });

  describe('hydrateSignedInState', () => {
    it('sets currentUser, creates device key, loads family, fetches expenses', async () => {
      const mockUser = { id: 'u1', email: 'test@test.com', user_metadata: { full_name: 'Test User' } } as any;

      // Mock family service to return a real family
      mockLoadCurrentFamily.mockResolvedValueOnce({
        family: { id: 'f1', name: 'Test Family', ownerId: 'u1', createdAt: '2024-01-01' },
        members: [{ userId: 'u1', name: 'Test User', role: 'owner' }],
        familyKey: new Uint8Array([10, 20, 30]),
      });

      await bootstrap.hydrateSignedInState(mockUser);

      // Check currentUser was set
      expect(useAppStore.getState().currentUser).toBeDefined();
      expect(useAppStore.getState().currentUser!.id).toBe('u1');
      expect(useAppStore.getState().currentUser!.name).toBe('Test User');

      // Check device key was created
      expect(mockGetOrCreateDeviceKey).toHaveBeenCalledWith('u1');

      // Check family was loaded
      expect(mockLoadCurrentFamily).toHaveBeenCalledTimes(1);
      expect(useAppStore.getState().family).toBeDefined();
      expect(useAppStore.getState().family!.name).toBe('Test Family');
      expect(useAppStore.getState().members).toHaveLength(1);
      expect(useSessionStore.getState().familyKey).toBeDefined();

      // Check expenses were fetched
      expect(mockFetchExpenses).toHaveBeenCalledTimes(1);
    });

    it('sets currentUser even when no family exists', async () => {
      const mockUser = { id: 'u2', email: 'solo@test.com', user_metadata: {} } as any;

      await bootstrap.hydrateSignedInState(mockUser);

      expect(useAppStore.getState().currentUser).toBeDefined();
      expect(useAppStore.getState().currentUser!.id).toBe('u2');
      expect(useAppStore.getState().currentUser!.name).toBe('solo@test.com');
      expect(useAppStore.getState().family).toBeNull();
      expect(useAppStore.getState().members).toEqual([]);
      expect(mockFetchExpenses).toHaveBeenCalledTimes(1);
    });
  });
});
