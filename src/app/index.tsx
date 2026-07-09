import { useState, useEffect } from 'react';
import { Text, View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { hydrateSignedInState, clearSignedInState } from '@/lib/app-bootstrap';

export default function Index() {
  const [status, setStatus] = useState<'loading' | 'signedOut' | 'ready'>('loading');

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        hydrateSignedInState(session.user).then(() => {
          if (mounted) setStatus('ready');
        });
      } else {
        clearSignedInState();
        if (mounted) setStatus('signedOut');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          hydrateSignedInState(session.user).then(() => {
            if (mounted) setStatus('ready');
          });
        } else {
          clearSignedInState();
          if (mounted) setStatus('signedOut');
        }
      },
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12, fontSize: 18, color: '#6F625B' }}>
          Loading Bujet...
        </Text>
      </View>
    );
  }

  if (status === 'ready') {
    return <Redirect href="/(tabs)/today" />;
  }

  return <Redirect href="/(onboarding)" />;
}
