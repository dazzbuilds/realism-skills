// Before and after in one clip, divided by a line that moves across once and comes to rest.
import { execFileSync, spawnSync } from 'node:child_process';
import sharp from 'sharp'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';

const probe = (f) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', f], { encoding: 'utf8' }));
export async function wipe(before, after, out, { width = 1920, height = 1080, fps = 30, seconds, labels = ['Before', 'After'], sound = 'after' } = {}) {
  if (spawnSync('ffmpeg', ['-version']).error) throw new Error('ffmpeg is needed for clips and was not found');
  for (const f of [before, after]) if (/\.(jpe?g|png|webp)$/i.test(f)) throw new Error(`${f} is a picture: use "card" for pictures`);
  const A = probe(before), B = probe(after), T = Math.min(seconds || 1e9, +A.format.duration, +B.format.duration), dir = mkdtempSync(join(tmpdir(), 'wipe-'));
  try {
    const tag = async (t, n) => { if (!t) return null; const w = Math.round(t.length * 21 + 56), f = join(dir, n); await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="64"><rect width="${w}" height="64" rx="32" fill="#181e18" fill-opacity=".86"/><text x="${w / 2}" y="43" text-anchor="middle" font-family="Inter, Arial, 'Liberation Sans', sans-serif" font-size="32" font-weight="650" fill="#fff">${t.replace(/[<&]/g, '')}</text></svg>`)).png().toFile(f); return f; };
    const [ta, tb] = [await tag(labels?.[0], 'a.png'), await tag(labels?.[1], 'b.png')];
    // starts as "before", sweeps to "after", comes back to the middle
    const p = `(0.5+0.5*cos(PI*clip(t/${(T * 0.55).toFixed(3)},0,1))+0.5*(0.5-0.5*cos(PI*clip((t-${(T * 0.65).toFixed(3)})/${(T * 0.25).toFixed(3)},0,1))))`;
    const fit = `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps},setsar=1`, track = sound === 'before' ? [A, 0] : [B, 1];
    const hasSound = sound !== 'none' && track[0].streams.some((s) => s.codec_type === 'audio');
    // "before" lies on top and is cut at the line. A moving crop window, no work per pixel.
    const px = `floor(${width}*${p})`, named = (n, at, t) => (t ? `;[${n}][${t}:v]overlay=${at}[${n.toUpperCase()}]` : `;[${n}]null[${n.toUpperCase()}]`);
    const graph = `[0:v]${fit},format=yuv444p[a];[1:v]${fit},format=yuv444p[b]${named('a', '40:40:format=yuv444', ta && 2)}${named('b', 'W-w-40:40:format=yuv444', tb && (ta ? 3 : 2))};[A]pad=${2 * width}:${height}:${width}:0,crop=${width}:${height}:x='${px}':y=0:exact=1[left];[B][left]overlay=x='${px}-${width}':y=0:format=yuv444[m];color=white:s=4x${height}:r=${fps}[l];[m][l]overlay=x='${px}-2':y=0:shortest=1:format=yuv444,format=yuv420p[v]`;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', before, '-i', after, ...[ta, tb].filter(Boolean).flatMap((f) => ['-i', f]), '-filter_complex', graph, '-map', '[v]', ...(hasSound ? ['-map', `${track[1]}:a:0`, '-c:a', 'aac', '-b:a', '192k'] : []), '-t', String(T), '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', out], { stdio: ['ignore', 'inherit', 'pipe'] });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return { seconds: T };
}
