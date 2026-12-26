import { Request, Response } from 'express';
import { askGeminiAdvisor } from '../services/geminiService.js';
import { generateAndSaveReport, getSavedReports } from '../services/reportService.js';

export async function chatAdvisor(req: Request, res: Response) {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'יש להזין הודעה' });
    }

    const reply = await askGeminiAdvisor(message);
    res.json({ reply });
  } catch (err) {
    console.error('Advisor chat error:', err);
    res.status(500).json({ error: 'שגיאה בהפעלת היועץ הפיננסי' });
  }
}

export async function createReportNow(req: Request, res: Response) {
  try {
    const type = req.body?.type === 'weekly' ? 'weekly' : 'manual';
    const report = await generateAndSaveReport(type);
    res.json(report);
  } catch (err) {
    console.error('Generate report error:', err);
    res.status(500).json({ error: 'שגיאה ביצירת דוח פיננסי' });
  }
}

export function listReports(req: Request, res: Response) {
  try {
    const reports = getSavedReports(10);
    res.json(reports);
  } catch (err) {
    console.error('List reports error:', err);
    res.status(500).json({ error: 'שגיאה בטעינת דוחות' });
  }
}
