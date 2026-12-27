// Checks a THREAD.txt before anybody posts it.
import { existsSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\w@.\/-])(?:[a-z0-9-]+\.)+(?:com|org|net|dev|io|ai|app|to|tech|co|in|me|gg|xyz)\b(?:\/\S*)?/gi;

/** Length as X counts it: links 23 (also without https), emoji and East Asian letters 2. */
export function length(text) {
  const t = text.normalize('NFC').replace(LINK, 'x'.repeat(23)); let n = 0;
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(t)) {
    const c = segment.codePointAt(0);
    n += /\p{Extended_Pictographic}/u.test(segment) ? 2 : (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247)) ? [...segment].length : 2;
  }
  return n;
}

/** Posts are divided by a line "=== 1 · what it is: file.mp4, other.jpg ===". Without files: "=== 1 ===". */
export function parse(txt) {
  const posts = []; let cur = null;
  for (const line of txt.replace(/\r/g, '').split('\n')) {
    const m = line.match(/^={2,}\s*(.*?)\s*={2,}\s*$/);
    if (m) posts.push(cur = { head: m[1], text: '', media: m[1].split(/[,·;]|:\s/).map((x) => x.trim().replace(/^\((.*)\)$/, '$1')).filter((x) => /\.(mp4|mov|webm|gif|jpe?g|png|webp)$/i.test(x)) }); else if (cur) cur.text += line + '\n'; else if (line.trim()) posts.push(cur = { head: '1', text: line + '\n', media: [] });
  }
  return posts.map((p) => ({ ...p, text: p.text.trim() }));
}

const STALE = /\b(game.?changer|unlock(s|ed|ing)?|seamless(ly)?|leverag(e|es|ed|ing)|delve|dive (in|into)|stunning|breathtaking|revolutioni[sz]\w*|cutting.edge|supercharge\w*|elevate[sd]?|excited to (announce|share)|in today's|hyper.?realistic)\b/gi;

// Every number that says something: 167, 5.9B, 85.8 million, "9 agents". Not 3D, 10:30, "in 2026".
const NUMBER = /(?<![\w.:])\d[\d,.]*(?<=\d)(?:\s?(?:[KMB]|thousand|million|billion)\b)?(?![\w:])/gi;
const plain = (v) => v.toLowerCase().replace(/thousand/, 'k').replace(/million/, 'm').replace(/billion/, 'b').replace(/[,\s]/g, '');
const claims = (text) => [...text.replace(LINK, '').replace(/\b\d{4}-\d\d-\d\d\b/g, '').matchAll(NUMBER)].filter((m) => {
  const next = text.replace(LINK, '').replace(/\b\d{4}-\d\d-\d\d\b/g, '').slice(m.index + m[0].length);
  if (/^(19|20)\d\d$/.test(m[0])) return /^\s+[a-z]+s\b/i.test(next); // "2000 tests" is a claim, "2026" is a year
  return m[0].length > 1 || /^\s*(%|[a-z])/i.test(next);
}).map((m) => m[0].trim());

export function check(txt, { file = '.', limit = 280, numbers = '' } = {}) {
  const posts = parse(txt), out = [], proven = new Set(claims(numbers.replace(/\|/g, ' x ')).map(plain)); let emoji = 0;
  posts.forEach((p, i) => {
    const say = (level, what) => out.push({ post: i + 1, level, what }), n = length(p.text);
    p.length = n;
    if (!p.text) say('error', 'is empty');
    if (n > limit) say('error', `${n} characters, ${n - limit} too many`);
    if (i === 0 && p.text.match(LINK)) say('warn', 'the first post has a link: move it to a reply');
    for (const m of p.text.matchAll(STALE)) say('warn', `"${m[0]}" sounds like an advert`);
    if (/\bnot (just|only)\b[^.!?\n]*\b(but|it'?s)\b/i.test(p.text)) say('warn', '"not just … but" is a worn-out turn');
    if (/#\w/.test(p.text)) say('warn', 'hashtag');
    if ((p.text.match(/—/g) || []).length > 1) say('warn', 'more than one long dash');
    if (/\[[^\]]*\]|TODO|XXX/.test(p.text)) say('error', `a gap is still open: ${p.text.match(/\[[^\]]*\]|TODO|XXX/)[0]}`);
    emoji += (p.text.match(/\p{Extended_Pictographic}/gu) || []).length;
    const pics = p.media.filter((m) => !/\.(mp4|mov|webm|gif)$/i.test(m)), clips = p.media.length - pics.length;
    if (pics.length > 20) say('error', `${pics.length} pictures, 20 is the most`);
    if (clips > 4) say('error', `${clips} clips, 4 is the most`);
    if (/\.webm/i.test(p.media.join())) say('warn', 'X takes mp4 and mov, not webm');
    if (/^\s*(-{3,}|\d+\s*\/\s*\d*)\s*$/m.test(p.text)) say('error', 'looks like several posts in one: divide posts with a line === 2 ===');
    if (clips && pics.length) say('warn', 'pictures and clips together: check that the app shows them as you want');
    for (const m of p.media) { const f = join(dirname(file), m); if (!existsSync(f)) say('error', `${m} is missing`); else if (/\.(jpe?g|png|webp)$/i.test(extname(m)) && statSync(f).size > 5e6) say('error', `${m} is larger than 5 MB`); }
    // numbers that nobody can prove
    for (const v of new Set(claims(p.text))) if (!proven.has(plain(v))) say('proof', `${v} is not in NUMBERS.md: how was it counted?`);
  });
  if (!posts.length) out.push({ post: 0, level: 'error', what: 'the file is empty' });
  if (emoji > 1) out.push({ post: 0, level: 'warn', what: `${emoji} emoji in the thread, one is enough` });
  return { posts, out };
}
