#!/usr/bin/env node
/**
 * vibe-mv-studio unified AI-Native CLI (bin/vibe-mv.mjs)
 * Every subcommand supports `--json` for deterministic machine-readable Agent loops.
 *
 * Commands:
 *   vibe-mv doctor [--json]
 *   vibe-mv init <slug> --title "..." [--audio <file>] [--lrc <file>] [--vibe <preset>] [--bpm <num>] [--start <sec>] [--end <sec>] [--duration <sec>] [--json]
 *   vibe-mv align --song <slug> --audio <path> [--lrc <path>] [--start <sec>] [--end <sec>] [--bpm <num>] [--json]
 *   vibe-mv audit --song <slug> [--strict] [--max-scene-sec 7.5] [--json]
 *   vibe-mv preview --song <slug> [--scene <id|index>] [--time <sec>] [--all] [--json]
 *   vibe-mv render --song <slug> [--audio-check] [--concurrency <n>] [--json]
 *   vibe-mv cover --song <slug> --title "..." [--subtitle "..."] [--keyframe <path>] [--accent <hex>] [--secondary <hex>] [--out <path>] [--json]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const VALID_VIBES = ['starlight', 'vinyl-noir', 'daylight-break', 'y2k-signal', 'morning-film', 'pine-ink'];
const DEFAULT_MAX_SCENE_SEC = 7.5;
const TIMELINE_EPSILON = 0.05;
const END_EPSILON = 0.15;

// Generic metadata tokens forbidden inside main MV render code (keep cover info on cover art only)
const FORBIDDEN_RENDER_META_TERMS = [
  'Release Date',
  'Released:',
  'Producer:',
  'Prod by',
  'Prod.',
  'Record Label',
  'Copyright ©',
  '发行日期',
  '发行年份',
  '发行于',
  '所属厂牌',
  '出品方',
  '制作人',
  '歌手：',
  '艺人：',
  '厂牌：',
  '专辑：',
  '收录于',
  '本名：',
  '籍贯：',
  '出生年份',
  '百科',
];

const RELEASE_DATE_PATTERNS = [
  /\b(?:19|20)\d{2}[./-]\d{1,2}[./-]\d{1,2}\b/,
  /\b(?:19|20)\d{2}\s*年\s*(?:发行|发布|上线|出道|出生)/,
];

function emitJson(payload, exitCode = 0) {
  process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
  process.exit(exitCode);
}

function fail(message, opts = {}) {
  const { json = false, code = 'CLI_ERROR', fixHint = '' } = opts;
  if (json) {
    emitJson({ ok: false, error: { code, message, fixHint } }, 1);
  }
  console.error(`❌ ${message}`);
  if (fixHint) console.error(`   Hint: ${fixHint}`);
  process.exit(1);
}

function parseFlags(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (a === '-h') {
      flags.help = true;
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function toPascalCase(slug) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

function toCamelCase(slug) {
  const p = toPascalCase(slug);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

function findRemotionBinary(name) {
  const remotionDir = path.join(REPO_ROOT, 'node_modules', '@remotion');
  if (fs.existsSync(remotionDir)) {
    const entries = fs.readdirSync(remotionDir);
    for (const entry of entries) {
      if (entry.startsWith('compositor-')) {
        const candidate = path.join(remotionDir, entry, name);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  const which = spawnSync('which', [name], { encoding: 'utf-8' });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();
  return null;
}

function findChromium() {
  if (process.env.REMOTION_BROWSER_EXECUTABLE && fs.existsSync(process.env.REMOTION_BROWSER_EXECUTABLE)) {
    return process.env.REMOTION_BROWSER_EXECUTABLE;
  }
  const cacheRoot = path.join(os.homedir(), '.cache', 'puppeteer');
  if (fs.existsSync(cacheRoot)) {
    for (const sub of ['chrome-headless-shell', 'chrome']) {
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
  }
  for (const c of [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ]) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function findPython3() {
  const res = spawnSync('python3', ['--version'], { encoding: 'utf-8' });
  if (res.status === 0) {
    return { available: true, version: (res.stdout || res.stderr).trim() };
  }
  return { available: false, version: null };
}

function runRemotion(args, quiet = false) {
  const bin = path.join(REPO_ROOT, 'node_modules', '.bin', 'remotion');
  if (!fs.existsSync(bin)) {
    throw new Error('Remotion CLI not installed. Run `npm install` first.');
  }
  const res = spawnSync(bin, args, {
    cwd: REPO_ROOT,
    stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf-8',
    env: { ...process.env },
  });
  if (res.status !== 0) {
    const detail = quiet ? `\n${res.stderr || res.stdout || ''}`.trim() : '';
    throw new Error(`remotion ${args[0]} failed (exit ${res.status})${detail ? `: ${detail}` : ''}`);
  }
}

/* ============================================================================
 * Storyboard lightweight TS parser (zero TS compiler dependency)
 * ========================================================================== */

function stripCommentsPreserveLines(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let state = 'code';

  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'lineComment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'blockComment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        state = ch === "'" ? 'single' : ch === '"' ? 'double' : 'template';
        out += ch;
        i += 1;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }

    if (state === 'lineComment') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      } else {
        out += ' ';
      }
      i += 1;
      continue;
    }

    if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += '  ';
        i += 2;
      } else {
        out += ch === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }

    const quote = state === 'single' ? "'" : state === 'double' ? '"' : '`';
    if (ch === '\\' && i + 1 < n) {
      out += ch + next;
      i += 2;
      continue;
    }
    if (ch === quote) state = 'code';
    out += ch;
    i += 1;
  }
  return out;
}

