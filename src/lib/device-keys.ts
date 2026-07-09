import * as SecureStore from 'expo-secure-store';
import * as Device from 'expo-device';
import { supabase } from '@/lib/supabase';
import { generateDeviceKeypair } from '@/lib/crypto';

export type DeviceKeyRecord = {
  id: string;
  userId: string;
  publicKey: string;
  deviceName: string;
};

export type StoredDeviceKey = {
  deviceKeyId: string;
  publicKey: string;
  privateKey: string;
  deviceName: string;
};

function secureStoreKey(userId: string): string {
  return `bujet.deviceKey.${userId}`;
}

async function getDeviceName(): Promise<string> {
  const name = Device.deviceName;
  if (name) return name;
  const model = Device.modelName;
  return model ?? 'Perangkat ini';
}

function parseStoredKey(value: string): StoredDeviceKey | null {
  try {
    const parsed = JSON.parse(value);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.deviceKeyId === 'string' &&
      typeof parsed.privateKey === 'string'
    ) {
      return parsed as StoredDeviceKey;
    }
    return null; // malformed JSON or old raw-string format
  } catch {
    return null; // not JSON — old raw-string format
  }
}

export async function getOrCreateDeviceKey(
  userId: string,
): Promise<DeviceKeyRecord> {
  const storedValue = await SecureStore.getItemAsync(secureStoreKey(userId));
  const stored = storedValue ? parseStoredKey(storedValue) : null;

  // If valid JSON with deviceKeyId, verify the row still exists in Supabase
  if (stored) {
    const { data } = await supabase
      .from('device_keys')
      .select('id, public_key')
      .eq('id', stored.deviceKeyId)
      .eq('user_id', userId)
      .maybeSingle();

    if (data) {
      const deviceName = await getDeviceName();
      return {
        id: data.id,
        userId,
        publicKey: data.public_key,
        deviceName,
      };
    }
    // Row missing — fall through to generate new keypair
  }

  // Generate new keypair
  const keypair = generateDeviceKeypair();
  const deviceName = await getDeviceName();

  // Insert public key into Supabase
  const { data, error } = await supabase
    .from('device_keys')
    .insert({
      user_id: userId,
      public_key: keypair.publicKey,
      device_name: deviceName,
    })
    .select('id, public_key')
    .single();

  if (error) {
    // Clean up SecureStore on failure
    await SecureStore.deleteItemAsync(secureStoreKey(userId));
    throw error;
  }

  // Store JSON record only after insert succeeds
  const storedKey: StoredDeviceKey = {
    deviceKeyId: data.id,
    publicKey: keypair.publicKey,
    privateKey: keypair.privateKey,
    deviceName,
  };
  await SecureStore.setItemAsync(secureStoreKey(userId), JSON.stringify(storedKey));

  return {
    id: data.id,
    userId,
    publicKey: data.public_key,
    deviceName,
  };
}

export async function getDevicePrivateKey(
  userId: string,
): Promise<string | null> {
  const value = await SecureStore.getItemAsync(secureStoreKey(userId));
  if (!value) return null;

  const stored = parseStoredKey(value);
  if (!stored) return null; // old raw-string format

  return stored.privateKey;
}
