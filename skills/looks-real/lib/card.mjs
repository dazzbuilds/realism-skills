// The upright comparison card: real thing on top, yours below, one trick in the middle.
// The same file is in looks-real and build-thread.
import sharp from 'sharp';

const INK = '#181e18', PAPER = '#f4f3ec', SOFT = '#5c665a';
const FONT = "Inter, 'Helvetica Neue', Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// average letter widths are enough to wrap a line safely
const width = (s, size, bold) => [...s].reduce((w, c) => w + ('iljt.,:;|!\'’ ()'.includes(c) ? 0.31 : 'mwMW'.includes(c) ? 0.9 : /[A-Z0-9%]/.test(c) ? 0.67 : 0.56), 0) * size * (bold ? 1.06 : 1);

export function wrap(text, size, max, bold) {
  const lines = ['']; // greedy, word by word
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const t = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (width(t, size, bold) <= max || !lines.at(-1)) lines[lines.length - 1] = t; else lines.push(word);
  }
  return lines;
}

const tag = (text, y) => {
  if (!text) return '';
  const w = width(text, 40, true) + 52;
  return `<g><rect x="44" y="${y}" width="${w}" height="76" rx="38" fill="${INK}" fill-opacity=".88"/><text x="${44 + w / 2}" y="${y + 52}" text-anchor="middle" font-family="${FONT}" font-size="38" font-weight="650" fill="#fff">${esc(text)}</text></g>`;
};
const credit = (text, y) => text ? `<text x="1556" y="${y}" text-anchor="end" font-family="${FONT}" font-size="26" fill="#fff" stroke="#000" stroke-opacity=".55" stroke-width="5" paint-order="stroke">${esc(text)}</text>` : '';

/**
 * @param {{real:string,yours:string,title?:string,text?:string,labels?:[string,string],credits?:[string,string],at?:[string,string]}} c
 * @returns {Promise<Buffer>} a 1600 x 2000 jpg
 */
export async function card(c) {
  const W = 1600, H = 2000, title = c.title || '', body = c.text ? wrap(c.text, 54, 1460) : [];
  if (title && width(title, 94, true) > 1480) throw new Error(`the title is too long for one line: "${title}"`);
  if (body.length > 2) throw new Error(`the text needs ${body.length} lines, two is the most people read: "${c.text}"`);
  const band = title || body.length ? 370 : 12, half = Math.round((H - band) / 2), [ta, tb] = c.labels || ['Real', 'Ours'];
  const fit = (f, at) => sharp(f).rotate().resize(W, half, { fit: 'cover', position: at || 'centre' }).removeAlpha().toBuffer();
  const [a, b] = await Promise.all([fit(c.real, c.at?.[0]), fit(c.yours, c.at?.[1])]);
  const top = half + (body.length > 1 ? 122 : 146);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${tag(ta, 44)}${tag(tb, half + band + 44)}${credit(c.credits?.[0], half - 26)}${credit(c.credits?.[1], H - 26)}
${title ? `<text x="70" y="${top}" font-family="${FONT}" font-size="94" font-weight="720" letter-spacing="-2" fill="${INK}">${esc(title)}</text>` : ''}
${body.map((l, i) => `<text x="72" y="${top + 92 + i * 68}" font-family="${FONT}" font-size="54" fill="${SOFT}">${esc(l)}</text>`).join('')}</svg>`;
  return sharp({ create: { width: W, height: H, channels: 3, background: PAPER } })
    .composite([{ input: a, left: 0, top: 0 }, { input: b, left: 0, top: half + band }, { input: Buffer.from(svg), left: 0, top: 0 }])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();
}
