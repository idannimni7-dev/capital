import React, { useState, useEffect } from 'react';
import {
  X,
  Building,
  Key,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  Shield,
  Zap,
  Copy,
  CheckCheck,
  AlertCircle
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { useFinance } from '../context/FinanceContext';

interface AutoSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUPPORTED_BANKS = [
  { id: 'hapoalim', name: 'בנק הפועלים' },
  { id: 'leumi', name: 'בנק לאומי' },
  { id: 'mizrahi', name: 'בנק מזרחי טפחות' },
  { id: 'discount', name: 'בנק דיסקונט' },
  { id: 'oneZero', name: 'וואן זירו (One Zero)' },
  { id: 'max', name: 'מקס (MAX / לאומי קארד)' },
  { id: 'visaCal', name: 'ויזה כאל (Visa Cal)' },
  { id: 'isracard', name: 'ישראכרט (Isracard)' },
  { id: 'amex', name: 'אמריקן אקספרס' }
];

export const AutoSyncModal: React.FC<AutoSyncModalProps> = ({ isOpen, onClose }) => {
  const { refreshData } = useFinance();
  const [activeSubTab, setActiveSubTab] = useState<'bank' | 'webhook'>('bank');

  // Bank accounts state
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isUnlockedInRam, setIsUnlockedInRam] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Add Bank form state
  const [showAddBank, setShowAddBank] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState('hapoalim');
  const [accountNickname, setAccountNickname] = useState('');
  const [bankUsername, setBankUsername] = useState('');
  const [bankPassword, setBankPassword] = useState('');
  const [bankIdNum, setBankIdNum] = useState('');
  const [isSubmittingBank, setIsSubmittingBank] = useState(false);

  // Webhook state
  const [webhookKeys, setWebhookKeys] = useState<any[]>([]);
  const [newKeyGenerated, setNewKeyGenerated] = useState<{ apiKey: string; endpoint: string } | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [newKeyName, setNewKeyName] = useState('iPhone Automation');

  const loadData = async () => {
    try {
      const bankData = await apiService.getBankAccounts();
      setAccounts(bankData.accounts || []);
      setIsUnlockedInRam(bankData.isUnlockedInRam);

      const keys = await apiService.getWebhookKeys();
      setWebhookKeys(keys || []);
    } catch (err) {
      console.error('Error loading sync settings:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const res = await apiService.syncBankNow();
      await refreshData();
      await loadData();
      setSyncMessage(`סנכרון הושלם: נקלטו ${res.importedCount} עסקאות חדשות (${res.duplicateCount} כפילויות סוננו).`);
    } catch (err: any) {
      setSyncMessage(err.message || 'שגיאה בסנכרון');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankUsername || !bankPassword) return;

    setIsSubmittingBank(true);
    try {
      const companyObj = SUPPORTED_BANKS.find(b => b.id === selectedCompany);
      const displayName = accountNickname.trim() || companyObj?.name || selectedCompany;

      const credentials: Record<string, any> = {
        username: bankUsername.trim(),
        password: bankPassword
      };
      if (bankIdNum) {
        credentials.id = bankIdNum.trim();
        credentials.userCode = bankUsername.trim();
      }

      await apiService.addBankAccount({
        companyId: selectedCompany,
        displayName,
        credentials
      });

      setShowAddBank(false);
      setBankUsername('');
      setBankPassword('');
      setBankIdNum('');
      setAccountNickname('');
      await loadData();
      setSyncMessage('חשבון נוסף בהצלחה והוצפן ב-AES-256 (ללא שמירת סיסמאות גלויות בדיסק)');
    } catch (err: any) {
      setSyncMessage(`שגיאה בהוספת חשבון: ${err.message}`);
    } finally {
      setIsSubmittingBank(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!window.confirm('האם למחוק חשבון זה?')) return;
    try {
      await apiService.deleteBankAccount(id);
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateWebhookKey = async () => {
    try {
      const keyData = await apiService.createWebhookKey(newKeyName);
      setNewKeyGenerated({
        apiKey: keyData.apiKey,
        endpoint: keyData.endpoint
      });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWebhookKey = async (id: string) => {
    if (!window.confirm('האם למחוק מפתח זה?')) return;
    try {
      await apiService.deleteWebhookKey(id);
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyKey = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl relative pb-safe"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight m-0">מעקב עסקאות אוטומטי 100%</h3>
              <p className="text-[11px] text-slate-400 m-0">סנכרון בנקים + Webhook רכישות מיידי</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex rounded-xl bg-slate-800/80 p-1 mb-4 border border-white/5">
          <button
            onClick={() => setActiveSubTab('bank')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeSubTab === 'bank'
                ? 'bg-cyan-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>סנכרון בנקים וכרטיסים</span>
          </button>
          <button
            onClick={() => setActiveSubTab('webhook')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeSubTab === 'webhook'
                ? 'bg-cyan-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Webhook לחיובים בזמן אמת</span>
          </button>
        </div>

        {/* Status Alert */}
        {syncMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-start gap-2 text-xs text-cyan-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-cyan-400" />
            <div className="leading-snug">{syncMessage}</div>
          </div>
        )}

        {/* TAB 1: BANK SYNC */}
        {activeSubTab === 'bank' && (
          <div className="space-y-4">
            {/* Sync Now Action */}
            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-white/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">סנכרון ישראלי אוטומטי (israeli-bank-scrapers)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  סנכרון רקע מתוזמן כל 4 שעות + מניעת כפילויות SHA-256
                </div>
              </div>

              <button
                onClick={handleSyncNow}
                disabled={isSyncing || accounts.length === 0}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'מסנכרן...' : 'סנכרן עכשיו'}</span>
              </button>
            </div>

            {/* Zero Plaintext Credentials Badge */}
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-[11px] text-emerald-300">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>הצפנת AES-256-GCM: פרטי הגישה מפוענחים ב-RAM בלבד.</span>
              </div>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isUnlockedInRam ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                {isUnlockedInRam ? 'פוענח בזיכרון' : 'נעול'}
              </span>
            </div>

            {/* Account List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>חשבונות מוגדרים ({accounts.length})</span>
                <button
                  onClick={() => setShowAddBank(!showAddBank)}
                  className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddBank ? 'ביטול' : 'הוסף חשבון/כרטיס'}</span>
                </button>
              </div>

              {accounts.map(acc => (
                <div
                  key={acc.id}
                  className="p-3 rounded-2xl bg-slate-800/40 border border-white/5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
                      <Building className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{acc.displayName}</div>
                      <div className="text-[10px] text-slate-400">
                        {acc.lastSyncStatus || 'טרם סונכרן'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {accounts.length === 0 && !showAddBank && (
                <div className="text-center py-6 text-xs text-slate-500 bg-slate-800/20 rounded-2xl border border-dashed border-white/5">
                  אין חשבונות בנק מחוברים. לחץ על "הוסף חשבון/כרטיס" לחיבור אוטומטי.
                </div>
              )}
            </div>

            {/* Add Account Form */}
            {showAddBank && (
              <form onSubmit={handleAddBankAccount} className="p-4 rounded-2xl bg-slate-800/90 border border-cyan-500/30 space-y-3">
                <div className="text-xs font-bold text-white">חיבור מוסד פיננסי מאובטח</div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">בחר בנק או חברת אשראי</label>
                  <select
                    value={selectedCompany}
                    onChange={e => setSelectedCompany(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {SUPPORTED_BANKS.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">כינוי לחשבון (אופציונלי)</label>
                  <input
                    type="text"
                    placeholder="לדוגמה: עו״ש פועלים ראשי"
                    value={accountNickname}
                    onChange={e => setAccountNickname(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white text-right"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">שם משתמש / קוד משתמש</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={bankUsername}
                      onChange={e => setBankUsername(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">סיסמה (מוצפנת ב-AES)</label>
                    <input
                      type="password"
                      required
                      dir="ltr"
                      value={bankPassword}
                      onChange={e => setBankPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">ת.ז. (נדרש בחלק מהבנקים כגון דיסקונט/לאומי)</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="תעודת זהות"
                    value={bankIdNum}
                    onChange={e => setBankIdNum(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingBank}
                  className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>הצפן ושמור חשבון</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: INSTANT CHARGE WEBHOOK */}
        {activeSubTab === 'webhook' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-white/5 space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span>חיבור Apple Pay / SMS / אוטומציית סמארטפון</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed m-0">
                הגדר באייפון (iOS Shortcuts) או באנדרואיד (Tasker/MacroDroid) שליחה אוטומטית בעת קבלת התראת רכישה או SMS מהבנק. העסקה תיקלט ותסווג אוטומטית ברגע הקנייה!
              </p>
            </div>

            {/* Endpoint specs */}
            <div className="p-3 rounded-2xl bg-slate-900/90 border border-white/10 space-y-1.5 font-mono text-[11px]">
              <div className="text-slate-400 text-[10px] uppercase font-sans font-bold">כתובת ה-Webhook:</div>
              <div className="p-2 rounded-xl bg-slate-950 border border-white/5 text-cyan-400 select-all overflow-x-auto text-left" dir="ltr">
                POST /api/transactions/webhook
              </div>
              <div className="text-slate-400 text-[10px] uppercase font-sans font-bold mt-2">פורמט JSON:</div>
              <pre className="p-2 rounded-xl bg-slate-950 border border-white/5 text-slate-300 text-[10px] overflow-x-auto text-left" dir="ltr">
{`{
  "title": "Aroma Coffee",
  "amount": 35,
  "paymentMethod": "Apple Pay"
}`}
              </pre>
            </div>

            {/* Generated Key Alert */}
            {newKeyGenerated && (
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-2">
                <div className="text-xs font-bold text-white flex items-center justify-between">
                  <span>מפתח ה-Webhook שלך (העתק עכשיו):</span>
                  <button
                    onClick={() => handleCopyKey(newKeyGenerated.apiKey)}
                    className="text-cyan-400 hover:text-white flex items-center gap-1 text-[11px]"
                  >
                    {isCopied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'הועתק!' : 'העתק'}</span>
                  </button>
                </div>
                <div className="p-2 rounded-xl bg-slate-950 border border-white/10 text-cyan-300 font-mono text-xs break-all text-left" dir="ltr">
                  {newKeyGenerated.apiKey}
                </div>
                <div className="text-[10px] text-slate-400">
                  העבר את המפתח ב-Header: <code className="text-white">X-Webhook-Key</code>
                </div>
              </div>
            )}

            {/* Create new key */}
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-white/5 space-y-2">
              <div className="text-xs font-bold text-white">יצירת מפתח Webhook חדש</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  placeholder="שם המכשיר (למשל: אייפון 16)"
                  className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white text-right"
                />
                <button
                  onClick={handleCreateWebhookKey}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold hover:bg-cyan-400 transition-colors whitespace-nowrap"
                >
                  צור מפתח
                </button>
              </div>
            </div>

            {/* Existing Keys list */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">מפתחות פעילים ({webhookKeys.length})</div>
              {webhookKeys.map(k => (
                <div
                  key={k.id}
                  className="p-2.5 rounded-xl bg-slate-800/40 border border-white/5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Key className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-xs text-white font-medium">{k.name}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteWebhookKey(k.id)}
                    className="p-1 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
