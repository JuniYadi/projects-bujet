import { describe, it, expect, mock, beforeEach } from 'bun:test';

mock.module('react-native', () => ({}));
mock.module('react-native-get-random-values', () => ({
  randomBytes: () => new Uint8Array(32),
  getRandomValues: (arr: Uint8Array) => arr,
}));

const mockSecureStore: Record<string, string> = {};
mock.module('expo-secure-store', () => ({
  getItemAsync: (key: string) => Promise.resolve(mockSecureStore[key] ?? null),
  setItemAsync: (key: string, value: string) => { mockSecureStore[key] = value; return Promise.resolve(); },
  deleteItemAsync: (key: string) => { delete mockSecureStore[key]; return Promise.resolve(); },
}));
mock.module('expo-device', () => ({ deviceName: 'Test Device', modelName: 'Test Model' }));
mock.module('expo-clipboard', () => ({ setStringAsync: () => {} }));

mock.module('@/lib/crypto', () => ({
  generateDeviceKeypair: () => ({ publicKey: 'pub', privateKey: 'priv' }),
  deriveSharedSecret: () => new Uint8Array(32),
  generateFamilyKey: () => new Uint8Array(32),
  encryptWithAES256GCM: () => ({ nonce: 'n', ciphertext: 'c', tag: 't' }),
  decryptWithAES256GCM: () => btoa('key'),
}));

mock.module('@/lib/device-keys', () => ({
  getOrCreateDeviceKey: () => Promise.resolve({ id: 'device-1', userId: 'user-1', publicKey: 'dGVzdC1wdWJsaWMta2V5', deviceName: 'Test Device' }),
  getDevicePrivateKey: () => Promise.resolve('dGVzdC1wcml2YXRlLWtleQ=='),
}));

// ----------------------------------------------------------------
// Thenable query builder — every method returns the builder itself,
// and the builder itself is thenable (await resolves via table resolver).
// ----------------------------------------------------------------

type Resolver = () => Promise<{ data: unknown; error: Error | null }>;

const tableResolver: Record<string, Resolver> = {};

function defaultResolve(): Promise<{ data: unknown; error: Error | null }> {
  return Promise.resolve({ data: null, error: null });
}

mock.module('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }),
      getSession: () => Promise.resolve({ data: { session: null } }),
    },
    from: (table: string) => {
      const resolve = tableResolver[table] ?? defaultResolve;
      // The builder is a thenable that resolves through the table resolver
      // AND has all the method chaining (select, eq, etc.)
      const builder: Record<string, unknown> = {
        then: (onfulfilled?: (v: unknown) => unknown, onrejected?: (v: unknown) => unknown) =>
          resolve().then(onfulfilled, onrejected),
        catch: (onrejected?: (v: unknown) => unknown) => resolve().catch(onrejected),
        select: () => builder,
        eq: () => builder,
        maybeSingle: () => resolve(),
        single: () => resolve(),
        insert: () => ({
          select: () => ({
            single: () => resolve(),
          }),
        }),
        update: () => ({
          eq: () => resolve(),
        }),
      };
      return builder;
    },
  },
}));

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('family service', () => {
  let svc: typeof import('@/modules/family/family-service');
  let store: typeof import('@/stores/app-store');

  beforeEach(async () => {
    Object.keys(mockSecureStore).forEach(k => delete mockSecureStore[k]);
    Object.keys(tableResolver).forEach(k => delete tableResolver[k]);

    store = await import('@/stores/app-store?cb=' + Math.random());
    store.useAppStore.getState().reset();

    svc = await import('@/modules/family/family-service?cb=' + Math.random());
  });

  it('createFamily validates empty name', async () => {
    await expect(svc.createFamily('')).rejects.toThrow('Nama keluarga wajib diisi.');
    await expect(svc.createFamily('  ')).rejects.toThrow('Nama keluarga wajib diisi.');
  });

  it('createInvite returns url with only invite id', async () => {
    tableResolver['family_invites'] = () =>
      Promise.resolve({ data: { id: 'abc-123' }, error: null });

    const result = await svc.createInvite('fam-1');
    expect(result.inviteId).toBe('abc-123');
    expect(result.url).toContain('/invite/abc-123');
    expect(result.url).not.toContain('key=');
    expect(result.url).not.toContain('encrypted');
  });

  it('createJoinRequest throws for invalid invite', async () => {
    await expect(svc.createJoinRequest('bad-invite')).rejects.toThrow('Undangan tidak valid.');
  });

  describe('loadCurrentFamily', () => {
    it('returns null family when no member row exists', async () => {
      const result = await svc.loadCurrentFamily();
      expect(result.family).toBeNull();
      expect(result.members).toEqual([]);
      expect(result.familyKey).toBeNull();
    });

    it('maps family/member rows and calls loadFamilyKey', async () => {
      // First call to family_members: find user's membership
      let memberCallCount = 0;
      tableResolver['family_members'] = () => {
        memberCallCount++;
        if (memberCallCount === 1) {
          return Promise.resolve({ data: { family_id: 'fam-1', role: 'owner' }, error: null });
        }
        // Second call: list all members of the family
        return Promise.resolve({
          data: [
            { user_id: 'user-1', role: 'owner' },
          ],
          error: null,
        });
      };

      tableResolver['families'] = () =>
        Promise.resolve({ data: { id: 'fam-1', name: 'Keluarga Juni', owner_id: 'user-1', created_at: '2024-01-01' }, error: null });

      tableResolver['family_key_shares'] = () =>
        Promise.resolve({
          data: { encrypted_family_key: { nonce: 'n', ciphertext: 'c', tag: 't' } },
          error: null,
        });

      tableResolver['device_keys'] = () =>
        Promise.resolve({ data: { public_key: 'dGVzdA==' }, error: null });

      const result = await svc.loadCurrentFamily();
      expect(result.family).not.toBeNull();
      expect(result.family!.id).toBe('fam-1');
      expect(result.family!.name).toBe('Keluarga Juni');
      expect(result.family!.ownerId).toBe('user-1');
      expect(result.members.length).toBeGreaterThan(0);
      expect(result.members[0].userId).toBe('user-1');
      expect(result.familyKey).toBeDefined();
    });
  });
});
