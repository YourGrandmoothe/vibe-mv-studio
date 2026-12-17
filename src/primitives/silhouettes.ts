import { type PixelBuffer, type RGB, clamp } from '../engine/pixelDraw';

export interface PortraitSilhouetteOpts {
  cx: number;
  baseY: number;
  scale?: number;
  facing?: 'front' | 'back' | 'left' | 'right';
  bodyColor?: RGB;
  rimLeft?: RGB;
  rimRight?: RGB;
  timeSec?: number;
}

/**
 * High-contrast head-and-shoulders silhouette with sculpted neck, collar, and rim lighting.
 * Designed for 1-second readability at 320x180 (zero stick-figures or blobby cloaks).
 * 高对比头肩正/背影剪影。
 */
export function drawPortraitSilhouette(pb: PixelBuffer, opts: PortraitSilhouetteOpts): void {
  const {
    cx,
    baseY,
    scale = 1,
    facing = 'back',
    bodyColor = [8, 11, 20],
    rimLeft = [56, 189, 248],
    rimRight = [244, 114, 182],
    timeSec = 0,
  } = opts;

  const r = (v: number) => Math.round(v * scale);
  const breathe = Math.round(Math.sin(timeSec * 2.4) * 0.8 * scale);
  const y = baseY + breathe;

  // Sculpted tapered jacket shoulders + torso
  pb.fillPolygon(
    [
      [cx - r(28), y],
      [cx - r(26), y - r(22)],
      [cx - r(18), y - r(33)],
      [cx - r(7), y - r(37)],
      [cx + r(7), y - r(37)],
      [cx + r(18), y - r(33)],
      [cx + r(26), y - r(22)],
      [cx + r(28), y],
    ],
    bodyColor,
  );

  // Subtle shoulder collar seam
  pb.fillRect(cx - r(9), y - r(40), r(18), r(5), [
    clamp(bodyColor[0] + 10, 0, 255),
    clamp(bodyColor[1] + 12, 0, 255),
    clamp(bodyColor[2] + 18, 0, 255),
  ]);

  // Distinct neck column
  pb.fillRect(cx - r(5), y - r(47), r(10), r(9), bodyColor);

  // Crisp head & hair silhouette
  const headX = facing === 'left' ? cx - r(2) : facing === 'right' ? cx + r(2) : cx;
  const headY = y - r(57);
  pb.fillEllipse(headX, headY, r(11), r(12), bodyColor);

  // Layered hair crown for recognizable human silhouette
  pb.fillPolygon(
    [
      [headX - r(12), headY - r(1)],
      [headX - r(11), headY - r(10)],
      [headX - r(4), headY - r(14)],
      [headX + r(5), headY - r(13)],
      [headX + r(12), headY - r(8)],
      [headX + r(12), headY + r(1)],
      [headX + r(8), headY - r(3)],
      [headX - r(8), headY - r(3)],
    ],
    bodyColor,
  );

  // Crisp rim lighting separating figure from background
  pb.drawLine(cx - r(26), y - r(22), cx - r(18), y - r(33), rimLeft, 0.92);
  pb.drawLine(cx - r(18), y - r(33), cx - r(7), y - r(37), rimLeft, 0.78);
  pb.drawLine(headX - r(11), headY - r(9), headX - r(12), headY + r(2), rimLeft, 0.88);

  pb.drawLine(cx + r(26), y - r(22), cx + r(18), y - r(33), rimRight, 0.92);
  pb.drawLine(cx + r(18), y - r(33), cx + r(7), y - r(37), rimRight, 0.78);
  pb.drawLine(headX + r(11), headY - r(9), headX + r(12), headY + r(2), rimRight, 0.88);

  if (facing === 'front') {
    // Subtle luminous eye glint for front-facing closeup silhouettes
    pb.fillRect(headX - r(4), headY - r(1), Math.max(2, r(2)), Math.max(1, r(1)), rimLeft, 0.85);
    pb.fillRect(headX + r(2), headY - r(1), Math.max(2, r(2)), Math.max(1, r(1)), rimRight, 0.85);
  }
}

export interface CoupleSilhouetteOpts {
  cx: number;
  baseY: number;
  separation?: number;
  scale?: number;
  bodyColor?: RGB;
  leftRim?: RGB;
  rightRim?: RGB;
  timeSec?: number;
}

/**
 * Two standing/facing high-contrast silhouettes with opposing dual rim lights.
 * 双人剪影。
 */
