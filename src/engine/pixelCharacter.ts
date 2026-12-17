/** 320×180 character kit. All geometry is snapped to a local pixel grid; frame is deterministic. */
import { lerpRgb, type PixelBuffer, type RGB } from './pixelDraw';

export type CharacterExpression = 'neutral' | 'happy' | 'sad' | 'singing' | 'closed' | 'surprised';
export type CharacterPose = 'stand' | 'walk' | 'sit' | 'hold_item' | 'reach' | 'hug' | 'look_up' | 'wave' | 'turn_back';
export interface CharacterAppearance {
  skinColor: RGB;
  shadowColor: RGB;
  hairColor: RGB;
  hairstyle: 'short' | 'curly' | 'long' | 'ponytail' | 'cap' | 'beanie' | 'braids' | 'slick';
  topColor: RGB;
  topSecondaryColor: RGB;
  topStyle: 'hoodie' | 'jacket' | 'suit' | 'sweater' | 'tshirt' | 'coat';
  pantsColor: RGB;
  accessory: 'glasses' | 'sunglasses' | 'headphones' | 'scarf' | 'tie' | 'none';
  expression: CharacterExpression;
}
export const DEFAULT_CHARACTER: CharacterAppearance = {
  skinColor: [244, 187, 143], shadowColor: [184, 112, 97], hairColor: [69, 43, 61],
  hairstyle: 'short', topColor: [45, 139, 174], topSecondaryColor: [255, 209, 133],
  topStyle: 'jacket', pantsColor: [55, 63, 101], accessory: 'headphones', expression: 'happy',
};
export type CharacterProp = 'microphone' | 'rose' | 'umbrella' | 'letter' | 'phone' | 'guitar' | 'vinyl' | 'bear';
export interface CharacterDrawOptions {
  facing?: 'left' | 'right';
  outlineColor?: RGB;
  shoeColor?: RGB;
  eyeColor?: RGB;
  rimColor?: RGB;
  item?: CharacterProp;
  /** 0..1, supplied by the song's beat sampler. */
  beatPulse?: number;
  tears?: boolean;
  view?: 'front' | 'three_quarter';
}
const INK: RGB = [40, 31, 55];
const WHITE: RGB = [255, 244, 218];
const ROSE: RGB = [236, 126, 143];

/** Reusable grid painter: integer enlargement and mirror preserve crisp sprite anatomy. */
function painter(buf: PixelBuffer, cx: number, cy: number, scale: number, flip = false) {
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('Character scale must be positive');
  const s = Math.max(1, Math.round(scale));
  const ox = Math.round(cx), oy = Math.round(cy);
  const dot = (x: number, y: number, c: RGB) => buf.fillRect(ox + (flip ? -x - 1 : x) * s, oy + y * s, s, s, c);
  const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
    for (let yy = Math.round(y); yy < Math.round(y) + h; yy++)
      for (let xx = Math.round(x); xx < Math.round(x) + w; xx++) dot(xx, yy, c);
  };
  const oval = (x: number, y: number, rx: number, ry: number, c: RGB) => {
    for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++)
      if ((xx * xx) / (rx * rx || 1) + (yy * yy) / (ry * ry || 1) <= 1.08) dot(x + xx, y + yy, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: RGB, width = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), width, width, c);
  };
  return { dot, rect, oval, line, s };
}

