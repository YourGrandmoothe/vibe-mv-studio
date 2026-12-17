import React from 'react';
import { clamp, hash2d } from './pixelDraw';
import type {
  BeatSample,
  LyricEmphasis,
  LyricLine,
  SubtitleBackdropStyle,
  SubtitleMotionStyle,
  SubtitleTheme,
  SubtitleUnderlineStyle,
} from './types';

export interface RapSubtitleProps {
  lyric: LyricLine | null;
  /** Immediately preceding lyric line for subtle 0.55s Ghost Context Echo */
  prevLyric?: LyricLine | null;
  timeSec: number;
  beat: BeatSample;
  /** Output composition width (default: 1920) */
  width?: number;
  /** Output composition height (default: 1080) */
  height?: number;
  /** Optional per-song subtitle theme */
  theme?: SubtitleTheme;
}

export interface ResolvedSubtitleTheme {
  accentPrimary: string;
  accentSecondary: string;
  glowRgba: string;
  inactiveColor: string;
  activeColor: string;
  highlightTint: string;
  highlightActiveColor: string;
  backdropStyle: SubtitleBackdropStyle;
  backdropTint?: string;
  motionStyle: SubtitleMotionStyle;
  underlineStyle: SubtitleUnderlineStyle;
}

export const DEFAULT_SUBTITLE_THEME: ResolvedSubtitleTheme = {
  accentPrimary: '#38BDF8',
  accentSecondary: '#F472B6',
  glowRgba: 'rgba(56, 189, 248, 0.88)',
  inactiveColor: '#94A3B8',
  activeColor: '#F8FAFC',
  highlightTint: '#BAE6FD',
  highlightActiveColor: '#FFFFFF',
  backdropStyle: 'cinematic',
  motionStyle: 'kinetic',
  underlineStyle: 'beam',
};

export function resolveSubtitleTheme(theme?: SubtitleTheme): ResolvedSubtitleTheme {
  if (!theme) return DEFAULT_SUBTITLE_THEME;
  return {
    accentPrimary: theme.accentPrimary ?? DEFAULT_SUBTITLE_THEME.accentPrimary,
    accentSecondary: theme.accentSecondary ?? DEFAULT_SUBTITLE_THEME.accentSecondary,
    glowRgba: theme.glowRgba ?? DEFAULT_SUBTITLE_THEME.glowRgba,
    inactiveColor: theme.inactiveColor ?? DEFAULT_SUBTITLE_THEME.inactiveColor,
    activeColor: theme.activeColor ?? DEFAULT_SUBTITLE_THEME.activeColor,
    highlightTint: theme.highlightTint ?? DEFAULT_SUBTITLE_THEME.highlightTint,
    highlightActiveColor: theme.highlightActiveColor ?? DEFAULT_SUBTITLE_THEME.highlightActiveColor,
    backdropStyle: theme.backdropStyle ?? DEFAULT_SUBTITLE_THEME.backdropStyle,
    backdropTint: theme.backdropTint,
    motionStyle: theme.motionStyle ?? DEFAULT_SUBTITLE_THEME.motionStyle,
    underlineStyle: theme.underlineStyle ?? DEFAULT_SUBTITLE_THEME.underlineStyle,
  };
}

interface TextSegment {
  text: string;
  isHighlight: boolean;
  charStart: number;
}

