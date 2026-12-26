import { Request, Response } from 'express';
import { db } from '../db/index.js';
import { categorizeTransaction } from '../services/categorizationService.js';

export function getFinanceData(req: Request, res: Response) {
  try {
    const transactions = db.prepare('SELECT * FROM transactions ORDER BY date DESC, time DESC').all();
    const goals = db.prepare('SELECT * FROM goals').all();
    const capRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('monthlyExpenseCap') as { value: string } | undefined;
    const monthlyExpenseCap = capRow ? parseFloat(capRow.value) : 1000;

    res.json({
      transactions,
      goals,
      monthlyExpenseCap
    });
  } catch (err) {
    console.error('Error fetching finance data:', err);
    res.status(500).json({ error: 'שגיאה בשליפת נתונים ממאגר המידע' });
  }
}

export function updateExpenseCap(req: Request, res: Response) {
  try {
    const { cap } = req.body;
    const numericCap = parseFloat(cap);
    if (isNaN(numericCap) || numericCap <= 0) {
      return res.status(400).json({ error: 'סכום תקרה לא חוקי' });
    }

    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
      'monthlyExpenseCap',
      numericCap.toString()
    );

    res.json({ success: true, monthlyExpenseCap: numericCap });
  } catch (err) {
    console.error('Error updating cap:', err);
    res.status(500).json({ error: 'שגיאה בעדכון תקרה' });
  }
}

export function addTransaction(req: Request, res: Response) {
  try {
    const { title, category, amount, icon, paymentMethod, note } = req.body;

    if (!title || typeof amount !== 'number') {
      return res.status(400).json({ error: 'נתוני עסקה חסרים או לא חוקיים' });
    }

    // Automatic Transaction Categorization if not explicitly provided or if default
    let finalCategory = category;
    let finalIcon = icon;

    if (!finalCategory || finalCategory === 'אוכל וקפה' && (!icon || icon === 'coffee')) {
      const autoCat = categorizeTransaction(title, amount);
      if (!category) {
        finalCategory = autoCat.category;
        finalIcon = autoCat.icon;
      } else {
        // If user left default, apply smart match if detected
        const detected = categorizeTransaction(title, amount);
        finalCategory = detected.category;
        finalIcon = detected.icon;
      }
    }

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().substring(0, 5);
    const id = `tx-${Date.now()}`;

    const stmt = db.prepare(`
      INSERT INTO transactions (id, title, category, amount, date, time, icon, paymentMethod, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      String(title).trim(),
      String(finalCategory || 'אוכל וקפה'),
      amount,
      date,
      time,
      String(finalIcon || 'shopping-bag'),
      String(paymentMethod || 'Apple Pay'),
      note ? String(note) : null
    );

    const createdTx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    res.status(201).json(createdTx);
  } catch (err) {
    console.error('Error adding transaction:', err);
    res.status(500).json({ error: 'שגיאה בהוספת עסקה' });
  }
}

export function deleteTransaction(req: Request, res: Response) {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting transaction:', err);
    res.status(500).json({ error: 'שגיאה במחיקת עסקה' });
  }
}

export function updateGoal(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { currentAmount, targetAmount } = req.body;

    if (currentAmount !== undefined && targetAmount !== undefined) {
      db.prepare('UPDATE goals SET currentAmount = ?, targetAmount = ? WHERE id = ?').run(
        currentAmount,
        targetAmount,
        id
      );
    } else if (currentAmount !== undefined) {
      db.prepare('UPDATE goals SET currentAmount = ? WHERE id = ?').run(
        currentAmount,
        id
      );
    }

    const updated = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating goal:', err);
    res.status(500).json({ error: 'שגיאה בעדכון יעד חיסכון' });
  }
}