function drawHead(p: ReturnType<typeof painter>, a: CharacterAppearance, expression: CharacterExpression,
  frame: number, opts: CharacterDrawOptions, back = false) {
  const { rect, oval, line, dot } = p;
  const ink = opts.outlineColor ?? INK;
  const hairLight = lerpRgb(a.hairColor, WHITE, 0.25);
  const hairDark = lerpRgb(a.hairColor, ink, 0.4);
  const sway = Math.round(Math.sin(frame / 19));
  // Hair masses behind neck, with separated locks rather than a geometric cloak.
  if (a.hairstyle === 'long' || a.hairstyle === 'braids') {
    rect(-7, -5, 3, 14, hairDark); rect(4, -5, 3, 14, hairDark);
    for (let y = 0; y < 9; y += 3) { rect(-7 + sway, y, 2, 2, hairLight); rect(5, y + 1, 2, 2, a.hairColor); }
    if (a.hairstyle === 'braids') { rect(-7, 9, 3, 2, a.topSecondaryColor); rect(5, 9, 3, 2, a.topSecondaryColor); }
  }
  if (a.hairstyle === 'ponytail') { oval(7, -4, 3, 3, ink); rect(7 + sway, -3, 3, 10, a.hairColor); rect(7, -2, 2, 2, a.topSecondaryColor); }
  // Sculpted stepped jaw, temples, ears, and directional face shadow.
  rect(-5, -7, 10, 11, ink); rect(-6, -4, 12, 6, ink); rect(-3, 4, 6, 2, ink);
  rect(-4, -6, 8, 10, a.skinColor); rect(-5, -3, 10, 5, a.skinColor); rect(-2, 4, 4, 1, a.skinColor);
  rect(3, -4, 2, 6, a.shadowColor); rect(-3, 3, 6, 1, a.shadowColor);
  rect(-7, -2, 2, 4, a.shadowColor); rect(5, -2, 2, 4, a.shadowColor); dot(-6, -1, a.skinColor);
  rect(-5, -8, 10, 4, hairDark); rect(-3, -9, 7, 2, hairDark);
  rect(-4, -8, 8, 3, a.hairColor); line(-3, -8, 2, -8, hairLight);
  if (a.hairstyle === 'short') { rect(-5, -5, 2, 3, a.hairColor); rect(-2, -5, 2, 2, a.hairColor); dot(2, -5, hairLight); }
  if (a.hairstyle === 'curly') for (const x of [-5, -2, 1, 4]) { oval(x, -6, 2, 2, a.hairColor); dot(x, -7, hairLight); }
  if (a.hairstyle === 'slick') { line(-4, -6, 3, -8, hairLight); rect(4, -6, 1, 4, hairDark); }
  if (a.hairstyle === 'long' || a.hairstyle === 'ponytail' || a.hairstyle === 'braids') { rect(-5, -6, 3, 3, a.hairColor); dot(-3, -5, hairLight); }
  if (a.hairstyle === 'cap' || a.hairstyle === 'beanie') {
    rect(-5, -9, 10, 4, a.topColor); rect(-6, -6, 12, 2, a.topSecondaryColor);
    if (a.hairstyle === 'cap') rect(2, -4, 6, 1, a.topColor);
    else { oval(0, -10, 2, 1, a.topSecondaryColor); for (let x = -4; x < 5; x += 2) dot(x, -8, WHITE); }
  }
  if (back) { rect(-4, -4, 8, 8, a.hairColor); line(-3, -3, -3 + sway, 2, hairLight); return; }
  const closed = expression === 'closed' || (Math.floor(frame) % 173 + 173) % 173 < 7;
  const eye = opts.eyeColor ?? [52, 89, 108];
  const rightEye = opts.view === 'three_quarter' ? 3 : 2;
  for (const x of [-3, rightEye]) {
    line(x - 1, -3, x + 1, expression === 'sad' ? -4 : -3, hairDark);
    if (closed) line(x - 1, -1, x + 1, -1, ink);
    else { rect(x - 1, -2, 3, 2, WHITE); rect(x, -2, 1, 2, eye); dot(x, -2, WHITE); dot(x, -1, ink); }
  }
  if (opts.view === 'three_quarter') { rect(-5, -3, 2, 5, a.shadowColor); dot(5, 0, a.skinColor); dot(5, 1, a.shadowColor); }
  dot(opts.view === 'three_quarter' ? 2 : 0, 0, a.shadowColor); dot(-4, 1, ROSE); dot(3, 1, ROSE);
  const open = expression === 'surprised' || (expression === 'singing' && (opts.beatPulse ?? (Math.sin(frame / 3) + 1) / 2) > 0.45);
  if (open) { rect(-1, 2, 3, 2, ink); dot(0, 2, WHITE); dot(0, 3, ROSE); }
  else if (expression === 'happy') { line(-2, 2, 2, 2, ink); rect(-1, 3, 2, 1, ROSE); }
  else if (expression === 'sad') { dot(-1, 3, ink); dot(0, 2, ink); dot(1, 3, ink); }
  else rect(-1, 2, 2, 1, ink);
  if (opts.tears || expression === 'sad') { rect(-3, 0, 1, 3, [131, 210, 237]); dot(-3, 3 + Math.floor(frame / 12) % 2, WHITE); }
  if (a.accessory === 'glasses' || a.accessory === 'sunglasses') {
    for (const x of [-4, 1]) { rect(x, -2, 4, 3, ink); rect(x + 1, -1, 2, 1, a.accessory === 'glasses' ? a.skinColor : eye); dot(x + 1, -2, WHITE); }
    dot(0, -1, ink);
  }
  if (a.accessory === 'headphones') { line(-6, -7, 5, -7, a.topSecondaryColor); rect(-7, -3, 2, 5, ink); rect(6, -3, 2, 5, ink); rect(-7, -2, 1, 3, a.topSecondaryColor); rect(7, -2, 1, 3, a.topSecondaryColor); }
}

