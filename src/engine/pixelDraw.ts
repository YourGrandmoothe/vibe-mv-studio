/**
 * Deterministic 320x180 pixel-art rendering engine.
 * ZERO Math.random() — all randomness uses mulberry32 / spatial hash2d for 100% 60fps determinism.
 * 确定性 320×180 像素渲染引擎：零 Math.random()，保证 60fps 逐帧可复现与 6× 整数倍锐利放大。
 */

export type RGB = readonly [number, number, number];

export const BAYER_4X4: readonly number[] = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2d(x: number, y: number, seed = 1337): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

export function bayerThreshold(x: number, y: number): number {
  return (BAYER_4X4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
}

export function ditherStops(x: number, y: number, t: number, stops: readonly RGB[]): RGB {
  if (stops.length === 1) return stops[0];
  const scaled = clamp(t, 0, 0.9999) * (stops.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const thresh = bayerThreshold(x, y);
  return frac > thresh ? stops[Math.min(idx + 1, stops.length - 1)] : stops[idx];
}

/** Crisp 5x7 uppercase + digit + symbol pixel bitmap font */
const FONT_5X7: Record<string, readonly string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export class PixelBuffer {
  public readonly width: number;
  public readonly height: number;
  public readonly imageData: ImageData;
  public readonly data: Uint8ClampedArray;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.imageData = new ImageData(width, height);
    this.data = this.imageData.data;
  }

  public clear(r: number, g: number, b: number, a = 255): void {
    const d = this.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = a;
    }
  }

  public setPx(x: number, y: number, c: RGB): void {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.width || yi >= this.height) return;
    const i = (yi * this.width + xi) << 2;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = 255;
  }

  public getPx(x: number, y: number): RGB {
    const xi = clamp(x | 0, 0, this.width - 1);
    const yi = clamp(y | 0, 0, this.height - 1);
    const i = (yi * this.width + xi) << 2;
    return [this.data[i], this.data[i + 1], this.data[i + 2]];
  }

  public blendPx(x: number, y: number, c: RGB, alpha: number): void {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.width || yi >= this.height) return;
    const a = clamp(alpha, 0, 1);
    if (a <= 0) return;
    const i = (yi * this.width + xi) << 2;
    if (a >= 0.999) {
      this.data[i] = c[0];
      this.data[i + 1] = c[1];
      this.data[i + 2] = c[2];
      this.data[i + 3] = 255;
      return;
    }
    const inv = 1 - a;
    this.data[i] = Math.round(this.data[i] * inv + c[0] * a);
    this.data[i + 1] = Math.round(this.data[i + 1] * inv + c[1] * a);
    this.data[i + 2] = Math.round(this.data[i + 2] * inv + c[2] * a);
    this.data[i + 3] = 255;
  }

  public addPx(x: number, y: number, c: RGB, intensity = 1): void {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.width || yi >= this.height) return;
    if (intensity <= 0) return;
    const i = (yi * this.width + xi) << 2;
    this.data[i] = Math.min(255, this.data[i] + Math.round(c[0] * intensity));
    this.data[i + 1] = Math.min(255, this.data[i + 1] + Math.round(c[1] * intensity));
    this.data[i + 2] = Math.min(255, this.data[i + 2] + Math.round(c[2] * intensity));
    this.data[i + 3] = 255;
  }

  public fillRect(x: number, y: number, w: number, h: number, c: RGB, alpha = 1): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        if (alpha >= 0.999) {
          this.setPx(px, py, c);
        } else {
          this.blendPx(px, py, c, alpha);
        }
      }
    }
  }

  public strokeRect(x: number, y: number, w: number, h: number, c: RGB, alpha = 1): void {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const wi = Math.floor(w);
    const hi = Math.floor(h);
    this.fillRect(xi, yi, wi, 1, c, alpha);
    this.fillRect(xi, yi + hi - 1, wi, 1, c, alpha);
    this.fillRect(xi, yi, 1, hi, c, alpha);
    this.fillRect(xi + wi - 1, yi, 1, hi, c, alpha);
  }

  public ditherRectV(x: number, y: number, w: number, h: number, stops: readonly RGB[]): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    const denom = Math.max(1, h - 1);
    for (let py = y0; py < y1; py++) {
      const t = (py - y) / denom;
      for (let px = x0; px < x1; px++) {
        this.setPx(px, py, ditherStops(px, py, t, stops));
      }
    }
  }

  public ditherRectH(x: number, y: number, w: number, h: number, stops: readonly RGB[]): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    const denom = Math.max(1, w - 1);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const t = (px - x) / denom;
        this.setPx(px, py, ditherStops(px, py, t, stops));
      }
    }
  }

  public ditherRadialGlow(
    cx: number,
    cy: number,
    radius: number,
    c: RGB,
    intensity = 0.85,
    additive = true,
  ): void {
    const r = Math.max(1, Math.ceil(radius));
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + r));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + r));
    const r2 = radius * radius;
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.55) * intensity;
        const thresh = bayerThreshold(px, py);
        if (falloff > thresh * 0.55) {
          const stepAmp = falloff > thresh ? falloff : falloff * 0.45;
          if (additive) {
            this.addPx(px, py, c, stepAmp);
          } else {
            this.blendPx(px, py, c, stepAmp);
          }
        }
      }
    }
  }

  public drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB, alpha = 1, additive = false): void {
    let xi0 = Math.round(x0);
    let yi0 = Math.round(y0);
    const xi1 = Math.round(x1);
    const yi1 = Math.round(y1);
    const dx = Math.abs(xi1 - xi0);
    const sx = xi0 < xi1 ? 1 : -1;
    const dy = -Math.abs(yi1 - yi0);
    const sy = yi0 < yi1 ? 1 : -1;
    let err = dx + dy;
    for (let guard = 0; guard < 1200; guard++) {
      if (additive) {
        this.addPx(xi0, yi0, c, alpha);
      } else {
        this.blendPx(xi0, yi0, c, alpha);
      }
      if (xi0 === xi1 && yi0 === yi1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        xi0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        yi0 += sy;
      }
    }
  }

  public drawThickLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    c: RGB,
    alpha = 1,
    additive = false,
  ): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(lerp(x0, x1, t));
      const py = Math.round(lerp(y0, y1, t));
      for (let oy = -radius; oy <= radius; oy++) {
        for (let ox = -radius; ox <= radius; ox++) {
          if (ox * ox + oy * oy <= radius * radius + 0.35) {
            if (additive) {
              this.addPx(px + ox, py + oy, c, alpha);
            } else {
              this.blendPx(px + ox, py + oy, c, alpha);
            }
          }
        }
      }
    }
  }

  public drawQuadraticCurve(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    c: RGB,
    opts: { steps?: number; thickness?: number; alpha?: number; additive?: boolean } = {},
  ): void {
    const steps = opts.steps ?? 28;
    const thickness = opts.thickness ?? 0;
    const alpha = opts.alpha ?? 1;
    const additive = opts.additive ?? false;
    let px = x0;
    let py = y0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const nx = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
      const ny = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
      if (thickness > 0) {
        this.drawThickLine(px, py, nx, ny, thickness, c, alpha, additive);
      } else {
        this.drawLine(px, py, nx, ny, c, alpha, additive);
      }
      px = nx;
      py = ny;
    }
  }

  public fillCircle(cx: number, cy: number, radius: number, c: RGB, alpha = 1, additive = false): void {
    const r = Math.ceil(radius);
    const r2 = radius * radius;
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + r));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + r));
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        if (dx * dx + dy * dy <= r2) {
          if (additive) this.addPx(px, py, c, alpha);
          else this.blendPx(px, py, c, alpha);
        }
      }
    }
  }

  public drawCircle(cx: number, cy: number, radius: number, c: RGB, alpha = 1): void {
    const r = Math.round(radius);
    let x = r;
    let y = 0;
    let err = 1 - x;
    while (x >= y) {
      this.blendPx(cx + x, cy + y, c, alpha);
      this.blendPx(cx + y, cy + x, c, alpha);
      this.blendPx(cx - y, cy + x, c, alpha);
      this.blendPx(cx - x, cy + y, c, alpha);
      this.blendPx(cx - x, cy - y, c, alpha);
      this.blendPx(cx - y, cy - x, c, alpha);
      this.blendPx(cx + y, cy - x, c, alpha);
      this.blendPx(cx + x, cy - y, c, alpha);
      y++;
      if (err < 0) {
        err += 2 * y + 1;
      } else {
        x--;
        err += 2 * (y - x + 1);
      }
    }
  }

  public fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB, alpha = 1, additive = false): void {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));
    const rx2 = rx * rx || 1;
    const ry2 = ry * ry || 1;
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1) {
          if (additive) this.addPx(px, py, c, alpha);
          else this.blendPx(px, py, c, alpha);
        }
      }
    }
  }

  public fillPolygon(points: readonly (readonly [number, number])[], c: RGB, alpha = 1, additive = false): void {
    if (points.length < 3) return;
    let minY = this.height;
    let maxY = 0;
    for (const [, py] of points) {
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.height - 1, Math.ceil(maxY));
    const nodes: number[] = [];

    for (let y = yStart; y <= yEnd; y++) {
      nodes.length = 0;
      let j = points.length - 1;
      for (let i = 0; i < points.length; i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi < y + 0.5 && yj >= y + 0.5) || (yj < y + 0.5 && yi >= y + 0.5)) {
          nodes.push(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length - 1; i += 2) {
        const x0 = Math.max(0, Math.ceil(nodes[i]));
        const x1 = Math.min(this.width - 1, Math.floor(nodes[i + 1]));
        for (let x = x0; x <= x1; x++) {
          if (additive) this.addPx(x, y, c, alpha);
          else this.blendPx(x, y, c, alpha);
        }
      }
    }
  }

  public drawPixelText(
    text: string,
    x: number,
    y: number,
    color: RGB,
    scale = 1,
    shadowColor?: RGB,
  ): void {
    const upper = text.toUpperCase();
    let cursorX = Math.floor(x);
    const startY = Math.floor(y);
    for (let i = 0; i < upper.length; i++) {
      const glyph = FONT_5X7[upper[i]] ?? FONT_5X7[' '];
      for (let row = 0; row < glyph.length; row++) {
        const line = glyph[row];
        for (let col = 0; col < line.length; col++) {
          if (line[col] === '1') {
            if (shadowColor) {
              this.fillRect(cursorX + col * scale + scale, startY + row * scale + scale, scale, scale, shadowColor);
            }
            this.fillRect(cursorX + col * scale, startY + row * scale, scale, scale, color);
          }
        }
      }
      cursorX += 6 * scale;
    }
  }

  /**
   * Vertical pixel water reflection with sinusoidal ripple distortion & Bayer puddle edge falloff.
   */
  public reflectWater(
    horizonY: number,
    bottomY: number,
    timeSec: number,
    opts: {
      tint?: RGB;
      darkness?: number;
      rippleAmp?: number;
      rippleFreq?: number;
      neonBoost?: number;
      puddleMask?: (x: number, y: number) => number;
    } = {},
  ): void {
    const tint = opts.tint ?? ([8, 14, 28] as RGB);
    const darkness = opts.darkness ?? 0.52;
    const rippleAmp = opts.rippleAmp ?? 2.2;
    const rippleFreq = opts.rippleFreq ?? 0.45;
    const neonBoost = opts.neonBoost ?? 1.25;

    const snapshot = new Uint8ClampedArray(this.data);
    const hY = Math.floor(horizonY);
    const bY = Math.min(this.height, Math.floor(bottomY));

    for (let y = hY; y < bY; y++) {
      const dist = y - hY;
      const srcY = clamp(hY - 1 - Math.floor(dist * 0.92), 0, this.height - 1);
      const wave =
        Math.sin(dist * rippleFreq + timeSec * 5.2) * rippleAmp * clamp(dist / 24, 0.25, 1.35) +
        Math.cos(dist * 0.22 - timeSec * 3.1) * (rippleAmp * 0.4);
      const dx = Math.round(wave);

      for (let x = 0; x < this.width; x++) {
        const puddle = opts.puddleMask ? opts.puddleMask(x, y) : 1;
        if (puddle <= 0.05) continue;

        const sx = clamp(x + dx, 0, this.width - 1);
        const si = (srcY * this.width + sx) << 2;
        let r = snapshot[si];
        let g = snapshot[si + 1];
        let b = snapshot[si + 2];

        const luma = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
        const boost = luma > 0.32 ? neonBoost : darkness;
        r = clamp(Math.round(r * boost + tint[0] * (1 - darkness)), 0, 255);
        g = clamp(Math.round(g * boost + tint[1] * (1 - darkness)), 0, 255);
        b = clamp(Math.round(b * boost + tint[2] * (1 - darkness)), 0, 255);

        if (((y + Math.floor(timeSec * 12)) & 3) === 0 && luma > 0.45) {
          r = Math.min(255, r + 26);
          g = Math.min(255, g + 22);
          b = Math.min(255, b + 32);
        }

        const edgeAlpha = puddle >= 0.95 ? 0.88 : puddle > bayerThreshold(x, y) ? 0.78 : 0.22;
        this.blendPx(x, y, [r, g, b], edgeAlpha);
      }
    }
  }

  public drawGear(
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    teeth: number,
    angle: number,
    fillColor: RGB,
    rimColor: RGB,
    darkColor: RGB,
  ): void {
    const rMax = Math.ceil(outerR + 3);
    const x0 = Math.max(0, Math.floor(cx - rMax));
    const y0 = Math.max(0, Math.floor(cy - rMax));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rMax));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + rMax));
    const toothDepth = Math.max(2, Math.round(outerR * 0.19));
    const baseR = outerR - toothDepth;
    const holeR = innerR * 0.48;

    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        const dist = Math.hypot(dx, dy);
        if (dist > outerR + 0.5 || dist < holeR) continue;
        const theta = Math.atan2(dy, dx) + angle;
        const toothWave = Math.sin(theta * teeth);
        const effR = toothWave > 0.15 ? outerR : baseR;
        if (dist > effR) continue;

        const inSpokeRing = dist > holeR + 2 && dist < innerR - 1;
        const spokeWave = Math.abs(Math.sin(theta * 3));
        if (inSpokeRing && spokeWave < 0.45) continue;

        const isEdge = dist > effR - 1.3 || dist < holeR + 1.2 || Math.abs(dist - innerR) < 1.1;
        if (isEdge) {
          this.setPx(px, py, dy < 0 ? rimColor : darkColor);
        } else {
          const light = clamp((-dx * 0.6 - dy * 0.8) / outerR * 0.5 + 0.5, 0, 1);
          const col = light > bayerThreshold(px, py) ? fillColor : darkColor;
          this.setPx(px, py, col);
        }
      }
    }
  }

  public drawPixelLightning(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    segments: number,
    jitter: number,
    seed: number,
    coreColor: RGB,
    glowColor: RGB,
    thickness = 1,
  ): void {
    const rng = mulberry32(seed);
    const pts: [number, number][] = [[x0, y0]];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const taper = Math.sin(t * Math.PI);
      const offset = (rng() - 0.5) * 2 * jitter * taper;
      pts.push([x0 + dx * t + nx * offset, y0 + dy * t + ny * offset]);
    }
    pts.push([x1, y1]);

    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      this.drawThickLine(ax, ay, bx, by, thickness + 1, glowColor, 0.36, true);
      this.drawThickLine(ax, ay, bx, by, thickness, glowColor, 0.72, true);
      this.drawLine(ax, ay, bx, by, coreColor, 0.96, true);
    }
  }

  public drawRain(
    timeSec: number,
    opts: {
      count?: number;
      windX?: number;
      speed?: number;
      color?: RGB;
      highlightColor?: RGB;
      groundY?: number;
      seed?: number;
    } = {},
  ): void {
    const count = opts.count ?? 95;
    const windX = opts.windX ?? -1.5;
    const speed = opts.speed ?? 170;
    const color = opts.color ?? ([110, 175, 230] as RGB);
    const hiColor = opts.highlightColor ?? ([210, 240, 255] as RGB);
    const groundY = opts.groundY ?? 150;
    const seed = opts.seed ?? 9204;

    for (let i = 0; i < count; i++) {
      const h1 = hash2d(i, 1, seed);
      const h2 = hash2d(i, 2, seed);
      const h3 = hash2d(i, 3, seed);
      const depth = h3 > 0.68 ? 1.3 : h3 > 0.3 ? 0.9 : 0.6;
      const len = Math.round(5 + depth * 6);
      const yCycle = this.height + 24;
      const y = ((h2 * yCycle + timeSec * speed * depth) % yCycle) - 12;
      const x =
        (((h1 * (this.width + 60) + timeSec * windX * 26 * depth) % (this.width + 60)) + (this.width + 60)) %
          (this.width + 60) -
        30;
      const col = depth > 1.1 ? hiColor : color;
      const alpha = depth > 1.1 ? 0.52 : depth > 0.8 ? 0.34 : 0.2;
      this.drawLine(x, y, x + windX * (len * 0.22), y + len, col, alpha, true);

      if (i % 4 === 0 && groundY < this.height) {
        const splashPhase = (timeSec * 3.4 + h1 * 9.0) % 1;
        if (splashPhase < 0.35) {
          const sx = Math.round(h2 * this.width);
          const sy = Math.round(groundY + h3 * (this.height - groundY - 4));
          const rad = Math.round(splashPhase * 12);
          this.blendPx(sx - rad, sy, hiColor, 0.45 * (1 - splashPhase / 0.35));
          this.blendPx(sx + rad, sy, hiColor, 0.45 * (1 - splashPhase / 0.35));
          if (splashPhase < 0.14) {
            this.blendPx(sx, sy - 2, hiColor, 0.65);
          }
        }
      }
    }
  }

  public drawCitySkyline(
    horizonY: number,
    timeSec: number,
    opts: {
      seed?: number;
      farColor?: RGB;
      midColor?: RGB;
      nearColor?: RGB;
      windowWarm?: RGB;
      windowCyan?: RGB;
      neonAccent?: RGB;
      scrollX?: number;
    } = {},
  ): void {
    const seed = opts.seed ?? 2048;
    const farColor = opts.farColor ?? ([13, 20, 38] as RGB);
    const midColor = opts.midColor ?? ([10, 15, 30] as RGB);
    const nearColor = opts.nearColor ?? ([7, 10, 20] as RGB);
    const windowWarm = opts.windowWarm ?? ([245, 178, 72] as RGB);
    const windowCyan = opts.windowCyan ?? ([56, 189, 248] as RGB);
    const neonAccent = opts.neonAccent ?? ([255, 42, 75] as RGB);
    const scrollX = opts.scrollX ?? 0;

    // Layer 1: Far metropolitan towers
    const wrapW = Math.max(1, this.width);
    let x = -Math.floor(scrollX * 0.2) % wrapW;
    for (let i = 0; i < 26; i++) {
      const bw = 12 + Math.floor(hash2d(i, 10, seed) * 18);
      const bh = 26 + Math.floor(hash2d(i, 11, seed) * 58);
      const bx = ((x + i * 16) % (this.width + 40)) - 20;
      const by = horizonY - bh;
      this.fillRect(bx, by, bw, bh, farColor);
      if (hash2d(i, 12, seed) > 0.55) {
        const ax = bx + Math.floor(bw / 2);
        this.drawLine(ax, by - 10, ax, by, [28, 38, 62]);
        const blink = Math.sin(timeSec * 4 + i * 1.7) > 0.25;
        if (blink) {
          this.setPx(ax, by - 10, neonAccent);
          this.addPx(ax, by - 10, neonAccent, 0.5);
        }
      }
      for (let wy = by + 4; wy < horizonY - 4; wy += 4) {
        for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
          const wh = hash2d(wx, wy, seed + 55);
          if (wh > 0.78) {
            this.blendPx(wx, wy, wh > 0.9 ? windowCyan : windowWarm, 0.42);
          }
        }
      }
    }

    // Layer 2: Mid skyline with lit rooftop trims
    x = -Math.floor(scrollX * 0.45) % wrapW;
    for (let i = 0; i < 18; i++) {
      const bw = 16 + Math.floor(hash2d(i, 20, seed + 9) * 24);
      const bh = 18 + Math.floor(hash2d(i, 21, seed + 9) * 46);
      const bx = ((x + i * 22) % (this.width + 50)) - 25;
      const by = horizonY - bh;
      this.fillRect(bx, by, bw, bh, midColor);
      this.fillRect(bx, by, bw, 1, [26, 38, 66], 0.7);
      for (let wy = by + 4; wy < horizonY - 3; wy += 4) {
        for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
          const wh = hash2d(wx, wy, seed + 91);
          if (wh > 0.72) {
            const wc = wh > 0.91 ? neonAccent : wh > 0.82 ? windowCyan : windowWarm;
            this.fillRect(wx, wy, 2, 1, wc, 0.72);
          }
        }
      }
      if (hash2d(i, 25, seed) > 0.68) {
        const signCol = i % 2 === 0 ? neonAccent : windowCyan;
        const sx = bx + 2;
        const sy = by + 3;
        this.fillRect(sx, sy, 3, Math.min(12, bh - 6), signCol, 0.85);
        this.ditherRadialGlow(sx + 1, sy + 5, 9, signCol, 0.3, true);
      }
    }

    // Layer 3: Foreground low silhouettes
    for (let i = 0; i < 12; i++) {
      const bw = 20 + Math.floor(hash2d(i, 30, seed + 17) * 28);
      const bh = 10 + Math.floor(hash2d(i, 31, seed + 17) * 20);
      const bx = i * 29 - 6;
      this.fillRect(bx, horizonY - bh, bw, bh, nearColor);
    }
  }
}

