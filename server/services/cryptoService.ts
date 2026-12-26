// @ts-ignore Node.js crypto is available at runtime; this project is missing its Node type definitions.
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard for GCM
const KEY_LENGTH = 32;
const ITERATIONS = 100000;

// In-Memory master password session cache (strictly stored in RAM while app is unlocked)
let inMemoryMasterKey: ReturnType<typeof crypto.pbkdf2Sync> | null = null;

/**
 * Cache master password key in RAM after successful login
 */
export function setInMemoryMasterPassword(masterPasswordPlain: string): void {
  // Derive a strong 256-bit key using PBKDF2
  inMemoryMasterKey = crypto.pbkdf2Sync(
    masterPasswordPlain,
    'capital_fixed_session_salt_2026',
    ITERATIONS,
    KEY_LENGTH,
    'sha256'
  );
}

/**
 * Clear master key from memory on logout
 */
export function clearInMemoryMasterPassword(): void {
  if (inMemoryMasterKey) {
    inMemoryMasterKey.fill(0); // Zero out memory
    inMemoryMasterKey = null;
  }
}

/**
 * Check if the app is currently unlocked in RAM
 */
export function isMasterKeyAvailable(): boolean {
  return inMemoryMasterKey !== null;
}

/**
 * Encrypt sensitive bank credentials using AES-256-GCM.
 * Never stores plain credentials on disk.
 */
export function encryptCredentials(plainData: Record<string, any>, customPassword?: string): {
  encryptedData: string;
  iv: string;
  tag: string;
} {
  let key: Uint8Array;
  if (customPassword) {
    key = crypto.pbkdf2Sync(customPassword, 'capital_fixed_session_salt_2026', ITERATIONS, KEY_LENGTH, 'sha256');
  } else if (inMemoryMasterKey) {
    key = inMemoryMasterKey;
  } else {
    throw new Error('Master key is not available in memory. Please unlock the app first.');
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const jsonStr = JSON.stringify(plainData);
  let encrypted = cipher.update(jsonStr, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    tag
  };
}

/**
 * Decrypt sensitive bank credentials strictly in memory.
 */
export function decryptCredentials(
  encryptedData: string,
  ivHex: string,
  tagHex: string,
  customPassword?: string
): Record<string, any> {
  let key: Uint8Array;
  if (customPassword) {
    key = crypto.pbkdf2Sync(customPassword, 'capital_fixed_session_salt_2026', ITERATIONS, KEY_LENGTH, 'sha256');
  } else if (inMemoryMasterKey) {
    key = inMemoryMasterKey;
  } else {
    throw new Error('Master key is not available in memory. Please unlock the app first.');
  }

  const iv = Uint8Array.from(ivHex.match(/.{2}/g) ?? [], byte => parseInt(byte, 16));
  const tag = Uint8Array.from(tagHex.match(/.{2}/g) ?? [], byte => parseInt(byte, 16));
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