/** ~35px full body at 1x; ~70px at 2x. baseY is the shoe baseline (seat baseline for sit). */
export function drawDetailedCharacter(buf: PixelBuffer, cx: number, baseY: number, scale: number,
  appearance: CharacterAppearance, pose: CharacterPose, frame: number, opts: CharacterDrawOptions = {}): void {
  const a = appearance;
  const bob = Math.round(Math.sin(frame / 22) * 0.55);
  const p = painter(buf, cx, baseY + bob * Math.max(1, Math.round(scale)), scale, opts.facing === 'left');
  const { rect, line, oval, dot } = p;
  const ink = opts.outlineColor ?? INK, rim = opts.rimColor ?? WHITE;
  const topShade = lerpRgb(a.topColor, ink, 0.35), topLight = lerpRgb(a.topColor, WHITE, 0.3);
  const shoe = opts.shoeColor ?? a.topSecondaryColor;
  const step = pose === 'walk' ? Math.round(Math.sin(frame / 6) * 2) : 0;
  const hem = a.topStyle === 'coat' ? -7 : -11;
  // Trousers with two distinct legs, cuffs, seams and soles.
  if (pose === 'sit') {
    rect(-6, -11, 13, 4, ink); rect(-5, -10, 11, 2, a.pantsColor);
    rect(-6, -8, 4, 7, a.pantsColor); rect(4, -8, 4, 7, a.pantsColor);
    rect(-7, -2, 5, 2, shoe); rect(4, -2, 6, 2, shoe);
  } else {
    for (const [x, dy] of [[-5, step], [1, -step]]) {
      rect(x - 1, -12, 6, 12 + dy, ink); rect(x, -11, 4, 10 + dy, a.pantsColor);
      line(x, -10, x, -3 + dy, lerpRgb(a.pantsColor, WHITE, 0.24));
      rect(x - 1, -2 + dy, 7, 2, shoe); rect(x - 1, dy, 7, 1, ink); rect(x, -2 + dy, 3, 1, rim);
    }
  }
  // Tailored shoulder-to-hem silhouette, layered shirt, seams, collar and sleeves.
  rect(-6, -23, 12, 23 + hem, ink); rect(-7, -21, 14, 5, ink);
  rect(-5, -22, 10, 22 + hem, a.topColor); rect(-6, -20, 12, 4, a.topColor);
  rect(3, -20, 2, 20 + hem, topShade); line(-5, -20, -5, hem - 1, topLight);
  rect(-2, -24, 4, 3, a.shadowColor); rect(-2, -24, 3, 2, a.skinColor);
  const layered = ['jacket', 'suit', 'coat'].includes(a.topStyle);
  if (layered) {
    rect(-2, -21, 4, 20 + hem, a.topSecondaryColor);
    line(-4, -22, -1, -17, topLight); line(3, -22, 0, -17, topShade);
    for (let y = -16; y < hem; y += 3) dot(2, y, rim);
    rect(-5, -15, 2, 1, ink); rect(3, -15, 2, 1, ink);
  } else if (a.topStyle === 'hoodie') {
    oval(0, -22, 5, 2, topShade); rect(-2, -22, 4, 1, a.topSecondaryColor);
    line(-2, -20, -2, -16, WHITE); line(2, -20, 2, -16, WHITE);
    rect(-3, -14, 6, 2, topShade); line(-3, -14, 2, -14, topLight);
  } else { rect(-3, -22, 6, 1, a.topSecondaryColor); rect(-4, hem - 1, 8, 1, topShade); }
  const clothSway = Math.round(Math.sin(frame / 17));
  if (a.topStyle !== 'tshirt') { rect(-5 + clothSway, hem - 1, 3, 1, topLight); rect(3 + clothSway, hem - 1, 2, 1, topShade); }
  if (a.topStyle === 'sweater') for (let y = -19; y < -12; y += 3) line(-3, y, 2, y, a.topSecondaryColor);
  if (a.accessory === 'tie' || a.topStyle === 'suit') { dot(0, -21, ROSE); line(0, -20, 0, -16, ROSE); dot(1, -17, ROSE); }
  if (a.accessory === 'scarf') { rect(-5, -23, 10, 2, a.topSecondaryColor); rect(2, -21, 3, 7, a.topSecondaryColor); line(2, -20, 2, -15, WHITE); }
  // Jointed shoulders, elbows, palms; each pose has its own hand placement.
  let left: [number, number] = [-7 - step, -12], right: [number, number] = [6 + step, -12];
  if (pose === 'hold_item') right = [8, -20];
  if (pose === 'reach') right = [14, -23];
  if (pose === 'hug') { left = [-2, -17]; right = [2, -17]; }
  if (pose === 'wave') right = [9 + Math.round(Math.sin(frame / 5)), -30];
  if (pose === 'look_up') right = [8, -25];
  if (pose === 'sit') { left = [-4, -9]; right = [5, -9]; }
  for (const [shoulder, hand] of [[-6, left], [5, right]] as const) {
    const elbowX = Math.round((shoulder + hand[0]) / 2), elbowY = Math.round((-21 + hand[1]) / 2) + 2;
    line(shoulder - 1, -21, elbowX - 1, elbowY, ink, 4);
    line(elbowX - 1, elbowY, hand[0] - 1, hand[1] - 1, ink, 3);
    line(shoulder, -20, elbowX, elbowY, a.topColor, 2);
    line(elbowX, elbowY, hand[0], hand[1] - 1, topLight, 2);
    oval(hand[0], hand[1], 1, 1, a.skinColor); dot(hand[0] + 1, hand[1], a.shadowColor);
  }
  const head = painter(buf, cx, baseY + (-28 + bob - (pose === 'look_up' ? 1 : 0)) * p.s, p.s, opts.facing === 'left');
  drawHead(head, a, a.expression, frame, opts, pose === 'turn_back');
  if (opts.item) drawCharacterProp(buf, cx + (opts.facing === 'left' ? -right[0] : right[0]) * p.s,
    baseY + (right[1] + bob) * p.s, p.s, opts.item, { frame });
}