export function drawCoupleSilhouette(pb: PixelBuffer, opts: CoupleSilhouetteOpts): void {
  const {
    cx,
    baseY,
    separation = 42,
    scale = 0.85,
    bodyColor = [7, 10, 18],
    leftRim = [56, 189, 248],
    rightRim = [244, 114, 182],
    timeSec = 0,
  } = opts;

  const half = Math.round(separation * 0.5);
  drawPortraitSilhouette(pb, {
    cx: cx - half,
    baseY,
    scale,
    facing: 'right',
    bodyColor,
    rimLeft: leftRim,
    rimRight: rightRim,
    timeSec,
  });
  drawPortraitSilhouette(pb, {
    cx: cx + half,
    baseY: baseY + Math.round(2 * scale),
    scale: scale * 0.94,
    facing: 'left',
    bodyColor,
    rimLeft: leftRim,
    rimRight: rightRim,
    timeSec: timeSec + 0.8,
  });
}

export interface ReachingHandOpts {
  cx: number;
  cy: number;
  openAmount?: number;
  scale?: number;
  handColor?: RGB;
  rimColor?: RGB;
}

/**
 * Hero close-up reaching / catching silhouette hand with articulated palm & 5 fingers.
 * 伸手特写剪影。
 */
export function drawReachingHandCloseup(pb: PixelBuffer, opts: ReachingHandOpts): void {
  const {
    cx,
    cy,
    openAmount = 0.75,
    scale = 1,
    handColor = [8, 12, 22],
    rimColor = [125, 211, 252],
  } = opts;

  const r = (v: number) => Math.round(v * scale);
  const spread = clamp(openAmount, 0.1, 1);

  // Forearm & wrist rising naturally from bottom-left
  pb.fillPolygon(
    [
      [cx - r(42), cy + r(64)],
      [cx - r(18), cy + r(18)],
      [cx + r(8), cy + r(22)],
      [cx - r(8), cy + r(68)],
    ],
    handColor,
  );
  pb.drawLine(cx + r(8), cy + r(22), cx - r(8), cy + r(68), rimColor, 0.55);

  // Sculpted organic palm base
  pb.fillPolygon(
    [
      [cx - r(20), cy + r(20)],
      [cx - r(23), cy - r(2)],
      [cx - r(12), cy - r(14)],
      [cx + r(11), cy - r(11)],
      [cx + r(16), cy + r(8)],
      [cx + r(7), cy + r(23)],
    ],
    handColor,
  );

  // Five articulated tapered silhouette fingers (fuller width + outer star-facing rim only)
  const fingers: Array<{
    bx: number;
    by: number;
    mx: number;
    my: number;
    tx: number;
    ty: number;
    wBase: number;
    wTip: number;
  }> = [
    // Thumb
    { bx: -18, by: 6, mx: -28 - spread * 2, my: -3 - spread * 2, tx: -34 - spread * 3, ty: -12 - spread * 4, wBase: 3.4, wTip: 2.2 },
    // Index
    { bx: -14, by: -10, mx: -17 - spread * 2, my: -23 - spread * 2, tx: -18 - spread * 4, ty: -35 - spread * 4, wBase: 3.0, wTip: 2.0 },
    // Middle
    { bx: -4, by: -13, mx: -4 - spread, my: -27 - spread * 2, tx: -2 - spread, ty: -40 - spread * 4, wBase: 3.2, wTip: 2.0 },
    // Ring
    { bx: 5, by: -11, mx: 8 + spread * 2, my: -24 - spread * 2, tx: 12 + spread * 3, ty: -35 - spread * 3, wBase: 3.0, wTip: 1.9 },
    // Pinky
    { bx: 12, by: -4, mx: 18 + spread * 2, my: -14 - spread, tx: 24 + spread * 3, ty: -23 - spread * 2, wBase: 2.6, wTip: 1.7 },
  ];

  for (const f of fingers) {
    const bx = cx + r(f.bx);
    const by = cy + r(f.by);
    const mx = cx + r(f.mx);
    const my = cy + r(f.my);
    const tx = cx + r(f.tx);
    const ty = cy + r(f.ty);
    const wb = Math.max(2, Math.round(f.wBase * scale));
    const wt = Math.max(1, Math.round(f.wTip * scale));
    pb.drawThickLine(bx, by, mx, my, wb, handColor);
    pb.drawThickLine(mx, my, tx, ty, wt, handColor);
    // Crisp right/upper rim highlight along the silhouette contour (not down the center)
    pb.drawLine(bx + wb, by, mx + wt, my, rimColor, 0.72);
    pb.drawLine(mx + wt, my, tx + wt, ty, rimColor, 0.88);
    pb.addPx(tx, ty - 1, [252, 250, 232], 0.9);
  }

  // Rim along upper-right palm contour
  pb.drawLine(cx + r(11), cy - r(11), cx + r(16), cy + r(8), rimColor, 0.78);
  pb.drawLine(cx + r(16), cy + r(8), cx + r(7), cy + r(23), rimColor, 0.55);
}

