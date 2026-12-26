import type { Transaction, Goal } from '../types';

export const apiService = {
  // Auth
  async checkAuth(): Promise<boolean> {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        return Boolean(data.authenticated);
      }
      return false;
    } catch {
      return false;
    }
  },

  async login(password: string): Promise<{ success: boolean; error?: string; remaining?: number }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      credentials: 'include'
    });
    const data = await res.json();
    if (!res.ok) {
      const remainingHeader = res.headers.get('ratelimit-remaining');
      return {
        success: false,
        error: data.error || 'שגיאת התחברות',
        remaining: remainingHeader ? parseInt(remainingHeader, 10) : undefined
      };
    }
    return { success: true };
  },

  async logout(): Promise<void> {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  },

  // Finance Data
  async getFinanceData(): Promise<{ transactions: Transaction[]; goals: Goal[]; monthlyExpenseCap: number }> {
    const res = await fetch('/api/finance/data', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to fetch finance data');
    return res.json();
  },

  async updateCap(cap: number): Promise<void> {
    await fetch('/api/finance/cap', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cap }),
      credentials: 'include'
    });
  },

  async addTransaction(tx: Omit<Transaction, 'id' | 'date' | 'time'>): Promise<Transaction> {
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tx),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to add transaction');
    return res.json();
  },

  async updateGoal(id: string, currentAmount: number, targetAmount?: number): Promise<Goal> {
    const res = await fetch(`/api/goals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentAmount, targetAmount }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to update goal');
    return res.json();
  },

  // Advisor & Reports (Google Gemini API with Strict Privacy Anonymization)
  async askAdvisor(message: string): Promise<string> {
    const res = await fetch('/api/advisor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to communicate with Advisor');
    const data = await res.json();
    return data.reply;
  },

  async generateReportNow(type: 'daily' | 'weekly' | 'manual' = 'manual'): Promise<{ id: string; content: string; created_at: string }> {
    const res = await fetch('/api/advisor/report/now', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to generate report');
    return res.json();
  },

  async getSavedReports(): Promise<any[]> {
    const res = await fetch('/api/advisor/reports', { credentials: 'include' });
    if (!res.ok) return [];
    return res.json();
  },

  // Bank & Credit Card Sync
  async getBankAccounts(): Promise<{ accounts: any[]; isUnlockedInRam: boolean }> {
    const res = await fetch('/api/bank/accounts', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to fetch bank accounts');
    return res.json();
  },

  async addBankAccount(data: { companyId: string; displayName: string; credentials: Record<string, any> }): Promise<any> {
    const res = await fetch('/api/bank/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to add bank account');
    }
    return res.json();
  },

  async deleteBankAccount(id: string): Promise<void> {
    const res = await fetch(`/api/bank/accounts/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to delete bank account');
  },

  async syncBankNow(accountId?: string): Promise<{ success: boolean; importedCount: number; duplicateCount: number; errors?: string[] }> {
    const res = await fetch('/api/bank/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId }),
      credentials: 'include'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Sync failed');
    }
    return data;
  },

  // Webhook Keys for Phone Automations
  async getWebhookKeys(): Promise<any[]> {
    const res = await fetch('/api/webhooks/keys', { credentials: 'include' });
    if (!res.ok) return [];
    return res.json();
  },

  async createWebhookKey(name?: string): Promise<{ id: string; name: string; apiKey: string; endpoint: string }> {
    const res = await fetch('/api/webhooks/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to create webhook key');
    return res.json();
  },

  async deleteWebhookKey(id: string): Promise<void> {
    await fetch(`/api/webhooks/keys/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
  }
};