function stripTypeAssertionsOutsideStrings(expr) {
  let out = '';
  let i = 0;
  const n = expr.length;
  let quote = null;

  while (i < n) {
    const ch = expr[i];
    if (quote) {
      if (ch === '\\' && i + 1 < n) {
        out += ch + expr[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (expr.slice(i).startsWith(' as ')) {
      const m = expr.slice(i).match(/^ as\s+[A-Za-z0-9_$.]+(?:\[\])*/);
      if (m) {
        i += m[0].length;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return out;
}

function loadStoryboard(songSlug) {
  const songDir = path.join(REPO_ROOT, 'songs', songSlug);
  const storyboardPath = path.join(songDir, 'storyboard.ts');
  const lyricsPath = path.join(songDir, 'lyrics.json');

  if (!fs.existsSync(songDir)) throw new Error(`Song directory not found: songs/${songSlug}`);
  if (!fs.existsSync(storyboardPath)) throw new Error(`Missing storyboard.ts: songs/${songSlug}/storyboard.ts`);

  let lyricsData = [];
  if (fs.existsSync(lyricsPath)) {
    lyricsData = JSON.parse(fs.readFileSync(lyricsPath, 'utf-8'));
  }

  const raw = fs.readFileSync(storyboardPath, 'utf-8');
  const code = stripCommentsPreserveLines(raw);
  const exportRegex = /export\s+const\s+[A-Za-z0-9_$]+(?:\s*:\s*[^=]+)?\s*=\s*\{/m;
  const match = exportRegex.exec(code);
  if (!match) {
    throw new Error(`Could not find exported StoryboardSpec object literal in ${storyboardPath}`);
  }

  const braceStart = match.index + match[0].length - 1;
  let depth = 0;
  let quote = null;
  let braceEnd = -1;
  for (let i = braceStart; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      if (ch === '\\' && i + 1 < code.length) {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        braceEnd = i;
        break;
      }
    }
  }
  if (braceEnd === -1) throw new Error(`Unclosed object literal in ${storyboardPath}`);

  const jsExpr = stripTypeAssertionsOutsideStrings(code.slice(braceStart, braceEnd + 1));
  const sandbox = { lyricsData, Number, Math };
  const storyboard = vm.runInNewContext(`(${jsExpr})`, sandbox, { filename: storyboardPath, timeout: 1000 });
  return { songDir, storyboardPath, lyricsPath, storyboard, lyricsData };
}

/* ============================================================================
 * Command: doctor
 * ========================================================================== */

function cmdDoctor(flags) {
  const json = Boolean(flags.json);
  const nodeVersion = process.versions.node;
  const [major, minor] = nodeVersion.split('.').map(Number);
  const nodeOk = major > 18 || (major === 18 && minor >= 18);

  const remotionBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'remotion');
  const remotionOk = fs.existsSync(remotionBin);
  const ffmpegPath = findRemotionBinary('ffmpeg');
  const ffprobePath = findRemotionBinary('ffprobe');
  const chromiumPath = findChromium();
  const python = findPython3();

  const hints = [];
  if (!nodeOk) hints.push('Upgrade Node.js to >= 18.18.0.');
  if (!remotionOk) hints.push('Run `npm install` to install Remotion & bundled ffmpeg/ffprobe.');
  if (!ffmpegPath) hints.push('Install dependencies (`npm install`) so Remotion provides bundled ffmpeg.');
  if (!chromiumPath) hints.push('Run `npx remotion browser ensure` or install Chromium/Chrome for headless rendering.');
  if (!python.available) hints.push('Install Python 3 (optional, required for `vibe-mv align` and `gen_demo_beat.py`).');

  const ok = nodeOk && remotionOk && Boolean(ffmpegPath) && Boolean(ffprobePath) && Boolean(chromiumPath);
  const report = {
    ok,
    node: { ok: nodeOk, version: nodeVersion },
    remotion: { ok: remotionOk, path: remotionOk ? remotionBin : null },
    ffmpeg: { ok: Boolean(ffmpegPath), path: ffmpegPath },
    ffprobe: { ok: Boolean(ffprobePath), path: ffprobePath },
    chromium: { ok: Boolean(chromiumPath), path: chromiumPath },
    python3: python,
    hints,
  };

  if (json) emitJson(report, ok ? 0 : 1);

  console.log('\n🩺 vibe-mv doctor');
  console.log(`  Node.js   : ${nodeOk ? '✅' : '❌'} v${nodeVersion}`);
  console.log(`  Remotion  : ${remotionOk ? '✅' : '❌'} ${remotionOk ? 'installed' : 'missing (run npm install)'}`);
  console.log(`  ffmpeg    : ${ffmpegPath ? '✅' : '❌'} ${ffmpegPath || 'not found'}`);
  console.log(`  ffprobe   : ${ffprobePath ? '✅' : '❌'} ${ffprobePath || 'not found'}`);
  console.log(`  Chromium  : ${chromiumPath ? '✅' : '❌'} ${chromiumPath || 'not found'}`);
  console.log(`  Python 3  : ${python.available ? '✅' : '⚠️'} ${python.version || 'optional (not installed)'}`);
  if (hints.length > 0) {
    console.log('\nNext actions:');
    for (const h of hints) console.log(`  - ${h}`);
  }
  console.log('');
  process.exit(ok ? 0 : 1);
}

/* ============================================================================
 * Command: align
 * ========================================================================== */

function runAlignPython({ song, audio, lrc, start, end, bpm }) {
  const script = path.join(REPO_ROOT, 'scripts', 'align_audio.py');
  const args = [script, '--song', song, '--audio', audio, '--bpm', String(bpm), '--json'];
  if (lrc) args.push('--lrc', lrc);
  if (start !== undefined && start !== null && start !== '') args.push('--start', String(start));
  if (end !== undefined && end !== null && end !== '') args.push('--end', String(end));

  const res = spawnSync('python3', args, { cwd: REPO_ROOT, encoding: 'utf-8' });
  if (res.status !== 0) {
    throw new Error((res.stderr || res.stdout || `align_audio.py exited ${res.status}`).trim());
  }
  return JSON.parse(res.stdout.trim());
}

function cmdAlign(flags) {
  const json = Boolean(flags.json);
  const song = flags.song;
  const audio = flags.audio;
  if (!song || !audio) {
    fail('`vibe-mv align` requires --song <slug> and --audio <local_path>.', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv align --song my_song --audio ./track.mp3 --lrc ./track.lrc --bpm 110',
    });
  }

  try {
    const result = runAlignPython({
      song,
      audio,
      lrc: flags.lrc,
      start: flags.start,
      end: flags.end,
      bpm: Number(flags.bpm) || 110,
    });
    if (json) emitJson(result, 0);
    console.log(`\n🎵 Aligned audio for "${song}"`);
    console.log(`  Duration : ${result.durationSec}s @ ${result.bpm} BPM`);
    console.log(`  Audio    : ${result.audioFile}`);
    console.log(`  Beats    : ${result.beatsPath} (${result.kicksCount} kicks, ${result.snaresCount} snares)`);
    if (result.lyricsPath) console.log(`  Lyrics   : ${result.lyricsPath} (${result.lyricsCount} lines)`);
    console.log('');
  } catch (err) {
    fail(err.message, { json, code: 'ALIGN_FAILED' });
  }
}

/* ============================================================================
 * Command: init
 * ========================================================================== */

function registerSongIdempotent(slug) {
  const registryPath = path.join(REPO_ROOT, 'songs', 'registry.ts');
  const exportName = `${toCamelCase(slug)}Song`;
  const importLine = `import { ${exportName} } from './${slug}';`;

  if (!fs.existsSync(registryPath)) {
    const content = `import type { SongConfig } from '../src/engine/types';\n${importLine}\n\nexport const SONGS: readonly SongConfig[] = [\n  ${exportName},\n];\n\nexport function getSongBySlug(slug: string): SongConfig | undefined {\n  return SONGS.find((s) => s.slug === slug);\n}\n`;
    fs.writeFileSync(registryPath, content, 'utf-8');
    return true;
  }

  let src = fs.readFileSync(registryPath, 'utf-8');
  let changed = false;

  if (!src.includes(importLine)) {
    const importMatches = [...src.matchAll(/^import\s+.*?;$/gm)];
    if (importMatches.length > 0) {
      const last = importMatches[importMatches.length - 1];
      const insertAt = last.index + last[0].length;
      src = src.slice(0, insertAt) + '\n' + importLine + src.slice(insertAt);
    } else {
      src = importLine + '\n' + src;
    }
    changed = true;
  }

  const arrayRegex = /(export\s+const\s+SONGS(?:\s*:\s*[^=]+)?\s*=\s*\[)([\s\S]*?)(\];)/m;
  const arrMatch = src.match(arrayRegex);
  if (arrMatch) {
    const body = arrMatch[2];
    const tokenRegex = new RegExp(`\\b${exportName}\\b`);
    if (!tokenRegex.test(body)) {
      const trimmed = body.trimEnd();
      const needsComma = trimmed.length > 0 && !trimmed.endsWith(',');
      const updatedBody = `${trimmed}${needsComma ? ',' : ''}\n  ${exportName},\n`;
      src = src.replace(arrayRegex, `$1${updatedBody}$3`);
      changed = true;
    }
  }

  if (changed) fs.writeFileSync(registryPath, src, 'utf-8');
  return changed;
}

function buildStarterBeats(bpm, duration) {
  const beatSec = 60 / bpm;
  const kicks = [];
  const snares = [];
  for (let bar = 0; bar * 4 * beatSec < duration; bar++) {
    const start = bar * 4 * beatSec;
    for (const k of [0, 2, 2.5]) {
      const t = Number((start + k * beatSec).toFixed(4));
      if (t < duration) kicks.push(t);
    }
    for (const s of [1, 3]) {
      const t = Number((start + s * beatSec).toFixed(4));
      if (t < duration) snares.push(t);
    }
  }
  return {
    bpm,
    durationSec: duration,
    source: 'vibe-mv init starter beat grid',
    kicks,
    snares,
    climaxRanges: [
      { startSec: Number((duration * 0.55).toFixed(2)), endSec: Number((duration * 0.85).toFixed(2)), intensity: 0.95 },
    ],
    impacts: [{ timeSec: Number((duration * 0.55).toFixed(2)), kind: 'heavy_drop', intensity: 1.0 }],
  };
}

function cmdInit(positional, flags) {
  const json = Boolean(flags.json);
  const slug = positional[0] || flags.song;
  const title = flags.title;
  const vibe = flags.vibe || 'starlight';
  const bpm = Number(flags.bpm) || 110;
  let duration = Number(flags.duration) || 24;

  if (!slug || !title) {
    fail('`vibe-mv init` requires <slug> and --title "<Song Title>".', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv init midnight_echo --title "Midnight Echo" --vibe starlight --bpm 110',
    });
  }
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
    fail(`Invalid slug "${slug}": use lowercase letters, digits, hyphens, or underscores.`, {
      json,
      code: 'INVALID_SLUG',
    });
  }
  if (!VALID_VIBES.includes(vibe)) {
    fail(`Unknown --vibe "${vibe}". Valid presets: ${VALID_VIBES.join(', ')}`, {
      json,
      code: 'INVALID_VIBE',
    });
  }

  const songDir = path.join(REPO_ROOT, 'songs', slug);
  if (fs.existsSync(songDir)) {
    fail(`Song directory already exists: songs/${slug}`, {
      json,
      code: 'SONG_EXISTS',
      fixHint: 'Choose a different slug or remove the existing directory first.',
    });
  }

  fs.mkdirSync(path.join(songDir, 'scenes'), { recursive: true });
  fs.mkdirSync(path.join(songDir, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(songDir, 'renders', 'keyframes'), { recursive: true });

  let audioFile = '';
  let audioImported = false;
  let alignInfo = null;

  if (flags.audio) {
    try {
      alignInfo = runAlignPython({
        song: slug,
        audio: flags.audio,
        lrc: flags.lrc,
        start: flags.start,
        end: flags.end,
        bpm,
      });
      duration = Number(alignInfo.durationSec) || duration;
      audioFile = alignInfo.audioFile;
      audioImported = true;
    } catch (err) {
      fs.rmSync(songDir, { recursive: true, force: true });
      fail(`Audio import failed: ${err.message}`, { json, code: 'ALIGN_FAILED' });
    }
  } else {
    fs.writeFileSync(
      path.join(songDir, 'beats.json'),
      JSON.stringify(buildStarterBeats(bpm, duration), null, 2) + '\n',
      'utf-8',
    );
  }

  const lyricsPath = path.join(songDir, 'lyrics.json');
  if (!fs.existsSync(lyricsPath)) {
    const starterLyrics = [
      { startSec: 0.4, endSec: Number(Math.min(duration - 0.5, 4.2).toFixed(2)), text: `${title} — opening line`, highlight: title, emphasis: 'normal' },
    ];
    fs.writeFileSync(lyricsPath, JSON.stringify(starterLyrics, null, 2) + '\n', 'utf-8');
  }

  const pascal = toPascalCase(slug);
  const compositionId = `${pascal}MV`;
  const constPrefix = slug.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const exportName = `${toCamelCase(slug)}Song`;

  // Split duration into balanced scenes <= 6.5s each
  const sceneCount = Math.max(4, Math.ceil(duration / 5.5));
  const segDur = duration / sceneCount;
  const scenes = [];
  const keyframes = [];
  for (let i = 0; i < sceneCount; i++) {
    const sStart = Number((i * segDur).toFixed(2));
    const sEnd = i === sceneCount - 1 ? Number(duration.toFixed(2)) : Number(((i + 1) * segDur).toFixed(2));
    const kfSec = Number(((sStart + sEnd) * 0.55).toFixed(2));
    const num = String(i + 1).padStart(2, '0');
    const id = `scene${num}_beat`;
    scenes.push(`    {
      id: '${id}',
      index: ${i + 1},
      title: 'Scene ${i + 1}',
      startSec: ${sStart},
      endSec: ${sEnd},
      styleTag: 'CORE MOTIF BEAT ${i + 1}',
      mood: '${i === sceneCount - 2 ? 'climax' : i === sceneCount - 1 ? 'dreamy' : 'cold'}',
      transition: '${i === sceneCount - 2 ? 'flash' : 'smooth'}',
      lyricAnchor: 'TODO: paste exact lyric line(s) for scene ${i + 1}',
      concreteAction: 'TODO: describe 1 hero subject + 1 concrete action advancing coreMotif',
      visualCheck: 'TODO: mute subtitles — what does a viewer recognize in 1 second?',
      palette: ['#050816', '#38BDF8', '#F472B6'],
      keyframeSec: ${kfSec},
    }`);
    keyframes.push(`    { filename: '${num}_${id}.png', timeSec: ${kfSec}, label: 'Scene ${i + 1}' }`);
  }

  const storyboardSrc = `import type { LyricLine, StoryboardSpec } from '../../src/engine/types';
import lyricsData from './lyrics.json';

/**
 * ${title} — Storyboard Skeleton (5 Director Quality Gates)
 * Read docs/QUALITY_GATES.md and run \`vibe-mv audit --song ${slug} --strict --json\`
 * until ok: true before rendering.
 */
export const ${constPrefix}_STORYBOARD: StoryboardSpec = {
  slug: '${slug}',
  compositionId: '${compositionId}',
  title: '${title.replace(/'/g, "\\'")}',
  coreMotif: 'TODO: define one unifying visual motif evolving across every scene',
  vibePreset: '${vibe}',
  bpm: ${bpm},
  fps: 60,
  width: 1920,
  height: 1080,
  durationSec: ${Number(duration.toFixed(2))},
  audioFile: '${audioFile}',
  scenes: [
${scenes.join(',\n')}
  ],
  lyrics: lyricsData as LyricLine[],
  keyframes: [
${keyframes.join(',\n')}
  ],
};
`;
  fs.writeFileSync(path.join(songDir, 'storyboard.ts'), storyboardSrc, 'utf-8');

  const sceneSrc = `import React from 'react';
import { PixelCanvas } from '../../../src/engine/PixelCanvas';
import type { SceneRenderProps } from '../../../src/engine/types';
import { drawDestinyThread, drawPortraitSilhouette, drawStarfieldAurora } from '../../../src/primitives';

export function render${pascal}Scene(_sceneId: string, props: SceneRenderProps): React.ReactNode {
  return (
    <div style={{ position: 'relative', width: 1920, height: 1080 }}>
      <PixelCanvas
        deps={[props.timeSec, props.beat.kickPulse]}
        draw={(pb) => {
          drawStarfieldAurora(pb, { timeSec: props.timeSec });
          drawDestinyThread(pb, {
            x0: 24,
            y0: 112,
            x1: 296,
            y1: 58,
            timeSec: props.timeSec,
            beatPulse: props.beat.kickPulse,
          });
          drawPortraitSilhouette(pb, {
            cx: 160,
            baseY: 162,
            scale: 1.05,
            facing: 'back',
            timeSec: props.timeSec,
          });
        }}
      />
    </div>
  );
}
`;
  fs.writeFileSync(path.join(songDir, 'scenes', 'index.tsx'), sceneSrc, 'utf-8');

  const indexSrc = `import type { BeatGrid, LyricLine, SongConfig } from '../../src/engine/types';
import beatsData from './beats.json';
import lyricsData from './lyrics.json';
import { render${pascal}Scene } from './scenes';
import { ${constPrefix}_STORYBOARD } from './storyboard';

export const ${exportName}: SongConfig = {
  slug: ${constPrefix}_STORYBOARD.slug,
  compositionId: ${constPrefix}_STORYBOARD.compositionId,
  storyboard: ${constPrefix}_STORYBOARD,
  beats: beatsData as BeatGrid,
  lyrics: lyricsData as LyricLine[],
  renderScene: render${pascal}Scene,
};
`;
  fs.writeFileSync(path.join(songDir, 'index.ts'), indexSrc, 'utf-8');

  const registered = registerSongIdempotent(slug);
  const result = {
    ok: true,
    slug,
    compositionId,
    title,
    vibePreset: vibe,
    bpm,
    durationSec: Number(duration.toFixed(2)),
    audioImported,
    audioFile,
    registered,
    songDir,
    files: [
      `songs/${slug}/storyboard.ts`,
      `songs/${slug}/scenes/index.tsx`,
      `songs/${slug}/index.ts`,
      `songs/${slug}/beats.json`,
      `songs/${slug}/lyrics.json`,
    ],
    nextSteps: [
      `Fill coreMotif + per-scene lyricAnchor/concreteAction/visualCheck in songs/${slug}/storyboard.ts`,
      `Run: vibe-mv audit --song ${slug} --strict --json`,
      `Implement scenes using src/primitives/ and inspect via: vibe-mv preview --song ${slug} --all --json`,
      `Render 1080p60 MP4: vibe-mv render --song ${slug} --audio-check --json`,
    ],
  };

  if (json) emitJson(result, 0);

  console.log(`\n✨ Initialized song "${title}" -> songs/${slug}/ (${compositionId}, vibe=${vibe})`);
  console.log(`  Registry : ${registered ? 'registered in songs/registry.ts' : 'already registered'}`);
  if (audioImported) console.log(`  Audio    : imported -> ${audioFile} (${result.durationSec}s)`);
  console.log('\nNext steps:');
  for (const step of result.nextSteps) console.log(`  - ${step}`);
  console.log('');
}

/* ============================================================================
 * Command: audit (v2 Five Quality Gates)
 * ========================================================================== */

function isMeaningfullyFilled(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length < 4) return false;
  if (/^(?:TODO|TBD|FIXME|待定|待填|占位)/i.test(trimmed)) return false;
  if (/TODO\s*[:：]/i.test(trimmed)) return false;
  return true;
}

function collectRenderCodeFiles(dirPath, rootSongDir, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'renders' || entry.name === 'audio') continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectRenderCodeFiles(full, rootSongDir, out);
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      const rel = path.relative(rootSongDir, full);
      if (rel === 'storyboard.ts' || rel === 'index.ts' || rel.endsWith('.d.ts')) continue;
      out.push(full);
    }
  }
  return out;
}

