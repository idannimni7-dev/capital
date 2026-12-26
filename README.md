# קפיטל · Capital

> **אפליקציית ניהול כספים אישית בעברית — גרפים, תקציב, יעדים ויועץ AI.**
> A Hebrew-first, mobile-first personal finance PWA with real-time charts, budget control, savings goals, Israeli bank sync and an AI financial advisor.

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-better--sqlite3-003B57?logo=sqlite&logoColor=white">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5A0FC8">
</p>

---

## מה זה?

**קפיטל** היא אפליקציית ווב (PWA) לניהול כספים אישי, בנויה מאפס בעברית ובכיוון RTL, עם ממשק מובייל-first.
היא מרכזת את כל הכסף שלך במקום אחד: יתרות, הוצאות והכנסות, גרפים ויזואליים, תקציב חודשי,
יעדי חיסכון, סנכרון אוטומטי מהבנק ויועץ פיננסי מבוסס AI — הכל מאחורי סיסמת מאסטר אחת.

## יכולות עיקריות

### 📊 דשבורד וגרפים
- גרף דונאט (Recharts) של התפלגות ההוצאות לפי קטגוריה.
- כרטיסי סיכום: סה"כ הכנסות, סה"כ הוצאות, יתרה נטו, אחוז ניצול תקציב.
- התקדמות חודשית מול תקרת ההוצאה שהגדרת.
- חישוב "כמה מותר לי להוציא היום" לפי קצב ההוצאות בפועל.

