import { describe, it, expect, mock, beforeEach } from 'bun:test';

// ----------------------------------------------------------------
// Mocks — registered before any source imports
// ----------------------------------------------------------------

// Polyfill support
mock.module('react-native-get-random-values', () => ({
  getRandomValues: (arr: Uint8Array) => arr,
  randomBytes: (n: number) => Buffer.alloc(n),
}));

// Comprehensive react-native mock so url-polyfill and supabase.ts can import
// Use a mutable object so we can switch Platform.OS between web/native tests.
const testPlatform: { OS: string } = { OS: 'web' };
let appStateHandler: ((state: string) => void) | null = null;

mock.module('react-native', () => ({
  Platform: testPlatform,
  AppState: {
    addEventListener: mock((event: string, handler: (state: string) => void) => {
      appStateHandler = handler;
      return { remove: () => {} };
    }),
  },
  NativeModules: {},
  TurboModuleRegistry: { getEnforcing: () => null },
}));

const mockStorage: Record<string, string> = {};

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: mock((key: string) => Promise.resolve(mockStorage[key] ?? null)),
    setItem: mock((key: string, value: string) => {
      mockStorage[key] = value;
      return Promise.resolve();
    }),
    removeItem: mock((key: string) => {
      delete mockStorage[key];
      return Promise.resolve();
    }),
  },
}));

let capturedUrl = '';
let capturedAnonKey = '';
let capturedOptions: Record<string, unknown> = {};
let mockStartAutoRefresh = mock(() => {});
let mockStopAutoRefresh = mock(() => {});

const mockCreateClient = mock(
  (url: string, anonKey: string, options?: Record<string, unknown>) => {
    capturedUrl = url;
    capturedAnonKey = anonKey;
    capturedOptions = options ?? {};
    mockStartAutoRefresh = mock(() => {});
    mockStopAutoRefresh = mock(() => {});
    return {
      auth: {
        startAutoRefresh: mockStartAutoRefresh,
        stopAutoRefresh: mockStopAutoRefresh,
      },
    };
  },
);

mock.module('@supabase/supabase-js', () => ({
  createClient: mockCreateClient,
  processLock: {},
}));

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

const SUPABASE_MODULE = '@/lib/supabase';

type SupabaseModule = typeof import('@/lib/supabase');

/** Cache-busting import that always re-evaluates the module */
let importCounter = 0;
async function freshImport(bust?: string): Promise<SupabaseModule> {
  importCounter++;
  const suffix = bust ?? importCounter;
  return import(`${SUPABASE_MODULE}?cb=${suffix}`);
}

function setEnv(url: string, anonKey: string) {
  process.env.EXPO_PUBLIC_SUPABASE_URL = url;
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = anonKey;
}

function clearEnv() {
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('supabase configuration', () => {
  beforeEach(() => {
    clearEnv();
    capturedUrl = '';
    capturedAnonKey = '';
    capturedOptions = {};
    mockCreateClient.mockClear();
    appStateHandler = null;
  });

  it('throws when EXPO_PUBLIC_SUPABASE_URL is missing', async () => {
    setEnv('', 'valid-key');
    await expect(freshImport('a')).rejects.toThrow(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  });

  it('throws when EXPO_PUBLIC_SUPABASE_ANON_KEY is missing', async () => {
    setEnv('https://project.supabase.co', '');
    await expect(freshImport('b')).rejects.toThrow(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  });

  it('throws when EXPO_PUBLIC_SUPABASE_URL is the placeholder from .env.example', async () => {
    setEnv('https://yourproject.supabase.co', 'valid-key');
    await expect(freshImport('c')).rejects.toThrow(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  });

  it('throws when EXPO_PUBLIC_SUPABASE_ANON_KEY is the placeholder from .env.example', async () => {
    setEnv('https://project.supabase.co', 'your-anon-key-here');
    await expect(freshImport('d')).rejects.toThrow(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  });

  it('calls createClient with web auth options (no AsyncStorage on web)', async () => {
    testPlatform.OS = 'web';
    appStateHandler = null;
    setEnv('https://project.supabase.co', 'my-real-anon-key');
    const mod = await freshImport('e');
    expect(mod.supabase).toBeDefined();
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(capturedUrl).toBe('https://project.supabase.co');
    expect(capturedAnonKey).toBe('my-real-anon-key');
    expect(capturedOptions.auth).toBeDefined();
    expect(capturedOptions.auth.autoRefreshToken).toBe(true);
    expect(capturedOptions.auth.persistSession).toBe(true);
    expect(capturedOptions.auth.detectSessionInUrl).toBe(false);
    expect(capturedOptions.auth.lock).toBeDefined();
    expect(capturedOptions.auth.storage).toBeUndefined();
    // No AppState handler registered on web
    expect(appStateHandler).toBeNull();
  });

  it('calls createClient with native auth options (AsyncStorage, AppState) on native', async () => {
    testPlatform.OS = 'ios';
    appStateHandler = null;
    setEnv('https://project.supabase.co', 'my-real-anon-key');
    const mod = await freshImport('f');
    expect(mod.supabase).toBeDefined();
    // On native, AsyncStorage is passed as auth.storage
    expect(capturedOptions.auth.storage).toBeDefined();
    // AppState change listener should have been registered
    expect(appStateHandler).not.toBeNull();
    // Simulate foreground → startAutoRefresh
    appStateHandler!('active');
    expect(mockStartAutoRefresh).toHaveBeenCalledTimes(1);
    // Simulate background → stopAutoRefresh
    appStateHandler!('background');
    expect(mockStopAutoRefresh).toHaveBeenCalledTimes(1);
  });
});
