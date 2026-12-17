import {
  type PixelBuffer,
  type RGB,
  bayerThreshold,
  clamp,
  hash2d,
  lerpRgb,
} from '../engine/pixelDraw';

export interface StarfieldAuroraOpts {
  timeSec: number;
  skyTop?: RGB;
  skyMid?: RGB;
  skyBottom?: RGB;
  auroraPrimary?: RGB;
  auroraSecondary?: RGB;
  starCount?: number;
  auroraHeight?: number;
  seed?: number;
}

/**
 * Starry night sky + twinkling starfield + undulating dual-tone aurora curtains.
 * 星夜极光幕布：Bayer 渐变夜空 + 确定性闪烁星点 + 丝带状极光幕布。
 */
export function drawStarfieldAurora(pb: PixelBuffer, opts: StarfieldAuroraOpts): void {
  const {
    timeSec,
    skyTop = [5, 8, 22],
    skyMid = [11, 18, 44],
    skyBottom = [22, 20, 56],
    auroraPrimary = [56, 189, 248],
    auroraSecondary = [244, 114, 182],
    starCount = 85,
    auroraHeight = Math.round(pb.height * 0.62),
    seed = 4096,
  } = opts;

  const w = pb.width;
  const h = pb.height;
  pb.ditherRectV(0, 0, w, h, [skyTop, skyMid, skyBottom]);

  // Subtle aurora curtains (2 overlapping sine ribbons)
  for (let x = 0; x < w; x += 2) {
    const nx = x / w;
    const wave1 = Math.sin(nx * 6.5 + timeSec * 0.85) * 14 + Math.cos(nx * 13.0 - timeSec * 0.45) * 6;
    const wave2 = Math.cos(nx * 5.2 - timeSec * 0.65) * 16 + Math.sin(nx * 10.5 + timeSec * 0.5) * 5;
    const base1 = Math.round(h * 0.2) + wave1;
    const base2 = Math.round(h * 0.3) + wave2;

    for (let y = 8; y < auroraHeight; y++) {
      const d1 = Math.abs(y - base1);
      const d2 = Math.abs(y - base2);
      const colMix = clamp(nx + Math.sin(timeSec * 0.4) * 0.15, 0, 1);
      const curtainCol = lerpRgb(auroraPrimary, auroraSecondary, colMix);

      if (d1 < 22) {
        const amp = Math.pow(1 - d1 / 22, 1.8) * (0.28 + 0.12 * Math.sin(nx * 24 + timeSec * 1.4));
        if (amp > bayerThreshold(x, y) * 0.55) {
          pb.addPx(x, y, curtainCol, amp);
          pb.addPx(x + 1, y, curtainCol, amp * 0.9);
        }
      }
      if (d2 < 18) {
        const amp = Math.pow(1 - d2 / 18, 1.9) * 0.22;
        if (amp > bayerThreshold(x, y) * 0.65) {
          pb.addPx(x, y, auroraSecondary, amp);
          pb.addPx(x + 1, y, auroraSecondary, amp * 0.85);
        }
      }
    }
  }

  // Crisp twinkling stars with occasional 4-point pixel sparkles
  for (let i = 0; i < starCount; i++) {
    const sx = Math.floor(hash2d(i, 1, seed) * w);
    const sy = Math.floor(hash2d(i, 2, seed) * (h * 0.72));
    const phase = hash2d(i, 3, seed) * Math.PI * 2;
    const speed = 1.6 + hash2d(i, 4, seed) * 2.8;
    const twinkle = 0.45 + 0.55 * Math.sin(timeSec * speed + phase);
    const tintRoll = hash2d(i, 5, seed);
    const col: RGB =
      tintRoll > 0.78 ? [254, 240, 198] : tintRoll > 0.42 ? [200, 238, 255] : [248, 250, 252];

    pb.addPx(sx, sy, col, twinkle * 0.95);
    if (i % 11 === 0 && twinkle > 0.72) {
      pb.addPx(sx - 1, sy, col, twinkle * 0.45);
      pb.addPx(sx + 1, sy, col, twinkle * 0.45);
      pb.addPx(sx, sy - 1, col, twinkle * 0.45);
      pb.addPx(sx, sy + 1, col, twinkle * 0.45);
    }
  }
}

export interface DaylightSkyOpts {
  timeSec: number;
  sunX?: number;
  sunY?: number;
  skyTop?: RGB;
  skyMid?: RGB;
  skyHorizon?: RGB;
  sunColor?: RGB;
  cloudLight?: RGB;
  cloudShadow?: RGB;
  rayCount?: number;
  cloudCount?: number;
  seed?: number;
}

