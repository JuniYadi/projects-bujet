import { describe, it, expect, mock } from 'bun:test';

mock.module('react-native', () => ({}));
mock.module('react-native-get-random-values', () => ({
  randomBytes: () => new Uint8Array(32),
  getRandomValues: (arr: Uint8Array) => arr,
}));
mock.module('expo-secure-store', () => ({
  getItemAsync: () => null,
  setItemAsync: () => {},
  deleteItemAsync: () => {},
}));
mock.module('expo-device', () => ({
  deviceName: 'Test Device',
  modelName: 'Test Model',
}));
mock.module('expo-clipboard', () => ({
  setStringAsync: () => {},
}));

const mockInviteId = 'abc-123';

mock.module('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: () => Promise.resolve({
        data: { user: { id: 'user-1' } },
        error: null,
      }),
      getSession: () => Promise.resolve({ data: { session: null } }),
    },
    from: (_table: string) => {
      const operations: Record<string, unknown> = {
        insert: () => ({
          select: () => ({
            single: () => Promise.resolve({ data: { id: mockInviteId }, error: null }),
          }),
        }),
        select: () => ({
          eq: () => ({
            maybeSingle: () => Promise.resolve({ data: null, error: null }),
            single: () => Promise.resolve({ data: null, error: null }),
          }),
          single: () => Promise.resolve({ data: null, error: null }),
        }),
      };
      return operations;
    },
  },
}));

mock.module('@/lib/device-keys', () => ({
  getOrCreateDeviceKey: () => Promise.resolve({
    id: 'device-1',
    userId: 'user-1',
    publicKey: 'dGVzdC1wdWJsaWMta2V5',
    deviceName: 'Test Device',
  }),
  getDevicePrivateKey: () => Promise.resolve('dGVzdC1wcml2YXRlLWtleQ=='),
}));

const {
  createFamily,
  createInvite,
  createJoinRequest,
} = await import('@/modules/family/family-service');

describe('family service', () => {
  it('createFamily validates empty name', async () => {
    expect(createFamily('')).rejects.toThrow('Nama keluarga wajib diisi.');
    expect(createFamily('  ')).rejects.toThrow('Nama keluarga wajib diisi.');
  });

  it('createInvite returns url with only invite id', async () => {
    const result = await createInvite('fam-1');
    expect(result.inviteId).toBe('abc-123');
    expect(result.url).toContain('/invite/abc-123');
    expect(result.url).not.toContain('key=');
    expect(result.url).not.toContain('encrypted');
  });

  it('createJoinRequest throws for invalid invite', async () => {
    expect(createJoinRequest('bad-invite')).rejects.toThrow();
  });
});
