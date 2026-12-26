import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Transaction, Goal, ActiveTab, CategoryType } from '../types';

interface FinanceContextType {
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  checkAuthStatus: () => Promise<void>;
  logout: () => Promise<void>;
  transactions: Transaction[];
  goals: Goal[];
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  monthlyExpenseCap: number;
  setMonthlyExpenseCap: (cap: number) => Promise<void>;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'date' | 'time'>) => Promise<void>;
  updateGoal: (id: string, currentAmount: number, targetAmount?: number) => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => Promise<void>;
  refreshData: () => Promise<void>;
  // Computed values
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  daysRemainingInMonth: number;
  remainingSafeBudget: number;
  dailySafeSpend: number;
  categorySpending: { name: CategoryType; value: number; color: string }[];
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const CATEGORY_COLORS: Record<CategoryType, string> = {
  'אוכל וקפה': '#f59e0b', // Amber
  'ביגוד': '#ec4899', // Pink
  'תחבורה': '#06b6d4', // Cyan
  'הכנסה': '#10b981', // Emerald
  'קניות ובילוי': '#8b5cf6', // Violet
  'חשבונות': '#64748b' // Slate
};

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [monthlyExpenseCap, setMonthlyExpenseCapState] = useState<number>(1000);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('capital_theme');
    return saved ? saved === 'dark' : true;
  });

  const checkAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setIsAuthenticated(Boolean(data.authenticated));
      } else {
        setIsAuthenticated(false);
      }
    } catch (e) {
      console.error('Failed to check auth status:', e);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/finance/data', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        setGoals(data.goals || []);
        if (data.monthlyExpenseCap !== undefined) {
          setMonthlyExpenseCapState(data.monthlyExpenseCap);
        }
      } else if (res.status === 401) {
        setIsAuthenticated(false);
      }
    } catch (e) {
      console.error('Failed to load finance data from SQLite backend:', e);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
    }
  }, [isAuthenticated, refreshData]);

  useEffect(() => {
    localStorage.setItem('capital_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      setIsAuthenticated(false);
      setTransactions([]);
      setGoals([]);
    }
  };

  const setMonthlyExpenseCap = async (cap: number) => {
    setMonthlyExpenseCapState(cap);
    try {
      await fetch('/api/finance/cap', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cap }),
        credentials: 'include'
      });
    } catch (e) {
      console.error('Failed to update cap on server:', e);
    }
  };

  const addTransaction = async (newTxData: Omit<Transaction, 'id' | 'date' | 'time'>) => {
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTxData),
        credentials: 'include'
      });
      if (res.ok) {
        const createdTx: Transaction = await res.json();
        setTransactions(prev => [createdTx, ...prev]);
      }
    } catch (e) {
      console.error('Failed to add transaction to SQLite:', e);
    }
  };

  const updateGoal = async (id: string, currentAmount: number, targetAmount?: number) => {
    setGoals(prev =>
      prev.map(g => (g.id === id ? { ...g, currentAmount, ...(targetAmount ? { targetAmount } : {}) } : g))
    );
    try {
      await fetch(`/api/goals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentAmount, targetAmount }),
        credentials: 'include'
      });
    } catch (e) {
      console.error('Failed to update goal on SQLite:', e);
    }
  };

  const addGoal = async (newGoalData: Omit<Goal, 'id'>) => {
    const tempId = `goal-${Date.now()}`;
    const newGoal: Goal = { ...newGoalData, id: tempId };
    setGoals(prev => [...prev, newGoal]);
  };

  // Financial calculations
  const totalBalance = transactions.reduce((acc, tx) => acc + tx.amount, 0);

  const monthlyIncome = transactions
    .filter(tx => tx.amount > 0)
    .reduce((acc, tx) => acc + tx.amount, 0);

  const monthlyExpenses = transactions
    .filter(tx => tx.amount < 0)
    .reduce((acc, tx) => acc + Math.abs(tx.amount), 0);

  // Remaining days in current month calculation
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysRemainingInMonth = Math.max(1, totalDaysInMonth - currentDay + 1);

  // Safe-to-spend budget based on monthly cap
  const remainingSafeBudget = Math.max(0, Math.round((monthlyExpenseCap - monthlyExpenses) * 10) / 10);
  const dailySafeSpend = Math.round((remainingSafeBudget / daysRemainingInMonth) * 10) / 10;

  // Donut chart spending breakdown
  const categoryMap: Partial<Record<CategoryType, number>> = {};
  transactions.forEach(tx => {
    const cat = tx.category;
    const absVal = Math.abs(tx.amount);
    categoryMap[cat] = (categoryMap[cat] || 0) + absVal;
  });

  const categorySpending = (Object.keys(categoryMap) as CategoryType[]).map(cat => ({
    name: cat,
    value: Math.round((categoryMap[cat] || 0) * 10) / 10,
    color: CATEGORY_COLORS[cat] || '#94a3b8'
  })).filter(item => item.value > 0);

  return (
    <FinanceContext.Provider
      value={{
        isAuthenticated,
        isLoadingAuth,
        checkAuthStatus,
        logout,
        transactions,
        goals,
        activeTab,
        setActiveTab,
        monthlyExpenseCap,
        setMonthlyExpenseCap,
        isDarkMode,
        toggleDarkMode,
        addTransaction,
        updateGoal,
        addGoal,
        refreshData,
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        daysRemainingInMonth,
        remainingSafeBudget,
        dailySafeSpend,
        categorySpending
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return ctx;
};
