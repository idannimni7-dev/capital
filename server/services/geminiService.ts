import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '../db/index.js';

export interface AnonymizedFinancialSummary {
  monthlyIncome: number;
  totalExpenses: number;
  monthlyExpenseCap: number;
  daysRemainingInMonth: number;
  dailySafeSpend: number;
  categories: { category: string; amount: number }[];
  primaryGoal?: { title: string; target: number; current: number; percent: number };
}

/**
 * Strict Data Privacy filter:
 * Extracts ONLY aggregated categories and financial totals.
 * Strips all personal names, merchant titles, account numbers, and notes.
 */
export function getAnonymizedFinancialMetrics(): AnonymizedFinancialSummary {
  const transactions = db.prepare('SELECT category, amount FROM transactions').all() as { category: string; amount: number }[];
  const goals = db.prepare('SELECT title, targetAmount, currentAmount FROM goals').all() as { title: string; targetAmount: number; currentAmount: number }[];
  const capRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('monthlyExpenseCap') as { value: string } | undefined;
  const monthlyExpenseCap = capRow ? parseFloat(capRow.value) : 1000;

  let monthlyIncome = 0;
  let totalExpenses = 0;
  const categoryMap: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.amount > 0) {
      monthlyIncome += tx.amount;
    } else {
      const absVal = Math.abs(tx.amount);
      totalExpenses += absVal;
      categoryMap[tx.category] = (categoryMap[tx.category] || 0) + absVal;
    }
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysRemainingInMonth = Math.max(1, totalDaysInMonth - currentDay + 1);

  const remainingSafeBudget = Math.max(0, monthlyExpenseCap - totalExpenses);
  const dailySafeSpend = Math.round((remainingSafeBudget / daysRemainingInMonth) * 10) / 10;

  const categories = Object.keys(categoryMap).map(cat => ({
    category: cat,
    amount: Math.round(categoryMap[cat] * 10) / 10
  }));

  const primaryGoal = goals[0]
    ? {
        title: goals[0].title,
        target: goals[0].targetAmount,
        current: goals[0].currentAmount,
        percent: Math.min(100, Math.round((goals[0].currentAmount / goals[0].targetAmount) * 100))
      }
    : undefined;

  return {
    monthlyIncome: Math.round(monthlyIncome),
    totalExpenses: Math.round(totalExpenses * 10) / 10,
    monthlyExpenseCap,
    daysRemainingInMonth,
    dailySafeSpend,
    categories,
    primaryGoal
  };
}

/**
 * Call Free Google Gemini 2.5 Flash API with strictly anonymized financial context.
 * Falls back to local financial analysis when GEMINI_API_KEY is not yet populated.
 */
export async function askGeminiAdvisor(userQuery: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const metrics = getAnonymizedFinancialMetrics();

  const anonymizedContextText = `
נתונים פיננסיים אנונימיים של המשתמש לחודש הנוכחי:
- הכנסה חודשית כוללת: ${metrics.monthlyIncome.toLocaleString()} ₪
- סך הוצאות חודשיות עד כה: ${metrics.totalExpenses.toLocaleString()} ₪
- תקרת הוצאות חודשית מוגדרת: ${metrics.monthlyExpenseCap.toLocaleString()} ₪
- ימים שנותרו בחודש: ${metrics.daysRemainingInMonth} ימים
- תקציב בטוח יומי מחושב (כדי לעמוד בתקרה): ${metrics.dailySafeSpend} ₪ ליום
- פירוט הוצאות לפי קטגוריות אנונימיות בלבד (ללא פרטי כרטיס או שמות אישיים):
${metrics.categories.map(c => `  * ${c.category}: ${c.amount.toLocaleString()} ₪`).join('\n')}
${
  metrics.primaryGoal
    ? `- יעד חיסכון מרכזי: "${metrics.primaryGoal.title}", יעד: ${metrics.primaryGoal.target.toLocaleString()} ₪, נחסכו עד כה: ${metrics.primaryGoal.current.toLocaleString()} ₪ (${metrics.primaryGoal.percent}%).`
    : ''
}
`.trim();

  // If Gemini API key is provided and valid, call Google Gemini 2.5 Flash
  if (apiKey && apiKey.trim().length > 10 && !apiKey.includes('your_gemini_api_key')) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey.trim());
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: `אתה יועץ פיננסי אישי באפליקציית פינטק ישראלית ("קפיטל").
עליך לפנות למשתמש בעברית ישירה, מקצועית ומועילה.
הנחיות קריטיות:
1. זהה מיד נקודות תורפה (Money Leaks) בהוצאות על בסיס הקטגוריות המובילות.
2. ציין חישובים מדויקים (תקציב בטוח יומי: ${metrics.dailySafeSpend} ₪, כמה ימים נותרו: ${metrics.daysRemainingInMonth}, וסכום נותר בתקרה).
3. אם המשתמש חורג מהתקרה (${metrics.totalExpenses > metrics.monthlyExpenseCap ? 'כרגע יש חריגה!' : 'עומד בתקציב'}), תן לו תוכנית פעולה מיידית לתיקון.
4. אל תחשוף פרטים מזהים ואל תמציא מספרי בנק או נתונים שלא קיימים.
5. תן המלצה מוחשית לקיצור הזמן ליעד החיסכון.
6. עצב את התשובה עם נקודות ברורות והדגשות.

להלן הנתונים האנונימיים בלבד:
${anonymizedContextText}`
      });

      const result = await model.generateContent(userQuery);
      const response = await result.response;
      const text = response.text();
      if (text && text.trim()) {
        return text.trim();
      }
    } catch (err) {
      console.error('Error contacting Google Gemini API:', err);
    }
  }

  // High-grade intelligent local analysis fallback
  return generateLocalFinancialAdvice(userQuery, metrics);
}

