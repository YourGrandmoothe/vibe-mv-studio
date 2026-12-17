#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const option = (key) => {
  const i = args.indexOf(key);
  return i < 0 ? undefined : args[i + 1];
};
const escape = (text) => String(text).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

function resolveCoverAspect(flag, inputBytes, ext) {
  if (flag !== undefined) {
    const norm = String(flag).trim().toLowerCase();
    if (norm === '9:16' || norm === '9x16' || norm === 'portrait' || norm === 'vertical') {
      return { aspectRatio: '9:16', width: 1080, height: 1920, isPortrait: true };
    }
    if (norm === '16:9' || norm === '16x9' || norm === 'landscape') {
      return { aspectRatio: '16:9', width: 1920, height: 1080, isPortrait: false };
    }
    throw new Error(`Unsupported --aspect "${flag}" (expected 16:9 or 9:16)`);
  }
  if (
    ext === '.png' &&
    inputBytes.length >= 24 &&
    inputBytes.readUInt32BE(0) === 0x89504e47 &&
    inputBytes.readUInt32BE(4) === 0x0d0a1a0a
  ) {
    const w = inputBytes.readUInt32BE(16);
    const h = inputBytes.readUInt32BE(20);
    if (h > w) {
      return { aspectRatio: '9:16', width: 1080, height: 1920, isPortrait: true };
    }
  }
  return { aspectRatio: '16:9', width: 1920, height: 1080, isPortrait: false };
}

function findBrowser() {
  const candidates = [
    process.env.REMOTION_BROWSER_EXECUTABLE,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  const cache = path.join(os.homedir(), '.cache', 'puppeteer');
  for (const kind of ['chrome-headless-shell', 'chrome']) {
    const folder = path.join(cache, kind);
    if (!fs.existsSync(folder)) continue;
    for (const version of fs.readdirSync(folder).sort().reverse()) {
      for (const binary of [
        'chrome-headless-shell-linux64/chrome-headless-shell',
        'chrome-linux64/chrome',
        'chrome-headless-shell-mac-arm64/chrome-headless-shell',
        'chrome-headless-shell-mac-x64/chrome-headless-shell',
        'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      ]) candidates.push(path.join(folder, version, binary));
    }
  }
  const browser = candidates.find((p) => p && fs.existsSync(p));
  if (!browser) throw new Error('Install local Chromium or set REMOTION_BROWSER_EXECUTABLE');
  return browser;
}

let temporary;
try {
  const frame = option('--frame');
  const title = option('--title');
  const output = option('--out');
  const aspectFlag = args.includes('--aspect') ? option('--aspect') ?? '' : undefined;
  if (!frame || !title || !output) throw new Error('Use --frame <keyframe.png> --title <title> [--subtitle <text>] [--aspect 16:9|9:16] --out <cover.png> [--json]');
  if (path.extname(output).toLowerCase() !== '.png') throw new Error('--out must end in .png');
  const input = path.resolve(frame);
  const ext = path.extname(input).toLowerCase();
  const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[ext];
  if (!mime) throw new Error('Keyframe must be PNG, JPEG or WebP');
  const inputBytes = fs.readFileSync(input);
  const { aspectRatio, width, height, isPortrait } = resolveCoverAspect(aspectFlag, inputBytes, ext);
  const data = inputBytes.toString('base64');
  const destination = path.resolve(output);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-cover-'));
  const html = path.join(temporary, 'cover.html');
  const cleanCss = isPortrait
    ? 'top: 68%; bottom: 0; width: 100%; background: linear-gradient(180deg, rgba(0,0,0,0) 0%, #000 22%, #000 100%);'
    : 'top: 84%; bottom: 0; width: 100%; background: #000;';
  const wordsCss = isPortrait
    ? 'inset: 16% 10% 24%;'
    : 'inset: 18% 14%;';
  const h1Css = isPortrait ? 'font-size: 96px;' : 'font-size: 132px;';
  const pCss = isPortrait
    ? 'font-size: 32px; letter-spacing: 4px; margin-top: 28px;'
    : 'font-size: 38px; letter-spacing: 5px; margin-top: 36px;';
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: #000; }
.background { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
.scrim { position: absolute; inset: 0; background: linear-gradient(transparent, rgba(0,0,0,.55)); }
.clean { position: absolute; ${cleanCss} }
.words { position: absolute; ${wordsCss} display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #fff; font-family: sans-serif; text-shadow: 0 6px 24px #000; }
h1 { ${h1Css} line-height: 1.15; margin: 0; overflow-wrap: anywhere; max-width: 100%; }
p { ${pCss} }
</style>
<img class="background" src="data:${mime};base64,${data}">
<div class="scrim"></div><div class="clean"></div>
<div class="words"><h1>${escape(title)}</h1><p>${escape(option('--subtitle') ?? '')}</p></div>`);
  const result = spawnSync(findBrowser(), [
    '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', `--window-size=${width},${height}`,
    '--virtual-time-budget=2000', `--user-data-dir=${path.join(temporary, 'profile')}`,
    `--screenshot=${destination}`, pathToFileURL(html).href,
  ], { encoding: 'utf8', timeout: 30000 });
  if (result.error || result.status !== 0 || !fs.existsSync(destination)) throw new Error(result.error?.message ?? 'Chromium screenshot failed');
  const bytes = fs.readFileSync(destination);
  if (bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height) throw new Error('Unexpected screenshot dimensions');
  console.log(JSON.stringify({ ok: true, output: destination, width, height, aspectRatio }, null, args.includes('--json') ? 0 : 2));
} catch (error) {
  console.log(JSON.stringify({ ok: false, errors: [error.message] }));
  process.exitCode = 1;
} finally {
  if (temporary) fs.rmSync(temporary, { recursive: true, force: true });
}
