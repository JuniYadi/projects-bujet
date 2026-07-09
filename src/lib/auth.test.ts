import { describe, it, expect, mock, beforeEach } from 'bun:test';

// ----------------------------------------------------------------
// Mocks — registered before any source imports
// ----------------------------------------------------------------

mock.module('react-native', () => ({
  Platform: { OS: 'web' },
  NativeModules: {},
  TurboModuleRegistry: { getEnforcing: () => null },
  StyleSheet: { create: (s: Record<string, unknown>) => s },
}));

// Apple auth mock
mock.module('expo-apple-authentication', () => ({
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
  signInAsync: mock(() => Promise.resolve({ identityToken: 'apple-id-token' })),
}));

// Google sign-in mock
const mockGoogleSignIn = {
  configure: mock(() => {}),
  hasPlayServices: mock(() => Promise.resolve(true)),
  signIn: mock(() =>
    Promise.resolve({ type: 'success' as const, data: { idToken: 'google-id-token' } }),
  ),
};
mock.module('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: mockGoogleSignIn,
}));

// Supabase mock
const mockGetSession = mock(() =>
  Promise.resolve({ data: { session: { user: { id: 'u1', email: 'test@test.com' } } }, error: null }),
);
const mockSignInWithIdToken = mock(() =>
  Promise.resolve({ data: { user: { id: 'u1' } }, error: null }),
);
const mockSignOut = mock(() => Promise.resolve({ error: null }));

mock.module('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      signInWithIdToken: mockSignInWithIdToken,
      signOut: mockSignOut,
    },
  },
}));

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

function setGoogleWebClientId(id: string) {
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = id;
}
function clearGoogleWebClientId() {
  delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('auth', () => {
  let auth: typeof import('@/lib/auth');

  beforeEach(async () => {
    clearGoogleWebClientId();
    mockGetSession.mockClear();
    mockSignInWithIdToken.mockClear();
    mockSignOut.mockClear();
    mockGoogleSignIn.configure.mockClear();
    mockGoogleSignIn.hasPlayServices.mockClear();
    mockGoogleSignIn.signIn.mockClear();

    // Dynamic import after mocks are registered
    auth = await import('@/lib/auth');
  });

  describe('getSessionUser', () => {
    it('returns the session user from supabase.auth.getSession()', async () => {
      const user = await auth.getSessionUser();
      expect(user).toBeDefined();
      expect(user!.id).toBe('u1');
      expect(mockGetSession).toHaveBeenCalledTimes(1);
    });

    it('returns null when no session exists', async () => {
      mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null });
      const user = await auth.getSessionUser();
      expect(user).toBeNull();
    });
  });

  describe('signInWithGoogle', () => {
    it('throws "Google belum dikonfigurasi." for missing web client ID', async () => {
      clearGoogleWebClientId();
      await expect(auth.signInWithGoogle()).rejects.toThrow(auth.AuthProviderUnavailableError);
      await expect(auth.signInWithGoogle()).rejects.toThrow('Google belum dikonfigurasi.');
    });

    it('throws "Google belum dikonfigurasi." for placeholder web client ID', async () => {
      setGoogleWebClientId('your-client-id.apps.googleusercontent.com');
      await expect(auth.signInWithGoogle()).rejects.toThrow('Google belum dikonfigurasi.');
    });

    it('passes a successful idToken to supabase.auth.signInWithIdToken', async () => {
      setGoogleWebClientId('real-client-id.apps.googleusercontent.com');

      const user = await auth.signInWithGoogle();
      expect(user).toBeDefined();
      expect(mockSignInWithIdToken).toHaveBeenCalledWith({
        provider: 'google',
        token: 'google-id-token',
      });
    });

    it('throws AuthProviderUnavailableError when Google sign-in is cancelled', async () => {
      setGoogleWebClientId('real-client-id.apps.googleusercontent.com');

      // Use mockImplementation per test so both assertions work
      mockGoogleSignIn.signIn.mockImplementation(() =>
        Promise.resolve({ type: 'cancelled' as const }),
      );

      await expect(auth.signInWithGoogle()).rejects.toThrow(auth.AuthProviderUnavailableError);
      await expect(auth.signInWithGoogle()).rejects.toThrow('Google sign-in was cancelled.');
    });
  });

  describe('signOut', () => {
    it('resolves successfully when supabase signOut succeeds', async () => {
      mockSignOut.mockResolvedValueOnce({ error: null });
      await expect(auth.signOut()).resolves.toBeUndefined();
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });

    it('forwards Supabase errors', async () => {
      const supabaseError = new Error('Network error');
      mockSignOut.mockResolvedValueOnce({ error: supabaseError });
      await expect(auth.signOut()).rejects.toThrow('Network error');
    });
  });
});
