import React from 'react';
import { PixelCanvas } from '../../../src/engine/PixelCanvas';
import { type PixelBuffer, type RGB, clamp, lerp, lerpRgb } from '../../../src/engine/pixelDraw';
import type { SceneRenderProps } from '../../../src/engine/types';
import {
  drawCoupleSilhouette,
  drawDestinyThread,
  drawMagneticArc,
  drawOceanShimmer,
  drawPixelButterfly,
  drawPortraitSilhouette,
  drawReachingHandCloseup,
  drawStarfieldAurora,
} from '../../../src/primitives';
import { CassetteEndingCard } from '../../../src/ui';

const CYAN: RGB = [56, 189, 248];
const ROSE: RGB = [244, 114, 182];
const GOLD: RGB = [253, 230, 138];
const WHITE: RGB = [250, 253, 255];

function drawScene01OrbitRise(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;
  const horizonY = 116;

  drawStarfieldAurora(pb, {
    timeSec,
    auroraPrimary: CYAN,
    auroraSecondary: ROSE,
    auroraHeight: 96,
    starCount: 90,
  });

  // Crescent moon glowing softly top-right (carved with true crescent pixel check)
  pb.ditherRadialGlow(256, 34, 34, GOLD, 0.42, true);
  for (let my = -10; my <= 10; my++) {
    for (let mx = -10; mx <= 10; mx++) {
      const inOuter = mx * mx + my * my <= 100;
      const dxCut = mx - 4;
      const dyCut = my + 2;
      const inCut = dxCut * dxCut + dyCut * dyCut <= 78;
      if (inOuter && !inCut) {
        pb.setPx(256 + mx, 34 + my, [254, 248, 224]);
      }
    }
  }

  // Rising orbit thread igniting diagonally across the aurora sky
  const reachX = lerp(96, 304, clamp(sceneProgress * 1.15, 0, 1));
  const reachY = lerp(112, 24, clamp(sceneProgress * 1.15, 0, 1));
  drawDestinyThread(pb, {
    x0: 20,
    y0: 108,
    x1: reachX,
    y1: reachY,
    timeSec,
    beatPulse: beat.kickPulse,
    primaryColor: CYAN,
    secondaryColor: ROSE,
    waveAmp: 13,
    thickness: 1,
    sparkCount: 18,
  });

  // Real-time ocean shimmer reflecting the aurora & orbit line
  drawOceanShimmer(pb, {
    horizonY,
    timeSec,
    lightX: 162,
    waterTint: [7, 14, 34],
    shimmerColor: [186, 230, 253],
    shimmerWidth: 52,
  });

  // Dark pier ledge + lone back-facing silhouette gazing at the rising thread
  pb.fillRect(0, 150, 320, 30, [6, 9, 18]);
  pb.drawLine(0, 150, 320, 150, CYAN, 0.35);
  drawPortraitSilhouette(pb, {
    cx: 158,
    baseY: 160,
    scale: 1.05,
    facing: 'back',
    bodyColor: [6, 9, 18],
    rimLeft: CYAN,
    rimRight: ROSE,
    timeSec,
  });
}

function drawScene02TwinMagnets(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;

  drawStarfieldAurora(pb, {
    timeSec,
    skyTop: [4, 6, 18],
    skyMid: [10, 14, 36],
    skyBottom: [18, 12, 40],
    auroraPrimary: CYAN,
    auroraSecondary: ROSE,
    auroraHeight: 140,
    starCount: 105,
    seed: 202,
  });

  // Twin magnetic worlds drifting closer together on the timeline
  const pull = clamp(sceneProgress, 0, 1);
  const leftX = lerp(62, 108, pull) + Math.round(beat.kickPulse * 3);
  const rightX = lerp(258, 212, pull) - Math.round(beat.kickPulse * 3);
  const cy = 78;

  // Faint orbital ellipses around the pair
  pb.drawCircle(160, cy, 86, CYAN, 0.16);
  pb.drawCircle(160, cy, 62, ROSE, 0.18);

  drawMagneticArc(pb, {
    leftX,
    leftY: cy,
    rightX,
    rightY: cy,
    timeSec,
    beatPulse: beat.kickPulse,
    leftColor: CYAN,
    rightColor: ROSE,
    arcCount: 7,
    planetRadius: 21,
  });

  // Center luminous spark where the two worlds' fields collide
  const sparkR = 14 + pull * 16 + beat.kickPulse * 10;
  pb.ditherRadialGlow(160, cy, sparkR, GOLD, 0.65, true);
  pb.fillCircle(160, cy, 3 + beat.kickPulse * 2, WHITE, 0.95, true);
}

