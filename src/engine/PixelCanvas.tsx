import React, { useLayoutEffect, useRef } from 'react';
import { useVideoConfig } from 'remotion';
import { PixelBuffer } from './pixelDraw';

export interface PixelCanvasProps {
  /** Logical pixel width (defaults to composition width / 6: 320 for 16:9, 180 for 9:16) */
  width?: number;
  /** Logical pixel height (defaults to composition height / 6: 180 for 16:9, 320 for 9:16) */
  height?: number;
  /**
   * Draw callback receives a deterministic logical PixelBuffer (ImageData-backed, zero anti-aliasing).
   */
  draw: (pb: PixelBuffer, w: number, h: number) => void;
  /** Optional post-flush 2D canvas callback if additional crisp overlays are needed */
  postDrawCtx?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  deps: readonly unknown[];
  style?: React.CSSProperties;
}

/**
 * Logical pixel canvas integer-scaled 6x to output resolution (320x180 -> 1920x1080 or 180x320 -> 1080x1920).
 * Uses useLayoutEffect + ImageData flush so every Remotion 60fps frame is
 * synchronous, razor-sharp, and 100% deterministic.
 */
export const PixelCanvas: React.FC<PixelCanvasProps> = ({
  width,
  height,
  draw,
  postDrawCtx,
  deps,
  style,
}) => {
  const { width: compWidth, height: compHeight } = useVideoConfig();
  const logicalW = width ?? Math.max(1, Math.round((compWidth || 1920) / 6));
  const logicalH = height ?? Math.max(1, Math.round((compHeight || 1080) / 6));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bufferRef = useRef<PixelBuffer | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    if (!bufferRef.current || bufferRef.current.width !== logicalW || bufferRef.current.height !== logicalH) {
      bufferRef.current = new PixelBuffer(logicalW, logicalH);
    }

    const pb = bufferRef.current;
    pb.clear(4, 6, 12, 255);
    draw(pb, logicalW, logicalH);
    ctx.putImageData(pb.imageData, 0, 0);

    if (postDrawCtx) {
      ctx.imageSmoothingEnabled = false;
      postDrawCtx(ctx, logicalW, logicalH);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logicalW, logicalH, ...deps]);

  return (
    <canvas
      ref={canvasRef}
      width={logicalW}
      height={logicalH}
      className="pixel-sharp"
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        imageRendering: 'pixelated',
        ...style,
      }}
    />
  );
};
