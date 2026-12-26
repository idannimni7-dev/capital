import React, { useState } from 'react';
import {
  Target,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Sliders,
  Coins
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from './IconHelper';
import confetti from 'canvas-confetti';

export const GoalsTab: React.FC = () => {
  const {
    goals,
    updateGoal,
    monthlyExpenseCap,
    setMonthlyExpenseCap,
    monthlyExpenses,
    remainingSafeBudget,
    dailySafeSpend,
    daysRemainingInMonth
  } = useFinance();

  const [isEditingCap, setIsEditingCap] = useState(false);
  const [tempCap, setTempCap] = useState(monthlyExpenseCap.toString());

  // Cap calculations
  const capSpentPercent = Math.min(100, Math.round((monthlyExpenses / (monthlyExpenseCap || 1)) * 100));
  const isCapExceeded = monthlyExpenses > monthlyExpenseCap;

  const handleSaveCap = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(tempCap);
    if (!isNaN(val) && val > 0) {
      setMonthlyExpenseCap(val);
      setIsEditingCap(false);
    }
  };

  const handleDepositToGoal = (id: string, currentAmount: number, targetAmount: number) => {
    const depositStep = 250;
    const newAmount = Math.min(targetAmount, currentAmount + depositStep);
    updateGoal(id, newAmount);

    if (newAmount >= targetAmount) {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 }
      });
    }
  };

  return (
    <div className="space-y-4 pb-24 animate-in fade-in duration-300">
      {/* Monthly Expense Cap & Safe-To-Spend Card */}
      <div className="rounded-3xl p-5 bg-gradient-to-br from-slate-900 via-slate-900/90 to-blue-950/40 border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white m-0">תקרת הוצאות חודשית</h2>
              <p className="text-[11px] text-slate-400 m-0">חישוב תקציב בטוח ליומי ושבועי</p>
            </div>
          </div>

          <button
            onClick={() => {
              setIsEditingCap(!isEditingCap);
              setTempCap(monthlyExpenseCap.toString());
            }}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 transition-all"
          >
            {isEditingCap ? 'ביטול' : 'עריכת תקרה'}
          </button>
        </div>

        {/* Edit Cap Input Form */}
        {isEditingCap && (
          <form onSubmit={handleSaveCap} className="mb-4 p-3 rounded-2xl bg-slate-800/80 border border-cyan-500/30 flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                value={tempCap}
                onChange={e => setTempCap(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-sm text-white text-right font-mono"
                placeholder="הכנס סכום תקרה ב-₪"
                min="100"
              />
              <span className="absolute left-3 top-2 text-xs text-slate-400">₪</span>
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold hover:bg-cyan-400 transition-colors"
            >
              שמור
            </button>
          </form>
        )}

        {/* Progress Bar for Cap */}
        <div className="space-y-2 mb-4">
          <div className="flex justify-between items-baseline text-xs">
            <span className="text-slate-400">הוצאת עד כה: <strong className="text-white font-mono">{formatCurrency(monthlyExpenses)}</strong></span>
            <span className="text-slate-400">מתוך תקרה: <strong className="text-white font-mono">{formatCurrency(monthlyExpenseCap)}</strong></span>
          </div>

          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-white/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCapExceeded
                  ? 'bg-gradient-to-r from-rose-500 to-red-600'
                  : capSpentPercent > 80
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                  : 'bg-gradient-to-r from-cyan-400 to-blue-500'
              }`}
              style={{ width: `${capSpentPercent}%` }}
            />
          </div>

          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{capSpentPercent}% נוצל החודש</span>
            {isCapExceeded ? (
              <span className="text-rose-400 font-bold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                חריגה של {formatCurrency(monthlyExpenses - monthlyExpenseCap)}!
              </span>
            ) : (
              <span className="text-emerald-400 font-medium">נותרו {formatCurrency(remainingSafeBudget)}</span>
            )}
          </div>
        </div>

        {/* Dynamic Safe-To-Spend Metrics */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-slate-800/40 border border-white/5">
            <div className="text-[11px] text-slate-400 font-medium mb-0.5">תקציב בטוח יומי</div>
            <div className="text-lg font-black text-cyan-400 font-sans">
              ₪{dailySafeSpend}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              מחושב ל-{daysRemainingInMonth} ימים שנותרו החודש
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/40 border border-white/5">
            <div className="text-[11px] text-slate-400 font-medium mb-0.5">יתרת הוצאה שבועית</div>
            <div className="text-lg font-black text-emerald-400 font-sans">
              ₪{Math.round(dailySafeSpend * 7)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              ממוצע קצב הוצאה מומלץ
            </div>
          </div>
        </div>
      </div>

      {/* Savings Goals Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white m-0">יעדי חיסכון פעילים</h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {goals.length} יעדים
          </span>
        </div>

        <div className="space-y-3">
          {goals.map(goal => {
            const percent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
            const isCompleted = goal.currentAmount >= goal.targetAmount;

            return (
              <div
                key={goal.id}
                className="rounded-3xl p-4 bg-slate-900/80 border border-white/5 shadow-xl relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md"
                      style={{ backgroundColor: `${goal.color}25`, border: `1px solid ${goal.color}50` }}
                    >
                      <Target className="w-5 h-5" style={{ color: goal.color }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">{goal.title}</h3>
                      <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                        {goal.deadline && (
                          <span className="flex items-center gap-1 text-[11px]">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            יעד: {goal.deadline}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isCompleted ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      הושלם!
                    </span>
                  ) : (
                    <span className="text-xs font-extrabold text-white font-mono">
                      {percent}%
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 mb-3">
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: goal.color
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 font-mono">
                    <span>נחסכו: <strong className="text-white">{formatCurrency(goal.currentAmount)}</strong></span>
                    <span>יעד: <strong className="text-white">{formatCurrency(goal.targetAmount)}</strong></span>
                  </div>
                </div>

                {/* Quick Add Funds action */}
                {!isCompleted && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-[11px] text-slate-400">
                      חסרים עוד {formatCurrency(goal.targetAmount - goal.currentAmount)}
                    </span>
                    <button
                      onClick={() => handleDepositToGoal(goal.id, goal.currentAmount, goal.targetAmount)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-white/10 flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <Coins className="w-3.5 h-3.5 text-cyan-400" />
                      <span>הפקד ₪250</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