/** Crisp glowing crystalline pixel heart */
export function drawPixelHeart(
  pb: PixelBuffer,
  cx: number,
  cy: number,
  scale: number,
  pulse: number,
  opts: { coreColor?: RGB; midColor?: RGB; darkColor?: RGB; glow?: boolean } = {},
): void {
  const core = opts.coreColor ?? ([255, 195, 210] as RGB);
  const mid = opts.midColor ?? ([255, 42, 85] as RGB);
  const dark = opts.darkColor ?? ([145, 14, 42] as RGB);
  const shape = [
    '..222...222..',
    '.21112.21112.',
    '2100112111112',
    '2101111111112',
    '2111111111112',
    '.21111111112.',
    '..211111112..',
    '...2111112...',
    '....21112....',
    '.....212.....',
    '......2......',
  ];
  const s = Math.max(1, Math.round(scale * (1 + pulse * 0.08)));
  const w = shape[0].length * s;
  const h = shape.length * s;
  const ox = Math.round(cx - w / 2);
  const oy = Math.round(cy - h / 2);

  if (opts.glow !== false) {
    pb.ditherRadialGlow(cx, cy, Math.max(w, h) * 1.45, mid, 0.55 + pulse * 0.25, true);
  }

  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      const ch = shape[row][col];
      if (ch === '.') continue;
      const c = ch === '0' ? core : ch === '1' ? mid : dark;
      pb.fillRect(ox + col * s, oy + row * s, s, s, c);
    }
  }
}
