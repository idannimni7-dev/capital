import React, { useState } from 'react';
import { X, Plus, Sparkles, Check } from 'lucide-react';
import type { CategoryType } from '../types';
import { useFinance } from '../context/FinanceContext';
import confetti from 'canvas-confetti';

interface QuickPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_PURCHASES: { title: string; category: CategoryType; amount: number; icon: string }[] = [
  { title: 'ארומה קפה ומאפה', category: 'אוכל וקפה', amount: 35, icon: 'coffee' },
  { title: 'זארה פריט אופנה', category: 'ביגוד', amount: 250, icon: 'shirt' },
  { title: 'כרטיס רכבת קלה', category: 'תחבורה', amount: 8, icon: 'train' },
  { title: 'תן ביס משלוח', category: 'אוכל וקפה', amount: 65, icon: 'utensils' },
  { title: 'וולט מצרכים', category: 'אוכל וקפה', amount: 110, icon: 'coffee' },
  { title: 'בונוס / מתנה', category: 'הכנסה', amount: 500, icon: 'wallet' },
];

export const QuickPurchaseModal: React.FC<QuickPurchaseModalProps> = ({ isOpen, onClose }) => {
  const { addTransaction } = useFinance();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryType>('אוכל וקפה');
  const [isExpense, setIsExpense] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!title || isNaN(numAmount) || numAmount <= 0) return;

    const finalAmount = isExpense ? -Math.abs(numAmount) : Math.abs(numAmount);
    
    addTransaction({
      title,
      category,
      amount: finalAmount,
      icon: isExpense ? (category === 'אוכל וקפה' ? 'coffee' : category === 'ביגוד' ? 'shirt' : 'shopping-bag') : 'wallet',
      paymentMethod: 'Apple Pay'
    });

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 }
    });

    onClose();
    setTitle('');
    setAmount('');
  };

  const handleApplyPreset = (preset: typeof PRESET_PURCHASES[0]) => {
    const isInc = preset.category === 'הכנסה';
    addTransaction({
      title: preset.title,
      category: preset.category,
      amount: isInc ? preset.amount : -preset.amount,
      icon: preset.icon,
      paymentMethod: 'Apple Pay'
    });

    confetti({
      particleCount: 40,
      spread: 50,
      origin: { y: 0.8 }
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-[430px] bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl relative pb-safe"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">הוספת תנועה חדשה</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="mb-5">
          <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>תנועות מהירות לבדיקה (טסט):</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PRESET_PURCHASES.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="text-right p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-white/5 hover:border-cyan-500/30 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors">
                    {p.title}
                  </div>
                  <div className="text-[11px] text-slate-400">{p.category}</div>
                </div>
                <div className={`text-xs font-bold ${p.category === 'הכנסה' ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {p.category === 'הכנסה' ? '+' : '-'}₪{p.amount}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Transaction Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex rounded-xl bg-slate-800/80 p-1 border border-white/5">
            <button
              type="button"
              onClick={() => setIsExpense(true)}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                isExpense ? 'bg-rose-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              הוצאה (-)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsExpense(false);
                setCategory('הכנסה');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                !isExpense ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              הכנסה (+)
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">שם בית העסק / תיאור</label>
            <input
              type="text"
              required
              placeholder="לדוגמה: ארומה תל אביב, זארה..."
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-slate-800/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-right"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">סכום ב-₪</label>
              <input
                type="number"
                step="any"
                required
                min="0.1"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-slate-800/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-right font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">קטגוריה</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as CategoryType)}
                className="w-full bg-slate-800/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-right"
              >
                <option value="אוכל וקפה">אוכל וקפה</option>
                <option value="ביגוד">ביגוד</option>
                <option value="תחבורה">תחבורה</option>
                <option value="קניות ובילוי">קניות ובילוי</option>
                <option value="חשבונות">חשבונות</option>
                <option value="הכנסה">הכנסה</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <Check className="w-4 h-4" />
            <span>הוסף לרשימת העסקאות</span>
          </button>
        </form>
      </div>
    </div>
  );
};