/** Portrait centre is the face centre. Use scale 2..4 for readable emotional closeups. */
export function drawCloseupPortrait(buf: PixelBuffer, cx: number, cy: number, scale: number,
  appearance: CharacterAppearance, expression: CharacterExpression, frame: number, opts: CharacterDrawOptions = {}): void {
  const p = painter(buf, cx, cy, scale, opts.facing === 'left');
  const { rect, line } = p, a = appearance;
  rect(-11, 10, 22, 12, opts.outlineColor ?? INK); rect(-10, 11, 20, 11, a.topColor);
  rect(-8, 8, 16, 5, a.topColor); rect(-3, 4, 6, 6, a.shadowColor); rect(-2, 5, 4, 5, a.skinColor);
  rect(-3, 11, 6, 11, a.topSecondaryColor); line(-6, 9, -2, 15, WHITE); line(5, 9, 1, 15, lerpRgb(a.topColor, INK, 0.5));
  if (a.topStyle === 'hoodie') { line(-5, 12, -5, 18, WHITE); line(5, 12, 5, 18, WHITE); }
  if (a.accessory === 'scarf') { rect(-7, 9, 14, 3, a.topSecondaryColor); rect(4, 12, 3, 10, a.topSecondaryColor); }
  if (a.accessory === 'tie' || a.topStyle === 'suit') { rect(-1, 11, 2, 2, ROSE); rect(-1, 14, 2, 6, ROSE); }
  drawHead(p, a, expression, frame, opts);
}

