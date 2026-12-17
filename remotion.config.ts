import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config } from '@remotion/cli/config';

// Shared dependency directories may be read-only in isolated worktrees.
Config.setCachingEnabled(false);
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);

function findChromiumInPuppeteerCache(cacheRoot: string): string | null {
  if (!fs.existsSync(cacheRoot)) return null;
  const subdirs = ['chrome-headless-shell', 'chrome'];
  for (const sub of subdirs) {
    const dir = path.join(cacheRoot, sub);
    if (!fs.existsSync(dir)) continue;
    const versions = fs.readdirSync(dir).sort().reverse();
    for (const ver of versions) {
      const verDir = path.join(dir, ver);
      const candidates = [
        path.join(verDir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
        path.join(verDir, 'chrome-linux64', 'chrome'),
        path.join(verDir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
        path.join(verDir, 'chrome-headless-shell-mac-x64', 'chrome-headless-shell'),
        path.join(verDir, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(verDir, 'chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  return null;
}

const detectLocalBrowser = (): string | null => {
  if (process.env.REMOTION_BROWSER_EXECUTABLE && fs.existsSync(process.env.REMOTION_BROWSER_EXECUTABLE)) {
    return process.env.REMOTION_BROWSER_EXECUTABLE;
  }
  const cached = findChromiumInPuppeteerCache(path.join(os.homedir(), '.cache', 'puppeteer'));
  if (cached) return cached;

  const systemCandidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const candidate of systemCandidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
};

const localBrowser = detectLocalBrowser();
if (localBrowser) {
  Config.setBrowserExecutable(localBrowser);
}
