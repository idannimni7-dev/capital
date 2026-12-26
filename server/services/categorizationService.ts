export type CategoryType = 'אוכל וקפה' | 'ביגוד' | 'תחבורה' | 'הכנסה' | 'קניות ובילוי' | 'חשבונות';

interface KeywordRule {
  keywords: string[];
  category: CategoryType;
  icon: string;
}

/**
 * Local Israeli Keyword Dictionary (Instant, offline & 100% free)
 */
const CATEGORY_RULES: KeywordRule[] = [
  // אוכל וקפה (Food & Dining, Supermarkets)
  {
    keywords: [
      'aroma', 'ארומה', 'קפה', 'cafe', 'coffee', 'starbucks', 'סטארבקס', 'ארקפה', 'arcaffe',
      'תן ביס', '10bis', 'wolt', 'וולט', 'פיצה', 'pizza', 'בורגר', 'burger', 'מקדונלדס', 'mcdonalds',
      'שווארמה', 'פלאפל', 'מסעדה', 'סושי', 'sushi', 'מאפיה', 'לחם', 'גולדה', 'golda', 'בייקרי',
      'קפה קפה', 'לנדוור', 'גרג', 'רולדין', 'roladin',
      'שופרסל', 'רמי לוי', 'יוחננוף', 'מגה', 'טיב טעם', 'ויקטורי', 'אושר עד', 'סופרמרקט', 'מינימרקט',
      'קרפור', 'carrefour', 'מחסני השוק', 'יינות ביתן', 'פרש מרקט'
    ],
    category: 'אוכל וקפה',
    icon: 'coffee'
  },
  // ביגוד (Clothing & Fashion)
  {
    keywords: [
      'zara', 'זארה', 'castro', 'קסטרו', 'h&m', 'pull&bear', 'pull and bear', 'פול אנד בר',
      'bershka', 'ברשקה', 'mango', 'מנגו', 'רנואר', 'renuar', 'fox', 'פוקס', 'טרמינל איקס', 'terminal x',
      'asos', 'אסוס', 'נעליים', 'shoes', 'נייקי', 'nike', 'אדידס', 'adidas', 'בגד', 'אופנה', 'הלבשה',
      'שילב', 'גולף', 'golf', 'דלתא', 'delta', 'פוט לוקר', 'foot locker', 'stradivarius'
    ],
    category: 'ביגוד',
    icon: 'shirt'
  },
  // תחבורה (Transportation & Gas)
  {
    keywords: [
      'רכבת', 'israel railways', 'אגד', 'egged', 'דן', 'dan', 'מטרופולין', 'קווים', 'רב קו', 'rav kav',
      'ravkav', 'pango', 'פנגו', 'סלופארק', 'cellopark', 'gett', 'גט', 'uber', 'אובר', 'דלק', 'paz', 'פז',
      'סונול', 'sonol', 'דור אלון', 'dor alon', 'חניה', 'parking', 'מונית', 'taxi', 'קורקינט', 'lime', 'bird', 'wind',
      'טן', 'ten', 'כביש 6', 'מנהרות הכרמל'
    ],
    category: 'תחבורה',
    icon: 'car'
  },
  // הכנסה (Income)
  {
    keywords: [
      'משכורת', 'salary', 'שכר', 'הכנסה', 'הפקדה', 'העברה בנקאית', 'בונוס', 'bonus', 'דיבידנד',
      'החזר', 'ביטוח', 'זיכוי', 'refound', 'refund', 'מענק', 'ביטוח לאומי'
    ],
    category: 'הכנסה',
    icon: 'briefcase'
  },
  // חשבונות (Bills & Utilities)
  {
    keywords: [
      'חשמל', 'iec', 'חברת חשמל', 'ארנונה', 'עירייה', 'מים', 'מי אביבים', 'תאגיד מים', 'בזק', 'bezeq',
      'הוט', 'hot', 'yes', 'סלקום', 'cellcom', 'פרטנר', 'partner', 'פלאפון', 'pelephone',
      'שכירות', 'ועד בית', 'גז', 'אמישראגז', 'פזגז'
    ],
    category: 'חשבונות',
    icon: 'receipt'
  },
  // קניות ובילוי (Shopping & Leisure)
  {
    keywords: [
      'סופר-פארם', 'סופר פארם', 'super-pharm', 'be', 'בי פארם', 'קולנוע', 'cinema', 'סינמה',
      'הוט סינמה', 'יס פלאנט', 'סרט', 'כרטיסים', 'הופעה', 'זאפה', 'zappa', 'מוזיאון', 'ספרים',
      'סטימצקי', 'צומת ספרים', 'ksp', 'איבורי', 'ivory', 'באג', 'bug', 'איידיגיטל', 'idigital',
      'אמזון', 'amazon', 'aliexpress', 'אליאקספרס', 'איקאה', 'ikea', 'הום סנטר', 'אייס'
    ],
    category: 'קניות ובילוי',
    icon: 'sparkles'
  }
];

export function categorizeTransaction(title: string, amount: number): { category: CategoryType; icon: string } {
  // If positive amount and title suggests income or not set
  if (amount > 0) {
    return { category: 'הכנסה', icon: 'wallet' };
  }

  const normalized = title.trim().toLowerCase();

  // Fast local dictionary check (0 API calls, 0 cost)
  for (const rule of CATEGORY_RULES) {
    for (const keyword of rule.keywords) {
      if (normalized.includes(keyword.toLowerCase())) {
        return { category: rule.category, icon: rule.icon };
      }
    }
  }

  // Fallbacks based on common patterns
  if (normalized.includes('קפה') || normalized.includes('מסעד') || normalized.includes('אוכל')) {
    return { category: 'אוכל וקפה', icon: 'coffee' };
  }
  if (normalized.includes('רכב') || normalized.includes('מוסך') || normalized.includes('נסיעה')) {
    return { category: 'תחבורה', icon: 'car' };
  }

  return { category: 'קניות ובילוי', icon: 'shopping-bag' };
}

