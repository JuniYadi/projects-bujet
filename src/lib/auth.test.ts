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
mock.module('expo-auth-session/build/QueryParams', () => ({
  getQueryParams: (url: string) => {
    const params: Record<string, string> = {};
    const qs = url.split('?')[1];
    if (qs) {
      qs.split('&').forEach((p) => {
        const [k, v] = p.split('=');
        params[k] = decodeURIComponent(v ?? '');
      });
    }
    return { params, errorCode: null };
  },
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

const mockSignInWithIdToken = mock(() =>
  Promise.resolve({ data: { user: { id: 'u1' } }, error: null }),
);
const mockSignOut = mock(() => Promise.resolve({ error: null }));
const mockSignInWithOtp = mock(() => Promise.resolve({ data: {}, error: null }));
const mockVerifyOtp = mock(() =>
  Promise.resolve({ data: { user: { id: 'u1' } }, error: null }),
);
const mockSetSession = mock(() =>
  Promise.resolve({ data: { session: { user: { id: 'u1' } } }, error: null }),
);

mock.module('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithIdToken: mockSignInWithIdToken,
      signOut: mockSignOut,
      signInWithOtp: mockSignInWithOtp,
      verifyOtp: mockVerifyOtp,
      setSession: mockSetSession,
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
    mockSignInWithIdToken.mockClear();
    mockSignOut.mockClear();
    mockSignInWithOtp.mockClear();
    mockVerifyOtp.mockClear();
    mockSetSession.mockClear();
    mockGoogleSignIn.configure.mockClear();
    mockGoogleSignIn.hasPlayServices.mockClear();
    mockGoogleSignIn.signIn.mockClear();

    auth = await import('@/lib/auth');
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

  describe('signInWithOtp', () => {
    it('calls supabase.auth.signInWithOtp without emailRedirectTo', async () => {
      await auth.signInWithOtp('test@test.com');
      expect(mockSignInWithOtp).toHaveBeenCalledWith({
        email: 'test@test.com',
        options: { shouldCreateUser: true },
      });
    });

    it('throws Supabase errors', async () => {
      const supabaseError = new Error('Rate limit exceeded');
      mockSignInWithOtp.mockResolvedValueOnce({ data: {}, error: supabaseError });
      await expect(auth.signInWithOtp('test@test.com')).rejects.toThrow('Rate limit exceeded');
    });
  });

  describe('createSessionFromUrl', () => {
    it('extracts tokens from URL and creates session', async () => {
      const session = await auth.createSessionFromUrl(
        'bujet://auth/callback?access_token=abc&refresh_token=def'
      );
      expect(session).toBeDefined();
      expect(mockSetSession).toHaveBeenCalledWith({
        access_token: 'abc',
        refresh_token: 'def',
      });
    });

    it('returns null when no access_token in URL', async () => {
      const session = await auth.createSessionFromUrl('bujet://auth/callback');
      expect(session).toBeNull();
      expect(mockSetSession).not.toHaveBeenCalled();
    });

    it('throws Supabase errors', async () => {
      const supabaseError = new Error('Invalid tokens');
      mockSetSession.mockResolvedValueOnce({ data: { session: null }, error: supabaseError });
      await expect(
        auth.createSessionFromUrl('bujet://auth/callback?access_token=bad&refresh_token=bad')
      ).rejects.toThrow('Invalid tokens');
    });
  });

  describe('verifyOtp', () => {
    it('calls supabase.auth.verifyOtp and returns the user', async () => {
      const user = await auth.verifyOtp('test@test.com', '123456');
      expect(user).toBeDefined();
      expect(user.id).toBe('u1');
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: 'test@test.com',
        token: '123456',
        type: 'email',
      });
    });

    it('throws when no user is returned', async () => {
      mockVerifyOtp.mockResolvedValueOnce({ data: { user: null }, error: null });
      await expect(auth.verifyOtp('test@test.com', '123456')).rejects.toThrow(
        'No user returned from OTP verification',
      );
    });

    it('throws Supabase errors', async () => {
      const supabaseError = new Error('Invalid token');
      mockVerifyOtp.mockResolvedValueOnce({ data: {}, error: supabaseError });
      await expect(auth.verifyOtp('test@test.com', '123456')).rejects.toThrow('Invalid token');
    });
  });
});
