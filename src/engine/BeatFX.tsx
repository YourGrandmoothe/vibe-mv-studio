import React from 'react';
import { clamp, hash2d } from './pixelDraw';
import type { BeatGrid, BeatSample, SceneMood, VibeFxConfig } from './types';

function latestEventDecay(times: readonly number[], timeSec: number, decayRate: number): number {
  let pulse = 0;
  for (let i = 0; i < times.length; i++) {
    const dt = timeSec - times[i];
    if (dt >= 0 && dt < 0.45) {
      const p = Math.exp(-dt * decayRate);
      if (p > pulse) pulse = p;
    }
  }
  return clamp(pulse, 0, 1);
}

export function sampleBeatGrid(beats: BeatGrid, timeSec: number): BeatSample {
  const beatDur = 60 / (beats.bpm || 110);
  const beatFloat = Math.max(0, timeSec) / beatDur;
  const beatIndex = Math.floor(beatFloat);
  const beatPhase = beatFloat - beatIndex;

  const kickPulse = latestEventDecay(beats.kicks, timeSec, 11.5);
  const snarePulse = latestEventDecay(beats.snares, timeSec, 15.0);

  let climaxLevel = 0;
  for (const r of beats.climaxRanges) {
    if (timeSec >= r.startSec && timeSec <= r.endSec) {
      const fadeIn = clamp((timeSec - r.startSec) / 0.35, 0, 1);
      const fadeOut = clamp((r.endSec - timeSec) / 0.35, 0, 1);
      climaxLevel = Math.max(climaxLevel, r.intensity * fadeIn * fadeOut);
    }
  }

  let impactFlash = 0;
  let impactGlitch = 0;
  let heavyDrop = 0;
  if (beats.impacts) {
    for (const imp of beats.impacts) {
      const dt = timeSec - imp.timeSec;
      if (dt < 0) continue;
      if (imp.kind === 'flash' && dt < 0.085) {
        impactFlash = Math.max(impactFlash, imp.intensity * (1 - dt / 0.085));
      } else if (imp.kind === 'glitch' && dt < 0.22) {
        impactGlitch = Math.max(impactGlitch, imp.intensity * Math.exp(-dt * 14));
      } else if (imp.kind === 'heavy_drop' && dt < 0.5) {
        heavyDrop = Math.max(heavyDrop, imp.intensity * Math.exp(-dt * 7.5));
        if (dt < 0.065) {
          impactFlash = Math.max(impactFlash, imp.intensity * 0.9 * (1 - dt / 0.065));
        }
      }
    }
  }

  let energy = 0.45 + kickPulse * 0.35 + snarePulse * 0.2 + climaxLevel * 0.25;
  if (beats.energyCurve && beats.energyCurve.length > 0) {
    const hz = beats.energySampleHz ?? 10;
    const idx = clamp(Math.floor(timeSec * hz), 0, beats.energyCurve.length - 1);
    energy = beats.energyCurve[idx];
  }

  return {
    kickPulse,
    snarePulse,
    climaxLevel,
    impactFlash: clamp(impactFlash, 0, 1),
    impactGlitch: clamp(impactGlitch, 0, 1),
    heavyDrop: clamp(heavyDrop, 0, 1),
    energy: clamp(energy, 0, 1),
    beatIndex,
    beatPhase,
  };
}

function parseRgbTriplet(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(trimmed)) return trimmed;
  const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) return `${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}`;
  const hex = trimmed.replace(/^#/, '');
  if (hex.length === 3 && /^[0-9a-f]+$/i.test(hex)) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (hex.length >= 6 && /^[0-9a-f]+$/i.test(hex.slice(0, 6))) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return fallback;
}

interface MoodDefaults {
  isHighEnergy: boolean;
  isGlitchHeavy: boolean;
  shakeScale: number;
  chromaScale: number;
  glitchScale: number;
  scanlineOpacity: number;
  vignetteStrength: number;
  vignetteRgb: string;
  warmGlowColor?: string;
  chromaLeftRgb: string;
  chromaRightRgb: string;
  glitchPrimary: string;
  glitchSecondary: string;
}

