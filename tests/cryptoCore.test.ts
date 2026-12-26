import { describe, it, expect } from 'vitest';
import {
  deriveKey,
  encryptWithKey,
  decryptWithKey,
  createTransactionHash,
  SALT_LENGTH
} from '../server/services/cryptoCore.js';

describe('deriveKey', () => {
  it('produces a 256-bit key', () => {
    const key = deriveKey('master-password', Buffer.alloc(SALT_LENGTH, 1));
    expect(key.length).toBe(32);
  });

  it('is deterministic for the same password and salt', () => {
    const salt = Buffer.alloc(SALT_LENGTH, 7);
    expect(deriveKey('same', salt).equals(deriveKey('same', salt))).toBe(true);
  });

  it('produces different keys for different salts', () => {
    const a = deriveKey('same', Buffer.alloc(SALT_LENGTH, 1));
    const b = deriveKey('same', Buffer.alloc(SALT_LENGTH, 2));
    expect(a.equals(b)).toBe(false);
  });

  it('produces different keys for different passwords', () => {
    const salt = Buffer.alloc(SALT_LENGTH, 3);
    expect(deriveKey('one', salt).equals(deriveKey('two', salt))).toBe(false);
  });
});

describe('encryptWithKey / decryptWithKey', () => {
  const key = deriveKey('master-password', Buffer.alloc(SALT_LENGTH, 9));

  it('round-trips credentials', () => {
    const credentials = { companyId: 'hapoalim', userCode: '12345', password: 'סיסמה' };
    const { encryptedData, iv, tag } = encryptWithKey(key, credentials);

    expect(decryptWithKey(key, encryptedData, iv, tag)).toEqual(credentials);
  });

  it('never stores the plaintext in the ciphertext', () => {
    const { encryptedData } = encryptWithKey(key, { password: 'super-secret-value' });
    expect(encryptedData).not.toContain('super-secret-value');
  });

  it('uses a fresh IV per encryption', () => {
    const first = encryptWithKey(key, { a: 1 });
    const second = encryptWithKey(key, { a: 1 });
    expect(first.iv).not.toBe(second.iv);
    expect(first.encryptedData).not.toBe(second.encryptedData);
  });

  it('rejects a wrong key', () => {
    const { encryptedData, iv, tag } = encryptWithKey(key, { a: 1 });
    const wrongKey = deriveKey('other-password', Buffer.alloc(SALT_LENGTH, 9));
    expect(() => decryptWithKey(wrongKey, encryptedData, iv, tag)).toThrow();
  });

  it('rejects tampered ciphertext', () => {
    const { encryptedData, iv, tag } = encryptWithKey(key, { a: 1 });
    const tampered = encryptedData.slice(0, -2) + (encryptedData.endsWith('00') ? '11' : '00');
    expect(() => decryptWithKey(key, tampered, iv, tag)).toThrow();
  });

  it('rejects a tampered auth tag', () => {
    const { encryptedData, iv, tag } = encryptWithKey(key, { a: 1 });
    const tamperedTag = tag.slice(0, -2) + (tag.endsWith('00') ? '11' : '00');
    expect(() => decryptWithKey(key, encryptedData, iv, tamperedTag)).toThrow();
  });
});

describe('createTransactionHash', () => {
  it('is stable for identical transactions', () => {
    const a = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    const b = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    expect(a).toBe(b);
  });

  it('differs when the amount differs', () => {
    const a = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    const b = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.6, 'ארומה');
    expect(a).not.toBe(b);
  });

  it('differs across providers', () => {
    const a = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    const b = createTransactionHash('leumi', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    expect(a).not.toBe(b);
  });

  it('ignores surrounding whitespace in the description', () => {
    const a = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    const b = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, '  ארומה  ');
    expect(a).toBe(b);
  });

  it('returns a 64-character sha256 hex digest', () => {
    const hash = createTransactionHash('hapoalim', 'tx-1', '2026-11-10', -42.5, 'ארומה');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
