export type CategoryType = 'אוכל וקפה' | 'ביגוד' | 'תחבורה' | 'הכנסה' | 'קניות ובילוי' | 'חשבונות';

export interface Transaction {
  id: string;
  tx_hash?: string;
  title: string;
  category: CategoryType;
  amount: number;
  date: string;
  time: string;
  icon: string;
  paymentMethod: string;
  note?: string;
  source?: 'manual' | 'bank_sync' | 'webhook';
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  icon: string;
  color: string;
}

export interface BankAccount {
  id: string;
  companyId: string;
  displayName: string;
  lastSyncAt?: string;
  lastSyncStatus?: string;
  createdAt: string;
}

export interface WebhookKey {
  id: string;
  name: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestions?: string[];
  actionLink?: {
    tab: 'dashboard' | 'transactions' | 'goals' | 'advisor';
    label: string;
  };
}

export type ActiveTab = 'dashboard' | 'transactions' | 'goals' | 'advisor';
