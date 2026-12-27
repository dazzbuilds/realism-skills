// Reads a picture and turns it into the few numbers the eye reacts to.
import sharp from 'sharp';

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Same size for both pictures, or fine detail could not be compared. */
export async function load(file, { long = 1024, crop } = {}) {
  let img = sharp(file, { failOn: 'error' }).rotate().removeAlpha().toColourspace('srgb');
  if (crop) {
    const { width, height } = await sharp(await img.toBuffer()).metadata();
    const [x, y, w, h] = crop;
    img = sharp(await img.toBuffer()).extract({
      left: Math.round(x * width), top: Math.round(y * height),
      width: Math.max(8, Math.round(w * width)), height: Math.max(8, Math.round(h * height)),
    });
  }
  const { data, info } = await img.resize(long, long, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, ch: info.channels };
}

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];

/** All values 0..100 except warmth (-100 blue .. 100 orange). */
export function stats({ data, w, h, ch }) {
  const n = w * h, L = new Float32Array(n);
  let chroma = 0, warm = 0, clipped = 0, crushed = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * ch] / 255, g = data[i * ch + (ch > 2 ? 1 : 0)] / 255, b = data[i * ch + (ch > 2 ? 2 : 0)] / 255;
    const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    L[i] = y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; // CIE lightness, close to what we see
    // colour strength as distance from grey in OKLab, so bright and dark colours count alike
    const lr = lin(r), lg = lin(g), lb = lin(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    chroma += Math.hypot(A, B); warm += B;
    if (r > 0.995 && g > 0.995 && b > 0.995) clipped++;
    if (r < 0.008 && g < 0.008 && b < 0.008) crushed++;
  }
  // detail: how much neighbours differ, close together (1 px) and a little apart (4 px)
  const detail = (d) => {
    let sum = 0, c = 0;
    for (let y = d; y < h - d; y += 1) for (let x = d; x < w - d; x += 1) {
      const i = y * w + x;
      sum += Math.abs(4 * L[i] - L[i - d] - L[i + d] - L[i - d * w] - L[i + d * w]) / 4; c++;
    }
    return c ? sum / c : 0;
  };
  const S = Float32Array.from(L).sort();
  const black = pct(S, 0.02), white = pct(S, 0.98);
  return {
    brightness: pct(S, 0.5), contrast: pct(S, 0.9) - pct(S, 0.1), blacks: black, whites: white,
    colour: (chroma / n) * 250, warmth: (warm / n) * 500, fine: detail(1), coarse: detail(4),
    clipped: (clipped / n) * 100, crushed: (crushed / n) * 100,
  };
}

// what counts as one clearly visible step, and what to do about it
const RULES = [
  ['brightness', 'Brightness', 8, 'too bright: lower the exposure', 'too dark: raise the exposure'],
  ['contrast', 'Contrast', 10, 'too hard: add haze or fill light', 'too flat: one stronger main light, darker contact'],
  ['blacks', 'Darkest parts', 5, 'blacks are too pale: less haze or fill light', 'blacks are too deep: real air lifts them, add a little haze'],
  ['whites', 'Brightest parts', 7, 'too bright: use a film curve (AgX), check for clipping', 'nothing is really bright: let one thing catch the light'],
  ['colour', 'Colour strength', 5, 'colours are too strong: grey them down in the materials', 'colours are too weak: check the film curve and the haze'],
  ['warmth', 'Warmth', 6, 'too warm: more sky blue in the shade', 'too cold: warmer main light or ground light'],
  ['fine', 'Fine detail', 0.7, 'too grainy: rougher materials or more samples, detail that fades with distance', 'too smooth: relief, dirt and wear are missing up close'],
  ['coarse', 'Larger detail', 1.5, 'too busy: calmer large areas', 'too empty: bigger forms, folds, stains, shadows'],
  ['clipped', 'Pure white (%)', 1.5, 'large areas are plain white: lower the exposure or use a film curve', null],
  ['crushed', 'Pure black (%)', 1.5, 'large areas are plain black: ambient light is missing', null],
];

/** Differences in visible steps, largest first. */
export function judge(real, yours) {
  return RULES.map(([key, name, step, high, low]) => {
    const d = yours[key] - real[key], steps = d / step;
    return { key, name, real: real[key], yours: yours[key], steps, advice: Math.abs(steps) < 1 ? null : steps > 0 ? high : low };
  }).sort((a, b) => Math.abs(b.steps) - Math.abs(a.steps));
}
