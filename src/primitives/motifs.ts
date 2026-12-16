import {
  type PixelBuffer,
  type RGB,
  clamp,
  hash2d,
  lerp,
  lerpRgb,
  mulberry32,
} from '../engine/pixelDraw';

export interface DestinyThreadOpts {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  timeSec: number;
  beatPulse?: number;
  primaryColor?: RGB;
  secondaryColor?: RGB;
  waveAmp?: number;
  thickness?: number;
  sparkCount?: number;
  seed?: number;
}

/**
 * Luminous undulating destiny thread with dual-tone glow and orbiting stardust sparks.
 * 发光命运丝线：清晰主丝 + 双色光晕 + 漂浮光尘。
 */
export function drawDestinyThread(pb: PixelBuffer, opts: DestinyThreadOpts): void {
  const {
    x0,
    y0,
    x1,
    y1,
    timeSec,
    beatPulse = 0,
    primaryColor = [56, 189, 248],
    secondaryColor = [244, 114, 182],
    waveAmp = 12,
    thickness = 1,
    sparkCount = 14,
    seed = 512,
  } = opts;

  const steps = 42;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  let prevX = x0;
  let prevY = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const env = Math.sin(t * Math.PI);
    const wave =
      Math.sin(t * Math.PI * 2.5 - timeSec * 4.2 + seed) * waveAmp * env +
      Math.cos(t * Math.PI * 5.0 + timeSec * 2.4) * (waveAmp * 0.25) * env;
    const px = lerp(x0, x1, t) + nx * wave;
    const py = lerp(y0, y1, t) + ny * wave;
    const col = lerpRgb(primaryColor, secondaryColor, t);

    pb.drawThickLine(prevX, prevY, px, py, thickness + 2, col, 0.2 + beatPulse * 0.14, true);
    pb.drawThickLine(prevX, prevY, px, py, thickness, col, 0.72, true);
    pb.drawLine(prevX, prevY, px, py, [252, 253, 255], 0.92, true);
    prevX = px;
    prevY = py;
  }

  for (let i = 0; i < sparkCount; i++) {
    const t = (hash2d(i, 1, seed) + timeSec * 0.16) % 1;
    const spread = (hash2d(i, 2, seed) - 0.5) * 20;
    const sx = lerp(x0, x1, t) + nx * spread;
    const sy = lerp(y0, y1, t) + ny * spread + Math.sin(timeSec * 4 + i) * 3;
    const col = i % 2 === 0 ? primaryColor : secondaryColor;
    pb.addPx(sx, sy, col, 0.85);
    pb.addPx(sx + 1, sy, [255, 255, 255], 0.45);
  }
}

export interface MagneticArcOpts {
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
  timeSec: number;
  beatPulse?: number;
  leftColor?: RGB;
  rightColor?: RGB;
  arcCount?: number;
  planetRadius?: number;
}

/**
 * Dual-pole planetary/magnetic field arcs pulling two luminous orbs toward each other.
 * 双极磁力弧：左右发光星核与多层弯曲磁力弧线。
 */
export function drawMagneticArc(pb: PixelBuffer, opts: MagneticArcOpts): void {
  const {
    leftX,
    leftY,
    rightX,
    rightY,
    timeSec,
    beatPulse = 0,
    leftColor = [56, 189, 248],
    rightColor = [244, 114, 182],
    arcCount = 5,
    planetRadius = 18,
  } = opts;

  const mx = (leftX + rightX) * 0.5;
  const my = (leftY + rightY) * 0.5;

  // Dual core halos
  pb.ditherRadialGlow(leftX, leftY, planetRadius * 2.2, leftColor, 0.58 + beatPulse * 0.18, true);
  pb.ditherRadialGlow(rightX, rightY, planetRadius * 2.2, rightColor, 0.58 + beatPulse * 0.18, true);

  // Magnetic field lines curving between poles
  for (let i = 0; i < arcCount; i++) {
    const rank = i - (arcCount - 1) * 0.5;
    const bend = rank * 22 + Math.sin(timeSec * 4.5 + i) * 4;
    const col = lerpRgb(leftColor, rightColor, i / Math.max(1, arcCount - 1));
    pb.drawQuadraticCurve(leftX, leftY, mx, my + bend, rightX, rightY, col, {
      steps: 32,
      thickness: i === Math.floor(arcCount / 2) ? 1 : 0,
      alpha: 0.72 + beatPulse * 0.2,
      additive: true,
    });
  }

  // Solid luminous orb cores with crisp crescent rim
  pb.fillCircle(leftX, leftY, planetRadius, [14, 24, 48]);
  pb.fillCircle(leftX + 2, leftY - 2, planetRadius - 3, leftColor, 0.85);
  pb.fillCircle(leftX + 4, leftY - 4, planetRadius * 0.42, [240, 252, 255], 0.9);
  pb.drawCircle(leftX, leftY, planetRadius, [224, 246, 255], 0.85);

  pb.fillCircle(rightX, rightY, planetRadius, [38, 14, 34]);
  pb.fillCircle(rightX - 2, rightY - 2, planetRadius - 3, rightColor, 0.85);
  pb.fillCircle(rightX - 4, rightY - 4, planetRadius * 0.42, [255, 240, 248], 0.9);
  pb.drawCircle(rightX, rightY, planetRadius, [255, 224, 240], 0.85);
}

