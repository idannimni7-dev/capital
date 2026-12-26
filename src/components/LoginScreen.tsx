import React, { useState } from 'react';
import { Lock, Shield, ArrowLeft, KeyRound, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'include'
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setError(data.error || 'נעילת אבטחה: נסיונות רבים מדי. המתן 15 דקות.');
          setAttemptsLeft(0);
        } else {
          setError(data.error || 'סיסמת מאסטר שגויה');
          // Update attempts left if rate limiter headers present
          const remaining = res.headers.get('ratelimit-remaining');
          if (remaining !== null) {
            setAttemptsLeft(parseInt(remaining, 10));
          }
        }
        setLoading(false);
        return;
      }

      // Success!
      onLoginSuccess();
    } catch (err) {
      console.error('Login error:', err);
      setError('לא ניתן להתחבר לשרת המאובטח. ודא חיבור לרשת או ל-VPN.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 selection:bg-cyan-500 selection:text-slate-950">
      <div className="w-full max-w-[390px] relative">
        {/* Glow Effects */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl">
          {/* Logo & Shield Icon */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-cyan-500/25">
                <Shield className="w-8 h-8 stroke-[2.2]" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-md">
                <Lock className="w-3.5 h-3.5" />
              </div>
            </div>

            <h1 className="text-xl font-bold text-white tracking-tight m-0">
              קפיטל • כניסה מאובטחת
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-[260px] leading-relaxed">
              האפליקציה מוגנת בהצפנת Master Password וחיבור VPN מוצפן
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                <span>סיסמת מאסטר (Master Password)</span>
                <span className="text-[10px] text-cyan-400/80 font-normal">הצפנת bcrypt</span>
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  dir="ltr"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-slate-800/90 border border-white/10 rounded-2xl pr-10 pl-11 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-left font-mono tracking-wider shadow-inner"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-4 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-3.5 text-slate-400 hover:text-white p-0.5"
                  aria-label="הצג/הסתר סיסמה"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-300 leading-snug">
                  {error}
                  {attemptsLeft !== null && attemptsLeft > 0 && (
                    <div className="text-[11px] font-bold mt-1 text-rose-400">
                      נותרו {attemptsLeft} נסיונות לפני נעילת האבטחה
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !password}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>פתיחת כספת פיננסית</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security details badges */}
          <div className="mt-6 pt-4 border-t border-white/5 space-y-1.5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>הגנת Brute-Force מופעלת (5 נסיונות)</span>
            </div>
            <p className="text-[10px] text-slate-500">
              Session Tokens ב-HTTP-Only Cookie • חיבור מבודד Tailscale VPN
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
