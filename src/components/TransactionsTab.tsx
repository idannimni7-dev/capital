import React, { useState } from 'react';
import {
  Search,
  Clock,
  Plus,
  Zap,
  Building
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatExactCurrency, getCategoryIcon } from './IconHelper';
import { AutoSyncModal } from './AutoSyncModal';

interface TransactionsTabProps {
  onOpenAddModal: () => void;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({ onOpenAddModal }) => {
  const { transactions } = useFinance();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [isAutoSyncOpen, setIsAutoSyncOpen] = useState(false);

  const categories: { label: string; value: string }[] = [
    { label: 'הכל', value: 'all' },
    { label: 'אוכל וקפה', value: 'אוכל וקפה' },
    { label: 'ביגוד', value: 'ביגוד' },
    { label: 'תחבורה', value: 'תחבורה' },
    { label: 'הכנסה', value: 'הכנסה' },
    { label: 'קניות ובילוי', value: 'קניות ובילוי' },
    { label: 'חשבונות', value: 'חשבונות' }
  ];

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          tx.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          tx.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || tx.category === selectedCategory;

    const matchesType = filterType === 'all' || 
                        (filterType === 'income' && tx.amount > 0) ||
                        (filterType === 'expense' && tx.amount < 0);

    return matchesSearch && matchesCategory && matchesType;
  });

  return (
    <div className="space-y-4 pb-28 animate-in fade-in duration-300">
      {/* Automatic Sync Banner */}
      <div className="p-3 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-blue-950/40 border border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>מעקב אוטומטי 100%</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="text-[10px] text-slate-400">בנקים, כרטיסי אשראי ו-Webhook חיובים מיידי</div>
          </div>
        </div>

        <button
          onClick={() => setIsAutoSyncOpen(true)}
          className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 hover:text-white text-[11px] font-bold flex items-center gap-1 transition-all"
        >
          <Building className="w-3.5 h-3.5" />
          <span>הגדר סנכרון</span>
        </button>
      </div>

      {/* Search & Header */}
      <div className="relative">
        <input
          type="text"
          placeholder="חיפוש לפי עסק, קטגוריה, אמצעי תשלום..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full bg-slate-900/90 border border-white/10 rounded-2xl pr-10 pl-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-right shadow-lg"
        />
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-900/70 border border-white/5 rounded-2xl">
        <button
          onClick={() => setFilterType('all')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filterType === 'all' ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          כל התנועות ({transactions.length})
        </button>
        <button
          onClick={() => setFilterType('expense')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filterType === 'expense' ? 'bg-rose-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          הוצאות בלבד
        </button>
        <button
          onClick={() => setFilterType('income')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filterType === 'income' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          הכנסות בלבד
        </button>
      </div>

      {/* Horizontal Category Pill Scroll */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map(cat => (
          <button
            key={cat.value}
            onClick={() => setSelectedCategory(cat.value)}
            className={`whitespace-nowrap px-3.5 py-1.5 text-xs font-medium rounded-full border transition-all ${
              selectedCategory === cat.value
                ? 'bg-white/10 border-cyan-400 text-cyan-300 shadow-sm'
                : 'bg-slate-900/50 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Real-time Transactions Feed */}
      <div className="space-y-2.5">
        {filteredTransactions.length > 0 ? (
          filteredTransactions.map(tx => {
            const isInc = tx.amount > 0;
            return (
              <div
                key={tx.id}
                className="group flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/75 hover:bg-slate-800/80 border border-white/5 transition-all shadow-md hover:border-cyan-500/20"
              >
                <div className="flex items-center gap-3.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                    isInc
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 border border-white/5'
                  }`}>
                    {getCategoryIcon(tx.icon, tx.category)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">
                      {tx.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-white/5 text-[10px] text-slate-300 font-medium">
                        {tx.category}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-[11px]">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {tx.time}
                      </span>
                      <span>•</span>
                      <span className="text-[11px] text-slate-500">
                        {tx.date.split('-').reverse().slice(0, 2).join('/')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-left font-mono">
                  <div className={`text-sm font-extrabold ${isInc ? 'text-emerald-400' : 'text-slate-100'}`}>
                    {isInc ? '+' : ''}{formatExactCurrency(tx.amount)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{tx.paymentMethod}</div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 rounded-3xl bg-slate-900/40 border border-dashed border-white/10">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-300">לא נמצאו תנועות תואמות</p>
            <p className="text-xs text-slate-500 mt-1">נסה לשנות את מונחי החיפוש או הסינון</p>
          </div>
        )}
      </div>

      {/* Floating Action Button (FAB) anchored within the mobile container */}
      <div className="fixed bottom-20 left-0 right-0 max-w-[430px] mx-auto pointer-events-none z-40 px-4">
        <button
          onClick={onOpenAddModal}
          className="pointer-events-auto float-left w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white flex items-center justify-center shadow-xl shadow-cyan-500/30 transition-all active:scale-95 group cursor-pointer"
          aria-label="הוסף עסקה חדשה"
        >
          <Plus className="w-7 h-7 transition-transform group-hover:rotate-90 duration-300" />
        </button>
      </div>

      {/* Auto-Sync & Webhook Modal */}
      <AutoSyncModal
        isOpen={isAutoSyncOpen}
        onClose={() => setIsAutoSyncOpen(false)}
      />
    </div>
  );
};
