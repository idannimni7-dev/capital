import { createScraper, ScraperOptions } from 'israeli-bank-scrapers';
import { db } from '../db/index.js';
import { decryptCredentials, createTransactionHash, isMasterKeyAvailable } from './cryptoService.js';
import { categorizeTransaction } from './categorizationService.js';
import { getBrowserExecutablePath } from './browserHelper.js';

export interface BankAccountRow {
  id: string;
  companyId: string;
  displayName: string;
  encryptedData: string;
  iv: string;
  tag: string;
  lastSyncAt?: string;
  lastSyncStatus?: string;
  createdAt: string;
}

export interface SyncResult {
  success: boolean;
  accountsProcessed: number;
  importedCount: number;
  duplicateCount: number;
  errors: string[];
}

/**
 * Fetch and import transactions for a single configured bank/credit card account.
 * Decrypts credentials strictly in memory.
 * Employs deterministic SHA-256 hash deduplication.
 */
export async function syncSingleAccount(accountRow: BankAccountRow): Promise<{
  imported: number;
  duplicates: number;
  error?: string;
}> {
  let credentials: Record<string, any>;
  try {
    credentials = decryptCredentials(accountRow.encryptedData, accountRow.iv, accountRow.tag);
  } catch (err: any) {
    console.error(`Decryption failed for account ${accountRow.displayName}:`, err.message);
    return { imported: 0, duplicates: 0, error: `שגיאת פענוח בזיכרון: ${err.message}` };
  }

  // Look back 30 days
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);

  const executablePath = getBrowserExecutablePath();

  const options: ScraperOptions = {
    companyId: accountRow.companyId as any,
    startDate,
    combineInstallments: false,
    showBrowser: false,
    verbose: false,
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  };

  let imported = 0;
  let duplicates = 0;

  try {
    const scraper = createScraper(options);
    console.log(`[BankSync] Starting automated scraping for: ${accountRow.displayName} (${accountRow.companyId})...`);

    const scrapeResult = await scraper.scrape(credentials as any);

    if (!scrapeResult.success) {
      const errMsg = scrapeResult.errorMessage || scrapeResult.errorType || 'Scraping failed';
      console.warn(`[BankSync] Scraper reported failure for ${accountRow.displayName}:`, errMsg);
      db.prepare('UPDATE bank_accounts SET lastSyncAt = ?, lastSyncStatus = ? WHERE id = ?').run(
        new Date().toISOString(),
        `שגיאה: ${errMsg}`,
        accountRow.id
      );
      return { imported: 0, duplicates: 0, error: errMsg };
    }

    const checkHashStmt = db.prepare('SELECT id FROM transactions WHERE tx_hash = ?');
    const insertTxStmt = db.prepare(`
      INSERT INTO transactions (id, tx_hash, title, category, amount, date, time, icon, paymentMethod, note, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Process accounts and transactions
    const insertBatch = db.transaction((accounts: any[]) => {
      for (const acc of accounts) {
        if (!acc.txns || !Array.isArray(acc.txns)) continue;

        for (const txn of acc.txns) {
          const dateStr = txn.date ? new Date(txn.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
          const timeStr = '12:00';
          const description = txn.description || 'עסקה ללא פירוט';
          const rawAmount = typeof txn.chargedAmount === 'number' ? txn.chargedAmount : (txn.originalAmount || 0);

          // In israeli-bank-scrapers, expenses are usually negative or positive depending on account
          // chargedAmount is typically negative for expenses, positive for refunds/salary
          const amount = rawAmount;

          const txHash = createTransactionHash(
            accountRow.companyId,
            txn.identifier || txn.id || '',
            dateStr,
            amount,
            description
          );

          // Deduplication Check
          const exists = checkHashStmt.get(txHash);
          if (exists) {
            duplicates++;
            continue;
          }

          // Auto-categorize
          const { category, icon } = categorizeTransaction(description, amount);
          const newId = `tx-sync-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

          insertTxStmt.run(
            newId,
            txHash,
            description,
            category,
            amount,
            dateStr,
            timeStr,
            icon,
            accountRow.displayName,
            `יובא אוטומטית מחשבון ${acc.accountNumber || accountRow.displayName}`,
            'bank_sync'
          );

          imported++;
        }
      }
    });

    insertBatch(scrapeResult.accounts || []);

    db.prepare('UPDATE bank_accounts SET lastSyncAt = ?, lastSyncStatus = ? WHERE id = ?').run(
      new Date().toISOString(),
      'סונכרן בהצלחה',
      accountRow.id
    );

    console.log(`[BankSync] Finished for ${accountRow.displayName}: ${imported} imported, ${duplicates} duplicates skipped.`);
    return { imported, duplicates };
  } catch (err: any) {
    console.error(`[BankSync] Unexpected error scraping ${accountRow.displayName}:`, err);
    db.prepare('UPDATE bank_accounts SET lastSyncAt = ?, lastSyncStatus = ? WHERE id = ?').run(
      new Date().toISOString(),
      `שגיאה: ${err.message}`,
      accountRow.id
    );
    return { imported, duplicates, error: err.message };
  }
}

/**
 * Sync all configured bank and credit card accounts
 */
export async function syncAllAccounts(): Promise<SyncResult> {
  if (!isMasterKeyAvailable()) {
    return {
      success: false,
      accountsProcessed: 0,
      importedCount: 0,
      duplicateCount: 0,
      errors: ['האפליקציה נעולה. יש להתחבר עם Master Password כדי לפענח את פרטי הגישה בזיכרון (RAM) בלבד.']
    };
  }

  const accounts = db.prepare('SELECT * FROM bank_accounts').all() as BankAccountRow[];
  if (accounts.length === 0) {
    return {
      success: true,
      accountsProcessed: 0,
      importedCount: 0,
      duplicateCount: 0,
      errors: []
    };
  }

  let totalImported = 0;
  let totalDuplicates = 0;
  const errors: string[] = [];

  for (const acc of accounts) {
    const res = await syncSingleAccount(acc);
    totalImported += res.imported;
    totalDuplicates += res.duplicates;
    if (res.error) {
      errors.push(`${acc.displayName}: ${res.error}`);
    }
  }

  return {
    success: errors.length === 0,
    accountsProcessed: accounts.length,
    importedCount: totalImported,
    duplicateCount: totalDuplicates,
    errors
  };
}
