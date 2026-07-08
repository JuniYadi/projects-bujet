import { Redirect } from 'expo-router';
import { useAppStore } from '@/stores/app-store';

export default function Index() {
  const currentUser = useAppStore((s) => s.currentUser);

  if (currentUser) {
    return <Redirect href="/(tabs)/today" />;
  }

  return <Redirect href="/(onboarding)" />;
}