function resolveMoodDefaults(mood: SceneMood | string): MoodDefaults {
  switch (mood) {
    case 'warm':
      return {
        isHighEnergy: false,
        isGlitchHeavy: false,
        shakeScale: 0.55,
        chromaScale: 0.45,
        glitchScale: 0.35,
        scanlineOpacity: 0.25,
        vignetteStrength: 0.78,
        vignetteRgb: '26, 12, 6',
        warmGlowColor: 'rgba(255, 148, 56, 0.18)',
        chromaLeftRgb: '255, 138, 42',
        chromaRightRgb: '253, 224, 71',
        glitchPrimary: 'rgba(255, 148, 56, 0.26)',
        glitchSecondary: 'rgba(253, 224, 71, 0.24)',
      };
    case 'dreamy':
      return {
        isHighEnergy: false,
        isGlitchHeavy: false,
        shakeScale: 0.42,
        chromaScale: 0.52,
        glitchScale: 0.25,
        scanlineOpacity: 0.22,
        vignetteStrength: 0.72,
        vignetteRgb: '14, 10, 28',
        warmGlowColor: 'rgba(196, 181, 253, 0.18)',
        chromaLeftRgb: '244, 114, 182',
        chromaRightRgb: '125, 211, 252',
        glitchPrimary: 'rgba(244, 114, 182, 0.24)',
        glitchSecondary: 'rgba(125, 211, 252, 0.24)',
      };
    case 'nightmare':
      return {
        isHighEnergy: true,
        isGlitchHeavy: true,
        shakeScale: 1.25,
        chromaScale: 1.28,
        glitchScale: 1.25,
        scanlineOpacity: 0.68,
        vignetteStrength: 1.28,
        vignetteRgb: '24, 4, 22',
        warmGlowColor: 'rgba(192, 38, 211, 0.16)',
        chromaLeftRgb: '255, 24, 86',
        chromaRightRgb: '192, 38, 211',
        glitchPrimary: 'rgba(255, 24, 86, 0.42)',
        glitchSecondary: 'rgba(192, 38, 211, 0.38)',
      };
    case 'surreal':
      return {
        isHighEnergy: false,
        isGlitchHeavy: true,
        shakeScale: 0.85,
        chromaScale: 1.15,
        glitchScale: 0.9,
        scanlineOpacity: 0.42,
        vignetteStrength: 0.95,
        vignetteRgb: '12, 8, 28',
        warmGlowColor: 'rgba(56, 189, 248, 0.16)',
        chromaLeftRgb: '168, 85, 247',
        chromaRightRgb: '34, 211, 238',
        glitchPrimary: 'rgba(168, 85, 247, 0.34)',
        glitchSecondary: 'rgba(34, 211, 238, 0.34)',
      };
    default:
      return {
        isHighEnergy: mood === 'climax' || mood === 'arcade',
        isGlitchHeavy: mood === 'glitch' || mood === 'climax' || mood === 'arcade',
        shakeScale: 1.0,
        chromaScale: 1.0,
        glitchScale: 1.0,
        scanlineOpacity: 0.48,
        vignetteStrength: 0.95,
        vignetteRgb: '2, 4, 10',
        warmGlowColor: undefined,
        chromaLeftRgb: '255, 32, 72',
        chromaRightRgb: '34, 211, 238',
        glitchPrimary: 'rgba(255, 42, 75, 0.34)',
        glitchSecondary: 'rgba(56, 189, 248, 0.32)',
      };
  }
}

export interface BeatFXProps {
  frame: number;
  timeSec: number;
  beat: BeatSample;
  mood: SceneMood | string;
  sceneCutPulse: number;
  transitionFlash?: number;
  intensityBoost?: number;
  /** Output composition width (default: 1920) */
  width?: number;
  /** Output composition height (default: 1080) */
  height?: number;
  /** Optional per-song atmosphere overrides */
  vibeFx?: VibeFxConfig;
  children: React.ReactNode;
}