export interface PixelButterflyOpts {
  cx: number;
  cy: number;
  timeSec: number;
  scale?: number;
  wingPrimary?: RGB;
  wingSecondary?: RGB;
  bodyColor?: RGB;
}

/**
 * Crisp flapping pixel butterfly with luminous wing veins & trailing sparkles.
 * 振翅蝴蝶。
 */
export function drawPixelButterfly(pb: PixelBuffer, opts: PixelButterflyOpts): void {
  const {
    cx,
    cy,
    timeSec,
    scale = 1,
    wingPrimary = [56, 189, 248],
    wingSecondary = [244, 114, 182],
    bodyColor = [14, 18, 34],
  } = opts;

  const flap = 0.42 + 0.58 * Math.abs(Math.sin(timeSec * 7.5));
  const rx = (v: number) => Math.round(v * scale * flap);
  const ry = (v: number) => Math.round(v * scale);

  pb.ditherRadialGlow(cx, cy, Math.round(32 * scale), wingPrimary, 0.45, true);

  for (const dir of [-1, 1] as const) {
    // Upper forewing
    pb.fillPolygon(
      [
        [cx + dir * rx(2), cy - ry(2)],
        [cx + dir * rx(22), cy - ry(18)],
        [cx + dir * rx(28), cy - ry(6)],
        [cx + dir * rx(20), cy + ry(3)],
        [cx + dir * rx(2), cy + ry(2)],
      ],
      wingPrimary,
      0.92,
    );
    // Lower hindwing
    pb.fillPolygon(
      [
        [cx + dir * rx(2), cy + ry(2)],
        [cx + dir * rx(19), cy + ry(4)],
        [cx + dir * rx(16), cy + ry(16)],
        [cx + dir * rx(6), cy + ry(14)],
      ],
      wingSecondary,
      0.92,
    );
    // Crisp white specular wing spots
    pb.fillCircle(cx + dir * rx(17), cy - ry(9), Math.max(1, Math.round(2.2 * scale)), [248, 252, 255], 0.92);
    pb.fillCircle(cx + dir * rx(12), cy + ry(9), Math.max(1, Math.round(1.6 * scale)), [254, 240, 198], 0.88);
  }

  // Body & delicate antennae
  pb.fillRect(cx - 1, cy - ry(7), 3, ry(16), bodyColor);
  pb.drawLine(cx - 1, cy - ry(7), cx - Math.round(6 * scale), cy - ry(14), [240, 250, 255], 0.85);
  pb.drawLine(cx + 1, cy - ry(7), cx + Math.round(6 * scale), cy - ry(14), [240, 250, 255], 0.85);
}

export interface SkyBirdsOpts {
  timeSec: number;
  count?: number;
  centerX?: number;
  centerY?: number;
  color?: RGB;
  wingSpan?: number;
}

/**
 * V-wing pixel bird flock gliding gracefully across clear skies.
 * 晴空飞鸟群。
 */
export function drawSkyBirds(pb: PixelBuffer, opts: SkyBirdsOpts): void {
  const {
    timeSec,
    count = 7,
    centerX = Math.round(pb.width * 0.5),
    centerY = Math.round(pb.height * 0.322),
    color = [18, 28, 48],
    wingSpan = 6,
  } = opts;

  for (let i = 0; i < count; i++) {
    const spreadX = (i - (count - 1) * 0.5) * 22;
    const spreadY = Math.abs(i - (count - 1) * 0.5) * 6 + Math.sin(i * 2.1) * 5;
    const bx = ((centerX + spreadX + timeSec * (14 + (i % 3) * 3)) % (pb.width + 40)) - 20;
    const by = centerY + spreadY + Math.sin(timeSec * 3.2 + i) * 3;
    const flap = Math.round(Math.sin(timeSec * 7.5 + i * 1.3) * 3);
    const span = Math.max(3, wingSpan - (i % 2));

    pb.drawLine(bx - span, by - flap, bx, by + 1, color, 0.95);
    pb.drawLine(bx, by + 1, bx + span, by - flap, color, 0.95);
    pb.drawLine(bx - span + 1, by - flap + 1, bx, by + 2, color, 0.65);
    pb.drawLine(bx, by + 2, bx + span - 1, by - flap + 1, color, 0.65);
  }
}
