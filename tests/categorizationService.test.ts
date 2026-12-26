import { describe, it, expect } from 'vitest';
import { categorizeTransaction } from '../server/services/categorizationService.js';

describe('categorizeTransaction', () => {
  it('treats any positive amount as income', () => {
    expect(categorizeTransaction('העברה כלשהי', 500).category).toBe('הכנסה');
    expect(categorizeTransaction('משהו לא מוכר', 0.01).category).toBe('הכנסה');
  });

  it('recognizes Israeli supermarkets as food', () => {
    expect(categorizeTransaction('שופרסל דיל סניף מרכז', -180).category).toBe('אוכל וקפה');
    expect(categorizeTransaction('רמי לוי שיווק השקמה', -95).category).toBe('אוכל וקפה');
  });

  it('recognizes coffee shops in Hebrew and English', () => {
    expect(categorizeTransaction('ארומה אספרסו בר', -42).category).toBe('אוכל וקפה');
    expect(categorizeTransaction('AROMA espresso bar', -38).category).toBe('אוכל וקפה');
  });

  it('recognizes clothing retailers', () => {
    expect(categorizeTransaction('זארה קניון עזריאלי', -349.9).category).toBe('ביגוד');
    expect(categorizeTransaction('H&M Store', -120).category).toBe('ביגוד');
  });

  it('recognizes transport and fuel', () => {
    expect(categorizeTransaction('רכבת ישראל', -32.5).category).toBe('תחבורה');
    expect(categorizeTransaction('פנגו חניה', -24).category).toBe('תחבורה');
    expect(categorizeTransaction('סונול דלק', -250).category).toBe('תחבורה');
  });

  it('recognizes utility bills', () => {
    expect(categorizeTransaction('חברת חשמל לישראל', -410).category).toBe('חשבונות');
    expect(categorizeTransaction('ארנונה עיריית תל אביב', -680).category).toBe('חשבונות');
  });

  it('recognizes shopping and leisure', () => {
    expect(categorizeTransaction('סופר-פארם', -125).category).toBe('קניות ובילוי');
    expect(categorizeTransaction('איקאה', -890).category).toBe('קניות ובילוי');
  });

  it('is case-insensitive for latin keywords', () => {
    expect(categorizeTransaction('ZARA', -100).category).toBe('ביגוד');
    expect(categorizeTransaction('zara', -100).category).toBe('ביגוד');
  });

  it('falls back to shopping for unknown merchants', () => {
    expect(categorizeTransaction('עסק לא מזוהה בע״מ', -77).category).toBe('קניות ובילוי');
  });

  it('returns an icon for every category', () => {
    const samples = ['שופרסל', 'זארה', 'רכבת ישראל', 'חברת חשמל', 'סופר-פארם', 'לא מזוהה'];
    for (const title of samples) {
      expect(categorizeTransaction(title, -50).icon).toBeTruthy();
    }
  });
});
