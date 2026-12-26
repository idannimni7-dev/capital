import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticateToken, checkAuthStatus, login, logout } from '../controllers/authController.js';
import {
  getFinanceData,
  updateExpenseCap,
  addTransaction,
  deleteTransaction,
  updateGoal
} from '../controllers/financeController.js';
import { chatAdvisor, createReportNow, listReports } from '../controllers/advisorController.js';
import {
  listBankAccounts,
  addBankAccount,
  deleteBankAccount,
  triggerSyncNow
} from '../controllers/bankSyncController.js';
import {
  listWebhookKeys,
  createWebhookKey,
  deleteWebhookKey,
  handleInstantChargeWebhook
} from '../controllers/webhookController.js';

export const apiRouter = Router();

// Brute-force rate limiter for login (5 attempts per 15 mins)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'נעילת אבטחה: בוצעו יותר מדי נסיונות התחברות כושלים. נסה שוב בעוד 15 דקות.'
  }
});

// Dedicated rate limiter for webhook endpoint (up to 120 charges per min)
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'חרגת ממגבלת הבקשות ל-Webhook'
  }
});

// Auth Routes
apiRouter.get('/auth/status', checkAuthStatus);
apiRouter.post('/auth/login', loginLimiter, login);
apiRouter.post('/auth/logout', logout);

// Finance Routes (Protected by Master Password JWT)
apiRouter.get('/finance/data', authenticateToken, getFinanceData);
apiRouter.put('/finance/cap', authenticateToken, updateExpenseCap);
apiRouter.post('/transactions', authenticateToken, addTransaction);
apiRouter.delete('/transactions/:id', authenticateToken, deleteTransaction);
apiRouter.put('/goals/:id', authenticateToken, updateGoal);

// AI Advisor & Google Gemini Routes (Strict Privacy Anonymized)
apiRouter.post('/advisor/chat', authenticateToken, chatAdvisor);
apiRouter.post('/advisor/report/now', authenticateToken, createReportNow);
apiRouter.get('/advisor/reports', authenticateToken, listReports);

// Automated Israeli Bank & Credit Card Scraper Routes
apiRouter.get('/bank/accounts', authenticateToken, listBankAccounts);
apiRouter.post('/bank/accounts', authenticateToken, addBankAccount);
apiRouter.delete('/bank/accounts/:id', authenticateToken, deleteBankAccount);
apiRouter.post('/bank/sync', authenticateToken, triggerSyncNow);

// Instant Charge Webhook Management & Receiver
apiRouter.get('/webhooks/keys', authenticateToken, listWebhookKeys);
apiRouter.post('/webhooks/keys', authenticateToken, createWebhookKey);
apiRouter.delete('/webhooks/keys/:id', authenticateToken, deleteWebhookKey);

// Publicly reachable webhook receiver (strictly authenticated via X-Webhook-Key header)
apiRouter.post('/transactions/webhook', webhookLimiter, handleInstantChargeWebhook);