function generateLocalFinancialAdvice(userQuery: string, metrics: AnonymizedFinancialSummary): string {
  const q = userQuery.toLowerCase();
  const sortedCategories = [...metrics.categories].sort((a, b) => b.amount - a.amount);
  const topExpense = sortedCategories[0];
  const isOverBudget = metrics.totalExpenses > metrics.monthlyExpenseCap;
  const remainingBudget = Math.max(0, Math.round((metrics.monthlyExpenseCap - metrics.totalExpenses) * 10) / 10);

  if (q.includes('דוח') || q.includes('סיכום') || q.includes('report') || q.includes('סקירה')) {
    return `📊 **סיכום מצב פיננסי מקיף:**

• **הכנסות החודש:** ₪${metrics.monthlyIncome.toLocaleString()}
• **הוצאות עד כה:** ₪${metrics.totalExpenses.toLocaleString()} (מתוך תקרה של ₪${metrics.monthlyExpenseCap.toLocaleString()})
• **תקציב בטוח ליום:** ₪${metrics.dailySafeSpend} ליום ל-${metrics.daysRemainingInMonth} הימים שנותרו.
• **נזילת הכסף המרכזית:** קטגוריית "${topExpense?.category || 'אוכל וקפה'}" (₪${topExpense?.amount.toLocaleString() || 0}).

💡 **המלצה מיידית:** שמירה על תקרת ₪${metrics.dailySafeSpend} ביום תבטיח שתסיים את החודש עם פלוס נקי!`;
  }

  if (q.includes('יומי') || q.includes('היום') || q.includes('כמה מותר')) {
    return `🎯 **התקציב הבטוח שלך להיום הוא ₪${metrics.dailySafeSpend} בלבד.**

נותרו לך **${metrics.daysRemainingInMonth} ימים** לסיום החודש ויתרה של **₪${remainingBudget.toLocaleString()}** במסגרת התקרה.
אם תוציא מעבר ל-₪${metrics.dailySafeSpend} היום, תצטרך לקזז את ההפרש בימים הבאים.`;
  }

  if (q.includes('יעד') || q.includes('חיסכון') || q.includes('goal')) {
    const goal = metrics.primaryGoal;
    if (goal) {
      const remainingForGoal = goal.target - goal.current;
      return `🏆 **סטטוס יעד חיסכון: "${goal.title}"**

• הושלמו: **${goal.percent}%** (נחסכו ₪${goal.current.toLocaleString()} מתוך ₪${goal.target.toLocaleString()}).
• נותרו להשלמה: **₪${remainingForGoal.toLocaleString()}**.

🚀 **המלצת ייעול:** אם תפנה 15% מהוצאות קטגוריית "${topExpense?.category || 'ביגוד/אוכל'}" ישירות להוראת קבע שבועית, תגיע ליעד החיסכון מוקדם יותר!`;
    }
  }

  if (isOverBudget) {
    const diff = Math.round((metrics.totalExpenses - metrics.monthlyExpenseCap) * 10) / 10;
    return `⚠️ **התרעת חריגה מתקציב:**
הוצאת עד כה ₪${metrics.totalExpenses.toLocaleString()}, שהם ₪${diff.toLocaleString()} מעל לתקרה שהגדרת (₪${metrics.monthlyExpenseCap.toLocaleString()}).

מוקד ההוצאה הגדול ביותר הוא **${topExpense?.category}** (₪${topExpense?.amount.toLocaleString()}). מומלץ להקפיא הוצאות לא חיוניות עד תחילת החודש הבא.`;
  }

  return `🤖 **ניתוח פיננסי חכם לשאלתך:**
המצב שלך מראה יתרה נזילה חיובית החודש. מתוך תקרת ההוצאות נותרו לך **₪${remainingBudget.toLocaleString()}**.
התקציב הבטוח עומד על **₪${metrics.dailySafeSpend}** ליום.
האם תרצה לדעת כיצד לצמצם את קטגוריית "${topExpense?.category}" או להאיץ את קצב החיסכון?`;
}