function drawScene03WingSplit(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;

  drawStarfieldAurora(pb, {
    timeSec,
    skyTop: [6, 8, 26],
    skyMid: [14, 16, 46],
    skyBottom: [24, 16, 52],
    auroraPrimary: CYAN,
    auroraSecondary: ROSE,
    auroraHeight: 130,
    starCount: 95,
    seed: 303,
  });

  const cx = 160;
  const cy = 76;

  // Incoming unified orbit line from the left
  drawDestinyThread(pb, {
    x0: 0,
    y0: cy,
    x1: cx - 10,
    y1: cy,
    timeSec,
    beatPulse: beat.kickPulse,
    primaryColor: CYAN,
    secondaryColor: GOLD,
    waveAmp: 5,
    thickness: 1,
    sparkCount: 8,
    seed: 31,
  });

  // Five diverging glowing timelines fanning out to the right
  const fanAngles = [-0.52, -0.26, 0, 0.26, 0.52];
  for (let i = 0; i < fanAngles.length; i++) {
    const ang = fanAngles[i];
    const ex = cx + Math.cos(ang) * 170;
    const ey = cy + Math.sin(ang) * 135;
    const col = lerpRgb(CYAN, ROSE, i / (fanAngles.length - 1));
    pb.drawQuadraticCurve(cx, cy, cx + 65, cy + Math.sin(ang) * 32, ex, ey, col, {
      steps: 26,
      thickness: i === 2 ? 1 : 0,
      alpha: 0.78 + beat.kickPulse * 0.2,
      additive: true,
    });
    // Gliding comet head on each split branch
    const cometT = (sceneProgress * 0.9 + i * 0.14) % 1;
    const kx = lerp(cx + 14, ex, cometT);
    const ky = lerp(cy, ey, cometT);
    pb.fillCircle(kx, ky, 2.2, WHITE, 0.95, true);
    pb.ditherRadialGlow(kx, ky, 9, col, 0.5, true);
  }

  // Hero pixel butterfly dead-center cleaving the timelines
  drawPixelButterfly(pb, {
    cx,
    cy: cy + Math.round(Math.sin(timeSec * 4) * 2),
    timeSec,
    scale: 1.48 + beat.kickPulse * 0.08,
    wingPrimary: CYAN,
    wingSecondary: ROSE,
    bodyColor: [12, 16, 32],
  });
}

function drawScene04CatchStar(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;

  drawStarfieldAurora(pb, {
    timeSec,
    skyTop: [5, 10, 28],
    skyMid: [12, 20, 48],
    skyBottom: [28, 18, 52],
    auroraPrimary: CYAN,
    auroraSecondary: GOLD,
    auroraHeight: 136,
    starCount: 85,
    seed: 404,
  });

  // Falling star descending cleanly into the reaching palm
  const starX = lerp(236, 174, clamp(sceneProgress * 1.1, 0, 1));
  const starY = lerp(24, 62, clamp(sceneProgress * 1.1, 0, 1));

  // Luminous orbit tail sweeping down toward the palm
  drawDestinyThread(pb, {
    x0: 296,
    y0: 8,
    x1: starX,
    y1: starY,
    timeSec,
    beatPulse: beat.kickPulse,
    primaryColor: GOLD,
    secondaryColor: CYAN,
    waveAmp: 8,
    thickness: 1,
    sparkCount: 16,
    seed: 409,
  });

  // Concentric aurora shock-rings pulsing around the caught star
  for (let r = 0; r < 3; r++) {
    const phase = (timeSec * 1.1 + r * 0.33) % 1;
    const rad = 10 + phase * 48;
    pb.drawCircle(starX, starY, rad, r % 2 === 0 ? CYAN : ROSE, (1 - phase) * 0.72);
  }
  pb.ditherRadialGlow(starX, starY, 38 + beat.kickPulse * 12, GOLD, 0.75, true);
  pb.fillCircle(starX, starY, 6 + beat.kickPulse * 2, WHITE, 0.96, true);
  // Crisp 4-point star cross
  pb.drawLine(starX - 14, starY, starX + 14, starY, WHITE, 0.9, true);
  pb.drawLine(starX, starY - 14, starX, starY + 14, WHITE, 0.9, true);

  // Close-up reaching hand rising gently toward the star
  const liftY = lerp(126, 104, clamp(sceneProgress * 1.1, 0, 1));
  drawReachingHandCloseup(pb, {
    cx: 158,
    cy: liftY,
    openAmount: lerp(0.95, 0.45, sceneProgress),
    scale: 1.25,
    handColor: [7, 10, 20],
    rimColor: GOLD,
  });
}

