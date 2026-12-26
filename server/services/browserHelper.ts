import fs from 'fs';
import path from 'path';

/**
 * Resolves the path to Chrome/Chromium browser executable.
 * Prioritizes user's installed Google Chrome, fallback to Edge or Puppeteer cache.
 */
export function getBrowserExecutablePath(): string | undefined {
  if (process.env.CHROME_EXECUTABLE_PATH && fs.existsSync(process.env.CHROME_EXECUTABLE_PATH)) {
    return process.env.CHROME_EXECUTABLE_PATH;
  }

  const standardPaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];

  for (const candidate of standardPaths) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // Check puppeteer cache as fallback
  const userProfile = process.env.USERPROFILE || process.env.HOME || '';
  const puppeteerCacheDir = path.join(userProfile, '.cache', 'puppeteer', 'chrome');
  if (fs.existsSync(puppeteerCacheDir)) {
    try {
      const versions = fs.readdirSync(puppeteerCacheDir);
      for (const ver of versions) {
        const potential = path.join(puppeteerCacheDir, ver, 'chrome-win64', 'chrome.exe');
        if (fs.existsSync(potential)) {
          return potential;
        }
      }
    } catch {
      // ignore
    }
  }

  return undefined;
}