### 💸 תנועות
- רשימת תנועות מלאה עם סינון, חיפוש ומיון.
- הוספה מהירה של רכישה (Quick Purchase) בכמה שניות.
- קטגוריזציה אוטומטית בעברית לפי מילות מפתח בבתי עסק (סופרמרקט, דלק, מסעדות, חשמל וכו').
- זיהוי כפילויות עם hash SHA-256 לכל תנועה.

### 🎯 יעדים ותקציב
- יעדי חיסכון עם סכום יעד, סכום שנצבר ואחוז התקדמות.
- תקרת הוצאה חודשית גמישה.
- התראות ויזואליות בחריגה מהתקציב.

### 🤖 יועץ פיננסי AI
- צ'אט בעברית שמנתח את הנתונים האמיתיים שלך ומחזיר תובנות והמלצות.
- מבוסס Google Gemini — ואם אין מפתח API, נופל אוטומטית למנוע ניתוח מקומי מבוסס חוקים (עובד תמיד, בלי אינטרנט).
- **אנונימיזציה מלאה**: כל פרט מזהה מוסר מהנתונים לפני כל קריאה למודל חיצוני.

### 🏦 סנכרון בנקאי ישראלי
- חיבור לחשבונות דרך `israeli-bank-scrapers` (בנקים וכרטיסי אשראי בישראל).
- סנכרון מתוזמן אוטומטי עם `node-cron`.
- תמיכה ב-Webhooks חיצוניים עם מפתחות API נפרדים לכל מקור.

### 🔐 אבטחה ופרטיות
- **סיסמת מאסטר** אחת לכל האפליקציה, עם bcrypt (12 סיבובים).
- **הצפנת AES-256-GCM** לכל פרטי ההתחברות לבנק.
- **Salt אקראי ייחודי לכל התקנה** — נגזר פעם אחת ונשמר ב-DB, כך שאין salt קבוע בקוד.
- מפתח ההצפנה נגזר ב-PBKDF2 (100,000 סיבובים) ונשמר **בזיכרון בלבד** — לא נכתב לדיסק.
- תאימות לאחור: נתונים שהוצפנו בגרסאות קודמות (salt קבוע) מפוענחים אוטומטית.
- JWT ב-httpOnly cookie עם תוקף 30 יום.
- Helmet, CORS מוגבל ו-Rate Limiting (התחברות, Webhooks, API כללי).
- כל הנתונים נשמרים מקומית ב-SQLite — אין שרת צד-שלישי.

### 📱 PWA
- ניתן להתקין על המסך הראשי בטלפון.
- Service Worker עם precache ועבודה אופליין.
- ממשק RTL מובייל-first (רוחב מקסימלי 430px).

---

## ארכיטקטורה

```mermaid
graph LR
    A["React 19 + Vite<br/>TypeScript + Tailwind 4"] -->|"/api (proxy)"| B["Express 5<br/>Node.js"]
    B --> C["SQLite<br/>better-sqlite3"]
    B --> D["Gemini API<br/>+ local fallback"]
    B --> E["israeli-bank-scrapers"]
    B --> F["AES-256-GCM<br/>cryptoService"]
    A --> G["Recharts<br/>גרפים"]
```

| שכבה | טכנולוגיה |
|---|---|
| Frontend | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Recharts 3, lucide-react |
| Backend | Express 5, Node.js, tsx |
| Database | SQLite (better-sqlite3, WAL mode) |
| Auth | bcrypt + JWT (httpOnly cookie) |
| הצפנה | AES-256-GCM + PBKDF2 (100k iterations) |
| AI | Google Gemini (`@google/generative-ai`) + מנוע מקומי |
| בנקים | israeli-bank-scrapers |
| PWA | vite-plugin-pwa (Workbox) |

---

## התקנה והרצה

### דרישות
- Node.js 20+
- npm

### שלבים

```bash
# 1. התקנת תלויות
npm install

# 2. הגדרת משתני סביבה
copy .env.example .env
```

ערכו את `.env`:

```env
PORT=3001
HOST=0.0.0.0
MASTER_PASSWORD=הסיסמה_שלכם_לכניסה_לאפליקציה
JWT_SECRET=<מחרוזת_hex_אקראית_ארוכה>
COOKIE_SECRET=<מחרוזת_hex_אקראית_ארוכה_אחרת>
NODE_ENV=development
GEMINI_API_KEY=          # אופציונלי — בלעדיו היועץ עובד במצב מקומי
```

```bash
# 3. הרצת שרת + לקוח יחד
npm run dev
```

האפליקציה תיפתח בכתובת **http://localhost:5173** (ה-API על פורט 3001).

### פקודות נוספות

| פקודה | תיאור |
|---|---|
| `npm run dev` | שרת + לקוח במקביל |
| `npm run server` | שרת API בלבד |
| `npm run client` | לקוח Vite בלבד |
| `npm run build` | build לפרודקשן (type-check + bundle) |
| `npm run preview` | תצוגה מקדימה של ה-build |
| `npm run lint` | בדיקת קוד עם oxlint |
| `npm test` | הרצת בדיקות אוטומטיות (Vitest) |
| `npm run test:watch` | בדיקות במצב watch |

ב-Windows ניתן גם להריץ `start-app.bat` להפעלה מהירה.

---

## מבנה הפרויקט

```
├── src/                        # Frontend
│   ├── components/             # רכיבי UI (דשבורד, תנועות, יעדים, יועץ, מודאלים)
│   ├── context/FinanceContext.tsx   # ניהול state + חישובים פיננסיים
│   ├── pages/                  # עמודי האפליקציה
│   ├── services/apiService.ts  # שכבת קריאות ל-API
│   └── types/                  # טיפוסים משותפים
├── server/                     # Backend
│   ├── index.ts                # נקודת כניסה ל-Express
│   ├── routes/api.ts           # כל ה-routes + rate limiters
│   ├── controllers/            # auth, finance, advisor, bankSync, webhook
│   ├── services/               # crypto, gemini, bankSync, categorization, report
│   └── db/index.ts             # סכמת SQLite + seed
├── tests/                      # בדיקות אוטומטיות (Vitest)
└── public/                     # נכסים סטטיים ואייקוני PWA
```

---

## API — סקירה

| Method | Endpoint | תיאור |
|---|---|---|
| `GET` | `/api/auth/status` | האם נדרשת התחברות |
| `POST` | `/api/auth/login` | התחברות עם סיסמת מאסטר |
| `POST` | `/api/auth/logout` | התנתקות |
| `GET` | `/api/finance/data` | כל הנתונים הפיננסיים |
| `POST` | `/api/finance/transactions` | הוספת תנועה |
| `POST` | `/api/advisor/chat` | שיחה עם היועץ הפיננסי |
| `POST` | `/api/bank-sync/sync` | סנכרון ידני מהבנק |
| `POST` | `/api/webhook/:key` | קליטת תנועות ממקור חיצוני |

---

## אבטחה — הערות

- `.env` ו-`*.db` **אינם** נכנסים ל-git (מוגדר ב-`.gitignore`).
- סיסמת המאסטר נשמרת כ-hash עם bcrypt בלבד.
- פרטי בנק מוצפנים ב-AES-256-GCM; המפתח חי בזיכרון בלבד ומתאפס באתחול השרת.
- ה-salt של PBKDF2 נוצר אקראית לכל התקנה ונשמר בטבלת `settings` — אין salt קבוע בקוד.
- מומלץ להחליף את `JWT_SECRET` ו-`COOKIE_SECRET` בערכים אקראיים ייחודיים לפני כל פריסה.

---

## בדיקות

```bash
npm test
```

הבדיקות מכסות את שכבת ההצפנה (גזירת מפתח, round-trip, דחיית מפתח שגוי, זיהוי שינוי בנתונים מוצפנים)
ואת מנוע הקטגוריזציה בעברית.

---

## רישיון

**כל הזכויות שמורות.** ראו [LICENSE](./LICENSE).

הקוד פתוח לצפייה, ללימוד ולהרצה אישית בלבד. אין להעתיק, לשנות, להפיץ או לעשות בו שימוש מסחרי
ללא אישור מראש ובכתב מבעל הזכויות. שם המותג "קפיטל" / "Capital" והלוגו שמורים לבעל הזכויות.

> ⚠️ **הבהרה פיננסית:** האפליקציה היא כלי מעקב אישי בלבד ואינה מספקת ייעוץ פיננסי, השקעות, מיסוי או משפטי.
> כל תובנה או המלצה, כולל פלט של רכיבי AI, היא למטרות מידע בלבד ואין להסתמך עליה כעל ייעוץ מקצועי.