export interface MirrorCracksOpts {
  cx: number;
  cy: number;
  radius?: number;
  rays?: number;
  crackColor?: RGB;
  glowColor?: RGB;
  seed?: number;
}

/**
 * Shattered mirror radial fracture web with crisp specular highlights.
 * 破碎镜面放射裂纹。
 */
export function drawMirrorCracks(pb: PixelBuffer, opts: MirrorCracksOpts): void {
  const {
    cx,
    cy,
    radius = 120,
    rays = 11,
    crackColor = [235, 248, 255],
    glowColor = [125, 211, 252],
    seed = 307,
  } = opts;

  const rng = mulberry32(seed);
  const endpoints: Array<[number, number]> = [];

  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const len = radius * (0.62 + rng() * 0.45);
    const midX = cx + Math.cos(angle + 0.08) * (len * 0.48);
    const midY = cy + Math.sin(angle + 0.08) * (len * 0.48);
    const endX = cx + Math.cos(angle) * len;
    const endY = cy + Math.sin(angle) * len;

    pb.drawLine(cx, cy, midX, midY, glowColor, 0.45, true);
    pb.drawLine(cx, cy, midX, midY, crackColor, 0.95);
    pb.drawLine(midX, midY, endX, endY, crackColor, 0.85);
    endpoints.push([midX, midY]);
  }

  // Concentric spider-web cross cracks
  for (let i = 0; i < endpoints.length; i++) {
    const a = endpoints[i];
    const b = endpoints[(i + 1) % endpoints.length];
    if (i % 2 === 0) {
      pb.drawLine(a[0], a[1], b[0], b[1], crackColor, 0.58);
    }
  }

  pb.ditherRadialGlow(cx, cy, 16, glowColor, 0.65, true);
  pb.fillCircle(cx, cy, 2, [255, 255, 255]);
}

export interface SpinningVinylOpts {
  cx: number;
  cy: number;
  radius: number;
  timeSec: number;
  beatPulse?: number;
  labelColor?: RGB;
  rimHighlight?: RGB;
  showTonearm?: boolean;
}

/**
 * Rotating high-contrast vinyl record with spinning specular grooves and metallic tonearm.
 * 旋转黑胶唱片与唱针。
 */
