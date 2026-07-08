import { x25519 } from '@noble/curves/ed25519.js';
import { gcm } from '@noble/ciphers/aes.js';
import { randomBytes } from 'react-native-get-random-values';

export function generateDeviceKeypair(): { publicKey: string; privateKey: string } {
  const secretKey = x25519.utils.randomSecretKey();
  const publicKey = x25519.getPublicKey(secretKey);

  return {
    publicKey: btoa(String.fromCharCode(...publicKey)),
    privateKey: btoa(String.fromCharCode(...secretKey)),
  };
}

export function deriveSharedSecret(
  privateKeyBase64: string,
  publicKeyBase64: string,
): Uint8Array {
  const privateKey = new Uint8Array(
    atob(privateKeyBase64).split('').map((c) => c.charCodeAt(0)),
  );
  const publicKey = new Uint8Array(
    atob(publicKeyBase64).split('').map((c) => c.charCodeAt(0)),
  );
  return x25519.getSharedSecret(privateKey, publicKey);
}

export function generateFamilyKey(): Uint8Array {
  return randomBytes(32);
}

export function encryptWithAES256GCM(
  plaintext: string,
  key: Uint8Array,
): { nonce: string; ciphertext: string; tag: string } {
  const nonce = randomBytes(12);
  const plainBytes = new TextEncoder().encode(plaintext);

  const cipher = gcm(key, nonce);
  const combined = cipher.encrypt(plainBytes);

  // GCM tag is the last 16 bytes
  const tag = combined.slice(combined.length - 16);
  const data = combined.slice(0, combined.length - 16);

  return {
    nonce: btoa(String.fromCharCode(...nonce)),
    ciphertext: btoa(String.fromCharCode(...data)),
    tag: btoa(String.fromCharCode(...tag)),
  };
}

export function decryptWithAES256GCM(
  encrypted: { nonce: string; ciphertext: string; tag: string },
  key: Uint8Array,
): string {
  const nonce = new Uint8Array(
    atob(encrypted.nonce).split('').map((c) => c.charCodeAt(0)),
  );
  const data = new Uint8Array(
    atob(encrypted.ciphertext).split('').map((c) => c.charCodeAt(0)),
  );
  const tag = new Uint8Array(
    atob(encrypted.tag).split('').map((c) => c.charCodeAt(0)),
  );

  const combined = new Uint8Array(data.length + tag.length);
  combined.set(data);
  combined.set(tag, data.length);

  const cipher = gcm(key, nonce);
  const plainBytes = cipher.decrypt(combined);

  return new TextDecoder().decode(plainBytes);
}

export function encryptExpenseDetails(
  payload: { item: string; rawInput: string; note: string | null },
  key: Uint8Array,
): { v: number; alg: string; nonce: string; ciphertext: string; tag: string } {
  const plaintext = JSON.stringify(payload);
  const encrypted = encryptWithAES256GCM(plaintext, key);
  return { v: 1, alg: 'AES-256-GCM', ...encrypted };
}
