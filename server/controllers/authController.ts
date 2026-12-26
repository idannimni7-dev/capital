import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { db } from '../db/index.js';
import { setInMemoryMasterPassword, clearInMemoryMasterPassword } from '../services/cryptoService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'capital_fallback_secret_jwt_39014';
const IS_PROD = process.env.NODE_ENV === 'production';

export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.capital_session;
  if (!token) {
    return res.status(401).json({ error: 'משתמש לא מחובר' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { authenticated: boolean };
    if (!decoded.authenticated) {
      return res.status(403).json({ error: 'הרשאה אינה תקפה' });
    }
    next();
  } catch {
    res.clearCookie('capital_session');
    return res.status(401).json({ error: 'פג תוקף החיבור, אנא התחבר מחדש' });
  }
}

export function checkAuthStatus(req: Request, res: Response) {
  const token = req.cookies.capital_session;
  if (!token) {
    return res.json({ authenticated: false });
  }

  try {
    jwt.verify(token, JWT_SECRET);
    return res.json({ authenticated: true });
  } catch {
    return res.json({ authenticated: false });
  }
}

export function login(req: Request, res: Response) {
  const { password } = req.body;

  if (!password || typeof password !== 'string') {
    return res.status(400).json({ error: 'יש להזין סיסמת מאסטר' });
  }

  const authRow = db.prepare('SELECT password_hash FROM auth_config WHERE id = 1').get() as { password_hash: string } | undefined;
  if (!authRow) {
    return res.status(500).json({ error: 'שגיאת תצורת אבטחה במערכת' });
  }

  const match = bcrypt.compareSync(password, authRow.password_hash);
  if (!match) {
    return res.status(401).json({ error: 'סיסמת מאסטר שגויה' });
  }

  // Securely set the Master Key in memory (RAM) for AES-256 bank credential decryption
  setInMemoryMasterPassword(password);

  // Issue JWT valid for 30 days
  const token = jwt.sign({ authenticated: true, iat: Math.floor(Date.now() / 1000) }, JWT_SECRET, {
    expiresIn: '30d'
  });

  // Set hardened HTTP-Only Cookie
  res.cookie('capital_session', token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/'
  });

  return res.json({ success: true, message: 'התחברת בהצלחה' });
}

export function logout(req: Request, res: Response) {
  clearInMemoryMasterPassword();
  res.clearCookie('capital_session', { path: '/' });
  return res.json({ success: true, message: 'התנתקת בהצלחה' });
}
