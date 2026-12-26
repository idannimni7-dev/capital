import { Request, Response } from 'express';
import { db } from '../db/index.js';
import { encryptCredentials, isMasterKeyAvailable } from '../services/cryptoService.js';
import { syncAllAccounts, syncSingleAccount, BankAccountRow } from '../services/bankSyncService.js';

export function listBankAccounts(req: Request, res: Response) {
  try {
    const accounts = db.prepare(`
      SELECT id, companyId, displayName, lastSyncAt, lastSyncStatus, createdAt
      FROM bank_accounts
      ORDER BY createdAt DESC
    `).all();

    res.json({
      accounts,
      isUnlockedInRam: isMasterKeyAvailable()
    });
  } catch {
    res.status(500).json({ error: 'שגיאה בשליפת חשבונות בנק' });
  }
}

export function addBankAccount(req: Request, res: Response) {
  try {
    if (!isMasterKeyAvailable()) {
      return res.status(403).json({ error: 'האפליקציה נעולה. התחבר מחדש עם Master Password לשמירה מאובטחת בזיכרון.' });
    }

    const { companyId, displayName, credentials } = req.body;

    if (!companyId || !displayName || !credentials) {
      return res.status(400).json({ error: 'חסרים פרטי חשבון בנק או כרטיס אשראי' });
    }

    // Encrypt strictly using AES-256-GCM. Zero plaintext on disk.
    const { encryptedData, iv, tag } = encryptCredentials(credentials);

    const id = `bank-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO bank_accounts (id, companyId, displayName, encryptedData, iv, tag, lastSyncStatus, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      String(companyId).trim(),
      String(displayName).trim(),
      encryptedData,
      iv,
      tag,
      'ממתין לסנכרון ראשוני',
      now
    );

    res.status(201).json({
      id,
      companyId,
      displayName,
      createdAt: now,
      message: 'החשבון נשמר בהצלחה בהצפנת AES-256 (ללא סיסמאות גלויות בדיסק)'
    });
  } catch (err: any) {
    console.error('Error adding bank account:', err);
    res.status(500).json({ error: `שגיאה בהוספת חשבון בנק: ${err.message}` });
  }
}

export function deleteBankAccount(req: Request, res: Response) {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM bank_accounts WHERE id = ?').run(id);
    res.json({ success: true, message: 'החשבון נמחק בהצלחה' });
  } catch {
    res.status(500).json({ error: 'שגיאה במחיקת חשבון בנק' });
  }
}

export async function triggerSyncNow(req: Request, res: Response) {
  try {
    if (!isMasterKeyAvailable()) {
      return res.status(403).json({
        error: 'האפליקציה נעולה. אנא התחבר מחדש עם סיסמת המאסטר שלך כדי לפענח את פרטי הבנק בזיכרון (RAM) בלבד.'
      });
    }

    const { accountId } = req.body;

    if (accountId) {
      const account = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(accountId) as BankAccountRow | undefined;
      if (!account) {
        return res.status(404).json({ error: 'חשבון לא נמצא' });
      }
      const result = await syncSingleAccount(account);
      return res.json({
        success: !result.error,
        importedCount: result.imported,
        duplicateCount: result.duplicates,
        error: result.error
      });
    }

    // Sync all accounts
    const result = await syncAllAccounts();
    return res.json(result);
  } catch (err: any) {
    console.error('Sync error:', err);
    res.status(500).json({ error: `שגיאה בסנכרון הבנק: ${err.message}` });
  }
}