function extractRenderTextFragments(codeWithoutComments) {
  const fragments = [];
  const lines = codeWithoutComments.split('\n');
  let lineNo = 1;
  let i = 0;
  const n = codeWithoutComments.length;

  while (i < n) {
    const ch = codeWithoutComments[i];
    if (ch === '\n') {
      lineNo += 1;
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      const startLine = lineNo;
      const lineStartIdx = codeWithoutComments.lastIndexOf('\n', i - 1) + 1;
      const linePrefix = codeWithoutComments.slice(lineStartIdx, i);
      const isImportLine = /^\s*(?:import|export)\b.*\bfrom\s*$/.test(linePrefix) || /^\s*import\s*$/.test(linePrefix);

      let value = '';
      i += 1;
      while (i < n) {
        const c = codeWithoutComments[i];
        if (c === '\\' && i + 1 < n) {
          value += codeWithoutComments[i + 1];
          if (codeWithoutComments[i + 1] === '\n') lineNo += 1;
          i += 2;
          continue;
        }
        if (c === '\n') lineNo += 1;
        if (c === quote) {
          i += 1;
          break;
        }
        value += c;
        i += 1;
      }
      if (!isImportLine && value.trim().length > 0) {
        fragments.push({ line: startLine, text: value.trim() });
      }
      continue;
    }
    i += 1;
  }

  for (let idx = 0; idx < lines.length; idx++) {
    for (const m of lines[idx].matchAll(/>([^<>{}\n]+)</g)) {
      const txt = m[1].trim();
      if (txt.length >= 2) fragments.push({ line: idx + 1, text: txt });
    }
  }
  return fragments;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchForbiddenTerm(text, term) {
  if (/^[A-Za-z0-9._: -]+$/.test(term)) {
    const regex = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(term)}(?![A-Za-z0-9])`, 'i');
    return regex.test(text);
  }
  return text.includes(term);
}

function cmdAudit(flags) {
  const json = Boolean(flags.json);
  const song = flags.song;
  const strict = Boolean(flags.strict);
  const maxSceneSec = Number(flags['max-scene-sec']) || DEFAULT_MAX_SCENE_SEC;

  if (!song) {
    fail('`vibe-mv audit` requires --song <slug>.', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv audit --song demo_starlight --strict --json',
    });
  }

  let loaded;
  try {
    loaded = loadStoryboard(song);
  } catch (err) {
    fail(err.message, { json, code: 'LOAD_FAILED' });
  }

  const { songDir, storyboard, lyricsData } = loaded;
  const errors = [];
  const warnings = [];
  const pushIssue = (list, code, sceneId, message, fixHint) => {
    list.push({ code, sceneId: sceneId || null, message, fixHint });
  };

  // Gate 1 & 3a: Scene timeline continuity + single-scene max duration <= 7.5s
  const scenes = Array.isArray(storyboard.scenes) ? storyboard.scenes : [];
  let maxDur = 0;
  let minDur = Infinity;
  let totalDur = 0;
  let overLimitCount = 0;

  if (scenes.length === 0) {
    pushIssue(errors, 'EMPTY_SCENES', null, 'scenes[] is empty; at least 1 scene is required.', 'Add scenes to storyboard.ts');
  }

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const id = s.id || `scene#${i + 1}`;
    if (typeof s.startSec !== 'number' || typeof s.endSec !== 'number' || s.endSec <= s.startSec) {
      pushIssue(errors, 'INVALID_SCENE_RANGE', id, `Invalid startSec/endSec (${s.startSec} -> ${s.endSec}).`, 'Ensure numeric startSec < endSec.');
      continue;
    }
    const dur = Number((s.endSec - s.startSec).toFixed(3));
    totalDur += dur;
    if (dur > maxDur) maxDur = dur;
    if (dur < minDur) minDur = dur;

    if (dur > maxSceneSec + 1e-6) {
      overLimitCount += 1;
      const target = strict ? errors : warnings;
      pushIssue(
        target,
        'SCENE_TOO_LONG',
        id,
        `Scene duration ${dur.toFixed(2)}s exceeds max ${maxSceneSec}s.`,
        `Split scene "${id}" into two shorter causal beats (recommended 3.2-6.5s each).`,
      );
    }

    if (i === 0 && Math.abs(s.startSec) > TIMELINE_EPSILON) {
      pushIssue(errors, 'TIMELINE_START_GAP', id, `First scene starts at ${s.startSec}s instead of 0s.`, 'Set first scene startSec to 0.');
    }

    if (i > 0) {
      const prev = scenes[i - 1];
      const gap = Number((s.startSec - prev.endSec).toFixed(3));
      if (gap > TIMELINE_EPSILON) {
        pushIssue(
          errors,
          'TIMELINE_GAP',
          id,
          `Gap of ${gap.toFixed(2)}s between "${prev.id}" (${prev.endSec}s) and "${id}" (${s.startSec}s).`,
          `Align "${id}".startSec to ${prev.endSec}.`,
        );
      } else if (gap < -TIMELINE_EPSILON) {
        pushIssue(
          errors,
          'TIMELINE_OVERLAP',
          id,
          `Overlap of ${Math.abs(gap).toFixed(2)}s between "${prev.id}" and "${id}".`,
          `Align "${id}".startSec to ${prev.endSec}.`,
        );
      }
    }
  }

  if (scenes.length > 0 && typeof storyboard.durationSec === 'number') {
    const last = scenes[scenes.length - 1];
    const tailDiff = Number((storyboard.durationSec - last.endSec).toFixed(3));
    if (tailDiff > END_EPSILON) {
      pushIssue(
        strict ? errors : warnings,
        'TIMELINE_TAIL_GAP',
        last.id,
        `Last scene ends at ${last.endSec}s, leaving ${tailDiff.toFixed(2)}s uncovered before durationSec (${storyboard.durationSec}s).`,
        `Extend "${last.id}".endSec to ${storyboard.durationSec}.`,
      );
    } else if (tailDiff < -END_EPSILON) {
      pushIssue(
        warnings,
        'TIMELINE_EXCEEDS_DURATION',
        last.id,
        `Last scene ends at ${last.endSec}s, exceeding durationSec (${storyboard.durationSec}s).`,
        `Set durationSec to ${last.endSec} or clamp "${last.id}".endSec.`,
      );
    }
  }

  // Merge scene intervals for Gate 3b: 100% lyric coverage
  const sorted = scenes
    .filter((s) => typeof s.startSec === 'number' && typeof s.endSec === 'number' && s.endSec > s.startSec)
    .map((s) => ({ start: s.startSec, end: s.endSec }))
    .sort((a, b) => a.start - b.start);
  const merged = [];
  for (const seg of sorted) {
    const last = merged[merged.length - 1];
    if (last && seg.start <= last.end + TIMELINE_EPSILON) last.end = Math.max(last.end, seg.end);
    else merged.push({ ...seg });
  }

  let coveredLyrics = 0;
  if (!Array.isArray(lyricsData) || lyricsData.length === 0) {
    pushIssue(errors, 'EMPTY_LYRICS', null, 'lyrics.json is empty or missing.', `Populate songs/${song}/lyrics.json with timestamped lyric lines.`);
  } else {
    for (let i = 0; i < lyricsData.length; i++) {
      const line = lyricsData[i];
      const preview = String(line.text ?? '').slice(0, 32);
      if (typeof line.startSec !== 'number' || typeof line.endSec !== 'number' || line.endSec <= line.startSec) {
        pushIssue(errors, 'INVALID_LYRIC_TIME', null, `Lyric #${i + 1} has invalid range (${line.startSec} -> ${line.endSec}): "${preview}".`, 'Fix startSec < endSec in lyrics.json.');
        continue;
      }
      const covered = merged.some(
        (iv) => line.startSec >= iv.start - TIMELINE_EPSILON && line.endSec <= iv.end + TIMELINE_EPSILON,
      );
      if (covered) coveredLyrics += 1;
      else {
        pushIssue(
          errors,
          'UNCOVERED_LYRIC',
          null,
          `Lyric #${i + 1} (${line.startSec}s-${line.endSec}s) falls outside scene timeline: "${preview}".`,
          'Extend scene coverage or trim lyrics.json to fit [0, durationSec].',
        );
      }
    }
  }

  // Gate 2 & 3c: coreMotif + per-scene lyricAnchor / concreteAction / visualCheck
  const hasCoreMotif = isMeaningfullyFilled(storyboard.coreMotif);
  if (!hasCoreMotif) {
    pushIssue(
      strict ? errors : warnings,
      'MISSING_CORE_MOTIF',
      null,
      'Top-level `coreMotif` is missing or still a TODO placeholder (Gate 2).',
      `Set a concrete unifying visual motif in songs/${song}/storyboard.ts.`,
    );
  }

  let anchorFilled = 0;
  let actionFilled = 0;
  let visualCheckFilled = 0;
  for (const s of scenes) {
    const id = s.id || `scene#${s.index}`;
    if (isMeaningfullyFilled(s.lyricAnchor)) anchorFilled += 1;
    else {
      pushIssue(
        strict ? errors : warnings,
        'MISSING_LYRIC_ANCHOR',
        id,
        `Scene "${id}" is missing a non-TODO \`lyricAnchor\` (Gate 3).`,
        `Paste the exact lyric line(s) for "${id}" into storyboard.ts.`,
      );
    }

    if (isMeaningfullyFilled(s.concreteAction)) actionFilled += 1;
    else {
      pushIssue(
        strict ? errors : warnings,
        'MISSING_CONCRETE_ACTION',
        id,
        `Scene "${id}" is missing a non-TODO \`concreteAction\` (Gate 3).`,
        `Describe 1 hero subject + 1 concrete action advancing coreMotif in "${id}".`,
      );
    }

    if (isMeaningfullyFilled(s.visualCheck)) visualCheckFilled += 1;
    else {
      pushIssue(
        strict ? errors : warnings,
        'MISSING_VISUAL_CHECK',
        id,
        `Scene "${id}" is missing a non-TODO \`visualCheck\` (Gate 5).`,
        `Write what a viewer should recognize within 1s when subtitles are hidden.`,
      );
    }
  }

  // Gate 4 / Clean Render Code check: zero extraneous metadata stuffed into main MV render code
  const renderFiles = collectRenderCodeFiles(songDir, songDir);
  let metaLeakCount = 0;
  const seen = new Set();
  for (const filePath of renderFiles) {
    const rel = path.relative(songDir, filePath);
    const stripped = stripCommentsPreserveLines(fs.readFileSync(filePath, 'utf-8'));
    const fragments = extractRenderTextFragments(stripped);
    for (const frag of fragments) {
      for (const term of FORBIDDEN_RENDER_META_TERMS) {
        if (matchForbiddenTerm(frag.text, term)) {
          const key = `${rel}:${frag.line}:${term}`;
          if (!seen.has(key)) {
            seen.add(key);
            metaLeakCount += 1;
            pushIssue(
              errors,
              'METADATA_LEAK',
              null,
              `Extraneous metadata token "${term}" found in render code ${rel}:${frag.line} ("${frag.text.slice(0, 50)}").`,
              'Keep credits, dates, and labels off the main MV canvas; use `vibe-mv cover` instead.',
            );
          }
        }
      }
      for (const rx of RELEASE_DATE_PATTERNS) {
        const m = frag.text.match(rx);
        if (m) {
          const key = `${rel}:${frag.line}:DATE:${m[0]}`;
          if (!seen.has(key)) {
            seen.add(key);
            metaLeakCount += 1;
            pushIssue(
              errors,
              'DATE_METADATA_LEAK',
              null,
              `Hardcoded date token "${m[0]}" found in render code ${rel}:${frag.line}.`,
              'Remove release dates from main MV render code.',
            );
          }
        }
      }
    }
  }

  const ok = errors.length === 0;
  const result = {
    ok,
    song,
    strict,
    errors,
    warnings,
    stats: {
      sceneCount: scenes.length,
      minSceneSec: Number.isFinite(minDur) ? minDur : 0,
      maxSceneSec: maxDur,
      avgSceneSec: scenes.length ? Number((totalDur / scenes.length).toFixed(2)) : 0,
      overLimitScenes: overLimitCount,
      lyricsCovered: coveredLyrics,
      lyricsTotal: Array.isArray(lyricsData) ? lyricsData.length : 0,
      hasCoreMotif,
      lyricAnchorFilled: anchorFilled,
      concreteActionFilled: actionFilled,
      visualCheckFilled,
      scannedRenderFiles: renderFiles.length,
      metaLeakCount,
    },
  };

  if (json) emitJson(result, ok ? 0 : 1);

  console.log(`\n🔍 vibe-mv audit · ${song} (${strict ? 'strict' : 'standard'})`);
  console.log(`  Scenes  : ${result.stats.sceneCount} (min ${result.stats.minSceneSec}s / max ${result.stats.maxSceneSec}s / avg ${result.stats.avgSceneSec}s)`);
  console.log(`  Lyrics  : ${result.stats.lyricsCovered}/${result.stats.lyricsTotal} covered`);
  console.log(`  Gates   : coreMotif=${hasCoreMotif ? 'OK' : 'MISSING'} | anchors=${anchorFilled}/${scenes.length} | actions=${actionFilled}/${scenes.length} | visualChecks=${visualCheckFilled}/${scenes.length}`);
  console.log(`  CleanUI : ${renderFiles.length} render file(s) scanned, ${metaLeakCount} metadata leak(s)`);
  if (errors.length > 0) {
    console.log(`\n❌ Errors (${errors.length}):`);
    for (const e of errors) {
      console.log(`  - [${e.code}]${e.sceneId ? ` (${e.sceneId})` : ''} ${e.message}`);
      if (e.fixHint) console.log(`      Fix: ${e.fixHint}`);
    }
  }
  if (warnings.length > 0) {
    console.log(`\n⚠️ Warnings (${warnings.length}):`);
    for (const w of warnings) {
      console.log(`  - [${w.code}]${w.sceneId ? ` (${w.sceneId})` : ''} ${w.message}`);
    }
  }
  if (ok) console.log('\n✅ Audit passed! Ready for preview / render.\n');
  process.exit(ok ? 0 : 1);
}