export function drawSpinningVinyl(pb: PixelBuffer, opts: SpinningVinylOpts): void {
  const {
    cx,
    cy,
    radius,
    timeSec,
    beatPulse = 0,
    labelColor = [245, 158, 11],
    rimHighlight = [226, 232, 240],
    showTonearm = true,
  } = opts;

  const angle = timeSec * 2.4;

  // Disc base & outer rim
  pb.fillCircle(cx, cy, radius + 2, [5, 7, 12]);
  pb.fillCircle(cx, cy, radius, [18, 20, 28]);
  pb.drawCircle(cx, cy, radius, rimHighlight, 0.55);

  // Concentric vinyl grooves
  for (let r = Math.floor(radius * 0.42); r < radius - 2; r += 4) {
    pb.drawCircle(cx, cy, r, [34, 38, 52], 0.72);
  }

  // Rotating diagonal specular sheen across disc
  const sheenA = angle;
  for (let k = -1; k <= 1; k += 2) {
    const sx = cx + Math.cos(sheenA) * radius * 0.72 * k;
    const sy = cy + Math.sin(sheenA) * radius * 0.72 * k;
    pb.drawThickLine(cx, cy, sx, sy, 2, rimHighlight, 0.14 + beatPulse * 0.08, true);
  }

  // Center label & spindle hole
  const labelR = Math.max(8, Math.round(radius * 0.34));
  pb.fillCircle(cx, cy, labelR, labelColor);
  pb.drawCircle(cx, cy, labelR - 2, [255, 248, 220], 0.65);
  // Label rotation dot
  pb.fillCircle(
    cx + Math.cos(angle) * (labelR * 0.58),
    cy + Math.sin(angle) * (labelR * 0.58),
    2,
    [255, 255, 255],
  );
  pb.fillCircle(cx, cy, 3, [8, 10, 16]);

  // Metallic tonearm
  if (showTonearm) {
    const pivotX = cx + radius + 14;
    const pivotY = cy - radius * 0.65;
    const needleX = cx + radius * 0.52;
    const needleY = cy + radius * 0.25 + Math.sin(timeSec * 6) * 0.8;
    pb.fillCircle(pivotX, pivotY, 6, [52, 60, 76]);
    pb.drawCircle(pivotX, pivotY, 6, rimHighlight, 0.75);
    pb.drawThickLine(pivotX, pivotY, needleX + 4, needleY - 6, 1, [160, 174, 192]);
    pb.drawThickLine(needleX + 4, needleY - 6, needleX, needleY, 1, rimHighlight);
    pb.addPx(needleX, needleY, labelColor, 0.95);
  }
}

export interface GlowingPhoneBeamOpts {
  cx: number;
  cy: number;
  timeSec: number;
  beatPulse?: number;
  beamColor?: RGB;
  screenColor?: RGB;
}

/**
 * Tilted glowing smartphone hero prop casting an upward holographic signal beam.
 * 发光手机屏幕与讯号光束。
 */
export function drawGlowingPhoneBeam(pb: PixelBuffer, opts: GlowingPhoneBeamOpts): void {
  const {
    cx,
    cy,
    timeSec,
    beatPulse = 0,
    beamColor = [34, 211, 238],
    screenColor = [224, 250, 255],
  } = opts;

  // Upward signal cone
  pb.fillPolygon(
    [
      [cx - 10, cy - 8],
      [cx + 10, cy - 8],
      [cx + 58, cy - 92],
      [cx - 58, cy - 92],
    ],
    beamColor,
    0.16 + beatPulse * 0.08,
    true,
  );

  // Ascending signal rings
  for (let i = 0; i < 4; i++) {
    const phase = (timeSec * 0.8 + i * 0.25) % 1;
    const ry = cy - 14 - phase * 76;
    const rx = 10 + phase * 38;
    pb.drawLine(cx - rx, ry, cx + rx, ry, beamColor, (1 - phase) * 0.72, true);
  }

  // Phone body + glowing screen
  pb.ditherRadialGlow(cx, cy, 34, beamColor, 0.55 + beatPulse * 0.18, true);
  pb.fillRect(cx - 15, cy - 22, 30, 44, [10, 14, 26]);
  pb.strokeRect(cx - 15, cy - 22, 30, 44, beamColor, 0.85);
  pb.fillRect(cx - 12, cy - 18, 24, 34, screenColor, 0.94);
  // Crisp minimalist chat bars inside screen
  pb.fillRect(cx - 9, cy - 12, 13, 4, beamColor, 0.85);
  pb.fillRect(cx - 4, cy - 4, 13, 4, [244, 114, 182], 0.85);
  pb.fillRect(cx - 9, cy + 4, 10, 4, beamColor, 0.75);
}

export interface TornPaperWallOpts {
  splitX: number;
  timeSec?: number;
  wallColor?: RGB;
  tornEdgeColor?: RGB;
  side?: 'left' | 'right';
  seed?: number;
}

/**
 * Jagged torn paper / dark concrete wall boundary revealing daylight or sky behind.
 * 撕裂纸墙边界。
 */