function splitHighlightedSegments(text: string, highlights: string[]): TextSegment[] {
  const cleanHighlights = highlights.filter(Boolean);
  if (cleanHighlights.length === 0) {
    return [{ text, isHighlight: false, charStart: 0 }];
  }

  const marked = new Array<boolean>(text.length).fill(false);
  for (const kw of cleanHighlights) {
    let idx = text.indexOf(kw);
    while (idx !== -1) {
      for (let i = idx; i < idx + kw.length; i++) {
        marked[i] = true;
      }
      idx = text.indexOf(kw, idx + kw.length);
    }
  }

  const segments: TextSegment[] = [];
  let i = 0;
  while (i < text.length) {
    const flag = marked[i];
    const start = i;
    while (i < text.length && marked[i] === flag) i++;
    segments.push({ text: text.slice(start, i), isHighlight: flag, charStart: start });
  }
  return segments;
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

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutExpo(t: number): number {
  const x = clamp(t, 0, 1);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutBack(t: number, overshoot = 1.35): number {
  const x = clamp(t, 0, 1);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

function buildBackdropGradient(
  style: SubtitleBackdropStyle,
  customTint?: string,
  isPortrait = false,
): string {
  const presetRgb: Record<SubtitleBackdropStyle, string> = {
    cinematic: '3, 5, 12',
    warm: '18, 9, 5',
    dark: '10, 3, 14',
    minimal: '4, 6, 12',
  };
  const rgb = parseRgbTriplet(customTint, presetRgb[style]);
  const alphaScale = style === 'minimal' ? 0.72 : style === 'dark' ? 1.05 : 1.0;
  if (isPortrait) {
    const a1p = Math.min(0.92, 0.36 * alphaScale).toFixed(3);
    const a2p = Math.min(0.92, 0.68 * alphaScale).toFixed(3);
    const a3p = Math.min(0.94, 0.84 * alphaScale).toFixed(3);
    const a4p = Math.min(0.96, 0.92 * alphaScale).toFixed(3);
    return `linear-gradient(180deg, rgba(${rgb}, 0) 0%, rgba(${rgb}, ${a1p}) 22%, rgba(${rgb}, ${a2p}) 46%, rgba(${rgb}, ${a3p}) 74%, rgba(${rgb}, ${a4p}) 100%)`;
  }
  const a1 = (0.14 * alphaScale).toFixed(3);
  const a2 = (0.46 * alphaScale).toFixed(3);
  const a3 = (0.76 * alphaScale).toFixed(3);
  const a4 = Math.min(0.94, 0.9 * alphaScale).toFixed(3);
  return `linear-gradient(180deg, rgba(${rgb}, 0) 0%, rgba(${rgb}, ${a1}) 28%, rgba(${rgb}, ${a2}) 58%, rgba(${rgb}, ${a3}) 82%, rgba(${rgb}, ${a4}) 100%)`;
}

function computeLineMotion(
  motionStyle: SubtitleMotionStyle,
  elapsed: number,
  remaining: number,
  timeSec: number,
  beat: BeatSample,
): { opacity: number; tx: number; ty: number; scale: number; skewX: number } {
  const frameIdx = Math.floor(timeSec * 60);

  if (motionStyle === 'dreamy') {
    const fadeIn = easeOutCubic(clamp(elapsed / 0.26, 0, 1));
    const fadeOut = easeOutCubic(clamp(remaining / 0.22, 0, 1));
    const floatY = Math.sin(timeSec * 2.1) * 1.5;
    return {
      opacity: Math.min(fadeIn, fadeOut),
      tx: 0,
      ty: (1 - fadeIn) * 13 + floatY,
      scale: 0.985 + fadeIn * 0.015,
      skewX: 0,
    };
  }

  if (motionStyle === 'glitch') {
    const inT = clamp(elapsed / 0.15, 0, 1);
    const fadeIn = clamp(elapsed / 0.08, 0, 1);
    const fadeOut = clamp(remaining / 0.12, 0, 1);
    const entryJitter = 1 - inT;
    const beatJitter = beat.impactGlitch * 0.65 + (beat.snarePulse > 0.72 ? (beat.snarePulse - 0.72) * 1.4 : 0);
    const h1 = hash2d(frameIdx, 19, 773) - 0.5;
    const h2 = hash2d(frameIdx, 43, 773) - 0.5;
    const tx = entryJitter * h1 * 22 + beatJitter * h1 * 7;
    const ty = entryJitter * h2 * 7;
    const skewX = entryJitter * h1 * 9 + beatJitter * h2 * 3.5;
    return {
      opacity: Math.min(fadeIn, fadeOut),
      tx,
      ty,
      scale: 1 + entryJitter * 0.025,
      skewX,
    };
  }

  if (motionStyle === 'sharp') {
    const inT = easeOutExpo(clamp(elapsed / 0.11, 0, 1));
    const fadeIn = clamp(elapsed / 0.07, 0, 1);
    const fadeOut = clamp(remaining / 0.11, 0, 1);
    return {
      opacity: Math.min(fadeIn, fadeOut),
      tx: (1 - inT) * -22,
      ty: (1 - inT) * 3,
      scale: 0.99 + inT * 0.01,
      skewX: (1 - inT) * -4,
    };
  }

  if (motionStyle === 'cinematic') {
    const inT = easeOutCubic(clamp(elapsed / 0.24, 0, 1));
    const fadeIn = clamp(elapsed / 0.2, 0, 1);
    const fadeOut = clamp(remaining / 0.2, 0, 1);
    return {
      opacity: Math.min(fadeIn, fadeOut),
      tx: 0,
      ty: (1 - inT) * 9,
      scale: 0.988 + inT * 0.012,
      skewX: 0,
    };
  }

  // Default: 'kinetic' — crisp elastic pop-in
  const inT = clamp(elapsed / 0.17, 0, 1);
  const elastic = easeOutBack(inT, 1.3);
  const fadeIn = clamp(elapsed / 0.1, 0, 1);
  const fadeOut = clamp(remaining / 0.14, 0, 1);
  return {
    opacity: Math.min(fadeIn, fadeOut),
    tx: 0,
    ty: (1 - elastic) * 14,
    scale: 0.965 + easeOutBack(inT, 1.05) * 0.035,
    skewX: 0,
  };
}

/**
 * Cinema-grade bottom safe-zone karaoke subtitle engine.
 * Supports dual-color keyword sweep underlines, kinetic/dreamy/glitch/sharp/cinematic motion,
 * per-line emotional emphasis, and a subtle 0.55s Ghost Context Echo.
 */
export const RapSubtitle: React.FC<RapSubtitleProps> = ({
  lyric,
  prevLyric = null,
  timeSec,
  beat,
  width = 1920,
  height = 1080,
  theme,
}) => {
  if (!lyric) return null;

  const isPortrait = height > width;
  const resolved = resolveSubtitleTheme(theme);
  const emphasis: LyricEmphasis = lyric.emphasis ?? 'normal';

  const duration = Math.max(0.1, lyric.endSec - lyric.startSec);
  const elapsed = Math.max(0, timeSec - lyric.startSec);
  const remaining = Math.max(0, lyric.endSec - timeSec);
  const progress = clamp(elapsed / duration, 0, 1);

  const motion = computeLineMotion(resolved.motionStyle, elapsed, remaining, timeSec, beat);
  const whisperBreath =
    emphasis === 'whisper' ? 0.86 + Math.sin(timeSec * 3.0) * 0.07 : 1;
  const lineOpacity = clamp(motion.opacity * whisperBreath, 0, 1);

  const primaryRgb = parseRgbTriplet(resolved.accentPrimary, '56, 189, 248');
  const secondaryRgb = parseRgbTriplet(resolved.accentSecondary, '244, 114, 182');

  const highlights = [
    ...(lyric.highlight ? [lyric.highlight] : []),
    ...(lyric.highlights ?? []),
  ];
  const segments = splitHighlightedSegments(lyric.text, highlights);
  const totalChars = Math.max(1, lyric.text.replace(/\s+/g, '').length);
  const litChars = progress * (totalChars + 1.45);

  // Adaptive font sizing so both English & CJK lines fit cleanly inside landscape or portrait safe width
  const visualUnits = Array.from(lyric.text).reduce((sum, ch) => {
    return sum + (/[\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1.65 : 1.0);
  }, 0);
  const textLen = lyric.text.length;
  const baseFontSize = isPortrait
    ? visualUnits > 38
      ? 34
      : visualUnits > 28
        ? 38
        : visualUnits > 18
          ? 44
          : 50
    : textLen > 42
      ? 34
      : textLen > 30
        ? 40
        : textLen > 22
          ? 44
          : 50;
  const fontSize =
    emphasis === 'impact'
      ? baseFontSize + (isPortrait ? 5 : textLen > 28 ? 4 : 6)
      : emphasis === 'whisper'
        ? Math.max(isPortrait ? 30 : 32, baseFontSize - (isPortrait ? 4 : 6))
        : baseFontSize;

  const letterSpacing =
    emphasis === 'impact' ? '0.07em' : emphasis === 'whisper' ? '0.11em' : '0.04em';
  const fontWeight = emphasis === 'whisper' ? 700 : 900;

  const showGhostEcho =
    Boolean(prevLyric) &&
    prevLyric!.text !== lyric.text &&
    elapsed >= 0 &&
    elapsed < 0.55 &&
    lyric.startSec - prevLyric!.endSec <= 3.5;

  const echoT = showGhostEcho ? clamp(elapsed / 0.55, 0, 1) : 1;
  const echoOpacity = showGhostEcho ? 0.26 * Math.pow(1 - echoT, 1.45) : 0;
  const echoDriftY = showGhostEcho ? -18 * easeOutCubic(echoT) : 0;

  const effectiveUnderline: SubtitleUnderlineStyle =
    emphasis === 'impact' && resolved.underlineStyle === 'beam'
      ? 'double'
      : resolved.underlineStyle;

  const baseOutlineShadow =
    '2px 2px 0 #02040a, -2px -2px 0 #02040a, 2px -2px 0 #02040a, -2px 2px 0 #02040a, 0 4px 16px rgba(0, 0, 0, 0.72)';

  const backdropGradient = buildBackdropGradient(
    resolved.backdropStyle,
    resolved.backdropTint,
    isPortrait,
  );

  const impactGlowAlpha =
    emphasis === 'impact' ? (0.16 + beat.kickPulse * 0.22).toFixed(3) : '0';

  let nonSpaceIndex = 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: isPortrait ? Math.round(height * 0.31) : 196,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: isPortrait ? Math.round(height * 0.165) : 28,
        pointerEvents: 'none',
        background: backdropGradient,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: isPortrait ? '6%' : '14%',
          right: isPortrait ? '6%' : '14%',
          bottom: isPortrait ? Math.round(height * 0.14) : 0,
          height: isPortrait ? 220 : 128,
          pointerEvents: 'none',
          background:
            emphasis === 'impact'
              ? `radial-gradient(ellipse at 50% 82%, rgba(${primaryRgb}, ${impactGlowAlpha}) 0%, rgba(2, 4, 10, 0.34) 48%, rgba(2, 4, 10, 0) 76%)`
              : 'radial-gradient(ellipse at 50% 86%, rgba(2, 4, 10, 0.36) 0%, rgba(2, 4, 10, 0) 72%)',
          opacity: lineOpacity,
        }}
      />

      {showGhostEcho && prevLyric && echoOpacity > 0.008 && (
        <div
          style={{
            position: 'relative',
            marginBottom: isPortrait ? 12 : 8,
            maxWidth: isPortrait ? Math.round(width * 0.84) : 1620,
            padding: '0 24px',
            fontFamily: 'var(--font-display)',
            fontSize: isPortrait ? 24 : 22,
            fontWeight: 600,
            letterSpacing: '0.06em',
            lineHeight: 1.2,
            color: resolved.inactiveColor,
            textShadow:
              '0 2px 10px rgba(0, 0, 0, 0.92), 0 0 14px rgba(0, 0, 0, 0.65), 1px 1px 0 #02040a',
            opacity: echoOpacity,
            transform: `translate3d(0, ${echoDriftY.toFixed(2)}px, 0)`,
            whiteSpace: isPortrait ? 'normal' : 'nowrap',
            textAlign: 'center',
            overflow: 'hidden',
            textOverflow: isPortrait ? 'clip' : 'ellipsis',
          }}
        >
          {prevLyric.text}
        </div>
      )}

      <div
        style={{
          position: 'relative',
          display: isPortrait ? 'block' : 'inline-flex',
          alignItems: isPortrait ? undefined : 'baseline',
          justifyContent: isPortrait ? undefined : 'center',
          flexWrap: isPortrait ? undefined : 'nowrap',
          textAlign: isPortrait ? 'center' : undefined,
          maxWidth: isPortrait ? Math.round(width * 0.88) : 1780,
          padding: isPortrait ? '6px 24px 16px' : '6px 28px 15px',
          fontFamily: 'var(--font-display)',
          fontSize,
          fontWeight,
          fontStyle: emphasis === 'whisper' ? 'italic' : 'normal',
          letterSpacing,
          lineHeight: isPortrait ? 1.44 : 1.24,
          opacity: lineOpacity,
          transform: `translate3d(${motion.tx.toFixed(2)}px, ${motion.ty.toFixed(2)}px, 0) scale(${motion.scale.toFixed(4)})${
            motion.skewX !== 0 ? ` skewX(${motion.skewX.toFixed(2)}deg)` : ''
          }`,
        }}
      >
        {segments.map((seg, segIdx) => {
          const chars = Array.from(seg.text);
          const segStartNonSpace = nonSpaceIndex;

          const charNodes = chars.map((ch, cIdx) => {
            const isSpace = ch.trim() === '';
            const myOrder = isSpace ? nonSpaceIndex : nonSpaceIndex++;
            const charLit = clamp(litChars - myOrder, 0, 1);

            const color = seg.isHighlight
              ? charLit > 0.35
                ? resolved.highlightActiveColor
                : resolved.highlightTint
              : charLit > 0.35
                ? resolved.activeColor
                : resolved.inactiveColor;

            const innerGlowPx =
              (emphasis === 'impact' ? 18 : emphasis === 'whisper' ? 10 : 14) +
              Math.round(beat.kickPulse * (emphasis === 'impact' ? 16 : 11));
            const outerGlowPx =
              (emphasis === 'impact' ? 36 : emphasis === 'whisper' ? 20 : 28) +
              Math.round(beat.kickPulse * 18);

            const glitchRgbSplit =
              resolved.motionStyle === 'glitch' &&
              seg.isHighlight &&
              (beat.snarePulse > 0.5 || beat.impactGlitch > 0.15)
                ? `, 3px 0 0 rgba(${primaryRgb}, 0.72), -3px 0 0 rgba(${secondaryRgb}, 0.65)`
                : '';

            const textShadow = seg.isHighlight
              ? `0 0 ${innerGlowPx}px ${resolved.glowRgba}, 0 0 ${outerGlowPx}px rgba(${primaryRgb}, ${
                  emphasis === 'whisper' ? '0.40' : '0.62'
                }), ${baseOutlineShadow}${glitchRgbSplit}`
              : charLit > 0.35 && emphasis === 'impact'
                ? `0 0 12px rgba(${secondaryRgb}, 0.32), ${baseOutlineShadow}`
                : baseOutlineShadow;

            return (
              <span
                key={`${segIdx}-${cIdx}`}
                style={{
                  position: 'relative',
                  zIndex: 2,
                  color,
                  textShadow,
                }}
              >
                {ch === ' ' ? (isPortrait && !seg.isHighlight ? ' ' : '\u00A0') : ch}
              </span>
            );
          });

          if (!seg.isHighlight) {
            return (
              <span
                key={segIdx}
                style={{
                  display: isPortrait ? 'inline' : 'inline-flex',
                  alignItems: isPortrait ? undefined : 'baseline',
                }}
              >
                {charNodes}
              </span>
            );
          }

          const segNonSpaceCount = Math.max(1, nonSpaceIndex - segStartNonSpace);
          const segEntered = clamp((litChars - segStartNonSpace + 0.55) / 1.3, 0, 1);
          const underlineFill = clamp((litChars - segStartNonSpace) / segNonSpaceCount, 0.24, 1);
          const fillPct = Number((underlineFill * 100).toFixed(2));

          const popGain =
            emphasis === 'impact' ? 0.105 : emphasis === 'whisper' ? 0.04 : 0.08;
          const kickGain =
            emphasis === 'impact' ? 0.038 : emphasis === 'whisper' ? 0.012 : 0.024;
          const popCurve =
            emphasis === 'whisper' ? easeOutCubic(segEntered) : easeOutBack(segEntered, 1.25);
          const segScale = 1 + popCurve * popGain + beat.kickPulse * kickGain * segEntered;

          const barHeight =
            emphasis === 'whisper' ? 3 : effectiveUnderline === 'brush' ? 6 : 5;
          const glowBlur =
            (emphasis === 'impact' ? 16 : 12) + Math.round(beat.kickPulse * 12);

          const auraAlpha =
            emphasis === 'impact'
              ? 0.28 + beat.kickPulse * 0.26
              : emphasis === 'whisper'
                ? 0.12 + beat.kickPulse * 0.08
                : 0.16 + beat.kickPulse * 0.16;

          const sparkSize =
            emphasis === 'impact' ? 9 : emphasis === 'whisper' ? 6 : 8;
          const sparkScale = 1 + beat.kickPulse * 0.3;

          const secondaryFillPct = Number(
            (clamp(underlineFill * 1.12 - 0.1, 0.12, 1) * 100).toFixed(2),
          );

          const approxSegWidth = chars.length * fontSize * 0.65;
          const scaleHalfOverflow = Math.round(((segScale - 1) * approxSegWidth) / 2);
          const segMarginX = isPortrait
            ? Math.max(4, Math.min(10, scaleHalfOverflow + (emphasis === 'impact' ? 5 : 4)))
            : Math.max(6, scaleHalfOverflow + (emphasis === 'impact' ? 6 : 4));

          return (
            <span
              key={segIdx}
              style={{
                position: 'relative',
                display: isPortrait ? 'inline-block' : 'inline-flex',
                alignItems: isPortrait ? undefined : 'baseline',
                verticalAlign: isPortrait ? 'baseline' : undefined,
                marginLeft: segMarginX,
                marginRight: segMarginX,
                paddingLeft: 4,
                paddingRight: 4,
                transform: `scale(${segScale.toFixed(4)})`,
                transformOrigin: 'center 76%',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: -14,
                  right: -14,
                  top: '12%',
                  bottom: -10,
                  zIndex: 0,
                  pointerEvents: 'none',
                  background: `radial-gradient(ellipse at 50% 68%, rgba(${primaryRgb}, ${auraAlpha.toFixed(3)}) 0%, rgba(${secondaryRgb}, ${(auraAlpha * 0.45).toFixed(3)}) 45%, rgba(${primaryRgb}, 0) 76%)`,
                }}
              />

              {charNodes}

              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: effectiveUnderline === 'double' ? -13 : -9,
                  height: effectiveUnderline === 'double' ? 11 : barHeight + 2,
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    left: -6,
                    top: effectiveUnderline === 'pixel' ? -2 : -1,
                    width: effectiveUnderline === 'pixel' ? 4 : 3,
                    height: effectiveUnderline === 'double' ? 10 : barHeight + 2,
                    background: resolved.accentPrimary,
                    boxShadow: `0 0 8px ${resolved.glowRgba}`,
                    opacity: 0.92,
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    right: -6,
                    top: effectiveUnderline === 'pixel' ? -2 : -1,
                    width: effectiveUnderline === 'pixel' ? 4 : 3,
                    height: effectiveUnderline === 'double' ? 10 : barHeight + 2,
                    background: resolved.accentSecondary,
                    boxShadow: `0 0 8px ${resolved.glowRgba}`,
                    opacity: underlineFill > 0.92 ? 1 : 0.48,
                  }}
                />

                <span
                  style={{
                    position: 'relative',
                    display: 'block',
                    width: '100%',
                    height: barHeight,
                    background: `rgba(${primaryRgb}, 0.22)`,
                    transform: effectiveUnderline === 'brush' ? 'skewX(-18deg)' : undefined,
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: `${fillPct}%`,
                      height: '100%',
                      background:
                        effectiveUnderline === 'pixel'
                          ? `repeating-linear-gradient(90deg, ${resolved.accentPrimary} 0px, ${resolved.accentSecondary} 8px, transparent 8px, transparent 11px)`
                          : `linear-gradient(90deg, ${resolved.accentPrimary} 0%, ${resolved.accentSecondary} 82%, #ffffff 100%)`,
                      boxShadow: `0 0 ${glowBlur}px ${resolved.glowRgba}, 0 2px ${glowBlur + 6}px rgba(${secondaryRgb}, 0.55)`,
                    }}
                  />

                  <span
                    style={{
                      position: 'absolute',
                      left: `${fillPct}%`,
                      top: '50%',
                      width: sparkSize,
                      height: effectiveUnderline === 'pixel' ? sparkSize : sparkSize - 1,
                      transform: `translate(-50%, -50%) scale(${sparkScale.toFixed(3)})`,
                      borderRadius: effectiveUnderline === 'pixel' ? 0 : '999px',
                      background: '#ffffff',
                      boxShadow: `0 0 6px #ffffff, 0 0 14px ${resolved.accentSecondary}, 0 0 24px ${resolved.glowRgba}`,
                    }}
                  />
                </span>

                {effectiveUnderline === 'double' && (
                  <span
                    style={{
                      position: 'relative',
                      display: 'block',
                      width: '100%',
                      height: 2,
                      marginTop: 3,
                      background: `rgba(${secondaryRgb}, 0.18)`,
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        width: `${secondaryFillPct}%`,
                        height: '100%',
                        background: `linear-gradient(90deg, rgba(${primaryRgb}, 0.65) 0%, ${resolved.accentSecondary} 100%)`,
                        boxShadow: `0 0 8px rgba(${secondaryRgb}, 0.72)`,
                      }}
                    />
                  </span>
                )}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const LyricSubtitle = RapSubtitle;