/**
 * Beat-synchronized post-processing layer with multi-vibe atmosphere tuning:
 * - Deterministic kick micro-shake & climax heavy shake
 * - Heavy-beat dual-tone chromatic aberration pulse
 * - Snare glitch horizontal scan bars
 * - Deterministic analog 35mm film grain + soft atmospheric light-leak bloom
 * - Customizable CRT scanlines + tinted cinematic vignette
 * - 2-3 frame white flash on drop impacts
 */
export const BeatFX: React.FC<BeatFXProps> = ({
  frame,
  beat,
  mood,
  sceneCutPulse,
  transitionFlash = 0,
  intensityBoost = 0,
  width = 1920,
  height = 1080,
  vibeFx,
  children,
}) => {
  const moodDefaults = resolveMoodDefaults(mood);
  const isClimax = moodDefaults.isHighEnergy;
  const boost = clamp(intensityBoost, 0, 1);

  const shakeScale = clamp(vibeFx?.shakeScale ?? moodDefaults.shakeScale, 0, 2.5);
  const chromaScale = clamp(vibeFx?.chromaScale ?? moodDefaults.chromaScale, 0, 2.5);
  const glitchScale = clamp(vibeFx?.glitchScale ?? moodDefaults.glitchScale, 0, 2.5);
  const scanlineOpacity = clamp(vibeFx?.scanlineOpacity ?? moodDefaults.scanlineOpacity, 0, 1);
  const vignetteStrength = clamp(vibeFx?.vignetteStrength ?? moodDefaults.vignetteStrength, 0, 1.6);
  const vignetteRgb = parseRgbTriplet(vibeFx?.vignetteColor, moodDefaults.vignetteRgb);
  const grainOpacity = clamp(vibeFx?.grainOpacity ?? 0, 0, 1);
  const warmGlowColor = vibeFx?.warmGlowColor ?? moodDefaults.warmGlowColor;
  const warmGlowOpacity = clamp(vibeFx?.warmGlowOpacity ?? 1, 0, 1);

  const chromaLeftRgb = parseRgbTriplet(vibeFx?.chromaLeftColor, moodDefaults.chromaLeftRgb);
  const chromaRightRgb = parseRgbTriplet(vibeFx?.chromaRightColor, moodDefaults.chromaRightRgb);
  const glitchPrimary = vibeFx?.glitchPrimaryColor ?? moodDefaults.glitchPrimary;
  const glitchSecondary = vibeFx?.glitchSecondaryColor ?? moodDefaults.glitchSecondary;

  const baseShakeAmp =
    beat.kickPulse * (isClimax ? 9.5 + boost * 6.5 : 3.2 + boost * 3.0) +
    beat.heavyDrop * (16.0 + boost * 6.0) +
    beat.impactGlitch * 7.0 +
    sceneCutPulse * 6.0;
  const shakeAmp = baseShakeAmp * shakeScale;

  const rx = (hash2d(frame, 17, 4201) - 0.5) * 2;
  const ry = (hash2d(frame, 53, 4201) - 0.5) * 2;
  const tx = Math.round(rx * shakeAmp);
  const ty = Math.round(ry * shakeAmp * 0.72);
  const scale =
    1 +
    (beat.kickPulse * (isClimax ? 0.012 + boost * 0.01 : 0.004) +
      beat.heavyDrop * (0.018 + boost * 0.01)) *
      Math.min(1.5, shakeScale);

  const rawChroma =
    beat.kickPulse * (isClimax ? 0.65 + boost * 0.35 : 0.22 + boost * 0.25) +
    beat.heavyDrop * 0.95 +
    beat.impactGlitch * 0.7 +
    boost * 0.32;
  const chromaStrength = clamp(rawChroma * chromaScale, 0, 1);
  const chromaPx = Math.round(
    chromaStrength * (isClimax ? 9 + boost * 9 : 4 + boost * 4) * Math.min(1.6, Math.max(0.5, chromaScale)),
  );

  const rawGlitch =
    beat.snarePulse * (moodDefaults.isGlitchHeavy ? 0.85 : 0.38) +
    beat.impactGlitch +
    sceneCutPulse * 0.9;
  const glitchLevel = clamp(rawGlitch * glitchScale, 0, 1);

  const glitchStrips = React.useMemo(() => {
    if (glitchLevel < 0.28) return [];
    const count = glitchLevel > 0.72 ? 6 : 3;
    const arr: Array<{
      top: number;
      height: number;
      left: number;
      width: number;
      color: string;
      opacity: number;
    }> = [];
    for (let i = 0; i < count; i++) {
      const h1 = hash2d(frame, i * 11 + 3, 991);
      const h2 = hash2d(frame, i * 11 + 5, 991);
      const h3 = hash2d(frame, i * 11 + 7, 991);
      arr.push({
        top: Math.floor(h1 * Math.max(100, height - 160)),
        height: 4 + Math.floor(h2 * 16),
        left: Math.floor((h3 - 0.15) * Math.round(width * 0.28)),
        width: Math.round(width * 0.17) + Math.floor(h2 * Math.round(width * 0.8)),
        color: i % 2 === 0 ? glitchPrimary : glitchSecondary,
        opacity: clamp(glitchLevel * 0.85, 0, 0.75),
      });
    }
    return arr;
  }, [frame, glitchLevel, glitchPrimary, glitchSecondary, width, height]);

  const flashOpacity = clamp(
    beat.impactFlash * 0.78 + sceneCutPulse * 0.16 + transitionFlash * 0.92,
    0,
    0.94,
  );

  const midAlpha = clamp(0.46 * vignetteStrength, 0, 0.88).toFixed(3);
  const edgeAlpha = clamp(0.78 * vignetteStrength, 0, 0.96).toFixed(3);
  const innerRadiusPct = Math.round(clamp(56 - (vignetteStrength - 1) * 14, 38, 68));

  const grainSeed = (Math.floor(frame / 2) % 24) + 1;
  const grainFilterId = `beatfx-grain-${grainSeed}`;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        backgroundColor: '#04060c',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>

      {warmGlowColor && warmGlowOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(ellipse at 50% 16%, ${warmGlowColor} 0%, transparent 66%), radial-gradient(ellipse at 16% 84%, ${warmGlowColor} 0%, transparent 56%)`,
            opacity: clamp(warmGlowOpacity * (0.86 + beat.kickPulse * 0.24), 0, 1),
            mixBlendMode: 'screen',
          }}
        />
      )}

      {chromaPx > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            boxShadow: `inset ${chromaPx}px 0 ${chromaPx * 2}px rgba(${chromaLeftRgb}, ${(
              chromaStrength * 0.42
            ).toFixed(3)}), inset -${chromaPx}px 0 ${chromaPx * 2}px rgba(${chromaRightRgb}, ${(
              chromaStrength * 0.42
            ).toFixed(3)})`,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {glitchStrips.map((strip, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            top: strip.top,
            left: strip.left,
            width: strip.width,
            height: strip.height,
            background: strip.color,
            opacity: strip.opacity,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
          }}
        />
      ))}

      {grainOpacity > 0.005 && (
        <svg
          width={width}
          height={height}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: grainOpacity,
            mixBlendMode: 'overlay',
          }}
        >
          <filter id={grainFilterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves={2}
              stitchTiles="stitch"
              seed={grainSeed}
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
        </svg>
      )}

      {scanlineOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.16) 0px, rgba(0, 0, 0, 0.16) 1px, transparent 1px, transparent 4px)',
            opacity: scanlineOpacity,
          }}
        />
      )}

      {vignetteStrength > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) ${innerRadiusPct}%, rgba(${vignetteRgb}, ${midAlpha}) 86%, rgba(${vignetteRgb}, ${edgeAlpha}) 100%)`,
          }}
        />
      )}

      {flashOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundColor: '#ffffff',
            opacity: flashOpacity,
          }}
        />
      )}
    </div>
  );
};