/**
 * Clear daylight or sunrise sky with radial sunbeams and layered drifting pixel clouds.
 * 晴空流云与日出放射光。
 */
export function drawDaylightSky(pb: PixelBuffer, opts: DaylightSkyOpts): void {
  const {
    timeSec,
    sunX = Math.round(pb.width * 0.725),
    sunY = Math.round(pb.height * 0.29),
    skyTop = [14, 116, 196],
    skyMid = [56, 189, 248],
    skyHorizon = [254, 240, 198],
    sunColor = [255, 244, 180],
    cloudLight = [252, 253, 255],
    cloudShadow = [180, 214, 240],
    rayCount = 10,
    cloudCount = 7,
    seed = 7102,
  } = opts;

  const w = pb.width;
  const h = pb.height;
  pb.ditherRectV(0, 0, w, h, [skyTop, skyMid, skyHorizon]);

  // Radial sunrise light beams
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2 + timeSec * 0.08;
    const a1 = a0 + 0.14;
    const len = Math.hypot(w, h);
    pb.fillPolygon(
      [
        [sunX, sunY],
        [sunX + Math.cos(a0) * len, sunY + Math.sin(a0) * len],
        [sunX + Math.cos(a1) * len, sunY + Math.sin(a1) * len],
      ],
      sunColor,
      0.11,
      true,
    );
  }

  // Sun core + warm Bayer halo
  pb.ditherRadialGlow(sunX, sunY, 54, sunColor, 0.55, true);
  pb.fillCircle(sunX, sunY, 15, [255, 252, 232]);
  pb.drawCircle(sunX, sunY, 16, sunColor, 0.7);

  // Layered drifting pixel clouds
  for (let i = 0; i < cloudCount; i++) {
    const speed = 3.5 + hash2d(i, 1, seed) * 6;
    const rawX = hash2d(i, 2, seed) * (w + 90) + timeSec * speed;
    const cx = (rawX % (w + 90)) - 45;
    const cy = Math.round(h * 0.155) + hash2d(i, 3, seed) * Math.round(h * 0.467);
    const scale = 0.75 + hash2d(i, 4, seed) * 0.75;

    // Cloud underside shadow
    pb.fillEllipse(cx, cy + 4 * scale, 26 * scale, 7 * scale, cloudShadow, 0.9);
    pb.fillEllipse(cx - 12 * scale, cy + 2 * scale, 14 * scale, 7 * scale, cloudShadow, 0.9);
    pb.fillEllipse(cx + 13 * scale, cy + 3 * scale, 15 * scale, 6 * scale, cloudShadow, 0.9);

    // Bright cloud puffs
    pb.fillEllipse(cx, cy, 24 * scale, 8 * scale, cloudLight);
    pb.fillEllipse(cx - 10 * scale, cy - 4 * scale, 13 * scale, 8 * scale, cloudLight);
    pb.fillEllipse(cx + 10 * scale, cy - 3 * scale, 14 * scale, 7 * scale, cloudLight);
    pb.fillEllipse(cx + 1 * scale, cy - 7 * scale, 10 * scale, 6 * scale, cloudLight);
  }
}

export interface StormWindowOpts {
  timeSec: number;
  rainCount?: number;
  dropletCount?: number;
  mullionColor?: RGB;
  rainColor?: RGB;
  highlightColor?: RGB;
  seed?: number;
}

/**
 * Heavy slanted storm rain + window mullion silhouette + glass water droplets & streaks.
 * 暴雨斜雨与窗玻璃水痕。
 */
export function drawStormWindow(pb: PixelBuffer, opts: StormWindowOpts): void {
  const {
    timeSec,
    rainCount = 110,
    dropletCount = 34,
    mullionColor = [8, 11, 18],
    rainColor = [120, 175, 224],
    highlightColor = [220, 242, 255],
    seed = 6401,
  } = opts;

  const w = pb.width;
  const h = pb.height;

  // Exterior heavy diagonal rain
  pb.drawRain(timeSec, {
    count: rainCount,
    windX: -2.6,
    speed: 225,
    color: rainColor,
    highlightColor,
    groundY: h + 10,
    seed,
  });

  // Glass condensation streaks & sliding droplets
  for (let i = 0; i < dropletCount; i++) {
    const dx = Math.floor(hash2d(i, 1, seed) * (w - 20)) + 10;
    const baseY = hash2d(i, 2, seed) * h;
    const slideSpeed = 6 + hash2d(i, 3, seed) * 14;
    const dy = (baseY + timeSec * slideSpeed) % (h + 18) - 8;
    const trailLen = 8 + Math.floor(hash2d(i, 4, seed) * 16);

    pb.drawLine(dx, dy - trailLen, dx, dy, rainColor, 0.34, true);
    pb.fillCircle(dx, dy, 1.4, highlightColor, 0.78, true);
    pb.setPx(dx, dy + 1, [248, 252, 255]);
  }

  // Crisp dark window frame & cross mullions
  pb.fillRect(0, 0, w, 8, mullionColor);
  pb.fillRect(0, h - 10, w, 10, mullionColor);
  pb.fillRect(0, 0, 10, h, mullionColor);
  pb.fillRect(w - 10, 0, 10, h, mullionColor);
  pb.fillRect(Math.floor(w * 0.5) - 3, 0, 6, h, mullionColor);
  pb.fillRect(0, Math.floor(h * 0.54) - 2, w, 5, mullionColor);
  // Subtle edge highlight along glass mullions
  pb.drawLine(Math.floor(w * 0.5) + 3, 8, Math.floor(w * 0.5) + 3, h - 10, rainColor, 0.35, true);
  pb.drawLine(10, Math.floor(h * 0.54) - 3, w - 10, Math.floor(h * 0.54) - 3, highlightColor, 0.3, true);
}