function drawScene05CloudGate(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;
  const w = pb.width;
  const h = pb.height;

  // Deep storm-blue sky parting into a bright sunlit sunrise breach in the center
  pb.ditherRectV(0, 0, w, h, [
    [10, 18, 46],
    [22, 68, 134],
    [82, 178, 232],
    [250, 226, 168],
  ]);

  const cx = 160;
  const floorY = 136;
  const doorW = Math.round(lerp(40, 54, clamp(sceneProgress, 0, 1)) + beat.kickPulse * 4);
  const doorH = 84;
  const doorTop = floorY - doorH;
  const doorLeft = Math.round(cx - doorW * 0.5);

  // Dramatic diagonal volumetric god-rays fanning outward from the glowing doorway
  for (let i = -4; i <= 4; i++) {
    const topX = cx + i * 38;
    const col = Math.abs(i) <= 1 ? WHITE : i % 2 === 0 ? GOLD : CYAN;
    pb.fillPolygon(
      [
        [cx - 8, doorTop + 14],
        [cx + 8, doorTop + 14],
        [topX + 20, 0],
        [topX - 14, 0],
      ],
      col,
      0.16 + beat.kickPulse * 0.08,
      true,
    );
  }

  // Sunlit sky horizon & bright light path spilling forward across the cloud floor
  pb.fillRect(0, floorY, w, h - floorY, [14, 20, 42]);
  pb.fillPolygon(
    [
      [doorLeft, floorY],
      [doorLeft + doorW, floorY],
      [cx + doorW * 1.9, h],
      [cx - doorW * 1.9, h],
    ],
    GOLD,
    0.34 + beat.kickPulse * 0.1,
    true,
  );
  pb.fillPolygon(
    [
      [doorLeft + 6, floorY],
      [doorLeft + doorW - 6, floorY],
      [cx + doorW * 1.1, h],
      [cx - doorW * 1.1, h],
    ],
    WHITE,
    0.42,
    true,
  );

  // Crisp architectural doorway of pure golden-white light (unmistakable rectangular portal!)
  pb.ditherRadialGlow(cx, doorTop + 36, 72 + beat.kickPulse * 14, GOLD, 0.68, true);
  // Dark outer doorframe pillars & beveled lintel for instant 1-second doorway readability
  pb.fillRect(doorLeft - 6, doorTop - 6, doorW + 12, doorH + 6, [12, 16, 34]);
  pb.fillRect(doorLeft - 9, doorTop - 9, doorW + 18, 5, [18, 24, 48]);
  pb.strokeRect(doorLeft - 6, doorTop - 6, doorW + 12, doorH + 6, CYAN, 0.85);
  // Radiant interior light gradient
  pb.ditherRectV(doorLeft, doorTop, doorW, doorH, [
    [255, 253, 242],
    [254, 242, 192],
    [186, 234, 255],
  ]);

  // Converged luminous orbit threads sweeping upward through the open doorway
  drawDestinyThread(pb, {
    x0: 12,
    y0: 132,
    x1: cx - 4,
    y1: doorTop + 18,
    timeSec,
    beatPulse: beat.kickPulse,
    primaryColor: CYAN,
    secondaryColor: GOLD,
    waveAmp: 8,
    thickness: 1,
    sparkCount: 10,
    seed: 501,
  });
  drawDestinyThread(pb, {
    x0: 308,
    y0: 132,
    x1: cx + 4,
    y1: doorTop + 18,
    timeSec,
    beatPulse: beat.kickPulse,
    primaryColor: ROSE,
    secondaryColor: GOLD,
    waveAmp: 8,
    thickness: 1,
    sparkCount: 10,
    seed: 502,
  });

  // Back-facing lone silhouette stepping forward into the glowing threshold
  const stepScale = lerp(0.62, 0.72, clamp(sceneProgress, 0, 1));
  drawPortraitSilhouette(pb, {
    cx,
    baseY: floorY + 2,
    scale: stepScale,
    facing: 'back',
    bodyColor: [10, 14, 28],
    rimLeft: WHITE,
    rimRight: GOLD,
    timeSec,
  });

  // Organic billowing dark storm cloud banks parting left and right (varied puffs, golden-cyan lit rims)
  const shift = Math.round(sceneProgress * 34);
  const cloudDark: RGB = [13, 18, 36];
  const cloudMid: RGB = [26, 36, 66];
  const cloudRim: RGB = [156, 218, 252];
  const leftPuffs: Array<[number, number, number, number]> = [
    [18 - shift, 24, 54, 26],
    [62 - shift, 14, 38, 18],
    [32 - shift, 58, 58, 28],
    [76 - shift, 74, 32, 18],
    [20 - shift, 102, 56, 28],
    [68 - shift, 118, 36, 20],
  ];
  const rightPuffs: Array<[number, number, number, number]> = [
    [302 + shift, 22, 54, 26],
    [258 + shift, 16, 38, 18],
    [288 + shift, 60, 58, 28],
    [244 + shift, 72, 32, 18],
    [300 + shift, 104, 56, 28],
    [252 + shift, 118, 36, 20],
  ];

  for (const [px, py, rx, ry] of leftPuffs) {
    pb.fillEllipse(px + 3, py - 1, rx, ry, cloudRim, 0.7);
    pb.fillEllipse(px + 1, py, rx - 1, ry - 1, cloudMid);
    pb.fillEllipse(px - 3, py + 2, rx - 3, ry - 2, cloudDark);
  }
  for (const [px, py, rx, ry] of rightPuffs) {
    pb.fillEllipse(px - 3, py - 1, rx, ry, cloudRim, 0.7);
    pb.fillEllipse(px - 1, py, rx - 1, ry - 1, cloudMid);
    pb.fillEllipse(px + 3, py + 2, rx - 3, ry - 2, cloudDark);
  }
}

