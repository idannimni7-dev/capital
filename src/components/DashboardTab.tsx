import React, { useState } from 'react';
import {
  TrendingUp,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  PieChart as PieIcon,
  Sparkles,
  ChevronLeft,
  Plus
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatExactCurrency, getCategoryIcon } from './IconHelper';

interface DashboardTabProps {
  onOpenAddModal: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ onOpenAddModal }) => {
  const {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    categorySpending,
    transactions,
    setActiveTab,
    remainingSafeBudget,
    dailySafeSpend
  } = useFinance();

  const [showBalance, setShowBalance] = useState(true);

  // Recent 4 transactions
  const recentTransactions = transactions.slice(0, 4);

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-300">
      {/* Hero Balance Card */}
      <div className="relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-slate-900 via-indigo-950/80 to-slate-900 border border-white/10 shadow-2xl">
        {/* Glow Effects */}
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold tracking-wider uppercase text-cyan-300/80 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              יתרה כוללת בעובר ושב
            </span>
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="p-1 text-slate-400 hover:text-white transition-colors"
              aria-label="הסתר/הצג יתרה"
            >
              {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-baseline gap-2 mb-4">
            <div className="text-3xl font-black tracking-tight text-white font-sans">
              {showBalance ? formatCurrency(totalBalance) : '•••••• ₪'}
            </div>
            <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              +4.8%
            </span>
          </div>

          {/* Quick Stats: Income & Expenses Cards */}
          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10">
            <div className="bg-slate-800/40 rounded-2xl p-3 border border-white/5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ArrowDownLeft className="w-3 h-3" />
                </div>
                <span>הכנסות החודש</span>
              </div>
              <div className="text-base font-bold text-emerald-400 font-sans">
                {showBalance ? formatCurrency(monthlyIncome) : '••••'}
              </div>
            </div>

            <div className="bg-slate-800/40 rounded-2xl p-3 border border-white/5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <div className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center">
                  <ArrowUpRight className="w-3 h-3" />
                </div>
                <span>הוצאות החודש</span>
              </div>
              <div className="text-base font-bold text-rose-400 font-sans">
                {showBalance ? formatCurrency(monthlyExpenses) : '••••'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Safe-to-Spend Micro Card */}
      <div className="rounded-2xl p-3.5 bg-gradient-to-r from-blue-950/40 to-cyan-950/30 border border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">תקציב בטוח להיום</div>
            <div className="text-sm font-bold text-white font-sans">
              ₪{dailySafeSpend} ליום <span className="text-xs font-normal text-slate-400">(נותרו ₪{remainingSafeBudget})</span>
            </div>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('goals')}
          className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
        >
          <span>יעדים</span>
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Interactive Pie / Donut Chart Section */}
      <div className="rounded-3xl p-5 bg-slate-900/70 border border-white/5 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <PieIcon className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-white m-0">פילוח תנועות לפי קטגוריה</h2>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">עדכון שוטף</span>
        </div>

        {/* Donut Graphic */}
        <div className="h-52 w-full relative flex items-center justify-center">
          {categorySpending.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categorySpending}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                  animationDuration={800}
                >
                  {categorySpending.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`₪${Number(val).toLocaleString()}`, 'סכום']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    direction: 'rtl',
                    fontFamily: 'Heebo'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-slate-500">אין נתונים להצגה</div>
          )}

          {/* Center Text inside Donut */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[10px] text-slate-400 font-medium">סך הכל</span>
            <span className="text-xs font-extrabold text-white">
              {formatCurrency(monthlyExpenses + monthlyIncome)}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-2 mt-2">
          {categorySpending.map((cat, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 border border-white/5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="text-xs text-slate-300 font-medium">{cat.name}</span>
              </div>
              <span className="text-xs font-bold text-white font-sans">₪{cat.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Transactions List with Action */}
      <div className="rounded-3xl p-5 bg-slate-900/70 border border-white/5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-white m-0">עסקאות אחרונות</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenAddModal}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>הוספה</span>
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-0.5"
            >
              <span>הכל</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {recentTransactions.map(tx => {
            const isInc = tx.amount > 0;
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/40 hover:bg-slate-800/70 border border-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isInc ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-300'
                  }`}>
                    {getCategoryIcon(tx.icon, tx.category)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">{tx.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {tx.category} • {tx.time}
                    </div>
                  </div>
                </div>

                <div className="text-left font-mono">
                  <div className={`text-xs font-extrabold ${isInc ? 'text-emerald-400' : 'text-slate-100'}`}>
                    {isInc ? '+' : ''}{formatExactCurrency(tx.amount)}
                  </div>
                  <div className="text-[10px] text-slate-500">{tx.paymentMethod}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
