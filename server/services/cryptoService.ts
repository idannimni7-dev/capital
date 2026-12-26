// @ts-ignore Node.js crypto is available at runtime; this project is missing its Node type definitions.
import crypto from 'crypto';
import { db } from '../db/index.js';
import {
  deriveKey,
  encryptWithKey,
  decryptWithKey,
  createTransactionHash,
  SALT_LENGTH
} from './cryptoCore.js';

export { createTransactionHash };

const SALT_SETTING_KEY = 'crypto_salt';

// Legacy salt used by earlier versions. Kept only to decrypt data that was
// encrypted before per-installation salts were introduced.
const LEGACY_SALT = 'capital_fixed_session_salt_2026';

// In-Memory master password session cache (strictly stored in RAM while app is unlocked)
let inMemoryMasterKey: Buffer | null = null;
let inMemoryMasterPassword: string | null = null;

/**
 * Return this installation's random PBKDF2 salt, creating it on first use.
 * A per-installation salt prevents precomputed rainbow-table attacks that a
 * hard-coded constant would allow.
 */
function getOrCreateSalt(): Buffer {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(SALT_SETTING_KEY) as
    | { value: string }
    | undefined;

  if (row?.value) {
    return Buffer.from(row.value, 'hex');
  }

  const salt = crypto.randomBytes(SALT_LENGTH);
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
    SALT_SETTING_KEY,
    salt.toString('hex')
  );
  return salt;
}

/**
 * Cache master password key in RAM after successful login
 */
export function setInMemoryMasterPassword(masterPasswordPlain: string): void {
  inMemoryMasterPassword = masterPasswordPlain;
  inMemoryMasterKey = deriveKey(masterPasswordPlain, getOrCreateSalt());
}

/**
 * Clear master key from memory on logout
 */
export function clearInMemoryMasterPassword(): void {
  if (inMemoryMasterKey) {
    inMemoryMasterKey.fill(0); // Zero out memory
    inMemoryMasterKey = null;
  }
  inMemoryMasterPassword = null;
}

/**
 * Check if the app is currently unlocked in RAM
 */
export function isMasterKeyAvailable(): boolean {
  return inMemoryMasterKey !== null;
}

function resolveKey(customPassword?: string): Buffer {
  if (customPassword) {
    return deriveKey(customPassword, getOrCreateSalt());
  }
  if (inMemoryMasterKey) {
    return inMemoryMasterKey;
  }
  throw new Error('Master key is not available in memory. Please unlock the app first.');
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
  return encryptWithKey(resolveKey(customPassword), plainData);
}

/**
 * Decrypt sensitive bank credentials strictly in memory.
 * Falls back to the legacy fixed salt so credentials encrypted by older
 * versions keep working after the upgrade.
 */
export function decryptCredentials(
  encryptedData: string,
  ivHex: string,
  tagHex: string,
  customPassword?: string
): Record<string, any> {
  try {
    return decryptWithKey(resolveKey(customPassword), encryptedData, ivHex, tagHex);
  } catch (err) {
    const legacyPassword = customPassword ?? inMemoryMasterPassword;
    if (legacyPassword === null) {
      throw err;
    }
    const legacyKey = deriveKey(legacyPassword, Buffer.from(LEGACY_SALT, 'utf8'));
    try {
      return decryptWithKey(legacyKey, encryptedData, ivHex, tagHex);
    } catch {
      throw err;
    }
  }
}
