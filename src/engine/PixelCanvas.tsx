import React, { useLayoutEffect, useRef } from 'react';
import { PixelBuffer } from './pixelDraw';

export interface PixelCanvasProps {
  /** Logical pixel width (default: 320, integer-scaled 6x to 1920) */
  width?: number;
  /** Logical pixel height (default: 180, integer-scaled 6x to 1080) */
  height?: number;
  /**
   * Draw callback receives a deterministic 320x180 PixelBuffer (ImageData-backed, zero anti-aliasing).
   */
  draw: (pb: PixelBuffer, w: number, h: number) => void;
  /** Optional post-flush 2D canvas callback if additional crisp overlays are needed */
  postDrawCtx?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  deps: readonly unknown[];
  style?: React.CSSProperties;
}

/**
 * 320x180 logical pixel canvas integer-scaled 6x to 1920x1080.
 * Uses useLayoutEffect + ImageData flush so every Remotion 60fps frame is
 * synchronous, razor-sharp, and 100% deterministic.
 */
export const PixelCanvas: React.FC<PixelCanvasProps> = ({
  width = 320,
  height = 180,
  draw,
  postDrawCtx,
  deps,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bufferRef = useRef<PixelBuffer | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    if (!bufferRef.current || bufferRef.current.width !== width || bufferRef.current.height !== height) {
      bufferRef.current = new PixelBuffer(width, height);
    }

    const pb = bufferRef.current;
    pb.clear(4, 6, 12, 255);
    draw(pb, width, height);
    ctx.putImageData(pb.imageData, 0, 0);

    if (postDrawCtx) {
      ctx.imageSmoothingEnabled = false;
      postDrawCtx(ctx, width, height);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, ...deps]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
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
