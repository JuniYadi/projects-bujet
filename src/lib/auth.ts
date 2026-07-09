import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as QueryParams from 'expo-auth-session/build/QueryParams';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

export class AuthProviderUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthProviderUnavailableError';
  }
}
export async function signInWithApple(): Promise<User> {

  if (Platform.OS !== 'ios') {
    throw new AuthProviderUnavailableError(
      'Apple sign-in is not available on this device.',
    );
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    if (!credential.identityToken) {
      throw new AuthProviderUnavailableError(
        'No identity token from Apple sign-in.',
      );
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });

    if (error) throw error;
    if (!data.user) throw new Error('No user returned from Apple sign-in');

    return data.user;
  } catch (e) {
    if (
      e instanceof Error &&
      (e.message === 'ERR_REQUEST_CANCELED' || e.message.includes('cancel'))
    ) {
      throw new AuthProviderUnavailableError('Apple sign-in was cancelled.');
    }
    throw e;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

  if (
    !webClientId ||
    webClientId === 'your-client-id.apps.googleusercontent.com'
  ) {
    throw new AuthProviderUnavailableError('Google belum dikonfigurasi.');
  }

  GoogleSignin.configure({
    webClientId,
  });

  await GoogleSignin.hasPlayServices();
  const result = await GoogleSignin.signIn();

  if (result.type === 'cancelled') {
    throw new AuthProviderUnavailableError('Google sign-in was cancelled.');
  }

  const idToken = result.data?.idToken;

  if (!idToken) {
    throw new Error('No idToken from Google sign-in');
  }

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token: idToken,
  });

  if (error) throw error;
  if (!data.user) throw new Error('No user returned from Google sign-in');

  return data.user;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
export async function signInWithOtp(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function createSessionFromUrl(url: string): Promise<Session | null> {
  const { params, errorCode } = QueryParams.getQueryParams(url);
  if (errorCode) throw new Error(errorCode);
  const { access_token, refresh_token } = params;
  if (!access_token) return null;

  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
  return data.session;
}

export async function verifyOtp(email: string, token: string): Promise<User> {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });
  if (error) throw error;
  if (!data.user) throw new Error('No user returned from OTP verification');
  return data.user;
}
