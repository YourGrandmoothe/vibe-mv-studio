#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const args = process.argv.slice(2);
const errors = [], warnings = [];
const fail = (message) => errors.push(message);
const slug = args[args.indexOf('--song') + 1];
const root = process.cwd();
// Evaluate local TypeScript with its imports so JSON lyrics and shared constants stay intact.
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const source = fs.readFileSync(file, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  }}).outputText;
  const module = { exports: {} };
  cache.set(file, module.exports);
  const nativeRequire = createRequire(file);
  const require = (name) => {
    if (!name.startsWith('.')) return nativeRequire(name);
    const base = path.resolve(path.dirname(file), name);
    const target = [base, base + '.ts', base + '.json', path.join(base, 'index.ts')]
      .find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!target) throw new Error(`Cannot resolve ${name}`);
    return load(target);
  };
  vm.runInNewContext(output, { module, exports: module.exports, require }, { filename: file });
  return module.exports;
}
try {
  if (!args.includes('--song') || !/^[a-z0-9_-]+$/.test(slug ?? '')) throw new Error('Use --song <slug> [--strict] [--json]');
  const dir = path.join(root, 'songs', slug);
  const exports = load(path.join(dir, 'storyboard.ts'));
  const board = Object.values(exports).find((v) => v && Array.isArray(v.scenes));
  if (!board) throw new Error('No exported storyboard found');
  const v4 = args.includes('--v4') || board.qualityProfile === 'v4';
  const shots = new Set(['extreme_wide','wide','medium','closeup','extreme_closeup','dutch_angle','over_shoulder','split_panel','empty_mood']);
  let shotCount = 0, shotRun = 0, previousShot;
  const v3 = v4 || args.includes('--v3') || board.qualityProfile === 'v3' || args.includes('--strict');
  const required = (value, label) => { if (typeof value !== 'string' || !value.trim()) fail(`${label} is required`); };
  required(board.coreMotif, 'coreMotif');
  if (v3) required(board.castNotes, 'castNotes');
  if (!Number.isFinite(board.durationSec) || board.durationSec <= 0) fail('durationSec must be positive');
  const ASPECT_DIMS = { '16:9': [1920, 1080], '9:16': [1080, 1920] };
  if (board.aspectRatio !== undefined && !ASPECT_DIMS[board.aspectRatio]) {
    fail(`Unsupported aspectRatio "${board.aspectRatio}" (expected 16:9 or 9:16)`);
  }
  if (!Number.isFinite(board.width) || !Number.isFinite(board.height) || board.width <= 0 || board.height <= 0) {
    fail('width and height must be positive numbers');
  } else {
    if (board.width % 6 !== 0 || board.height % 6 !== 0) {
      fail(`width (${board.width}) and height (${board.height}) must be divisible by 6 for integer pixel scaling`);
    }
    if (board.aspectRatio && ASPECT_DIMS[board.aspectRatio]) {
      const [ew, eh] = ASPECT_DIMS[board.aspectRatio];
      if (board.width !== ew || board.height !== eh) {
        fail(`aspectRatio ${board.aspectRatio} expects ${ew}x${eh}, got ${board.width}x${board.height}`);
      }
    }
  }
  if (!Array.isArray(board.lyrics) || !board.lyrics.length) fail('lyrics must not be empty');
  let end = 0, previousAction = '', shadows = 0;
  const ids = new Set();
  for (const [i, scene] of board.scenes.entries()) {
    const label = scene.id ?? `scene ${i + 1}`;
    if (ids.has(label)) fail(`${label}: duplicate id`);
    ids.add(label);
    if (!Number.isFinite(scene.startSec) || !Number.isFinite(scene.endSec) || scene.endSec <= scene.startSec) fail(`${label}: invalid time range`);
    if (Math.abs(scene.startSec - end) > 0.001) fail(`${label}: timeline gap or overlap`);
    const lines = (board.lyrics ?? []).filter((l) => l.startSec < scene.endSec - 0.001 && l.endSec > scene.startSec + 0.001);
    if (v3 && lines.length > 2) fail(`${label}: more than two lyric lines`);
    const breath = v4 && !lines.length && scene.longLineException === true && /纯乐器|前奏|间奏|桥段|尾奏|片尾|instrumental|intro|interlude|bridge|outro/i.test((scene.lyricAnchor ?? '') + ' ' + (scene.beatNote ?? ''));
    if (v4) {
      if (shots.has(scene.cameraShot)) shotCount++;
      else fail(`${label}: missing or invalid cameraShot`);
      shotRun = scene.cameraShot === previousShot ? shotRun + 1 : 1;
      if (shotRun === 3) warnings.push(`${label}: three consecutive scenes use the same cameraShot`);
      previousShot = scene.cameraShot;
    }
    const limit = breath ? 12 : v3 ? (scene.longLineException === true ? 6.5 : 4.8) : 7.5;
    if (scene.endSec - scene.startSec > limit + 0.001) fail(`${label}: exceeds ${limit}s`);
    if (scene.longLineException && !breath && (lines.length !== 1 || scene.longLineException !== true || (v4 && lines[0].endSec - lines[0].startSec <= 4.8))) fail(`${label}: longLineException requires one lyric line`);
    for (const key of ['lyricAnchor', 'concreteAction', 'visualCheck', ...(v3 ? ['characterAction'] : [])]) required(scene[key], `${label}.${key}`);
    for (const line of lines) if (!scene.lyricAnchor?.includes(line.text)) fail(`${label}: lyricAnchor must contain the exact lyric`);
    const action = scene.characterAction?.trim().toLowerCase().replace(/\s+/g, ' ');
    if (v3 && action && action === previousAction) fail(`${label}: repeated characterAction`);
    previousAction = action;
    if (scene.allowSilhouette) {
      shadows += scene.endSec - scene.startSec;
      if (!/shadow|backlit|backlight|影子|背光/i.test(scene.lyricAnchor ?? '')) fail(`${label}: silhouette needs a literal lyric reason`);
    }
    end = scene.endSec;
  }
  if (!board.scenes.length || Math.abs(end - board.durationSec) > 0.001) fail('Timeline must cover durationSec');
  if (v3 && shadows > board.durationSec * 0.15 + 0.001) fail('Silhouettes exceed 15% of the song');
  for (const line of board.lyrics ?? []) {
    if (!Number.isFinite(line.startSec) || !Number.isFinite(line.endSec) || line.startSec < 0 || line.endSec <= line.startSec || line.endSec > board.durationSec) fail('Invalid lyric time range');
  }
  if (v4) console.error(`v4 cameraShot coverage: ${shotCount}/${board.scenes.length}; instrumental exception <=12s; no total duration cap`);
  // Generic metadata only: no artist names or commercial name lists.
  const metadata = /\b(?:19|20)\d{2}\b|\b(?:TODO|TBD|FIXME|record label|copyright|published by)\b|厂牌|发行公司|版权所有/i;
  for (const scene of board.scenes) for (const key of ['lyricAnchor', 'concreteAction', 'visualCheck', 'characterAction']) {
    if (metadata.test(scene[key] ?? '')) fail(`${scene.id}.${key}: metadata or placeholder`);
  }
  const sceneDir = path.join(dir, 'scenes');
  function inspect(folder) {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) inspect(file);
      else if (/\.[jt]sx?$/.test(file)) {
        const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        function visit(node) {
          if ((ts.isStringLiteral(node) || ts.isJsxText(node) || ts.isNoSubstitutionTemplateLiteral(node)) && metadata.test(node.text)) fail(`${path.relative(root, file)}: metadata or placeholder literal`);
          ts.forEachChild(node, visit);
        }
        visit(ast);
      }
    }
  }
  if (fs.existsSync(sceneDir)) inspect(sceneDir);
} catch (error) { fail(error.message); }
const result = { ok: errors.length === 0 && (!args.includes('--strict') || warnings.length === 0), song: slug, errors, warnings };
console.log(args.includes('--json') ? JSON.stringify(result) : JSON.stringify(result, null, 2));
process.exitCode = result.ok ? 0 : 1;
