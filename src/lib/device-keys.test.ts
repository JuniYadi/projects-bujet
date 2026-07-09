import { describe, it, expect, mock, beforeEach } from 'bun:test';

// ----------------------------------------------------------------
// Mocks
// ----------------------------------------------------------------

mock.module('react-native', () => ({
  Platform: { OS: 'web' },
  NativeModules: {},
  TurboModuleRegistry: { getEnforcing: () => null },
}));

// SecureStore mock
const mockSecureStore: Record<string, string> = {};
mock.module('expo-secure-store', () => ({
  getItemAsync: mock((key: string) => Promise.resolve(mockSecureStore[key] ?? null)),
  setItemAsync: mock((key: string, value: string) => {
    mockSecureStore[key] = value;
    return Promise.resolve();
  }),
  deleteItemAsync: mock((key: string) => {
    delete mockSecureStore[key];
    return Promise.resolve();
  }),
}));

// Device mock
mock.module('expo-device', () => ({
  deviceName: 'TestPhone',
  modelName: 'Pixel 9',
}));

// Crypto mock
mock.module('@/lib/crypto', () => ({
  generateDeviceKeypair: mock(() => ({
    publicKey: 'test-public-key',
    privateKey: 'test-private-key',
  })),
}));

// ----------------------------------------------------------------
// Supabase query mock
// ----------------------------------------------------------------
// maybeSingle() returns a single row object OR null.
// The query chain: from().select().eq().eq().maybeSingle()
// insert() returns { select() { single() => result } }

let maybeSingleRow: Record<string, unknown> | null = { id: 'dev-1', public_key: 'pub-key' };
let insertSingleRow: Record<string, unknown> | null = { id: 'new-dev-1', public_key: 'test-public-key' };
let insertError: Error | null = null;

function makeQueryChain() {
  // The main chain object — every method returns itself
  const chain: Record<string, unknown> = {};
  chain.select = mock(() => chain);
  chain.eq = mock(() => chain);
  chain.order = mock(() => chain);
  chain.is = mock(() => chain);
  chain.gte = mock(() => chain);
  chain.lte = mock(() => chain);
  chain.maybeSingle = mock(() => Promise.resolve({ data: maybeSingleRow, error: null }));
  chain.single = mock(() => Promise.resolve({ data: maybeSingleRow, error: null }));
  chain.insert = mock(() => ({
    select: mock(() => ({
      single: mock(() => Promise.resolve({ data: insertSingleRow, error: insertError })),
    })),
  }));
  return chain;
}

const mockFrom = mock((table: string) => makeQueryChain());

mock.module('@/lib/supabase', () => ({
  supabase: { from: mockFrom },
}));

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('device-keys', () => {
  let deviceKeys: typeof import('@/lib/device-keys');

  beforeEach(async () => {
    Object.keys(mockSecureStore).forEach((k) => delete mockSecureStore[k]);
    maybeSingleRow = { id: 'dev-1', public_key: 'pub-key' };
    insertSingleRow = { id: 'new-dev-1', public_key: 'test-public-key' };
    insertError = null;
    mockFrom.mockClear();

    deviceKeys = await import('@/lib/device-keys?cb=' + Math.random());
  });

  describe('getOrCreateDeviceKey', () => {
    it('stores JSON with deviceKeyId, publicKey, privateKey, deviceName after first login', async () => {
      // No stored key → fresh insert
      insertSingleRow = { id: 'new-dev-1', public_key: 'test-public-key' };

      const result = await deviceKeys.getOrCreateDeviceKey('u1');

      expect(result.id).toBe('new-dev-1');
      expect(result.userId).toBe('u1');

      // Check JSON was stored in SecureStore
      const stored = mockSecureStore['bujet.deviceKey.u1'];
      expect(stored).toBeDefined();
      const parsed = JSON.parse(stored);
      expect(parsed.deviceKeyId).toBe('new-dev-1');
      expect(parsed.publicKey).toBe('test-public-key');
      expect(parsed.privateKey).toBe('test-private-key');
      expect(parsed.deviceName).toBe('TestPhone');
    });

    it('reuses existing deviceKeyId from SecureStore JSON when row still exists', async () => {
      // Pre-populate SecureStore with valid JSON
      const existing = {
        deviceKeyId: 'dev-1',
        publicKey: 'pub-key',
        privateKey: 'private-key',
        deviceName: 'OldPhone',
      };
      mockSecureStore['bujet.deviceKey.u1'] = JSON.stringify(existing);

      const result = await deviceKeys.getOrCreateDeviceKey('u1');

      // Should query by id and user_id, not just user_id
      expect(mockFrom).toHaveBeenCalledWith('device_keys');

      expect(result.id).toBe('dev-1');
    });

    it('generates new key when SecureStore JSON points to missing row', async () => {
      // Pre-populate with valid JSON but the row doesn't exist in DB
      const existing = {
        deviceKeyId: 'missing-dev',
        publicKey: 'old-pub',
        privateKey: 'old-priv',
        deviceName: 'OldPhone',
      };
      mockSecureStore['bujet.deviceKey.u1'] = JSON.stringify(existing);
      maybeSingleRow = null; // row not found

      insertSingleRow = { id: 'new-dev', public_key: 'new-pub' };

      const result = await deviceKeys.getOrCreateDeviceKey('u1');

      expect(result.id).toBe('new-dev');
      const stored = JSON.parse(mockSecureStore['bujet.deviceKey.u1']);
      expect(stored.deviceKeyId).toBe('new-dev');
      expect(stored.privateKey).toBe('test-private-key');
    });

    it('deletes SecureStore key and throws on insert failure', async () => {
      maybeSingleRow = null; // no stored key
      insertError = new Error('DB error');

      await expect(deviceKeys.getOrCreateDeviceKey('u1')).rejects.toThrow('DB error');

      // SecureStore key should be deleted
      const stored = mockSecureStore['bujet.deviceKey.u1'];
      expect(stored).toBeUndefined();
    });
  });

  describe('getDevicePrivateKey', () => {
    it('returns privateKey from JSON stored record', async () => {
      const existing = {
        deviceKeyId: 'dev-1',
        publicKey: 'pub-key',
        privateKey: 'my-priv-key',
        deviceName: 'Phone',
      };
      mockSecureStore['bujet.deviceKey.u1'] = JSON.stringify(existing);

      const key = await deviceKeys.getDevicePrivateKey('u1');
      expect(key).toBe('my-priv-key');
    });

    it('returns null for old raw-string format', async () => {
      // Old format: raw private key string
      mockSecureStore['bujet.deviceKey.u1'] = 'old-raw-private-key';

      const key = await deviceKeys.getDevicePrivateKey('u1');
      expect(key).toBeNull();
    });

    it('returns null when no stored key exists', async () => {
      const key = await deviceKeys.getDevicePrivateKey('u1');
      expect(key).toBeNull();
    });
  });
});
