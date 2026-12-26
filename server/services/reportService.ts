import cron from 'node-cron';
import { db } from '../db/index.js';
import { getAnonymizedFinancialMetrics, askGeminiAdvisor } from './geminiService.js';
import { syncAllAccounts } from './bankSyncService.js';
import { isMasterKeyAvailable } from './cryptoService.js';

export interface SavedReport {
  id: string;
  type: 'daily' | 'weekly' | 'manual';
  content: string;
  metrics_json: string;
  created_at: string;
}

/**
 * Generate and save a financial report
 */
export async function generateAndSaveReport(type: 'daily' | 'weekly' | 'manual'): Promise<SavedReport> {
  const metrics = getAnonymizedFinancialMetrics();
  const titlePrompt =
    type === 'daily'
      ? 'הפק דוח סיכום יומי ממוקד הכולל הוצאות היום, תקציב בטוח למחר, ונקודות לשיפור.'
      : type === 'weekly'
      ? 'הפק דוח פיננסי שבועי מעמיק עם ניתוח ביצועים מול תקרת ההוצאות ויעדי החיסכון.'
      : 'הפק סקירה פיננסית מקיפה ועדכנית עבור המשתמש.';

  const content = await askGeminiAdvisor(titlePrompt);

  const reportId = `rep-${Date.now()}`;
  const now = new Date().toISOString();
  const metricsJson = JSON.stringify(metrics);

  const stmt = db.prepare(`
    INSERT INTO reports (id, type, content, metrics_json, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  stmt.run(reportId, type, content, metricsJson, now);

  console.log(`[AutoReport] 📋 Successfully generated and saved ${type} report (ID: ${reportId})`);

  return {
    id: reportId,
    type,
    content,
    metrics_json: metricsJson,
    created_at: now
  };
}

/**
 * Retrieve recent reports from SQLite
 */
export function getSavedReports(limit = 10): SavedReport[] {
  return db
    .prepare('SELECT * FROM reports ORDER BY created_at DESC LIMIT ?')
    .all(limit) as SavedReport[];
}

/**
 * Initialize node-cron automated schedule:
 * 1. Daily Report: Every evening at 21:00 (9:00 PM)
 * 2. Weekly Report: Every Friday at 16:00 (4:00 PM)
 */
export function initReportCronJobs() {
  // Daily evening report at 21:00 (9:00 PM)
  cron.schedule('0 21 * * *', async () => {
    console.log('[Cron] ⏰ Triggering automated Daily Evening Report at 21:00...');
    try {
      await generateAndSaveReport('daily');
    } catch (err) {
      console.error('[Cron] Failed to generate scheduled daily report:', err);
    }
  });

  // Weekly Friday report at 16:00 (4:00 PM)
  cron.schedule('0 16 * * 5', async () => {
    console.log('[Cron] ⏰ Triggering automated Weekly Friday Report at 16:00...');
    try {
      await generateAndSaveReport('weekly');
    } catch (err) {
      console.error('[Cron] Failed to generate scheduled weekly report:', err);
    }
  });

  // Automated Israeli Bank & Credit Card Sync every 4 hours (at 00:00, 04:00, 08:00, 12:00, 16:00, 20:00)
  cron.schedule('0 */4 * * *', async () => {
    if (isMasterKeyAvailable()) {
      console.log('[Cron] 🔄 Triggering automated 4-hour Israeli Bank & Card Sync...');
      try {
        const res = await syncAllAccounts();
        console.log(`[Cron] 🔄 Bank Sync completed: ${res.importedCount} imported, ${res.duplicateCount} duplicates skipped.`);
      } catch (err) {
        console.error('[Cron] Bank sync error:', err);
      }
    } else {
      console.log('[Cron] ℹ️ Bank sync skipped: App is locked (credentials decrypt strictly in RAM after master login).');
    }
  });

  console.log('⏰ Scheduled Automated Reports initialized: Daily at 21:00, Weekly on Fridays at 16:00, Bank Sync every 4 hours.');
}