/* ============================================================================
 * Command: preview (single-scene / timestamp / all keyframes)
 * ========================================================================== */

function cmdPreview(flags) {
  const json = Boolean(flags.json);
  const song = flags.song;
  if (!song) {
    fail('`vibe-mv preview` requires --song <slug>.', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv preview --song demo_starlight --all --json',
    });
  }

  let loaded;
  try {
    loaded = loadStoryboard(song);
  } catch (err) {
    fail(err.message, { json, code: 'LOAD_FAILED' });
  }

  const { storyboard } = loaded;
  const fps = storyboard.fps || 60;
  const compositionId = storyboard.compositionId;
  const keyframesDir = path.join(REPO_ROOT, 'songs', song, 'renders', 'keyframes');
  fs.mkdirSync(keyframesDir, { recursive: true });

  const targets = [];
  if (flags.time !== undefined) {
    const t = Number(flags.time);
    if (!Number.isFinite(t) || t < 0) fail('Invalid --time value.', { json, code: 'INVALID_TIME' });
    targets.push({
      filename: `preview_t${t.toFixed(2).replace('.', '_')}s.png`,
      timeSec: t,
      label: `Timestamp ${t.toFixed(2)}s`,
      sceneId: null,
    });
  } else if (flags.scene !== undefined) {
    const selector = String(flags.scene);
    const scene =
      storyboard.scenes.find((s) => s.id === selector) ||
      storyboard.scenes.find((s) => String(s.index) === selector);
    if (!scene) {
      fail(`Scene "${selector}" not found in songs/${song}/storyboard.ts.`, {
        json,
        code: 'SCENE_NOT_FOUND',
      });
    }
    const t = scene.keyframeSec ?? Number(((scene.startSec + scene.endSec) * 0.55).toFixed(2));
    targets.push({
      filename: `${String(scene.index).padStart(2, '0')}_${scene.id}.png`,
      timeSec: t,
      label: scene.title,
      sceneId: scene.id,
    });
  } else {
    const list =
      Array.isArray(storyboard.keyframes) && storyboard.keyframes.length > 0
        ? storyboard.keyframes.map((kf, idx) => ({
            filename: kf.filename,
            timeSec: kf.timeSec,
            label: kf.label,
            sceneId: storyboard.scenes[idx]?.id || null,
          }))
        : storyboard.scenes.map((s) => ({
            filename: `${String(s.index).padStart(2, '0')}_${s.id}.png`,
            timeSec: s.keyframeSec ?? Number(((s.startSec + s.endSec) * 0.55).toFixed(2)),
            label: s.title,
            sceneId: s.id,
          }));
    targets.push(...list);
  }

  const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), `vibe-mv-preview-${song}-`));
  try {
    if (!json) console.log(`\n📦 Bundling Remotion entry for preview (${compositionId})...`);
    runRemotion(['bundle', 'src/index.ts', `--out-dir=${bundleDir}`], json);

    const rendered = [];
    for (const item of targets) {
      const frame = Math.max(0, Math.min(Math.round(storyboard.durationSec * fps) - 1, Math.round(item.timeSec * fps)));
      const outPng = path.join(keyframesDir, item.filename);
      if (!json) console.log(`  📸 [${item.filename}] t=${item.timeSec}s (frame ${frame}) — ${item.label}`);
      runRemotion(['still', bundleDir, compositionId, outPng, `--frame=${frame}`, '--image-format=png'], json);
      rendered.push({
        filename: item.filename,
        path: outPng,
        timeSec: item.timeSec,
        frame,
        label: item.label,
        sceneId: item.sceneId,
      });
    }

    const result = {
      ok: true,
      song,
      compositionId,
      outputDir: keyframesDir,
      frames: rendered,
    };
    if (json) emitJson(result, 0);
    console.log(`\n✅ Rendered ${rendered.length} keyframe(s) -> ${keyframesDir}\n`);
  } catch (err) {
    fail(err.message, { json, code: 'PREVIEW_FAILED' });
  } finally {
    fs.rmSync(bundleDir, { recursive: true, force: true });
  }
}