function drawScene06ReunionDome(pb: PixelBuffer, props: SceneRenderProps): void {
  const { timeSec, sceneProgress, beat } = props;
  const horizonY = 114;

  drawStarfieldAurora(pb, {
    timeSec,
    auroraPrimary: CYAN,
    auroraSecondary: ROSE,
    auroraHeight: 108,
    starCount: 95,
    seed: 606,
  });

  // Unified luminous orbit arch spanning peacefully above the reunited pair
  pb.ditherRadialGlow(160, 54, 64, ROSE, 0.28, true);
  pb.ditherRadialGlow(160, 54, 46, CYAN, 0.34, true);
  pb.drawQuadraticCurve(36, 114, 160, 12, 284, 114, CYAN, {
    steps: 44,
    thickness: 2,
    alpha: 0.45 + beat.kickPulse * 0.18,
    additive: true,
  });
  pb.drawQuadraticCurve(36, 114, 160, 12, 284, 114, ROSE, {
    steps: 44,
    thickness: 1,
    alpha: 0.85,
    additive: true,
  });
  pb.drawQuadraticCurve(36, 114, 160, 12, 284, 114, WHITE, {
    steps: 44,
    thickness: 0,
    alpha: 0.92,
    additive: true,
  });

  drawOceanShimmer(pb, {
    horizonY,
    timeSec,
    lightX: 160,
    waterTint: [7, 13, 30],
    shimmerColor: [232, 244, 255],
    shimmerWidth: 56,
  });

  // Horizon pier & reunited couple silhouettes stepping closer
  pb.fillRect(0, 150, 320, 30, [6, 9, 18]);
  pb.drawLine(0, 150, 320, 150, ROSE, 0.35);
  drawCoupleSilhouette(pb, {
    cx: 160,
    baseY: 158,
    separation: lerp(54, 34, clamp(sceneProgress * 1.2, 0, 1)),
    scale: 0.92,
    bodyColor: [6, 9, 18],
    leftRim: CYAN,
    rightRim: ROSE,
    timeSec,
  });
}

export function renderDemoStarlightScene(sceneId: string, props: SceneRenderProps): React.ReactNode {
  return (
    <div style={{ position: 'relative', width: 1920, height: 1080 }}>
      <PixelCanvas
        deps={[sceneId, props.frame]}
        draw={(pb) => {
          switch (sceneId) {
            case 'scene01_orbit_rise':
              drawScene01OrbitRise(pb, props);
              break;
            case 'scene02_twin_magnets':
              drawScene02TwinMagnets(pb, props);
              break;
            case 'scene03_wing_split':
              drawScene03WingSplit(pb, props);
              break;
            case 'scene04_catch_star':
              drawScene04CatchStar(pb, props);
              break;
            case 'scene05_cloud_gate':
              drawScene05CloudGate(pb, props);
              break;
            default:
              drawScene06ReunionDome(pb, props);
              break;
          }
        }}
      />

      {sceneId === 'scene06_reunion_dome' && (
        <CassetteEndingCard
          timeSec={props.timeSec}
          fadeStartSec={20.4}
          fadeDurationSec={0.65}
          durationSec={props.storyboard.durationSec}
          title={props.storyboard.title}
          accentPrimary="#38BDF8"
          accentSecondary="#F472B6"
          footerLabel="END OF DEMO // VIBE-MV-STUDIO"
        />
      )}
    </div>
  );
}