export interface PlushBearOptions { worn?: boolean; bowColor?: RGB; furColor?: RGB; }
/** Round ears, embroidered muzzle, button eyes, belly patch, paws and repair stitches. */
export function drawPlushBear(buf: PixelBuffer, cx: number, cy: number, scale: number, opts: PlushBearOptions = {}): void {
  const { oval, rect, dot, line } = painter(buf, cx, cy, scale);
  const fur = opts.furColor ?? (opts.worn ? [175, 132, 111] : [224, 167, 101]);
  const shade = lerpRgb(fur, INK, 0.3), light = lerpRgb(fur, WHITE, 0.5);
  for (const x of [-5, 5]) { oval(x, -7, 3, 3, INK); oval(x, -7, 2, 2, fur); dot(x, -7, ROSE); }
  oval(0, 5, 6, 7, INK); oval(0, 5, 5, 6, fur);
  for (const x of [-6, 6]) { oval(x, 3, 2, 4, shade); dot(x, 1, light); oval(x / 2, 11, 3, 2, shade); oval(x / 2, 11, 2, 1, light); }
  oval(0, 6, 3, 4, light); oval(0, -3, 7, 6, INK); oval(0, -3, 6, 5, fur);
  rect(-4, -7, 5, 1, light); oval(0, -1, 3, 2, light);
  for (const x of [-3, 3]) { oval(x, -4, 1, 1, INK); dot(x, -5, WHITE); dot(x * 1.5, -1, ROSE); }
  rect(-1, -2, 2, 1, INK); dot(0, -1, INK); line(-1, 0, 1, 0, shade);
  const bow = opts.bowColor ?? [209, 77, 105];
  rect(-3, 2, 2, 2, bow); rect(1, 2, 2, 2, bow); dot(0, 3, WHITE);
  if (opts.worn) { line(3, 4, 3, 9, shade); for (const y of [4, 6, 8]) line(2, y, 4, y + 1, INK); rect(-5, -2, 2, 2, shade); dot(-4, -2, light); }
}

