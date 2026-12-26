import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  FileText,
  Lock
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { ChatMessage } from '../types';
import { formatCurrency } from './IconHelper';
import { apiService } from '../services/apiService';

export const AdvisorTab: React.FC = () => {
  const {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    dailySafeSpend,
    monthlyExpenseCap,
    setActiveTab
  } = useFinance();

  const [inputMessage, setInputMessage] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'ai',
      text: `שלום! אני העוזר הפיננסי האישי שלך 🤖 (מופעל בחיבור Google Gemini מאובטח).

אני מנתח את ההכנסות וההוצאות שלך בזמן אמת תוך **אנונימיזציה מחמירה** (ללא שמות או מזהים אישיים).

נתוני התקציב שלך:
• יתרה כוללת: ${formatCurrency(totalBalance)}
• הכנסות החודש: ${formatCurrency(monthlyIncome)}
• הוצאות חודשיות: ${formatCurrency(monthlyExpenses)} מתוך תקרה של ${formatCurrency(monthlyExpenseCap)}
• תקציב יומי מומלץ: ₪${dailySafeSpend} ליום

איך אוכל לעזור לך לייעל את התקציב או להפיק דוח פיננסי מעמיק?`,
      timestamp: 'עכשיו',
      suggestions: [
        'איפה נזילות הכסף הכי גדולות שלי?',
        'כמה מותר לי להוציא היום?',
        'איך לקצר את הזמן ליעדי החיסכון?',
        'האם אני עומד בתקרת ההוצאות?'
      ]
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: 'עכשיו'
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const reply = await apiService.askAdvisor(text.trim());
      const aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: reply,
        timestamp: 'עכשיו',
        suggestions: [
          'כמה נשאר לי להוציא היום?',
          'הפק דוח פיננסי מלא עכשיו',
          'מעבר למסך יעדים'
        ]
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('Advisor error:', err);
      const errorMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: 'לא ניתן היה לקבל תשובה משרת היועץ כעת. ודא חיבור תקין לשרת או ל-VPN.',
        timestamp: 'עכשיו'
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleGenerateReportNow = async () => {
    if (isGeneratingReport || isTyping) return;
    setIsGeneratingReport(true);

    const userPromptMsg: ChatMessage = {
      id: `msg-rep-${Date.now()}`,
      sender: 'user',
      text: '📄 הפק דוח פיננסי מקיף עכשיו (הכנסות, הוצאות, תקציב בטוח ויעדים)',
      timestamp: 'עכשיו'
    };
    setMessages(prev => [...prev, userPromptMsg]);
    setIsTyping(true);

    try {
      const report = await apiService.generateReportNow('manual');
      const aiRepMsg: ChatMessage = {
        id: `msg-rep-ai-${Date.now() + 1}`,
        sender: 'ai',
        text: report.content,
        timestamp: 'עכשיו',
        suggestions: ['כמה מותר לי להוציא היום?', 'עבור לדשבורד']
      };
      setMessages(prev => [...prev, aiRepMsg]);
    } catch (err) {
      console.error('Generate report error:', err);
      const errorRepMsg: ChatMessage = {
        id: `msg-rep-err-${Date.now() + 1}`,
        sender: 'ai',
        text: 'שגיאה בהפקת הדוח הפיננסי. נסה שוב בעוד מספר רגעים.',
        timestamp: 'עכשיו'
      };
      setMessages(prev => [...prev, errorRepMsg]);
    } finally {
      setIsGeneratingReport(false);
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-145px)] pb-20 animate-in fade-in duration-300">
      {/* Top Banner with Strict Privacy & Report Button */}
      <div className="mb-2 p-2.5 rounded-2xl bg-slate-900/90 border border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-white flex items-center gap-1">
              <span>Google Gemini AI • פרטיות מחמירה</span>
            </div>
            <div className="text-[10px] text-slate-400">נתונים אנונימיים בלבד (ללא פרטים מזהים)</div>
          </div>
        </div>

        <button
          onClick={handleGenerateReportNow}
          disabled={isGeneratingReport || isTyping}
          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-500/30 text-cyan-300 hover:text-white text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {isGeneratingReport ? (
            <div className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
          )}
          <span>הפק דוח עכשיו</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 pl-1 pb-2">
        {messages.map(msg => {
          const isAi = msg.sender === 'ai';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}
            >
              {isAi && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-cyan-500/20">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className="max-w-[85%]">
                <div
                  className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-md ${
                    isAi
                      ? 'bg-slate-900 border border-white/10 text-slate-100 rounded-tr-none'
                      : 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-medium rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Quick suggestions if attached to AI response */}
                {isAi && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {msg.suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (sug.includes('דשבורד')) {
                            setActiveTab('dashboard');
                          } else if (sug.includes('יעדים')) {
                            setActiveTab('goals');
                          } else if (sug.includes('דוח')) {
                            handleGenerateReportNow();
                          } else {
                            handleSendMessage(sug);
                          }
                        }}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-slate-750 text-cyan-300 hover:text-white border border-white/10 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>{sug}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!isAi && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-2">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1 bg-slate-900/80 px-3 py-2 rounded-xl border border-white/5">
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input box */}
      <div className="pt-2">
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            placeholder="שאל את הבוט הפיננסי (לדוגמה: איפה נזילות הכסף שלי?)..."
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            className="w-full bg-slate-900/95 border border-white/10 rounded-2xl pr-4 pl-12 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-right shadow-xl"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isTyping}
            className="absolute left-2 w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Send className="w-4 h-4 -rotate-90" />
          </button>
        </form>
      </div>
    </div>
  );
};
