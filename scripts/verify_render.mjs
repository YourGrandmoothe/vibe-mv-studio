#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const result = { ok: false, video: null, width: 0, height: 0, fps: 0, durationSec: 0, hasAudio: false, frameDiffs: [], maxMad: 0, differentFramePairs: 0, errors: [] };
const args = process.argv.slice(2);
const options = {};
try {
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (['--json', '--allow-silent'].includes(key)) options[key] = true;
    else if (['--video', '--audio', '--min-duration', '--min-mad'].includes(key)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${key}`);
      options[key] = args[++i];
    } else throw new Error(`Unknown argument: ${key}`);
  }
  if (!options['--video']) throw new Error('Use --video <path.mp4> [--audio <path.wav|mp3>] [--min-duration 5] [--allow-silent] [--min-mad 2.5] [--json]');
  const minDuration = Number(options['--min-duration'] ?? 5);
  const minMad = Number(options['--min-mad'] ?? 2.5);
  if (!Number.isFinite(minDuration) || minDuration < 0 || !Number.isFinite(minMad) || minMad <= 0) throw new Error('min-duration must be nonnegative and min-mad must be positive');
  result.video = path.resolve(options['--video']);
  const extension = path.extname(result.video).toLowerCase();
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(extension)) throw new Error('这是静态图片，不是渲染完成的视频');
  if (!['.mp4', '.mov', '.mkv', '.webm'].includes(extension)) throw new Error('Expected a video file: .mp4/.mov/.mkv/.webm');
  if (!fs.existsSync(result.video) || !fs.statSync(result.video).isFile()) throw new Error('Video file does not exist');
  if (fs.statSync(result.video).size <= 10 * 1024) throw new Error('Video file must be larger than 10KB');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  function findBinary(name) {
    const remotion = path.join(root, 'node_modules', '@remotion');
    const folders = fs.existsSync(remotion) ? fs.readdirSync(remotion).filter((f) => f.startsWith('compositor-')).sort() : [];
    const candidates = [...folders.map((f) => path.join(remotion, f, name)), ...(process.env.PATH ?? '').split(path.delimiter).map((dir) => path.resolve(dir, name))];
    for (const candidate of candidates) {
      try { fs.accessSync(candidate, fs.constants.X_OK); if (fs.statSync(candidate).isFile()) return fs.realpathSync(candidate); } catch { /* Try the next installed binary. */ }
    }
    throw new Error(`${name} not found in Remotion compositor packages or PATH`);
  }
  function run(binary, argv) {
    const dir = path.dirname(binary);
    const env = { ...process.env };
    for (const key of ['DYLD_LIBRARY_PATH', 'LD_LIBRARY_PATH']) env[key] = dir + (env[key] ? path.delimiter + env[key] : '');
    const proc = spawnSync(binary, argv, { cwd: dir, env, maxBuffer: 8 * 1024 * 1024, timeout: 120000 });
    if (proc.error || proc.status !== 0) throw new Error(`${path.basename(binary)} failed: ${proc.error?.message ?? proc.stderr?.toString().trim()}`);
    return proc.stdout;
  }
  const ffprobe = findBinary('ffprobe');
  const probe = (file) => JSON.parse(run(ffprobe, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).toString());
  const info = probe(result.video);
  const video = info.streams?.find((stream) => stream.codec_type === 'video' && !stream.disposition?.attached_pic);
  result.hasAudio = !!info.streams?.some((stream) => stream.codec_type === 'audio');
  result.width = Number(video?.width ?? 0);
  result.height = Number(video?.height ?? 0);
  result.durationSec = Number(video?.duration ?? info.format?.duration ?? 0);
  const [numerator, denominator = 1] = (video?.avg_frame_rate ?? '0/1').split('/').map(Number);
  result.fps = denominator ? numerator / denominator : 0;
  if (!video || result.width <= 0 || result.height <= 0) result.errors.push('Video stream with valid width and height is required');
  if (!Number.isFinite(result.durationSec) || result.durationSec < minDuration) result.errors.push(`Video duration must be at least ${minDuration}s`);
  if (!options['--allow-silent'] && !result.hasAudio) result.errors.push('Audio stream is required (use --allow-silent only for intentional silent output)');
  if (options['--audio']) {
    const audioPath = path.resolve(options['--audio']);
    if (!fs.existsSync(audioPath) || !fs.statSync(audioPath).isFile()) result.errors.push('Reference audio file does not exist');
    else {
      const audio = probe(audioPath);
      const stream = audio.streams?.find((s) => s.codec_type === 'audio');
      const duration = Number(stream?.duration ?? audio.format?.duration);
      if (!stream || !Number.isFinite(duration) || duration <= 0) result.errors.push('Reference audio must contain an audio stream with valid duration');
      else if (Math.abs(result.durationSec - duration) > 1.5) result.errors.push(`Video/audio duration mismatch exceeds 1.5s (${result.durationSec}s / ${duration}s)`);
    }
  }
  if (video && Number.isFinite(result.durationSec) && result.durationSec > 0) {
    const ffmpeg = findBinary('ffmpeg');
    const times = [0.1, 0.3, 0.5, 0.7, 0.9].map((fraction) => fraction * result.durationSec);
    // Remotion omits the rawvideo muxer; image2pipe + rawvideo emits identical RGB bytes.
    const frames = times.map((time) => {
      const frame = run(ffmpeg, ['-v', 'error', '-ss', String(time), '-i', result.video, '-map', `0:${video.index}`, '-frames:v', '1', '-vf', 'scale=160:90', '-pix_fmt', 'rgb24', '-c:v', 'rawvideo', '-threads', '1', '-f', 'image2pipe', 'pipe:1']);
      if (frame.length !== 160 * 90 * 3) throw new Error(`Incomplete frame at ${time}s`);
      return frame;
    });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]]) {
      let sum = 0;
      for (let i = 0; i < frames[a].length; i++) sum += Math.abs(frames[a][i] - frames[b][i]);
      const mad = sum / frames[a].length;
      result.frameDiffs.push({ fromSec: times[a], toSec: times[b], mad });
      result.maxMad = Math.max(result.maxMad, mad);
      if (mad >= minMad) result.differentFramePairs++;
    }
    if (result.maxMad < minMad) result.errors.push('视频多时间点画面几乎无变化，疑似单张静图导出，非多幕动画 MV');
  }
} catch (error) { result.errors.push(error.message); }
result.ok = result.errors.length === 0;
console.log(JSON.stringify(result, null, options['--json'] ? undefined : 2));
process.exitCode = result.ok ? 0 : 1;