export interface PropDrawOptions { frame?: number; color?: RGB; worn?: boolean; }
/** Hand grip is (cx, cy). Props remain colored and recognizable at integer scales. */
export function drawCharacterProp(buf: PixelBuffer, cx: number, cy: number, scale: number, item: CharacterProp, opts: PropDrawOptions = {}): void {
  const { rect, line, oval, dot } = painter(buf, cx, cy, scale);
  const c = opts.color ?? [224, 90, 123];
  switch (item) {
    case 'bear': drawPlushBear(buf, cx, cy, scale, { worn: opts.worn }); break;
    case 'microphone': rect(-1, -2, 3, 9, INK); rect(0, -1, 1, 7, [140, 160, 184]); oval(0, -4, 3, 3, [74, 84, 111]); for (let y = -6; y < -2; y += 2) line(-2, y, 2, y, WHITE); break;
    case 'rose': line(0, 1, 0, 10, [61, 141, 94]); line(0, 6, 3, 4, [117, 191, 109]); oval(0, -2, 4, 3, c); oval(0, -2, 2, 2, [158, 50, 89]); line(-2, -3, 1, -3, ROSE); dot(0, -1, WHITE); break;
    case 'umbrella': line(0, -13, 0, 5, WHITE); line(0, 5, -2, 6, [225, 183, 127]); for (let x = -13; x <= 13; x++) { const y = -13 + Math.floor(x * x / 30); line(x, y, x, -7, x < 0 ? c : lerpRgb(c, WHITE, 0.35)); } line(-12, -7, 12, -7, INK); line(0, -13, -8, -7, WHITE); line(0, -13, 8, -7, WHITE); break;
    case 'letter': rect(-6, -5, 13, 10, [151, 110, 89]); rect(-5, -4, 11, 8, opts.worn ? [219, 188, 135] : WHITE); line(-5, -4, 0, 0, [164, 130, 107]); line(0, 0, 5, -4, [164, 130, 107]); rect(-2, -1, 4, 3, c); break;
    case 'phone': rect(-3, -7, 7, 12, INK); rect(-2, -6, 5, 9, [96, 180, 204]); rect(-1, -5, 3, 2, WHITE); rect(-1, -2, 3, 1, c); dot(0, 4, WHITE); break;
    case 'guitar': oval(0, 4, 5, 6, [140, 73, 70]); oval(0, 4, 4, 5, [236, 175, 93]); oval(0, 1, 3, 3, [236, 175, 93]); rect(-1, -12, 3, 13, [147, 102, 80]); oval(0, 3, 2, 2, INK); line(0, -12, 0, 7, WHITE); rect(-2, 7, 5, 1, INK); for (let y = -11; y < -1; y += 2) dot(1, y, WHITE); break;
    case 'vinyl': oval(0, 0, 7, 7, INK); oval(0, 0, 5, 5, [66, 61, 92]); oval(0, 0, 4, 4, INK); oval(0, 0, 2, 2, c); dot(0, 0, WHITE); line(-4, -4, -2, -5, [146, 155, 174]); break;
  }
}

/** Companion cat/dog with colored coat, muzzle, paws, eyes and a gently wagging tail. */
export function drawPixelPet(buf: PixelBuffer, cx: number, baseY: number, scale: number,
  opts: { species?: 'cat' | 'dog'; furColor?: RGB; frame?: number } = {}): void {
  const { oval, rect, line, dot } = painter(buf, cx, baseY, scale);
  const fur = opts.furColor ?? [227, 173, 116];
  oval(0, -5, 6, 4, INK); oval(0, -5, 5, 3, fur);
  line(5, -5, 9, -8 + Math.round(Math.sin((opts.frame ?? 0) / 9)), fur, 2);
  rect(-5, -3, 2, 3, WHITE); rect(2, -3, 2, 3, WHITE);
  oval(-3, -10, 5, 4, INK); oval(-3, -10, 4, 3, fur);
  if (opts.species === 'dog') { oval(-8, -10, 1, 3, [145, 101, 87]); oval(1, -10, 1, 3, [145, 101, 87]); }
  else { line(-7, -11, -6, -15, fur, 2); line(-1, -11, 0, -15, fur, 2); dot(-6, -13, ROSE); dot(0, -13, ROSE); }
  dot(-5, -10, INK); dot(-1, -10, INK); oval(-3, -8, 2, 1, WHITE); dot(-3, -8, ROSE);
}
