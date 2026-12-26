import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file stored in server/capital.db
const dbPath = path.join(__dirname, '..', 'capital.db');
export const db = new Database(dbPath);

// Enable WAL mode for high concurrency & durability
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(masterPasswordPlain: string) {
  // Schema creation
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      tx_hash TEXT UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      icon TEXT NOT NULL,
      paymentMethod TEXT NOT NULL,
      note TEXT,
      source TEXT DEFAULT 'manual' -- 'manual', 'bank_sync', 'webhook'
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id TEXT PRIMARY KEY,
      companyId TEXT NOT NULL, -- 'hapoalim', 'leumi', 'max', 'visaCal', 'isracard', etc.
      displayName TEXT NOT NULL,
      encryptedData TEXT NOT NULL,
      iv TEXT NOT NULL,
      tag TEXT NOT NULL,
      lastSyncAt TEXT,
      lastSyncStatus TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_keys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      targetAmount REAL NOT NULL,
      currentAmount REAL NOT NULL,
      deadline TEXT,
      icon TEXT NOT NULL,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL, -- 'daily', 'weekly', 'manual'
      content TEXT NOT NULL,
      metrics_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Initialize or update master password
  const existingAuth = db.prepare('SELECT password_hash FROM auth_config WHERE id = 1').get() as { password_hash: string } | undefined;
  if (!existingAuth) {
    const saltRounds = 12;
    const hash = bcrypt.hashSync(masterPasswordPlain, saltRounds);
    db.prepare('INSERT INTO auth_config (id, password_hash, updated_at) VALUES (1, ?, ?)').run(
      hash,
      new Date().toISOString()
    );
    console.log('✅ Master password initialized securely with bcrypt (12 rounds).');
  }

  // Schema migration for existing tables if columns are missing
  try {
    const tableInfo = db.prepare('PRAGMA table_info(transactions)').all() as { name: string }[];
    const columnNames = tableInfo.map(c => c.name);
    if (!columnNames.includes('tx_hash')) {
      db.exec('ALTER TABLE transactions ADD COLUMN tx_hash TEXT;');
      db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_tx_hash ON transactions(tx_hash);');
    }
    if (!columnNames.includes('source')) {
      db.exec("ALTER TABLE transactions ADD COLUMN source TEXT DEFAULT 'manual';");
    }
  } catch (e) {
    console.error('Migration error checking transactions table:', e);
  }

  // Ensure webhook_keys table exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS webhook_keys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id TEXT PRIMARY KEY,
      companyId TEXT NOT NULL,
      displayName TEXT NOT NULL,
      encryptedData TEXT NOT NULL,
      iv TEXT NOT NULL,
      tag TEXT NOT NULL,
      lastSyncAt TEXT,
      lastSyncStatus TEXT,
      createdAt TEXT NOT NULL
    );
  `);

  // Seed transactions if empty
  const txCount = (db.prepare('SELECT COUNT(*) as count FROM transactions').get() as { count: number }).count;
  if (txCount === 0) {
    const insertTx = db.prepare(`
      INSERT INTO transactions (id, title, category, amount, date, time, icon, paymentMethod, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const initialTransactions = [
      {
        id: 'tx-1',
        title: 'משכורת חודשית - הייטק בע״מ',
        category: 'הכנסה',
        amount: 19500,
        date: '2026-11-01',
        time: '09:00',
        icon: 'briefcase',
        paymentMethod: 'העברה בנקאית',
        note: 'שכר חודש אוקטובר'
      },
      {
        id: 'tx-2',
        title: 'רכבת ישראל - נסיעה למשרד',
        category: 'תחבורה',
        amount: -32.5,
        date: '2026-11-10',
        time: '08:35',
        icon: 'train',
        paymentMethod: 'Apple Pay'
      },
      {
        id: 'tx-3',
        title: 'קפה ארומה - כריך ואמריקנו',
        category: 'אוכל וקפה',
        amount: -42,
        date: '2026-11-10',
        time: '10:15',
        icon: 'coffee',
        paymentMethod: 'כרטיס אשראי'
      },
      {
        id: 'tx-4',
        title: 'זארה (Zara) - בגדי חורף',
        category: 'ביגוד',
        amount: -349.9,
        date: '2026-11-09',
        time: '18:20',
        icon: 'shirt',
        paymentMethod: 'Apple Pay'
      },
      {
        id: 'tx-5',
        title: 'תן ביס - ארוחת צהריים עסקית',
        category: 'אוכל וקפה',
        amount: -68,
        date: '2026-11-08',
        time: '13:00',
        icon: 'utensils',
        paymentMethod: 'תן ביס'
      },
      {
        id: 'tx-6',
        title: 'פנגו - חניה בתל אביב',
        category: 'תחבורה',
        amount: -24,
        date: '2026-11-07',
        time: '19:40',
        icon: 'car',
        paymentMethod: 'Pango'
      },
      {
        id: 'tx-7',
        title: 'קסטרו - מעיל וצעיף',
        category: 'ביגוד',
        amount: -180,
        date: '2026-11-05',
        time: '16:15',
        icon: 'shopping-bag',
        paymentMethod: 'כרטיס אשראי'
      },
      {
        id: 'tx-8',
        title: 'החזר כספי - ביטוח ישיר',
        category: 'הכנסה',
        amount: 450,
        date: '2026-11-04',
        time: '11:20',
        icon: 'wallet',
        paymentMethod: 'העברה בנקאית'
      },
      {
        id: 'tx-9',
        title: 'ארקפה - קפה ומאפה בוקר',
        category: 'אוכל וקפה',
        amount: -36,
        date: '2026-11-03',
        time: '08:45',
        icon: 'coffee',
        paymentMethod: 'Apple Pay'
      },
      {
        id: 'tx-10',
        title: 'סופר-פארם - מוצרי טיפוח',
        category: 'קניות ובילוי',
        amount: -125,
        date: '2026-11-02',
        time: '17:10',
        icon: 'sparkles',
        paymentMethod: 'כרטיס אשראי'
      }
    ];

    const insertManyTx = db.transaction((items) => {
      for (const item of items) {
        insertTx.run(
          item.id,
          item.title,
          item.category,
          item.amount,
          item.date,
          item.time,
          item.icon,
          item.paymentMethod,
          item.note || null
        );
      }
    });

    insertManyTx(initialTransactions);
    console.log(`✅ Seeded ${initialTransactions.length} initial transactions to SQLite.`);
  }

  // Seed goals if empty
  const goalCount = (db.prepare('SELECT COUNT(*) as count FROM goals').get() as { count: number }).count;
  if (goalCount === 0) {
    const insertGoal = db.prepare(`
      INSERT INTO goals (id, title, targetAmount, currentAmount, deadline, icon, color)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const initialGoals = [
      {
        id: 'goal-1',
        title: 'קרן חירום וחיסכון',
        targetAmount: 20000,
        currentAmount: 14250,
        deadline: '2027-01-01',
        icon: 'shield-check',
        color: '#06b6d4'
      },
      {
        id: 'goal-2',
        title: 'חופשה שנתית בטוקיו',
        targetAmount: 15000,
        currentAmount: 8400,
        deadline: '2027-04-15',
        icon: 'plane',
        color: '#8b5cf6'
      },
      {
        id: 'goal-3',
        title: 'שדרוג מחשב מקבוק פרו',
        targetAmount: 9500,
        currentAmount: 6200,
        deadline: '2026-12-31',
        icon: 'laptop',
        color: '#3b82f6'
      }
    ];

    const insertManyGoals = db.transaction((items) => {
      for (const item of items) {
        insertGoal.run(
          item.id,
          item.title,
          item.targetAmount,
          item.currentAmount,
          item.deadline || null,
          item.icon,
          item.color
        );
      }
    });

    insertManyGoals(initialGoals);
    console.log(`✅ Seeded ${initialGoals.length} initial goals to SQLite.`);
  }
}
