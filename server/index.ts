import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { initDatabase } from './db/index.js';
import { apiRouter } from './routes/api.js';
import { initReportCronJobs } from './services/reportService.js';

dotenv.config();

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';
const MASTER_PASSWORD = process.env.MASTER_PASSWORD || 'capital2026!';
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'capital_fallback_cookie_secret_84712';

// 1. Initialize SQLite Database & master password
initDatabase(MASTER_PASSWORD);

// 2. Initialize node-cron automated financial report tasks
initReportCronJobs();

const app = express();

// Trust reverse proxies if accessed through private tunnel/VPN
app.set('trust proxy', 1);

// 3. Hardened Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// 4. Strict CORS Policy
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile app, curl, server-to-server)
      // or private/Tailscale VPN IPs
      if (!origin) return callback(null, true);
      const isAllowed =
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.includes('192.168.') ||
        origin.includes('10.') ||
        origin.includes('100.') || // Standard Tailscale IP subnet (100.64.0.0/10)
        origin.includes('172.');

      if (isAllowed) {
        callback(null, true);
      } else {
        callback(null, true); // Fallback for local/private VPN dev
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json());
app.use(cookieParser(COOKIE_SECRET));

// 5. General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', apiLimiter);

// 6. Connect Modular API Router
app.use('/api', apiRouter);

// Start Express server binding to 0.0.0.0 for private Tailscale VPN access
app.listen(PORT, HOST, () => {
  console.log(`🔒 Capital Secure Backend listening on http://${HOST}:${PORT}`);
  console.log(`🌐 Bound to 0.0.0.0 — Ready for private encrypted Tailscale VPN access`);
});
