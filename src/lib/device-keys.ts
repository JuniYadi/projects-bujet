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

function secureStoreKey(userId: string): string {
  return `bujet.deviceKey.${userId}`;
}

async function getDeviceName(): Promise<string> {
  const name = Device.deviceName;
  if (name) return name;
  const model = Device.modelName;
  return model ?? 'Perangkat ini';
}

export async function getOrCreateDeviceKey(
  userId: string,
): Promise<DeviceKeyRecord> {
  // Check SecureStore for existing private key
  const existingPrivateKey = await SecureStore.getItemAsync(
    secureStoreKey(userId),
  );

  if (existingPrivateKey) {
    // Fetch public key from Supabase
    const { data } = await supabase
      .from('device_keys')
      .select('id, public_key')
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
  }

  // Generate new keypair
  const keypair = generateDeviceKeypair();
  const deviceName = await getDeviceName();

  // Store private key in SecureStore
  await SecureStore.setItemAsync(secureStoreKey(userId), keypair.privateKey);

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
  return SecureStore.getItemAsync(secureStoreKey(userId));
}
