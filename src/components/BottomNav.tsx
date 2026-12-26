import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  Sparkles
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { ActiveTab } from '../types';

interface TabItem {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const tabs: TabItem[] = [
  { id: 'dashboard', label: 'דשבורד', icon: LayoutDashboard },
  { id: 'transactions', label: 'עסקאות', icon: ArrowLeftRight },
  { id: 'goals', label: 'יעדים', icon: Target },
  { id: 'advisor', label: 'בוט פיננסי', icon: Sparkles }
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab } = useFinance();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 max-w-[430px] mx-auto px-4 pb-safe pt-2">
      <div className="bg-slate-900/80 dark:bg-slate-950/85 backdrop-blur-xl border border-white/10 dark:border-slate-800/80 rounded-2xl p-1.5 shadow-2xl flex items-center justify-around">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1.5 px-2 rounded-xl transition-all duration-200 select-none ${
                isActive
                  ? 'text-cyan-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 font-normal'
              }`}
            >
              {isActive && (
                <span className="absolute inset-0 bg-gradient-to-tr from-cyan-500/15 via-blue-500/10 to-indigo-500/15 border border-cyan-500/30 rounded-xl -z-10 shadow-sm" />
              )}
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110 stroke-[2.3]' : 'stroke-[1.8]'}`} />
                {tab.id === 'advisor' && (
                  <span className="absolute -top-1 -left-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 tracking-tight leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