/* ============================================================================
 * Command: render (1080p60 MP4 + ffprobe + optional --audio-check)
 * ========================================================================== */

function cmdRender(flags) {
  const json = Boolean(flags.json);
  const song = flags.song;
  const audioCheck = Boolean(flags['audio-check']);
  const concurrency = String(flags.concurrency || Math.max(2, Math.min(6, os.cpus().length - 1)));

  if (!song) {
    fail('`vibe-mv render` requires --song <slug>.', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv render --song demo_starlight --audio-check --json',
    });
  }

  let loaded;
  try {
    loaded = loadStoryboard(song);
  } catch (err) {
    fail(err.message, { json, code: 'LOAD_FAILED' });
  }

  const { storyboard } = loaded;
  const compositionId = storyboard.compositionId;
  const rendersDir = path.join(REPO_ROOT, 'songs', song, 'renders');
  fs.mkdirSync(rendersDir, { recursive: true });
  const outMp4 = path.join(rendersDir, `${song}_1080p60.mp4`);

  const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), `vibe-mv-render-${song}-`));
  try {
    if (!json) console.log(`\n📦 Bundling Remotion entry for 1080p60 render (${compositionId})...`);
    runRemotion(['bundle', 'src/index.ts', `--out-dir=${bundleDir}`], json);

    if (!json) console.log(`🎬 Rendering 1080p60 H.264 MP4 -> ${outMp4}`);
    runRemotion(
      [
        'render',
        bundleDir,
        compositionId,
        outMp4,
        '--codec=h264',
        '--pixel-format=yuv420p',
        '--crf=16',
        `--concurrency=${concurrency}`,
      ],
      json,
    );

    const stat = fs.statSync(outMp4);
    const ffprobe = findRemotionBinary('ffprobe');
    let media = null;
    if (ffprobe) {
      const probeRaw = execFileSync(
        ffprobe,
        [
          '-v', 'error',
          '-show_entries', 'format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels',
          '-of', 'json',
          outMp4,
        ],
        { encoding: 'utf-8' },
      );
      media = JSON.parse(probeRaw);
    }

    let audioCheckOut = null;
    if (audioCheck) {
      const ffmpeg = findRemotionBinary('ffmpeg');
      if (!ffmpeg) throw new Error('ffmpeg not found for --audio-check.');
      const checkDir = path.join(rendersDir, 'audio-check');
      fs.mkdirSync(checkDir, { recursive: true });
      const headWav = path.join(checkDir, 'head.wav');
      const tailWav = path.join(checkDir, 'tail.wav');
      const totalDur = Number(media?.format?.duration || storyboard.durationSec || 10);
      const clipSec = Math.min(4, Math.max(1, totalDur * 0.25));
      const tailStart = Math.max(0, totalDur - clipSec);

      execFileSync(ffmpeg, ['-y', '-i', outMp4, '-t', clipSec.toFixed(2), '-vn', '-ac', '2', '-ar', '48000', headWav], {
        stdio: 'pipe',
      });
      execFileSync(
        ffmpeg,
        ['-y', '-ss', tailStart.toFixed(2), '-i', outMp4, '-t', clipSec.toFixed(2), '-vn', '-ac', '2', '-ar', '48000', tailWav],
        { stdio: 'pipe' },
      );
      audioCheckOut = {
        headWavPath: headWav,
        headBytes: fs.statSync(headWav).size,
        tailWavPath: tailWav,
        tailBytes: fs.statSync(tailWav).size,
        clipSec: Number(clipSec.toFixed(2)),
      };
    }

    const result = {
      ok: true,
      song,
      compositionId,
      videoPath: outMp4,
      sizeBytes: stat.size,
      sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
      media,
      audioCheck: audioCheckOut,
    };

    if (json) emitJson(result, 0);

    console.log(`\n✅ Rendered 1080p60 MP4: ${outMp4} (${result.sizeMB} MB)`);
    if (audioCheckOut) {
      console.log(`🎧 Audio check clips:`);
      console.log(`  Head -> ${audioCheckOut.headWavPath}`);
      console.log(`  Tail -> ${audioCheckOut.tailWavPath}`);
    }
    console.log('');
  } catch (err) {
    fail(err.message, { json, code: 'RENDER_FAILED' });
  } finally {
    fs.rmSync(bundleDir, { recursive: true, force: true });
  }
}

