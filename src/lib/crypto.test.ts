import { describe, it, expect, mock } from 'bun:test';
import { webcrypto } from 'node:crypto';

// Mock react-native-get-random-values for Node test environment
mock.module('react-native-get-random-values', () => ({
  randomBytes: (length: number) => {
    const buf = new Uint8Array(length);
    webcrypto.getRandomValues(buf);
    return buf;
  },
  getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
}));

// Also mock react-native since crypto.ts may transitively import it
mock.module('react-native', () => ({}));
mock.module('@noble/ciphers/aes', () => ({}));
mock.module('@noble/curves/ed25519', () => ({}));

const {
  generateDeviceKeypair,
  deriveSharedSecret,
  encryptWithAES256GCM,
  decryptWithAES256GCM,
  generateFamilyKey,
} = await import('@/lib/crypto');

describe('crypto', () => {
  it('generates valid device keypair', () => {
    const { publicKey, privateKey } = generateDeviceKeypair();
    expect(publicKey).toBeTruthy();
    expect(privateKey).toBeTruthy();
    expect(typeof publicKey).toBe('string');
    expect(typeof privateKey).toBe('string');
  });

  it('two X25519 keypairs derive identical shared key', () => {
    const alice = generateDeviceKeypair();
    const bob = generateDeviceKeypair();

    const aliceShared = deriveSharedSecret(alice.privateKey, bob.publicKey);
    const bobShared = deriveSharedSecret(bob.privateKey, alice.publicKey);

    expect(aliceShared).toEqual(bobShared);
    expect(aliceShared.length).toBe(32);
  });

  it('AES-GCM roundtrip: decrypt returns original payload', () => {
    const key = generateFamilyKey();
    const original = 'Hello Bujet!';

    const encrypted = encryptWithAES256GCM(original, key);
    const decrypted = decryptWithAES256GCM(encrypted, key);

    expect(decrypted).toBe(original);
  });

  it('decrypt with wrong key throws', () => {
    const key = generateFamilyKey();
    const wrongKey = generateFamilyKey();
    const original = 'Secret message';

    const encrypted = encryptWithAES256GCM(original, key);

    expect(() => decryptWithAES256GCM(encrypted, wrongKey)).toThrow();
  });

  it('encrypt returns correct envelope shape', () => {
    const key = generateFamilyKey();
    const encrypted = encryptWithAES256GCM('test', key);

    expect(encrypted).toHaveProperty('nonce');
    expect(encrypted).toHaveProperty('ciphertext');
    expect(encrypted).toHaveProperty('tag');
  });
});
