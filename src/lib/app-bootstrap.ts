import type { User } from '@supabase/supabase-js';
import { useAppStore } from '@/stores/app-store';
import { useSessionStore } from '@/stores/session-store';
import { getOrCreateDeviceKey } from '@/lib/device-keys';
import { loadCurrentFamily } from '@/modules/family/family-service';
import { fetchExpenses } from '@/modules/expenses/expense-service';

export function userDisplayName(user: User): string {
  return (
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email ??
    'Pengguna'
  );
}

export async function hydrateSignedInState(user: User): Promise<void> {
  const displayName = userDisplayName(user);

  useAppStore.getState().setCurrentUser({
    id: user.id,
    name: displayName,
    email: user.email ?? null,
  });

  await getOrCreateDeviceKey(user.id);

  const { family, members, familyKey } = await loadCurrentFamily();

  useAppStore.getState().setFamily(family);
  useAppStore.getState().setMembers(members);
  useSessionStore.getState().setFamilyKey(familyKey);

  await fetchExpenses();
}

export function clearSignedInState(): void {
  useAppStore.getState().reset();
  useSessionStore.getState().setFamilyKey(null);
}