/* ============================================================================
 * Command: cover (1920x1080 clean title cover via local Chromium)
 * ========================================================================== */

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cmdCover(flags) {
  const json = Boolean(flags.json);
  const song = flags.song;
  if (!song) {
    fail('`vibe-mv cover` requires --song <slug>.', {
      json,
      code: 'MISSING_ARGS',
      fixHint: 'Example: vibe-mv cover --song demo_starlight --title "Orbit Line" --subtitle "Original Demo" --json',
    });
  }

  let loaded;
  try {
    loaded = loadStoryboard(song);
  } catch (err) {
    fail(err.message, { json, code: 'LOAD_FAILED' });
  }

  const chromium = findChromium();
  if (!chromium) {
    fail('Chromium / chrome-headless-shell not found.', {
      json,
      code: 'CHROMIUM_MISSING',
      fixHint: 'Run `npx remotion browser ensure` or set REMOTION_BROWSER_EXECUTABLE.',
    });
  }

  const title = flags.title || loaded.storyboard.title || song;
  const subtitle = flags.subtitle || loaded.storyboard.subtitle || '1080P 60FPS · PIXEL LYRIC MV';
  const accent = flags.accent || loaded.storyboard.subtitleTheme?.accentPrimary || '#38BDF8';
  const secondary = flags.secondary || loaded.storyboard.subtitleTheme?.accentSecondary || '#F472B6';

  const keyframesDir = path.join(REPO_ROOT, 'songs', song, 'renders', 'keyframes');
  let keyframePath = flags.keyframe ? path.resolve(flags.keyframe) : null;
  if (!keyframePath) {
    if (fs.existsSync(keyframesDir)) {
      const pngs = fs.readdirSync(keyframesDir).filter((f) => f.endsWith('.png')).sort();
      if (pngs.length > 0) {
        // Prefer late-climax keyframe (approx 65% into the sequence)
        const pick = pngs[Math.min(pngs.length - 1, Math.floor(pngs.length * 0.65))];
        keyframePath = path.join(keyframesDir, pick);
      }
    }
  }
  if (!keyframePath || !fs.existsSync(keyframePath)) {
    fail('No keyframe PNG found to build cover art.', {
      json,
      code: 'KEYFRAME_MISSING',
      fixHint: `Run \`vibe-mv preview --song ${song} --all\` first, or pass \`--keyframe <path>\`.`,
    });
  }

  const bgB64 = fs.readFileSync(keyframePath).toString('base64');
  const outPng = flags.out
    ? path.resolve(flags.out)
    : path.join(REPO_ROOT, 'songs', song, 'renders', 'cover_1920x1080.png');
  fs.mkdirSync(path.dirname(outPng), { recursive: true });

  const titleFontSize = title.length > 22 ? 96 : title.length > 14 ? 118 : 138;
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    background: #000000;
    font-family: 'Inter', 'Noto Sans CJK SC', 'PingFang SC', 'Segoe UI', sans-serif;
  }
  .frame {
    position: relative;
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    background: #000;
  }
  /* Scale 1.12x + push up slightly so keyframe bottom subtitles fall cleanly outside or into crushed black */
  .bg {
    position: absolute;
    inset: 0;
    background-image: url("data:image/png;base64,${bgB64}");
    background-size: cover;
    background-position: center 42%;
    transform: scale(1.12);
    image-rendering: pixelated;
    filter: contrast(1.06) saturate(1.1);
  }
  /* Bottom 84%~100% pure black crush to guarantee zero subtitle ghosting */
  .scrim {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 50% 48%, rgba(4, 6, 16, 0.16) 0%, rgba(3, 5, 14, 0.56) 66%, rgba(0, 0, 0, 0.86) 100%),
      linear-gradient(180deg, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0.08) 28%, rgba(0, 0, 0, 0.22) 66%, rgba(0, 0, 0, 0.94) 80%, #000000 84%, #000000 100%);
  }
  /* Centered safe zone fits both 16:9 (1920x1080) and 4:3 (1440x1080) crops */
  .safe-center {
    position: absolute;
    left: 240px;
    right: 240px;
    top: 120px;
    bottom: 180px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 28px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 10px 26px;
    background: rgba(5, 8, 22, 0.84);
    border: 3px solid ${escapeHtml(accent)};
    box-shadow: 0 0 24px ${escapeHtml(accent)}66, 6px 6px 0 #02040a;
    color: #f8fafc;
    font-family: 'JetBrains Mono', 'Noto Sans Mono CJK SC', monospace;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 4px;
    text-transform: uppercase;
  }
  .dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: ${escapeHtml(secondary)};
    box-shadow: 0 0 14px ${escapeHtml(secondary)};
  }
  .title {
    font-size: ${titleFontSize}px;
    font-weight: 900;
    line-height: 1.06;
    letter-spacing: 0.04em;
    color: #ffffff;
    text-shadow:
      0 6px 0 #030612,
      6px 6px 0 #030612,
      -4px -4px 0 #030612,
      0 0 36px ${escapeHtml(accent)}aa,
      0 14px 48px rgba(0, 0, 0, 0.92);
  }
  .bar {
    width: 340px;
    height: 8px;
    background: linear-gradient(90deg, ${escapeHtml(accent)}, ${escapeHtml(secondary)});
    box-shadow: 0 0 22px ${escapeHtml(accent)}aa, 4px 4px 0 #02040a;
  }
  .subtitle {
    font-size: 36px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: #e2e8f0;
    text-transform: uppercase;
    text-shadow: 3px 3px 0 #02040a, 0 4px 20px rgba(0, 0, 0, 0.95);
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="bg"></div>
    <div class="scrim"></div>
    <div class="safe-center">
      <div class="pill"><span class="dot"></span><span>PIXEL LYRIC MV · 1080P60</span></div>
      <div class="title">${escapeHtml(title)}</div>
      <div class="bar"></div>
      <div class="subtitle">${escapeHtml(subtitle)}</div>
    </div>
  </div>
</body>
</html>`;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `vibe-mv-cover-${song}-`));
  const htmlPath = path.join(tmpDir, 'cover.html');
  fs.writeFileSync(htmlPath, html, 'utf-8');

  try {
    const res = spawnSync(
      chromium,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--window-size=1920,1080',
        '--force-device-scale-factor=1',
        `--screenshot=${outPng}`,
        `file://${htmlPath}`,
      ],
      { encoding: 'utf-8' },
    );
    if (res.status !== 0 || !fs.existsSync(outPng)) {
      throw new Error(`Chromium cover render failed: ${(res.stderr || res.stdout || '').trim()}`);
    }

    const stat = fs.statSync(outPng);
    const result = {
      ok: true,
      song,
      title,
      subtitle,
      keyframeUsed: keyframePath,
      coverPath: outPng,
      width: 1920,
      height: 1080,
      sizeBytes: stat.size,
    };
    if (json) emitJson(result, 0);
    console.log(`\n🖼️ Rendered 1920x1080 cover -> ${outPng} (${(stat.size / 1024).toFixed(1)} KB)\n`);
  } catch (err) {
    fail(err.message, { json, code: 'COVER_FAILED' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/* ============================================================================
 * Help & Dispatch
 * ========================================================================== */

function printHelp() {
  console.log(`
vibe-mv-studio · AI-Native Pixel Lyric MV CLI

Usage:
  vibe-mv doctor [--json]
  vibe-mv init <slug> --title "..." [--audio <file>] [--lrc <file>] [--vibe <preset>] [--bpm <num>] [--start <sec>] [--end <sec>] [--duration <sec>] [--json]
  vibe-mv align --song <slug> --audio <path> [--lrc <path>] [--start <sec>] [--end <sec>] [--bpm <num>] [--json]
  vibe-mv audit --song <slug> [--strict] [--max-scene-sec 7.5] [--json]
  vibe-mv preview --song <slug> [--scene <id|index>] [--time <sec>] [--all] [--json]
  vibe-mv render --song <slug> [--audio-check] [--concurrency <n>] [--json]
  vibe-mv cover --song <slug> --title "..." [--subtitle "..."] [--keyframe <path>] [--accent <hex>] [--out <path>] [--json]

Vibe Presets:
  ${VALID_VIBES.join(', ')}
`);
}

const [, , cmd, ...rest] = process.argv;
const { positional, flags } = parseFlags(rest);

if (!cmd || cmd === '-h' || cmd === '--help' || flags.help) {
  printHelp();
  process.exit(0);
}

switch (cmd) {
  case 'doctor':
    cmdDoctor(flags);
    break;
  case 'init':
    cmdInit(positional, flags);
    break;
  case 'align':
    cmdAlign(flags);
    break;
  case 'audit':
    cmdAudit(flags);
    break;
  case 'preview':
    cmdPreview(flags);
    break;
  case 'render':
    cmdRender(flags);
    break;
  case 'cover':
    cmdCover(flags);
    break;
  default:
    fail(`Unknown command "${cmd}". Run \`vibe-mv --help\` for usage.`, {
      json: Boolean(flags.json),
      code: 'UNKNOWN_COMMAND',
    });
}
