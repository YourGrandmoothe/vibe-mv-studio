import type { AspectPreset, AspectRatioId } from '../engine/types';

export const ASPECT_PRESETS: Record<AspectRatioId, AspectPreset> = {
  '16:9': {
    id: '16:9',
    label: 'Landscape 16:9 (1920x1080)',
    width: 1920,
    height: 1080,
    logicalWidth: 320,
    logicalHeight: 180,
    pixelScale: 6,
    isPortrait: false,
  },
  '9:16': {
    id: '9:16',
    label: 'Vertical 9:16 (1080x1920)',
    width: 1080,
    height: 1920,
    logicalWidth: 180,
    logicalHeight: 320,
    pixelScale: 6,
    isPortrait: true,
  },
};

export const ASPECT_RATIO_IDS = Object.keys(ASPECT_PRESETS) as AspectRatioId[];

export function getAspectPreset(id: string | undefined): AspectPreset | undefined {
  if (!id) return undefined;
  return ASPECT_PRESETS[id as AspectRatioId];
}

/**
 * Resolve aspect ratio metadata from optional explicit aspectRatio and width/height dimensions.
 */
export function resolveAspectSpec(
  aspectRatio?: AspectRatioId,
  width?: number,
  height?: number,
): AspectPreset {
  if (
    typeof width === 'number' &&
    typeof height === 'number' &&
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0
  ) {
    const isPortrait = height > width;
    const id: AspectRatioId = aspectRatio ?? (isPortrait ? '9:16' : '16:9');
    const pixelScale = 6;
    const logicalWidth = Math.max(1, Math.round(width / pixelScale));
    const logicalHeight = Math.max(1, Math.round(height / pixelScale));
    return {
      id,
      label: ASPECT_PRESETS[id]?.label ?? `${width}x${height}`,
      width,
      height,
      logicalWidth,
      logicalHeight,
      pixelScale,
      isPortrait,
    };
  }
  return (aspectRatio && ASPECT_PRESETS[aspectRatio]) || ASPECT_PRESETS['16:9'];
}
