import React, { useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { GoalsPage } from './pages/GoalsPage';
import { AdvisorPage } from './pages/AdvisorPage';
import { QuickPurchaseModal } from './components/QuickPurchaseModal';
import { LoginScreen } from './components/LoginScreen';

const MainApp: React.FC = () => {
  const { activeTab, isAuthenticated, isLoadingAuth, checkAuthStatus } = useFinance();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xl font-black shadow-xl shadow-cyan-500/20 mb-4 animate-pulse">
          ₪
        </div>
        <div className="text-xs text-slate-400 font-medium">מאמת אימות מאובטח...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={checkAuthStatus} />;
  }

  const getHeaderInfo = () => {
    switch (activeTab) {
      case 'dashboard':
        return { title: 'קפיטל', subtitle: 'דשבורד וסקירה פיננסית' };
      case 'transactions':
        return { title: 'תנועות בחשבון', subtitle: 'מעקב עסקאות והוצאות בזמן אמת' };
      case 'goals':
        return { title: 'יעדים ותקציב', subtitle: 'הגדרת תקרת הוצאה וחיסכון' };
      case 'advisor':
        return { title: 'יועץ פיננסי AI', subtitle: 'ניתוח חכם והמלצות לתקציב' };
      default:
        return { title: 'קפיטל' };
    }
  };

  const headerInfo = getHeaderInfo();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex justify-center selection:bg-cyan-500 selection:text-slate-950">
      {/* Mobile-first viewport container (strict 390px - 430px) */}
      <div className="w-full max-w-[430px] min-h-screen flex flex-col bg-slate-950 relative shadow-2xl overflow-x-hidden border-x border-slate-900">
        
        {/* Top Header */}
        <Header title={headerInfo.title} subtitle={headerInfo.subtitle} />

        {/* Main Content Area */}
        <main className="flex-1 px-4 pt-3 overflow-y-auto">
          {activeTab === 'dashboard' && <DashboardPage onOpenAddModal={() => setIsAddModalOpen(true)} />}
          {activeTab === 'transactions' && <TransactionsPage onOpenAddModal={() => setIsAddModalOpen(true)} />}
          {activeTab === 'goals' && <GoalsPage />}
          {activeTab === 'advisor' && <AdvisorPage />}
        </main>

        {/* Native Fixed Bottom Nav */}
        <BottomNav />

        {/* Quick Add Modal */}
        <QuickPurchaseModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <MainApp />
    </FinanceProvider>
  );
}