export function drawTornPaperWall(pb: PixelBuffer, opts: TornPaperWallOpts): void {
  const {
    splitX,
    wallColor = [16, 18, 26],
    tornEdgeColor = [238, 232, 218],
    side = 'left',
    seed = 909,
  } = opts;

  const w = pb.width;
  const h = pb.height;

  for (let y = 0; y < h; y++) {
    const jag =
      Math.sin(y * 0.13 + seed) * 7 +
      Math.cos(y * 0.37) * 3.5 +
      (hash2d(y >> 1, 7, seed) - 0.5) * 6;
    const edgeX = clamp(Math.round(splitX + jag), 4, w - 5);

    if (side === 'left') {
      pb.fillRect(0, y, edgeX, 1, wallColor);
      pb.fillRect(edgeX, y, 4, 1, tornEdgeColor);
      pb.blendPx(edgeX + 4, y, [180, 172, 158], 0.6);
    } else {
      pb.fillRect(edgeX, y, w - edgeX, 1, wallColor);
      pb.fillRect(edgeX - 4, y, 4, 1, tornEdgeColor);
      pb.blendPx(edgeX - 5, y, [180, 172, 158], 0.6);
    }
  }
}

export interface WarmLanternOpts {
  cx: number;
  cy: number;
  timeSec: number;
  beatPulse?: number;
  flameColor?: RGB;
  glowColor?: RGB;
  fireflyCount?: number;
  seed?: number;
}

/**
 * Warm vintage oil lantern with flickering core flame and drifting firefly particles.
 * 暖光油灯与漂浮萤火粒子。
 */
export function drawWarmLanternAndFireflies(pb: PixelBuffer, opts: WarmLanternOpts): void {
  const {
    cx,
    cy,
    timeSec,
    beatPulse = 0,
    flameColor = [255, 240, 182],
    glowColor = [232, 182, 78],
    fireflyCount = 22,
    seed = 808,
  } = opts;

  const flicker = 0.88 + 0.12 * Math.sin(timeSec * 9.5) + beatPulse * 0.15;

  // Warm ambient halo
  pb.ditherRadialGlow(cx, cy, 62 * flicker, glowColor, 0.58, true);
  pb.ditherRadialGlow(cx, cy, 26, flameColor, 0.65, true);

  // Lantern silhouette frame (top cap, glass chamber, bronze base)
  const metal: RGB = [26, 24, 22];
  const bronze: RGB = [138, 102, 46];
  pb.drawLine(cx, cy - 30, cx, cy - 18, bronze);
  pb.fillRect(cx - 10, cy - 18, 20, 4, metal);
  pb.fillRect(cx - 12, cy - 14, 24, 2, bronze);
  pb.fillRect(cx - 8, cy - 12, 16, 22, [255, 222, 138], 0.42);
  pb.strokeRect(cx - 9, cy - 12, 18, 22, metal);
  pb.fillRect(cx - 12, cy + 10, 24, 5, metal);
  pb.fillRect(cx - 9, cy + 15, 18, 3, bronze);

  // Inner flickering flame teardrop
  const flameH = Math.round(7 + Math.sin(timeSec * 12) * 1.4);
  pb.fillEllipse(cx, cy + 1, 3.5, flameH * 0.65, glowColor);
  pb.fillEllipse(cx, cy + 2, 2, flameH * 0.42, flameColor);

  // Floating firefly particles drifting upward
  for (let i = 0; i < fireflyCount; i++) {
    const fx = hash2d(i, 1, seed) * pb.width;
    const fyBase = hash2d(i, 2, seed) * pb.height;
    const fy = (fyBase - timeSec * (5 + hash2d(i, 3, seed) * 8) + pb.height * 4) % pb.height;
    const driftX = fx + Math.sin(timeSec * 1.8 + i * 2.1) * 9;
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(timeSec * 3.4 + i * 1.7));
    pb.addPx(driftX, fy, glowColor, pulse * 0.85);
    if (pulse > 0.75) {
      pb.addPx(driftX, fy - 1, flameColor, 0.55);
      pb.addPx(driftX + 1, fy, flameColor, 0.45);
    }
  }
}
