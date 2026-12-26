import React from 'react';
import { Moon, Sun, LogOut } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle }) => {
  const { isDarkMode, toggleDarkMode, logout } = useFinance();

  return (
    <header className="sticky top-0 z-30 pt-safe px-4 pb-3 bg-slate-950/80 dark:bg-slate-950/85 backdrop-blur-md border-b border-white/5 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-black text-lg">
            ₪
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-100 leading-tight tracking-tight m-0">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-400 font-medium m-0">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            className="w-9 h-9 rounded-xl bg-slate-800/60 dark:bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shadow-sm"
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-blue-300" />}
          </button>
          
          <button
            onClick={() => {
              if (window.confirm('האם לנעול את האפליקציה ולהתנתק?')) {
                logout();
              }
            }}
            className="w-9 h-9 rounded-xl bg-slate-800/60 dark:bg-slate-900/80 border border-white/10 flex items-center justify-center text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors shadow-sm"
            aria-label="נעילת אפליקציה והתנתקות"
            title="נעילת אפליקציה"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shadow-md">
            עי
          </div>
        </div>
      </div>
    </header>
  );
};
