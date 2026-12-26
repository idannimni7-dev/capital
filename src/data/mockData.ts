import type { Transaction, Goal } from '../types';

export const initialTransactions: Transaction[] = [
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

export const initialGoals: Goal[] = [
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