export interface OceanShimmerOpts {
  horizonY: number;
  timeSec: number;
  lightX?: number;
  waterTint?: RGB;
  shimmerColor?: RGB;
  shimmerWidth?: number;
}

/**
 * Real-time ocean reflection + shimmering moonlight/sunlight column across wave crests.
 * 实时海面波光反射。
 */
export function drawOceanShimmer(pb: PixelBuffer, opts: OceanShimmerOpts): void {
  const {
    horizonY,
    timeSec,
    lightX = pb.width * 0.5,
    waterTint = [8, 16, 36],
    shimmerColor = [232, 246, 255],
    shimmerWidth = 44,
  } = opts;

  pb.reflectWater(horizonY, pb.height, timeSec, {
    tint: waterTint,
    darkness: 0.56,
    rippleAmp: 2.4,
    rippleFreq: 0.5,
    neonBoost: 1.32,
  });

  // Horizon hairline highlight
  pb.drawLine(0, horizonY, pb.width, horizonY, shimmerColor, 0.32, true);

  // Shimmering horizontal wave glints fanning out from horizon
  for (let y = Math.floor(horizonY) + 2; y < pb.height; y += 2) {
    const depth = (y - horizonY) / Math.max(1, pb.height - horizonY);
    const halfSpan = 8 + depth * shimmerWidth;
    const waveOffset = Math.sin(y * 0.45 + timeSec * 4.2) * (3 + depth * 6);
    const barW = Math.max(3, Math.round((1 - depth * 0.35) * 14 + Math.sin(y * 0.9 - timeSec * 6.5) * 5));
    const cx = lightX + waveOffset + Math.cos(y * 0.28 + timeSec * 2.4) * (halfSpan * 0.35);
    const alpha = clamp(0.68 - depth * 0.36, 0.14, 0.72);
    pb.fillRect(cx - barW * 0.5, y, barW, 1, shimmerColor, alpha);
  }
}

export interface FilmSprocketsOpts {
  timeSec?: number;
  frameColor?: RGB;
  holeColor?: RGB;
  accentLine?: RGB;
  scrollSpeed?: number;
}

/**
 * Crisp 35mm film sprocket borders along top & bottom (or left & right) edges.
 * 35mm 胶片齿孔框。
 */
export function drawFilmSprockets(pb: PixelBuffer, opts: FilmSprocketsOpts = {}): void {
  const {
    timeSec = 0,
    frameColor = [9, 10, 14],
    holeColor = [215, 224, 236],
    accentLine = [245, 180, 78],
    scrollSpeed = 12,
  } = opts;

  const w = pb.width;
  const h = pb.height;
  const railW = Math.max(10, Math.round(Math.min(w, h) * 0.078));

  // Left & right 35mm sprocket rails
  pb.fillRect(0, 0, railW, h, frameColor);
  pb.fillRect(w - railW, 0, railW, h, frameColor);
  pb.drawLine(railW, 0, railW, h, accentLine, 0.45);
  pb.drawLine(w - railW - 1, 0, w - railW - 1, h, accentLine, 0.45);

  const pitch = 16;
  const offset = Math.floor(timeSec * scrollSpeed) % pitch;
  for (let y = -pitch + offset; y < h + pitch; y += pitch) {
    pb.fillRect(3, y, 8, 9, holeColor, 0.22);
    pb.strokeRect(3, y, 8, 9, holeColor, 0.55);
    pb.fillRect(w - 11, y, 8, 9, holeColor, 0.22);
    pb.strokeRect(w - 11, y, 8, 9, holeColor, 0.55);
  }
}
