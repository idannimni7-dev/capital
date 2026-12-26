// @ts-ignore Node.js crypto is available at runtime; this project is missing its Node type definitions.
import crypto from 'crypto';

export const ALGORITHM = 'aes-256-gcm';
export const IV_LENGTH = 12; // Standard for GCM
export const KEY_LENGTH = 32;
export const ITERATIONS = 100000;
export const SALT_LENGTH = 32;

/**
 * Derive a 256-bit key from a password and an explicit salt.
 * The salt is always supplied by the caller so that every installation can
 * use its own random salt instead of a hard-coded constant.
 */
export function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, 'sha256');
}

export function encryptWithKey(key: Buffer, plainData: Record<string, any>): {
  encryptedData: string;
  iv: string;
  tag: string;
} {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const jsonStr = JSON.stringify(plainData);
  let encrypted = cipher.update(jsonStr, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');

  return { encryptedData: encrypted, iv: iv.toString('hex'), tag };
}

export function decryptWithKey(
  key: Buffer,
  encryptedData: string,
  ivHex: string,
  tagHex: string
): Record<string, any> {
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return JSON.parse(decrypted);
}

/**
 * Generate a deterministic hash for deduplication of transactions.
 * Uses provider, account, identifier, date, and amount.
 */
export function createTransactionHash(
  provider: string,
  originalId: string | number,
  date: string,
  amount: number,
  description: string
): string {
  const data = `${provider}|${originalId || ''}|${date}|${amount.toFixed(2)}|${description.trim()}`;
  return crypto.createHash('sha256').update(data).digest('hex');
}
