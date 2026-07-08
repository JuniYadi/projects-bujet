import { supabase } from '@/lib/supabase';
import { getDevicePrivateKey, getOrCreateDeviceKey } from '@/lib/device-keys';
import {
  deriveSharedSecret,
  generateFamilyKey,
  encryptWithAES256GCM,
  decryptWithAES256GCM,
} from '@/lib/crypto';
import { useSessionStore } from '@/stores/session-store';
import { useAppStore } from '@/stores/app-store';
import type { Family } from '@/types';

export async function createFamily(name: string): Promise<Family> {
  const trimmed = name.trim();
  if (trimmed.length < 1) {
    throw new Error('Nama keluarga wajib diisi.');
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: existingMember } = await supabase
    .from('family_members')
    .select('family_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existingMember) {
    const { data: existingFamily } = await supabase
      .from('families')
      .select('*')
      .eq('id', existingMember.family_id)
      .single();

    if (existingFamily) {
      throw new Error('Satu keluarga dulu untuk MVP.');
    }
  }

  const { data: family, error: famError } = await supabase
    .from('families')
    .insert({ name: trimmed, owner_id: user.id })
    .select('*')
    .single();

  if (famError) throw famError;

  try {
    const { error: memberError } = await supabase
      .from('family_members')
      .insert({ family_id: family.id, user_id: user.id, role: 'owner' });
    if (memberError) throw memberError;

    const familyKey = generateFamilyKey();
    const deviceKey = await getOrCreateDeviceKey(user.id);
    const privateKey = await getDevicePrivateKey(user.id);
    if (!privateKey) throw new Error('Device private key not found');

    const sharedSecret = deriveSharedSecret(privateKey, deviceKey.publicKey);
    const encryptedKey = encryptWithAES256GCM(
      btoa(String.fromCharCode(...familyKey)),
      sharedSecret,
    );

    const { error: shareError } = await supabase
      .from('family_key_shares')
      .insert({
        family_id: family.id,
        user_id: user.id,
        device_key_id: deviceKey.id,
        encrypted_family_key: encryptedKey,
      });
    if (shareError) throw shareError;

    useSessionStore.getState().setFamilyKey(familyKey);
    useAppStore.getState().setFamily(family);
    useAppStore.getState().setMembers([
      { userId: user.id, name: user.user_metadata?.full_name ?? 'Pemilik', role: 'owner' },
    ]);

    return family;
  } catch (err) {
    await supabase.from('families').delete().eq('id', family.id);
    throw err;
  }
}

export async function createInvite(familyId: string): Promise<{ inviteId: string; url: string }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('family_invites')
    .insert({ family_id: familyId, created_by: user.id })
    .select('id')
    .single();

  if (error) throw error;

  const appUrl = process.env.EXPO_PUBLIC_APP_URL ?? 'https://bujet.app';
  return { inviteId: data.id, url: `${appUrl}/invite/${data.id}` };
}

export async function createJoinRequest(inviteId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: invite, error: inviteError } = await supabase
    .from('family_invites')
    .select('family_id')
    .eq('id', inviteId)
    .maybeSingle();

  if (inviteError || !invite) {
    throw new Error('Undangan tidak valid.');
  }

  const deviceKey = await getOrCreateDeviceKey(user.id);

  const { error } = await supabase
    .from('family_join_requests')
    .insert({
      family_id: invite.family_id,
      invite_id: inviteId,
      user_id: user.id,
      device_key_id: deviceKey.id,
      status: 'pending',
    });

  if (error) throw error;
}

export async function approveJoinRequest(requestId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: request, error: reqError } = await supabase
    .from('family_join_requests')
    .select('*')
    .eq('id', requestId)
    .single();

  if (reqError || !request) throw new Error('Request not found');

  let familyKey = useSessionStore.getState().familyKey;
  if (!familyKey) {
    const { data: ownerShare } = await supabase
      .from('family_key_shares')
      .select('encrypted_family_key')
      .eq('family_id', request.family_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!ownerShare) throw new Error('Kunci keluarga belum tersedia di perangkat ini.');

    const privateKey = await getDevicePrivateKey(user.id);
    if (!privateKey) throw new Error('Kunci keluarga belum tersedia di perangkat ini.');

    const { data: ownerDevice } = await supabase
      .from('device_keys')
      .select('public_key')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!ownerDevice) throw new Error('Owner device key not found');

    const sharedSecret = deriveSharedSecret(privateKey, ownerDevice.public_key);
    const keyB64 = decryptWithAES256GCM(
      ownerShare.encrypted_family_key as { nonce: string; ciphertext: string; tag: string },
      sharedSecret,
    );
    familyKey = new Uint8Array(atob(keyB64).split('').map((c) => c.charCodeAt(0)));
    useSessionStore.getState().setFamilyKey(familyKey);
  }

  const { data: memberDevice } = await supabase
    .from('device_keys')
    .select('public_key')
    .eq('id', request.device_key_id)
    .maybeSingle();

  if (!memberDevice) throw new Error('Member device key not found');

  const privateKey = await getDevicePrivateKey(user.id);
  if (!privateKey) throw new Error('Kunci keluarga belum tersedia di perangkat ini.');

  const sharedSecret = deriveSharedSecret(privateKey, memberDevice.public_key);
  const encryptedMemberKey = encryptWithAES256GCM(
    btoa(String.fromCharCode(...familyKey)),
    sharedSecret,
  );

  const { error: shareError } = await supabase
    .from('family_key_shares')
    .insert({
      family_id: request.family_id,
      user_id: request.user_id,
      device_key_id: request.device_key_id,
      encrypted_family_key: encryptedMemberKey,
    });
  if (shareError) throw shareError;

  const { error: memberError } = await supabase
    .from('family_members')
    .insert({ family_id: request.family_id, user_id: request.user_id, role: 'member' });

  if (memberError) {
    await supabase.from('family_key_shares').delete().match({
      family_id: request.family_id,
      user_id: request.user_id,
      device_key_id: request.device_key_id,
    });
    throw memberError;
  }

  await supabase
    .from('family_join_requests')
    .update({ status: 'approved', decided_at: new Date().toISOString() })
    .eq('id', requestId);

  const currentMembers = useAppStore.getState().members;
  useAppStore.getState().setMembers([
    ...currentMembers,
    { userId: request.user_id, name: 'Anggota', role: 'member', deviceName: 'Perangkat' },
  ]);
}

export async function rejectJoinRequest(requestId: string): Promise<void> {
  const { error } = await supabase
    .from('family_join_requests')
    .update({ status: 'rejected', decided_at: new Date().toISOString() })
    .eq('id', requestId);

  if (error) throw error;
}

export async function loadFamilyKey(familyId: string): Promise<Uint8Array | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const privateKey = await getDevicePrivateKey(user.id);
  if (!privateKey) return null;

  const { data: share } = await supabase
    .from('family_key_shares')
    .select('encrypted_family_key')
    .eq('family_id', familyId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!share) return null;

  const { data: deviceKey } = await supabase
    .from('device_keys')
    .select('public_key')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!deviceKey) return null;

  try {
    const sharedSecret = deriveSharedSecret(privateKey, deviceKey.public_key);
    const keyB64 = decryptWithAES256GCM(
      share.encrypted_family_key as { nonce: string; ciphertext: string; tag: string },
      sharedSecret,
    );
    return new Uint8Array(atob(keyB64).split('').map((c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}
