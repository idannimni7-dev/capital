import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { db } from '../db/index.js';
import { categorizeTransaction } from '../services/categorizationService.js';
import { createTransactionHash } from '../services/cryptoService.js';

export function listWebhookKeys(req: Request, res: Response) {
  try {
    const keys = db.prepare('SELECT id, name, created_at FROM webhook_keys ORDER BY created_at DESC').all();
    res.json(keys);
  } catch {
    res.status(500).json({ error: 'שגיאה בשליפת מפתחות webhook' });
  }
}

export function createWebhookKey(req: Request, res: Response) {
  try {
    const { name } = req.body;
    const rawKey = `cap_wh_${crypto.randomBytes(24).toString('hex')}`;
    const keyHash = bcrypt.hashSync(rawKey, 10);
    const id = `whk-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare('INSERT INTO webhook_keys (id, name, key_hash, created_at) VALUES (?, ?, ?, ?)').run(
      id,
      name ? String(name).trim() : 'Phone Automation Webhook',
      keyHash,
      now
    );

    // Return the raw key ONCE so the user can copy it into iOS Shortcuts / Android Tasker / curl
    res.status(201).json({
      id,
      name: name || 'Phone Automation Webhook',
      apiKey: rawKey,
      endpoint: '/api/transactions/webhook'
    });
  } catch (err) {
    console.error('Error creating webhook key:', err);
    res.status(500).json({ error: 'שגיאה ביצירת מפתח webhook' });
  }
}

export function deleteWebhookKey(req: Request, res: Response) {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM webhook_keys WHERE id = ?').run(id);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'שגיאה במחיקת מפתח' });
  }
}

/**
 * Real-Time Instant Charge Webhook:
 * POST /api/transactions/webhook
 * Headers: X-Webhook-Key: <key> OR Authorization: Bearer <key>
 * Body: {
 *   title: "Aroma Coffee",
 *   amount: 35 (or -35),
 *   paymentMethod?: "Apple Pay",
 *   category?: "אוכל וקפה",
 *   date?: "2026-11-11",
 *   note?: "From iPhone automation"
 * }
 */
export function handleInstantChargeWebhook(req: Request, res: Response) {
  try {
    const apiKey = (req.headers['x-webhook-key'] as string) ||
                   (req.headers['authorization']?.replace(/^Bearer\s+/i, ''));

    if (!apiKey) {
      return res.status(401).json({ error: 'אימות נכשל: נדרש מפתח X-Webhook-Key' });
    }

    // Verify key against stored hashes
    const storedKeys = db.prepare('SELECT id, key_hash FROM webhook_keys').all() as { id: string; key_hash: string }[];
    let isValid = false;

    for (const keyRow of storedKeys) {
      if (bcrypt.compareSync(apiKey, keyRow.key_hash)) {
        isValid = true;
        break;
      }
    }

    if (!isValid) {
      return res.status(403).json({ error: 'מפתח Webhook אינו תקף' });
    }

    const { title, amount, paymentMethod, category, note, date, time } = req.body;

    if (!title || amount === undefined || amount === null) {
      return res.status(400).json({ error: 'נדרש כותרת עסק (title) וסכום (amount)' });
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount)) {
      return res.status(400).json({ error: 'סכום אינו מספר תקין' });
    }

    // Standardize expenses as negative unless explicitly income
    const finalAmount = numericAmount > 0 && category !== 'הכנסה' && !title.includes('משכורת') && !title.includes('החזר')
      ? -Math.abs(numericAmount)
      : numericAmount;

    // Automatic categorization
    const autoCat = categorizeTransaction(title, finalAmount);
    const finalCategory = category || autoCat.category;
    const finalIcon = autoCat.icon;

    const now = new Date();
    const dateStr = date || now.toISOString().split('T')[0];
    const timeStr = time || now.toTimeString().substring(0, 5);

    // Deduplication Hash
    const txHash = createTransactionHash('webhook', 'instant', dateStr, finalAmount, title);
    const existing = db.prepare('SELECT id FROM transactions WHERE tx_hash = ?').get(txHash);

    if (existing) {
      return res.status(200).json({
        message: 'העסקה כבר נקלטה במערכת (מניעת כפילויות)',
        duplicate: true,
        transactionId: (existing as any).id
      });
    }

    const newId = `tx-wh-${Date.now()}`;
    const stmt = db.prepare(`
      INSERT INTO transactions (id, tx_hash, title, category, amount, date, time, icon, paymentMethod, note, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      newId,
      txHash,
      String(title).trim(),
      finalCategory,
      finalAmount,
      dateStr,
      timeStr,
      finalIcon,
      paymentMethod ? String(paymentMethod).trim() : 'Apple Pay',
      note ? String(note).trim() : 'נקלט אוטומטית מ-Webhook',
      'webhook'
    );

    const createdTx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(newId);
    console.log(`[Webhook] ⚡ Instant charge recorded: ${title} (${finalAmount}₪) -> ${finalCategory}`);

    res.status(201).json({
      success: true,
      message: 'עסקה נקלטה בהצלחה בזמן אמת',
      transaction: createdTx
    });
  } catch (err: any) {
    console.error('Webhook processing error:', err);
    res.status(500).json({ error: 'שגיאה בעיבוד עסקת Webhook' });
  }
}
